import { memo, useCallback, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  CARD_TIER_CONFIG,
  formatCardSerial,
  SERIES_LIST,
  type CardItem,
} from '../data/cards';

interface CardFaceProps {
  card: CardItem;
  locked?: boolean;
  compact?: boolean;
  interactive?: boolean; // Enables 3D tilt & real-time moving foil glare strictly inside card
}

const SLANT_BANNER_CLIP = 'polygon(0% 0%, 100% 0%, 91% 100%, 0% 100%)';
const SSR_RAINBOW_TEXT =
  'linear-gradient(90deg, #fde047 0%, #fb7185 32%, #e879f9 55%, #38bdf8 78%, #6ee7b7 100%)';

export const CardFace = memo(function CardFace({
  card,
  locked = false,
  compact = false,
  interactive = false,
}: CardFaceProps) {
  const cfg = CARD_TIER_CONFIG[card.tier];
  const series = SERIES_LIST.find((s) => s.id === card.seriesId) ?? SERIES_LIST[0];
  const serialText = formatCardSerial(card);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || compact) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      setTilt({
        rx: (0.5 - py) * 18,
        ry: (px - 0.5) * 20,
        mx: px * 100,
        my: py * 100,
        active: true,
      });
    },
    [compact, interactive]
  );

  const handlePointerLeave = useCallback(() => {
    if (!interactive) return;
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  }, [interactive]);

  if (locked) {
    return (
      <div className="relative flex aspect-[5/7] w-full flex-col items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/90 p-2 text-center">
        <Lock className={compact ? 'h-5 w-5 text-slate-600' : 'h-8 w-8 text-slate-600'} />
        <span className="mt-1.5 font-mono text-[10px] font-bold tracking-wider text-slate-500">
          {serialText}
        </span>
        <span
          className={`mt-1 rounded border px-1.5 py-0.5 text-[9px] font-bold ${cfg.badgeClass} opacity-60`}
        >
          {cfg.code}
        </span>
      </div>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-[11px] border-[2px] border-[#050507] shadow-2xl"
      style={{
        background: cfg.frameGradient,
        transform:
          interactive && !compact
            ? `perspective(850px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
            : undefined,
        transition: tilt.active
          ? 'transform 80ms ease-out'
          : 'transform 380ms cubic-bezier(0.22,1,0.36,1)',
        willChange: interactive && !compact ? 'transform' : undefined,
      }}
    >
      {/* Subtle brushed-metal diagonal sheen across outer tier frame */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 5px)',
        }}
      />
      {/* Crisp inner metallic highlight rim */}
      <div className="pointer-events-none absolute inset-[2px] rounded-[9px] border border-white/40" />

      {/* === TOP BAR: Aggressive slanted dark metallic banner [CHARACTER NAME] + [SSR] === */}
      <div className={`relative z-10 flex items-center justify-between gap-1 ${compact ? 'pt-[4px] pr-[5px]' : 'pt-[6px] pr-[6px]'}`}>
        <div
          className={`relative min-w-0 truncate border-b-2 border-r-2 bg-gradient-to-r from-[#050507] via-[#11131a] to-[#050507] font-display font-black italic uppercase tracking-[0.04em] text-slate-50 shadow-md ${
            compact ? 'py-[2px] pl-2 pr-3.5 text-[7px]' : 'py-[3px] pl-2.5 pr-5 text-[10px]'
          }`}
          style={{
            clipPath: SLANT_BANNER_CLIP,
            borderBottomColor: cfg.accentColor,
            borderRightColor: cfg.borderColor,
            textShadow: '0 1px 4px rgba(0,0,0,0.95)',
          }}
        >
          {card.name}
        </div>
        <span
          className={`shrink-0 skew-x-[-10deg] rounded-[3px] border bg-[#050507] font-mono font-black leading-none shadow-md ${
            compact ? 'px-1 py-[2px] text-[7.5px]' : 'px-1.5 py-[3px] text-[10px]'
          }`}
          style={{ color: cfg.codeColor, borderColor: cfg.borderColor }}
        >
          <span
            className="inline-block skew-x-[10deg]"
            style={
              card.tier === 'ssr'
                ? {
                    backgroundImage: SSR_RAINBOW_TEXT,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                  }
                : undefined
            }
          >
            {cfg.code}
          </span>
        </span>
      </div>

      {/* === CENTER ARTWORK WINDOW: Double-lined armored frame === */}
      <div
        className={`relative z-10 flex flex-1 min-h-0 flex-col items-center justify-center overflow-hidden border-[2px] border-[#050507] bg-slate-950 p-[1px] ${
          compact ? 'mx-[4px] my-[3px]' : 'mx-[6px] my-[5px]'
        }`}
        style={{
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.45)',
        }}
      >
        <div className="relative h-full w-full overflow-hidden border border-white/35 bg-slate-950">
          {card.imageUrl ? (
            <img
              src={card.imageUrl}
              alt={card.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-display text-4xl font-bold text-amber-200">{card.symbol}</span>
          )}

          {/* Laser-prism hologram for SSR (strictly inside artwork window!) */}
          {card.tier === 'ssr' && (
            <>
              <div className="animate-ssr-prism pointer-events-none absolute inset-0 z-20" />
              <div
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,${
                    tilt.active ? 0.5 : 0.16
                  }) 0%, rgba(56,189,248,0.22) 28%, rgba(217,70,239,0.16) 52%, transparent 72%)`,
                  mixBlendMode: 'screen',
                }}
              />
              <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                <div className="animate-holo-sweep absolute -inset-y-4 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
              </div>
            </>
          )}

          {/* Gold foil sweep + interactive glare for SS */}
          {card.tier === 'ss' && (
            <>
              <div
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(254,240,138,${
                    tilt.active ? 0.42 : 0.12
                  }) 0%, transparent 60%)`,
                  mixBlendMode: 'screen',
                }}
              />
              <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                <div className="animate-holo-sweep absolute -inset-y-4 w-1/2 bg-gradient-to-r from-transparent via-yellow-200/38 to-transparent" />
              </div>
            </>
          )}

          {/* Subtle specular glare for interactive R/U/C cards */}
          {interactive && !compact && card.tier !== 'ssr' && card.tier !== 'ss' && tilt.active && (
            <div
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,0.26) 0%, transparent 58%)`,
                mixBlendMode: 'screen',
              }}
            />
          )}
        </div>
      </div>

      {/* === BOTTOM BAR: Rounded dark plate [AEGIS PRIME] + [AP1 • 050] === */}
      <div
        className={`relative z-10 flex items-center justify-between gap-1.5 border border-white/25 border-t-[2px] bg-gradient-to-b from-[#171923] to-[#050507] ${
          compact
            ? 'mx-[4px] mb-[4px] rounded-[5px] px-2 py-[3px]'
            : 'mx-[6px] mb-[6px] rounded-[6px] px-2.5 py-1.5'
        }`}
        style={{
          borderTopColor: cfg.accentColor,
        }}
      >
        <span
          className={`truncate font-display font-black italic uppercase leading-none tracking-[0.08em] text-slate-50 ${
            compact ? 'text-[7px]' : 'text-[10.5px]'
          }`}
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
        >
          {series.name}
        </span>
        <span
          className={`shrink-0 font-mono font-black leading-none tracking-tight ${
            compact ? 'text-[6.8px]' : 'text-[10px]'
          }`}
          style={
            card.tier === 'ssr'
              ? {
                  backgroundImage: SSR_RAINBOW_TEXT,
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }
              : { color: cfg.accentColor }
          }
        >
          {serialText}
        </span>
      </div>
    </div>
  );
});
