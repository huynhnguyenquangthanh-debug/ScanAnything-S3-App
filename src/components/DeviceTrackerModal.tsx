import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Bluetooth,
  Bookmark,
  BookmarkPlus,
  Clock,
  Copy,
  Minus,
  Radio,
  RefreshCw,
  Shuffle,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { getRssiBeepIntervalMs, playRssiGeigerBeep } from '../data/audioFeedback';
import { decodeBleServiceUuid, estimateDistanceMeters } from '../data/formatters';
import {
  ScanMode,
  SignalStrength,
  toSignalStrength,
  type BleDevice,
  type PresenceFrame,
  type RssiSample,
  type TrackedDeviceTarget,
} from '../data/models';
import { LiquidGlassActionButton, ToggleSwitch } from './LiquidGlassComponents';

const MAX_DBM = -30;
const MIN_DBM = -100;
const VIEW_W = 360;
const VIEW_H = 148;
const PAD_LEFT = 32;
const PAD_RIGHT = 10;
const PAD_TOP = 12;
const PAD_BOTTOM = 16;
const PLOT_W = VIEW_W - PAD_LEFT - PAD_RIGHT;
const PLOT_H = VIEW_H - PAD_TOP - PAD_BOTTOM;
const GUIDE_LEVELS = [-40, -60, -80, -100];

const STRENGTH_META: Record<
  SignalStrength,
  { text: string; colorClass: string; badgeClass: string; hex: string }
> = {
  [SignalStrength.STRONG]: {
    text: 'Rất gần / Mạnh',
    colorClass: 'text-signal-strong',
    badgeClass: 'border-[#7BD88F]/45 bg-[#7BD88F]/14 text-signal-strong',
    hex: '#7BD88F',
  },
  [SignalStrength.MEDIUM]: {
    text: 'Trung bình',
    colorClass: 'text-signal-medium',
    badgeClass: 'border-[#FFB020]/45 bg-[#FFB020]/14 text-signal-medium',
    hex: '#FFB020',
  },
  [SignalStrength.WEAK]: {
    text: 'Xa / Yếu',
    colorClass: 'text-signal-weak',
    badgeClass: 'border-[#FF5A4E]/45 bg-[#FF5A4E]/14 text-signal-weak',
    hex: '#FF5A4E',
  },
};

function rssiToY(rssi: number): number {
  const clamped = Math.max(MIN_DBM, Math.min(MAX_DBM, rssi));
  const ratio = (MAX_DBM - clamped) / (MAX_DBM - MIN_DBM);
  return PAD_TOP + ratio * PLOT_H;
}

function formatAddressTypeVi(addressType: string): string {
  const low = addressType.trim().toLowerCase();
  if (low.includes('random')) return 'Ngẫu nhiên (BLE)';
  if (low.includes('public')) return 'Công khai';
  return addressType.trim() || 'Chưa rõ';
}

interface DeviceTrackerModalProps {
  target: TrackedDeviceTarget;
  samples: RssiSample[];
  hasAlias: boolean;
  isScanning: boolean;
  bleDetails?: BleDevice | null;
  isRandomizedMac?: boolean;
  presenceFrames?: PresenceFrame[];
  isWatched?: boolean;
  onToggleWatch?: () => void;
  onCopyMac?: () => void;
  onScanNow: () => void;
  onEditAlias: () => void;
  onClose: () => void;
}

export function DeviceTrackerModal({
  target,
  samples,
  hasAlias,
  isScanning,
  bleDetails = null,
  isRandomizedMac = false,
  presenceFrames = [],
  isWatched = false,
  onToggleWatch,
  onCopyMac,
  onScanNow,
  onEditAlias,
  onClose,
}: DeviceTrackerModalProps) {
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [liveSweep, setLiveSweep] = useState(false);
  const areaGradId = useId();

  const latest = samples.length > 0 ? samples[samples.length - 1] : null;
  const latestRssiRef = useRef<number | null>(latest ? latest.rssi : null);
  latestRssiRef.current = latest ? latest.rssi : null;

  const isScanningRef = useRef(isScanning);
  isScanningRef.current = isScanning;

  const onScanNowRef = useRef(onScanNow);
  onScanNowRef.current = onScanNow;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!audioEnabled) return;
    let cancelled = false;
    let timerId: number | null = null;

    const tick = () => {
      if (cancelled) return;
      const rssi = latestRssiRef.current;
      const delay = rssi !== null ? getRssiBeepIntervalMs(rssi) : 1200;
      if (rssi !== null) {
        playRssiGeigerBeep(rssi);
      }
      timerId = window.setTimeout(tick, delay);
    };
    tick();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [audioEnabled]);

  useEffect(() => {
    if (!liveSweep) return;
    const interval = window.setInterval(() => {
      if (!isScanningRef.current) {
        onScanNowRef.current();
      }
    }, 2600);
    return () => window.clearInterval(interval);
  }, [liveSweep]);

  const stats = useMemo(() => {
    if (samples.length === 0) return null;
    let min = samples[0].rssi;
    let max = samples[0].rssi;
    let sum = 0;
    for (const s of samples) {
      if (s.rssi < min) min = s.rssi;
      if (s.rssi > max) max = s.rssi;
      sum += s.rssi;
    }
    const avg = Math.round(sum / samples.length);
    let trend: 'up' | 'down' | 'flat' = 'flat';
    if (samples.length >= 2) {
      const delta = samples[samples.length - 1].rssi - samples[samples.length - 2].rssi;
      if (delta >= 2) trend = 'up';
      else if (delta <= -2) trend = 'down';
    }
    return { min, max, avg, trend };
  }, [samples]);

  const points = useMemo(() => {
    if (samples.length === 0) return [];
    const denom = Math.max(1, samples.length - 1);
    return samples.map((s, idx) => ({
      x: samples.length === 1 ? PAD_LEFT + PLOT_W / 2 : PAD_LEFT + (idx / denom) * PLOT_W,
      y: rssiToY(s.rssi),
      sample: s,
    }));
  }, [samples]);

  const presenceSummary = useMemo(() => {
    if (presenceFrames.length === 0) return null;
    const macUpper = target.mac.toUpperCase();
    const recent = presenceFrames.slice(-16);
    const hits = recent.map((frame) => ({
      label: frame.label,
      present: frame.presentMacs.includes(macUpper),
    }));
    const count = hits.filter((h) => h.present).length;
    const pct = Math.round((count / hits.length) * 100);
    return { hits, count, total: hits.length, pct };
  }, [presenceFrames, target.mac]);

  const linePath = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length >= 2
      ? `M ${points[0].x.toFixed(1)} ${(PAD_TOP + PLOT_H).toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
        ` L ${points[points.length - 1].x.toFixed(1)} ${(PAD_TOP + PLOT_H).toFixed(1)} Z`
      : '';

  const currentRssi = latest?.rssi ?? bleDetails?.rssi ?? null;
  const strength = latest ? toSignalStrength(latest.rssi) : SignalStrength.WEAK;
  const meta = STRENGTH_META[strength];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracker-modal-title"
      data-testid="device_tracker_modal"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-[460px] flex-col overflow-hidden rounded-[24px] border border-[#FF8200]/45 bg-gradient-to-b from-glass-dialog-top to-glass-dialog-bottom shadow-2xl shadow-black/75"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#FFF6E9]/10 px-5 pt-4 pb-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-[#FF8200]/45 bg-[#FF8200]/15">
              {target.mode === ScanMode.WIFI ? (
                <Wifi className="h-5 w-5 text-sky-accent" aria-hidden="true" />
              ) : (
                <Bluetooth className="h-5 w-5 text-sky-accent" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10.5px] font-semibold tracking-[0.4px] text-sky-accent uppercase">
                Dò tín hiệu RSSI
              </p>
              <h2
                id="tracker-modal-title"
                className="truncate font-mono text-[16px] leading-[22px] font-bold text-ink-primary"
              >
                {target.displayName}
              </h2>
              <p className="truncate font-mono text-[11px] text-ink-muted tabular-nums">
                {`${target.mac} · ${target.vendor}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ dò tín hiệu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/10 hover:text-ink-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-4">
          {(onToggleWatch || onCopyMac || isRandomizedMac) && (
            <div className="flex flex-wrap items-center gap-2">
              {onToggleWatch && (
                <button
                  type="button"
                  aria-pressed={isWatched}
                  onClick={onToggleWatch}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-[10px] border px-2.5 font-mono text-[11px] font-semibold transition-colors ${
                    isWatched
                      ? 'border-[#FFB020]/60 bg-[#FFB020]/18 text-signal-medium'
                      : 'border-[#FFF6E9]/16 bg-glass-input text-ink-secondary hover:border-[#FF8200]/45 hover:text-ink-primary'
                  }`}
                >
                  {isWatched ? (
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isWatched ? 'Đang theo dõi' : 'Theo dõi'}</span>
                </button>
              )}
              {onCopyMac && (
                <button
                  type="button"
                  onClick={onCopyMac}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-[10px] border border-[#FFF6E9]/16 bg-glass-input px-2.5 font-mono text-[11px] font-semibold text-ink-secondary transition-colors hover:border-[#FF8200]/45 hover:text-ink-primary"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Chép MAC</span>
                </button>
              )}
              {isRandomizedMac && (
                <span className="inline-flex min-h-[28px] items-center gap-1 rounded-[9px] border border-[#FFC98A]/35 bg-[#FFC98A]/10 px-2 font-mono text-[10.5px] font-medium text-violet-accent">
                  <Shuffle className="h-3 w-3" aria-hidden="true" />
                  <span>MAC ngẫu nhiên</span>
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#FFF6E9]/12 bg-glass-input px-4 py-3">
            <div>
              <p className="font-mono text-[11px] text-ink-secondary">Cường độ hiện tại</p>
              <p
                className={`mt-0.5 font-mono text-[28px] leading-none font-extrabold tabular-nums ${
                  latest ? meta.colorClass : 'text-ink-muted'
                }`}
              >
                {latest ? `${latest.rssi} dBm` : '—'}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              {latest && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${meta.badgeClass}`}
                >
                  {meta.text}
                </span>
              )}
              {stats && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-secondary">
                  {stats.trend === 'up' && (
                    <>
                      <TrendingUp className="h-3.5 w-3.5 text-signal-strong" aria-hidden="true" />
                      <span className="text-signal-strong">Đang lại gần</span>
                    </>
                  )}
                  {stats.trend === 'down' && (
                    <>
                      <TrendingDown className="h-3.5 w-3.5 text-signal-weak" aria-hidden="true" />
                      <span className="text-signal-weak">Đang ra xa</span>
                    </>
                  )}
                  {stats.trend === 'flat' && (
                    <>
                      <Minus className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      <span>Ổn định</span>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <StatBox label="Thấp nhất" value={stats ? `${stats.min} dBm` : '—'} />
            <StatBox label="Trung bình" value={stats ? `${stats.avg} dBm` : '—'} />
            <StatBox label="Mạnh nhất" value={stats ? `${stats.max} dBm` : '—'} />
          </div>

          <div className="rounded-[14px] border border-[#FFF6E9]/12 bg-glass-input p-2.5">
            <div className="h-[148px] w-full">
              <svg
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                role="img"
                aria-label={`Biểu đồ lịch sử RSSI của ${target.displayName}`}
                className="h-full w-full"
              >
                <defs>
                  <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={meta.hex} stopOpacity="0.38" />
                    <stop offset="100%" stopColor={meta.hex} stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {GUIDE_LEVELS.map((lvl) => {
                  const y = rssiToY(lvl);
                  return (
                    <g key={lvl}>
                      <line
                        x1={PAD_LEFT}
                        y1={y}
                        x2={VIEW_W - PAD_RIGHT}
                        y2={y}
                        stroke="rgba(255, 246, 233, 0.1)"
                        strokeWidth={1}
                        strokeDasharray={lvl === -100 ? undefined : '3 3'}
                      />
                      <text
                        x={PAD_LEFT - 5}
                        y={y + 3}
                        textAnchor="end"
                        fill="#9A8A72"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {lvl}
                      </text>
                    </g>
                  );
                })}

                {areaPath && <path d={areaPath} fill={`url(#${areaGradId})`} />}

                {points.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke={meta.hex}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={linePath}
                  />
                )}

                {points.map((p, idx) => {
                  const isLast = idx === points.length - 1;
                  return isLast ? (
                    <g key={idx}>
                      <circle cx={p.x} cy={p.y} r={7} fill={meta.hex} opacity={0.25} />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={3.8}
                        fill={meta.hex}
                        stroke="#FFFFFF"
                        strokeWidth={1.4}
                      />
                    </g>
                  ) : (
                    <circle key={idx} cx={p.x} cy={p.y} r={2} fill={meta.hex} opacity={0.75} />
                  );
                })}
              </svg>
            </div>
            <div className="flex items-center justify-between px-1 font-mono text-[10px] text-ink-muted tabular-nums">
              <span>{samples.length > 0 ? samples[0].label : 'Chưa có mẫu'}</span>
              <span>{`${samples.length} mẫu đo`}</span>
              <span>{latest ? latest.label : ''}</span>
            </div>
          </div>

          {presenceSummary && (
            <div className="rounded-[14px] border border-[#FFF6E9]/12 bg-glass-input px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ink-primary">
                  <Clock className="h-3.5 w-3.5 text-sky-accent" aria-hidden="true" />
                  <span>Nhịp xuất hiện gần đây</span>
                </span>
                <span className="font-mono text-[10.5px] font-semibold text-signal-strong tabular-nums">
                  {`${presenceSummary.count}/${presenceSummary.total} lần · ${presenceSummary.pct}%`}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1" aria-label="Dải lịch sử xuất hiện thiết bị">
                {presenceSummary.hits.map((hit, idx) => (
                  <div
                    key={`${hit.label}-${idx}`}
                    title={`${hit.label}: ${hit.present ? 'Có mặt' : 'Không thấy'}`}
                    className={`h-3.5 flex-1 rounded-[3px] ${
                      hit.present
                        ? 'bg-signal-strong shadow-xs shadow-[#7BD88F]/35'
                        : 'bg-[#FFF6E9]/10'
                    }`}
                  />
                ))}
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-ink-muted tabular-nums">
                <span>{presenceSummary.hits[0].label}</span>
                <span>{presenceSummary.hits[presenceSummary.hits.length - 1].label}</span>
              </div>
            </div>
          )}

          {target.mode === ScanMode.BLE && (
            <div className="rounded-[14px] border border-[#FFF6E9]/12 bg-glass-input px-3.5 py-3">
              <div className="flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-ink-primary">
                <Radio className="h-3.5 w-3.5 text-sky-accent" aria-hidden="true" />
                <span>Chi tiết quảng bá BLE</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
                <InspectorCell
                  label="Kiểu địa chỉ"
                  value={formatAddressTypeVi(bleDetails?.addressType ?? '')}
                />
                <InspectorCell
                  label="Kết nối"
                  value={
                    bleDetails?.connectable === true
                      ? 'Có thể kết nối'
                      : bleDetails?.connectable === false
                        ? 'Chỉ quảng bá'
                        : 'Chưa rõ'
                  }
                />
                <InspectorCell
                  label="TxPower"
                  value={
                    bleDetails?.txPower !== null && bleDetails?.txPower !== undefined
                      ? `${bleDetails.txPower} dBm`
                      : '—'
                  }
                />
                <InspectorCell
                  label="Khoảng cách ~"
                  value={
                    currentRssi !== null
                      ? estimateDistanceMeters(currentRssi, bleDetails?.txPower)
                      : '—'
                  }
                />
              </div>

              {bleDetails?.serviceUuids && bleDetails.serviceUuids.length > 0 && (
                <div className="mt-2.5">
                  <p className="font-mono text-[10px] text-ink-muted">Dịch vụ SIG công bố</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {bleDetails.serviceUuids.map((uuid) => (
                      <span
                        key={uuid}
                        className="rounded-[7px] border border-[#FF8200]/30 bg-[#FF8200]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-sky-accent"
                      >
                        {decodeBleServiceUuid(uuid)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-2 font-sans text-[10.5px] leading-[14px] text-ink-muted">
                Khoảng cách chỉ ước lượng tham khảo từ RSSI và có thể sai lệch khi có tường hoặc vật cản.
                {isRandomizedMac
                  ? ' Thiết bị dùng địa chỉ ngẫu nhiên nên MAC có thể đổi theo phiên.'
                  : ''}
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2.5 rounded-[14px] border border-[#FFF6E9]/12 bg-glass-input px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {audioEnabled ? (
                  <Volume2 className="h-4 w-4 shrink-0 text-sky-accent" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="font-mono text-[12px] font-medium text-ink-primary">
                    Âm báo Geiger (trình duyệt)
                  </p>
                  <p className="font-sans text-[11px] text-ink-muted">
                    Bíp nhanh và cao hơn khi tiến lại gần nguồn phát
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={audioEnabled}
                onChange={setAudioEnabled}
                ariaLabel="Bật hoặc tắt âm báo Geiger"
              />
            </div>

            <div className="h-px bg-[#FFF6E9]/10" />

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[12px] font-medium text-ink-primary">
                  Tự động quét liên tục
                </p>
                <p className="font-sans text-[11px] text-ink-muted">
                  Lặp lại quét mỗi 2,6 giây khi đang mở cửa sổ này
                </p>
              </div>
              <ToggleSwitch
                checked={liveSweep}
                onChange={setLiveSweep}
                ariaLabel="Bật hoặc tắt tự động quét liên tục"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-[#FFF6E9]/10 px-5 py-3.5">
          <LiquidGlassActionButton
            text="Quét lại ngay"
            onClick={onScanNow}
            icon={RefreshCw}
            isLoading={isScanning}
            filled
            tone="cyan"
            className="w-full"
          />
          <LiquidGlassActionButton
            text={hasAlias ? 'Sửa tên gợi nhớ' : 'Đặt tên gợi nhớ'}
            onClick={onEditAlias}
            icon={hasAlias ? Bookmark : BookmarkPlus}
            filled={false}
            tone="violet"
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] border border-[#FFF6E9]/12 bg-glass-input px-3 py-2 text-center">
      <p className="font-mono text-[10px] text-ink-muted">{label}</p>
      <p className="mt-0.5 font-mono text-[13px] font-bold text-ink-primary tabular-nums">
        {value}
      </p>
    </div>
  );
}

function InspectorCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[9px] border border-[#FFF6E9]/10 bg-black/25 px-2.5 py-1.5">
      <p className="font-mono text-[9.5px] text-ink-muted">{label}</p>
      <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-ink-primary tabular-nums">
        {value}
      </p>
    </div>
  );
}
