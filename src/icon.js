// Ícone desenhado em código (sem arquivos de imagem): cabo + chicote em curva.
// drawIcon é JavaScript puro (usado também pelo script de build, sem Electron).

// Desenho em coordenadas de uma grade 32x32: cabo para cima à esquerda, chicote em arco, faísca na ponta.
function iconShape() {
  const pts = []; // [x, y, raio, parte]
  // cabo
  for (let t = 0; t <= 1; t += 0.02) pts.push([7.5 + t * 3.5, 26.5 - t * 8.5, 2.1, 'handle']);
  // chicote: Bézier cúbica a partir da ponta do cabo, afinando
  const P = [[11, 18], [12.5, 5.5], [28, 3.5], [25.5, 16.5]];
  for (let t = 0; t <= 1.0001; t += 0.005) {
    const u = 1 - t;
    const x = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
    const y = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
    pts.push([x, y, 1.45 - t * 1.05, 'lash', t]);
  }
  return pts;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Retorna um buffer RGBA (size x size).
//  mono: preto com transparência (template da barra de menus do macOS)
//  bg:   fundo quadrado arredondado (ícone do app)
function drawIcon(size, { mono = false, bg = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size / 32;
  const pts = iconShape();
  const spark = [26.6, 19.2];

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const gx = (px + 0.5) / s, gy = (py + 0.5) / s; // coordenada na grade 32
      let r = 0, g = 0, b = 0, a = 0;
      const over = (cr, cg, cb, ca) => { // composição "por cima"
        const na = ca + a * (1 - ca);
        if (na <= 0) return;
        r = (cr * ca + r * a * (1 - ca)) / na; g = (cg * ca + g * a * (1 - ca)) / na; b = (cb * ca + b * a * (1 - ca)) / na; a = na;
      };

      if (bg) {
        // quadrado arredondado com gradiente vertical
        const m = 1.5, rad = 7;
        const qx = Math.max(Math.abs(gx - 16) - (16 - m - rad), 0), qy = Math.max(Math.abs(gy - 16) - (16 - m - rad), 0);
        const d = Math.hypot(qx, qy) - rad;
        const k = gy / 32;
        over(58 - k * 28, 40 - k * 20, 30 - k * 14, clamp01(-d * s + 0.5));
      }

      // chicote
      let best = 1e9, part = null, lt = 0;
      for (const p of pts) {
        const d = Math.hypot(gx - p[0], gy - p[1]) - p[2];
        if (d < best) { best = d; part = p[3]; lt = p[4] || 0; }
      }
      const cov = clamp01(-best * s + 0.5);
      if (cov > 0) {
        if (mono) over(0, 0, 0, cov);
        else if (part === 'handle') over(bg ? 120 : 70, bg ? 72 : 40, bg ? 36 : 20, cov);
        else over(232 - lt * 40, 168 - lt * 50, 95 - lt * 30, cov);
      }

      // faísca (estrela de 4 pontas)
      if (!mono) {
        const dx = Math.abs(gx - spark[0]), dy = Math.abs(gy - spark[1]);
        const star = Math.min(dx / 3.4 + dy / 0.8, dx / 0.8 + dy / 3.4);
        const sc = clamp01((1 - star) * 3.4 * s * 0.5 + 0.5);
        if (sc > 0) over(255, 214, 90, sc);
      }

      const i = (py * size + px) * 4;
      buf[i] = Math.round(r); buf[i + 1] = Math.round(g); buf[i + 2] = Math.round(b); buf[i + 3] = Math.round(a * 255);
    }
  }
  return buf;
}

function rgbaToBgra(buf) {
  const out = Buffer.from(buf);
  for (let i = 0; i < out.length; i += 4) { out[i] = buf[i + 2]; out[i + 2] = buf[i]; }
  return out;
}

// nativeImage do Electron (só dentro do app)
function makeIcon(size, opts = {}) {
  const { nativeImage } = require('electron');
  const scale = opts.scaleFactor || 1;
  const px = Math.round(size * scale);
  const img = nativeImage.createFromBitmap(rgbaToBgra(drawIcon(px, opts)), { width: px, height: px, scaleFactor: scale });
  if (opts.mono) img.setTemplateImage(true);
  return img;
}

// Ícone da bandeja adequado a cada sistema
function makeTrayIcon() {
  if (process.platform === 'darwin') return makeIcon(18, { mono: true, scaleFactor: 2 }); // barra de menus
  if (process.platform === 'linux') return makeIcon(24);
  return makeIcon(32);
}

module.exports = { drawIcon, makeIcon, makeTrayIcon };
