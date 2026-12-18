import { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Cpu,
  Eye,
  EyeOff,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import {
  LiquidGlassActionButton,
  LiquidGlassCard,
  LiquidGlassChip,
  LiquidGlassErrorBanner,
  LiquidGlassTopHeader,
  StatusPillBadge,
  type CardAccent,
  type StatusTone,
} from '../components/LiquidGlassComponents';
import { ModuleWorkbenchModal } from '../components/ModuleWorkbenchModal';
import {
  BusType,
  ModuleCategory,
  TagProtocol,
  type ModuleKey,
  type SavedTagRecord,
} from '../data/models';
import {
  MODULE_CATALOG,
  getModuleByKey,
  type ModuleAccent,
  type ModuleDefinition,
} from '../data/moduleCatalog';
import type { MainUiState } from '../state/useScanAnythingStore';
import { STRINGS } from '../strings';

const CATEGORY_TABS: Array<{ value: ModuleCategory; label: string }> = [
  { value: ModuleCategory.ALL, label: 'Tất cả' },
  { value: ModuleCategory.RF, label: 'RF & Định vị' },
  { value: ModuleCategory.SENSORS, label: 'Cảm biến' },
  { value: ModuleCategory.BUS, label: 'Bus & Chẩn đoán' },
  { value: ModuleCategory.PERIPHERALS, label: 'Ngoại vi' },
];

interface ProtocolsScreenProps {
  state: MainUiState;
  pendingModuleKey: ModuleKey | null;
  onConsumePendingModule: () => void;
  onRefreshModules: () => void;
  onToggleModuleHidden: (key: ModuleKey) => void;
  onResetHiddenModules: () => void;
  onSetShowPinouts: (show: boolean) => void;
  onRefreshSensors: () => void;
  onExportGpx: () => void;
  onScanI2c: () => void;
  onScanNrf24: () => void;
  onResetNrfMaxHold: () => void;
  onScanSubGhz: (band?: 315 | 433 | 868) => void;
  onResetSubGhzMaxHold: () => void;
  onPingLora: (freqMhz: number) => void;
  onScanTag: (protocol: TagProtocol) => void;
  onSaveTag: (record: SavedTagRecord) => void;
  onSendIr: (record: SavedTagRecord) => void;
  onRefreshBusLogs: (bus: BusType) => void;
  onClearBusLogs: (bus: BusType) => void;
  onTestBuzzer: (freqHz: number, durationMs: number) => void;
  onNotify: (message: string) => void;
  onOpenSystemTab: () => void;
  onDismissError: () => void;
}

export function ProtocolsScreen({
  state,
  pendingModuleKey,
  onConsumePendingModule,
  onRefreshModules,
  onToggleModuleHidden,
  onResetHiddenModules,
  onSetShowPinouts,
  onRefreshSensors,
  onExportGpx,
  onScanI2c,
  onScanNrf24,
  onResetNrfMaxHold,
  onScanSubGhz,
  onResetSubGhzMaxHold,
  onPingLora,
  onScanTag,
  onSaveTag,
  onSendIr,
  onRefreshBusLogs,
  onClearBusLogs,
  onTestBuzzer,
  onNotify,
  onOpenSystemTab,
  onDismissError,
}: ProtocolsScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory>(ModuleCategory.ALL);
  const [customizeMode, setCustomizeMode] = useState(false);
  const [activeModuleKey, setActiveModuleKey] = useState<ModuleKey | null>(null);

  useEffect(() => {
    if (pendingModuleKey) {
      setActiveModuleKey(pendingModuleKey);
      onConsumePendingModule();
    }
  }, [onConsumePendingModule, pendingModuleKey]);

  const hiddenSet = useMemo(() => new Set<ModuleKey>(state.hiddenModules), [state.hiddenModules]);
  const modules = state.moduleStatus;

  const { visibleCatalog, visibleTotal, visibleReady } = useMemo(() => {
    const nonHiddenAll = MODULE_CATALOG.filter((m) => !hiddenSet.has(m.key));
    const ready = nonHiddenAll.filter((m) => Boolean(modules[m.key])).length;
    const filtered = MODULE_CATALOG.filter((m) => {
      if (selectedCategory !== ModuleCategory.ALL && m.category !== selectedCategory) return false;
      if (!customizeMode && hiddenSet.has(m.key)) return false;
      return true;
    });
    return {
      visibleCatalog: filtered,
      visibleTotal: nonHiddenAll.length,
      visibleReady: ready,
    };
  }, [customizeMode, hiddenSet, modules, selectedCategory]);

  const activeModule = activeModuleKey ? getModuleByKey(activeModuleKey) : undefined;
  const canExportGpx = state.wifiNetworks.length > 0 || state.bleDevices.length > 0;

  return (
    <div className="flex w-full flex-col gap-3">
      {activeModule && (
        <ModuleWorkbenchModal
          module={activeModule}
          available={Boolean(modules[activeModule.key])}
          loaded={modules.loaded}
          demoMode={state.demoMode}
          sensorSnapshot={state.sensorSnapshot}
          envTempHistory={state.envTempHistory}
          isLoadingSensors={state.isLoadingSensors}
          i2cDevices={state.i2cDevices}
          hasScannedI2c={state.hasScannedI2c}
          isScanningI2c={state.isScanningI2c}
          nrfSpectrum={state.nrfSpectrum}
          nrfHistory={state.nrfHistory}
          nrfMaxHold={state.nrfMaxHold}
          isScanningNrf={state.isScanningNrf}
          subGhzBand={state.subGhzBand}
          subGhzSpectrum={state.subGhzSpectrum}
          subGhzHistory={state.subGhzHistory}
          subGhzMaxHold={state.subGhzMaxHold}
          isScanningSubGhz={state.isScanningSubGhz}
          loraStatus={state.loraStatus}
          isPingingLora={state.isPingingLora}
          lastReadTag={state.lastReadTag}
          isScanningTag={state.isScanningTag}
          isSendingIr={state.isSendingIr}
          busLogs={state.busLogs}
          isLoadingBusLogs={state.isLoadingBusLogs}
          isBuzzing={state.isBuzzing}
          canExportGpx={canExportGpx}
          onRefreshSensors={onRefreshSensors}
          onExportGpx={onExportGpx}
          onScanI2c={onScanI2c}
          onScanNrf24={onScanNrf24}
          onResetNrfMaxHold={onResetNrfMaxHold}
          onScanSubGhz={onScanSubGhz}
          onResetSubGhzMaxHold={onResetSubGhzMaxHold}
          onPingLora={onPingLora}
          onScanTag={onScanTag}
          onSaveTag={onSaveTag}
          onSendIr={onSendIr}
          onRefreshBusLogs={onRefreshBusLogs}
          onClearBusLogs={onClearBusLogs}
          onTestBuzzer={onTestBuzzer}
          onNotify={onNotify}
          onClose={() => setActiveModuleKey(null)}
        />
      )}

      <LiquidGlassTopHeader
        title={STRINGS.protocolsTitle}
        subtitle={STRINGS.protocolsSubtitle}
        connectionState={state.connectionState}
        batteryPct={state.sensorSnapshot.loaded ? state.sensorSnapshot.power.batteryPct : null}
        gpsHasFix={state.sensorSnapshot.gps.hasFix}
        gpsSatellites={state.sensorSnapshot.gps.satellites}
        onStatusClick={onOpenSystemTab}
      />

      <LiquidGlassErrorBanner error={state.activeError} onDismiss={onDismissError} />

      {/* Summary & Refresh bar */}
      <LiquidGlassCard className="w-full">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-mono text-[17px] leading-6 font-semibold text-ink-primary tabular-nums">
              {modules.loaded
                ? STRINGS.protocolsSummaryCount(visibleReady, visibleTotal)
                : STRINGS.protocolsUnknown}
            </h2>
            <p className="mt-0.5 font-mono text-[11.5px] leading-4 text-ink-muted tabular-nums">
              {hiddenSet.size > 0
                ? `/api/status · Tổng ${MODULE_CATALOG.length} (${hiddenSet.size} đang ẩn)`
                : `/api/status · ${MODULE_CATALOG.length} mô-đun hỗ trợ`}
            </p>
          </div>
          <LiquidGlassActionButton
            text={STRINGS.protocolsRefresh}
            onClick={onRefreshModules}
            icon={RefreshCw}
            isLoading={state.isLoadingModules}
            filled
            tone="cyan"
            testId="protocols_refresh_button"
          />
        </div>
      </LiquidGlassCard>

      {/* Category filter chips */}
      <div className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto">
        {CATEGORY_TABS.map((tab) => (
          <LiquidGlassChip
            key={tab.value}
            label={tab.label}
            selected={selectedCategory === tab.value}
            onClick={() => setSelectedCategory(tab.value)}
            testId={`protocol_cat_${tab.value.toLowerCase()}`}
          />
        ))}
      </div>

      {/* Pinout & Customize controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="toggle_pinouts_button"
            aria-pressed={state.showPinouts}
            onClick={() => onSetShowPinouts(!state.showPinouts)}
            className={`inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 font-mono text-[11.5px] font-medium whitespace-nowrap transition-colors ${
              state.showPinouts
                ? 'border-[#FF8200]/70 bg-[#FF8200]/22 text-white'
                : 'border-[#FFF6E9]/18 bg-glass-subtle-top text-ink-secondary hover:border-[#FFF6E9]/35'
            }`}
          >
            <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Hiện sơ đồ chân</span>
          </button>

          <button
            type="button"
            data-testid="toggle_customize_modules_button"
            aria-pressed={customizeMode}
            onClick={() => setCustomizeMode((v) => !v)}
            className={`inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 font-mono text-[11.5px] font-medium whitespace-nowrap transition-colors ${
              customizeMode
                ? 'border-[#FFB020]/70 bg-[#FFB020]/22 text-white'
                : 'border-[#FFF6E9]/18 bg-glass-subtle-top text-ink-secondary hover:border-[#FFF6E9]/35'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{customizeMode ? 'Xong tùy chỉnh' : 'Tùy chỉnh hiển thị'}</span>
          </button>
        </div>

        {hiddenSet.size > 0 && (
          <button
            type="button"
            onClick={onResetHiddenModules}
            className="inline-flex h-[34px] items-center gap-1 font-mono text-[11.5px] font-medium text-sky-accent hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hiện tất cả</span>
          </button>
        )}
      </div>

      {/* Module list */}
      {visibleCatalog.length === 0 ? (
        <LiquidGlassCard className="w-full p-6 text-center">
          <p className="font-mono text-[13px] font-semibold text-ink-primary">
            Không có mô-đun nào đang hiển thị trong mục này.
          </p>
          <p className="mt-1 font-sans text-[12px] text-ink-secondary">
            Bật "Tùy chỉnh hiển thị" hoặc nhấn "Hiện tất cả" để khôi phục các thẻ đã ẩn.
          </p>
        </LiquidGlassCard>
      ) : (
        <ul className="flex flex-col gap-3">
          {visibleCatalog.map((mod) => (
            <li key={mod.key}>
              <ProtocolModuleCard
                module={mod}
                available={Boolean(modules[mod.key])}
                loaded={modules.loaded}
                showPinout={state.showPinouts}
                customizeMode={customizeMode}
                isHidden={hiddenSet.has(mod.key)}
                onOpen={() => setActiveModuleKey(mod.key)}
                onToggleHidden={() => onToggleModuleHidden(mod.key)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const MODULE_ACCENT_STYLES: Record<
  ModuleAccent,
  {
    card: CardAccent;
    boxReady: string;
    boxIdle: string;
    iconReady: string;
    iconIdle: string;
    specReady: string;
    specIdle: string;
  }
> = {
  rose: {
    card: 'rose',
    boxReady: 'from-[#FF5A4E]/34 to-[#FF5A4E]/12 border-[#FF5A4E]/60',
    boxIdle: 'from-[#FF5A4E]/12 to-[#FF5A4E]/4 border-[#FF5A4E]/20',
    iconReady: 'text-[#FF5A4E]',
    iconIdle: 'text-[#FF5A4E]/55',
    specReady: 'text-[#FF5A4E]/95',
    specIdle: 'text-[#FF5A4E]/65',
  },
  cyan: {
    card: 'cyan',
    boxReady: 'from-[#FF9E2C]/34 to-[#FF9E2C]/12 border-[#FF9E2C]/60',
    boxIdle: 'from-[#FF9E2C]/12 to-[#FF9E2C]/4 border-[#FF9E2C]/20',
    iconReady: 'text-[#FF9E2C]',
    iconIdle: 'text-[#FF9E2C]/55',
    specReady: 'text-[#FF9E2C]/95',
    specIdle: 'text-[#FF9E2C]/65',
  },
  violet: {
    card: 'violet',
    boxReady: 'from-[#FFC98A]/34 to-[#FFC98A]/12 border-[#FFC98A]/60',
    boxIdle: 'from-[#FFC98A]/12 to-[#FFC98A]/4 border-[#FFC98A]/20',
    iconReady: 'text-[#FFC98A]',
    iconIdle: 'text-[#FFC98A]/55',
    specReady: 'text-[#FFC98A]/95',
    specIdle: 'text-[#FFC98A]/65',
  },
  teal: {
    card: 'teal',
    boxReady: 'from-[#FF8200]/34 to-[#FF8200]/12 border-[#FF8200]/60',
    boxIdle: 'from-[#FF8200]/12 to-[#FF8200]/4 border-[#FF8200]/20',
    iconReady: 'text-[#FF8200]',
    iconIdle: 'text-[#FF8200]/55',
    specReady: 'text-[#FF8200]/95',
    specIdle: 'text-[#FF8200]/65',
  },
};

function getModuleStatusBadge(available: boolean, loaded: boolean): { text: string; tone: StatusTone } {
  if (!loaded) return { text: STRINGS.protocolsUnknown, tone: 'muted' };
  if (available) return { text: STRINGS.protocolsReady, tone: 'strong' };
  return { text: STRINGS.protocolsWaiting, tone: 'medium' };
}

function ProtocolModuleCard({
  module,
  available,
  loaded,
  showPinout,
  customizeMode,
  isHidden,
  onOpen,
  onToggleHidden,
}: {
  module: ModuleDefinition;
  available: boolean;
  loaded: boolean;
  showPinout: boolean;
  customizeMode: boolean;
  isHidden: boolean;
  onOpen: () => void;
  onToggleHidden: () => void;
}) {
  const Icon = module.icon;
  const isReady = loaded && available;
  const styles = MODULE_ACCENT_STYLES[module.accent];
  const badge = getModuleStatusBadge(available, loaded);
  const isInteractive = module.workbench !== 'info';

  return (
    <LiquidGlassCard
      subtle={!isReady || isHidden}
      accent={isReady && !isHidden ? styles.card : 'none'}
      className={`w-full p-4 transition-opacity ${isHidden ? 'opacity-50' : 'opacity-100'}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] border bg-gradient-to-br ${
            isReady ? styles.boxReady : styles.boxIdle
          }`}
        >
          <Icon
            className={`h-6 w-6 ${isReady ? styles.iconReady : styles.iconIdle}`}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[14.5px] leading-[20px] font-bold text-ink-primary">
              {module.title}
            </h3>
            <StatusPillBadge text={badge.text} tone={badge.tone} />
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span
              className={`font-mono text-[11px] leading-[14px] font-medium tracking-[0.2px] ${
                isReady ? styles.specReady : styles.specIdle
              }`}
            >
              {module.spec}
            </span>
            <span className="rounded-[6px] border border-[#FFF6E9]/16 bg-glass-input px-1.5 py-[1px] font-mono text-[10px] font-semibold text-ink-secondary">
              {module.bus}
            </span>
          </div>

          <p className="mt-1.5 font-sans text-[12px] leading-4 text-ink-secondary">
            {module.description}
          </p>

          {showPinout && (
            <p className="mt-2 rounded-[8px] border border-[#FFF6E9]/12 bg-glass-input px-2.5 py-1.5 font-mono text-[10.5px] leading-[15px] text-ink-muted break-words">
              <strong className="text-ink-secondary">Pinout:</strong> {module.pinout}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[10.5px] text-ink-muted">
              {module.endpoint}
            </span>

            {customizeMode ? (
              <button
                type="button"
                onClick={onToggleHidden}
                aria-pressed={isHidden}
                className={`inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] font-semibold transition-colors ${
                  isHidden
                    ? 'border-[#7BD88F]/45 bg-[#7BD88F]/14 text-signal-strong'
                    : 'border-[#FFF6E9]/22 bg-glass-input text-ink-primary hover:border-[#FF5A4E]/50'
                }`}
              >
                {isHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hiện lại</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ẩn thẻ</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                data-testid={`open_module_${module.key}`}
                onClick={onOpen}
                className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-full border border-[#FF8200]/45 bg-[#FF8200]/16 px-3 font-mono text-[11px] font-semibold text-ink-primary transition-colors hover:bg-[#FF8200]/26"
              >
                {isInteractive && <Wrench className="h-3 w-3 text-sky-accent" aria-hidden="true" />}
                <span>{isInteractive ? 'Mở công cụ' : 'Chi tiết'}</span>
                <ChevronRight className="h-3.5 w-3.5 text-sky-accent" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </LiquidGlassCard>
  );
}
