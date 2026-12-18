import { useId, useMemo, useState } from 'react';
import { ChartColumn, Sparkles } from 'lucide-react';
import { formatDecimalVi } from '../data/formatters';
import type { ChannelRecommendation, WifiNetwork } from '../data/models';
import { STRINGS } from '../strings';
import { LiquidGlassCard } from './LiquidGlassComponents';

const PRIMARY_CHANNELS = new Set([1, 6, 11]);
const VIEW_WIDTH = 390;
const VIEW_HEIGHT = 104;
const SLOT_WIDTH = VIEW_WIDTH / 13;
const BAR_WIDTH = 16;
const CURVE_HALF_WIDTH = 2.2;
const CURVE_SAMPLES = 18;
const CURVE_COLORS = [
  '#FF8200',
  '#7BD88F',
  '#38BDF8',
  '#FFC98A',
  '#FF5A4E',
  '#C084FC',
  '#FACC15',
  '#FB923C',
];

const CURVE_SWATCH_CLASSES = [
  'bg-[#FF8200]',
  'bg-[#7BD88F]',
  'bg-[#38BDF8]',
  'bg-[#FFC98A]',
  'bg-[#FF5A4E]',
  'bg-[#C084FC]',
  'bg-[#FACC15]',
  'bg-[#FB923C]',
];

interface ChannelAnalyzerChartProps {
  channelCounts: number[];
  networks?: WifiNetwork[];
  selectedChannel: number | null;
  recommendation?: ChannelRecommendation | null;
  onToggleChannel: (channel: number) => void;
}

function buildBellCurvePath(channel: number, rssi: number): { stroke: string; fill: string } {
  const clamped = Math.max(-95, Math.min(-30, rssi));
  const ratio = (clamped + 95) / 65;
  const peakHeight = Math.max(8, ratio * (VIEW_HEIGHT - 12));
  const pts: string[] = [];

  for (let i = 0; i <= CURVE_SAMPLES; i += 1) {
    const t = -1 + (2 * i) / CURVE_SAMPLES;
    const chPos = channel + t * CURVE_HALF_WIDTH;
    const x = (chPos - 0.5) * SLOT_WIDTH;
    const cosine = 0.5 * (1 + Math.cos(Math.PI * t));
    const y = VIEW_HEIGHT - peakHeight * cosine ** 0.72;
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  const startX = ((channel - CURVE_HALF_WIDTH - 0.5) * SLOT_WIDTH).toFixed(1);
  const endX = ((channel + CURVE_HALF_WIDTH - 0.5) * SLOT_WIDTH).toFixed(1);
  return {
    stroke: `M ${pts.join(' L ')}`,
    fill: `M ${startX} ${VIEW_HEIGHT} L ${pts.join(' L ')} L ${endX} ${VIEW_HEIGHT} Z`,
  };
}

export function ChannelAnalyzerChart({
  channelCounts,
  networks = [],
  selectedChannel,
  recommendation = null,
  onToggleChannel,
}: ChannelAnalyzerChartProps) {
  const [chartMode, setChartMode] = useState<'bar' | 'curve'>('bar');
  const clipId = useId();
  const totalCount = channelCounts.reduce((sum, n) => sum + n, 0);
  const maxCount = Math.max(1, ...channelCounts);
  const peakIndex =
    totalCount > 0
      ? channelCounts.reduce((best, val, idx, arr) => (val > arr[best] ? idx : best), 0)
      : -1;
  const recommendedCh = totalCount > 0 && recommendation ? recommendation.recommendedChannel : null;

  const validCurves = useMemo(() => {
    return networks
      .filter((net) => net.channel >= 1 && net.channel <= 13)
      .slice()
      .sort((a, b) => b.rssi - a.rssi)
      .slice(0, 18)
      .map((net, idx) => ({
        net,
        colorIdx: idx % CURVE_COLORS.length,
        color: CURVE_COLORS[idx % CURVE_COLORS.length],
        paths: buildBellCurvePath(net.channel, net.rssi),
      }));
  }, [networks]);

  const subtitleText =
    selectedChannel !== null
      ? STRINGS.wavesChannelSelected(selectedChannel)
      : peakIndex >= 0
        ? STRINGS.wavesChannelBusiest(peakIndex + 1, channelCounts[peakIndex])
        : STRINGS.wavesChannelClear;

  return (
    <LiquidGlassCard testId="channel_analyzer_card" className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <ChartColumn className="h-[19px] w-[19px] shrink-0 text-sky-accent" aria-hidden="true" />
          <h2 className="truncate font-mono text-[15px] leading-[21px] font-semibold text-ink-primary">
            {STRINGS.wavesChannelTitle}
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          {selectedChannel !== null && (
            <button
              type="button"
              onClick={() => onToggleChannel(selectedChannel)}
              className="min-h-[30px] shrink-0 px-1.5 py-1 font-mono text-[11px] font-medium text-sky-accent whitespace-nowrap hover:underline"
            >
              {STRINGS.wavesChannelReset}
            </button>
          )}
          <div
            role="group"
            aria-label="Chế độ biểu đồ kênh"
            className="inline-flex rounded-[9px] border border-[#FFF6E9]/16 bg-glass-input p-0.5"
          >
            <button
              type="button"
              aria-pressed={chartMode === 'bar'}
              onClick={() => setChartMode('bar')}
              className={`min-h-[26px] rounded-[7px] px-2 font-mono text-[10.5px] font-semibold transition-colors ${
                chartMode === 'bar'
                  ? 'bg-[#FF8200] text-[#0D0E10]'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Cột
            </button>
            <button
              type="button"
              aria-pressed={chartMode === 'curve'}
              onClick={() => setChartMode('curve')}
              className={`min-h-[26px] rounded-[7px] px-2 font-mono text-[10.5px] font-semibold transition-colors ${
                chartMode === 'curve'
                  ? 'bg-[#FF8200] text-[#0D0E10]'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Đường cong
            </button>
          </div>
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between gap-2">
        <p
          className={`font-sans text-[12px] leading-4 ${
            selectedChannel !== null ? 'text-sky-accent' : 'text-ink-secondary'
          }`}
        >
          {subtitleText}
        </p>
        {totalCount > 0 && selectedChannel === null && (
          <p className="font-mono text-[11px] leading-[14px] text-ink-muted whitespace-nowrap">
            {chartMode === 'curve' ? 'Chồng lấn 20 MHz · dBm' : STRINGS.wavesChannelTapHint}
          </p>
        )}
      </div>

      <div className="mt-3.5 grid grid-cols-13">
        {channelCounts.map((count, idx) => {
          const ch = idx + 1;
          const isSelected = selectedChannel === ch;
          const isRecommended = recommendedCh === ch;
          const colorClass = isSelected
            ? 'text-sky-accent'
            : isRecommended
              ? 'text-signal-strong'
              : idx === peakIndex
                ? 'text-violet-accent'
                : 'text-ink-secondary';
          return (
            <span
              key={ch}
              className={`h-[14px] text-center font-mono text-[10px] leading-[14px] font-medium tabular-nums ${colorClass}`}
            >
              {count > 0 ? count : isRecommended ? '★' : ''}
            </span>
          );
        })}
      </div>

      <div
        className="relative mt-1 h-[104px] w-full"
        role="group"
        aria-label={STRINGS.cdChannelChart}
      >
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          preserveAspectRatio="none"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={0} y={0} width={VIEW_WIDTH} height={VIEW_HEIGHT} />
            </clipPath>
            <linearGradient id="ch-grad-selected" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="50%" stopColor="#FF8200" />
              <stop offset="100%" stopColor="#FF8200" />
            </linearGradient>
            <linearGradient id="ch-grad-recommended" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7BD88F" />
              <stop offset="100%" stopColor="#2EE58B" stopOpacity="0.65" />
            </linearGradient>
            <linearGradient id="ch-grad-peak" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF5A4E" />
              <stop offset="100%" stopColor="#FFC98A" />
            </linearGradient>
            <linearGradient id="ch-grad-primary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF9E2C" />
              <stop offset="100%" stopColor="#FF8200" stopOpacity="0.78" />
            </linearGradient>
            <linearGradient id="ch-grad-other" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFC98A" />
              <stop offset="100%" stopColor="#FFB25E" stopOpacity="0.72" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3].map((lineIdx) => {
            const y = (VIEW_HEIGHT - 0.5) * (lineIdx / 3);
            return (
              <line
                key={lineIdx}
                x1={0}
                y1={y}
                x2={VIEW_WIDTH}
                y2={y}
                stroke="rgba(255, 246, 233, 0.12)"
                strokeWidth={1}
                strokeDasharray={lineIdx === 3 ? undefined : '4 4'}
              />
            );
          })}

          {chartMode === 'bar' ? (
            channelCounts.map((count, idx) => {
              const ch = idx + 1;
              const left = idx * SLOT_WIDTH + (SLOT_WIDTH - BAR_WIDTH) / 2;
              const isSelected = selectedChannel === ch;
              const isRecommended = recommendedCh === ch;
              const isDimmed = selectedChannel !== null && !isSelected;
              const fraction = totalCount === 0 ? 0 : count / maxCount;
              const barHeight = count > 0 ? Math.max(8, fraction * (VIEW_HEIGHT - 10)) : 0;
              const top = VIEW_HEIGHT - barHeight;
              const fill = isSelected
                ? 'url(#ch-grad-selected)'
                : isRecommended
                  ? 'url(#ch-grad-recommended)'
                  : idx === peakIndex
                    ? 'url(#ch-grad-peak)'
                    : PRIMARY_CHANNELS.has(ch)
                      ? 'url(#ch-grad-primary)'
                      : 'url(#ch-grad-other)';
              return (
                <g key={ch}>
                  <rect
                    x={left}
                    y={6}
                    width={BAR_WIDTH}
                    height={VIEW_HEIGHT - 6}
                    rx={BAR_WIDTH / 2}
                    ry={BAR_WIDTH / 2}
                    fill={isRecommended ? 'rgba(123, 216, 143, 0.12)' : 'rgba(255, 246, 233, 0.08)'}
                    stroke={isRecommended ? 'rgba(123, 216, 143, 0.45)' : 'none'}
                    strokeWidth={isRecommended ? 1 : 0}
                  />
                  {count > 0 && (
                    <rect
                      x={left}
                      y={top}
                      width={BAR_WIDTH}
                      height={barHeight}
                      rx={BAR_WIDTH / 2}
                      ry={BAR_WIDTH / 2}
                      fill={fill}
                      opacity={isDimmed ? 0.28 : 1}
                      className="transition-all duration-300 ease-out"
                    />
                  )}
                </g>
              );
            })
          ) : (
            <g clipPath={`url(#${clipId})`}>
              {[1, 6, 11].map((ch) => {
                const cx = (ch - 0.5) * SLOT_WIDTH;
                return (
                  <line
                    key={ch}
                    x1={cx}
                    y1={4}
                    x2={cx}
                    y2={VIEW_HEIGHT}
                    stroke={
                      recommendedCh === ch
                        ? 'rgba(123, 216, 143, 0.36)'
                        : 'rgba(255, 246, 233, 0.09)'
                    }
                    strokeWidth={1}
                    strokeDasharray="2 3"
                  />
                );
              })}
              {validCurves.map(({ net, color, paths }) => {
                const isSelected = selectedChannel === net.channel;
                const isDimmed = selectedChannel !== null && !isSelected;
                return (
                  <g key={`${net.mac}-${net.channel}`}>
                    <path
                      d={paths.fill}
                      fill={color}
                      fillOpacity={isDimmed ? 0.05 : isSelected ? 0.28 : 0.16}
                    />
                    <path
                      d={paths.stroke}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSelected ? 2.2 : 1.5}
                      strokeOpacity={isDimmed ? 0.22 : 0.92}
                    />
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        {chartMode === 'curve' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1 flex flex-col justify-between py-0.5 font-mono text-[8.5px] leading-none text-ink-muted/85 tabular-nums"
          >
            <span>-35</span>
            <span>-60</span>
            <span>-85</span>
          </div>
        )}

        <div className="absolute inset-0 grid grid-cols-13">
          {channelCounts.map((count, idx) => {
            const ch = idx + 1;
            const isSelected = selectedChannel === ch;
            return (
              <button
                key={ch}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${STRINGS.wavesChannelShort(ch)}: ${STRINGS.wavesChannelTotal(count)}`}
                onClick={() => onToggleChannel(ch)}
                className="h-full w-full rounded-sm transition-colors hover:bg-white/[0.04]"
              />
            );
          })}
        </div>
      </div>

      <div className="mt-1.5 grid grid-cols-13">
        {channelCounts.map((_, idx) => {
          const ch = idx + 1;
          const isSelected = selectedChannel === ch;
          const isRecommended = recommendedCh === ch;
          const isPrimary = PRIMARY_CHANNELS.has(ch);
          const colorClass = isSelected
            ? 'text-sky-accent font-bold'
            : isRecommended
              ? 'text-signal-strong font-bold'
              : isPrimary
                ? 'text-ink-primary font-bold'
                : 'text-ink-muted font-normal';
          return (
            <button
              key={ch}
              type="button"
              onClick={() => onToggleChannel(ch)}
              className={`text-center font-mono text-[10.5px] leading-[14px] tabular-nums ${colorClass}`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      {chartMode === 'curve' && validCurves.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {validCurves.slice(0, 8).map(({ net, colorIdx }) => {
            const isSelected = selectedChannel === net.channel;
            return (
              <button
                key={`legend-${net.mac}`}
                type="button"
                onClick={() => onToggleChannel(net.channel)}
                className={`inline-flex max-w-[155px] items-center gap-1 rounded-[7px] border px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums transition-colors ${
                  isSelected
                    ? 'border-[#FF8200]/60 bg-[#FF8200]/16 text-ink-primary'
                    : 'border-[#FFF6E9]/12 bg-glass-input text-ink-secondary hover:border-[#FFF6E9]/28'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${CURVE_SWATCH_CLASSES[colorIdx]}`}
                  aria-hidden="true"
                />
                <span className="truncate">{net.ssid.trim() || STRINGS.wavesHiddenSsid}</span>
                <span className="shrink-0 text-ink-muted">{`K${net.channel}`}</span>
              </button>
            );
          })}
        </div>
      )}

      {recommendedCh !== null && recommendation && (
        <div
          data-testid="channel_recommendation_bar"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#7BD88F]/30 bg-[#7BD88F]/10 px-2.5 py-1.5"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] leading-4 font-semibold text-signal-strong">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{`Gợi ý ít nhiễu: kênh ${recommendedCh}`}</span>
          </span>
          <span className="font-mono text-[10.5px] leading-[14px] text-ink-secondary tabular-nums">
            {`Điểm nhiễu K1: ${formatDecimalVi(recommendation.scores[1] ?? 0, 1)} · K6: ${formatDecimalVi(recommendation.scores[6] ?? 0, 1)} · K11: ${formatDecimalVi(recommendation.scores[11] ?? 0, 1)}`}
          </span>
        </div>
      )}
    </LiquidGlassCard>
  );
}
