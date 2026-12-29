import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { Award, BookOpen, Box, Check, Coins, Share2, X } from 'lucide-react';
import {
  ALBUM_MILESTONES,
  CARD_TIER_CONFIG,
  getCardsBySeries,
  SERIES_LIST,
  TIER_ORDER,
  type CardItem,
  type CardTier,
} from '../data/cards';
import { generateSharePosterDataUrl } from '../utils/sharePoster';
import { CardFace } from './CardFace';

const Card3DModal = lazy(() =>
  import('./Card3DModal').then((m) => ({ default: m.Card3DModal }))
);

interface AlbumModalProps {
  open: boolean;
  seriesId: string;
  ownedCounts: Record<string, number>;
  claimedMilestones: number[];
  username?: string | null;
  isGuest: boolean;
  onClose: () => void;
  onSalvage: (card: CardItem) => void;
  onClaimMilestone: (target: number) => void;
  onShareComplete?: (card: CardItem) => void;
}

export function AlbumModal({
  open,
  seriesId,
  ownedCounts,
  claimedMilestones,
  username,
  isGuest,
  onClose,
  onSalvage,
  onClaimMilestone,
  onShareComplete,
}: AlbumModalProps) {
  const [tierFilter, setTierFilter] = useState<'all' | CardTier>('all');
  const [selected, setSelected] = useState<CardItem | null>(null);
  const [inspect3DCard, setInspect3DCard] = useState<CardItem | null>(null);
  const [sharing, setSharing] = useState(false);

  const handleShareSelected = useCallback(async () => {
    if (!selected || sharing) return;
    setSharing(true);
    try {
      const dataUrl = await generateSharePosterDataUrl(selected, username);
      if (!dataUrl) return;
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `kartukrek-${selected.id}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `KartuKrek — ${selected.name}`,
          text: `Koleksi ${selected.name} (${selected.tier.toUpperCase()}) di kartukrek.web.id!`,
        });
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `kartukrek-${selected.id}.png`;
        a.click();
      }
      onShareComplete?.(selected);
    } catch {
      // Ignore cancelled share
    } finally {
      setSharing(false);
    }
  }, [onShareComplete, selected, sharing, username]);

  const series = SERIES_LIST.find((s) => s.id === seriesId) ?? SERIES_LIST[0];
  const allCards = useMemo(() => getCardsBySeries(series.id), [series.id]);
  const ownedUnique = useMemo(
    () => allCards.filter((c) => (ownedCounts[c.id] ?? 0) > 0).length,
    [allCards, ownedCounts]
  );
  const filtered = useMemo(
    () => (tierFilter === 'all' ? allCards : allCards.filter((c) => c.tier === tierFilter)),
    [allCards, tierFilter]
  );

  if (!open) return null;

  const selectedQty = selected ? (ownedCounts[selected.id] ?? 0) : 0;
  const selectedCfg = selected ? CARD_TIER_CONFIG[selected.tier] : null;
  const canSalvage =
    Boolean(selected && selectedCfg && !isGuest) &&
    (selected?.tier === 'common' ? selectedQty >= 5 : selectedQty >= 2);
  const salvageLabel =
    selected?.tier === 'common'
      ? 'Tukar 4 Duplikat → +1 KKCoin Free'
      : selectedCfg
        ? `Tukar 1 Duplikat → +${selectedCfg.salvageCoins} KKCoin Free`
        : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-red-400/25 bg-[#160a0c] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-300" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  Album {series.name}
                </h2>
                {ownedUnique >= allCards.length && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/25 px-2 py-0.5 text-[10px] font-extrabold text-fuchsia-200 ring-1 ring-fuchsia-400/50">
                    <Award className="h-3 w-3" />
                    {series.code} Master
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Koleksi unik: <span className="font-bold text-amber-300">{ownedUnique}</span> /{' '}
                {allCards.length} kartu
                {isGuest && ' • Login untuk menyimpan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Album"
            className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Bar & Milestones (10 / 25 / 40 / 50) */}
        <div className="border-b border-white/10 bg-[#120709] px-4 py-2.5 sm:px-5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-fuchsia-400 transition-all duration-300"
              style={{ width: `${Math.min(100, (ownedUnique / Math.max(1, allCards.length)) * 100)}%` }}
            />
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {ALBUM_MILESTONES.map((m) => {
              const reached = ownedUnique >= m.target;
              const claimed = claimedMilestones.includes(m.target);
              return (
                <button
                  key={m.target}
                  type="button"
                  disabled={!reached || claimed || isGuest}
                  onClick={() => onClaimMilestone(m.target)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition ${
                    claimed
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : reached && !isGuest
                        ? 'animate-pulse border-amber-300 bg-amber-500/25 text-amber-100 hover:brightness-110'
                        : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-0.5 text-[10px] font-extrabold leading-none">
                    {claimed && <Check className="h-3 w-3" />}
                    {m.label}
                  </span>
                  <span className="mt-0.5 text-[9px] font-bold opacity-90">
                    {claimed ? 'Diklaim' : `+${m.rewardCoins} Free${m.badge ? ' ★' : ''}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tier filter pills */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setTierFilter('all')}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
              tierFilter === 'all'
                ? 'bg-red-600 text-white'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            Semua ({allCards.length})
          </button>
          {TIER_ORDER.map((tier) => {
            const cfg = CARD_TIER_CONFIG[tier];
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  tierFilter === tier
                    ? `${cfg.badgeClass} ring-1 ring-white/40`
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {cfg.label} ({cfg.countInSeries})
              </button>
            );
          })}
        </div>

        {/* Card grid */}
        <div className="grid flex-1 grid-cols-3 gap-2.5 overflow-y-auto p-3 sm:grid-cols-4 sm:gap-3 sm:p-5 md:grid-cols-5">
          {filtered.map((card) => {
            const qty = ownedCounts[card.id] ?? 0;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => qty > 0 && setSelected(card)}
                className={`relative rounded-xl text-left transition ${
                  qty > 0 ? 'hover:scale-[1.03] active:scale-[0.98]' : 'cursor-default opacity-80'
                }`}
              >
                <CardFace card={card} locked={qty === 0} compact />
                {qty > 0 && (
                  <span className="absolute -right-1 -top-1 rounded-full border border-white/30 bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow">
                    ×{qty}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected card inspect modal */}
      {selected && selectedCfg && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="animate-pop-in w-full max-w-xs rounded-3xl border border-white/15 bg-[#1c0e11] p-5 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto w-52">
              <CardFace card={selected} interactive />
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setInspect3DCard(selected)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-slate-200 transition hover:bg-white/15"
              >
                <Box className="h-3.5 w-3.5 text-amber-300" />
                Inspect 3D
              </button>
              <button
                type="button"
                onClick={handleShareSelected}
                disabled={sharing}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
              >
                <Share2 className="h-3.5 w-3.5" />
                {sharing ? 'Membuat...' : 'Share 9:16'}
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-300">
              Dimiliki: <span className="font-bold text-white">×{selectedQty}</span> • Elemen{' '}
              <span className="font-bold text-amber-200">{selected.element}</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              1 kartu asli selalu disimpan; hanya duplikat yang bisa ditukar.
            </p>

            {canSalvage && (
              <button
                type="button"
                onClick={() => {
                  onSalvage(selected);
                  setSelected(null);
                }}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-extrabold text-slate-950 transition hover:bg-amber-400"
              >
                <Coins className="h-4 w-4" />
                {salvageLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSelected(null)}
              className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {inspect3DCard && (
        <Suspense fallback={null}>
          <Card3DModal card={inspect3DCard} onClose={() => setInspect3DCard(null)} />
        </Suspense>
      )}
    </div>
  );
}
