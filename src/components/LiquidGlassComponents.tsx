import { useState, type HTMLAttributes, type ReactNode } from 'react';
import {
  BatteryCharging,
  Bookmark,
  Cpu,
  LoaderCircle,
  Radar,
  Satellite,
  Settings,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AppRoute, ConnectionState, type AppError } from '../data/models';
import { STRINGS, formatAppError } from '../strings';
import { PixelDolphin } from './FlipperComponents';

export type CardAccent =
  | 'none'
  | 'sky'
  | 'skySoft'
  | 'rose'
  | 'demo'
  | 'cyan'
  | 'violet'
  | 'teal';

const CARD_ACCENT_BORDER: Record<CardAccent, string> = {
  none: 'border-[#FFF6E9]/[0.15]',
  sky: 'border-[#FF8200]/55',
  skySoft: 'border-[#FF8200]/38',
  rose: 'border-[#FF5A4E]/60',
  demo: 'border-[#FFB020]/60',
  cyan: 'border-[#FF9E2C]/60',
  violet: 'border-[#FFC98A]/60',
  teal: 'border-[#FF8200]/60',
};

interface LiquidGlassCardProps {
  subtle?: boolean;
  accent?: CardAccent;
  noPadding?: boolean;
  className?: string;
  children: ReactNode;
  testId?: string;
}

export function LiquidGlassCard({
  subtle = false,
  accent = 'none',
  noPadding = false,
  className = '',
  children,
  testId,
}: LiquidGlassCardProps) {
  const fill = subtle
    ? 'bg-gradient-to-b from-glass-subtle-top to-glass-subtle-bottom'
    : 'bg-gradient-to-br from-glass-fill-top via-glass-fill-mid to-glass-fill-mid';
  const padding = noPadding ? '' : 'p-4';
  return (
    <div
      data-testid={testId}
      className={`overflow-hidden rounded-[14px] border-[1.5px] ${fill} ${CARD_ACCENT_BORDER[accent]} ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

interface LiquidGlassAlertCardProps {
  compact?: boolean;
  className?: string;
  children: ReactNode;
  testId?: string;
}

export function LiquidGlassAlertCard({
  compact = false,
  className = '',
  children,
  testId,
}: LiquidGlassAlertCardProps) {
  const radius = compact ? 'rounded-[8px]' : 'rounded-[14px]';
  const pad = compact ? 'py-2 pl-3.5 pr-1' : 'p-4';
  return (
    <div
      data-testid={testId}
      className={`overflow-hidden border-2 border-[#FF5A4E]/55 bg-gradient-to-br from-glass-alert-top to-glass-alert-bottom ${radius} ${pad} ${className}`}
    >
      {children}
    </div>
  );
}

export type ButtonTone = 'cyan' | 'indigo' | 'violet' | 'sky' | 'rose' | 'muted' | 'demo';

const FILLED_BUTTON_TONE: Record<ButtonTone, string> = {
  cyan: 'bg-gradient-to-r from-[#FF9E2C]/90 to-[#FF8200]/85 border-white/50 text-black',
  indigo: 'bg-gradient-to-r from-[#FFB25E]/90 to-[#E56E00]/85 border-white/50 text-black',
  violet: 'bg-gradient-to-r from-[#FFC98A]/90 to-[#FF8200]/85 border-white/50 text-black',
  sky: 'bg-gradient-to-r from-[#FF9E2C]/90 to-[#FF8200]/85 border-white/50 text-black',
  rose: 'bg-gradient-to-r from-[#FF5A4E]/90 to-[#8F241B]/95 border-white/40 text-black',
  muted: 'bg-gradient-to-r from-[#9A8A72]/85 to-[#6E6251]/85 border-white/40 text-black',
  demo: 'bg-gradient-to-r from-[#FFB020]/90 to-[#E56E00]/85 border-white/50 text-black',
};

const OUTLINED_BUTTON_TONE: Record<ButtonTone, string> = {
  cyan: 'bg-gradient-to-r from-[#FF9E2C]/16 to-[#141311]/80 border-[#FF9E2C]/35 text-ink-primary hover:from-[#FF9E2C]/24',
  indigo: 'bg-gradient-to-r from-[#FFB25E]/16 to-[#141311]/80 border-[#FFB25E]/35 text-ink-primary hover:from-[#FFB25E]/24',
  violet: 'bg-gradient-to-r from-[#FFC98A]/16 to-[#141311]/80 border-[#FFC98A]/35 text-ink-primary hover:from-[#FFC98A]/24',
  sky: 'bg-gradient-to-r from-[#FF8200]/16 to-[#141311]/80 border-[#FF8200]/35 text-ink-primary hover:from-[#FF8200]/24',
  rose: 'bg-gradient-to-r from-[#FF5A4E]/16 to-[#141311]/80 border-[#FF5A4E]/35 text-ink-primary hover:from-[#FF5A4E]/24',
  muted: 'bg-gradient-to-r from-[#9A8A72]/16 to-[#141311]/80 border-[#FFF6E9]/22 text-ink-primary hover:from-[#9A8A72]/24',
  demo: 'bg-gradient-to-r from-[#FFB020]/16 to-[#141311]/80 border-[#FFB020]/35 text-ink-primary hover:from-[#FFB020]/24',
};

interface LiquidGlassActionButtonProps {
  text: string;
  onClick?: () => void;
  icon?: LucideIcon;
  isLoading?: boolean;
  enabled?: boolean;
  filled?: boolean;
  tone?: ButtonTone;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  testId?: string;
}

export function LiquidGlassActionButton({
  text,
  onClick,
  icon: Icon,
  isLoading = false,
  enabled = true,
  filled = true,
  tone = 'cyan',
  type = 'button',
  className = '',
  testId,
}: LiquidGlassActionButtonProps) {
  const toneClass = filled ? FILLED_BUTTON_TONE[tone] : OUTLINED_BUTTON_TONE[tone];
  const isDisabled = !enabled || isLoading;
  return (
    <button
      type={type}
      data-testid={testId}
      disabled={isDisabled}
      onClick={onClick}
      className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] border-[1.5px] px-4 py-3 font-mono text-[14px] leading-[18px] font-semibold tracking-[0.1px] whitespace-nowrap transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed ${
        enabled ? 'hover:brightness-105' : 'opacity-48'
      } ${toneClass} ${className}`}
    >
      {isLoading ? (
        <LoaderCircle className="h-[18px] w-[18px] shrink-0 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      ) : null}
      <span className="truncate">{text}</span>
    </button>
  );
}

interface LiquidGlassChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
  icon?: LucideIcon;
  testId?: string;
}

export function LiquidGlassChip({
  label,
  selected,
  onClick,
  icon: Icon,
  testId,
}: LiquidGlassChipProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={selected}
      onClick={onClick}
      className="inline-flex min-h-[44px] shrink-0 items-center justify-center py-1"
    >
      <span
        className={`inline-flex h-[36px] items-center gap-1.5 rounded-full border-[1.5px] px-3.5 font-mono text-[12px] leading-4 tracking-[0.2px] whitespace-nowrap transition-colors duration-150 ${
          selected
            ? 'border-sky-accent bg-sky-accent font-semibold text-black'
            : 'border-[#FFF6E9]/20 bg-gradient-to-b from-glass-subtle-top to-glass-subtle-bottom font-medium text-ink-secondary hover:border-[#FFF6E9]/35'
        }`}
      >
        {Icon && (
          <Icon
            className={`h-[15px] w-[15px] shrink-0 ${selected ? 'text-black' : 'text-ink-secondary'}`}
            aria-hidden="true"
          />
        )}
        <span>{selected ? `▸ ${label}` : label}</span>
      </span>
    </button>
  );
}

interface LiquidGlassTextFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: LucideIcon;
  enabled?: boolean;
  isError?: boolean;
  mono?: boolean;
  onClear?: () => void;
  onSubmit?: () => void;
  id?: string;
  type?: string;
  maxLength?: number;
  autoComplete?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  ariaLabel?: string;
  className?: string;
  testId?: string;
}

export function LiquidGlassTextField({
  value,
  onChange,
  placeholder,
  icon: Icon,
  enabled = true,
  isError = false,
  mono = false,
  onClear,
  onSubmit,
  id,
  type = 'text',
  maxLength,
  autoComplete = 'off',
  inputMode,
  ariaLabel,
  className = '',
  testId,
}: LiquidGlassTextFieldProps) {
  const borderClass = isError
    ? 'border-rose-error/85'
    : !enabled
      ? 'border-[#FFF6E9]/14'
      : 'border-[#FFF6E9]/20 focus-within:border-sky-accent/70';
  const hasClear = Boolean(onClear && value.length > 0 && enabled);

  return (
    <div
      className={`flex min-h-[50px] items-center rounded-[6px] border bg-glass-input pl-3.5 transition-colors ${
        hasClear ? 'pr-1' : 'pr-3.5'
      } ${borderClass} ${className}`}
    >
      {Icon && <Icon className="mr-2.5 h-5 w-5 shrink-0 text-ink-secondary" aria-hidden="true" />}
      <input
        id={id}
        data-testid={testId}
        type={type}
        value={value}
        disabled={!enabled}
        maxLength={maxLength}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit) {
            e.preventDefault();
            onSubmit();
          }
        }}
        className={`w-full min-w-0 bg-transparent py-3 placeholder:text-ink-muted focus:outline-none ${
          mono
            ? 'font-mono text-[13.5px] leading-[19px]'
            : 'font-sans text-[15px] leading-[22px]'
        } ${enabled ? 'text-ink-primary' : 'text-ink-secondary cursor-not-allowed'}`}
      />
      {hasClear && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label={STRINGS.wavesSearchClear}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/10 hover:text-ink-primary"
        >
          <X className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export type StatusTone = 'strong' | 'medium' | 'weak' | 'sky' | 'muted';

const STATUS_PILL_STYLES: Record<StatusTone, { box: string; dot: string; text: string }> = {
  strong: {
    box: 'bg-[#7BD88F]/16 border-[#7BD88F]/45',
    dot: 'bg-[#7BD88F]',
    text: 'text-[#7BD88F]',
  },
  medium: {
    box: 'bg-[#FFB020]/16 border-[#FFB020]/45',
    dot: 'bg-[#FFB020]',
    text: 'text-[#FFB020]',
  },
  weak: {
    box: 'bg-[#FF5A4E]/16 border-[#FF5A4E]/45',
    dot: 'bg-[#FF5A4E]',
    text: 'text-[#FF5A4E]',
  },
  sky: {
    box: 'bg-[#FF8200]/16 border-[#FF8200]/45',
    dot: 'bg-[#FF8200]',
    text: 'text-[#FF8200]',
  },
  muted: {
    box: 'bg-[#9A8A72]/16 border-[#9A8A72]/45',
    dot: 'bg-[#9A8A72]',
    text: 'text-[#9A8A72]',
  },
};

interface StatusPillBadgeProps {
  text: string;
  tone: StatusTone;
  showDot?: boolean;
  onClick?: () => void;
  testId?: string;
}

export function StatusPillBadge({
  text,
  tone,
  showDot = true,
  onClick,
  testId,
}: StatusPillBadgeProps) {
  const styles = STATUS_PILL_STYLES[tone];
  const inner = (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[5px] whitespace-nowrap ${styles.box}`}
    >
      {showDot && (
        <span aria-hidden="true" className={`h-[7px] w-[7px] shrink-0 rounded-full ${styles.dot}`} />
      )}
      <span
        className={`font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] ${styles.text}`}
      >
        {text}
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        data-testid={testId}
        onClick={onClick}
        className="inline-flex min-h-[44px] shrink-0 items-center justify-center transition-opacity hover:opacity-90"
      >
        {inner}
      </button>
    );
  }
  return (
    <span data-testid={testId} className="inline-flex shrink-0 items-center">
      {inner}
    </span>
  );
}

interface LiquidGlassTopHeaderProps {
  title: string;
  subtitle?: string;
  connectionState: ConnectionState;
  batteryPct?: number | null;
  gpsHasFix?: boolean;
  gpsSatellites?: number;
  onStatusClick: () => void;
}

export function LiquidGlassTopHeader({
  title,
  subtitle,
  connectionState,
  batteryPct = null,
  gpsHasFix = false,
  gpsSatellites,
  onStatusClick,
}: LiquidGlassTopHeaderProps) {
  const statusMap: Record<ConnectionState, { label: string; tone: StatusTone }> = {
    [ConnectionState.CONNECTED]: { label: STRINGS.statusConnected, tone: 'strong' },
    [ConnectionState.CONNECTING]: { label: STRINGS.statusConnecting, tone: 'sky' },
    [ConnectionState.DEMO]: { label: STRINGS.statusDemoBadge, tone: 'medium' },
    [ConnectionState.OFFLINE]: { label: STRINGS.statusOffline, tone: 'weak' },
  };
  const { label, tone } = statusMap[connectionState];
  const hasBattery = batteryPct !== null && Number.isFinite(batteryPct);
  const batteryClass =
    hasBattery && batteryPct <= 20
      ? 'text-signal-weak border-[#FF5A4E]/35 bg-[#FF5A4E]/12'
      : hasBattery && batteryPct <= 45
        ? 'text-signal-medium border-[#FFB020]/35 bg-[#FFB020]/12'
        : 'text-signal-strong border-[#7BD88F]/35 bg-[#7BD88F]/12';

  return (
    <header className="flex w-full items-center justify-between gap-3 pt-2.5 pb-1.5">
      <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-flipper-orange">
        <PixelDolphin size="header" />
      </div>
      <div className="min-w-0 flex-1 pr-1">
        <h1 className="truncate font-mono text-[22px] leading-[28px] font-bold tracking-[-0.3px] text-ink-primary sm:text-[24px] sm:leading-[30px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 line-clamp-2 font-sans text-[12px] leading-4 tracking-[0.2px] text-ink-secondary">
            {subtitle}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <StatusPillBadge
          text={label}
          tone={tone}
          onClick={onStatusClick}
          testId="connection_status_pill"
        />
        {(gpsHasFix || hasBattery) && (
          <div className="-mt-1 flex items-center gap-1.5">
            {gpsHasFix && (
              <span
                title="Định vị GPS sẵn sàng"
                className="inline-flex items-center gap-1 rounded-full border border-[#FF9E2C]/35 bg-[#FF9E2C]/12 px-1.5 py-[1px] font-mono text-[10px] leading-[13px] font-semibold text-cyan-accent tabular-nums"
              >
                <Satellite className="h-[10px] w-[10px]" aria-hidden="true" />
                <span>{gpsSatellites && gpsSatellites > 0 ? `GPS ${gpsSatellites}` : 'GPS'}</span>
              </span>
            )}
            {hasBattery && (
              <span
                title={`Pin ước tính ${Math.round(batteryPct)}%`}
                className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-[1px] font-mono text-[10px] leading-[13px] font-semibold tabular-nums ${batteryClass}`}
              >
                <BatteryCharging className="h-[10px] w-[10px]" aria-hidden="true" />
                <span>{`${Math.round(batteryPct)}%`}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

interface LiquidGlassErrorBannerProps {
  error: AppError | null;
  onDismiss: () => void;
}

export function LiquidGlassErrorBanner({ error, onDismiss }: LiquidGlassErrorBannerProps) {
  if (!error) return null;
  return (
    <LiquidGlassAlertCard compact className="w-full" testId="error_banner">
      <div className="flex items-center gap-2.5">
        <WifiOff className="h-5 w-5 shrink-0 text-rose-error" aria-hidden="true" />
        <p className="min-w-0 flex-1 font-sans text-[12px] leading-4 text-on-rose-container">
          {formatAppError(error)}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={STRINGS.cdDismissError}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-rose-container transition-colors hover:bg-white/10"
        >
          <X className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>
    </LiquidGlassAlertCard>
  );
}

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
  tone?: 'sky' | 'demo';
  testId?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
  tone = 'sky',
  testId,
}: ToggleSwitchProps) {
  const checkedTrack =
    tone === 'demo'
      ? 'bg-[#FFB020]/80 border-[#FFB020]/80'
      : 'bg-[#FF8200]/72 border-[#FF8200]/72';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[30px] w-[52px] shrink-0 items-center rounded-full border p-[3px] transition-colors duration-150 ${
        checked ? checkedTrack : 'border-[#FFF6E9]/25 bg-glass-input'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-[22px] w-[22px] rounded-full shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-[22px] bg-white' : 'translate-x-0 bg-ink-secondary'
        }`}
      />
    </button>
  );
}

export function Esp32HeroImage({ heightClass }: { heightClass: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex w-full items-center justify-center bg-gradient-to-br from-[#1B2230] via-[#141311] to-[#26180B] ${heightClass}`}
      >
        <Cpu className="h-10 w-10 text-sky-accent/70" aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src="/images/esp32_hero.jpg"
      alt={STRINGS.cdEsp32Banner}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full object-cover ${heightClass}`}
    />
  );
}

interface NavDestination {
  route: AppRoute;
  label: string;
  icon: LucideIcon;
  testId: string;
}

const APP_DESTINATIONS: NavDestination[] = [
  { route: AppRoute.WAVES, label: STRINGS.navWaves, icon: Radar, testId: 'nav_tab_waves' },
  {
    route: AppRoute.PROTOCOLS,
    label: STRINGS.navProtocols,
    icon: Cpu,
    testId: 'nav_tab_protocols',
  },
  {
    route: AppRoute.LIBRARY,
    label: STRINGS.navLibrary,
    icon: Bookmark,
    testId: 'nav_tab_library',
  },
  {
    route: AppRoute.SYSTEM,
    label: STRINGS.navSystem,
    icon: Settings,
    testId: 'nav_tab_system',
  },
];

const INDICATOR_OFFSET_CLASS = [
  'translate-x-0',
  'translate-x-full',
  'translate-x-[200%]',
  'translate-x-[300%]',
];

interface NavProps {
  currentRoute: AppRoute;
  hasRogueAlert: boolean;
  isDemoMode: boolean;
  onSelectRoute: (route: AppRoute) => void;
}

export function LiquidGlassBottomBar({
  currentRoute,
  hasRogueAlert,
  isDemoMode,
  onSelectRoute,
}: NavProps) {
  const selectedIndex = Math.max(
    0,
    APP_DESTINATIONS.findIndex((d) => d.route === currentRoute)
  );
  return (
    <nav
      aria-label="Điều hướng chính"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 py-2.5 min-[840px]:hidden"
    >
      <div className="pointer-events-auto relative h-[68px] w-full max-w-[520px] rounded-[16px] border border-[#FFF6E9]/[0.16] bg-gradient-to-b from-glass-dock-top to-glass-dock-bottom p-1.5 shadow-xl shadow-black/50">
        <div className="relative h-full w-full">
          <div
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 w-1/4 rounded-[11px] border border-cyan-accent bg-gradient-to-r from-sky-accent to-deep-violet transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${INDICATOR_OFFSET_CLASS[selectedIndex]}`}
          />
          <div className="relative z-10 grid h-full grid-cols-4">
            {APP_DESTINATIONS.map((dest) => {
              const Icon = dest.icon;
              const selected = dest.route === currentRoute;
              const showDot =
                (dest.route === AppRoute.WAVES && hasRogueAlert) ||
                (dest.route === AppRoute.SYSTEM && isDemoMode);
              const dotClass =
                dest.route === AppRoute.WAVES ? 'bg-signal-weak' : 'bg-signal-medium';
              return (
                <button
                  key={dest.route}
                  type="button"
                  data-testid={dest.testId}
                  aria-current={selected ? 'page' : undefined}
                  onClick={() => onSelectRoute(dest.route)}
                  className="flex flex-col items-center justify-center rounded-[11px] px-1 transition-colors"
                >
                  <span className="relative">
                    <Icon
                      className={`h-[22px] w-[22px] ${selected ? 'text-black' : 'text-ink-secondary'}`}
                      strokeWidth={selected ? 2.3 : 1.9}
                      aria-hidden="true"
                    />
                    {showDot && (
                      <span
                        aria-hidden="true"
                        className={`absolute -top-0.5 -right-[3px] h-[7px] w-[7px] rounded-full ring-1 ring-black/40 ${dotClass}`}
                      />
                    )}
                  </span>
                  <span
                    className={`mt-0.5 max-w-full truncate font-mono text-[10.5px] leading-[14px] tracking-[0.2px] ${
                      selected ? 'font-semibold text-black' : 'font-medium text-ink-secondary'
                    }`}
                  >
                    {dest.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}

export function LiquidGlassNavRail({
  currentRoute,
  hasRogueAlert,
  isDemoMode,
  onSelectRoute,
}: NavProps) {
  return (
    <aside
      aria-label="Điều hướng chính"
      className="sticky top-0 hidden h-screen shrink-0 py-4 pl-4 min-[840px]:flex"
    >
      <nav className="flex h-full w-[88px] flex-col items-center justify-center gap-3 rounded-[12px] border border-[#FFF6E9]/[0.16] bg-gradient-to-b from-glass-dock-top to-glass-dock-bottom px-2 py-[18px]">
        {APP_DESTINATIONS.map((dest) => {
          const Icon = dest.icon;
          const selected = dest.route === currentRoute;
          const showDot =
            (dest.route === AppRoute.WAVES && hasRogueAlert) ||
            (dest.route === AppRoute.SYSTEM && isDemoMode);
          const dotClass = dest.route === AppRoute.WAVES ? 'bg-signal-weak' : 'bg-signal-medium';
          return (
            <button
              key={dest.route}
              type="button"
              data-testid={dest.testId}
              aria-current={selected ? 'page' : undefined}
              onClick={() => onSelectRoute(dest.route)}
              className={`flex min-h-[64px] w-full flex-col items-center justify-center rounded-[11px] px-1 transition-all duration-150 ${
                selected
                  ? 'border border-cyan-accent bg-gradient-to-r from-sky-accent to-deep-violet'
                  : 'border border-transparent hover:bg-white/[0.05]'
              }`}
            >
              <span className="relative">
                <Icon
                  className={`h-[22px] w-[22px] ${selected ? 'text-black' : 'text-ink-secondary'}`}
                  strokeWidth={selected ? 2.3 : 1.9}
                  aria-hidden="true"
                />
                {showDot && (
                  <span
                    aria-hidden="true"
                    className={`absolute -top-0.5 -right-[3px] h-[7px] w-[7px] rounded-full ring-1 ring-black/40 ${dotClass}`}
                  />
                )}
              </span>
              <span
                className={`mt-1 max-w-full truncate font-mono text-[10.5px] leading-[14px] tracking-[0.2px] ${
                  selected ? 'font-semibold text-black' : 'font-medium text-ink-secondary'
                }`}
              >
                {dest.label}
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
