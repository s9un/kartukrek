export type CardTier = 'common' | 'uncommon' | 'rare' | 'ss' | 'ssr';

export interface CardTierConfig {
  id: CardTier;
  code: string;
  label: string;
  chancePercent: number;
  countInSeries: number;
  badgeClass: string;
  frameClass: string;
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
  isActive: boolean;
  totalCards: number;
  coinCost: number; // 1 KKCoin for Series 1; future series can use 2/3/5 KKCoin
  posterAccent: string;
  posterBg: [string, string];
}

export interface CardItem {
  id: string;
  seriesId: string;
  number: number; // 1..50 (1 = SSR, 50 = Common)
  name: string;
  tier: CardTier;
  element: string;
  power: number;
  palette: [string, string, string];
  symbol: string;
  imageUrl?: string; // Drop in real artwork URL later (e.g. /cards/retro-arcana/001.webp)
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
    frameClass: 'border-2 border-slate-400/70 bg-gradient-to-br from-slate-800 to-slate-900',
    borderColor: '#94a3b8',
    accentColor: '#cbd5e1',
    glowColor: 'rgba(148, 163, 184, 0.35)',
    salvageCoins: 0, // 4 duplikat Common ditukar di tombol tukar batch
    points: 10,
  },
  uncommon: {
    id: 'uncommon',
    code: 'U',
    label: 'Uncommon',
    chancePercent: 30,
    countInSeries: 14,
    badgeClass: 'bg-emerald-600/30 text-emerald-200 border-emerald-400/50',
    frameClass: 'border-2 border-emerald-400/80 bg-gradient-to-br from-emerald-950 to-slate-900',
    borderColor: '#34d399',
    accentColor: '#6ee7b7',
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
    frameClass: 'border-2 border-sky-400 bg-gradient-to-br from-sky-950 via-slate-900 to-indigo-950',
    borderColor: '#38bdf8',
    accentColor: '#7dd3fc',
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
    frameClass:
      'border-2 border-amber-300 bg-gradient-to-br from-amber-900/90 via-stone-950 to-yellow-700/70 shadow-[0_0_24px_rgba(251,191,36,0.45)]',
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
    frameClass:
      'border-2 border-cyan-200 bg-gradient-to-br from-cyan-950 via-fuchsia-950 to-amber-950 shadow-[0_0_32px_rgba(232,121,249,0.7)] ring-2 ring-yellow-200/60',
    borderColor: '#67e8f9',
    accentColor: '#fde047',
    glowColor: 'rgba(232, 121, 249, 0.85)',
    salvageCoins: 10,
    points: 500,
  },
};

export const SERIES_LIST: CardSeriesInfo[] = [
  {
    id: 'retro-arcana',
    code: 'RA1',
    name: 'Retro Arcana',
    subtitle: 'PART 1 • 50 KARTU',
    description: 'Seri perdana 50 kartu placeholder acak (22 C, 14 U, 9 R, 4 SS, 1 SSR).',
    isActive: true,
    totalCards: 50,
    coinCost: 1,
    posterAccent: '#facc15',
    posterBg: ['#1e1b4b', '#be123c'],
  },
];

// Deterministic random placeholder cards (50 cards: 1 SSR, 4 SS, 9 R, 14 U, 22 C)
const ELEMENTS = ['API', 'AIR', 'PETIR', 'ANGIN', 'TANAH', 'CAHAYA', 'BAYANGAN', 'BINTANG'];
const SYMBOLS = ['★', '◆', '▲', '●', '✦', '❖', '⬟', '✹', '◈', '☾'];
const PALETTES: [string, string, string][] = [
  ['#ef4444', '#7f1d1d', '#fde047'],
  ['#3b82f6', '#1e3a8a', '#7dd3fc'],
  ['#10b981', '#064e3b', '#a7f3d0'],
  ['#f59e0b', '#78350f', '#fef08a'],
  ['#a855f7', '#581c87', '#f0abfc'],
  ['#ec4899', '#831843', '#fbcfe8'],
  ['#06b6d4', '#164e63', '#cffafe'],
  ['#6366f1', '#312e81', '#c7d2fe'],
];

const ADJECTIVES = [
  'Ksatria', 'Naga', 'Penyihir', 'Golem', 'Burung', 'Kucing', 'Serigala', 'Pendekar', 'Robot', 'Roh',
];
const NOUNS = [
  'Bara', 'Gelombang', 'Awan', 'Kilat', 'Rimba', 'Surya', 'Bulan', 'Kristal', 'Gema', 'Baja',
];

function buildRetroArcanaCards(): CardItem[] {
  const items: CardItem[] = [];
  for (let num = 1; num <= 50; num += 1) {
    let tier: CardTier;
    let powerBase: number;
    if (num === 1) {
      tier = 'ssr';
      powerBase = 9900;
    } else if (num <= 5) {
      tier = 'ss';
      powerBase = 7600 + (6 - num) * 320;
    } else if (num <= 14) {
      tier = 'rare';
      powerBase = 4800 + (15 - num) * 210;
    } else if (num <= 28) {
      tier = 'uncommon';
      powerBase = 2400 + (29 - num) * 120;
    } else {
      tier = 'common';
      powerBase = 800 + (51 - num) * 55;
    }

    const padded = String(num).padStart(3, '0');
    const adj = ADJECTIVES[(num * 7) % ADJECTIVES.length];
    const noun = NOUNS[(num * 11 + 3) % NOUNS.length];
    const element = ELEMENTS[(num * 5) % ELEMENTS.length];
    const symbol = SYMBOLS[(num * 3) % SYMBOLS.length];
    const palette =
      tier === 'ssr'
        ? (['#06b6d4', '#4c1d95', '#fde047'] as [string, string, string])
        : tier === 'ss'
          ? (['#f59e0b', '#78350f', '#fef08a'] as [string, string, string])
          : PALETTES[num % PALETTES.length];

    items.push({
      id: `ra1-${padded}`,
      seriesId: 'retro-arcana',
      number: num,
      name:
        tier === 'ssr'
          ? 'Raja Arcana Emas'
          : tier === 'ss'
            ? `${adj} Agung ${noun}`
            : `${adj} ${noun} #${padded}`,
      tier,
      element,
      power: powerBase,
      palette,
      symbol,
    });
  }
  return items;
}

export const RETRO_ARCANA_CARDS: CardItem[] = buildRetroArcanaCards();

export function getCardsBySeries(seriesId: string): CardItem[] {
  if (seriesId === 'retro-arcana') return RETRO_ARCANA_CARDS;
  return [];
}

export function formatCardCode(card: CardItem): string {
  const series = SERIES_LIST.find((s) => s.id === card.seriesId);
  const code = series?.code ?? 'CRD';
  return `${CARD_TIER_CONFIG[card.tier].code} • ${code}-${String(card.number).padStart(3, '0')}/050`;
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
