import {
  BookOpen,
  CalendarCheck,
  Coins,
  Download,
  Layers,
  LogIn,
  LogOut,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GraphicsQuality } from './KartuKrekMachineScene';

interface MenuDrawerProps {
  open: boolean;
  isLoggedIn: boolean;
  username: string | null;
  seriesCode: string;
  seriesName: string;
  uniqueOwned: number;
  totalCards: number;
  graphicsQuality: GraphicsQuality;
  hasClaimableMission?: boolean;
  canInstallApp?: boolean;
  muted: boolean;
  onClose: () => void;
  onLogout: () => void;
  onOpenAuth: () => void;
  onOpenMissions: () => void;
  onOpenSeriesPicker: () => void;
  onOpenTopUp: () => void;
  onOpenAlbum: () => void;
  onOpenLeaderboard: () => void;
  onGraphicsQualityChange: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
  onInstallApp?: () => void;
}

export function MenuDrawer({
  open,
  isLoggedIn,
  username,
  seriesCode,
  seriesName,
  uniqueOwned,
  totalCards,
  graphicsQuality,
  hasClaimableMission = false,
  canInstallApp = false,
  muted,
  onClose,
  onLogout,
  onOpenAuth,
  onOpenMissions,
  onOpenSeriesPicker,
  onOpenTopUp,
  onOpenAlbum,
  onOpenLeaderboard,
  onGraphicsQualityChange,
  onToggleMute,
  onInstallApp,
}: MenuDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex bg-black/75 sm:bg-black/60 sm:backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-full w-72 flex-col justify-between overflow-y-auto border-r border-red-400/20 bg-[#160a0d] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-wide text-amber-300">
                KartuKrek
              </span>
              <span className="rounded-md bg-red-600/85 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {seriesCode}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
              aria-label="Tutup Menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Account Section */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
            {isLoggedIn ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">Akun Login</p>
                  <p className="truncate text-sm font-bold text-emerald-300">
                    {username ? `@${username}` : 'Sudah masuk'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/35"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500/20 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30"
              >
                <LogIn className="h-4 w-4" />
                Login dengan Google
              </button>
            )}
          </div>

          {/* Active series info */}
          <div className="rounded-2xl border border-red-400/20 bg-red-950/25 px-3.5 py-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                  Mesin Aktif
                </p>
                <p className="font-display text-sm font-bold text-white">
                  {seriesName} ({seriesCode})
                </p>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Koleksi: <span className="font-bold text-amber-300">{uniqueOwned}</span> / {totalCards} kartu
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSeriesPicker();
                }}
                className="flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[10.5px] font-bold text-amber-200 hover:bg-white/20"
              >
                <Layers className="h-3 w-3" />
                Seri
              </button>
            </div>
          </div>

          {/* Graphics quality */}
          <div>
            <p className="mb-1.5 text-[11px] font-semibold text-slate-400">Kualitas Grafis</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/35 p-1">
              {(
                [
                  { id: 'low', label: 'Rendah' },
                  { id: 'medium', label: 'Normal' },
                  { id: 'high', label: 'Tinggi' },
                ] as const
              ).map((opt) => {
                const active = graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onGraphicsQualityChange(opt.id)}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                      active
                        ? 'bg-red-600 text-white shadow'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {graphicsQuality === 'high' && (
              <p className="mt-1 text-[10px] text-amber-300/90 sm:hidden">
                Mode Tinggi mungkin berat di HP low-end.
              </p>
            )}
          </div>

          {/* Navigation actions */}
          <div className="space-y-2">
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMissions();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <span className="flex items-center gap-2.5">
                  <CalendarCheck className="h-4 w-4 text-amber-300" />
                  Misi &amp; Play Streak
                </span>
                {hasClaimableMission && (
                  <span className="rounded-full bg-fuchsia-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    Klaim!
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAlbum();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-amber-100 hover:bg-white/10"
            >
              <BookOpen className="h-4 w-4 text-amber-300" />
              Album Koleksi ({uniqueOwned}/{totalCards})
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLeaderboard();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-amber-200 hover:bg-white/10"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              Leaderboard Kolektor
            </button>

            {isLoggedIn && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTopUp();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
              >
                <Coins className="h-4 w-4 text-amber-300" />
                Top-up KKCoin (Saweria)
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-red-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-300" />
              )}
              {muted ? 'Suara: Mati (Klik untuk Nyalakan)' : 'Suara: Nyala'}
            </button>

            {canInstallApp && onInstallApp && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInstallApp();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Download className="h-4 w-4 text-emerald-300" />
                Install Aplikasi KartuKrek
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-white/10 pt-3 text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <a
              href="./terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-amber-300 hover:underline"
            >
              Syarat &amp; Ketentuan
            </a>
            <span className="opacity-40">•</span>
            <a
              href="./privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-amber-300 hover:underline"
            >
              Kebijakan Privasi
            </a>
          </div>
          <p className="text-[10px] text-slate-500">
            Reset harian menggunakan GMT+7 (WIB).
          </p>
        </div>
      </div>
    </div>
  );
}
