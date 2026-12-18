import type { ReactNode } from 'react';

interface PixelDolphinProps {
  size?: 'header' | 'banner';
  className?: string;
}

export function PixelDolphin({ size = 'banner', className = '' }: PixelDolphinProps) {
  const heightClass = size === 'header' ? 'h-[39px]' : 'h-[54px]';
  return (
    <img
      src="/dolphin_pixel.svg"
      alt=""
      aria-hidden="true"
      className={`pixel-art w-auto shrink-0 select-none ${heightClass} ${className}`}
    />
  );
}

type FlipperCardVariant = 'default' | 'banner';

interface FlipperCardProps {
  variant?: FlipperCardVariant;
  showRivets?: boolean;
  className?: string;
  children: ReactNode;
}

function FlipperRivet({ positionClass }: { positionClass: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute flex h-[5px] w-[5px] items-center justify-center rounded-full bg-flipper-frame-light ring-1 ring-flipper-bg ${positionClass}`}
    >
      <span className="h-[2.2px] w-[2.2px] rounded-full bg-flipper-frame-dark" />
    </span>
  );
}

export function FlipperCard({
  variant = 'default',
  showRivets = true,
  className = '',
  children,
}: FlipperCardProps) {
  const isBanner = variant === 'banner';
  // Banner uses FlipperBannerBg (#E8862E) fading gently into deep amber so FlipperTextOnOrange (#120C06) remains legible.
  const outerBorder = isBanner ? 'bg-flipper-orange' : 'bg-flipper-frame-light';
  const glow = isBanner ? 'flipper-card-glow' : '';
  const innerBg = isBanner
    ? 'bg-gradient-to-b from-[#E8862E] via-[#D87420] to-[#B65A14]'
    : 'bg-gradient-to-b from-[#17191D]/98 to-[#0D0E10]/95';

  return (
    <div className={`${glow} ${className}`}>
      <div className={`flipper-cut-outer p-[1.5px] ${outerBorder}`}>
        <div className={`flipper-cut-inner relative p-[2.5px] ${innerBg}`}>
          <div className="flipper-cut-frame relative border border-flipper-frame-dark/70 px-[11px] py-[11px]">
            {showRivets && (
              <>
                <FlipperRivet positionClass="left-[4px] top-[4px]" />
                <FlipperRivet positionClass="right-[4px] top-[4px]" />
                <FlipperRivet positionClass="bottom-[4px] left-[4px]" />
                <FlipperRivet positionClass="bottom-[4px] right-[4px]" />
              </>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

interface FlipperButtonProps {
  text: string;
  onClick: () => void;
  isPrimary?: boolean;
  enabled?: boolean;
  className?: string;
}

export function FlipperButton({
  text,
  onClick,
  isPrimary = true,
  enabled = true,
  className = '',
}: FlipperButtonProps) {
  const borderClass = !enabled
    ? 'bg-flipper-frame-light/40'
    : isPrimary
      ? 'bg-[#FFB566]'
      : 'bg-flipper-orange/85';

  const bgClass = !enabled
    ? 'bg-flipper-frame-dark'
    : isPrimary
      ? 'bg-gradient-to-b from-flipper-orange-glow to-flipper-orange hover:brightness-105'
      : 'bg-gradient-to-b from-flipper-orange-dim to-[#2E1907] hover:brightness-110';

  const textClass = !enabled
    ? 'text-flipper-muted'
    : isPrimary
      ? 'text-flipper-on-orange'
      : 'text-flipper-orange-glow';

  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={onClick}
      className={`block min-h-[38px] text-center transition-transform active:scale-[0.98] disabled:cursor-not-allowed ${
        enabled && isPrimary ? 'flipper-btn-glow' : ''
      } ${className}`}
    >
      <span className={`flipper-btn-outer block p-px ${borderClass}`}>
        <span
          className={`flipper-btn-inner flex items-center justify-center px-3.5 py-[9px] font-mono text-[12px] font-bold tracking-[0.8px] uppercase whitespace-nowrap transition-[filter] ${bgClass} ${textClass}`}
        >
          {text}
        </span>
      </span>
    </button>
  );
}

type FlipperLedColor = 'orange' | 'green' | 'red';

interface FlipperLedProps {
  color?: FlipperLedColor;
  size?: 'sm' | 'md';
  className?: string;
}

const LED_COLOR_MAP: Record<FlipperLedColor, string> = {
  orange: 'bg-flipper-orange flipper-led-orange',
  green: 'bg-flipper-led-green flipper-led-green',
  red: 'bg-flipper-led-red flipper-led-red',
};

export function FlipperLed({ color = 'orange', size = 'sm', className = '' }: FlipperLedProps) {
  const sizeClass = size === 'md' ? 'h-2.5 w-2.5' : 'h-2 w-2';
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full border border-white/35 ${sizeClass} ${LED_COLOR_MAP[color]} ${className}`}
    />
  );
}
