import { useCallback, useEffect, useState } from 'react';
import { Award, Crown, Share2, Trophy, X } from 'lucide-react';
import { supabaseKartukrek } from '../lib/supabase';
import { generateLeaderboardPosterDataUrl } from '../utils/sharePoster';

interface LeaderboardRow {
  username: string;
  unique_cards: number;
  total_pulls: number;
  ssr_count: number;
}

interface LeaderboardModalProps {
  open: boolean;
  seriesId: string;
  seriesCode: string;
  totalCards: number;
  currentUsername: string | null;
  onShareComplete?: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  open,
  seriesId,
  seriesCode,
  totalCards,
  currentUsername,
  onShareComplete,
  onClose,
}: LeaderboardModalProps) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleShare = useCallback(async () => {
    if (sharing || rows.length === 0) return;
    setSharing(true);
    try {
      const dataUrl = await generateLeaderboardPosterDataUrl(
        rows,
        seriesCode,
        totalCards,
        currentUsername
      );
      if (!dataUrl) return;
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `kartukrek-leaderboard-${seriesCode.toLowerCase()}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Top Kolektor KartuKrek ${seriesCode}`,
          text: `Cek peringkat kolektor KartuKrek ${seriesCode} di kartukrek.web.id!`,
        });
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `kartukrek-leaderboard-${seriesCode.toLowerCase()}.png`;
        a.click();
      }
      onShareComplete?.();
    } catch {
      // Ignore cancelled share
    } finally {
      setSharing(false);
    }
  }, [currentUsername, onShareComplete, rows, seriesCode, sharing, totalCards]);

  useEffect(() => {
    if (!open) return;
    if (!supabaseKartukrek) {
      setErrorMsg('Leaderboard membutuhkan koneksi server.');
      return;
    }
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    supabaseKartukrek
      .rpc('get_leaderboard', { target_series: seriesId })
      .then(({ data, error }) => {
        if (!active) return;
        setLoading(false);
        if (error) {
          setErrorMsg('Leaderboard belum tersedia di server (jalankan schema.sql terbaru).');
          return;
        }
        setRows((data as LeaderboardRow[]) ?? []);
      });
    return () => {
      active = false;
    };
  }, [open, seriesId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="animate-pop-in flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-amber-400/30 bg-[#160a0c] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Top Kolektor {seriesCode}
              </h2>
              <p className="text-[11px] text-slate-400">
                Peringkat berdasarkan jumlah kartu unik ({totalCards} max)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {rows.length > 0 && (
              <button
                type="button"
                disabled={sharing}
                onClick={handleShare}
                className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-[10.5px] font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-60"
              >
                <Share2 className="h-3 w-3" />
                {sharing ? '...' : 'Share'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Leaderboard"
              className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {loading ? (
            <p className="py-10 text-center text-xs text-slate-400">Memuat peringkat...</p>
          ) : errorMsg ? (
            <p className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-center text-xs text-amber-200">
              {errorMsg}
            </p>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              Belum ada kolektor tercatat. Jadilah yang pertama!
            </p>
          ) : (
            <ul className="space-y-2">
              {rows.map((row, idx) => {
                const rank = idx + 1;
                const isMe = currentUsername && row.username === currentUsername;
                const isMaster = row.unique_cards >= totalCards;
                return (
                  <li
                    key={`${row.username}-${rank}`}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 ${
                      isMe
                        ? 'border-amber-400/60 bg-amber-500/15'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold ${
                          rank === 1
                            ? 'bg-amber-400 text-slate-950'
                            : rank === 2
                              ? 'bg-slate-300 text-slate-950'
                              : rank === 3
                                ? 'bg-amber-700 text-amber-50'
                                : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {rank <= 3 ? <Crown className="h-3.5 w-3.5" /> : rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-white">
                            @{row.username}
                          </span>
                          {isMaster && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-fuchsia-500/25 px-1.5 py-0.5 text-[9px] font-extrabold text-fuchsia-200 ring-1 ring-fuchsia-400/40">
                              <Award className="h-2.5 w-2.5" />
                              {seriesCode} Master
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {row.total_pulls}× putar • SSR: {row.ssr_count}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-black text-amber-300">
                        {row.unique_cards}/{totalCards}
                      </p>
                      <p className="text-[9px] text-slate-400">unik</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
