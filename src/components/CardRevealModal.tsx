import { lazy, Suspense, useCallback, useState } from 'react';
import { Box, RotateCw, Share2, Sparkles, X } from 'lucide-react';
import { CARD_TIER_CONFIG, type CardItem, type CardTier } from '../data/cards';
import { generateSharePosterDataUrl } from '../utils/sharePoster';
import { CardFace } from './CardFace';
import { ConfettiBurst } from './ConfettiBurst';

const Card3DModal = lazy(() =>
  import('./Card3DModal').then((m) => ({ default: m.Card3DModal }))
);

interface CardRevealModalProps {
  card: CardItem | null;
  isNew: boolean;
  isGuest: boolean;
  hitPity: CardTier | null;
  username?: string | null;
  onShareComplete?: (card: CardItem) => void;
  onClose: () => void;
  onPlayAgain: () => void;
}

export function CardRevealModal({
  card,
  isNew,
  isGuest,
  hitPity,
  username,
  onShareComplete,
  onClose,
  onPlayAgain,
}: CardRevealModalProps) {
  const [inspect3D, setInspect3D] = useState(false);
  const [sharing, setSharing] = useState(false);

  const handleShare = useCallback(async () => {
    if (!card || sharing) return;
    setSharing(true);
    try {
      const dataUrl = await generateSharePosterDataUrl(card, username);
      if (!dataUrl) return;
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `kartukrek-${card.id}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `KartuKrek — ${card.name}`,
          text: `Dapat ${card.name} (${card.tier.toUpperCase()}) di kartukrek.web.id!`,
        });
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `kartukrek-${card.id}.png`;
        a.click();
      }
      onShareComplete?.(card);
    } catch {
      // Ignore cancelled share
    } finally {
      setSharing(false);
    }
  }, [card, onShareComplete, sharing, username]);

  if (!card) return null;
  const cfg = CARD_TIER_CONFIG[card.tier];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      {card.tier === 'ssr' && <ConfettiBurst />}

      <div className="animate-pop-in relative w-full max-w-xs rounded-3xl border border-red-400/30 bg-[#1a0d10] p-5 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-3 top-3 rounded-full bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5">
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cfg.badgeClass}`}>
            <Sparkles className="h-3 w-3" />
            {cfg.label}
          </span>
          {isNew && (
            <span className="rounded-full border border-emerald-400/60 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200">
              BARU!
            </span>
          )}
          {hitPity && (
            <span className="rounded-full border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
              PITY {hitPity.toUpperCase()}
            </span>
          )}
        </div>

        <div className="mx-auto w-56">
          <CardFace card={card} interactive />
        </div>

        <div className="mt-2.5 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setInspect3D(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-slate-200 transition hover:bg-white/15"
          >
            <Box className="h-3.5 w-3.5 text-amber-300" />
            Inspect 3D
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={sharing}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
          >
            <Share2 className="h-3.5 w-3.5" />
            {sharing ? 'Membuat...' : 'Share 9:16'}
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-300">
          {isGuest
            ? 'Mode tamu: kartu hanya preview dan tidak disimpan.'
            : isNew
              ? 'Kartu berhasil masuk ke Album Koleksi Anda!'
              : 'Duplikat ditambahkan ke Album (bisa ditukar jadi KKCoin Free).'}
        </p>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 py-2.5 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Main Lagi
          </button>
        </div>
      </div>

      {inspect3D && (
        <Suspense fallback={null}>
          <Card3DModal card={card} onClose={() => setInspect3D(false)} />
        </Suspense>
      )}
    </div>
  );
}
