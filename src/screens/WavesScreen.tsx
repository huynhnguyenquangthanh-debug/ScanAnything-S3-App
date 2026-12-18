import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  BellRing,
  Bluetooth,
  Bookmark,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Download,
  FileText,
  Layers,
  Lock,
  LockOpen,
  MapPin,
  Radar,
  RefreshCw,
  Save,
  Search,
  Shuffle,
  Smartphone,
  Sparkles,
  TriangleAlert,
  Video,
  Wifi,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ChannelAnalyzerChart } from '../components/ChannelAnalyzerChart';
import { DeviceTrackerModal } from '../components/DeviceTrackerModal';
import {
  FlipperButton,
  FlipperCard,
  FlipperLed,
  PixelDolphin,
} from '../components/FlipperComponents';
import {
  Esp32HeroImage,
  LiquidGlassActionButton,
  LiquidGlassAlertCard,
  LiquidGlassCard,
  LiquidGlassChip,
  LiquidGlassErrorBanner,
  LiquidGlassTextField,
  LiquidGlassTopHeader,
  ToggleSwitch,
} from '../components/LiquidGlassComponents';
import { isLocallyAdministeredMac } from '../data/formatters';
import {
  ConnectionState,
  QuickFilter,
  ScanMode,
  SignalStrength,
  SortOption,
  toSignalStrength,
  type ChannelRecommendation,
  type ModuleKey,
  type RogueApAlert,
  type ScannedDeviceItem,
  type SsidGroup,
  type WatchlistEvent,
} from '../data/models';
import { normalizeMac } from '../data/urlValidator';
import { getTrackerKey, type MainUiState } from '../state/useScanAnythingStore';
import { STRINGS } from '../strings';

const INTERVAL_OPTIONS = [5, 10, 30];

const SORT_LABELS: Array<{ value: SortOption; label: string }> = [
  { value: SortOption.RSSI_DESC, label: 'Sóng mạnh nhất' },
  { value: SortOption.RSSI_ASC, label: 'Sóng yếu nhất' },
  { value: SortOption.NAME_ASC, label: 'Tên A → Z' },
  { value: SortOption.CHANNEL_ASC, label: 'Theo kênh (1–13)' },
  { value: SortOption.SECURITY, label: 'Bảo mật (mở trước)' },
];

interface WavesScreenProps {
  state: MainUiState;
  filteredDevices: ScannedDeviceItem[];
  ssidGroups: SsidGroup[];
  rogueAlerts: RogueApAlert[];
  channelCounts: number[];
  channelRecommendation: ChannelRecommendation | null;
  hasActiveFilters: boolean;
  activeNewCount: number;
  activeVanishedCount: number;
  onScanWifi: () => void;
  onScanBle: () => void;
  onToggleAutoRefresh: (enabled: boolean) => void;
  onSelectInterval: (seconds: number) => void;
  onSearchChange: (query: string) => void;
  onSelectFilter: (filter: QuickFilter) => void;
  onSelectSort: (sort: SortOption) => void;
  onToggleGroupBySsid: (grouped: boolean) => void;
  onToggleChannel: (channel: number) => void;
  onResetFilters: () => void;
  onOpenTracker: (item: ScannedDeviceItem) => void;
  onCloseTracker: () => void;
  onSaveAliasClick: (mac: string, currentName: string | null) => void;
  onToggleWatchlist: (mac: string, label?: string) => void;
  onDismissWatchlistEvents: () => void;
  onSaveSnapshot: (note: string) => void;
  onCopyScanSummary: () => void;
  onExportCsv: () => void;
  onExportGpx: () => void;
  onNotify: (message: string) => void;
  onEnableDemoMode: () => void;
  onRetryConnect: () => void;
  onOpenSystemTab: () => void;
  onOpenModule: (key: ModuleKey) => void;
  onDismissError: () => void;
}

export function WavesScreen({
  state,
  filteredDevices,
  ssidGroups,
  rogueAlerts,
  channelCounts,
  channelRecommendation,
  hasActiveFilters,
  activeNewCount,
  activeVanishedCount,
  onScanWifi,
  onScanBle,
  onToggleAutoRefresh,
  onSelectInterval,
  onSearchChange,
  onSelectFilter,
  onSelectSort,
  onToggleGroupBySsid,
  onToggleChannel,
  onResetFilters,
  onOpenTracker,
  onCloseTracker,
  onSaveAliasClick,
  onToggleWatchlist,
  onDismissWatchlistEvents,
  onSaveSnapshot,
  onCopyScanSummary,
  onExportCsv,
  onExportGpx,
  onNotify,
  onEnableDemoMode,
  onRetryConnect,
  onOpenSystemTab,
  onOpenModule,
  onDismissError,
}: WavesScreenProps) {
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [snapshotNote, setSnapshotNote] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const subtitle = state.lastUpdatedLabel
    ? STRINGS.wavesLastUpdated(state.lastUpdatedLabel)
    : STRINGS.appSubtitle;
  const isWifiScanning = state.isScanning && state.scanningMode === ScanMode.WIFI;
  const isBleScanning = state.isScanning && state.scanningMode === ScanMode.BLE;

  const filters = useMemo(
    () =>
      state.scanMode === ScanMode.WIFI
        ? [
            QuickFilter.ALL,
            QuickFilter.WATCHLIST,
            QuickFilter.APPLE,
            QuickFilter.IOT_CAMERA,
            QuickFilter.OPEN,
            QuickFilter.RANDOM_MAC,
            QuickFilter.SAVED,
          ]
        : [
            QuickFilter.ALL,
            QuickFilter.WATCHLIST,
            QuickFilter.APPLE,
            QuickFilter.IOT_CAMERA,
            QuickFilter.RANDOM_MAC,
            QuickFilter.SAVED,
          ],
    [state.scanMode]
  );

  const watchlistSet = useMemo(() => new Set(state.watchlistMacs), [state.watchlistMacs]);
  const rawCount =
    state.scanMode === ScanMode.WIFI ? state.wifiNetworks.length : state.bleDevices.length;
  const hasAnyScanData = state.wifiNetworks.length > 0 || state.bleDevices.length > 0;
  const canExportGpx = hasAnyScanData && state.sensorSnapshot.gps.hasFix;

  const trackedTarget = state.trackedTarget;
  const trackedAlias = useMemo(() => {
    if (!trackedTarget) return null;
    const targetMac = normalizeMac(trackedTarget.mac);
    return state.aliases.find((a) => normalizeMac(a.mac) === targetMac)?.name ?? null;
  }, [state.aliases, trackedTarget]);

  const trackedBleDetails = useMemo(() => {
    if (!trackedTarget || trackedTarget.mode !== ScanMode.BLE) return null;
    const targetMac = normalizeMac(trackedTarget.mac);
    return state.bleDevices.find((d) => normalizeMac(d.mac) === targetMac) ?? null;
  }, [state.bleDevices, trackedTarget]);

  const trackedIsRandomized = trackedTarget
    ? trackedTarget.mode === ScanMode.BLE
      ? isLocallyAdministeredMac(trackedTarget.mac) ||
        Boolean(trackedBleDetails?.addressType.toLowerCase().includes('random'))
      : isLocallyAdministeredMac(trackedTarget.mac)
    : false;

  const trackedIsWatched = trackedTarget
    ? watchlistSet.has(normalizeMac(trackedTarget.mac))
    : false;

  const trackedSamples = trackedTarget
    ? (state.rssiHistory[getTrackerKey(trackedTarget.mode, trackedTarget.mac)] ?? [])
    : [];

  const handleSaveSnapshot = () => {
    onSaveSnapshot(snapshotNote);
    setSnapshotNote('');
    setShowSaveBar(false);
  };

  const toggleGroupExpanded = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex w-full flex-col gap-3">
      {trackedTarget && (
        <DeviceTrackerModal
          target={trackedTarget}
          samples={trackedSamples}
          hasAlias={Boolean(trackedAlias)}
          isScanning={state.isScanning}
          bleDetails={trackedBleDetails}
          isRandomizedMac={trackedIsRandomized}
          presenceFrames={state.presenceFrames[trackedTarget.mode]}
          isWatched={trackedIsWatched}
          onToggleWatch={() => onToggleWatchlist(trackedTarget.mac, trackedTarget.displayName)}
          onCopyMac={() => {
            void navigator.clipboard
              .writeText(trackedTarget.mac)
              .then(() => onNotify(`Đã sao chép MAC: ${trackedTarget.mac}`))
              .catch(() => onNotify('Không thể truy cập bộ nhớ tạm.'));
          }}
          onScanNow={trackedTarget.mode === ScanMode.WIFI ? onScanWifi : onScanBle}
          onEditAlias={() => onSaveAliasClick(trackedTarget.mac, trackedAlias)}
          onClose={onCloseTracker}
        />
      )}

      <LiquidGlassTopHeader
        title={STRINGS.appName}
        subtitle={subtitle}
        connectionState={state.connectionState}
        batteryPct={state.sensorSnapshot.loaded ? state.sensorSnapshot.power.batteryPct : null}
        gpsHasFix={state.sensorSnapshot.gps.hasFix}
        gpsSatellites={state.sensorSnapshot.gps.satellites}
        onStatusClick={onOpenSystemTab}
      />

      <FlipperCard variant="banner" className="w-full">
        <div className="flex w-full items-center gap-3.5 px-1">
          <PixelDolphin size="banner" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="font-mono text-[18px] leading-tight font-extrabold text-flipper-on-orange">
              {STRINGS.flipperGreeting}
            </p>
            <p className="font-mono text-[13px] leading-tight font-bold text-flipper-on-orange">
              {STRINGS.flipperReady}
            </p>
            <p className="font-mono text-[11px] leading-tight font-medium text-flipper-on-orange tabular-nums">
              {`Wi-Fi: ${state.wifiNetworks.length}  BLE: ${state.bleDevices.length}`}
            </p>
          </div>
          <FlipperLed color="green" size="md" />
        </div>
      </FlipperCard>

      <div className="grid w-full grid-cols-2 gap-2.5">
        <FlipperCard>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[12px] font-bold text-flipper-orange-glow">
                {STRINGS.flipperSubGhzTitle}
              </span>
              <FlipperLed color="orange" />
            </div>
            <span className="font-mono text-[11px] text-flipper-muted tabular-nums">
              {STRINGS.flipperSubGhzFreq}
            </span>
            <FlipperButton
              text={STRINGS.flipperSubGhzAction}
              isPrimary={false}
              onClick={() => onOpenModule('cc1101')}
              className="w-full"
            />
          </div>
        </FlipperCard>

        <FlipperCard>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[12px] font-bold text-flipper-orange-glow">
                {STRINGS.flipperIrTitle}
              </span>
              <FlipperLed color="red" />
            </div>
            <span className="font-mono text-[11px] text-flipper-muted">
              {STRINGS.flipperIrSub}
            </span>
            <FlipperButton
              text={STRINGS.flipperIrAction}
              isPrimary
              onClick={() => onOpenModule('ir')}
              className="w-full"
            />
          </div>
        </FlipperCard>
      </div>

      <LiquidGlassErrorBanner error={state.activeError} onDismiss={onDismissError} />

      <LiquidGlassCard className="w-full p-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <LiquidGlassActionButton
            text={isWifiScanning ? STRINGS.wavesScanningWifi : STRINGS.wavesScanWifi}
            onClick={onScanWifi}
            icon={Wifi}
            isLoading={isWifiScanning}
            enabled={!state.isUploadingOta}
            filled={state.scanMode === ScanMode.WIFI}
            tone="cyan"
            className="w-full"
            testId="scan_wifi_button"
          />
          <LiquidGlassActionButton
            text={isBleScanning ? STRINGS.wavesScanningBle : STRINGS.wavesScanBle}
            onClick={onScanBle}
            icon={Bluetooth}
            isLoading={isBleScanning}
            enabled={!state.isUploadingOta}
            filled={state.scanMode === ScanMode.BLE}
            tone="indigo"
            className="w-full"
            testId="scan_ble_button"
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <ToggleSwitch
              checked={state.autoRefreshEnabled}
              onChange={onToggleAutoRefresh}
              ariaLabel={STRINGS.cdAutoRefresh}
              testId="auto_refresh_switch"
            />
            <span className="truncate font-mono text-[13px] leading-[18px] font-medium text-ink-primary">
              {STRINGS.wavesAutoRefresh}
            </span>
          </div>
          <div className="flex shrink-0 items-center">
            {INTERVAL_OPTIONS.map((sec) => (
              <IntervalPill
                key={sec}
                label={STRINGS.wavesIntervalSeconds(sec)}
                selected={state.autoRefreshIntervalSec === sec}
                enabled={state.autoRefreshEnabled}
                onClick={() => onSelectInterval(sec)}
                testId={`interval_${sec}s_chip`}
              />
            ))}
          </div>
        </div>
      </LiquidGlassCard>

      {state.scanMode === ScanMode.WIFI && rogueAlerts.length > 0 && (
        <RogueApAlertBanner alerts={rogueAlerts} />
      )}

      {state.watchlistEvents.length > 0 && (
        <WatchlistEventsBanner
          events={state.watchlistEvents}
          onDismiss={onDismissWatchlistEvents}
        />
      )}

      {state.scanMode === ScanMode.WIFI && (
        <ChannelAnalyzerChart
          channelCounts={channelCounts}
          networks={state.wifiNetworks}
          selectedChannel={state.selectedChannel}
          recommendation={channelRecommendation}
          onToggleChannel={onToggleChannel}
        />
      )}

      <div className="flex flex-col gap-1.5">
        <LiquidGlassTextField
          value={state.searchQuery}
          onChange={onSearchChange}
          placeholder={STRINGS.wavesSearchPlaceholder}
          ariaLabel={STRINGS.wavesSearchPlaceholder}
          icon={Search}
          onClear={() => onSearchChange('')}
          className="w-full"
          testId="waves_search_input"
        />
        <div className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto">
          {filters.map((filter) => {
            const meta = getFilterMeta(filter);
            return (
              <LiquidGlassChip
                key={filter}
                label={meta.label}
                icon={meta.icon}
                selected={state.selectedFilter === filter}
                onClick={() => onSelectFilter(filter)}
                testId={`filter_${filter.toLowerCase()}`}
              />
            );
          })}
        </div>

        {/* Sort & SSID Grouping row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-[#FFF6E9]/16 bg-glass-input px-2.5 py-1.5 sm:max-w-[230px]">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-sky-accent" aria-hidden="true" />
            <label htmlFor="waves-sort-select" className="sr-only">
              Sắp xếp danh sách thiết bị
            </label>
            <select
              id="waves-sort-select"
              data-testid="waves_sort_select"
              value={state.sortOption}
              onChange={(e) => onSelectSort(e.target.value as SortOption)}
              className="w-full min-w-0 bg-glass-input font-mono text-[11.5px] font-medium text-ink-primary focus:outline-none"
            >
              {SORT_LABELS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#141311] text-ink-primary">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {state.scanMode === ScanMode.WIFI && (
            <button
              type="button"
              data-testid="group_ssid_toggle"
              aria-pressed={state.groupBySsid}
              onClick={() => onToggleGroupBySsid(!state.groupBySsid)}
              className={`inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 font-mono text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                state.groupBySsid
                  ? 'border-[#FF8200]/70 bg-[#FF8200]/22 text-white'
                  : 'border-[#FFF6E9]/18 bg-glass-subtle-top text-ink-secondary hover:border-[#FFF6E9]/35'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Gom SSID</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-mono text-[15px] leading-[21px] font-semibold text-ink-primary tabular-nums">
            {state.scanMode === ScanMode.WIFI
              ? STRINGS.wavesListHeaderWifi(filteredDevices.length)
              : STRINGS.wavesListHeaderBle(filteredDevices.length)}
          </h2>
          {activeNewCount > 0 && (
            <span className="inline-flex items-center rounded-full border border-[#7BD88F]/45 bg-[#7BD88F]/14 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-signal-strong tabular-nums">
              {`+${activeNewCount} mới`}
            </span>
          )}
          {activeVanishedCount > 0 && (
            <span className="inline-flex items-center rounded-full border border-[#9A8A72]/40 bg-[#9A8A72]/14 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ink-secondary tabular-nums">
              {`-${activeVanishedCount} rời đi`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="copy_scan_summary_button"
            disabled={!hasAnyScanData}
            onClick={onCopyScanSummary}
            className="inline-flex h-[34px] items-center gap-1 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-2.5 font-mono text-[11.5px] font-medium text-ink-primary whitespace-nowrap transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileText className="h-[14px] w-[14px] shrink-0 text-signal-strong" aria-hidden="true" />
            <span>Chép báo cáo</span>
          </button>
          <button
            type="button"
            data-testid="save_session_toggle_button"
            disabled={!hasAnyScanData}
            onClick={() => setShowSaveBar((v) => !v)}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-2.5 font-mono text-[11.5px] font-medium text-ink-primary whitespace-nowrap transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-[14px] w-[14px] shrink-0 text-cyan-accent" aria-hidden="true" />
            <span>Lưu phiên</span>
          </button>
          <button
            type="button"
            data-testid="export_gpx_button"
            disabled={!canExportGpx}
            title={canExportGpx ? 'Xuất GPX kèm tọa độ GPS' : 'Cần tín hiệu GPS và dữ liệu quét'}
            onClick={onExportGpx}
            className="inline-flex h-[34px] items-center gap-1 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-2.5 font-mono text-[11.5px] font-medium text-ink-primary whitespace-nowrap transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <MapPin className="h-[14px] w-[14px] shrink-0 text-violet-accent" aria-hidden="true" />
            <span>GPX</span>
          </button>
          <button
            type="button"
            data-testid="export_csv_button"
            disabled={filteredDevices.length === 0}
            onClick={onExportCsv}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-[#FFF6E9]/20 bg-glass-subtle-top px-2.5 font-mono text-[11.5px] font-medium text-ink-primary whitespace-nowrap transition-opacity hover:border-sky-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-[14px] w-[14px] shrink-0 text-sky-accent" aria-hidden="true" />
            <span>{STRINGS.wavesExportCsv}</span>
          </button>
        </div>
      </div>

      {showSaveBar && hasAnyScanData && (
        <LiquidGlassCard subtle accent="skySoft" className="w-full p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <LiquidGlassTextField
              value={snapshotNote}
              onChange={(v) => setSnapshotNote(v.slice(0, 80))}
              placeholder="Ghi chú phiên (VD: Tầng 2 quán cà phê)…"
              ariaLabel="Ghi chú phiên quét"
              maxLength={80}
              onSubmit={handleSaveSnapshot}
              className="flex-1"
              testId="save_session_note_input"
            />
            <div className="flex items-center gap-2">
              <LiquidGlassActionButton
                text="Lưu"
                icon={Save}
                onClick={handleSaveSnapshot}
                filled
                tone="cyan"
                className="flex-1 sm:flex-none"
                testId="save_session_confirm_button"
              />
              <button
                type="button"
                onClick={() => {
                  setShowSaveBar(false);
                  setSnapshotNote('');
                }}
                className="h-[48px] rounded-[12px] border border-[#FFF6E9]/18 px-3 font-mono text-[12px] text-ink-secondary hover:bg-white/5"
              >
                Hủy
              </button>
            </div>
          </div>
        </LiquidGlassCard>
      )}

      {filteredDevices.length === 0 ? (
        rawCount > 0 && hasActiveFilters ? (
          <NoMatchEmptyCard onResetFilters={onResetFilters} />
        ) : state.connectionState === ConnectionState.OFFLINE && !state.demoMode ? (
          <OfflineWelcomeCard
            baseUrl={state.baseUrl}
            onEnableDemo={onEnableDemoMode}
            onRetry={onRetryConnect}
          />
        ) : (
          <ReadyToScanCard
            scanMode={state.scanMode}
            isScanning={state.isScanning}
            onScan={state.scanMode === ScanMode.WIFI ? onScanWifi : onScanBle}
          />
        )
      ) : state.groupBySsid && state.scanMode === ScanMode.WIFI ? (
        <ul className="flex flex-col gap-3">
          {ssidGroups.map((group) => (
            <li key={group.key}>
              {group.items.length === 1 ? (
                <DeviceGlassCard
                  item={group.items[0]}
                  isWatched={watchlistSet.has(normalizeMac(group.items[0].mac))}
                  onToggleWatch={() =>
                    onToggleWatchlist(
                      group.items[0].mac,
                      group.items[0].alias ?? group.items[0].rawName
                    )
                  }
                  onOpenTracker={() => onOpenTracker(group.items[0])}
                  onSaveAlias={() => onSaveAliasClick(group.items[0].mac, group.items[0].alias)}
                />
              ) : (
                <SsidGroupCard
                  group={group}
                  expanded={Boolean(expandedGroups[group.key])}
                  watchlistSet={watchlistSet}
                  onToggle={() => toggleGroupExpanded(group.key)}
                  onToggleWatchlist={onToggleWatchlist}
                  onOpenTracker={onOpenTracker}
                  onSaveAliasClick={onSaveAliasClick}
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col gap-3">
          {filteredDevices.map((item) => (
            <li key={`${item.mode}_${item.mac}`}>
              <DeviceGlassCard
                item={item}
                isWatched={watchlistSet.has(normalizeMac(item.mac))}
                onToggleWatch={() => onToggleWatchlist(item.mac, item.alias ?? item.rawName)}
                onOpenTracker={() => onOpenTracker(item)}
                onSaveAlias={() => onSaveAliasClick(item.mac, item.alias)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function getFilterMeta(filter: QuickFilter): { label: string; icon?: LucideIcon } {
  switch (filter) {
    case QuickFilter.ALL:
      return { label: STRINGS.wavesFilterAll };
    case QuickFilter.WATCHLIST:
      return { label: STRINGS.wavesFilterWatchlist, icon: Bell };
    case QuickFilter.APPLE:
      return { label: STRINGS.wavesFilterApple, icon: Smartphone };
    case QuickFilter.IOT_CAMERA:
      return { label: STRINGS.wavesFilterIot, icon: Video };
    case QuickFilter.OPEN:
      return { label: STRINGS.wavesFilterOpen, icon: LockOpen };
    case QuickFilter.RANDOM_MAC:
      return { label: STRINGS.wavesFilterRandomMac, icon: Shuffle };
    case QuickFilter.SAVED:
      return { label: STRINGS.wavesFilterSaved, icon: Bookmark };
  }
}

function IntervalPill({
  label,
  selected,
  enabled,
  onClick,
  testId,
}: {
  label: string;
  selected: boolean;
  enabled: boolean;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={selected}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center"
    >
      <span
        className={`flex h-[30px] w-[40px] items-center justify-center rounded-full border font-mono text-[11px] tabular-nums transition-colors ${
          enabled ? 'opacity-100' : 'opacity-55'
        } ${
          selected
            ? 'border-[#FF8200]/70 bg-[#FF8200]/28 font-bold text-white'
            : 'border-[#FFF6E9]/16 bg-glass-input/70 font-medium text-ink-secondary hover:border-[#FFF6E9]/30'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

function RogueApAlertBanner({ alerts }: { alerts: RogueApAlert[] }) {
  return (
    <LiquidGlassAlertCard className="w-full" testId="rogue_ap_alert_banner">
      <div className="flex items-center gap-2.5">
        <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-signal-weak/22">
          <TriangleAlert className="h-5 w-5 text-rose-error" aria-hidden="true" />
        </div>
        <h3 className="font-mono text-[15px] leading-[21px] font-bold text-on-rose-container">
          {STRINGS.wavesRogueTitle}
        </h3>
      </div>
      <p className="mt-1.5 font-sans text-[12px] leading-4 text-on-rose-container/90">
        {STRINGS.wavesRogueBody(alerts.length)}
      </p>
      <ul className="mt-1.5 flex flex-col gap-0.5">
        {alerts.map((alert) => {
          const encList = alert.encryptionTypes
            .map((enc) => (enc === 'OPEN' ? STRINGS.wavesEncOpen : enc))
            .join(' / ');
          return (
            <li
              key={alert.ssid}
              className="font-mono text-[12px] leading-4 font-semibold text-white"
            >
              {`• ${STRINGS.wavesRogueItem(alert.ssid, encList)}`}
            </li>
          );
        })}
      </ul>
    </LiquidGlassAlertCard>
  );
}

function WatchlistEventsBanner({
  events,
  onDismiss,
}: {
  events: WatchlistEvent[];
  onDismiss: () => void;
}) {
  return (
    <div
      data-testid="watchlist_events_banner"
      className="rounded-[18px] border border-[#FFB020]/45 bg-[#FFB020]/10 px-3.5 py-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 shrink-0 text-signal-medium" aria-hidden="true" />
          <h3 className="font-mono text-[13px] font-bold text-ink-primary">
            Biến động danh sách theo dõi
          </h3>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo theo dõi"
          className="flex h-7 w-7 items-center justify-center rounded-full text-ink-secondary hover:bg-white/10 hover:text-ink-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <ul className="mt-1.5 flex flex-col gap-1 font-mono text-[11px] tabular-nums">
        {events.slice(0, 4).map((ev) => (
          <li key={ev.id} className="flex items-center justify-between gap-2">
            <span className="truncate text-ink-primary">
              <span
                className={
                  ev.kind === 'joined' ? 'font-bold text-signal-strong' : 'font-bold text-rose-error'
                }
              >
                {ev.kind === 'joined' ? '+ Xuất hiện: ' : '− Rời đi: '}
              </span>
              {ev.label}
            </span>
            <span className="shrink-0 text-[10px] text-ink-muted">{ev.timeLabel}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SsidGroupCard({
  group,
  expanded,
  watchlistSet,
  onToggle,
  onToggleWatchlist,
  onOpenTracker,
  onSaveAliasClick,
}: {
  group: SsidGroup;
  expanded: boolean;
  watchlistSet: Set<string>;
  onToggle: () => void;
  onToggleWatchlist: (mac: string, label?: string) => void;
  onOpenTracker: (item: ScannedDeviceItem) => void;
  onSaveAliasClick: (mac: string, currentName: string | null) => void;
}) {
  const sigStyle = SIGNAL_STYLES[toSignalStrength(group.bestRssi)];
  return (
    <LiquidGlassCard
      noPadding
      accent={group.hasRogue ? 'rose' : 'skySoft'}
      className="w-full"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-white/[0.03]"
      >
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border ${sigStyle.box}`}
        >
          <Layers className={`h-5 w-5 ${sigStyle.iconText}`} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[15px] leading-[21px] font-bold text-ink-primary">
            {group.isHidden ? STRINGS.wavesHiddenSsid : group.ssid}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <MetaMiniTag text={`${group.items.length} điểm phát (BSSID)`} tone="sky" />
            {group.channels.length > 0 && (
              <MetaMiniTag text={`Kênh ${group.channels.join(', ')}`} tone="violet" />
            )}
            {group.hasNew && <MetaMiniTag text="Mới" tone="green" />}
            {group.hasRogue && <MetaMiniTag text={STRINGS.wavesRogueChip} tone="rose" />}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`font-mono text-[12.5px] font-bold tabular-nums ${sigStyle.iconText}`}>
            {STRINGS.wavesRssiDbm(group.bestRssi)}
          </span>
          {expanded ? (
            <ChevronUp className="h-5 w-5 text-ink-secondary" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 text-ink-secondary" aria-hidden="true" />
          )}
        </div>
      </button>
      {expanded && (
        <div className="flex flex-col gap-2 border-t border-[#FFF6E9]/10 bg-[#0D0E10]/55 p-2.5">
          {group.items.map((item) => (
            <DeviceGlassCard
              key={`${item.mode}_${item.mac}`}
              item={item}
              isWatched={watchlistSet.has(normalizeMac(item.mac))}
              onToggleWatch={() => onToggleWatchlist(item.mac, item.alias ?? item.rawName)}
              onOpenTracker={() => onOpenTracker(item)}
              onSaveAlias={() => onSaveAliasClick(item.mac, item.alias)}
            />
          ))}
        </div>
      )}
    </LiquidGlassCard>
  );
}

const SIGNAL_STYLES: Record<SignalStrength, { box: string; iconText: string; barHex: string }> = {
  [SignalStrength.STRONG]: {
    box: 'bg-[#7BD88F]/14 border-[#7BD88F]/35',
    iconText: 'text-[#7BD88F]',
    barHex: '#7BD88F',
  },
  [SignalStrength.MEDIUM]: {
    box: 'bg-[#FFB020]/14 border-[#FFB020]/35',
    iconText: 'text-[#FFB020]',
    barHex: '#FFB020',
  },
  [SignalStrength.WEAK]: {
    box: 'bg-[#FF5A4E]/14 border-[#FF5A4E]/35',
    iconText: 'text-[#FF5A4E]',
    barHex: '#FF5A4E',
  },
};

function DeviceGlassCard({
  item,
  isWatched,
  onToggleWatch,
  onOpenTracker,
  onSaveAlias,
}: {
  item: ScannedDeviceItem;
  isWatched: boolean;
  onToggleWatch: () => void;
  onOpenTracker: () => void;
  onSaveAlias: () => void;
}) {
  const strength = toSignalStrength(item.rssi);
  const sigStyle = SIGNAL_STYLES[strength];
  const hasAlias = Boolean(item.alias && item.alias.trim().length > 0);
  const displayTitle = hasAlias
    ? (item.alias ?? '')
    : item.rawName.trim().length > 0
      ? item.rawName
      : item.mode === ScanMode.WIFI
        ? STRINGS.wavesHiddenSsid
        : STRINGS.wavesUnnamedBle;
  const isUnnamed = !hasAlias && item.rawName.trim().length === 0;

  return (
    <LiquidGlassCard
      subtle={!item.isRogueSuspect}
      accent={item.isRogueSuspect ? 'rose' : hasAlias ? 'sky' : 'none'}
      className="w-full p-3.5"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenTracker}
          aria-label={`Dò tín hiệu RSSI cho ${displayTitle}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-[10px] text-left transition-opacity hover:opacity-90"
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border ${sigStyle.box}`}
          >
            {item.mode === ScanMode.WIFI ? (
              <Wifi className={`h-[22px] w-[22px] ${sigStyle.iconText}`} aria-hidden="true" />
            ) : (
              <Bluetooth className={`h-[22px] w-[22px] ${sigStyle.iconText}`} aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p
                className={`truncate font-mono text-[15px] leading-[21px] font-semibold ${
                  isUnnamed ? 'text-ink-secondary' : 'text-ink-primary'
                }`}
              >
                {`▸ ${displayTitle}`}
              </p>
              {hasAlias && (
                <Bookmark
                  className="h-3.5 w-3.5 shrink-0 fill-sky-accent text-sky-accent"
                  aria-hidden="true"
                />
              )}
            </div>
            {hasAlias && item.rawName.trim().length > 0 && (
              <p className="truncate font-sans text-[12px] leading-4 text-ink-secondary">
                {item.rawName}
              </p>
            )}
            <p className="mt-0.5 truncate font-mono text-[11.5px] leading-4 text-ink-muted tabular-nums">
              {item.vendor ? `${item.mac} • ${item.vendor}` : item.mac}
            </p>
            {(item.channel !== null ||
              item.encryption !== null ||
              item.isRogueSuspect ||
              item.isNew ||
              item.isRandomizedMac) && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {item.isNew && <MetaMiniTag text="Mới" tone="green" />}
                {item.channel !== null && (
                  <MetaMiniTag text={STRINGS.wavesChannelShort(item.channel)} tone="sky" />
                )}
                {item.encryption !== null && (
                  <MetaMiniTag
                    text={item.isOpen ? STRINGS.wavesEncOpen : item.encryption}
                    tone={item.isOpen ? 'medium' : 'violet'}
                    icon={item.isOpen ? LockOpen : Lock}
                  />
                )}
                {item.isRandomizedMac && (
                  <MetaMiniTag text="MAC ngẫu nhiên" tone="violet" icon={Shuffle} />
                )}
                {item.isRogueSuspect && <MetaMiniTag text={STRINGS.wavesRogueChip} tone="rose" />}
              </div>
            )}
          </div>
        </button>

        <div className="flex shrink-0 flex-col items-end justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <SignalBars rssi={item.rssi} colorHex={sigStyle.barHex} />
            <span
              className={`font-mono text-[12.5px] leading-4 font-bold tabular-nums whitespace-nowrap ${sigStyle.iconText}`}
            >
              {STRINGS.wavesRssiDbm(item.rssi)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-pressed={isWatched}
              aria-label={isWatched ? `Bỏ theo dõi ${displayTitle}` : `Theo dõi ${displayTitle}`}
              onClick={onToggleWatch}
              className={`flex h-[30px] w-[30px] items-center justify-center rounded-full border transition-colors ${
                isWatched
                  ? 'border-[#FFB020]/65 bg-[#FFB020]/18 text-signal-medium'
                  : 'border-[#FFF6E9]/18 bg-glass-input text-ink-muted hover:border-[#FFB020]/45 hover:text-ink-primary'
              }`}
            >
              {isWatched ? (
                <BellRing className="h-[13px] w-[13px]" aria-hidden="true" />
              ) : (
                <Bell className="h-[13px] w-[13px]" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenTracker}
              aria-label={`Mở đồ thị dò RSSI ${displayTitle}`}
              className="inline-flex h-[30px] items-center gap-1 rounded-full border border-[#FFF6E9]/18 bg-glass-input px-2 font-mono text-[10.5px] font-medium text-cyan-accent transition-colors hover:border-sky-accent/55"
            >
              <Crosshair className="h-[12px] w-[12px]" aria-hidden="true" />
              <span>Dò</span>
            </button>
            <button
              type="button"
              aria-label={STRINGS.cdSaveAlias(item.mac)}
              onClick={onSaveAlias}
              className={`inline-flex h-[30px] items-center gap-1 rounded-full border px-2 font-mono text-[11px] font-medium whitespace-nowrap transition-colors ${
                hasAlias
                  ? 'border-[#FF8200]/55 bg-[#FF8200]/20 text-white'
                  : 'border-[#FFF6E9]/20 bg-glass-subtle-top text-ink-primary hover:border-sky-accent/45'
              }`}
            >
              {hasAlias ? (
                <Bookmark
                  className="h-[13px] w-[13px] fill-sky-accent text-sky-accent"
                  aria-hidden="true"
                />
              ) : (
                <BookmarkPlus className="h-[13px] w-[13px] text-ink-secondary" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {hasAlias ? STRINGS.wavesActionEditAlias : STRINGS.wavesActionSave}
              </span>
            </button>
          </div>
        </div>
      </div>
    </LiquidGlassCard>
  );
}

type TagTone = 'sky' | 'medium' | 'violet' | 'rose' | 'green';

const TAG_TONE_CLASS: Record<TagTone, string> = {
  sky: 'bg-[#FF8200]/13 border-[#FF8200]/34 text-[#FF8200]',
  medium: 'bg-[#FFB020]/13 border-[#FFB020]/34 text-[#FFB020]',
  violet: 'bg-[#FFC98A]/13 border-[#FFC98A]/34 text-[#FFC98A]',
  rose: 'bg-[#FF5A4E]/13 border-[#FF5A4E]/34 text-[#FF5A4E]',
  green: 'bg-[#7BD88F]/14 border-[#7BD88F]/40 text-[#7BD88F]',
};

function MetaMiniTag({
  text,
  tone,
  icon: Icon,
}: {
  text: string;
  tone: TagTone;
  icon?: LucideIcon;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[8px] border px-[7px] py-[3px] font-mono text-[10.5px] leading-[13px] font-medium whitespace-nowrap ${TAG_TONE_CLASS[tone]}`}
    >
      {Icon && <Icon className="h-[11px] w-[11px] shrink-0" aria-hidden="true" />}
      <span>{text}</span>
    </span>
  );
}

function SignalBars({ rssi, colorHex }: { rssi: number; colorHex: string }) {
  const activeBars = rssi >= -55 ? 4 : rssi >= -66 ? 3 : rssi >= -78 ? 2 : 1;
  const heights = [4.5, 7.3, 10.1, 13];
  return (
    <svg
      width="16"
      height="13"
      viewBox="0 0 16 13"
      role="img"
      aria-label={STRINGS.cdSignalLevel(rssi)}
      className="shrink-0"
    >
      {heights.map((h, i) => (
        <rect
          key={i}
          x={i * 4.5}
          y={13 - h}
          width={2.5}
          height={h}
          rx={1}
          fill={i < activeBars ? colorHex : 'rgba(255, 246, 233, 0.14)'}
        />
      ))}
    </svg>
  );
}

function OfflineWelcomeCard({
  baseUrl,
  onEnableDemo,
  onRetry,
}: {
  baseUrl: string;
  onEnableDemo: () => void;
  onRetry: () => void;
}) {
  return (
    <LiquidGlassCard noPadding className="w-full">
      <div className="relative h-[148px] w-full">
        <Esp32HeroImage heightClass="h-full" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-transparent to-[#141311]/92"
        />
      </div>
      <div className="px-[18px] pb-[18px]">
        <h3 className="font-mono text-[18px] leading-6 font-semibold text-ink-primary">
          {STRINGS.wavesEmptyOfflineTitle}
        </h3>
        <p className="mt-1.5 font-sans text-[13.5px] leading-[19px] text-ink-secondary">
          {STRINGS.wavesEmptyOfflineBody(baseUrl)}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <LiquidGlassActionButton
            text={STRINGS.wavesEmptyEnableDemo}
            onClick={onEnableDemo}
            icon={Sparkles}
            filled
            tone="violet"
            className="w-full"
            testId="enable_demo_quick_button"
          />
          <LiquidGlassActionButton
            text={STRINGS.wavesEmptyRetry}
            onClick={onRetry}
            icon={RefreshCw}
            filled={false}
            tone="sky"
            className="w-full"
            testId="retry_connect_button"
          />
        </div>
      </div>
    </LiquidGlassCard>
  );
}

function NoMatchEmptyCard({ onResetFilters }: { onResetFilters: () => void }) {
  return (
    <LiquidGlassCard className="w-full p-6">
      <div className="flex flex-col items-center text-center">
        <Search className="h-[34px] w-[34px] text-sky-accent" aria-hidden="true" />
        <h3 className="mt-2.5 font-mono text-[15px] leading-[21px] font-semibold text-ink-primary">
          {STRINGS.wavesEmptyNoMatchTitle}
        </h3>
        <p className="mt-1 font-sans text-[12px] leading-4 text-ink-secondary">
          {STRINGS.wavesEmptyNoMatchBody}
        </p>
        <LiquidGlassActionButton
          text={STRINGS.wavesEmptyResetFilter}
          onClick={onResetFilters}
          filled={false}
          tone="sky"
          className="mt-3.5"
          testId="reset_filters_button"
        />
      </div>
    </LiquidGlassCard>
  );
}

function ReadyToScanCard({
  scanMode,
  isScanning,
  onScan,
}: {
  scanMode: ScanMode;
  isScanning: boolean;
  onScan: () => void;
}) {
  return (
    <LiquidGlassCard className="w-full p-6">
      <div className="flex flex-col items-center text-center">
        <Radar className="h-9 w-9 text-sky-accent" aria-hidden="true" />
        <h3 className="mt-2.5 font-mono text-[15px] leading-[21px] font-semibold text-ink-primary">
          {STRINGS.wavesEmptyNoScanTitle}
        </h3>
        <p className="mt-1 font-sans text-[12px] leading-4 text-ink-secondary">
          {STRINGS.wavesEmptyNoScanBody}
        </p>
        <LiquidGlassActionButton
          text={scanMode === ScanMode.WIFI ? STRINGS.wavesScanWifi : STRINGS.wavesScanBle}
          onClick={onScan}
          isLoading={isScanning}
          filled
          tone={scanMode === ScanMode.WIFI ? 'cyan' : 'indigo'}
          className="mt-3.5"
        />
      </div>
    </LiquidGlassCard>
  );
}
