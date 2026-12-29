import {
  CARD_TIER_CONFIG,
  formatCardSerial,
  getCardLore,
  SERIES_LIST,
  type CardItem,
} from '../data/cards';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

export async function generateSharePosterDataUrl(
  card: CardItem,
  username?: string | null
): Promise<string> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const cfg = CARD_TIER_CONFIG[card.tier];
  const series = SERIES_LIST.find((s) => s.id === card.seriesId) ?? SERIES_LIST[0];
  const serial = formatCardSerial(card);

  // Backdrop gradient
  const bg = ctx.createRadialGradient(W / 2, H * 0.44, 80, W / 2, H * 0.44, H * 0.72);
  bg.addColorStop(0, card.tier === 'ssr' ? '#3b0764' : card.tier === 'ss' ? '#451a03' : '#2a0f14');
  bg.addColorStop(0.55, '#12070a');
  bg.addColorStop(1, '#050305');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle diagonal light rays
  ctx.save();
  ctx.translate(W / 2, H * 0.44);
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-90, -1200);
    ctx.lineTo(90, -1200);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Header brand + 1st Edition seal
  ctx.fillStyle = '#fde047';
  ctx.font = '800 54px "Fredoka", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KARTUKREK', W / 2, 130);

  roundRectPath(ctx, W / 2 - 150, 180, 300, 48, 24);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('1ST EDITION • AP1', W / 2, 205);

  // Card frame (Design B rounded bottom plate)
  const cw = 760;
  const ch = 1064;
  const cx = (W - cw) / 2;
  const cy = 285;

  ctx.save();
  roundRectPath(ctx, cx, cy, cw, ch, 30);
  const frameGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
  if (card.tier === 'ssr') {
    frameGrad.addColorStop(0, '#facc15');
    frameGrad.addColorStop(0.25, '#ef4444');
    frameGrad.addColorStop(0.5, '#d946ef');
    frameGrad.addColorStop(0.75, '#38bdf8');
    frameGrad.addColorStop(1, '#34d399');
  } else {
    frameGrad.addColorStop(0, cfg.accentColor);
    frameGrad.addColorStop(1, cfg.borderColor);
  }
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#050507';
  ctx.stroke();
  ctx.clip();

  // Inner highlight rim
  roundRectPath(ctx, cx + 6, cy + 6, cw - 12, ch - 12, 24);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top-left slanted black ribbon (CHARACTER NAME)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy + 24);
  ctx.lineTo(cx + 545, cy + 24);
  ctx.lineTo(cx + 510, cy + 100);
  ctx.lineTo(cx, cy + 100);
  ctx.closePath();
  ctx.fillStyle = '#09090b';
  ctx.fill();
  ctx.fillStyle = cfg.accentColor;
  ctx.fillRect(cx, cy + 95, 514, 5);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'italic 900 33px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(card.name.toUpperCase(), cx + 28, cy + 62, 468);
  ctx.restore();

  // Top-right tier badge
  const makeRainbow = (x0: number, x1: number) => {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#fde047');
    g.addColorStop(0.32, '#fb7185');
    g.addColorStop(0.55, '#e879f9');
    g.addColorStop(0.78, '#38bdf8');
    g.addColorStop(1, '#6ee7b7');
    return g;
  };
  roundRectPath(ctx, cx + cw - 160, cy + 28, 134, 68, 10);
  ctx.fillStyle = '#050507';
  ctx.fill();
  ctx.strokeStyle = cfg.borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = card.tier === 'ssr' ? makeRainbow(cx + cw - 150, cx + cw - 36) : cfg.codeColor;
  ctx.font = '900 38px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.code, cx + cw - 93, cy + 63);

  // Artwork window
  const ax = cx + 22;
  const ay = cy + 122;
  const aw = cw - 44;
  const ah = ch - 252;
  ctx.fillStyle = '#020617';
  ctx.fillRect(ax, ay, aw, ah);
  if (card.imageUrl) {
    const art = await loadImage(card.imageUrl);
    if (art) {
      // Cover crop
      const scale = Math.max(aw / art.width, ah / art.height);
      const sw = aw / scale;
      const sh = ah / scale;
      ctx.drawImage(art, (art.width - sw) / 2, (art.height - sh) / 2, sw, sh, ax, ay, aw, ah);
    }
  }
  ctx.strokeStyle = '#050507';
  ctx.lineWidth = 6;
  ctx.strokeRect(ax, ay, aw, ah);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ax + 4, ay + 4, aw - 8, ah - 8);

  // Rounded dark bottom plate
  const bx = cx + 22;
  const by = cy + ch - 110;
  const bw = cw - 44;
  const bh = 88;
  roundRectPath(ctx, bx, by, bw, bh, 18);
  ctx.fillStyle = '#0b0d14';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.save();
  roundRectPath(ctx, bx, by, bw, bh, 18);
  ctx.clip();
  ctx.fillStyle = cfg.accentColor;
  ctx.fillRect(bx, by, bw, 6);
  ctx.restore();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'italic 900 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(series.name.toUpperCase(), bx + 28, by + 46);

  ctx.fillStyle = card.tier === 'ssr' ? makeRainbow(bx + bw - 260, bx + bw - 28) : cfg.accentColor;
  ctx.font = '900 32px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(serial, bx + bw - 28, by + 46);

  ctx.restore();

  // Lore text below card
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '500 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const loreLines = wrapTextLines(ctx, getCardLore(card), 820, 3);
  loreLines.forEach((ln, i) => {
    ctx.fillText(ln, W / 2, 1440 + i * 42);
  });

  // Rarity & Element pill
  roundRectPath(ctx, W / 2 - 220, 1595, 440, 56, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.fillText(`${cfg.label.toUpperCase()} • ${card.element} • PWR ${card.power}`, W / 2, 1624);

  // Watermark footer
  const owner = username ? `@${username}` : 'Kolektor Tamu';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(owner, W / 2, 1755);

  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('kartukrek.web.id', W / 2, 1808);

  return canvas.toDataURL('image/png');
}

export interface LeaderboardPosterEntry {
  username: string;
  unique_cards: number;
  total_pulls: number;
  ssr_count: number;
}

export async function generateLeaderboardPosterDataUrl(
  rows: LeaderboardPosterEntry[],
  seriesCode: string,
  totalCards: number,
  currentUsername?: string | null
): Promise<string> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2a0b12');
  bg.addColorStop(0.5, '#14080b');
  bg.addColorStop(1, '#050305');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde047';
  ctx.font = '800 58px "Fredoka", system-ui, sans-serif';
  ctx.fillText('KARTUKREK', W / 2, 130);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText(`TOP KOLEKTOR ${seriesCode}`, W / 2, 215);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(`Berdasarkan koleksi unik (maks ${totalCards} kartu)`, W / 2, 270);

  const top = rows.slice(0, 10);
  const startY = 340;
  const rowH = 124;

  top.forEach((row, idx) => {
    const rank = idx + 1;
    const y = startY + idx * rowH;
    const isMe = Boolean(currentUsername && row.username === currentUsername);

    roundRectPath(ctx, 72, y, W - 144, 106, 22);
    ctx.fillStyle = isMe ? 'rgba(245, 158, 11, 0.22)' : 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = isMe ? '#fbbf24' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = isMe ? 3 : 2;
    ctx.stroke();

    // Rank badge
    roundRectPath(ctx, 96, y + 20, 66, 66, 16);
    ctx.fillStyle =
      rank === 1 ? '#fbbf24' : rank === 2 ? '#cbd5e1' : rank === 3 ? '#b45309' : 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.fillStyle = rank <= 2 ? '#0f172a' : '#f8fafc';
    ctx.font = '900 32px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`#${rank}`, 129, y + 54);

    // Username & meta
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText(`@${row.username}`, 188, y + 40, 560);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(`${row.total_pulls}× putar • SSR: ${row.ssr_count}`, 188, y + 76);

    // Unique card score
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 36px ui-monospace, monospace';
    ctx.fillText(`${row.unique_cards}/${totalCards}`, W - 104, y + 54);
  });

  // Watermark footer
  ctx.textAlign = 'center';
  if (currentUsername) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText(`@${currentUsername}`, W / 2, 1745);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('kartukrek.web.id', W / 2, 1805);

  return canvas.toDataURL('image/png');
}
