import { memo } from 'react';
import { Lock } from 'lucide-react';
import { CARD_TIER_CONFIG, formatCardCode, type CardItem } from '../data/cards';

interface CardFaceProps {
  card: CardItem;
  locked?: boolean;
  compact?: boolean;
}

export const CardFace = memo(function CardFace({ card, locked = false, compact = false }: CardFaceProps) {
  const cfg = CARD_TIER_CONFIG[card.tier];
  const isHolo = card.tier === 'ss' || card.tier === 'ssr';

  if (locked) {
    return (
      <div className="relative flex aspect-[5/7] w-full flex-col items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/90 p-2 text-center">
        <Lock className={compact ? 'h-5 w-5 text-slate-600' : 'h-8 w-8 text-slate-600'} />
        <span className="mt-1.5 text-[10px] font-bold tracking-wider text-slate-500">
          #{String(card.number).padStart(3, '0')}
        </span>
        <span className={`mt-1 rounded border px-1.5 py-0.5 text-[9px] font-bold ${cfg.badgeClass} opacity-60`}>
          {cfg.code}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-xl p-1.5 ${cfg.frameClass}`}
    >
      {/* Inner artwork box */}
      <div
        className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-lg border border-white/20 p-2"
        style={{
          background: card.imageUrl
            ? undefined
            : `linear-gradient(155deg, ${card.palette[0]} 0%, ${card.palette[1]} 65%, #09090b 100%)`,
        }}
      >
        {card.imageUrl && (
          <img
            src={card.imageUrl}
            alt={card.name}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* Top header strip */}
        <div className="relative z-10 flex items-center justify-between gap-1 rounded bg-black/55 px-1.5 py-0.5">
          <span className={`rounded border px-1 text-[9px] font-extrabold ${cfg.badgeClass}`}>
            {cfg.code}
          </span>
          <span className="truncate text-[9px] font-bold text-yellow-200">
            PWR {card.power}
          </span>
        </div>

        {/* Center placeholder emblem (hidden when real imageUrl is present) */}
        {!card.imageUrl && (
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center">
            <span
              className={`select-none font-bold text-yellow-100 drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] ${
                compact ? 'text-4xl' : 'text-6xl'
              }`}
            >
              {card.symbol}
            </span>
            {!compact && (
              <span className="mt-2 rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-bold tracking-widest text-white/90">
                {card.element}
              </span>
            )}
          </div>
        )}

        {/* Bottom nameplate */}
        <div className="relative z-10 rounded bg-black/65 px-1.5 py-1 text-center">
          <p
            className={`truncate font-display font-bold leading-tight text-white ${
              compact ? 'text-[10px]' : 'text-sm'
            }`}
          >
            {card.name}
          </p>
          <p className="mt-0.5 truncate text-[8px] font-semibold tracking-wider text-slate-300">
            {formatCardCode(card)}
          </p>
        </div>

        {/* Foil shimmer sweep for SS & SSR */}
        {isHolo && (
          <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            <div
              className={`animate-holo-sweep absolute -inset-y-4 w-1/2 ${
                card.tier === 'ssr'
                  ? 'bg-gradient-to-r from-transparent via-cyan-200/45 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-yellow-200/35 to-transparent'
              }`}
            />
          </div>
        )}
      </div>
    </div>
  );
});
