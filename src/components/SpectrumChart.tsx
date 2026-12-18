import { useId, useMemo, useState } from 'react';
import { Layers, RotateCcw, TrendingUp } from 'lucide-react';
import { formatIsoDateTimeVi } from '../data/formatters';
import type { SpectrumData, SpectrumHistoryEntry } from '../data/models';

const VIEW_W = 360;
const VIEW_H = 132;
const PAD_TOP = 10;
const PAD_BOTTOM = 4;
const PLOT_H = VIEW_H - PAD_TOP - PAD_BOTTOM;

const WATERFALL_ROWS = 20;
const WATERFALL_H = 72;
const WATERFALL_MAX_BINS = 64;

const WIFI_MARKERS = [
  { label: 'CH1', mhz: 2412 },
  { label: 'CH6', mhz: 2437 },
  { label: 'CH11', mhz: 2462 },
];

interface SpectrumChartProps {
  data: SpectrumData | null;
  emptyHint: string;
  maxHold?: number[];
  history?: SpectrumHistoryEntry[];
  onResetMaxHold?: () => void;
}

function downsamplePeak(levels: number[], targetBins: number): number[] {
  if (levels.length <= targetBins) return levels;
  const out = new Array<number>(targetBins);
  const ratio = levels.length / targetBins;
  for (let i = 0; i < targetBins; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.max(start + 1, Math.min(levels.length, Math.floor((i + 1) * ratio)));
    let maxVal = 0;
    for (let j = start; j < end; j += 1) {
      if (levels[j] > maxVal) maxVal = levels[j];
    }
    out[i] = maxVal;
  }
  return out;
}

function levelToHeatColor(level: number): string | null {
  if (level < 10) return null;
  if (level < 26) return '#3A1F08';
  if (level < 46) return '#B8500A';
  if (level < 68) return '#FF8200';
  if (level < 86) return '#FF5A4E';
  return '#FFF6E9';
}

export function SpectrumChart({
  data,
  emptyHint,
  maxHold = [],
  history = [],
  onResetMaxHold,
}: SpectrumChartProps) {
  const gradId = useId();
  const peakGradId = useId();
  const [showMaxHold, setShowMaxHold] = useState(true);
  const [showWaterfall, setShowWaterfall] = useState(true);

  const count = data?.levels.length ?? 0;
  const hasMaxHold = count > 0 && maxHold.length === count;
  const hasHistory = history.length > 0;

  const maxHoldPoints = useMemo(() => {
    if (!hasMaxHold || count === 0) return '';
    const slotW = VIEW_W / count;
    return maxHold
      .map((level, idx) => {
        const clamped = Math.max(0, Math.min(100, level));
        const x = (idx + 0.5) * slotW;
        const y = PAD_TOP + PLOT_H - (clamped / 100) * PLOT_H;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [hasMaxHold, count, maxHold]);

  const waterfallCells = useMemo(() => {
    if (!showWaterfall || history.length === 0) return [];
    const rows = history.slice(0, WATERFALL_ROWS);
    const rowH = WATERFALL_H / WATERFALL_ROWS;
    const cells: Array<{ key: string; x: number; y: number; w: number; h: number; fill: string }> = [];
    for (let r = 0; r < rows.length; r += 1) {
      const bins = downsamplePeak(rows[r].levels, WATERFALL_MAX_BINS);
      if (bins.length === 0) continue;
      const cellW = VIEW_W / bins.length;
      const y = r * rowH;
      for (let c = 0; c < bins.length; c += 1) {
        const fill = levelToHeatColor(bins[c]);
        if (!fill) continue;
        cells.push({
          key: `${r}-${c}`,
          x: c * cellW,
          y,
          w: cellW + 0.2,
          h: rowH + 0.15,
          fill,
        });
      }
    }
    return cells;
  }, [showWaterfall, history]);

  if (!data || count === 0) {
    return (
      <div className="flex h-[186px] w-full flex-col items-center justify-center rounded-[12px] border border-dashed border-[#FFF6E9]/18 bg-glass-input px-4 text-center">
        <p className="font-mono text-[12px] font-medium text-ink-secondary">{emptyHint}</p>
      </div>
    );
  }

  const endMhz = data.startMhz + (count - 1) * data.stepMhz;
  const spanMhz = Math.max(0.01, endMhz - data.startMhz);
  const slotW = VIEW_W / count;
  const barW = Math.max(1.2, slotW - (count > 80 ? 0.45 : 1.0));
  const is24Ghz = data.startMhz === 2400 && data.stepMhz === 1;
  const peakX = (data.peakIndex + 0.5) * slotW;

  const axisTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const val = data.startMhz + spanMhz * t;
    return spanMhz >= 40 ? `${Math.round(val)}` : val.toFixed(1);
  });

  return (
    <div className="rounded-[12px] border border-[#FFF6E9]/14 bg-glass-input p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-mono text-[11.5px] font-semibold text-ink-primary">
            {data.bandLabel}
          </p>
          <p className="font-mono text-[10px] text-ink-muted tabular-nums">
            {`Cập nhật: ${formatIsoDateTimeVi(data.updatedAt)}`}
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-[#FF5A4E]/45 bg-[#FF5A4E]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-error tabular-nums whitespace-nowrap">
          {`Đỉnh: ${data.peakFreqMhz} MHz · ${Math.round(data.peakLevel)}%`}
        </span>
      </div>

      {(hasMaxHold || hasHistory) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {hasMaxHold && (
            <button
              type="button"
              aria-pressed={showMaxHold}
              onClick={() => setShowMaxHold((prev) => !prev)}
              className={`inline-flex min-h-[26px] items-center gap-1 rounded-[7px] border px-2 font-mono text-[10px] font-semibold transition-colors ${
                showMaxHold
                  ? 'border-[#FFF6E9]/55 bg-[#FFF6E9]/14 text-ink-primary'
                  : 'border-[#FFF6E9]/14 bg-black/25 text-ink-muted hover:text-ink-secondary'
              }`}
            >
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              <span>Giữ đỉnh</span>
            </button>
          )}
          {hasMaxHold && onResetMaxHold && (
            <button
              type="button"
              onClick={onResetMaxHold}
              className="inline-flex min-h-[26px] items-center gap-1 rounded-[7px] border border-[#FFF6E9]/14 bg-black/25 px-2 font-mono text-[10px] font-medium text-ink-secondary transition-colors hover:border-[#FF8200]/45 hover:text-sky-accent"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Đặt lại</span>
            </button>
          )}
          {hasHistory && (
            <button
              type="button"
              aria-pressed={showWaterfall}
              onClick={() => setShowWaterfall((prev) => !prev)}
              className={`inline-flex min-h-[26px] items-center gap-1 rounded-[7px] border px-2 font-mono text-[10px] font-semibold transition-colors ${
                showWaterfall
                  ? 'border-[#FF8200]/55 bg-[#FF8200]/16 text-sky-accent'
                  : 'border-[#FFF6E9]/14 bg-black/25 text-ink-muted hover:text-ink-secondary'
              }`}
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              <span>{`Thác nước (${Math.min(history.length, WATERFALL_ROWS)})`}</span>
            </button>
          )}
        </div>
      )}

      <div className="relative mt-2.5 h-[132px] w-full">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Biểu đồ phổ ${data.bandLabel}, đỉnh tại ${data.peakFreqMhz} MHz`}
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF9E2C" />
              <stop offset="65%" stopColor="#FF8200" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#FF8200" stopOpacity="0.28" />
            </linearGradient>
            <linearGradient id={peakGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="28%" stopColor="#FF5A4E" />
              <stop offset="100%" stopColor="#FF8200" stopOpacity="0.7" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
            const y = PAD_TOP + PLOT_H * t;
            return (
              <line
                key={idx}
                x1={0}
                y1={y}
                x2={VIEW_W}
                y2={y}
                stroke="rgba(255, 246, 233, 0.1)"
                strokeWidth={0.8}
                strokeDasharray={idx === 4 ? undefined : '3 3'}
              />
            );
          })}

          {is24Ghz &&
            WIFI_MARKERS.map((marker) => {
              const x = ((marker.mhz - data.startMhz) / spanMhz) * VIEW_W;
              return (
                <line
                  key={marker.label}
                  x1={x}
                  y1={PAD_TOP}
                  x2={x}
                  y2={VIEW_H - PAD_BOTTOM}
                  stroke="rgba(123, 216, 143, 0.32)"
                  strokeWidth={1}
                  strokeDasharray="2 3"
                />
              );
            })}

          <line
            x1={peakX}
            y1={PAD_TOP}
            x2={peakX}
            y2={VIEW_H - PAD_BOTTOM}
            stroke="rgba(255, 90, 78, 0.55)"
            strokeWidth={1}
          />

          {data.levels.map((level, idx) => {
            const clamped = Math.max(0, Math.min(100, level));
            const h = Math.max(1.5, (clamped / 100) * PLOT_H);
            const x = idx * slotW + (slotW - barW) / 2;
            const y = PAD_TOP + PLOT_H - h;
            const isPeak = idx === data.peakIndex;
            const isHot = clamped >= 70 && !isPeak;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={barW > 2 ? 0.8 : 0.3}
                fill={isPeak ? `url(#${peakGradId})` : isHot ? '#FF5A4E' : `url(#${gradId})`}
                opacity={isPeak ? 1 : 0.88}
              />
            );
          })}

          {showMaxHold && maxHoldPoints.length > 0 && (
            <polyline
              fill="none"
              stroke="#FFF6E9"
              strokeWidth={1.35}
              strokeOpacity={0.9}
              strokeLinejoin="round"
              points={maxHoldPoints}
            />
          )}
        </svg>
      </div>

      {showWaterfall && hasHistory && (
        <div className="mt-2">
          <div className="h-[72px] w-full overflow-hidden rounded-[6px] border border-[#FFF6E9]/12 bg-[#111215]">
            <svg
              viewBox={`0 0 ${VIEW_W} ${WATERFALL_H}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Biểu đồ thác nước ${data.bandLabel}, ${Math.min(history.length, WATERFALL_ROWS)} khung quét gần nhất`}
              className="h-full w-full"
            >
              {waterfallCells.map((cell) => (
                <rect
                  key={cell.key}
                  x={cell.x}
                  y={cell.y}
                  width={cell.w}
                  height={cell.h}
                  fill={cell.fill}
                />
              ))}
              {is24Ghz &&
                WIFI_MARKERS.map((marker) => {
                  const x = ((marker.mhz - data.startMhz) / spanMhz) * VIEW_W;
                  return (
                    <line
                      key={`wf-${marker.label}`}
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={WATERFALL_H}
                      stroke="rgba(123, 216, 143, 0.25)"
                      strokeWidth={0.9}
                      strokeDasharray="2 3"
                    />
                  );
                })}
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-ink-muted">
            <span>Mới nhất ở trên</span>
            <span className="inline-flex items-center gap-1">
              <span>Thấp</span>
              <span className="inline-flex h-1.5 w-14 overflow-hidden rounded-full bg-gradient-to-r from-[#3A1F08] via-[#FF8200] to-[#FFF6E9]" />
              <span>Cao</span>
            </span>
          </div>
        </div>
      )}

      <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-ink-muted tabular-nums">
        {axisTicks.map((tick, idx) => (
          <span key={idx}>{idx === axisTicks.length - 1 ? `${tick} MHz` : tick}</span>
        ))}
      </div>

      {is24Ghz && (
        <div className="mt-1.5 flex items-center gap-3 font-mono text-[10px] text-signal-strong/90">
          <span>Vạch nét đứt xanh: Wi-Fi CH1 (2412) · CH6 (2437) · CH11 (2462 MHz)</span>
        </div>
      )}
    </div>
  );
}
