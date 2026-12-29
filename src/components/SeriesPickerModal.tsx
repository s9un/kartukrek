import { Coins, Layers, Sparkles, X } from 'lucide-react';
import {
  formatSeriesPeriod,
  getCardsBySeries,
  getPlayableSeries,
} from '../data/cards';

interface SeriesPickerModalProps {
  open: boolean;
  activeSeriesId: string;
  ownedCounts: Record<string, number>;
  onSelect: (seriesId: string) => void;
  onClose?: () => void;
}

export function SeriesPickerModal({
  open,
  activeSeriesId,
  ownedCounts,
  onSelect,
  onClose,
}: SeriesPickerModalProps) {
  if (!open) return null;

  const playable = getPlayableSeries();
  if (playable.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:bg-black/75 sm:backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-red-400/25 bg-[#160a0d] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/25 to-amber-500/25 text-amber-300">
            <Layers className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-3 text-xl font-bold text-white sm:text-2xl">
            Pilih Seri Mesin
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Pilih mesin vending kartu aktif yang ingin kamu mainkan.
          </p>
        </div>

        <div className="mt-5 space-y-2.5">
          {playable.map((series) => {
            const cards = getCardsBySeries(series.id);
            const unlocked = cards.filter((c) => (ownedCounts[c.id] ?? 0) > 0).length;
            const period = formatSeriesPeriod(series);
            const isCurrent = series.id === activeSeriesId;

            return (
              <button
                key={series.id}
                type="button"
                onClick={() => onSelect(series.id)}
                className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
                  isCurrent
                    ? 'border-amber-400/65 bg-gradient-to-r from-red-900/35 via-[#1f0e12] to-amber-900/25'
                    : series.isLimited
                      ? 'border-amber-400/45 bg-gradient-to-r from-fuchsia-950/35 via-[#1f0e12] to-amber-950/30 hover:border-amber-300/80'
                      : 'border-white/15 bg-white/5 hover:border-amber-400/45 hover:bg-white/10'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-white sm:text-base">
                      {series.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                        series.isLimited
                          ? 'bg-amber-400 text-slate-950'
                          : 'border border-emerald-400/35 bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {series.isLimited && <Sparkles className="h-2.5 w-2.5" />}
                      {series.badge ?? (isCurrent ? 'AKTIF' : series.code)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                    {series.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Coins className="h-3 w-3" />
                      {series.coinCost} KKCoin / putar
                    </span>
                    {period && <span className="text-fuchsia-300">• {period}</span>}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-display text-sm font-bold text-amber-300">
                    {unlocked}/{series.totalCards}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400 group-hover:text-white">
                    {isCurrent ? 'Dipilih' : 'Main →'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-[10.5px] text-slate-500">
          Seri baru &amp; event terbatas akan otomatis muncul di sini saat aktif.
        </p>
      </div>
    </div>
  );
}
