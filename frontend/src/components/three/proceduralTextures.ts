import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function configureTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function getBuildingFacadeTexture(
  paletteKey: string,
  baseColor: string,
  glassColor: string,
  mullionColor: string,
  night: boolean,
  cols = 6,
  rows = 12
): THREE.CanvasTexture {
  const key = `facade:${paletteKey}:${night ? 'n' : 'd'}:${cols}x${rows}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  const cellW = w / cols;
  const cellH = h / rows;
  let seed = paletteKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 7);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    // Spandrel horizontal band
    ctx.fillStyle = mullionColor;
    ctx.fillRect(0, r * cellH, w, Math.max(4, cellH * 0.2));

    for (let c = 0; c < cols; c++) {
      const x = c * cellW + 3;
      const y = r * cellH + Math.max(5, cellH * 0.22);
      const ww = cellW - 6;
      const hh = cellH * 0.7;
      const litChance = rand();

      if (night && litChance > 0.45) {
        const warm = rand() > 0.35;
        ctx.fillStyle = warm ? '#FDE68A' : '#7DD3FC';
        ctx.globalAlpha = 0.55 + rand() * 0.4;
      } else if (!night && litChance > 0.72) {
        ctx.fillStyle = '#E0F2FE';
        ctx.globalAlpha = 0.85;
      } else {
        ctx.fillStyle = glassColor;
        ctx.globalAlpha = night ? 0.55 : 0.9;
      }
      ctx.fillRect(x, y, ww, hh);
      ctx.globalAlpha = 1;

      // Subtle diagonal sky reflection on glass
      if (!night) {
        const grad = ctx.createLinearGradient(x, y, x + ww, y + hh);
        grad.addColorStop(0, 'rgba(255,255,255,0.22)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.03)');
        grad.addColorStop(1, 'rgba(15,23,42,0.12)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, ww, hh);
      }
    }
  }

  const tex = configureTexture(canvas, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function getAsphaltTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const key = `asphalt:${repeatX}x${repeatY}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#232A35';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = 26 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = configureTexture(canvas, repeatX, repeatY, true);
  textureCache.set(key, tex);
  return tex;
}


export function getMarbleFloorTexture(variant: 'light' | 'dark'): THREE.CanvasTexture {
  const key = `marble:${variant}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = variant === 'dark' ? '#121926' : '#F4F7FB';
  ctx.fillRect(0, 0, size, size);

  // Subtle tile grid
  const step = 128;
  ctx.strokeStyle = variant === 'dark' ? 'rgba(212, 175, 55, 0.28)' : 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Subtle marble veins
  ctx.strokeStyle = variant === 'dark' ? 'rgba(148, 163, 184, 0.08)' : 'rgba(100, 116, 139, 0.1)';
  ctx.lineWidth = 1.6;
  for (let v = 0; v < 14; v++) {
    ctx.beginPath();
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.3) * 110;
      y += (Math.random() - 0.3) * 80;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const repeat = variant === 'dark' ? 4 : 3;
  const tex = configureTexture(canvas, repeat, repeat, true);
  textureCache.set(key, tex);
  return tex;
}

export function getDashboardScreenTexture(title: string, accent: string, style: 'bars' | 'command' | 'brand'): THREE.CanvasTexture {
  const key = `screen:${title}:${accent}:${style}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#071426');
  grad.addColorStop(1, '#0F2744');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Border glow
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  if (style === 'brand') {
    ctx.fillStyle = accent;
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ANH TUẤN AUTO', w / 2, h / 2 - 12);
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('DẪN ĐẦU HÀNH TRÌNH · KIẾN TẠO TƯƠNG LAI', w / 2, h / 2 + 28);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 130, h / 2 + 48);
    ctx.lineTo(w / 2 + 130, h / 2 + 48);
    ctx.stroke();
  } else if (style === 'bars') {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(title, 26, 38);

    const bars = [0.42, 0.65, 0.55, 0.82, 0.71, 0.94, 0.78, 0.88];
    const barW = 36;
    bars.forEach((val, idx) => {
      const bh = val * 145;
      const bx = 34 + idx * 56;
      const by = 220 - bh;
      const bGrad = ctx.createLinearGradient(bx, by, bx, 220);
      bGrad.addColorStop(0, accent);
      bGrad.addColorStop(1, '#0EA5E9');
      ctx.fillStyle = bGrad;
      ctx.fillRect(bx, by, barW, bh);
    });

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 220);
    ctx.lineTo(486, 220);
    ctx.stroke();
  } else {
    ctx.fillStyle = accent;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(title, 26, 36);

    // Three telemetry panels
    const panelColors = ['#22D3EE', '#34D399', '#FBBF24'];
    panelColors.forEach((col, i) => {
      const px = 26 + i * 158;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.fillRect(px, 56, 144, 174);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.strokeRect(px, 56, 144, 174);

      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const lx = px + 14 + s * 22;
        const ly = 195 - ((Math.sin(s * 1.4 + i) * 0.5 + 0.5) * 85 + 15);
        if (s === 0) ctx.moveTo(lx, ly);
        else ctx.lineTo(lx, ly);
      }
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(['98.5%', '52 XE', '16 AI'][i], px + 18, 96);
    });
  }

  const tex = configureTexture(canvas, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function getStonePavingTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const key = `paving:${repeatX}x${repeatY}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const shade = 205 + ((r * 7 + c * 13) % 24);
      ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }
  const tex = configureTexture(canvas, repeatX, repeatY, true);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates vibrant Times Square / Manhattan style illuminated LED billboards.
 */
export function getBillboardTexture(
  headline: string,
  subline: string,
  bgFrom: string,
  bgTo: string,
  accent: string
): THREE.CanvasTexture {
  const key = `billboard:${headline}:${subline}:${bgFrom}:${bgTo}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, bgFrom);
  grad.addColorStop(1, bgTo);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal light streaks
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w * 0.45, 0);
  ctx.lineTo(w * 0.65, 0);
  ctx.lineTo(w * 0.2, h);
  ctx.closePath();
  ctx.fill();

  // Glowing frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = accent;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(headline, w / 2, h / 2 - 10);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(subline, w / 2, h / 2 + 38);

  const tex = configureTexture(canvas, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}
