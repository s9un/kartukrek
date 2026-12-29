export type CardTier = 'common' | 'uncommon' | 'rare' | 'ss' | 'ssr';

export interface CardTierConfig {
  id: CardTier;
  code: string;
  label: string;
  chancePercent: number;
  countInSeries: number;
  badgeClass: string;
  codeColor: string;
  frameGradient: string;
  borderColor: string;
  accentColor: string;
  glowColor: string;
  salvageCoins: number;
  points: number;
}

export interface CardSeriesInfo {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  badge?: string;
  isActive: boolean;
  isLimited?: boolean;
  startsAt?: string;
  endsAt?: string;
  totalCards: number;
  coinCost: number; // 1 KKCoin for AP1; future series (AP2, etc.) can use 2/3/5 KKCoin
  posterAccent: string;
  posterBg: [string, string];
}

export interface CardItem {
  id: string;
  seriesId: string;
  number: number; // 1..50 (1..22 = C, 23..36 = U, 37..45 = R, 46..49 = SS, 50 = SSR)
  name: string;
  tier: CardTier;
  element: string;
  power: number;
  palette: [string, string, string];
  symbol: string;
  imageUrl?: string; // Drop in real artwork URL later (e.g. /cards/aegis-prime/001.webp)
}

export const TIER_ORDER: CardTier[] = ['ssr', 'ss', 'rare', 'uncommon', 'common'];

export const CARD_TIER_CONFIG: Record<CardTier, CardTierConfig> = {
  common: {
    id: 'common',
    code: 'C',
    label: 'Common',
    chancePercent: 50,
    countInSeries: 22,
    badgeClass: 'bg-slate-600/30 text-slate-200 border-slate-400/40',
    codeColor: '#cbd5e1',
    frameGradient: 'linear-gradient(180deg, #94a3b8 0%, #64748b 50%, #475569 100%)',
    borderColor: '#94a3b8',
    accentColor: '#e2e8f0',
    glowColor: 'rgba(148, 163, 184, 0.35)',
    salvageCoins: 0, // 4 duplikat Common ditukar batch
    points: 10,
  },
  uncommon: {
    id: 'uncommon',
    code: 'U',
    label: 'Uncommon',
    chancePercent: 30,
    countInSeries: 14,
    badgeClass: 'bg-emerald-600/30 text-emerald-200 border-emerald-400/50',
    codeColor: '#6ee7b7',
    frameGradient: 'linear-gradient(180deg, #34d399 0%, #059669 50%, #065f46 100%)',
    borderColor: '#34d399',
    accentColor: '#a7f3d0',
    glowColor: 'rgba(52, 211, 153, 0.45)',
    salvageCoins: 1,
    points: 25,
  },
  rare: {
    id: 'rare',
    code: 'R',
    label: 'Rare',
    chancePercent: 14,
    countInSeries: 9,
    badgeClass: 'bg-sky-600/30 text-sky-200 border-sky-400/60',
    codeColor: '#7dd3fc',
    frameGradient: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 50%, #1e3a8a 100%)',
    borderColor: '#38bdf8',
    accentColor: '#bae6fd',
    glowColor: 'rgba(56, 189, 248, 0.55)',
    salvageCoins: 2,
    points: 60,
  },
  ss: {
    id: 'ss',
    code: 'SS',
    label: 'SS',
    chancePercent: 4.8,
    countInSeries: 4,
    badgeClass: 'bg-amber-500/30 text-amber-100 border-amber-300/80',
    codeColor: '#fde047',
    frameGradient: 'linear-gradient(180deg, #fef08a 0%, #f59e0b 45%, #b45309 100%)',
    borderColor: '#fbbf24',
    accentColor: '#fef08a',
    glowColor: 'rgba(251, 191, 36, 0.72)',
    salvageCoins: 5,
    points: 180,
  },
  ssr: {
    id: 'ssr',
    code: 'SSR',
    label: 'SSR',
    chancePercent: 1.2,
    countInSeries: 1,
    badgeClass: 'bg-fuchsia-500/30 text-fuchsia-100 border-cyan-300/90',
    codeColor: '#fef08a',
    // Classic rainbow prism border inspired by File No.000
    frameGradient:
      'linear-gradient(135deg, #facc15 0%, #f97316 18%, #ef4444 34%, #d946ef 52%, #38bdf8 72%, #34d399 88%, #facc15 100%)',
    borderColor: '#67e8f9',
    accentColor: '#fde047',
    glowColor: 'rgba(232, 121, 249, 0.85)',
    salvageCoins: 10,
    points: 500,
  },
};

export const SERIES_LIST: CardSeriesInfo[] = [
  {
    id: 'aegis-prime',
    code: 'AP1',
    name: 'Aegis Prime',
    subtitle: 'PART 1 • 50 UNIT',
    description: 'Seri perdana 50 unit mecha kuno peninggalan era Aegis (22 C, 14 U, 9 R, 4 SS, 1 SSR).',
    badge: 'AKTIF',
    isActive: true,
    totalCards: 50,
    coinCost: 1,
    posterAccent: '#fde047',
    posterBg: ['#0f172a', '#991b1b'],
  },
];

export function isSeriesStarted(series: CardSeriesInfo, now = Date.now()): boolean {
  if (!series.startsAt) return true;
  return now >= new Date(series.startsAt).getTime();
}

export function isSeriesEnded(series: CardSeriesInfo, now = Date.now()): boolean {
  if (!series.endsAt) return false;
  return now > new Date(series.endsAt).getTime();
}

export function getPlayableSeries(now = Date.now()): CardSeriesInfo[] {
  return SERIES_LIST.filter((s) => s.isActive && isSeriesStarted(s, now) && !isSeriesEnded(s, now));
}

export function formatSeriesPeriod(series: CardSeriesInfo): string | null {
  if (!series.startsAt && !series.endsAt) return null;
  const fmt = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
  const start = series.startsAt ? fmt.format(new Date(series.startsAt)) : '';
  const end = series.endsAt ? fmt.format(new Date(series.endsAt)) : '';
  if (start && end) return `${start} – ${end}`;
  return start ? `Mulai ${start}` : `Selesai ${end}`;
}

// 50 curated PURE Ancient Mecha units for Aegis Prime (AP1) — strictly zero animals
// Classic order: #001-#022 (C), #023-#036 (U), #037-#045 (R), #046-#049 (SS), #050 (SSR)
const AEGIS_PRIME_ROSTER: readonly [string, string, number][] = [
  // Common (22): #001 - #022
  ['Proto Frame 00', 'TERRA', 760],
  ['Core Seed Pod', 'AETHER', 800],
  ['Relay Tower Unit', 'AERO', 840],
  ['Chrono Key Bot', 'TERRA', 880],
  ['Spark Coil Sentry', 'STORM', 920],
  ['Steam Buoy Rig', 'AQUA', 960],
  ['Solar Prism Drone', 'SOLAR', 1020],
  ['Masonry Lifter', 'TERRA', 1080],
  ['Echo Dish Unit', 'VOID', 1140],
  ['Ember Torch Bot', 'PYRO', 1200],
  ['Wire Spool Droid', 'AERO', 1260],
  ['Boiler Tread Mk-I', 'AQUA', 1320],
  ['Lantern Guard 02', 'TERRA', 1380],
  ['Silt Dredge Rig', 'AQUA', 1440],
  ['Signal Flare Pod', 'PYRO', 1500],
  ['Halo Lamp Frame', 'SOLAR', 1560],
  ['Arc Probe Micro', 'STORM', 1620],
  ['Auger Miner 03', 'TERRA', 1680],
  ['Piston Jumper', 'AQUA', 1740],
  ['Buckler Sentry', 'TERRA', 1800],
  ['Courier Strider', 'TERRA', 1860],
  ['Relic Saucer 01', 'AERO', 1920],
  // Uncommon (14): #023 - #036
  ['Terracotta Bulwark', 'TERRA', 2340],
  ['Rotor Interceptor', 'STORM', 2460],
  ['Onyx Loader Rig', 'VOID', 2580],
  ['Steel Striker V2', 'AERO', 2700],
  ['Furnace Rammer', 'PYRO', 2820],
  ['Rust Glider Frame', 'AERO', 2940],
  ['Tide Bastion Mech', 'AQUA', 3060],
  ['Slate Phalanx', 'TERRA', 3180],
  ['Arc Lancer Pod', 'STORM', 3300],
  ['Flint Juggernaut', 'TERRA', 3420],
  ['Harbor Breaker', 'AQUA', 3540],
  ['Gale Scout Mk-III', 'AERO', 3660],
  ['Moss Strider V2', 'TERRA', 3780],
  ['Copper Vanguard', 'PYRO', 3900],
  // Rare (9): #037 - #045
  ['Quartz Oracle', 'AETHER', 4800],
  ['Bronze Atlas Rig', 'TERRA', 4960],
  ['Volt Duelist Relic', 'STORM', 5120],
  ['Iron Sky Paladin', 'AERO', 5300],
  ['Crimson Lancer', 'PYRO', 5520],
  ['Cobalt Leviathan', 'AQUA', 5740],
  ['Jade Monolith', 'TERRA', 5960],
  ['Amber Valkyrie', 'AERO', 6180],
  ['Basalt Sentinel', 'TERRA', 6400],
  // SS (4): #046 - #049
  ['Valiant Core Prime', 'STORM', 8050],
  ['Obsidian Colossus', 'VOID', 8300],
  ['Seraphim Relic', 'SOLAR', 8550],
  ['Chrono Titan Mk-I', 'AETHER', 8800],
  // SSR (1): #050
  ['Aegis Zero Sovereign', 'SOLAR', 9900],
];

const ELEMENT_PALETTES: Record<string, [string, string, string]> = {
  SOLAR: ['#f59e0b', '#78350f', '#fef08a'],
  AETHER: ['#06b6d4', '#1e1b4b', '#cffafe'],
  VOID: ['#7c3aed', '#1e1b4b', '#e9d5ff'],
  STORM: ['#3b82f6', '#1e3a8a', '#bae6fd'],
  TERRA: ['#78716c', '#292524', '#fde68a'],
  AERO: ['#10b981', '#064e3b', '#a7f3d0'],
  AQUA: ['#0ea5e9', '#0c4a6e', '#bae6fd'],
  PYRO: ['#ef4444', '#7f1d1d', '#fde047'],
};

const ELEMENT_SYMBOLS: Record<string, string> = {
  SOLAR: '☀',
  AETHER: '◈',
  VOID: '✦',
  STORM: '⚡',
  TERRA: '⬟',
  AERO: '▲',
  AQUA: '◆',
  PYRO: '✹',
};

function buildAegisPrimeCards(): CardItem[] {
  return AEGIS_PRIME_ROSTER.map(([name, element, power], idx) => {
    const num = idx + 1;
    let tier: CardTier;
    if (num <= 22) tier = 'common';
    else if (num <= 36) tier = 'uncommon';
    else if (num <= 45) tier = 'rare';
    else if (num <= 49) tier = 'ss';
    else tier = 'ssr';

    const padded = String(num).padStart(3, '0');
    return {
      id: `ap1-${padded}`,
      seriesId: 'aegis-prime',
      number: num,
      name,
      tier,
      element,
      power,
      palette: ELEMENT_PALETTES[element] ?? ['#64748b', '#1e293b', '#e2e8f0'],
      symbol: ELEMENT_SYMBOLS[element] ?? '◆',
      imageUrl: `/cards/aegis-prime/${CARD_TIER_CONFIG[tier].code.toLowerCase()}-${padded}.webp`,
    };
  });
}

export const AEGIS_PRIME_CARDS: CardItem[] = buildAegisPrimeCards();

export function getCardsBySeries(seriesId: string): CardItem[] {
  if (seriesId === 'aegis-prime') return AEGIS_PRIME_CARDS;
  return [];
}

// Top-left serial format: "AP1 • 001"
export function formatCardSerial(card: CardItem): string {
  const series = SERIES_LIST.find((s) => s.id === card.seriesId);
  const code = series?.code ?? 'AP1';
  return `${code} • ${String(card.number).padStart(3, '0')}`;
}

export interface AlbumMilestone {
  target: number;
  rewardCoins: number;
  label: string;
  badge?: string;
}

export const ALBUM_MILESTONES: AlbumMilestone[] = [
  { target: 10, rewardCoins: 2, label: '10 Kartu' },
  { target: 25, rewardCoins: 5, label: '25 Kartu' },
  { target: 40, rewardCoins: 10, label: '40 Kartu' },
  { target: 50, rewardCoins: 20, label: '50 Kartu', badge: 'AP1 Master' },
];

const SPECIAL_LORE: Record<string, string> = {
  'ap1-037': 'Menyimpan gema peramal era pertama dalam prisma kuarsa yang tak pernah retak oleh waktu.',
  'ap1-038': 'Dirancang memikul reruntuhan menara langit dengan rangka perunggu berlapis rune kuno.',
  'ap1-039': 'Duelist cepat peninggalan arena badai yang mengunci lawan dengan bilah petir bertekanan tinggi.',
  'ap1-040': 'Ksatria udara besi yang dahulu menjaga gerbang awan tanpa pernah turun ke daratan.',
  'ap1-041': 'Tombak merah menyalanya menembus kabut perang sejak awal kebangkitan era Aegis.',
  'ap1-042': 'Benteng bawah laut berkulit kobalt yang masih berpatroli di palung reruntuhan kuno.',
  'ap1-043': 'Pilar giok hidup yang menyerap getaran bumi sebelum bencana besar melanda peradaban lama.',
  'ap1-044': 'Unit pengintai bersayap ambar yang meninggalkan jejak cahaya hangat di langit senja.',
  'ap1-045': 'Penjaga gerbang basalt dengan inti panas purba yang terus berdetak ribuan tahun.',
  'ap1-046': 'Inti penggerak generasi pertama yang memancarkan badai energi saat seluruh segelnya terbuka.',
  'ap1-047': 'Raksasa obsidian tanpa suara yang mampu menelan cahaya dari medan pertempuran kuno.',
  'ap1-048': 'Relik bersayap surya yang dahulu turun hanya ketika menara pusat memanggil bantuan terakhir.',
  'ap1-049': 'Titan penjaga alur waktu yang detak roda giginya konon dapat memperlambat sejarah.',
  'ap1-050': 'Penguasa tertinggi era Aegis. Hanya satu unit purba ini yang pernah terbangun di atas awan.',
};

const ELEMENT_LORE_DESC: Record<string, string> = {
  SOLAR: 'energi cahaya surya kuno',
  AETHER: 'resonansi kristal aether murni',
  VOID: 'gelombang ruang hampa misterius',
  STORM: 'muatan petir bertekanan tinggi',
  TERRA: 'struktur batu & besi purba',
  AERO: 'aliran angin dataran tinggi',
  AQUA: 'tekanan uap & arus laut dalam',
  PYRO: 'bara tungku era pertama',
};

export function getCardLore(card: CardItem): string {
  const special = SPECIAL_LORE[card.id];
  if (special) return special;
  const elemDesc = ELEMENT_LORE_DESC[card.element] ?? 'sumber energi kuno';
  if (card.tier === 'uncommon') {
    return `${card.name} adalah unit garis depan era Aegis yang digerakkan oleh ${elemDesc}.`;
  }
  return `Automata klasik ${card.name} peninggalan peradaban lama yang beroperasi dengan ${elemDesc}.`;
}

// Local / Guest gacha roll with identical Soft/Hard Pity rules as Supabase RPC
export interface PityState {
  pullsSinceRare: number;
  pullsSinceSS: number;
  pullsSinceSSR: number;
}

export function rollCardLocal(
  seriesId: string,
  pity: PityState
): { card: CardItem; nextPity: PityState; hitPity: CardTier | null } {
  const cards = getCardsBySeries(seriesId);
  const byTier = (tier: CardTier) => cards.filter((c) => c.tier === tier);

  const nextRare = pity.pullsSinceRare + 1;
  const nextSS = pity.pullsSinceSS + 1;
  const nextSSR = pity.pullsSinceSSR + 1;

  let chosenTier: CardTier;
  let hitPity: CardTier | null = null;

  if (nextSSR >= 80) {
    chosenTier = 'ssr';
    hitPity = 'ssr';
  } else if (nextSS >= 30) {
    chosenTier = Math.random() < 0.08 ? 'ssr' : 'ss';
    hitPity = chosenTier;
  } else if (nextRare >= 10) {
    const r = Math.random() * 100;
    if (r < 2) chosenTier = 'ssr';
    else if (r < 12) chosenTier = 'ss';
    else chosenTier = 'rare';
    hitPity = chosenTier;
  } else {
    const r = Math.random() * 100;
    if (r < CARD_TIER_CONFIG.ssr.chancePercent) {
      chosenTier = 'ssr';
    } else if (r < CARD_TIER_CONFIG.ssr.chancePercent + CARD_TIER_CONFIG.ss.chancePercent) {
      chosenTier = 'ss';
    } else if (
      r <
      CARD_TIER_CONFIG.ssr.chancePercent +
        CARD_TIER_CONFIG.ss.chancePercent +
        CARD_TIER_CONFIG.rare.chancePercent
    ) {
      chosenTier = 'rare';
    } else if (
      r <
      CARD_TIER_CONFIG.ssr.chancePercent +
        CARD_TIER_CONFIG.ss.chancePercent +
        CARD_TIER_CONFIG.rare.chancePercent +
        CARD_TIER_CONFIG.uncommon.chancePercent
    ) {
      chosenTier = 'uncommon';
    } else {
      chosenTier = 'common';
    }
  }

  const pool = byTier(chosenTier);
  const card = pool[Math.floor(Math.random() * pool.length)] ?? cards[cards.length - 1];

  const isRareOrHigher = chosenTier === 'rare' || chosenTier === 'ss' || chosenTier === 'ssr';
  const isSSOrHigher = chosenTier === 'ss' || chosenTier === 'ssr';
  const isSSR = chosenTier === 'ssr';

  return {
    card,
    hitPity,
    nextPity: {
      pullsSinceRare: isRareOrHigher ? 0 : nextRare,
      pullsSinceSS: isSSOrHigher ? 0 : nextSS,
      pullsSinceSSR: isSSR ? 0 : nextSSR,
    },
  };
}
