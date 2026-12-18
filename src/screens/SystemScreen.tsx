import { useRef, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Check,
  Clock,
  CloudUpload,
  Cpu,
  FolderOpen,
  Gauge,
  Globe,
  HardDrive,
  Lightbulb,
  Network,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Satellite,
  Sparkles,
  Sun,
  Thermometer,
  Wifi,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  Esp32HeroImage,
  LiquidGlassActionButton,
  LiquidGlassAlertCard,
  LiquidGlassCard,
  LiquidGlassErrorBanner,
  LiquidGlassTextField,
  LiquidGlassTopHeader,
  ToggleSwitch,
} from '../components/LiquidGlassComponents';
import {
  formatBytesVi,
  formatCoord,
  formatDecimalVi,
  formatTempVi,
  formatUptimeVi,
} from '../data/formatters';
import { MAX_LED_CHANNEL, rgbColorsEqual, type BoardProfile, type RgbColor } from '../data/models';
import type { MainUiState } from '../state/useScanAnythingStore';
import { STRINGS } from '../strings';

interface LedPreset {
  label: string;
  swatchClass: string;
  darkCheck?: boolean;
  rgb: RgbColor;
}

const LED_PALETTE_PRESETS: LedPreset[] = [
  { label: STRINGS.systemLedRed, swatchClass: 'bg-[#FF3B5C]', rgb: { r: 60, g: 0, b: 0 } },
  { label: STRINGS.systemLedOrange, swatchClass: 'bg-[#FF8A2B]', rgb: { r: 60, g: 24, b: 0 } },
  {
    label: STRINGS.systemLedAmber,
    swatchClass: 'bg-[#FFCE3A]',
    darkCheck: true,
    rgb: { r: 60, g: 48, b: 0 },
  },
  { label: STRINGS.systemLedGreen, swatchClass: 'bg-[#2EE58B]', rgb: { r: 0, g: 60, b: 0 } },
  { label: STRINGS.systemLedCyan, swatchClass: 'bg-[#22D3EE]', rgb: { r: 0, g: 54, b: 60 } },
  { label: STRINGS.systemLedBlue, swatchClass: 'bg-[#3B82F6]', rgb: { r: 0, g: 0, b: 60 } },
  { label: STRINGS.systemLedIndigo, swatchClass: 'bg-[#6D5BFF]', rgb: { r: 22, g: 12, b: 60 } },
  { label: STRINGS.systemLedPurple, swatchClass: 'bg-[#B35CFF]', rgb: { r: 48, g: 0, b: 60 } },
  { label: STRINGS.systemLedPink, swatchClass: 'bg-[#FF5CA8]', rgb: { r: 60, g: 12, b: 42 } },
  {
    label: STRINGS.systemLedWhite,
    swatchClass: 'bg-[#F2F6FF]',
    darkCheck: true,
    rgb: { r: 50, g: 50, b: 50 },
  },
];

interface SystemScreenProps {
  state: MainUiState;
  onToggleDemoMode: (enabled: boolean) => void;
  onBaseUrlInputChange: (value: string) => void;
  onSaveAndTestConnection: () => void;
  onSelectBoardProfile: (profile: BoardProfile) => void;
  onAddBoardProfile: (name: string, url: string) => boolean;
  onDeleteBoardProfile: (id: string) => void;
  onRefreshSysInfo: () => void;
  onRefreshSensors: () => void;
  onLedPreviewChange: (color: RgbColor) => void;
  onApplyLed: (color: RgbColor, showToast: boolean) => void;
  onToggleAutoLinkRogueLed: (enabled: boolean) => void;
  onOtaFileSelected: (file: File | null) => void;
  onUploadOta: () => void;
  onRebootConfirm: () => void;
  onDismissError: () => void;
}

export function SystemScreen({
  state,
  onToggleDemoMode,
  onBaseUrlInputChange,
  onSaveAndTestConnection,
  onSelectBoardProfile,
  onAddBoardProfile,
  onDeleteBoardProfile,
  onRefreshSysInfo,
  onRefreshSensors,
  onLedPreviewChange,
  onApplyLed,
  onToggleAutoLinkRogueLed,
  onOtaFileSelected,
  onUploadOta,
  onRebootConfirm,
  onDismissError,
}: SystemScreenProps) {
  const [showRebootDialog, setShowRebootDialog] = useState(false);
  const [showAddProfile, setShowAddProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const info = state.systemInfo;
  const sensors = state.sensorSnapshot;

  const handleSaveProfile = () => {
    const ok = onAddBoardProfile(profileName, profileUrl);
    if (ok) {
      setProfileName('');
      setProfileUrl('');
      setShowAddProfile(false);
    }
  };

  const powerSummary =
    sensors.power.voltageV !== null
      ? sensors.power.batteryPct !== null
        ? `${formatDecimalVi(sensors.power.voltageV, 2)} V · ${Math.round(sensors.power.batteryPct)}%`
        : `${formatDecimalVi(sensors.power.voltageV, 2)} V`
      : '—';

  const currentSummary =
    sensors.power.currentMa !== null
      ? `${formatDecimalVi(sensors.power.currentMa, 0)} mA · ${formatDecimalVi(sensors.power.powerMw, 0)} mW`
      : '—';

  const envSummary =
    sensors.env.temperatureC !== null || sensors.env.humidityPct !== null
      ? `${formatTempVi(sensors.env.temperatureC)} · ${
          sensors.env.humidityPct !== null ? `${formatDecimalVi(sensors.env.humidityPct, 0)}%` : '—'
        }`
      : '—';

  const gpsSummary = sensors.gps.hasFix
    ? `${sensors.gps.satellites} vệ tinh (${formatCoord(sensors.gps.lat).slice(0, 7)}, ${formatCoord(sensors.gps.lon).slice(0, 7)})`
    : sensors.loaded
      ? 'Chưa có fix'
      : '—';

  const auxSummary =
    sensors.aux.lux !== null || sensors.aux.distanceMm !== null
      ? `${sensors.aux.lux !== null ? `${formatDecimalVi(sensors.aux.lux, 0)} lx` : '—'} · ${
          sensors.aux.distanceMm !== null ? `${formatDecimalVi(sensors.aux.distanceMm, 0)} mm` : '—'
        }`
      : '—';

  return (
    <div className="flex w-full flex-col gap-3.5">
      {showRebootDialog && (
        <ConfirmDialog
          title={STRINGS.systemRebootDialogTitle}
          body={STRINGS.systemRebootDialogBody}
          confirmLabel={STRINGS.systemRebootButton}
          icon={Power}
          onDismiss={() => setShowRebootDialog(false)}
          onConfirm={() => {
            setShowRebootDialog(false);
            onRebootConfirm();
          }}
          confirmTestId="reboot_confirm_button"
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".bin,application/octet-stream"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          onOtaFileSelected(picked);
          e.target.value = '';
        }}
      />

      <LiquidGlassTopHeader
        title={STRINGS.systemTitle}
        subtitle={STRINGS.systemSubtitle}
        connectionState={state.connectionState}
        batteryPct={sensors.loaded ? sensors.power.batteryPct : null}
        gpsHasFix={sensors.gps.hasFix}
        gpsSatellites={sensors.gps.satellites}
        onStatusClick={onSaveAndTestConnection}
      />

      <LiquidGlassErrorBanner error={state.activeError} onDismiss={onDismissError} />

      <LiquidGlassCard accent={state.demoMode ? 'demo' : 'none'} className="w-full">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border ${
              state.demoMode
                ? 'border-[#FFB020]/65 bg-[#FFB020]/25'
                : 'border-[#FFB020]/25 bg-[#FFB020]/12'
            }`}
          >
            <Sparkles className="h-[22px] w-[22px] text-signal-medium" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 pr-2">
            <h2 className="font-mono text-[15px] leading-[21px] font-bold text-ink-primary">
              {STRINGS.systemDemoTitle}
            </h2>
            <p className="mt-0.5 font-sans text-[12px] leading-4 text-ink-secondary">
              {STRINGS.systemDemoDesc}
            </p>
          </div>
          <ToggleSwitch
            checked={state.demoMode}
            onChange={onToggleDemoMode}
            ariaLabel={STRINGS.cdDemoMode}
            tone="demo"
            testId="demo_mode_switch"
          />
        </div>
      </LiquidGlassCard>

      <LiquidGlassCard noPadding className="w-full">
        <div className="relative h-[112px] w-full">
          <Esp32HeroImage heightClass="h-full" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-transparent to-[#141311]/94"
          />
          <h2 className="absolute bottom-2.5 left-4 font-mono text-[18px] leading-6 font-semibold text-white">
            {STRINGS.systemConnectionTitle}
          </h2>
        </div>
        <div className="p-4">
          {/* Board Profiles Strip */}
          <div className="mb-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11.5px] font-medium text-ink-secondary">
                Hồ sơ mạch lưu nhanh
              </span>
              <button
                type="button"
                data-testid="add_board_profile_toggle"
                onClick={() => {
                  setShowAddProfile((v) => !v);
                  if (!profileUrl) setProfileUrl(state.baseUrlInput);
                }}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-sky-accent hover:underline"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showAddProfile ? 'Đóng' : 'Thêm hồ sơ'}</span>
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {state.boardProfiles.map((profile) => {
                const isActive = profile.url.replace(/\/+$/, '') === state.baseUrl.replace(/\/+$/, '');
                return (
                  <div
                    key={profile.id}
                    className={`inline-flex items-center rounded-full border text-[11px] transition-colors ${
                      isActive
                        ? 'border-[#FF8200]/75 bg-[#FF8200]/22 text-white'
                        : 'border-[#FFF6E9]/18 bg-glass-input text-ink-secondary hover:border-[#FFF6E9]/35'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBoardProfile(profile)}
                      className="h-[30px] max-w-[180px] truncate rounded-l-full px-2.5 font-mono font-medium"
                    >
                      {profile.name}
                    </button>
                    {state.boardProfiles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteBoardProfile(profile.id)}
                        aria-label={`Xóa hồ sơ ${profile.name}`}
                        className="flex h-[30px] w-7 items-center justify-center rounded-r-full text-ink-muted hover:bg-white/10 hover:text-rose-error"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {showAddProfile && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-[12px] border border-[#FFF6E9]/14 bg-[#0D0E10]/85 p-3">
                <LiquidGlassTextField
                  value={profileName}
                  onChange={(v) => setProfileName(v.slice(0, 32))}
                  placeholder="Tên mạch (VD: Mạch Lab tầng 2)"
                  ariaLabel="Tên hồ sơ mạch mới"
                  maxLength={32}
                />
                <LiquidGlassTextField
                  value={profileUrl}
                  onChange={setProfileUrl}
                  placeholder="http://192.168.1.45"
                  ariaLabel="Địa chỉ URL hồ sơ mạch mới"
                  mono
                  inputMode="url"
                  onSubmit={handleSaveProfile}
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddProfile(false);
                      setProfileName('');
                      setProfileUrl('');
                    }}
                    className="h-[36px] rounded-[10px] border border-[#FFF6E9]/18 px-3 font-mono text-[11.5px] text-ink-secondary hover:bg-white/5"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    className="h-[36px] rounded-[10px] bg-sky-accent px-3.5 font-mono text-[11.5px] font-bold text-black hover:brightness-105"
                  >
                    Lưu hồ sơ
                  </button>
                </div>
              </div>
            )}
          </div>

          <label
            htmlFor="base-url-field"
            className="block font-mono text-[12px] leading-4 font-medium tracking-[0.2px] text-ink-secondary"
          >
            {STRINGS.systemUrlLabel}
          </label>
          <LiquidGlassTextField
            id="base-url-field"
            testId="base_url_input"
            type="url"
            inputMode="url"
            value={state.baseUrlInput}
            onChange={onBaseUrlInputChange}
            placeholder={STRINGS.systemUrlPlaceholder}
            icon={Globe}
            mono
            onSubmit={onSaveAndTestConnection}
            className="mt-1.5 w-full"
          />
          <p className="mt-1.5 font-sans text-[12px] leading-4 text-ink-muted">
            {STRINGS.systemUrlHint}
          </p>
          <LiquidGlassActionButton
            text={state.isTestingConnection ? STRINGS.systemTesting : STRINGS.systemSaveTest}
            onClick={onSaveAndTestConnection}
            icon={Activity}
            isLoading={state.isTestingConnection}
            filled
            tone="cyan"
            className="mt-3.5 w-full"
            testId="test_connection_button"
          />
        </div>
      </LiquidGlassCard>

      <LiquidGlassCard className="w-full">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-mono text-[15px] leading-[21px] font-bold text-ink-primary">
            {STRINGS.systemHardwareTitle}
          </h2>
          <button
            type="button"
            data-testid="sysinfo_refresh_button"
            onClick={onRefreshSysInfo}
            aria-label={STRINGS.systemHardwareRefresh}
            className="flex h-10 w-10 items-center justify-center rounded-full text-sky-accent transition-colors hover:bg-white/10"
          >
            <RefreshCw
              className={`h-5 w-5 ${state.isLoadingSysInfo ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="mt-1.5 grid grid-cols-2 gap-2.5">
          <MetricTile
            label={STRINGS.systemMetricRam}
            value={formatBytesVi(info.freeRamBytes)}
            icon={Cpu}
            iconClass="text-cyan-accent"
          />
          <MetricTile
            label={STRINGS.systemMetricPsram}
            value={formatBytesVi(info.freePsramBytes)}
            icon={HardDrive}
            iconClass="text-violet-accent"
          />
          <MetricTile
            label={STRINGS.systemMetricUptime}
            value={formatUptimeVi(info.uptimeSeconds)}
            icon={Clock}
            iconClass="text-sky-accent"
          />
          <MetricTile
            label={STRINGS.systemMetricTemp}
            value={formatTempVi(info.temperatureCelsius)}
            icon={Thermometer}
            iconClass="text-signal-medium"
          />
          <MetricTile
            label={STRINGS.systemMetricSsid}
            value={info.ssid ?? STRINGS.systemMetricNa}
            icon={Wifi}
            iconClass="text-sky-accent"
          />
          <MetricTile
            label={STRINGS.systemMetricIp}
            value={info.ip ?? STRINGS.systemMetricNa}
            icon={Network}
            iconClass="text-indigo-accent"
          />
        </div>
      </LiquidGlassCard>

      {/* Sensors & Power Telemetry Card */}
      <LiquidGlassCard className="w-full" testId="system_sensors_card">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-mono text-[15px] leading-[21px] font-bold text-ink-primary">
              Cảm biến & Nguồn
            </h2>
            <p className="font-mono text-[10.5px] text-ink-muted">
              INA219 · BME280 · GPS · BH1750 · VL53L0X
            </p>
          </div>
          <button
            type="button"
            data-testid="sensors_refresh_button"
            onClick={onRefreshSensors}
            aria-label="Làm mới cảm biến và nguồn"
            className="flex h-10 w-10 items-center justify-center rounded-full text-sky-accent transition-colors hover:bg-white/10"
          >
            <RefreshCw
              className={`h-5 w-5 ${state.isLoadingSensors ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <MetricTile
            label="Điện áp / Pin"
            value={powerSummary}
            icon={BatteryCharging}
            iconClass="text-signal-strong"
          />
          <MetricTile
            label="Dòng / Công suất"
            value={currentSummary}
            icon={Zap}
            iconClass="text-signal-medium"
          />
          <MetricTile
            label="Nhiệt / Độ ẩm"
            value={envSummary}
            icon={Thermometer}
            iconClass="text-cyan-accent"
          />
          <MetricTile
            label="Áp suất"
            value={
              sensors.env.pressureHpa !== null
                ? `${formatDecimalVi(sensors.env.pressureHpa, 1)} hPa`
                : '—'
            }
            icon={Gauge}
            iconClass="text-violet-accent"
          />
          <MetricTile
            label="Định vị GPS"
            value={gpsSummary}
            icon={Satellite}
            iconClass="text-sky-accent"
          />
          <MetricTile
            label="Ánh sáng / ToF"
            value={auxSummary}
            icon={Sun}
            iconClass="text-indigo-accent"
          />
        </div>
      </LiquidGlassCard>

      <RgbLedCard
        color={state.ledColor}
        isSending={state.isSendingLed}
        autoLinkRogueLed={state.autoLinkRogueLed}
        onToggleAutoLinkRogueLed={onToggleAutoLinkRogueLed}
        onPreviewChange={onLedPreviewChange}
        onApply={onApplyLed}
      />

      <LiquidGlassCard className="w-full">
        <div className="flex items-center gap-2.5">
          <CloudUpload className="h-[22px] w-[22px] shrink-0 text-violet-accent" aria-hidden="true" />
          <h2 className="font-mono text-[15px] leading-[21px] font-bold text-ink-primary">
            {STRINGS.systemOtaTitle}
          </h2>
        </div>
        <p className="mt-1.5 font-sans text-[12px] leading-4 text-ink-secondary">
          {STRINGS.systemOtaDesc}
        </p>

        {state.selectedOtaFile && (
          <div className="mt-3.5 rounded-[14px] border border-[#FFC98A]/40 bg-glass-input p-3">
            <p className="line-clamp-2 font-mono text-[12px] leading-4 text-ink-primary tabular-nums">
              {STRINGS.systemOtaSelected(
                state.selectedOtaFile.displayName,
                formatBytesVi(
                  state.selectedOtaFile.sizeBytes > 0 ? state.selectedOtaFile.sizeBytes : null
                )
              )}
            </p>
          </div>
        )}

        {state.isUploadingOta && (
          <div className="mt-3">
            <OtaProgressBar progress={state.otaProgress} />
            <p className="mt-1.5 font-mono text-[11px] leading-[14px] text-violet-accent tabular-nums">
              {STRINGS.systemOtaUploading(state.otaProgress)}
            </p>
          </div>
        )}

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <LiquidGlassActionButton
            text={STRINGS.systemOtaPick}
            onClick={() => fileInputRef.current?.click()}
            icon={FolderOpen}
            enabled={!state.isUploadingOta}
            filled={false}
            tone="violet"
            className="w-full"
            testId="ota_pick_file_button"
          />
          <LiquidGlassActionButton
            text={STRINGS.systemOtaUpload}
            onClick={onUploadOta}
            icon={CloudUpload}
            isLoading={state.isUploadingOta}
            enabled={state.selectedOtaFile !== null && !state.isUploadingOta}
            filled
            tone="indigo"
            className="w-full"
            testId="ota_upload_button"
          />
        </div>
      </LiquidGlassCard>

      <LiquidGlassAlertCard className="w-full">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-mono text-[15px] leading-[21px] font-bold text-on-rose-container">
              {STRINGS.systemRebootTitle}
            </h2>
            <p className="mt-0.5 font-sans text-[12px] leading-4 text-on-rose-container/85">
              {STRINGS.systemRebootDesc}
            </p>
          </div>
          <LiquidGlassActionButton
            text={STRINGS.systemRebootButton}
            onClick={() => setShowRebootDialog(true)}
            icon={RotateCcw}
            isLoading={state.isRebooting}
            enabled={!state.isUploadingOta}
            filled
            tone="rose"
            testId="reboot_button"
          />
        </div>
      </LiquidGlassAlertCard>
    </div>
  );
}

function MetricTile({
  label,
  value,
  icon: Icon,
  iconClass,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  iconClass: string;
}) {
  return (
    <div className="rounded-[16px] border border-[#FFF6E9]/14 bg-glass-input p-3">
      <div className="flex items-center gap-1.5">
        <Icon className={`h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
        <span className="truncate font-mono text-[11px] leading-[14px] font-medium text-ink-secondary">
          {label}
        </span>
      </div>
      <p className="mt-1.5 truncate font-mono text-[14px] leading-[20px] font-bold text-ink-primary tabular-nums">
        {value}
      </p>
    </div>
  );
}

function toDisplayHex(color: RgbColor): string {
  const scale = (v: number) =>
    Math.max(0, Math.min(255, Math.round((v / MAX_LED_CHANNEL) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${scale(color.r)}${scale(color.g)}${scale(color.b)}`;
}

function RgbLedCard({
  color,
  isSending,
  autoLinkRogueLed,
  onToggleAutoLinkRogueLed,
  onPreviewChange,
  onApply,
}: {
  color: RgbColor;
  isSending: boolean;
  autoLinkRogueLed: boolean;
  onToggleAutoLinkRogueLed: (enabled: boolean) => void;
  onPreviewChange: (color: RgbColor) => void;
  onApply: (color: RgbColor, showToast: boolean) => void;
}) {
  const isOff = color.r === 0 && color.g === 0 && color.b === 0;
  const previewHex = isOff ? '#26221C' : toDisplayHex(color);

  return (
    <LiquidGlassCard className="w-full">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Lightbulb
              className="h-5 w-5 shrink-0 text-ink-muted"
              color={isOff ? '#9A8A72' : previewHex}
              aria-hidden="true"
            />
            <h2 className="font-mono text-[15px] leading-[21px] font-bold text-ink-primary">
              {STRINGS.systemLedTitle}
            </h2>
          </div>
          <p className="mt-0.5 font-sans text-[12px] leading-4 text-ink-secondary">
            {STRINGS.systemLedRange}
          </p>
        </div>

        <svg
          width="68"
          height="68"
          viewBox="0 0 68 68"
          role="img"
          aria-label={STRINGS.cdLedPreview}
          className="-my-2.5 -mr-2.5 shrink-0"
        >
          {!isOff && (
            <defs>
              <radialGradient id="led-orb-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={previewHex} stopOpacity="0.65" />
                <stop offset="100%" stopColor={previewHex} stopOpacity="0" />
              </radialGradient>
            </defs>
          )}
          {!isOff && <circle cx="34" cy="34" r="34" fill="url(#led-orb-glow)" />}
          <circle
            cx="34"
            cy="34"
            r="22"
            fill={previewHex}
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div className="mt-3.5 grid grid-cols-4 gap-2">
        <LedQuickButton
          label={STRINGS.systemLedRed}
          variant="red"
          onClick={() => onApply({ r: 60, g: 0, b: 0 }, false)}
          testId="led_red_button"
        />
        <LedQuickButton
          label={STRINGS.systemLedGreen}
          variant="green"
          onClick={() => onApply({ r: 0, g: 60, b: 0 }, false)}
          testId="led_green_button"
        />
        <LedQuickButton
          label={STRINGS.systemLedBlue}
          variant="blue"
          onClick={() => onApply({ r: 0, g: 0, b: 60 }, false)}
          testId="led_blue_button"
        />
        <LedQuickButton
          label={STRINGS.systemLedOff}
          variant="off"
          onClick={() => onApply({ r: 0, g: 0, b: 0 }, false)}
          testId="led_off_button"
        />
      </div>

      <p className="mt-3.5 font-mono text-[12px] leading-4 font-medium text-ink-secondary">
        {STRINGS.systemLedPaletteLabel}
      </p>

      <div className="mt-1.5 grid grid-cols-5 justify-items-center">
        {LED_PALETTE_PRESETS.map((preset) => {
          const selected = rgbColorsEqual(color, preset.rgb);
          return (
            <button
              key={preset.label}
              type="button"
              aria-label={STRINGS.cdColorSwatch(preset.label)}
              aria-pressed={selected}
              onClick={() => onApply(preset.rgb, false)}
              className="flex h-12 w-12 items-center justify-center rounded-full transition-transform active:scale-95"
            >
              <span
                className={`flex h-[34px] w-[34px] items-center justify-center rounded-full ${preset.swatchClass} ${
                  selected ? 'border-[2.5px] border-white' : 'border border-white/32'
                }`}
              >
                {selected && (
                  <Check
                    className={`h-4 w-4 ${preset.darkCheck ? 'text-black' : 'text-white'}`}
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-col gap-2">
        <LedChannelSlider
          id="led-slider-r"
          label={STRINGS.systemLedChannelR}
          value={color.r}
          trackHex="#FF3B5C"
          onChange={(v) => onPreviewChange({ ...color, r: v })}
          onFinished={(v) => onApply({ ...color, r: v }, false)}
        />
        <LedChannelSlider
          id="led-slider-g"
          label={STRINGS.systemLedChannelG}
          value={color.g}
          trackHex="#2EE58B"
          onChange={(v) => onPreviewChange({ ...color, g: v })}
          onFinished={(v) => onApply({ ...color, g: v }, false)}
        />
        <LedChannelSlider
          id="led-slider-b"
          label={STRINGS.systemLedChannelB}
          value={color.b}
          trackHex="#3B82F6"
          onChange={(v) => onPreviewChange({ ...color, b: v })}
          onFinished={(v) => onApply({ ...color, b: v }, false)}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input px-3 py-2">
        <div className="min-w-0">
          <p className="font-mono text-[12px] font-medium text-ink-primary">
            Tự chuyển đỏ khi có Rogue AP
          </p>
          <p className="font-sans text-[11px] text-ink-muted">
            Bật LED (60, 0, 0) khi phát hiện điểm phát nghi ngờ giả mạo
          </p>
        </div>
        <ToggleSwitch
          checked={autoLinkRogueLed}
          onChange={onToggleAutoLinkRogueLed}
          ariaLabel="Tự chuyển đèn LED đỏ khi phát hiện Rogue AP"
          testId="auto_link_rogue_led_switch"
        />
      </div>

      <LiquidGlassActionButton
        text={`${STRINGS.systemLedApply} (${color.r}, ${color.g}, ${color.b})`}
        onClick={() => onApply(color, true)}
        isLoading={isSending}
        filled={false}
        tone={isOff ? 'muted' : 'sky'}
        className="mt-3 w-full tabular-nums"
        testId="led_apply_button"
      />
    </LiquidGlassCard>
  );
}

type QuickLedVariant = 'red' | 'green' | 'blue' | 'off';

const QUICK_LED_STYLES: Record<QuickLedVariant, { box: string; dot: string }> = {
  red: { box: 'bg-[#FF3B5C]/20 border-[#FF3B5C]/55 hover:bg-[#FF3B5C]/28', dot: 'bg-[#FF3B5C]' },
  green: { box: 'bg-[#2EE58B]/20 border-[#2EE58B]/55 hover:bg-[#2EE58B]/28', dot: 'bg-[#2EE58B]' },
  blue: { box: 'bg-[#3B82F6]/20 border-[#3B82F6]/55 hover:bg-[#3B82F6]/28', dot: 'bg-[#3B82F6]' },
  off: { box: 'bg-glass-input border-[#FFF6E9]/14 hover:border-[#FFF6E9]/30', dot: '' },
};

function LedQuickButton({
  label,
  variant,
  onClick,
  testId,
}: {
  label: string;
  variant: QuickLedVariant;
  onClick: () => void;
  testId: string;
}) {
  const styles = QUICK_LED_STYLES[variant];
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={`flex h-[52px] flex-col items-center justify-center gap-1 rounded-[14px] border px-1 transition-colors ${styles.box}`}
    >
      {variant === 'off' ? (
        <Power className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
      ) : (
        <span
          aria-hidden="true"
          className={`h-[11px] w-[11px] rounded-full border border-white/55 ${styles.dot}`}
        />
      )}
      <span className="max-w-full truncate font-mono text-[11px] leading-[14px] font-medium text-ink-primary">
        {label}
      </span>
    </button>
  );
}

function LedChannelSlider({
  id,
  label,
  value,
  trackHex,
  onChange,
  onFinished,
}: {
  id: string;
  label: string;
  value: number;
  trackHex: string;
  onChange: (value: number) => void;
  onFinished: (value: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, (value / MAX_LED_CHANNEL) * 100));
  return (
    <div className="flex items-center gap-2.5">
      <label
        htmlFor={id}
        className="w-16 shrink-0 font-mono text-[12px] leading-4 font-medium text-ink-secondary whitespace-nowrap"
      >
        {label}
      </label>
      <div className="relative flex h-7 flex-1 items-center">
        <svg
          viewBox="0 0 100 6"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full"
        >
          <rect x="0" y="0" width="100" height="6" rx="3" fill="#0E0E0E" />
          <rect x="0" y="0" width={pct} height="6" rx="3" fill={trackHex} />
        </svg>
        <input
          id={id}
          type="range"
          min={0}
          max={MAX_LED_CHANNEL}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
          onPointerUp={(e) => onFinished(Number(e.currentTarget.value))}
          onKeyUp={(e) => {
            if (
              e.key === 'ArrowLeft' ||
              e.key === 'ArrowRight' ||
              e.key === 'ArrowUp' ||
              e.key === 'ArrowDown' ||
              e.key === 'Home' ||
              e.key === 'End'
            ) {
              onFinished(Number(e.currentTarget.value));
            }
          }}
          className="led-range absolute inset-0 h-full w-full"
        />
      </div>
      <span className="w-7 shrink-0 text-right font-mono text-[12px] leading-4 font-medium text-ink-primary tabular-nums">
        {value}
      </span>
    </div>
  );
}

function OtaProgressBar({ progress }: { progress: number }) {
  const clamped = Math.max(0, Math.min(100, progress));
  return (
    <svg
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className="h-2 w-full overflow-hidden rounded-full"
    >
      <rect x="0" y="0" width="100" height="8" rx="4" fill="#0E0E0E" />
      <rect x="0" y="0" width={clamped} height="8" rx="4" fill="#FFC98A" />
    </svg>
  );
}
