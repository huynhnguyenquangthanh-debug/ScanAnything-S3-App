import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playToneBeep } from '../data/audioFeedback';
import { buildCsv, downloadCsvFile } from '../data/csvExporter';
import {
  initialDemoAliases,
  initialDemoSavedTags,
  sampleBleDevices,
  sampleBusLogs,
  sampleI2cDevices,
  sampleLoraStatus,
  sampleModuleStatus,
  sampleNrfSpectrum,
  sampleSensorSnapshot,
  sampleSubGhzSpectrum,
  sampleSystemInfo,
  sampleTagRead,
  sampleWifiNetworks,
} from '../data/demoDataProvider';
import {
  RequestCancelledError,
  deleteAlias as apiDeleteAlias,
  getAliases,
  getBusLogs,
  getSensors,
  getStatus,
  getSystemInfo,
  pingLora,
  reboot,
  saveAlias as apiSaveAlias,
  scanBle,
  scanI2c,
  scanNrf24,
  scanSubGhz,
  scanTag,
  scanWifi,
  sendIrSignal,
  setLed,
  triggerBuzzer,
  uploadOta,
} from '../data/esp32ApiClient';
import {
  buildAliasesJson,
  buildCsvForSession,
  buildGpxFromScan,
  buildTagsJson,
  downloadTextFile,
  parseAliasesJsonImport,
  parseTagsJsonImport,
} from '../data/exporters';
import {
  buildScanSummaryMarkdown,
  computeChannelCounts,
  detectRogueAps,
  formatFileTimestamp,
  formatNowTimeLabel,
  groupDevicesBySsid,
  isLocallyAdministeredMac,
  recommendBestChannel,
  sortScannedDevices,
} from '../data/formatters';
import {
  AppRoute,
  BusType,
  ConnectionState,
  EMPTY_LORA_STATUS,
  EMPTY_MODULE_STATUS,
  EMPTY_SENSOR_SNAPSHOT,
  EMPTY_SYSTEM_INFO,
  QuickFilter,
  ScanMode,
  SortOption,
  TagProtocol,
  clampRgbColor,
  getNormalizedEncryption,
  isWifiHidden,
  isWifiOpen,
  type AliasDialogState,
  type AppError,
  type BleDevice,
  type BoardProfile,
  type BusLogLine,
  type DeviceAlias,
  type I2cDeviceEntry,
  type LoraStatus,
  type ModuleKey,
  type ModuleStatus,
  type PresenceFrame,
  type RgbColor,
  type RssiSample,
  type SavedTagRecord,
  type ScanSessionSnapshot,
  type ScannedDeviceItem,
  type SelectedOtaFile,
  type SensorSnapshot,
  type SpectrumData,
  type SpectrumHistoryEntry,
  type SystemInfo,
  type TrackedDeviceTarget,
  type WatchlistEvent,
  type WifiNetwork,
} from '../data/models';
import {
  loadBoardProfiles,
  loadPreferences,
  loadSavedTags,
  loadScanHistory,
  sanitizeInterval,
  saveBoardProfiles,
  savePreferences,
  saveSavedTags,
  saveScanHistory,
  type AppPreferences,
} from '../data/preferencesRepository';
import {
  isValidAliasName,
  isValidMac,
  normalizeMac,
  sanitizeAliasName,
  validateEsp32Url,
} from '../data/urlValidator';
import { isAppleDevice, isIotOrCameraDevice } from '../data/vendorLookup';
import { STRINGS, formatAppError } from '../strings';

const MAX_OTA_FILE_BYTES = 16 * 1024 * 1024;
const MAX_TAGS_IMPORT_BYTES = 2 * 1024 * 1024;
const SNACKBAR_DURATION_MS = 3600;
const MAX_RSSI_SAMPLES_PER_DEVICE = 36;
const MAX_BUS_LOG_LINES = 120;
const MAX_SPECTRUM_HISTORY = 20;
const MAX_PRESENCE_FRAMES = 16;
const MAX_WATCHLIST_EVENTS = 8;

export function getTrackerKey(mode: ScanMode, mac: string): string {
  return `${mode}_${normalizeMac(mac)}`;
}

export interface MainUiState {
  baseUrl: string;
  baseUrlInput: string;
  demoMode: boolean;
  connectionState: ConnectionState;
  activeError: AppError | null;
  scanMode: ScanMode;
  isScanning: boolean;
  scanningMode: ScanMode | null;
  hasAttemptedScan: boolean;
  autoRefreshEnabled: boolean;
  autoRefreshIntervalSec: number;
  searchQuery: string;
  selectedFilter: QuickFilter;
  selectedChannel: number | null;
  sortOption: SortOption;
  groupBySsid: boolean;
  wifiNetworks: WifiNetwork[];
  bleDevices: BleDevice[];
  newWifiMacs: string[];
  newBleMacs: string[];
  vanishedWifiCount: number;
  vanishedBleCount: number;
  rssiHistory: Record<string, RssiSample[]>;
  watchlistMacs: string[];
  watchlistEvents: WatchlistEvent[];
  presenceFrames: Record<ScanMode, PresenceFrame[]>;
  trackedTarget: TrackedDeviceTarget | null;
  lastUpdatedLabel: string | null;
  moduleStatus: ModuleStatus;
  hiddenModules: ModuleKey[];
  showPinouts: boolean;
  isLoadingModules: boolean;
  sensorSnapshot: SensorSnapshot;
  envTempHistory: number[];
  isLoadingSensors: boolean;
  i2cDevices: I2cDeviceEntry[];
  hasScannedI2c: boolean;
  isScanningI2c: boolean;
  nrfSpectrum: SpectrumData | null;
  nrfHistory: SpectrumHistoryEntry[];
  nrfMaxHold: number[];
  isScanningNrf: boolean;
  subGhzBand: 315 | 433 | 868;
  subGhzSpectrum: SpectrumData | null;
  subGhzHistory: SpectrumHistoryEntry[];
  subGhzMaxHold: number[];
  isScanningSubGhz: boolean;
  loraStatus: LoraStatus;
  isPingingLora: boolean;
  lastReadTag: SavedTagRecord | null;
  isScanningTag: boolean;
  isSendingIr: boolean;
  busLogs: Record<BusType, BusLogLine[]>;
  isLoadingBusLogs: boolean;
  isBuzzing: boolean;
  aliases: DeviceAlias[];
  isLoadingAliases: boolean;
  isImportingAliases: boolean;
  isImportingTags: boolean;
  librarySearchQuery: string;
  aliasDialog: AliasDialogState | null;
  savedTags: SavedTagRecord[];
  scanHistory: ScanSessionSnapshot[];
  boardProfiles: BoardProfile[];
  autoLinkRogueLed: boolean;
  systemInfo: SystemInfo;
  isLoadingSysInfo: boolean;
  isTestingConnection: boolean;
  ledColor: RgbColor;
  isSendingLed: boolean;
  selectedOtaFile: SelectedOtaFile | null;
  isUploadingOta: boolean;
  otaProgress: number;
  isRebooting: boolean;
}

export interface SnackbarMessage {
  id: number;
  text: string;
}

interface ProbeOptions {
  quickTimeout?: boolean;
  silentError?: boolean;
  showSuccessToast?: boolean;
  overrideUrl?: string;
}

function sortAliases(list: DeviceAlias[]): DeviceAlias[] {
  return [...list].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'vi'));
}

function emptyBusLogs(): Record<BusType, BusLogLine[]> {
  return { [BusType.UART]: [], [BusType.CAN]: [] };
}

function emptyPresenceFrames(): Record<ScanMode, PresenceFrame[]> {
  return { [ScanMode.WIFI]: [], [ScanMode.BLE]: [] };
}

function mergeMaxHold(prev: number[], next: number[]): number[] {
  if (prev.length !== next.length) return [...next];
  return next.map((val, idx) => Math.max(prev[idx], val));
}

function prependSpectrumHistory(
  prev: SpectrumHistoryEntry[],
  data: SpectrumData
): SpectrumHistoryEntry[] {
  return [{ timestamp: data.updatedAt, levels: [...data.levels] }, ...prev].slice(
    0,
    MAX_SPECTRUM_HISTORY
  );
}

function delayWithSignal(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new RequestCancelledError());
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new RequestCancelledError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function appendRssiBatch(
  prev: Record<string, RssiSample[]>,
  mode: ScanMode,
  entries: Array<{ mac: string; rssi: number }>,
  label: string
): Record<string, RssiSample[]> {
  if (entries.length === 0) return prev;
  const now = Date.now();
  const next = { ...prev };
  for (const entry of entries) {
    const key = getTrackerKey(mode, entry.mac);
    const existing = next[key] ?? [];
    const updated = [...existing, { timestamp: now, label, rssi: entry.rssi }];
    next[key] =
      updated.length > MAX_RSSI_SAMPLES_PER_DEVICE
        ? updated.slice(updated.length - MAX_RSSI_SAMPLES_PER_DEVICE)
        : updated;
  }
  return next;
}

function computeMacDiff(
  previousSet: Set<string> | null,
  currentMacs: string[]
): { newMacs: string[]; vanishedCount: number } {
  if (previousSet === null) {
    return { newMacs: [], vanishedCount: 0 };
  }
  const currentSet = new Set(currentMacs.map((m) => normalizeMac(m)));
  const newMacs: string[] = [];
  for (const mac of currentSet) {
    if (!previousSet.has(mac)) newMacs.push(mac);
  }
  let vanishedCount = 0;
  for (const mac of previousSet) {
    if (!currentSet.has(mac)) vanishedCount += 1;
  }
  return { newMacs, vanishedCount };
}

function createInitialState(): MainUiState {
  const prefs = loadPreferences();
  const storedTags = loadSavedTags();
  const initialWifi = prefs.demoMode ? sampleWifiNetworks(false) : [];
  const initialBle = prefs.demoMode ? sampleBleDevices(false) : [];
  const nowLabel = formatNowTimeLabel();
  let initialHistory: Record<string, RssiSample[]> = {};
  if (prefs.demoMode) {
    initialHistory = appendRssiBatch(initialHistory, ScanMode.WIFI, initialWifi, nowLabel);
    initialHistory = appendRssiBatch(initialHistory, ScanMode.BLE, initialBle, nowLabel);
  }
  const initialPresence: Record<ScanMode, PresenceFrame[]> = prefs.demoMode
    ? {
        [ScanMode.WIFI]: [
          { label: nowLabel, presentMacs: initialWifi.map((n) => normalizeMac(n.mac)) },
        ],
        [ScanMode.BLE]: [
          { label: nowLabel, presentMacs: initialBle.map((d) => normalizeMac(d.mac)) },
        ],
      }
    : emptyPresenceFrames();

  return {
    baseUrl: prefs.baseUrl,
    baseUrlInput: prefs.baseUrl,
    demoMode: prefs.demoMode,
    connectionState: prefs.demoMode ? ConnectionState.DEMO : ConnectionState.OFFLINE,
    activeError: null,
    scanMode: ScanMode.WIFI,
    isScanning: false,
    scanningMode: null,
    hasAttemptedScan: prefs.demoMode,
    autoRefreshEnabled: prefs.autoRefreshEnabled,
    autoRefreshIntervalSec: prefs.autoRefreshIntervalSec,
    searchQuery: '',
    selectedFilter: QuickFilter.ALL,
    selectedChannel: null,
    sortOption: prefs.sortOption,
    groupBySsid: prefs.groupBySsid,
    wifiNetworks: initialWifi,
    bleDevices: initialBle,
    newWifiMacs: [],
    newBleMacs: [],
    vanishedWifiCount: 0,
    vanishedBleCount: 0,
    rssiHistory: initialHistory,
    watchlistMacs: prefs.watchlistMacs,
    watchlistEvents: [],
    presenceFrames: initialPresence,
    trackedTarget: null,
    lastUpdatedLabel: prefs.demoMode ? nowLabel : null,
    moduleStatus: prefs.demoMode ? sampleModuleStatus() : EMPTY_MODULE_STATUS,
    hiddenModules: prefs.hiddenModules,
    showPinouts: prefs.showPinouts,
    isLoadingModules: false,
    sensorSnapshot: prefs.demoMode ? sampleSensorSnapshot(false) : EMPTY_SENSOR_SNAPSHOT,
    envTempHistory: prefs.demoMode ? [29.6] : [],
    isLoadingSensors: false,
    i2cDevices: [],
    hasScannedI2c: false,
    isScanningI2c: false,
    nrfSpectrum: null,
    nrfHistory: [],
    nrfMaxHold: [],
    isScanningNrf: false,
    subGhzBand: 433,
    subGhzSpectrum: null,
    subGhzHistory: [],
    subGhzMaxHold: [],
    isScanningSubGhz: false,
    loraStatus: EMPTY_LORA_STATUS,
    isPingingLora: false,
    lastReadTag: null,
    isScanningTag: false,
    isSendingIr: false,
    busLogs: emptyBusLogs(),
    isLoadingBusLogs: false,
    isBuzzing: false,
    aliases: prefs.demoMode ? sortAliases(initialDemoAliases()) : [],
    isLoadingAliases: false,
    isImportingAliases: false,
    isImportingTags: false,
    librarySearchQuery: '',
    aliasDialog: null,
    savedTags: storedTags.length > 0 ? storedTags : prefs.demoMode ? initialDemoSavedTags() : [],
    scanHistory: loadScanHistory(),
    boardProfiles: loadBoardProfiles(),
    autoLinkRogueLed: prefs.autoLinkRogueLed,
    systemInfo: prefs.demoMode ? sampleSystemInfo(0) : EMPTY_SYSTEM_INFO,
    isLoadingSysInfo: false,
    isTestingConnection: false,
    ledColor: { r: 0, g: 40, b: 60 },
    isSendingLed: false,
    selectedOtaFile: null,
    isUploadingOta: false,
    otaProgress: 0,
    isRebooting: false,
  };
}

export function useScanAnythingStore(currentRoute: AppRoute) {
  const [state, setState] = useState<MainUiState>(createInitialState);
  const [snackbar, setSnackbar] = useState<SnackbarMessage | null>(null);
  const [isForeground, setIsForeground] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );

  const stateRef = useRef(state);
  stateRef.current = state;
  const demoAliasesRef = useRef<DeviceAlias[]>(initialDemoAliases());
  const demoStartMillisRef = useRef<number>(Date.now());
  const scanAbortRef = useRef<AbortController | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);
  const snackbarIdRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const probeEpochRef = useRef<number>(0);
  const scanEpochRef = useRef<number>(0);
  const prevWifiMacsRef = useRef<Set<string> | null>(
    state.demoMode && state.wifiNetworks.length > 0
      ? new Set(state.wifiNetworks.map((n) => normalizeMac(n.mac)))
      : null
  );
  const prevBleMacsRef = useRef<Set<string> | null>(
    state.demoMode && state.bleDevices.length > 0
      ? new Set(state.bleDevices.map((d) => normalizeMac(d.mac)))
      : null
  );
  const hadRogueLedRef = useRef<boolean>(false);

  const persistPrefs = useCallback((patch: Partial<AppPreferences>) => {
    const cur = stateRef.current;
    savePreferences({
      baseUrl: patch.baseUrl ?? cur.baseUrl,
      demoMode: patch.demoMode ?? cur.demoMode,
      autoRefreshEnabled: patch.autoRefreshEnabled ?? cur.autoRefreshEnabled,
      autoRefreshIntervalSec: patch.autoRefreshIntervalSec ?? cur.autoRefreshIntervalSec,
      hiddenModules: patch.hiddenModules ?? cur.hiddenModules,
      showPinouts: patch.showPinouts ?? cur.showPinouts,
      autoLinkRogueLed: patch.autoLinkRogueLed ?? cur.autoLinkRogueLed,
      sortOption: patch.sortOption ?? cur.sortOption,
      groupBySsid: patch.groupBySsid ?? cur.groupBySsid,
      watchlistMacs: patch.watchlistMacs ?? cur.watchlistMacs,
    });
  }, []);

  const postMessage = useCallback((text: string) => {
    if (!isMountedRef.current) return;
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    snackbarIdRef.current += 1;
    setSnackbar({ id: snackbarIdRef.current, text });
    snackbarTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setSnackbar(null);
    }, SNACKBAR_DURATION_MS);
  }, []);

  const dismissSnackbar = useCallback(() => {
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
      snackbarTimerRef.current = null;
    }
    setSnackbar(null);
  }, []);

  const demoUptimeBoost = useCallback(
    () => Math.max(0, Math.floor((Date.now() - demoStartMillisRef.current) / 1000)),
    []
  );

  const populateDemoState = useCallback(
    (jitter: boolean) => {
      const wifi = sampleWifiNetworks(jitter);
      const ble = sampleBleDevices(jitter);
      const label = formatNowTimeLabel();
      prevWifiMacsRef.current = new Set(wifi.map((n) => normalizeMac(n.mac)));
      prevBleMacsRef.current = new Set(ble.map((d) => normalizeMac(d.mac)));

      setState((prev) => {
        let nextHistory = appendRssiBatch(prev.rssiHistory, ScanMode.WIFI, wifi, label);
        nextHistory = appendRssiBatch(nextHistory, ScanMode.BLE, ble, label);
        const nextTags = prev.savedTags.length > 0 ? prev.savedTags : initialDemoSavedTags();
        if (prev.savedTags.length === 0) {
          saveSavedTags(nextTags);
        }
        return {
          ...prev,
          connectionState: ConnectionState.DEMO,
          activeError: null,
          wifiNetworks: wifi,
          bleDevices: ble,
          newWifiMacs: [],
          newBleMacs: [],
          vanishedWifiCount: 0,
          vanishedBleCount: 0,
          rssiHistory: nextHistory,
          presenceFrames: {
            [ScanMode.WIFI]:
              prev.presenceFrames[ScanMode.WIFI].length > 0
                ? prev.presenceFrames[ScanMode.WIFI]
                : [{ label, presentMacs: wifi.map((n) => normalizeMac(n.mac)) }],
            [ScanMode.BLE]:
              prev.presenceFrames[ScanMode.BLE].length > 0
                ? prev.presenceFrames[ScanMode.BLE]
                : [{ label, presentMacs: ble.map((d) => normalizeMac(d.mac)) }],
          },
          aliases: sortAliases(demoAliasesRef.current),
          moduleStatus: sampleModuleStatus(),
          sensorSnapshot: sampleSensorSnapshot(jitter),
          envTempHistory: prev.envTempHistory.length > 0 ? prev.envTempHistory : [29.6],
          systemInfo: sampleSystemInfo(demoUptimeBoost()),
          savedTags: nextTags,
          hasAttemptedScan: true,
          lastUpdatedLabel: label,
        };
      });
    },
    [demoUptimeBoost]
  );

  const dismissError = useCallback(() => {
    setState((prev) => ({ ...prev, activeError: null }));
  }, []);

  const refreshAliases = useCallback(async (silent = false) => {
    if (stateRef.current.demoMode) {
      setState((prev) => ({
        ...prev,
        isLoadingAliases: false,
        aliases: sortAliases(demoAliasesRef.current),
      }));
      return;
    }
    const baseUrl = stateRef.current.baseUrl;
    setState((prev) => ({ ...prev, isLoadingAliases: true }));
    const res = await getAliases(baseUrl);
    if (!isMountedRef.current || stateRef.current.demoMode) return;
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        isLoadingAliases: false,
        aliases: res.data,
        connectionState: ConnectionState.CONNECTED,
        activeError: null,
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isLoadingAliases: false,
        connectionState: ConnectionState.OFFLINE,
        activeError: silent ? prev.activeError : res.error,
      }));
    }
  }, []);

  const refreshSystemInfo = useCallback(
    async (silent = false) => {
      if (stateRef.current.demoMode) {
        setState((prev) => ({
          ...prev,
          isLoadingSysInfo: false,
          systemInfo: sampleSystemInfo(demoUptimeBoost()),
          connectionState: ConnectionState.DEMO,
        }));
        return;
      }
      const baseUrl = stateRef.current.baseUrl;
      setState((prev) => ({ ...prev, isLoadingSysInfo: true }));
      const res = await getSystemInfo(baseUrl);
      if (!isMountedRef.current || stateRef.current.demoMode) return;
      if (res.ok) {
        setState((prev) => ({
          ...prev,
          isLoadingSysInfo: false,
          systemInfo: res.data,
          connectionState: ConnectionState.CONNECTED,
          activeError: null,
        }));
      } else {
        setState((prev) => ({
          ...prev,
          isLoadingSysInfo: false,
          connectionState: ConnectionState.OFFLINE,
          activeError: silent ? prev.activeError : res.error,
        }));
      }
    },
    [demoUptimeBoost]
  );

  const refreshSensors = useCallback(
    async (silent = false) => {
      if (stateRef.current.demoMode) {
        const snap = sampleSensorSnapshot(true);
        setState((prev) => ({
          ...prev,
          isLoadingSensors: false,
          sensorSnapshot: snap,
          envTempHistory:
            snap.env.temperatureC !== null
              ? [...prev.envTempHistory, snap.env.temperatureC].slice(-16)
              : prev.envTempHistory,
          connectionState: ConnectionState.DEMO,
        }));
        return;
      }
      const baseUrl = stateRef.current.baseUrl;
      setState((prev) => ({ ...prev, isLoadingSensors: true }));
      const res = await getSensors(baseUrl);
      if (!isMountedRef.current || stateRef.current.demoMode) return;
      if (res.ok) {
        const temp = res.data.env.temperatureC;
        setState((prev) => ({
          ...prev,
          isLoadingSensors: false,
          sensorSnapshot: res.data,
          envTempHistory:
            temp !== null ? [...prev.envTempHistory, temp].slice(-16) : prev.envTempHistory,
          connectionState: ConnectionState.CONNECTED,
          activeError: null,
        }));
      } else {
        setState((prev) => ({
          ...prev,
          isLoadingSensors: false,
          activeError: silent ? prev.activeError : res.error,
        }));
        if (!silent) postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const refreshModules = useCallback(async (silent = false) => {
    if (stateRef.current.demoMode) {
      setState((prev) => ({
        ...prev,
        isLoadingModules: false,
        moduleStatus: sampleModuleStatus(),
        connectionState: ConnectionState.DEMO,
      }));
      return;
    }
    const baseUrl = stateRef.current.baseUrl;
    setState((prev) => ({ ...prev, isLoadingModules: true }));
    const res = await getStatus(baseUrl);
    if (!isMountedRef.current || stateRef.current.demoMode) return;
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        isLoadingModules: false,
        moduleStatus: res.data,
        connectionState: ConnectionState.CONNECTED,
        activeError: null,
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isLoadingModules: false,
        connectionState: ConnectionState.OFFLINE,
        activeError: silent ? prev.activeError : res.error,
      }));
    }
  }, []);

  const probeConnection = useCallback(
    async (options: ProbeOptions = {}) => {
      const {
        quickTimeout = false,
        silentError = false,
        showSuccessToast = false,
        overrideUrl,
      } = options;
      if (stateRef.current.demoMode) {
        populateDemoState(false);
        return;
      }
      const epoch = ++probeEpochRef.current;
      const url = overrideUrl ?? stateRef.current.baseUrl;
      setState((prev) => ({
        ...prev,
        connectionState: ConnectionState.CONNECTING,
        isTestingConnection: !quickTimeout,
        activeError: silentError ? prev.activeError : null,
      }));
      const res = await getStatus(url, quickTimeout);
      if (!isMountedRef.current || probeEpochRef.current !== epoch || stateRef.current.demoMode) {
        return;
      }
      if (res.ok) {
        setState((prev) => ({
          ...prev,
          connectionState: ConnectionState.CONNECTED,
          isTestingConnection: false,
          moduleStatus: res.data,
          activeError: null,
        }));
        if (showSuccessToast) postMessage(STRINGS.systemConnectionOk);
        void refreshSystemInfo(true);
        void refreshAliases(true);
        void refreshSensors(true);
      } else {
        setState((prev) => ({
          ...prev,
          connectionState: ConnectionState.OFFLINE,
          isTestingConnection: false,
          activeError: silentError ? null : res.error,
        }));
        if (!silentError) postMessage(formatAppError(res.error));
      }
    },
    [populateDemoState, postMessage, refreshAliases, refreshSensors, refreshSystemInfo]
  );

  useEffect(() => {
    isMountedRef.current = true;
    if (!stateRef.current.demoMode) {
      void probeConnection({ quickTimeout: true, silentError: true });
    }
    const handleVisibility = () => {
      setIsForeground(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      isMountedRef.current = false;
      scanAbortRef.current?.abort();
      if (snackbarTimerRef.current !== null) {
        window.clearTimeout(snackbarTimerRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [probeConnection]);

  useEffect(() => {
    if (currentRoute === AppRoute.PROTOCOLS) {
      void refreshModules(true);
      if (!stateRef.current.sensorSnapshot.loaded) {
        void refreshSensors(true);
      }
    } else if (currentRoute === AppRoute.LIBRARY) {
      void refreshAliases(true);
    } else if (currentRoute === AppRoute.SYSTEM) {
      void refreshSystemInfo(true);
      void refreshSensors(true);
    }
  }, [currentRoute, refreshAliases, refreshModules, refreshSensors, refreshSystemInfo]);

  const selectScanMode = useCallback((mode: ScanMode) => {
    setState((prev) => ({
      ...prev,
      scanMode: mode,
      selectedFilter:
        mode === ScanMode.BLE && prev.selectedFilter === QuickFilter.OPEN
          ? QuickFilter.ALL
          : prev.selectedFilter,
      selectedChannel: mode === ScanMode.BLE ? null : prev.selectedChannel,
    }));
  }, []);

  const commitScanResult = useCallback(
    (mode: ScanMode, wifi: WifiNetwork[] | null, ble: BleDevice[] | null, isDemo: boolean) => {
      const label = formatNowTimeLabel();
      const cur = stateRef.current;

      const buildWatchEvents = (
        prevSet: Set<string> | null,
        currentSet: Set<string>,
        nameByMac: Map<string, string>
      ): WatchlistEvent[] => {
        if (prevSet === null || cur.watchlistMacs.length === 0) return [];
        const aliasMap = new Map<string, string>();
        for (const a of cur.aliases) aliasMap.set(normalizeMac(a.mac), a.name);
        const events: WatchlistEvent[] = [];
        const stamp = Date.now();
        for (const mac of cur.watchlistMacs) {
          const wasPresent = prevSet.has(mac);
          const isPresent = currentSet.has(mac);
          if (wasPresent === isPresent) continue;
          const displayLabel = aliasMap.get(mac) ?? nameByMac.get(mac) ?? mac;
          events.push({
            id: `wl-${stamp}-${mac}-${isPresent ? 'j' : 'l'}`,
            mode,
            mac,
            label: displayLabel,
            kind: isPresent ? 'joined' : 'left',
            timeLabel: label,
          });
        }
        if (events.length > 0) {
          const hasJoined = events.some((e) => e.kind === 'joined');
          playToneBeep(hasJoined ? 1040 : 620, 90, 0.08);
        }
        return events;
      };

      if (mode === ScanMode.WIFI && wifi !== null) {
        const prevSet = prevWifiMacsRef.current;
        const diff = computeMacDiff(
          prevSet,
          wifi.map((n) => n.mac)
        );
        const currentSet = new Set(wifi.map((n) => normalizeMac(n.mac)));
        const nameByMac = new Map<string, string>();
        for (const n of cur.wifiNetworks) {
          if (n.ssid.trim()) nameByMac.set(normalizeMac(n.mac), n.ssid.trim());
        }
        for (const n of wifi) {
          if (n.ssid.trim()) nameByMac.set(normalizeMac(n.mac), n.ssid.trim());
        }
        const events = buildWatchEvents(prevSet, currentSet, nameByMac);
        prevWifiMacsRef.current = currentSet;
        const nextFrame: PresenceFrame = { label, presentMacs: Array.from(currentSet) };
        setState((prev) => ({
          ...prev,
          isScanning: false,
          scanningMode: null,
          connectionState: isDemo ? ConnectionState.DEMO : ConnectionState.CONNECTED,
          activeError: null,
          wifiNetworks: wifi,
          newWifiMacs: diff.newMacs,
          vanishedWifiCount: diff.vanishedCount,
          rssiHistory: appendRssiBatch(prev.rssiHistory, ScanMode.WIFI, wifi, label),
          presenceFrames: {
            ...prev.presenceFrames,
            [ScanMode.WIFI]: [...prev.presenceFrames[ScanMode.WIFI], nextFrame].slice(
              -MAX_PRESENCE_FRAMES
            ),
          },
          watchlistEvents:
            events.length > 0
              ? [...events, ...prev.watchlistEvents].slice(0, MAX_WATCHLIST_EVENTS)
              : prev.watchlistEvents,
          lastUpdatedLabel: label,
        }));
      } else if (mode === ScanMode.BLE && ble !== null) {
        const prevSet = prevBleMacsRef.current;
        const diff = computeMacDiff(
          prevSet,
          ble.map((d) => d.mac)
        );
        const currentSet = new Set(ble.map((d) => normalizeMac(d.mac)));
        const nameByMac = new Map<string, string>();
        for (const d of cur.bleDevices) {
          if (d.name.trim()) nameByMac.set(normalizeMac(d.mac), d.name.trim());
        }
        for (const d of ble) {
          if (d.name.trim()) nameByMac.set(normalizeMac(d.mac), d.name.trim());
        }
        const events = buildWatchEvents(prevSet, currentSet, nameByMac);
        prevBleMacsRef.current = currentSet;
        const nextFrame: PresenceFrame = { label, presentMacs: Array.from(currentSet) };
        setState((prev) => ({
          ...prev,
          isScanning: false,
          scanningMode: null,
          connectionState: isDemo ? ConnectionState.DEMO : ConnectionState.CONNECTED,
          activeError: null,
          bleDevices: ble,
          newBleMacs: diff.newMacs,
          vanishedBleCount: diff.vanishedCount,
          rssiHistory: appendRssiBatch(prev.rssiHistory, ScanMode.BLE, ble, label),
          presenceFrames: {
            ...prev.presenceFrames,
            [ScanMode.BLE]: [...prev.presenceFrames[ScanMode.BLE], nextFrame].slice(
              -MAX_PRESENCE_FRAMES
            ),
          },
          watchlistEvents:
            events.length > 0
              ? [...events, ...prev.watchlistEvents].slice(0, MAX_WATCHLIST_EVENTS)
              : prev.watchlistEvents,
          lastUpdatedLabel: label,
        }));
      }
    },
    []
  );

  const startScan = useCallback(
    async (mode: ScanMode, isAuto = false) => {
      const current = stateRef.current;
      if (current.isUploadingOta) return;
      if (isAuto && current.isScanning) return;
      scanAbortRef.current?.abort();
      const controller = new AbortController();
      scanAbortRef.current = controller;
      const epoch = ++scanEpochRef.current;

      selectScanMode(mode);
      setState((prev) => ({
        ...prev,
        isScanning: true,
        scanningMode: mode,
        hasAttemptedScan: true,
        activeError: isAuto ? prev.activeError : null,
      }));

      if (current.demoMode) {
        try {
          await delayWithSignal(mode === ScanMode.WIFI ? 420 : 760, controller.signal);
        } catch (err) {
          if (err instanceof RequestCancelledError) return;
          throw err;
        }
        if (!isMountedRef.current || scanEpochRef.current !== epoch || !stateRef.current.demoMode) {
          return;
        }
        if (mode === ScanMode.WIFI) {
          commitScanResult(ScanMode.WIFI, sampleWifiNetworks(true), null, true);
        } else {
          commitScanResult(ScanMode.BLE, null, sampleBleDevices(true), true);
        }
        return;
      }

      const baseUrl = stateRef.current.baseUrl;
      try {
        if (mode === ScanMode.WIFI) {
          const result = await scanWifi(baseUrl, controller.signal);
          if (
            !isMountedRef.current ||
            scanEpochRef.current !== epoch ||
            stateRef.current.demoMode
          ) {
            return;
          }
          if (result.ok) {
            commitScanResult(ScanMode.WIFI, result.data, null, false);
            if (stateRef.current.aliases.length === 0 && !isAuto) {
              void refreshAliases(true);
            }
          } else {
            setState((prev) => ({
              ...prev,
              isScanning: false,
              scanningMode: null,
              connectionState: ConnectionState.OFFLINE,
              activeError: result.error,
            }));
          }
        } else {
          const result = await scanBle(baseUrl, 4000, controller.signal);
          if (
            !isMountedRef.current ||
            scanEpochRef.current !== epoch ||
            stateRef.current.demoMode
          ) {
            return;
          }
          if (result.ok) {
            commitScanResult(ScanMode.BLE, null, result.data, false);
          } else {
            setState((prev) => ({
              ...prev,
              isScanning: false,
              scanningMode: null,
              connectionState: ConnectionState.OFFLINE,
              activeError: result.error,
            }));
          }
        }
      } catch (err) {
        if (err instanceof RequestCancelledError) return;
      }
    },
    [commitScanResult, refreshAliases, selectScanMode]
  );

  useEffect(() => {
    if (!state.autoRefreshEnabled || currentRoute !== AppRoute.WAVES || !isForeground) {
      return;
    }
    const intervalMs = Math.max(5, state.autoRefreshIntervalSec) * 1000;
    const timer = window.setInterval(() => {
      const cur = stateRef.current;
      if (!cur.isScanning && !cur.isUploadingOta) {
        void startScan(cur.scanMode, true);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [
    currentRoute,
    isForeground,
    startScan,
    state.autoRefreshEnabled,
    state.autoRefreshIntervalSec,
  ]);

  const setAutoRefreshEnabled = useCallback(
    (enabled: boolean) => {
      setState((prev) => ({ ...prev, autoRefreshEnabled: enabled }));
      persistPrefs({ autoRefreshEnabled: enabled });
    },
    [persistPrefs]
  );

  const setAutoRefreshInterval = useCallback(
    (seconds: number) => {
      const safe = sanitizeInterval(seconds);
      setState((prev) => ({ ...prev, autoRefreshIntervalSec: safe }));
      persistPrefs({ autoRefreshIntervalSec: safe });
    },
    [persistPrefs]
  );

  const setSortOption = useCallback(
    (sortOption: SortOption) => {
      setState((prev) => ({ ...prev, sortOption }));
      persistPrefs({ sortOption });
    },
    [persistPrefs]
  );

  const setGroupBySsid = useCallback(
    (groupBySsid: boolean) => {
      setState((prev) => ({ ...prev, groupBySsid }));
      persistPrefs({ groupBySsid });
    },
    [persistPrefs]
  );

  const updateSearchQuery = useCallback((searchQuery: string) => {
    setState((prev) => ({ ...prev, searchQuery }));
  }, []);

  const selectQuickFilter = useCallback((selectedFilter: QuickFilter) => {
    setState((prev) => ({ ...prev, selectedFilter }));
  }, []);

  const toggleChannelFilter = useCallback((channel: number) => {
    setState((prev) => ({
      ...prev,
      selectedChannel: prev.selectedChannel === channel ? null : channel,
    }));
  }, []);

  const resetWaveFilters = useCallback(() => {
    setState((prev) => ({
      ...prev,
      searchQuery: '',
      selectedFilter: QuickFilter.ALL,
      selectedChannel: null,
    }));
  }, []);

  const openTracker = useCallback((item: ScannedDeviceItem) => {
    const displayName =
      item.alias && item.alias.trim().length > 0
        ? item.alias
        : item.rawName.trim().length > 0
          ? item.rawName
          : item.mac;
    setState((prev) => ({
      ...prev,
      trackedTarget: {
        mode: item.mode,
        mac: normalizeMac(item.mac),
        displayName,
        vendor: item.vendor || STRINGS.wavesUnknownVendor,
      },
    }));
  }, []);

  const closeTracker = useCallback(() => {
    setState((prev) => ({ ...prev, trackedTarget: null }));
  }, []);

  const updateLibrarySearch = useCallback((librarySearchQuery: string) => {
    setState((prev) => ({ ...prev, librarySearchQuery }));
  }, []);

  const openAddAliasDialog = useCallback(() => {
    setState((prev) => ({
      ...prev,
      aliasDialog: { initialMac: '', initialName: '', isMacEditable: true, isSaving: false },
    }));
  }, []);

  const openEditAliasDialog = useCallback((mac: string, currentName: string | null) => {
    setState((prev) => ({
      ...prev,
      aliasDialog: {
        initialMac: normalizeMac(mac),
        initialName: currentName ?? '',
        isMacEditable: false,
        isSaving: false,
      },
    }));
  }, []);

  const dismissAliasDialog = useCallback(() => {
    setState((prev) => ({ ...prev, aliasDialog: null }));
  }, []);

  const saveAlias = useCallback(
    async (macRaw: string, nameRaw: string) => {
      const mac = normalizeMac(macRaw);
      const name = sanitizeAliasName(nameRaw);
      if (!isValidMac(mac) || !isValidAliasName(name)) return;
      setState((prev) => ({
        ...prev,
        aliasDialog: prev.aliasDialog ? { ...prev.aliasDialog, isSaving: true } : null,
      }));
      if (stateRef.current.demoMode) {
        demoAliasesRef.current = [
          ...demoAliasesRef.current.filter((a) => a.mac.toUpperCase() !== mac),
          { mac, name },
        ];
        setState((prev) => ({
          ...prev,
          aliases: sortAliases(demoAliasesRef.current),
          aliasDialog: null,
        }));
        postMessage(STRINGS.librarySavedToast(name));
        return;
      }
      const res = await apiSaveAlias(stateRef.current.baseUrl, mac, name);
      if (!isMountedRef.current) return;
      if (res.ok) {
        setState((prev) => {
          const updated = [
            ...prev.aliases.filter((a) => a.mac.toUpperCase() !== mac),
            { mac, name },
          ];
          return {
            ...prev,
            aliases: sortAliases(updated),
            aliasDialog: null,
            connectionState: ConnectionState.CONNECTED,
            activeError: null,
          };
        });
        postMessage(STRINGS.librarySavedToast(name));
      } else {
        setState((prev) => ({
          ...prev,
          aliasDialog: prev.aliasDialog ? { ...prev.aliasDialog, isSaving: false } : null,
          connectionState: ConnectionState.OFFLINE,
          activeError: res.error,
        }));
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const deleteAlias = useCallback(
    async (macRaw: string) => {
      const mac = normalizeMac(macRaw);
      if (stateRef.current.demoMode) {
        demoAliasesRef.current = demoAliasesRef.current.filter(
          (a) => a.mac.toUpperCase() !== mac
        );
        setState((prev) => ({
          ...prev,
          aliases: sortAliases(demoAliasesRef.current),
        }));
        postMessage(STRINGS.libraryDeletedToast);
        return;
      }
      const res = await apiDeleteAlias(stateRef.current.baseUrl, mac);
      if (!isMountedRef.current) return;
      if (res.ok) {
        setState((prev) => ({
          ...prev,
          aliases: prev.aliases.filter((a) => a.mac.toUpperCase() !== mac),
          connectionState: ConnectionState.CONNECTED,
          activeError: null,
        }));
        postMessage(STRINGS.libraryDeletedToast);
      } else {
        setState((prev) => ({
          ...prev,
          connectionState: ConnectionState.OFFLINE,
          activeError: res.error,
        }));
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const exportAliasesJson = useCallback(() => {
    const list = stateRef.current.aliases;
    if (list.length === 0) {
      postMessage('Chưa có tên gợi nhớ nào để xuất.');
      return;
    }
    const content = buildAliasesJson(list);
    const ok = downloadTextFile(
      content,
      `scananything_aliases_${formatFileTimestamp()}.json`,
      'application/json;charset=utf-8'
    );
    postMessage(ok ? `Đã xuất ${list.length} tên gợi nhớ (JSON).` : 'Không thể xuất tệp JSON.');
  }, [postMessage]);

  const importAliasesJson = useCallback(
    async (file: File | null) => {
      if (!file || stateRef.current.isImportingAliases) return;
      if (file.size > 2 * 1024 * 1024) {
        postMessage('Tệp JSON vượt quá giới hạn 2 MB.');
        return;
      }
      let rawText: string;
      try {
        rawText = await file.text();
      } catch {
        postMessage('Không thể đọc tệp JSON đã chọn.');
        return;
      }
      const parsed = parseAliasesJsonImport(rawText);
      if (parsed === null) {
        postMessage('Tệp JSON không hợp lệ.');
        return;
      }
      if (parsed.length === 0) {
        postMessage('Không tìm thấy mục tên gợi nhớ hợp lệ trong tệp.');
        return;
      }

      if (stateRef.current.demoMode) {
        const merged = new Map<string, DeviceAlias>();
        for (const a of demoAliasesRef.current) merged.set(normalizeMac(a.mac), a);
        for (const a of parsed) merged.set(normalizeMac(a.mac), a);
        demoAliasesRef.current = sortAliases(Array.from(merged.values()));
        setState((prev) => ({ ...prev, aliases: demoAliasesRef.current }));
        postMessage(`Đã nhập ${parsed.length} tên gợi nhớ (Dữ liệu mẫu).`);
        return;
      }

      setState((prev) => ({ ...prev, isImportingAliases: true }));
      const baseUrl = stateRef.current.baseUrl;
      let importedCount = 0;
      for (const entry of parsed) {
        if (!isMountedRef.current || stateRef.current.demoMode) break;
        const res = await apiSaveAlias(baseUrl, entry.mac, entry.name);
        if (res.ok) {
          importedCount += 1;
        }
      }
      if (!isMountedRef.current) return;
      setState((prev) => ({ ...prev, isImportingAliases: false }));
      if (importedCount > 0) {
        void refreshAliases(true);
        postMessage(`Đã nhập ${importedCount}/${parsed.length} tên gợi nhớ lên mạch.`);
      } else {
        postMessage('Không thể gửi tên gợi nhớ lên ESP32-S3.');
      }
    },
    [postMessage, refreshAliases]
  );

  const saveTagRecord = useCallback(
    (record: SavedTagRecord) => {
      const cleanLabel = record.label.trim().slice(0, 48) || `${record.protocol} ${record.uid}`;
      const normalized: SavedTagRecord = {
        ...record,
        label: cleanLabel,
        savedAt: record.savedAt || new Date().toISOString(),
      };
      setState((prev) => {
        const filtered = prev.savedTags.filter(
          (t) => !(t.protocol === normalized.protocol && t.uid === normalized.uid)
        );
        const next = [normalized, ...filtered];
        saveSavedTags(next);
        return { ...prev, savedTags: next };
      });
      postMessage(`Đã lưu "${cleanLabel}" vào Thư viện.`);
    },
    [postMessage]
  );

  const deleteTagRecord = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = prev.savedTags.filter((t) => t.id !== id);
        saveSavedTags(next);
        return { ...prev, savedTags: next };
      });
      postMessage('Đã xóa bản ghi thẻ/mã.');
    },
    [postMessage]
  );

  const updateTagRecord = useCallback(
    (updated: SavedTagRecord) => {
      const cleanLabel = updated.label.trim().slice(0, 48) || `${updated.protocol} ${updated.uid}`;
      const cleanDetails = updated.details.trim().slice(0, 240);
      const normalized: SavedTagRecord = {
        ...updated,
        label: cleanLabel,
        details: cleanDetails,
      };
      setState((prev) => {
        const next = prev.savedTags.map((t) => (t.id === normalized.id ? normalized : t));
        saveSavedTags(next);
        return {
          ...prev,
          savedTags: next,
          lastReadTag: prev.lastReadTag?.id === normalized.id ? normalized : prev.lastReadTag,
        };
      });
      postMessage('Đã cập nhật ghi chú thẻ/mã.');
    },
    [postMessage]
  );

  const duplicateTagRecord = useCallback(
    (record: SavedTagRecord) => {
      const baseLabel = record.label.trim().slice(0, 41);
      const copy: SavedTagRecord = {
        ...record,
        id: `tag-dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: `${baseLabel} (sao)`,
        savedAt: new Date().toISOString(),
        rawTimingsUs: record.rawTimingsUs ? [...record.rawTimingsUs] : undefined,
      };
      setState((prev) => {
        const idx = prev.savedTags.findIndex((t) => t.id === record.id);
        const next = [...prev.savedTags];
        if (idx >= 0) next.splice(idx + 1, 0, copy);
        else next.unshift(copy);
        saveSavedTags(next);
        return { ...prev, savedTags: next };
      });
      postMessage(`Đã nhân bản ghi chú "${record.label}".`);
    },
    [postMessage]
  );

  const exportTagsJson = useCallback(() => {
    const tags = stateRef.current.savedTags;
    if (tags.length === 0) {
      postMessage('Chưa có thẻ/mã nào để xuất JSON.');
      return;
    }
    const content = buildTagsJson(tags);
    const fileName = `scananything_tags_${formatFileTimestamp()}.json`;
    const ok = downloadTextFile(content, fileName, 'application/json;charset=utf-8');
    postMessage(ok ? `Đã xuất ${tags.length} bản ghi ra ${fileName}.` : 'Không thể xuất tệp JSON.');
  }, [postMessage]);

  const importTagsJson = useCallback(
    async (file: File | null) => {
      if (!file) return;
      if (file.size > MAX_TAGS_IMPORT_BYTES) {
        postMessage('Tệp JSON vượt quá giới hạn 2 MB.');
        return;
      }
      setState((prev) => ({ ...prev, isImportingTags: true }));
      try {
        const rawText = await file.text();
        const parsed = parseTagsJsonImport(rawText);
        if (!isMountedRef.current) return;
        if (parsed === null) {
          setState((prev) => ({ ...prev, isImportingTags: false }));
          postMessage('Tệp JSON thẻ/mã không đúng định dạng.');
          return;
        }
        if (parsed.length === 0) {
          setState((prev) => ({ ...prev, isImportingTags: false }));
          postMessage('Không tìm thấy bản ghi thẻ/mã hợp lệ trong tệp.');
          return;
        }
        const importedKeys = new Set(
          parsed.map((t) => `${t.protocol}:${t.uid.toUpperCase()}`)
        );
        setState((prev) => {
          const kept = prev.savedTags.filter(
            (t) => !importedKeys.has(`${t.protocol}:${t.uid.toUpperCase()}`)
          );
          const next = [...parsed, ...kept];
          saveSavedTags(next);
          return { ...prev, savedTags: next, isImportingTags: false };
        });
        postMessage(`Đã nhập ${parsed.length} bản ghi thẻ/mã.`);
      } catch {
        if (isMountedRef.current) {
          setState((prev) => ({ ...prev, isImportingTags: false }));
          postMessage('Không thể đọc tệp JSON.');
        }
      }
    },
    [postMessage]
  );

  const sendIrTag = useCallback(
    async (record: SavedTagRecord) => {
      if (record.protocol !== TagProtocol.IR) {
        postMessage('Chỉ hỗ trợ phát tín hiệu hồng ngoại (IR) 38 kHz.');
        return;
      }
      if (stateRef.current.isSendingIr) return;
      setState((prev) => ({ ...prev, isSendingIr: true }));
      if (stateRef.current.demoMode) {
        playToneBeep(1200, 75, 0.08);
        await new Promise((r) => window.setTimeout(r, 180));
        if (!isMountedRef.current) return;
        setState((prev) => ({ ...prev, isSendingIr: false }));
        postMessage(`Đã mô phỏng phát lệnh IR "${record.label}" (${record.uid}).`);
        return;
      }
      const res = await sendIrSignal(stateRef.current.baseUrl, record.uid, record.irProtocol);
      if (!isMountedRef.current) return;
      setState((prev) => ({ ...prev, isSendingIr: false }));
      if (res.ok) {
        postMessage(`Đã phát lệnh IR "${record.label}".`);
      } else {
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const toggleWatchlistMac = useCallback(
    (macRaw: string, displayLabel?: string) => {
      if (!isValidMac(macRaw)) return;
      const mac = normalizeMac(macRaw);
      const current = stateRef.current.watchlistMacs;
      const exists = current.includes(mac);
      const next = exists ? current.filter((m) => m !== mac) : [mac, ...current];
      persistPrefs({ watchlistMacs: next });
      setState((prev) => ({ ...prev, watchlistMacs: next }));
      const name = displayLabel && displayLabel.trim().length > 0 ? displayLabel.trim() : mac;
      postMessage(
        exists ? `Đã bỏ theo dõi "${name}".` : `Đã thêm "${name}" vào danh sách theo dõi.`
      );
    },
    [persistPrefs, postMessage]
  );

  const dismissWatchlistEvents = useCallback(() => {
    setState((prev) => ({ ...prev, watchlistEvents: [] }));
  }, []);

  const saveScanSnapshot = useCallback(
    (noteRaw: string) => {
      const cur = stateRef.current;
      if (cur.wifiNetworks.length === 0 && cur.bleDevices.length === 0) {
        postMessage('Chưa có kết quả quét để lưu phiên.');
        return;
      }
      const note = noteRaw.trim().slice(0, 80);
      const alerts = detectRogueAps(cur.wifiNetworks);
      const gps =
        cur.sensorSnapshot.gps.hasFix &&
        cur.sensorSnapshot.gps.lat !== null &&
        cur.sensorSnapshot.gps.lon !== null
          ? {
              lat: cur.sensorSnapshot.gps.lat,
              lon: cur.sensorSnapshot.gps.lon,
              altitudeM: cur.sensorSnapshot.gps.altitudeM,
            }
          : null;
      const snapshot: ScanSessionSnapshot = {
        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        note: note || `Phiên quét ${formatNowTimeLabel()}`,
        wifiCount: cur.wifiNetworks.length,
        bleCount: cur.bleDevices.length,
        rogueCount: alerts.length,
        newCount: cur.newWifiMacs.length + cur.newBleMacs.length,
        gps,
        wifiNetworks: cur.wifiNetworks.map((n) => ({ ...n })),
        bleDevices: cur.bleDevices.map((d) => ({ ...d })),
      };
      setState((prev) => {
        const next = [snapshot, ...prev.scanHistory].slice(0, 25);
        saveScanHistory(next);
        return { ...prev, scanHistory: next };
      });
      postMessage(
        `Đã lưu phiên quét (${snapshot.wifiCount} Wi-Fi · ${snapshot.bleCount} BLE).`
      );
    },
    [postMessage]
  );

  const deleteScanSnapshot = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = prev.scanHistory.filter((s) => s.id !== id);
        saveScanHistory(next);
        return { ...prev, scanHistory: next };
      });
      postMessage('Đã xóa phiên quét khỏi lịch sử.');
    },
    [postMessage]
  );

  const exportSessionCsv = useCallback(
    (session: ScanSessionSnapshot) => {
      const csv = buildCsvForSession(session.wifiNetworks, session.bleDevices);
      const total = session.wifiNetworks.length + session.bleDevices.length;
      const ok = downloadCsvFile(csv, `scananything_session_${formatFileTimestamp()}.csv`);
      postMessage(ok ? `Đã xuất ${total} dòng CSV từ phiên đã lưu.` : STRINGS.wavesCsvFailed);
    },
    [postMessage]
  );

  const exportSessionGpx = useCallback(
    (session: ScanSessionSnapshot) => {
      if (!session.gps) {
        postMessage('Phiên quét này chưa có tọa độ GPS.');
        return;
      }
      const gpx = buildGpxFromScan(
        session.note,
        session.gps,
        session.wifiNetworks,
        session.bleDevices,
        session.createdAt
      );
      const ok = downloadTextFile(
        gpx,
        `scananything_session_${formatFileTimestamp()}.gpx`,
        'application/gpx+xml;charset=utf-8'
      );
      postMessage(ok ? 'Đã xuất tệp GPX thành công.' : 'Không thể xuất tệp GPX.');
    },
    [postMessage]
  );

  const exportCurrentGpx = useCallback(() => {
    const cur = stateRef.current;
    const gps = cur.sensorSnapshot.gps;
    if (!gps.hasFix || gps.lat === null || gps.lon === null) {
      postMessage('Chưa có tín hiệu định vị GPS để xuất GPX.');
      return;
    }
    if (cur.wifiNetworks.length === 0 && cur.bleDevices.length === 0) {
      postMessage('Chưa có dữ liệu Wi-Fi/BLE để gắn vào GPX.');
      return;
    }
    const gpx = buildGpxFromScan(
      `ScanAnything-S3 ${formatNowTimeLabel()}`,
      { lat: gps.lat, lon: gps.lon, altitudeM: gps.altitudeM },
      cur.wifiNetworks,
      cur.bleDevices,
      new Date().toISOString()
    );
    const ok = downloadTextFile(
      gpx,
      `scananything_scan_${formatFileTimestamp()}.gpx`,
      'application/gpx+xml;charset=utf-8'
    );
    postMessage(ok ? 'Đã xuất tệp GPX kèm tọa độ GPS.' : 'Không thể xuất tệp GPX.');
  }, [postMessage]);

  const toggleModuleHidden = useCallback(
    (key: ModuleKey) => {
      setState((prev) => {
        const exists = prev.hiddenModules.includes(key);
        const hiddenModules = exists
          ? prev.hiddenModules.filter((k) => k !== key)
          : [...prev.hiddenModules, key];
        persistPrefs({ hiddenModules });
        return { ...prev, hiddenModules };
      });
    },
    [persistPrefs]
  );

  const resetHiddenModules = useCallback(() => {
    setState((prev) => ({ ...prev, hiddenModules: [] }));
    persistPrefs({ hiddenModules: [] });
  }, [persistPrefs]);

  const setShowPinouts = useCallback(
    (showPinouts: boolean) => {
      setState((prev) => ({ ...prev, showPinouts }));
      persistPrefs({ showPinouts });
    },
    [persistPrefs]
  );

  const setAutoLinkRogueLed = useCallback(
    (autoLinkRogueLed: boolean) => {
      setState((prev) => ({ ...prev, autoLinkRogueLed }));
      persistPrefs({ autoLinkRogueLed });
    },
    [persistPrefs]
  );

  const runI2cScan = useCallback(async () => {
    if (stateRef.current.isScanningI2c) return;
    setState((prev) => ({ ...prev, isScanningI2c: true }));
    if (stateRef.current.demoMode) {
      await new Promise((r) => window.setTimeout(r, 260));
      if (!isMountedRef.current) return;
      setState((prev) => ({
        ...prev,
        isScanningI2c: false,
        hasScannedI2c: true,
        i2cDevices: sampleI2cDevices(),
      }));
      return;
    }
    const res = await scanI2c(stateRef.current.baseUrl);
    if (!isMountedRef.current) return;
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        isScanningI2c: false,
        hasScannedI2c: true,
        i2cDevices: res.data,
      }));
    } else {
      setState((prev) => ({ ...prev, isScanningI2c: false }));
      postMessage(formatAppError(res.error));
    }
  }, [postMessage]);

  const runNrf24Scan = useCallback(async () => {
    if (stateRef.current.isScanningNrf) return;
    setState((prev) => ({ ...prev, isScanningNrf: true }));
    if (stateRef.current.demoMode) {
      await new Promise((r) => window.setTimeout(r, 220));
      if (!isMountedRef.current) return;
      const data = sampleNrfSpectrum();
      setState((prev) => ({
        ...prev,
        isScanningNrf: false,
        nrfSpectrum: data,
        nrfHistory: prependSpectrumHistory(prev.nrfHistory, data),
        nrfMaxHold: mergeMaxHold(prev.nrfMaxHold, data.levels),
      }));
      return;
    }
    const res = await scanNrf24(stateRef.current.baseUrl);
    if (!isMountedRef.current) return;
    if (res.ok) {
      const data = res.data;
      setState((prev) => ({
        ...prev,
        isScanningNrf: false,
        nrfSpectrum: data,
        nrfHistory: prependSpectrumHistory(prev.nrfHistory, data),
        nrfMaxHold: mergeMaxHold(prev.nrfMaxHold, data.levels),
      }));
    } else {
      setState((prev) => ({ ...prev, isScanningNrf: false }));
      postMessage(formatAppError(res.error));
    }
  }, [postMessage]);

  const resetNrfMaxHold = useCallback(() => {
    setState((prev) => ({
      ...prev,
      nrfMaxHold: prev.nrfSpectrum ? [...prev.nrfSpectrum.levels] : [],
    }));
  }, []);

  const runSubGhzScan = useCallback(
    async (bandOverride?: 315 | 433 | 868) => {
      const band = bandOverride ?? stateRef.current.subGhzBand;
      if (stateRef.current.isScanningSubGhz && !bandOverride) return;
      const bandChanged = band !== stateRef.current.subGhzBand;
      setState((prev) => ({
        ...prev,
        subGhzBand: band,
        isScanningSubGhz: true,
        subGhzHistory: bandChanged ? [] : prev.subGhzHistory,
        subGhzMaxHold: bandChanged ? [] : prev.subGhzMaxHold,
      }));
      if (stateRef.current.demoMode) {
        await new Promise((r) => window.setTimeout(r, 220));
        if (!isMountedRef.current) return;
        const data = sampleSubGhzSpectrum(band);
        setState((prev) => {
          if (prev.subGhzBand !== band) return prev;
          return {
            ...prev,
            isScanningSubGhz: false,
            subGhzSpectrum: data,
            subGhzHistory: prependSpectrumHistory(prev.subGhzHistory, data),
            subGhzMaxHold: mergeMaxHold(prev.subGhzMaxHold, data.levels),
          };
        });
        return;
      }
      const res = await scanSubGhz(stateRef.current.baseUrl, band);
      if (!isMountedRef.current) return;
      if (res.ok) {
        const data = res.data;
        setState((prev) => {
          if (prev.subGhzBand !== band) return prev;
          return {
            ...prev,
            isScanningSubGhz: false,
            subGhzSpectrum: data,
            subGhzHistory: prependSpectrumHistory(prev.subGhzHistory, data),
            subGhzMaxHold: mergeMaxHold(prev.subGhzMaxHold, data.levels),
          };
        });
      } else {
        setState((prev) => ({ ...prev, isScanningSubGhz: false }));
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const resetSubGhzMaxHold = useCallback(() => {
    setState((prev) => ({
      ...prev,
      subGhzMaxHold: prev.subGhzSpectrum ? [...prev.subGhzSpectrum.levels] : [],
    }));
  }, []);

  const runLoraPing = useCallback(
    async (frequencyMhz: number) => {
      if (stateRef.current.isPingingLora) return;
      setState((prev) => ({ ...prev, isPingingLora: true }));
      if (stateRef.current.demoMode) {
        await new Promise((r) => window.setTimeout(r, 340));
        if (!isMountedRef.current) return;
        setState((prev) => ({
          ...prev,
          isPingingLora: false,
          loraStatus: sampleLoraStatus(frequencyMhz),
        }));
        return;
      }
      const res = await pingLora(stateRef.current.baseUrl, frequencyMhz);
      if (!isMountedRef.current) return;
      if (res.ok) {
        setState((prev) => ({ ...prev, isPingingLora: false, loraStatus: res.data }));
      } else {
        setState((prev) => ({ ...prev, isPingingLora: false }));
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const runTagScan = useCallback(
    async (protocol: TagProtocol) => {
      if (stateRef.current.isScanningTag) return;
      setState((prev) => ({ ...prev, isScanningTag: true }));
      if (stateRef.current.demoMode) {
        await new Promise((r) => window.setTimeout(r, 360));
        if (!isMountedRef.current) return;
        setState((prev) => ({
          ...prev,
          isScanningTag: false,
          lastReadTag: sampleTagRead(protocol),
        }));
        return;
      }
      const res = await scanTag(stateRef.current.baseUrl, protocol);
      if (!isMountedRef.current) return;
      if (res.ok) {
        setState((prev) => ({ ...prev, isScanningTag: false, lastReadTag: res.data }));
        if (!res.data) postMessage('Không phát hiện thẻ hoặc tín hiệu mới.');
      } else {
        setState((prev) => ({ ...prev, isScanningTag: false }));
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const refreshBusLogs = useCallback(
    async (bus: BusType) => {
      if (stateRef.current.isLoadingBusLogs) return;
      setState((prev) => ({ ...prev, isLoadingBusLogs: true }));
      if (stateRef.current.demoMode) {
        await new Promise((r) => window.setTimeout(r, 240));
        if (!isMountedRef.current) return;
        const fresh = sampleBusLogs(bus);
        setState((prev) => ({
          ...prev,
          isLoadingBusLogs: false,
          busLogs: {
            ...prev.busLogs,
            [bus]: [...prev.busLogs[bus], ...fresh].slice(-MAX_BUS_LOG_LINES),
          },
        }));
        return;
      }
      const res = await getBusLogs(stateRef.current.baseUrl, bus);
      if (!isMountedRef.current) return;
      if (res.ok) {
        setState((prev) => ({
          ...prev,
          isLoadingBusLogs: false,
          busLogs: {
            ...prev.busLogs,
            [bus]: res.data.slice(-MAX_BUS_LOG_LINES),
          },
        }));
      } else {
        setState((prev) => ({ ...prev, isLoadingBusLogs: false }));
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const clearBusLogs = useCallback((bus: BusType) => {
    setState((prev) => ({
      ...prev,
      busLogs: { ...prev.busLogs, [bus]: [] },
    }));
  }, []);

  const testBuzzer = useCallback(
    async (frequencyHz = 1800, durationMs = 120) => {
      if (stateRef.current.isBuzzing) return;
      setState((prev) => ({ ...prev, isBuzzing: true }));
      if (stateRef.current.demoMode) {
        playToneBeep(frequencyHz, durationMs, 0.1);
        await new Promise((r) => window.setTimeout(r, 200));
        if (isMountedRef.current) {
          setState((prev) => ({ ...prev, isBuzzing: false }));
          postMessage('Đã phát âm thử nghiệm trên trình duyệt.');
        }
        return;
      }
      const res = await triggerBuzzer(stateRef.current.baseUrl, frequencyHz, durationMs);
      if (!isMountedRef.current) return;
      setState((prev) => ({ ...prev, isBuzzing: false }));
      if (res.ok) {
        postMessage('Đã gửi lệnh còi bíp tới ESP32-S3.');
      } else {
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const setDemoMode = useCallback(
    (enabled: boolean) => {
      scanAbortRef.current?.abort();
      scanEpochRef.current += 1;
      probeEpochRef.current += 1;
      prevWifiMacsRef.current = null;
      prevBleMacsRef.current = null;
      hadRogueLedRef.current = false;
      persistPrefs({ demoMode: enabled });
      if (enabled) {
        stateRef.current = { ...stateRef.current, demoMode: true };
        setState((prev) => ({
          ...prev,
          demoMode: true,
          isScanning: false,
          scanningMode: null,
          selectedChannel: null,
          activeError: null,
          rssiHistory: {},
          watchlistEvents: [],
          presenceFrames: emptyPresenceFrames(),
          nrfHistory: [],
          nrfMaxHold: [],
          subGhzHistory: [],
          subGhzMaxHold: [],
          trackedTarget: null,
        }));
        populateDemoState(false);
      } else {
        stateRef.current = { ...stateRef.current, demoMode: false };
        setState((prev) => ({
          ...prev,
          demoMode: false,
          isScanning: false,
          scanningMode: null,
          connectionState: ConnectionState.OFFLINE,
          wifiNetworks: [],
          bleDevices: [],
          newWifiMacs: [],
          newBleMacs: [],
          vanishedWifiCount: 0,
          vanishedBleCount: 0,
          rssiHistory: {},
          watchlistEvents: [],
          presenceFrames: emptyPresenceFrames(),
          trackedTarget: null,
          aliases: [],
          moduleStatus: EMPTY_MODULE_STATUS,
          sensorSnapshot: EMPTY_SENSOR_SNAPSHOT,
          envTempHistory: [],
          i2cDevices: [],
          hasScannedI2c: false,
          nrfSpectrum: null,
          nrfHistory: [],
          nrfMaxHold: [],
          subGhzSpectrum: null,
          subGhzHistory: [],
          subGhzMaxHold: [],
          loraStatus: EMPTY_LORA_STATUS,
          lastReadTag: null,
          busLogs: emptyBusLogs(),
          systemInfo: EMPTY_SYSTEM_INFO,
          hasAttemptedScan: false,
          selectedChannel: null,
          lastUpdatedLabel: null,
          activeError: null,
        }));
        void probeConnection({ quickTimeout: true, silentError: true });
      }
    },
    [persistPrefs, populateDemoState, probeConnection]
  );

  const updateBaseUrlInput = useCallback((baseUrlInput: string) => {
    setState((prev) => ({ ...prev, baseUrlInput }));
  }, []);

  const saveAndTestConnection = useCallback(() => {
    const raw = stateRef.current.baseUrlInput;
    const validation = validateEsp32Url(raw);
    if (!validation.valid) {
      setState((prev) => ({ ...prev, activeError: validation.error }));
      postMessage(formatAppError(validation.error));
      return;
    }
    const normalized = validation.normalized;
    setState((prev) => ({
      ...prev,
      baseUrl: normalized,
      baseUrlInput: normalized,
      activeError: null,
    }));
    persistPrefs({ baseUrl: normalized });
    if (stateRef.current.demoMode) {
      postMessage(STRINGS.systemConnectionDemoHint);
    } else {
      void probeConnection({
        quickTimeout: false,
        silentError: false,
        showSuccessToast: true,
        overrideUrl: normalized,
      });
    }
  }, [persistPrefs, postMessage, probeConnection]);

  const selectBoardProfile = useCallback(
    (profile: BoardProfile) => {
      const validation = validateEsp32Url(profile.url);
      const nextUrl = validation.valid ? validation.normalized : profile.url;
      setState((prev) => ({
        ...prev,
        baseUrl: nextUrl,
        baseUrlInput: nextUrl,
        activeError: null,
      }));
      persistPrefs({ baseUrl: nextUrl });
      if (stateRef.current.demoMode) {
        postMessage(`Đã chọn hồ sơ "${profile.name}".`);
      } else {
        void probeConnection({
          quickTimeout: false,
          silentError: false,
          showSuccessToast: true,
          overrideUrl: nextUrl,
        });
      }
    },
    [persistPrefs, postMessage, probeConnection]
  );

  const addBoardProfile = useCallback(
    (nameRaw: string, urlRaw: string) => {
      const name = nameRaw.trim().slice(0, 32);
      if (name.length === 0) {
        postMessage('Vui lòng nhập tên hồ sơ mạch.');
        return false;
      }
      const validation = validateEsp32Url(urlRaw);
      if (!validation.valid) {
        postMessage(formatAppError(validation.error));
        return false;
      }
      const created: BoardProfile = {
        id: `board-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        url: validation.normalized,
      };
      setState((prev) => {
        const next = [...prev.boardProfiles, created];
        saveBoardProfiles(next);
        return { ...prev, boardProfiles: next };
      });
      postMessage(`Đã lưu hồ sơ "${name}".`);
      return true;
    },
    [postMessage]
  );

  const deleteBoardProfile = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.boardProfiles.length <= 1) return prev;
        const next = prev.boardProfiles.filter((p) => p.id !== id);
        saveBoardProfiles(next);
        return { ...prev, boardProfiles: next };
      });
      postMessage('Đã xóa hồ sơ mạch.');
    },
    [postMessage]
  );

  const updateLedPreview = useCallback((color: RgbColor) => {
    setState((prev) => ({ ...prev, ledColor: clampRgbColor(color) }));
  }, []);

  const applyLedColor = useCallback(
    async (color?: RgbColor, showToast = false) => {
      const clamped = clampRgbColor(color ?? stateRef.current.ledColor);
      setState((prev) => ({ ...prev, ledColor: clamped, isSendingLed: true }));
      if (stateRef.current.demoMode) {
        await new Promise((r) => window.setTimeout(r, 120));
        if (!isMountedRef.current) return;
        setState((prev) => ({ ...prev, isSendingLed: false }));
        if (showToast) postMessage(STRINGS.systemLedUpdated);
        return;
      }
      const res = await setLed(stateRef.current.baseUrl, clamped);
      if (!isMountedRef.current) return;
      if (res.ok) {
        setState((prev) => ({
          ...prev,
          isSendingLed: false,
          connectionState: ConnectionState.CONNECTED,
          activeError: null,
        }));
        if (showToast) postMessage(STRINGS.systemLedUpdated);
      } else {
        setState((prev) => ({
          ...prev,
          isSendingLed: false,
          connectionState: ConnectionState.OFFLINE,
          activeError: res.error,
        }));
        postMessage(formatAppError(res.error));
      }
    },
    [postMessage]
  );

  const onOtaFileSelected = useCallback(
    (file: File | null) => {
      if (!file) return;
      const displayName = file.name || 'firmware.bin';
      if (!displayName.toLowerCase().endsWith('.bin')) {
        postMessage(STRINGS.systemOtaInvalidExt);
        return;
      }
      if (file.size > MAX_OTA_FILE_BYTES) {
        postMessage(STRINGS.systemOtaTooLarge);
        return;
      }
      setState((prev) => ({
        ...prev,
        selectedOtaFile: { file, displayName, sizeBytes: file.size },
        otaProgress: 0,
      }));
    },
    [postMessage]
  );

  const uploadOtaFirmware = useCallback(async () => {
    const selected = stateRef.current.selectedOtaFile;
    if (!selected || stateRef.current.isUploadingOta) return;
    if (stateRef.current.demoMode) {
      postMessage(STRINGS.systemOtaDemoMsg);
      return;
    }
    setState((prev) => ({ ...prev, isUploadingOta: true, otaProgress: 0, activeError: null }));
    const res = await uploadOta(
      stateRef.current.baseUrl,
      selected.file,
      selected.displayName,
      (pct) => {
        if (isMountedRef.current) {
          setState((prev) => ({ ...prev, otaProgress: pct }));
        }
      }
    );
    if (!isMountedRef.current) return;
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        isUploadingOta: false,
        otaProgress: 100,
        selectedOtaFile: null,
      }));
      postMessage(STRINGS.systemOtaSuccess);
    } else {
      setState((prev) => ({
        ...prev,
        isUploadingOta: false,
        connectionState: ConnectionState.OFFLINE,
        activeError: res.error,
      }));
      postMessage(formatAppError(res.error));
    }
  }, [postMessage]);

  const rebootDevice = useCallback(async () => {
    if (stateRef.current.isRebooting) return;
    setState((prev) => ({ ...prev, isRebooting: true }));
    if (stateRef.current.demoMode) {
      await new Promise((r) => window.setTimeout(r, 400));
      if (!isMountedRef.current) return;
      setState((prev) => ({ ...prev, isRebooting: false }));
      postMessage(STRINGS.systemRebootSent);
      return;
    }
    const res = await reboot(stateRef.current.baseUrl);
    if (!isMountedRef.current) return;
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        isRebooting: false,
        connectionState: ConnectionState.OFFLINE,
        activeError: null,
      }));
      postMessage(STRINGS.systemRebootSent);
    } else {
      setState((prev) => ({
        ...prev,
        isRebooting: false,
        connectionState: ConnectionState.OFFLINE,
        activeError: res.error,
      }));
      postMessage(formatAppError(res.error));
    }
  }, [postMessage]);

  const rogueAlerts = useMemo(
    () => detectRogueAps(state.wifiNetworks),
    [state.wifiNetworks]
  );

  // Trigger onboard red RGB LED once when transitioning from 0 -> >=1 rogue AP alerts.
  useEffect(() => {
    if (!state.autoLinkRogueLed) {
      hadRogueLedRef.current = false;
      return;
    }
    const hasRogue = rogueAlerts.length > 0;
    if (hasRogue && !hadRogueLedRef.current) {
      hadRogueLedRef.current = true;
      void applyLedColor({ r: 60, g: 0, b: 0 }, false);
    } else if (!hasRogue) {
      hadRogueLedRef.current = false;
    }
  }, [applyLedColor, rogueAlerts.length, state.autoLinkRogueLed]);

  const channelCounts = useMemo(
    () => computeChannelCounts(state.wifiNetworks),
    [state.wifiNetworks]
  );

  const channelRecommendation = useMemo(
    () => recommendBestChannel(channelCounts),
    [channelCounts]
  );

  const filteredDevices = useMemo<ScannedDeviceItem[]>(() => {
    const aliasMap = new Map<string, string>();
    for (const a of state.aliases) {
      aliasMap.set(normalizeMac(a.mac), a.name);
    }
    const rogueSsids = new Set(rogueAlerts.map((r) => r.ssid));
    const newWifiSet = new Set(state.newWifiMacs);
    const newBleSet = new Set(state.newBleMacs);
    const watchlistSet = new Set(state.watchlistMacs);
    const query = state.searchQuery.trim().toLowerCase();
    const rawItems: ScannedDeviceItem[] =
      state.scanMode === ScanMode.WIFI
        ? state.wifiNetworks.map((net) => {
            const normMac = normalizeMac(net.mac);
            return {
              mode: ScanMode.WIFI,
              mac: net.mac,
              rawName: net.ssid,
              alias: aliasMap.get(normMac) ?? null,
              rssi: net.rssi,
              vendor: net.vendor,
              channel: net.channel >= 1 && net.channel <= 14 ? net.channel : null,
              encryption: getNormalizedEncryption(net),
              isOpen: isWifiOpen(net),
              isApple: isAppleDevice(net.vendor, net.ssid),
              isIotCamera: isIotOrCameraDevice(net.vendor, net.ssid),
              isRogueSuspect: !isWifiHidden(net) && rogueSsids.has(net.ssid.trim()),
              isNew: newWifiSet.has(normMac),
              isRandomizedMac: isLocallyAdministeredMac(net.mac),
            };
          })
        : state.bleDevices.map((dev) => {
            const normMac = normalizeMac(dev.mac);
            return {
              mode: ScanMode.BLE,
              mac: dev.mac,
              rawName: dev.name,
              alias: aliasMap.get(normMac) ?? null,
              rssi: dev.rssi,
              vendor: dev.vendor,
              channel: null,
              encryption: null,
              isOpen: false,
              isApple: isAppleDevice(dev.vendor, dev.name),
              isIotCamera: isIotOrCameraDevice(dev.vendor, dev.name),
              isRogueSuspect: false,
              isNew: newBleSet.has(normMac),
              isRandomizedMac:
                isLocallyAdministeredMac(dev.mac) ||
                dev.addressType.toLowerCase().includes('random'),
            };
          });

    const filtered = rawItems
      .filter((item) => {
        if (state.scanMode === ScanMode.WIFI && state.selectedChannel !== null) {
          return item.channel === state.selectedChannel;
        }
        return true;
      })
      .filter((item) => {
        switch (state.selectedFilter) {
          case QuickFilter.ALL:
            return true;
          case QuickFilter.WATCHLIST:
            return watchlistSet.has(normalizeMac(item.mac));
          case QuickFilter.APPLE:
            return item.isApple;
          case QuickFilter.IOT_CAMERA:
            return item.isIotCamera;
          case QuickFilter.OPEN:
            return item.mode === ScanMode.WIFI && item.isOpen;
          case QuickFilter.RANDOM_MAC:
            return item.isRandomizedMac;
          case QuickFilter.SAVED:
            return Boolean(item.alias && item.alias.trim().length > 0);
        }
      })
      .filter((item) => {
        if (query.length === 0) return true;
        return (
          item.rawName.toLowerCase().includes(query) ||
          item.mac.toLowerCase().includes(query) ||
          item.vendor.toLowerCase().includes(query) ||
          (item.alias ? item.alias.toLowerCase().includes(query) : false)
        );
      });

    return sortScannedDevices(filtered, state.sortOption);
  }, [
    rogueAlerts,
    state.aliases,
    state.bleDevices,
    state.newBleMacs,
    state.newWifiMacs,
    state.scanMode,
    state.searchQuery,
    state.selectedChannel,
    state.selectedFilter,
    state.sortOption,
    state.watchlistMacs,
    state.wifiNetworks,
  ]);

  const ssidGroups = useMemo(
    () => (state.scanMode === ScanMode.WIFI ? groupDevicesBySsid(filteredDevices) : []),
    [filteredDevices, state.scanMode]
  );

  const filteredAliases = useMemo(() => {
    const q = state.librarySearchQuery.trim().toLowerCase();
    if (q.length === 0) return state.aliases;
    return state.aliases.filter(
      (a) => a.name.toLowerCase().includes(q) || a.mac.toLowerCase().includes(q)
    );
  }, [state.aliases, state.librarySearchQuery]);

  const hasActiveWaveFilters =
    state.searchQuery.trim().length > 0 ||
    state.selectedFilter !== QuickFilter.ALL ||
    state.selectedChannel !== null;

  const activeNewCount =
    state.scanMode === ScanMode.WIFI ? state.newWifiMacs.length : state.newBleMacs.length;
  const activeVanishedCount =
    state.scanMode === ScanMode.WIFI ? state.vanishedWifiCount : state.vanishedBleCount;

  const exportCsv = useCallback(() => {
    if (filteredDevices.length === 0) {
      postMessage(STRINGS.wavesCsvEmpty);
      return;
    }
    const prefix = stateRef.current.scanMode === ScanMode.WIFI ? 'wifi' : 'ble';
    const fileName = `scananything_${prefix}_${formatFileTimestamp()}.csv`;
    const csv = buildCsv(filteredDevices);
    const saved = downloadCsvFile(csv, fileName);
    postMessage(
      saved ? STRINGS.wavesCsvExported(filteredDevices.length) : STRINGS.wavesCsvFailed
    );
  }, [filteredDevices, postMessage]);

  const copyScanSummary = useCallback(async () => {
    const cur = stateRef.current;
    if (cur.wifiNetworks.length === 0 && cur.bleDevices.length === 0) {
      postMessage('Chưa có dữ liệu quét để tạo báo cáo.');
      return;
    }
    const markdown = buildScanSummaryMarkdown({
      wifiNetworks: cur.wifiNetworks,
      bleDevices: cur.bleDevices,
      rogueAlerts,
      channelRecommendation,
      activeNewCount,
      activeVanishedCount,
      lastUpdatedLabel: cur.lastUpdatedLabel,
      gps: cur.sensorSnapshot.gps.hasFix ? cur.sensorSnapshot.gps : null,
    });
    try {
      await navigator.clipboard.writeText(markdown);
      postMessage('Đã sao chép báo cáo tóm tắt (Markdown).');
    } catch {
      postMessage('Không thể truy cập bộ nhớ tạm.');
    }
  }, [activeNewCount, activeVanishedCount, channelRecommendation, postMessage, rogueAlerts]);

  return {
    state,
    snackbar,
    rogueAlerts,
    channelCounts,
    channelRecommendation,
    filteredDevices,
    ssidGroups,
    filteredAliases,
    hasActiveWaveFilters,
    activeNewCount,
    activeVanishedCount,
    actions: {
      dismissError,
      dismissSnackbar,
      notify: postMessage,
      startScan,
      setAutoRefreshEnabled,
      setAutoRefreshInterval,
      setSortOption,
      setGroupBySsid,
      updateSearchQuery,
      selectQuickFilter,
      toggleChannelFilter,
      resetWaveFilters,
      toggleWatchlistMac,
      dismissWatchlistEvents,
      openTracker,
      closeTracker,
      copyScanSummary,
      exportCsv,
      exportCurrentGpx,
      saveScanSnapshot,
      deleteScanSnapshot,
      exportSessionCsv,
      exportSessionGpx,
      refreshModules,
      toggleModuleHidden,
      resetHiddenModules,
      setShowPinouts,
      refreshSensors,
      runI2cScan,
      runNrf24Scan,
      resetNrfMaxHold,
      runSubGhzScan,
      resetSubGhzMaxHold,
      runLoraPing,
      runTagScan,
      refreshBusLogs,
      clearBusLogs,
      testBuzzer,
      updateLibrarySearch,
      refreshAliases,
      openAddAliasDialog,
      openEditAliasDialog,
      dismissAliasDialog,
      saveAlias,
      deleteAlias,
      exportAliasesJson,
      importAliasesJson,
      saveTagRecord,
      updateTagRecord,
      duplicateTagRecord,
      exportTagsJson,
      importTagsJson,
      sendIrTag,
      deleteTagRecord,
      setDemoMode,
      updateBaseUrlInput,
      saveAndTestConnection,
      selectBoardProfile,
      addBoardProfile,
      deleteBoardProfile,
      setAutoLinkRogueLed,
      probeConnection,
      refreshSystemInfo,
      updateLedPreview,
      applyLedColor,
      onOtaFileSelected,
      uploadOtaFirmware,
      rebootDevice,
    },
  };
}
