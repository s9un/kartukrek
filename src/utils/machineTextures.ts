import * as THREE from 'three';
import { CARD_TIER_CONFIG, type CardItem, type CardSeriesInfo } from '../data/cards';

export function createPosterTexture(series: CardSeriesInfo): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich retro arcade poster gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, series.posterBg[0]);
    bg.addColorStop(0.55, '#3b0764');
    bg.addColorStop(1, series.posterBg[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Classic diagonal sunburst rays
    ctx.save();
    ctx.translate(w / 2, h * 0.44);
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-42, -520);
      ctx.lineTo(42, -520);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Outer white/gold poster border
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Top banner ribbon
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(36, 40, w - 72, 62);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 40, w - 72, 62);
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 30px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KARTUKREK VENDING', w / 2, 72);

    // Decorative fanned cards centerpiece
    const cards: [number, number, number, string, string][] = [
      [-115, 290, -0.28, '#10b981', 'U'],
      [-55, 275, -0.14, '#38bdf8', 'R'],
      [115, 290, 0.28, '#94a3b8', 'C'],
      [55, 275, 0.14, '#fbbf24', 'SS'],
      [0, 265, 0, '#e879f9', 'SSR'],
    ];
    cards.forEach(([ox, cy, rot, col, label]) => {
      ctx.save();
      ctx.translate(w / 2 + ox, cy);
      ctx.rotate(rot);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-58, -82, 116, 164);
      ctx.fillStyle = col;
      ctx.fillRect(-52, -76, 104, 152);
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      ctx.fillRect(-44, -64, 88, 108);
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 44px "Fredoka", sans-serif';
      ctx.fillText(label === 'SSR' ? '★' : '◆', 0, -10);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(label, 0, 56);
      ctx.restore();
    });

    // Big Series Title
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#fde047';
    ctx.font = '700 58px "Fredoka", sans-serif';
    ctx.fillText(series.name.toUpperCase(), w / 2, 470);
    ctx.restore();

    // Subtitle badge
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(72, 514, w - 144, 46);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(72, 514, w - 144, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(series.subtitle, w / 2, 538);

    // Bottom corner seal
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(42, 576, w - 84, 34);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`KODE ${series.code} • ${series.coinCost} KKCOIN • 5× KREK`, w / 2, 594);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createInstructionTexture(): THREE.CanvasTexture {
  const w = 768;
  const h = 280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Classic KartuKrek gray/white instruction sticker
    ctx.fillStyle = '#52525b';
    ctx.fillRect(0, 0, w, h);

    // Red top label stripe
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 30px "Fredoka", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('CARA MAIN KARTUKREK', 26, 30);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('1 KOIN • 5× KREK', w - 26, 30);

    // Three white step boxes
    const steps: [string, string, string][] = [
      ['1', 'MASUKKAN KKCOIN', 'Tap slot koin'],
      ['2', 'PUTAR KNOB 5×', 'Bunyi KREK 5 kali'],
      ['3', 'AMBIL KARTU', 'Tap kartu yang keluar'],
    ];
    const boxW = 224;
    const gap = 20;
    const startX = (w - (boxW * 3 + gap * 2)) / 2;

    steps.forEach(([num, title, desc], idx) => {
      const x = startX + idx * (boxW + gap);
      const y = 78;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x, y, boxW, 174);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, boxW, 174);

      // Step circle
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(x + boxW / 2, y + 48, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 32px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(num, x + boxW / 2, y + 49);

      // Step title & desc
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(title, x + boxW / 2, y + 112);

      ctx.fillStyle = '#475569';
      ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(desc, x + boxW / 2, y + 144);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createKnobArrowTexture(): THREE.CanvasTexture {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, size, size);

    // Subtle inner rim
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    // Bold black clockwise curved arrow (matching real KartuKrek white knob!)
    const start = Math.PI * 0.9;
    const end = Math.PI * 0.12;
    const r = 68;
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 22;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, end, false);
    ctx.stroke();

    // Arrowhead at `end` angle pointing clockwise
    const tipX = cx + Math.cos(end) * r;
    const tipY = cy + Math.sin(end) * r;
    const angle = end + Math.PI / 2;
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(angle);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(28, 18);
    ctx.lineTo(-28, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createCoinPlateLabelTexture(coinCost: number): THREE.CanvasTexture {
  const w = 160;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 54px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(coinCost), w / 2, 56);

    ctx.fillStyle = '#dc2626';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KKCOIN', w / 2, 102);

    ctx.fillStyle = '#475569';
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('5× KREK', w / 2, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCardFaceTexture(card: CardItem | null): THREE.CanvasTexture {
  const w = 256;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (!card) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, w - 16, h - 16);
    } else {
      const cfg = CARD_TIER_CONFIG[card.tier];
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, card.palette[0]);
      grad.addColorStop(0.6, card.palette[1]);
      grad.addColorStop(1, '#09090b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = cfg.borderColor;
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(24, 24, w - 48, 38);
      ctx.fillStyle = cfg.accentColor;
      ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.code, 34, 43);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`PWR ${card.power}`, w - 34, 43);

      ctx.fillStyle = '#fef08a';
      ctx.font = '800 108px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(card.symbol, w / 2, h * 0.48);

      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(24, h - 86, w - 48, 58);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Fredoka", sans-serif';
      ctx.fillText(card.name.slice(0, 18), w / 2, h - 57);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
