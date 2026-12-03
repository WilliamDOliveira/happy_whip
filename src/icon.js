const { nativeImage } = require('electron');

// Ícone desenhado em código (sem arquivos de imagem): cabo + chicote em curva.
function makeIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size / 32;
  const pts = [];
  for (let t = 0; t <= 1.0001; t += 0.01) {
    // curva em S saindo do cabo (canto inferior esquerdo)
    const x = 6 + t * 22;
    const y = 26 - t * 20 + Math.sin(t * Math.PI * 1.6) * 7;
    pts.push([x * s, y * s, t]);
  }
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let best = 1e9, bt = 0;
      for (const [x, y, t] of pts) {
        const d = Math.hypot(px + 0.5 - x, py + 0.5 - y);
        if (d < best) { best = d; bt = t; }
      }
      const width = (bt < 0.22 ? 3.4 : 2.6 - bt * 1.8) * s;
      const a = Math.max(0, Math.min(1, width - best + 0.5));
      if (a <= 0) continue;
      const i = (py * size + px) * 4;
      const handle = bt < 0.22;
      const r = handle ? 60 : 200 - bt * 40, g = handle ? 34 : 130 - bt * 40, b = handle ? 18 : 60;
      buf[i] = b; buf[i + 1] = g; buf[i + 2] = r; buf[i + 3] = Math.round(a * 255); // BGRA
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}

module.exports = { makeIcon };
