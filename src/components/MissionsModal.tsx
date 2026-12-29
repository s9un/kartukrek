import { useState } from 'react';
import {
  CalendarCheck,
  Check,
  Flame,
  Gamepad2,
  Gift,
  Share2,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { MISSION_CONFIG, type DailyMissionKey, type RetentionState } from '../types/retention';
import { getTimeUntilWibMidnight } from '../utils/timeWib';

interface MissionsModalProps {
  open: boolean;
  state: RetentionState;
  onClaimDaily: (key: DailyMissionKey) => Promise<void>;
  onClaimWeekly: () => Promise<void>;
  onClose: () => void;
}

const STREAK_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export function MissionsModal({
  open,
  state,
  onClaimDaily,
  onClaimWeekly,
  onClose,
}: MissionsModalProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  if (!open) return null;

  const handleDaily = async (key: DailyMissionKey) => {
    if (busyKey) return;
    setBusyKey(key);
    try {
      await onClaimDaily(key);
    } finally {
      setBusyKey(null);
    }
  };

  const handleWeekly = async () => {
    if (busyKey) return;
    setBusyKey('weekly');
    try {
      await onClaimWeekly();
    } finally {
      setBusyKey(null);
    }
  };

  const dailyMissions = [
    {
      key: 'plays' as const,
      title: `Putar Mesin ${MISSION_CONFIG.dailyPlayTarget}×`,
      desc: `Selesaikan ${MISSION_CONFIG.dailyPlayTarget} kali putaran gacha hari ini.`,
      current: Math.min(MISSION_CONFIG.dailyPlayTarget, state.dailyPlays),
      target: MISSION_CONFIG.dailyPlayTarget,
      claimed: state.dailyClaimedPlays,
      reward: `+${MISSION_CONFIG.dailyPlayReward} KKCoin Free`,
      icon: Gamepad2,
      accent: 'text-sky-300',
    },
    {
      key: 'uncommon' as const,
      title: 'Tarik Kartu U+ / R+',
      desc: 'Dapat minimal 1 kartu Uncommon, Rare, SS, atau SSR hari ini.',
      current: Math.min(MISSION_CONFIG.dailyUncommonTarget, state.dailyUncommonHits),
      target: MISSION_CONFIG.dailyUncommonTarget,
      claimed: state.dailyClaimedUncommon,
      reward: `+${MISSION_CONFIG.dailyUncommonReward} KKCoin Free`,
      icon: Sparkles,
      accent: 'text-emerald-300',
    },
    {
      key: 'share' as const,
      title: 'Pamer Poster Share',
      desc: 'Bagikan 1× poster kartu 9:16 dari reveal atau album.',
      current: Math.min(MISSION_CONFIG.dailyShareTarget, state.dailyShares),
      target: MISSION_CONFIG.dailyShareTarget,
      claimed: state.dailyClaimedShare,
      reward: `+${MISSION_CONFIG.dailyShareReward} KKCoin Free`,
      icon: Share2,
      accent: 'text-fuchsia-300',
    },
  ];

  const weeklyReady =
    state.weeklyPulls >= MISSION_CONFIG.weeklyPullTarget && !state.weeklyRewardClaimed;
  const weeklyPct = Math.min(
    100,
    Math.round((state.weeklyPulls / MISSION_CONFIG.weeklyPullTarget) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:bg-black/75 sm:p-4 sm:backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-amber-400/25 bg-[#160a0d] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/30 to-red-500/30 text-amber-300">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Misi &amp; Play Streak</h2>
              <p className="text-[11px] text-slate-400">
                Reset harian GMT+7 dalam{' '}
                <strong className="text-amber-300">{getTimeUntilWibMidnight()}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white"
            aria-label="Tutup misi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* 1. Play Streak 7 Hari */}
          <section className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-[#1f0e12] to-[#14090b] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-amber-200">
                  <Flame className="h-4 w-4 text-amber-400" />
                  Play Streak 7 Hari
                </h3>
                <p className="text-[11px] text-slate-400">
                  {state.playedToday
                    ? `Hari ke-${state.streakDays} aktif! Besok putar lagi untuk lanjutkan streak.`
                    : 'Putar mesin minimal 1× hari ini untuk menaikkan streak!'}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                {state.streakDays}/7
              </span>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {STREAK_DAYS.map((day) => {
                const done = day <= state.streakDays;
                const isBonus3 = day === 3;
                const isBonus7 = day === 7;
                return (
                  <div
                    key={day}
                    className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center transition ${
                      done
                        ? 'border-amber-400/60 bg-amber-500/25 text-amber-100'
                        : isBonus7
                          ? 'border-fuchsia-400/40 bg-fuchsia-500/10 text-fuchsia-200'
                          : isBonus3
                            ? 'border-sky-400/35 bg-sky-500/10 text-sky-200'
                            : 'border-white/10 bg-black/35 text-slate-400'
                    }`}
                  >
                    <span className="text-[9px] font-bold uppercase">H{day}</span>
                    {done ? (
                      <Check className="my-1 h-4 w-4 text-amber-300" />
                    ) : isBonus7 ? (
                      <Sparkles className="my-1 h-4 w-4 text-fuchsia-300" />
                    ) : isBonus3 ? (
                      <Gift className="my-1 h-4 w-4 text-sky-300" />
                    ) : (
                      <span className="my-1 text-xs">•</span>
                    )}
                    <span className="text-[8.5px] font-semibold leading-tight">
                      {isBonus7
                        ? `+${MISSION_CONFIG.streakDay7Reward}`
                        : isBonus3
                          ? `+${MISSION_CONFIG.streakDay3Reward}`
                          : 'Aktif'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. Daily Missions */}
          <section className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-slate-100">Misi Harian</h3>
            {dailyMissions.map((m) => {
              const Icon = m.icon;
              const ready = m.current >= m.target && !m.claimed;
              const pct = Math.min(100, Math.round((m.current / m.target) * 100));
              return (
                <div
                  key={m.key}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 shrink-0 ${m.accent}`} />
                      <p className="truncate text-xs font-bold text-white">{m.title}</p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{m.desc}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-red-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-bold text-slate-300">
                        {m.current}/{m.target}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!ready || busyKey === m.key}
                    onClick={() => handleDaily(m.key)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-[11px] font-extrabold transition ${
                      m.claimed
                        ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                        : ready
                          ? 'bg-amber-400 text-slate-950 shadow hover:bg-amber-300'
                          : 'border border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    {m.claimed ? 'Diklaim' : busyKey === m.key ? '...' : m.reward}
                  </button>
                </div>
              );
            })}
          </section>

          {/* 3. Weekly Target */}
          <section className="rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/10 via-[#1d0e14] to-[#14090b] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-fuchsia-200">
                  <Trophy className="h-4 w-4 text-fuchsia-300" />
                  Target Mingguan
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Putar mesin {MISSION_CONFIG.weeklyPullTarget}× minggu ini (reset Senin 00:00 WIB)
                  untuk bonus{' '}
                  <strong className="text-amber-300">
                    +{MISSION_CONFIG.weeklyRewardCoins} KKCoin Free
                  </strong>
                  .
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-amber-400 transition-all"
                      style={{ width: `${weeklyPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] font-bold text-slate-200">
                    {Math.min(MISSION_CONFIG.weeklyPullTarget, state.weeklyPulls)}/
                    {MISSION_CONFIG.weeklyPullTarget}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={!weeklyReady || busyKey === 'weekly'}
                onClick={handleWeekly}
                className={`shrink-0 rounded-xl px-3 py-2 text-[11px] font-extrabold transition ${
                  state.weeklyRewardClaimed
                    ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                    : weeklyReady
                      ? 'bg-fuchsia-400 text-slate-950 shadow hover:bg-fuchsia-300'
                      : 'border border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                {state.weeklyRewardClaimed
                  ? 'Diklaim'
                  : busyKey === 'weekly'
                    ? '...'
                    : 'Klaim'}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
