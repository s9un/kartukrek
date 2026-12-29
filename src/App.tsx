import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  BookOpen,
  LogIn,
  Menu,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  KartuKrekMachineScene,
  type GraphicsQuality,
  type MachinePhase,
} from './components/KartuKrekMachineScene';
import { CardRevealModal } from './components/CardRevealModal';
import { MenuDrawer } from './components/MenuDrawer';
import { usePwaInstall } from './hooks/usePwaInstall';
import {
  getCardsBySeries,
  getPlayableSeries,
  rollCardLocal,
  SERIES_LIST,
  type CardItem,
  type CardTier,
  type PityState,
} from './data/cards';
import { isSupabaseConfigured, supabase, supabaseKartukrek } from './lib/supabase';
import {
  EMPTY_RETENTION_STATE,
  MISSION_CONFIG,
  type DailyMissionKey,
  type RetentionState,
} from './types/retention';
import { trackEvent } from './utils/analytics';
import { soundEngine } from './utils/sound';
import { getTodayWib } from './utils/timeWib';

const AlbumModal = lazy(() =>
  import('./components/AlbumModal').then((m) => ({ default: m.AlbumModal }))
);
const MissionsModal = lazy(() =>
  import('./components/MissionsModal').then((m) => ({ default: m.MissionsModal }))
);
const SeriesPickerModal = lazy(() =>
  import('./components/SeriesPickerModal').then((m) => ({ default: m.SeriesPickerModal }))
);
const LeaderboardModal = lazy(() =>
  import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const UsernameModal = lazy(() =>
  import('./components/UsernameModal').then((m) => ({ default: m.UsernameModal }))
);
const SaweriaModal = lazy(() =>
  import('./components/SaweriaModal').then((m) => ({ default: m.SaweriaModal }))
);

const QUALITY_STORAGE_KEY = 'kartukrek-graphics-quality-v1';
const GUEST_STORAGE_KEY = 'kartukrek-guest-state-v1';
const GUEST_DAILY_LIMIT = 3;

function getDefaultQuality(): GraphicsQuality {
  try {
    const saved = localStorage.getItem(QUALITY_STORAGE_KEY);
    if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
  } catch {
    // Ignore storage errors
  }
  return typeof window !== 'undefined' && window.innerWidth < 640 ? 'medium' : 'high';
}

function loadGuestCoins(): number {
  const today = getTodayWib();
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { date?: string; coins?: number };
      if (parsed.date === today && typeof parsed.coins === 'number') {
        return Math.max(0, Math.min(GUEST_DAILY_LIMIT, parsed.coins));
      }
    }
  } catch {
    // Ignore storage errors
  }
  return GUEST_DAILY_LIMIT;
}

function saveGuestCoins(coins: number) {
  try {
    localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify({ date: getTodayWib(), coins })
    );
  } catch {
    // Ignore storage errors
  }
}

export function App() {
  const [activeSeriesId, setActiveSeriesId] = useState<string>(
    () => getPlayableSeries()[0]?.id ?? SERIES_LIST[0].id
  );
  const activeSeries = useMemo(
    () => SERIES_LIST.find((s) => s.id === activeSeriesId) ?? SERIES_LIST[0],
    [activeSeriesId]
  );
  const seriesCards = useMemo(() => getCardsBySeries(activeSeries.id), [activeSeries.id]);

  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(getDefaultQuality);
  const [sceneReady, setSceneReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const { canInstallApp, promptInstall } = usePwaInstall();

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Core vending state
  const [phase, setPhase] = useState<MachinePhase>('idle');
  const [krekCount, setKrekCount] = useState(0);
  const [pendingCard, setPendingCard] = useState<CardItem | null>(null);
  const [pendingIsNew, setPendingIsNew] = useState(false);
  const [pendingHitPity, setPendingHitPity] = useState<CardTier | null>(null);
  const [revealOpen, setRevealOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' | 'info' } | null>(null);

  // Auth / Wallet / Collection state (integrated with sgun-core)
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [guestCoins, setGuestCoins] = useState<number>(loadGuestCoins);
  const [freeCoins, setFreeCoins] = useState(0);
  const [paidCoins, setPaidCoins] = useState(0);
  const [ownedCounts, setOwnedCounts] = useState<Record<string, number>>({});
  const [claimedMilestones, setClaimedMilestones] = useState<number[]>([]);
  const [retention, setRetention] = useState<RetentionState>(EMPTY_RETENTION_STATE);
  const [pity, setPity] = useState<PityState>({
    pullsSinceRare: 0,
    pullsSinceSS: 0,
    pullsSinceSSR: 0,
  });

  // Modals
  const [albumOpen, setAlbumOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [seriesPickerOpen, setSeriesPickerOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [usernameOpen, setUsernameOpen] = useState(false);
  const [saweriaOpen, setSaweriaOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const insertInFlightRef = useRef(false);
  const krekBusyRef = useRef(false);
  const hasShownAuthPromptRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'ok' | 'err' | 'info' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const syncUserData = useCallback(
    async (currentUser: User) => {
      if (!supabase || !supabaseKartukrek) return;

      // 1. Ensure shared sgun-core profile exists & check permanent username
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, username')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (profileError) {
        showToast('Server sedang memuat ulang skema, coba refresh sebentar lagi.', 'err');
      } else {
        const uname = (profile?.username as string | null) ?? null;
        setUsername(uname);
        if (!uname) setUsernameOpen(true);
      }

      // 2. Claim daily +5 Koin Free (GMT+7 reset, accumulates on login)
      const { data: claimData } = await supabaseKartukrek.rpc('claim_daily_coins');
      const claimed = claimData as {
        claimed?: boolean;
        free_coins?: number;
        paid_coins?: number;
      } | null;

      if (claimed?.claimed) {
        showToast('Bonus login harian: +5 KKCoin Free!', 'ok');
      }

      // 3. Load wallet + pity state
      const { data: wallet } = await supabaseKartukrek
        .from('wallets')
        .select('free_coins, paid_coins, pulls_since_rare, pulls_since_ss, pulls_since_ssr')
        .eq('user_id', currentUser.id)
        .maybeSingle();

      setFreeCoins(claimed?.free_coins ?? (wallet?.free_coins as number) ?? 5);
      setPaidCoins(claimed?.paid_coins ?? (wallet?.paid_coins as number) ?? 0);
      setPity({
        pullsSinceRare: (wallet?.pulls_since_rare as number) ?? 0,
        pullsSinceSS: (wallet?.pulls_since_ss as number) ?? 0,
        pullsSinceSSR: (wallet?.pulls_since_ssr as number) ?? 0,
      });

      // 4. Load owned cards for Album
      const { data: cards } = await supabaseKartukrek
        .from('user_cards')
        .select('card_id, quantity')
        .eq('user_id', currentUser.id)
        .eq('series_id', activeSeries.id);

      const map: Record<string, number> = {};
      cards?.forEach((r) => {
        map[r.card_id as string] = (r.quantity as number) ?? 0;
      });
      setOwnedCounts(map);

      // 5. Load claimed album milestones (safe even before migration runs)
      const { data: claims } = await supabaseKartukrek
        .from('milestone_claims')
        .select('target_count')
        .eq('user_id', currentUser.id)
        .eq('series_id', activeSeries.id);
      if (claims) {
        setClaimedMilestones(claims.map((r) => r.target_count as number));
      }

      // 6. Load retention/missions state (safe even before migration runs)
      const { data: retData } = await supabaseKartukrek.rpc('get_retention_state');
      if (retData) {
        const r = retData as Record<string, unknown>;
        setRetention({
          streakDays: Number(r.streak_days ?? 0),
          playedToday: Boolean(r.played_today),
          dailyPlays: Number(r.daily_plays ?? 0),
          dailyUncommonHits: Number(r.daily_uncommon_hits ?? 0),
          dailyShares: Number(r.daily_shares ?? 0),
          dailyClaimedPlays: Boolean(r.daily_claimed_plays),
          dailyClaimedUncommon: Boolean(r.daily_claimed_uncommon),
          dailyClaimedShare: Boolean(r.daily_claimed_share),
          weeklyPulls: Number(r.weekly_pulls ?? 0),
          weeklyRewardClaimed: Boolean(r.weekly_reward_claimed),
        });
      }
    },
    [activeSeries.id, showToast]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const current = data.session?.user ?? null;
      setUser(current);
      if (current) {
        syncUserData(current);
      } else if (!hasShownAuthPromptRef.current) {
        hasShownAuthPromptRef.current = true;
        setAuthOpen(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      setUser(next);
      if (next) {
        setAuthOpen(false);
        syncUserData(next);
      } else {
        setUsername(null);
        setFreeCoins(0);
        setPaidCoins(0);
        setOwnedCounts({});
        setClaimedMilestones([]);
        setRetention(EMPTY_RETENTION_STATE);
        setPity({ pullsSinceRare: 0, pullsSinceSS: 0, pullsSinceSSR: 0 });
      }
    });

    return () => listener.subscription.unsubscribe();
  }, [syncUserData]);

  const handleSaveUsername = useCallback(async (newUsername: string): Promise<string | null> => {
    if (!supabase) return 'Supabase belum aktif.';
    const { error } = await supabase.rpc('set_username', { new_username: newUsername });
    if (error) return error.message;
    setUsername(newUsername);
    setUsernameOpen(false);
    showToast(`Username @${newUsername} berhasil disimpan!`, 'ok');
    return null;
  }, [showToast]);

  const handleQualityChange = useCallback((q: GraphicsQuality) => {
    setGraphicsQuality(q);
    try {
      localStorage.setItem(QUALITY_STORAGE_KEY, q);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleAutoFallbackLow = useCallback(() => {
    handleQualityChange('low');
    showToast('Kualitas otomatis diturunkan ke Rendah agar lancar.', 'info');
  }, [handleQualityChange, showToast]);

  const handleInsertCoin = useCallback(async () => {
    if (phase !== 'idle' || revealOpen || insertInFlightRef.current || !sceneReady) return;

    const cost = activeSeries.coinCost;

    if (!user) {
      if (guestCoins < cost) {
        setAuthOpen(true);
        showToast('3× percobaan tamu habis! Login untuk +5 KKCoin Free/hari.', 'err');
        return;
      }
      insertInFlightRef.current = true;
      const nextCoins = guestCoins - cost;
      setGuestCoins(nextCoins);
      saveGuestCoins(nextCoins);

      const roll = rollCardLocal(activeSeries.id, pity);
      setPendingCard(roll.card);
      setPendingIsNew((ownedCounts[roll.card.id] ?? 0) === 0);
      setPendingHitPity(roll.hitPity);
      setPity(roll.nextPity);

      soundEngine.preloadKrek();
      soundEngine.playCoinInsert();
      setKrekCount(0);
      setPhase('inserting');
      window.setTimeout(() => {
        setPhase('cranking');
        insertInFlightRef.current = false;
      }, 520);
      return;
    }

    if (freeCoins + paidCoins < cost) {
      setSaweriaOpen(true);
      showToast(`Butuh ${cost} KKCoin! Top-up lewat Saweria untuk lanjut.`, 'err');
      return;
    }

    if (!supabaseKartukrek) return;
    insertInFlightRef.current = true;
    const { data, error } = await supabaseKartukrek.rpc('pull_card', {
      target_series: activeSeries.id,
    });
    if (error) {
      insertInFlightRef.current = false;
      showToast(`Gagal memproses KKCoin: ${error.message}`, 'err');
      return;
    }

    const res = data as {
      card_id: string;
      tier: CardTier;
      is_new: boolean;
      quantity: number;
      hit_pity?: CardTier | null;
      free_coins: number;
      paid_coins: number;
      pulls_since_rare: number;
      pulls_since_ss: number;
      pulls_since_ssr: number;
      streak_bonus_coins?: number;
      retention?: Record<string, unknown>;
    };

    const matched = seriesCards.find((c) => c.id === res.card_id) ?? seriesCards[seriesCards.length - 1];
    setFreeCoins(res.free_coins);
    setPaidCoins(res.paid_coins);
    setPity({
      pullsSinceRare: res.pulls_since_rare,
      pullsSinceSS: res.pulls_since_ss,
      pullsSinceSSR: res.pulls_since_ssr,
    });
    setPendingCard(matched);
    setPendingIsNew(res.is_new);
    setPendingHitPity(res.hit_pity ?? null);

    // Save to local owned counts right away so Album updates after reveal
    setOwnedCounts((prev) => ({ ...prev, [matched.id]: res.quantity }));
    trackEvent('pull_card', { series: activeSeries.id, tier: res.tier, is_new: res.is_new });

    // Retention & Play Streak are now updated atomically inside pull_card() server RPC
    if (res.retention) {
      const r = res.retention;
      setRetention({
        streakDays: Number(r.streak_days ?? 0),
        playedToday: Boolean(r.played_today),
        dailyPlays: Number(r.daily_plays ?? 0),
        dailyUncommonHits: Number(r.daily_uncommon_hits ?? 0),
        dailyShares: Number(r.daily_shares ?? 0),
        dailyClaimedPlays: Boolean(r.daily_claimed_plays),
        dailyClaimedUncommon: Boolean(r.daily_claimed_uncommon),
        dailyClaimedShare: Boolean(r.daily_claimed_share),
        weeklyPulls: Number(r.weekly_pulls ?? 0),
        weeklyRewardClaimed: Boolean(r.weekly_reward_claimed),
      });
    }
    const bonus = Number(res.streak_bonus_coins ?? 0);
    if (bonus > 0) {
      showToast(`Bonus Play Streak! +${bonus} KKCoin Free`, 'ok');
    }

    soundEngine.preloadKrek();
    soundEngine.playCoinInsert();
    setKrekCount(0);
    setPhase('inserting');
    window.setTimeout(() => {
      setPhase('cranking');
      insertInFlightRef.current = false;
    }, 520);
  }, [
    activeSeries.coinCost,
    activeSeries.id,
    freeCoins,
    guestCoins,
    ownedCounts,
    paidCoins,
    phase,
    pity,
    revealOpen,
    sceneReady,
    seriesCards,
    showToast,
    user,
  ]);

  const handleKnobTurn = useCallback(() => {
    if (phase !== 'cranking' || krekBusyRef.current) return;
    krekBusyRef.current = true;
    window.setTimeout(() => {
      krekBusyRef.current = false;
    }, 150);

    setKrekCount((prev) => {
      const next = Math.min(5, prev + 1);
      soundEngine.playKrek(next);
      try {
        navigator.vibrate?.(next === 5 ? [20, 30, 25] : 16);
      } catch {
        // Ignore unsupported vibrate
      }

      if (next >= 5) {
        window.setTimeout(() => {
          setPhase('dispensing');
          soundEngine.playCardDispense();
          window.setTimeout(() => {
            setPhase('ready');
          }, 420);
        }, 160);
      }
      return next;
    });
  }, [phase]);

  const handleTakeCard = useCallback(() => {
    if ((phase !== 'ready' && phase !== 'dispensing') || !pendingCard) return;
    soundEngine.playReveal(pendingCard.tier);
    setRevealOpen(true);
    setPhase('idle');
    setKrekCount(0);
  }, [pendingCard, phase]);

  const handleCloseReveal = useCallback(() => {
    setRevealOpen(false);
    setPendingCard(null);
  }, []);

  const handlePlayAgain = useCallback(() => {
    setRevealOpen(false);
    setPendingCard(null);
    window.setTimeout(() => {
      handleInsertCoin();
    }, 120);
  }, [handleInsertCoin]);

  const handleSalvageCard = useCallback(
    async (card: CardItem) => {
      if (!user || !supabaseKartukrek) return;
      const { data, error } = await supabaseKartukrek.rpc('salvage_card', {
        target_series: card.seriesId,
        target_card_id: card.id,
        target_tier: card.tier,
      });
      if (error) {
        showToast(error.message, 'err');
        return;
      }
      const res = data as {
        new_quantity: number;
        free_coins: number;
        coins_earned: number;
      };
      setOwnedCounts((prev) => ({ ...prev, [card.id]: res.new_quantity }));
      setFreeCoins(res.free_coins);
      trackEvent('salvage_card', { tier: card.tier, coins: res.coins_earned });
      showToast(`Berhasil tukar! +${res.coins_earned} KKCoin Free`, 'ok');
    },
    [showToast, user]
  );

  const handleClaimMilestone = useCallback(
    async (target: number) => {
      if (!user || !supabaseKartukrek) return;
      const { data, error } = await supabaseKartukrek.rpc('claim_milestone', {
        target_series: activeSeries.id,
        target_count: target,
      });
      if (error) {
        showToast(error.message, 'err');
        return;
      }
      const res = data as { free_coins: number; reward_coins: number };
      setClaimedMilestones((prev) => (prev.includes(target) ? prev : [...prev, target]));
      setFreeCoins(res.free_coins);
      trackEvent('claim_milestone', { target, coins: res.reward_coins });
      showToast(`Milestone ${target} kartu diklaim! +${res.reward_coins} KKCoin Free`, 'ok');
    },
    [activeSeries.id, showToast, user]
  );

  const handleShareComplete = useCallback(
    (card: CardItem) => {
      trackEvent('share_poster', { card_id: card.id, tier: card.tier });
      if (!user || !supabaseKartukrek) return;
      supabaseKartukrek.rpc('record_share_event').then(({ data }) => {
        if (data && typeof (data as Record<string, unknown>).daily_shares === 'number') {
          setRetention((prev) => ({
            ...prev,
            dailyShares: Number((data as Record<string, unknown>).daily_shares),
          }));
        }
      });
    },
    [user]
  );

  const handleClaimDailyMission = useCallback(
    async (key: DailyMissionKey) => {
      if (!user || !supabaseKartukrek) return;
      const { data, error } = await supabaseKartukrek.rpc('claim_daily_mission', {
        mission_key: key,
      });
      if (error) {
        showToast(error.message, 'err');
        return;
      }
      const res = data as { free_coins: number; reward_coins: number };
      setFreeCoins(res.free_coins);
      setRetention((prev) => ({
        ...prev,
        dailyClaimedPlays: key === 'plays' ? true : prev.dailyClaimedPlays,
        dailyClaimedUncommon: key === 'uncommon' ? true : prev.dailyClaimedUncommon,
        dailyClaimedShare: key === 'share' ? true : prev.dailyClaimedShare,
      }));
      trackEvent('claim_daily_mission', { mission: key, coins: res.reward_coins });
      showToast(`Misi selesai! +${res.reward_coins} KKCoin Free`, 'ok');
    },
    [showToast, user]
  );

  const handleClaimWeeklyMission = useCallback(async () => {
    if (!user || !supabaseKartukrek) return;
    const { data, error } = await supabaseKartukrek.rpc('claim_weekly_mission');
    if (error) {
      showToast(error.message, 'err');
      return;
    }
    const res = data as { free_coins: number; reward_coins: number };
    setFreeCoins(res.free_coins);
    setRetention((prev) => ({ ...prev, weeklyRewardClaimed: true }));
    trackEvent('claim_weekly_mission', { coins: res.reward_coins });
    showToast(`Target mingguan tercapai! +${res.reward_coins} KKCoin Free`, 'ok');
  }, [showToast, user]);

  const hasClaimableMission =
    (retention.dailyPlays >= MISSION_CONFIG.dailyPlayTarget && !retention.dailyClaimedPlays) ||
    (retention.dailyUncommonHits >= MISSION_CONFIG.dailyUncommonTarget && !retention.dailyClaimedUncommon) ||
    (retention.dailyShares >= MISSION_CONFIG.dailyShareTarget && !retention.dailyClaimedShare) ||
    (retention.weeklyPulls >= MISSION_CONFIG.weeklyPullTarget && !retention.weeklyRewardClaimed);

  const handleSelectSeries = useCallback(
    (seriesId: string) => {
      setSeriesPickerOpen(false);
      if (seriesId === activeSeriesId) return;
      setActiveSeriesId(seriesId);
      setPhase('idle');
      setKrekCount(0);
      setPendingCard(null);
      trackEvent('switch_series', { series: seriesId });
    },
    [activeSeriesId]
  );

  // Space / Enter shortcut
  useEffect(() => {
    const anyModal =
      revealOpen ||
      albumOpen ||
      missionsOpen ||
      seriesPickerOpen ||
      leaderboardOpen ||
      authOpen ||
      usernameOpen ||
      saweriaOpen ||
      menuOpen;
    if (anyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (phase === 'idle') handleInsertCoin();
        else if (phase === 'cranking') handleKnobTurn();
        else if (phase === 'ready') handleTakeCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [albumOpen, authOpen, handleInsertCoin, handleKnobTurn, handleTakeCard, leaderboardOpen, menuOpen, missionsOpen, phase, revealOpen, saweriaOpen, seriesPickerOpen, usernameOpen]);

  const uniqueOwned = useMemo(
    () => seriesCards.filter((c) => (ownedCounts[c.id] ?? 0) > 0).length,
    [ownedCounts, seriesCards]
  );

  const anyModalPaused =
    revealOpen ||
    albumOpen ||
    missionsOpen ||
    seriesPickerOpen ||
    leaderboardOpen ||
    authOpen ||
    usernameOpen ||
    saweriaOpen ||
    menuOpen;

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#14090b] select-none">
      {/* 3D KartuKrek Machine */}
      <KartuKrekMachineScene
        series={activeSeries}
        phase={phase}
        krekCount={krekCount}
        dispensedCard={pendingCard}
        graphicsQuality={graphicsQuality}
        paused={anyModalPaused}
        onAutoFallbackLow={handleAutoFallbackLow}
        onCoinSlotClick={handleInsertCoin}
        onKnobTurn={handleKnobTurn}
        onCardClick={handleTakeCard}
        onReadyChange={setSceneReady}
      />

      {/* Top HUD */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pb-2 sm:px-4"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        {/* Left: Menu button + Brand & Series pill */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Buka Menu"
            className="rounded-2xl border border-white/15 bg-[#1a0b0e]/90 p-2 text-slate-100 shadow-lg hover:bg-white/10"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 rounded-2xl border border-red-400/30 bg-[#1a0b0e]/90 px-3 py-1.5 shadow-lg">
            <span className="font-display text-sm font-bold tracking-wide text-amber-300 sm:text-base">
              KartuKrek
            </span>
            <span className="rounded-md bg-red-600/80 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              {activeSeries.code}
            </span>
          </div>
        </div>

        {/* Center/Right: Coins + Actions */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {user ? (
            <div className="flex items-stretch overflow-hidden rounded-2xl border border-amber-400/30 bg-[#1a0b0e]/90 shadow-lg">
              <div className="flex flex-col justify-center px-2.5 py-1 text-[10px] leading-tight sm:px-3">
                <span className="font-bold text-sky-300">Free: {freeCoins}</span>
                <span className="font-bold text-amber-300">Paid: {paidCoins}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaweriaOpen(true)}
                className="flex items-center gap-1 bg-amber-500 px-2.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-400"
              >
                + Beli
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="flex items-center gap-1.5 rounded-2xl border border-amber-400/40 bg-[#1a0b0e]/90 px-3 py-1.5 text-[11px] font-bold text-amber-200 shadow-lg hover:bg-white/10"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Tamu {guestCoins}/3</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            className="flex items-center justify-center rounded-2xl border border-white/15 bg-[#1a0b0e]/90 p-2 text-amber-300 shadow-lg hover:bg-white/10"
            title="Top Kolektor"
            aria-label="Top Kolektor"
          >
            <Trophy className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setAlbumOpen(true)}
            className="flex items-center gap-1 rounded-2xl border border-white/15 bg-[#1a0b0e]/90 px-2.5 py-2 text-[11px] font-bold text-white shadow-lg hover:bg-white/10"
            title="Album Koleksi"
          >
            <BookOpen className="h-4 w-4 text-amber-300" />
            <span className="hidden sm:inline">
              {uniqueOwned}/{seriesCards.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              soundEngine.setMuted(next);
            }}
            aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className="rounded-2xl border border-white/15 bg-[#1a0b0e]/90 p-2 text-slate-200 shadow-lg hover:bg-white/10"
          >
            {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
          </button>
        </div>
      </header>

      {/* Subtle status toast */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4">
          <div
            className={`rounded-full border px-4 py-1.5 text-xs font-bold shadow-lg ${
              toast.tone === 'ok'
                ? 'border-emerald-400/50 bg-emerald-950/95 text-emerald-200'
                : toast.tone === 'err'
                  ? 'border-red-400/50 bg-red-950/95 text-red-200'
                  : 'border-amber-400/40 bg-[#1f0f12]/95 text-amber-100'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Compact Bottom Status Bar (no action buttons — interact directly via 3D tooltips!) */}
      <footer
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 px-4 pt-2"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        {/* 5-step KREK indicator dots when cranking */}
        {phase === 'cranking' && (
          <div className="flex items-center gap-2 rounded-full border border-amber-400/40 bg-[#1a0b0e]/95 px-4 py-1.5 shadow-lg">
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className={`h-3 w-3 rounded-full transition-transform ${
                  n <= krekCount
                    ? 'scale-110 bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                    : 'bg-white/15'
                }`}
              />
            ))}
            <span className="ml-1 text-[11px] font-extrabold text-amber-200">
              KREK {krekCount}/5
            </span>
          </div>
        )}

        {/* Online/Offline status indicator */}
        <div
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9.5px] font-bold ${
            isOnline
              ? 'border-emerald-400/30 bg-[#1a0b0e]/85 text-emerald-300'
              : 'border-red-400/50 bg-red-950/90 text-red-200'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-red-400'}`}
          />
          {isOnline ? 'Online' : 'Offline — cek koneksi'}
        </div>

        {/* Polished transparent pity progress bars + daily login rhythm hint */}
        <div className="flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-[#1a0b0e]/88 px-3 py-1.5 shadow-lg">
          <div className="flex items-center gap-2.5 text-[9.5px] font-bold text-slate-300">
            {[
              { label: 'R', cur: pity.pullsSinceRare, max: 10, bar: 'bg-sky-400', txt: 'text-sky-300' },
              { label: 'SS', cur: pity.pullsSinceSS, max: 30, bar: 'bg-amber-400', txt: 'text-amber-300' },
              { label: 'SSR', cur: pity.pullsSinceSSR, max: 80, bar: 'bg-fuchsia-400', txt: 'text-fuchsia-300' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-1">
                <span className={item.txt}>{item.label}</span>
                <div className="h-1.5 w-10 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full ${item.bar} transition-all duration-300`}
                    style={{ width: `${Math.min(100, (item.cur / item.max) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-[9px] text-slate-200">
                  {item.cur}/{item.max}
                </span>
              </div>
            ))}
          </div>
          {!user && (
            <span className="text-[9px] font-semibold text-amber-200/85">
              Login Google untuk +5 KKCoin Free setiap hari (reset 00:00 WIB)
            </span>
          )}
        </div>
      </footer>

      {/* Menu Drawer */}
      <MenuDrawer
        open={menuOpen}
        isLoggedIn={Boolean(user)}
        username={username}
        seriesCode={activeSeries.code}
        seriesName={activeSeries.name}
        uniqueOwned={uniqueOwned}
        totalCards={seriesCards.length}
        graphicsQuality={graphicsQuality}
        hasClaimableMission={hasClaimableMission}
        canInstallApp={canInstallApp}
        muted={muted}
        onClose={() => setMenuOpen(false)}
        onLogout={() => supabase?.auth.signOut()}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenMissions={() => setMissionsOpen(true)}
        onOpenSeriesPicker={() => setSeriesPickerOpen(true)}
        onOpenTopUp={() => {
          trackEvent('open_saweria');
          setSaweriaOpen(true);
        }}
        onOpenAlbum={() => setAlbumOpen(true)}
        onOpenLeaderboard={() => setLeaderboardOpen(true)}
        onGraphicsQualityChange={handleQualityChange}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundEngine.setMuted(next);
        }}
        onInstallApp={promptInstall}
      />

      {/* Reveal Modal */}
      <CardRevealModal
        card={revealOpen ? pendingCard : null}
        isNew={pendingIsNew}
        isGuest={!user}
        hitPity={pendingHitPity}
        username={username}
        onShareComplete={handleShareComplete}
        onClose={handleCloseReveal}
        onPlayAgain={handlePlayAgain}
      />

      {/* Lazy-loaded secondary modals */}
      <Suspense fallback={null}>
        <AlbumModal
          open={albumOpen}
          seriesId={activeSeries.id}
          ownedCounts={ownedCounts}
          claimedMilestones={claimedMilestones}
          username={username}
          isGuest={!user}
          onClose={() => setAlbumOpen(false)}
          onSalvage={handleSalvageCard}
          onClaimMilestone={handleClaimMilestone}
          onShareComplete={handleShareComplete}
        />
        <MissionsModal
          open={missionsOpen}
          state={retention}
          onClaimDaily={handleClaimDailyMission}
          onClaimWeekly={handleClaimWeeklyMission}
          onClose={() => setMissionsOpen(false)}
        />
        <SeriesPickerModal
          open={seriesPickerOpen}
          activeSeriesId={activeSeries.id}
          ownedCounts={ownedCounts}
          onSelect={handleSelectSeries}
          onClose={() => setSeriesPickerOpen(false)}
        />
        <LeaderboardModal
          open={leaderboardOpen}
          seriesId={activeSeries.id}
          seriesCode={activeSeries.code}
          totalCards={seriesCards.length}
          currentUsername={username}
          onShareComplete={() => {
            trackEvent('share_poster', { source: 'leaderboard', series: activeSeries.id });
            if (!user || !supabaseKartukrek) return;
            supabaseKartukrek.rpc('record_share_event').then(({ data }) => {
              if (data && typeof (data as Record<string, unknown>).daily_shares === 'number') {
                setRetention((prev) => ({
                  ...prev,
                  dailyShares: Number((data as Record<string, unknown>).daily_shares),
                }));
              }
            });
          }}
          onClose={() => setLeaderboardOpen(false)}
        />
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
        <UsernameModal open={usernameOpen} onSave={handleSaveUsername} />
        <SaweriaModal
          open={saweriaOpen}
          username={username}
          onClose={() => setSaweriaOpen(false)}
        />
      </Suspense>
    </div>
  );
}
