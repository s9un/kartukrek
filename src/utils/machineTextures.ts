import * as THREE from 'three';
import {
  CARD_TIER_CONFIG,
  formatCardSerial,
  getCardLore,
  type CardItem,
  type CardSeriesInfo,
} from '../data/cards';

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

export function createInstructionTexture(coinCost = 1): THREE.CanvasTexture {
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
    ctx.fillText(`${coinCost} KKCOIN • 5× KREK`, w - 26, 30);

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
      // Outer gradient border (rainbow prism for SSR!)
      const outer = ctx.createLinearGradient(0, 0, w, h);
      if (card.tier === 'ssr') {
        outer.addColorStop(0, '#facc15');
        outer.addColorStop(0.25, '#ef4444');
        outer.addColorStop(0.5, '#d946ef');
        outer.addColorStop(0.75, '#38bdf8');
        outer.addColorStop(1, '#34d399');
      } else {
        outer.addColorStop(0, cfg.accentColor);
        outer.addColorStop(1, cfg.borderColor);
      }
      ctx.fillStyle = outer;
      ctx.fillRect(0, 0, w, h);

      // Design B (Super Battle) with slanted black ribbon top-left
      // Top-left slanted black banner: CHARACTER NAME (full width space!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(176, 12);
      ctx.lineTo(190, 40);
      ctx.lineTo(0, 40);
      ctx.closePath();
      ctx.fillStyle = '#09090b';
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = cfg.accentColor;
      ctx.fillRect(0, 38, 189, 3);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 13px "Fredoka", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.name.toUpperCase(), 14, 26, 158);

      // Top-right tier badge
      ctx.fillStyle = '#09090b';
      ctx.fillRect(w - 58, 12, 46, 28);
      ctx.fillStyle = cfg.codeColor;
      ctx.font = '800 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.code, w - 35, 26);

      // Center artwork box
      const grad = ctx.createLinearGradient(12, 48, w - 12, h - 52);
      grad.addColorStop(0, card.palette[0]);
      grad.addColorStop(0.65, card.palette[1]);
      grad.addColorStop(1, '#111827');
      ctx.fillStyle = grad;
      ctx.fillRect(12, 48, w - 24, h - 100);
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 48, w - 24, h - 100);

      // Dummy mecha symbol
      ctx.fillStyle = cfg.accentColor;
      ctx.font = '800 96px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(card.symbol, w / 2, h * 0.49);

      // Bottom bar: Rounded dark plate [AEGIS PRIME] left, [AP1 • 050] right
      const bx = 12;
      const by = h - 46;
      const bw = w - 24;
      const bh = 34;
      const br = 7;

      const drawRoundedRect = () => {
        ctx.beginPath();
        ctx.moveTo(bx + br, by);
        ctx.lineTo(bx + bw - br, by);
        ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + br);
        ctx.lineTo(bx + bw, by + bh - br);
        ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - br, by + bh);
        ctx.lineTo(bx + br, by + bh);
        ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - br);
        ctx.lineTo(bx, by + br);
        ctx.quadraticCurveTo(bx, by, bx + br, by);
        ctx.closePath();
      };

      const plateGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      plateGrad.addColorStop(0, '#171923');
      plateGrad.addColorStop(1, '#050507');
      drawRoundedRect();
      ctx.fillStyle = plateGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Top tier accent line inside rounded plate
      ctx.save();
      drawRoundedRect();
      ctx.clip();
      ctx.fillStyle = cfg.accentColor;
      ctx.fillRect(bx, by, bw, 3);
      ctx.restore();

      const makeRainbow = (x0: number, x1: number) => {
        const g = ctx.createLinearGradient(x0, 0, x1, 0);
        g.addColorStop(0, '#fde047');
        g.addColorStop(0.32, '#fb7185');
        g.addColorStop(0.55, '#e879f9');
        g.addColorStop(0.78, '#38bdf8');
        g.addColorStop(1, '#6ee7b7');
        return g;
      };

      // Re-draw SSR badge text with rainbow gradient
      if (card.tier === 'ssr') {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(w - 58, 12, 46, 28);
        ctx.fillStyle = makeRainbow(w - 54, w - 16);
        ctx.font = '800 15px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cfg.code, w - 35, 26);
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 14px "Fredoka", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('AEGIS PRIME', 20, h - 29);

      ctx.fillStyle = card.tier === 'ssr' ? makeRainbow(w - 102, w - 18) : cfg.accentColor;
      ctx.font = '800 12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`AP1 • ${String(card.number).padStart(3, '0')}`, w - 18, h - 29);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCardBackTexture(seriesName: string, card?: CardItem | null): THREE.CanvasTexture {
  const w = 256;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Classic retro crimson-navy Carddass back pattern
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#991b1b');
    bg.addColorStop(0.5, '#7f1d1d');
    bg.addColorStop(1, '#450a0a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric lattice grid
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.14)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= w; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Outer white & gold frame
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Center diamond crest (shifted up slightly when showing lore)
    const crestY = card ? h * 0.34 : h / 2;
    ctx.save();
    ctx.translate(w / 2, crestY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-46, -46, 92, 92);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(-46, -46, 92, 92);
    ctx.restore();

    // Brand text
    ctx.fillStyle = '#fde047';
    ctx.font = '800 24px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KARTU', w / 2, crestY - 11);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('KREK', w / 2, crestY + 13);

    if (card) {
      // Lore / flavor text panel on card back
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(28, 198, w - 56, 104);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(28, 198, w - 56, 104);

      ctx.fillStyle = '#fde68a';
      ctx.font = '800 10px monospace';
      ctx.fillText(`${formatCardSerial(card)} • ${card.element}`, w / 2, 214);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
      const words = getCardLore(card).split(' ');
      const lines: string[] = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > w - 76 && line) {
          lines.push(line);
          line = word;
          if (lines.length === 4) break;
        } else {
          line = test;
        }
      }
      if (line && lines.length < 4) lines.push(line);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, w / 2, 235 + idx * 15);
      });
    }

    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(seriesName.toUpperCase(), w / 2, h - 34);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
