import { useMemo } from 'react';
import { Copy, Download } from 'lucide-react';
import { downloadTextFile } from '../data/exporters';
import { buildIrTextSnippet } from '../data/formatters';
import type { SavedTagRecord } from '../data/models';

const VIEW_W = 360;
const VIEW_H = 54;
const Y_HIGH = 10;
const Y_LOW = 44;

interface IrWaveformViewProps {
  tag: SavedTagRecord;
  onNotify?: (message: string) => void;
  compact?: boolean;
}

function toSafeSlug(label: string): string {
  const cleaned = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  return cleaned.length > 0 ? cleaned : 'ir_signal';
}

export function IrWaveformView({ tag, onNotify, compact = false }: IrWaveformViewProps) {
  const timings = tag.rawTimingsUs ?? [];

  const geometry = useMemo(() => {
    if (timings.length === 0) return null;
    const totalUs = timings.reduce((sum, v) => sum + (v > 0 ? v : 0), 0);
    if (totalUs <= 0) return null;
    const pts: string[] = [`0,${Y_LOW}`];
    const marks: Array<{ x: number; w: number }> = [];
    let cursorUs = 0;

    for (let i = 0; i < timings.length; i += 1) {
      const dur = timings[i] > 0 ? timings[i] : 0;
      const x1 = (cursorUs / totalUs) * VIEW_W;
      cursorUs += dur;
      const x2 = (cursorUs / totalUs) * VIEW_W;
      const isMark = i % 2 === 0;
      const y = isMark ? Y_HIGH : Y_LOW;
      pts.push(`${x1.toFixed(2)},${y}`);
      pts.push(`${x2.toFixed(2)},${y}`);
      if (isMark && x2 > x1) {
        marks.push({ x: x1, w: Math.max(0.6, x2 - x1) });
      }
    }
    pts.push(`${VIEW_W},${Y_LOW}`);
    return {
      totalMs: (totalUs / 1000).toFixed(1).replace('.', ','),
      count: timings.length,
      polyline: pts.join(' '),
      marks,
    };
  }, [timings]);

  const handleCopyTimings = async () => {
    if (timings.length === 0) return;
    try {
      await navigator.clipboard.writeText(timings.join(', '));
      onNotify?.(`Đã sao chép ${timings.length} xung IR (µs).`);
    } catch {
      onNotify?.('Không thể truy cập bộ nhớ tạm.');
    }
  };

  const handleDownloadIr = () => {
    const content = buildIrTextSnippet(tag);
    const fileName = `${toSafeSlug(tag.label)}.ir`;
    const ok = downloadTextFile(content, fileName, 'text/plain;charset=utf-8');
    onNotify?.(ok ? `Đã tải tệp ${fileName}.` : 'Không thể tải tệp .ir.');
  };

  if (!geometry) return null;

  return (
    <div
      className={`rounded-[10px] border border-[#FF8200]/28 bg-black/35 ${
        compact ? 'p-2' : 'p-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-mono text-[10px] font-semibold text-sky-accent tabular-nums">
          {`Dạng sóng IR · ${geometry.count} xung · ${geometry.totalMs} ms`}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyTimings}
            className="inline-flex min-h-[26px] items-center gap-1 rounded-[7px] border border-[#FFF6E9]/16 bg-white/[0.04] px-2 font-mono text-[10px] font-medium text-ink-secondary transition-colors hover:border-[#FF8200]/50 hover:text-ink-primary"
          >
            <Copy className="h-3 w-3" aria-hidden="true" />
            <span>Chép xung</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadIr}
            className="inline-flex min-h-[26px] items-center gap-1 rounded-[7px] border border-[#FF8200]/35 bg-[#FF8200]/12 px-2 font-mono text-[10px] font-medium text-sky-accent transition-colors hover:bg-[#FF8200]/22"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            <span>Tải .ir</span>
          </button>
        </div>
      </div>

      <div className={`mt-1.5 w-full ${compact ? 'h-[44px]' : 'h-[54px]'}`}>
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Dạng sóng xung hồng ngoại ${tag.label}, gồm ${geometry.count} xung`}
          className="h-full w-full"
        >
          <line
            x1={0}
            y1={Y_HIGH}
            x2={VIEW_W}
            y2={Y_HIGH}
            stroke="rgba(255, 246, 233, 0.08)"
            strokeWidth={0.8}
            strokeDasharray="3 3"
          />
          <line
            x1={0}
            y1={Y_LOW}
            x2={VIEW_W}
            y2={Y_LOW}
            stroke="rgba(255, 246, 233, 0.16)"
            strokeWidth={0.9}
          />
          {geometry.marks.map((mark, idx) => (
            <rect
              key={idx}
              x={mark.x}
              y={Y_HIGH}
              width={mark.w}
              height={Y_LOW - Y_HIGH}
              fill="#FF8200"
              opacity={0.18}
            />
          ))}
          <polyline
            fill="none"
            stroke="#FF8200"
            strokeWidth={1.5}
            strokeLinejoin="miter"
            points={geometry.polyline}
          />
        </svg>
      </div>
    </div>
  );
}
