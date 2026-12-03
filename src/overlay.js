/* Happy Whip — overlay: física de corda (Verlet), renderização e efeitos. */
(function () {
  'use strict';

  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ------------------------------------------------------------ tipos de chicote
  const TYPES = {
    classic:  { length: 330, segments: 28, width: 8,  tip: 1.3, handle: 4, stiff: 0.03, damping: 0.992, gravity: 1,
                render: 'leather', colors: ['#5a3519', '#a0682f', '#c9965a'], handleColor: '#2b1a0e',
                spark: ['#fff6c2', '#ffd35c', '#ff9d2e'], emojis: ['💥', '🤠', '💨', '🐎', '⏩'] },
    cowboy:   { length: 520, segments: 38, width: 9,  tip: 1.1, handle: 5, stiff: 0.02, damping: 0.993, gravity: 1,
                render: 'leather', colors: ['#1c1714', '#3d3129', '#5b4a3d'], handleColor: '#0f0c0a',
                spark: ['#ffffff', '#ffe9a8', '#ffc14d'], emojis: ['💥', '🐂', '🌵', '💨', '🚀'] },
    fire:     { length: 340, segments: 28, width: 8,  tip: 2,   handle: 4, stiff: 0.03, damping: 0.99,  gravity: 0.8,
                render: 'fire', colors: ['#7a1600', '#ff5a00', '#ffd04a'], handleColor: '#2a0d05',
                spark: ['#fff3b0', '#ffb300', '#ff4d00'], emojis: ['🔥', '💥', '🌶️', '☄️', '🚒'] },
    electric: { length: 340, segments: 28, width: 6,  tip: 1.6, handle: 4, stiff: 0.03, damping: 0.99,  gravity: 0.9,
                render: 'electric', colors: ['#0a3d66', '#22d3ff', '#e6fbff'], handleColor: '#101826',
                spark: ['#ffffff', '#7cf3ff', '#3aa0ff'], emojis: ['⚡', '🤖', '🔋', '💡', '🧠'] },
    rainbow:  { length: 340, segments: 30, width: 8,  tip: 2,   handle: 4, stiff: 0.03, damping: 0.99,  gravity: 0.9,
                render: 'rainbow', colors: ['#fff', '#fff', '#fff'], handleColor: '#3b2b55',
                spark: null, emojis: ['🌈', '🦄', '✨', '💖', '⭐'] },
    chain:    { length: 300, segments: 22, width: 7,  tip: 5,   handle: 4, stiff: 0.0,  damping: 0.985, gravity: 1.5,
                render: 'chain', colors: ['#5b636d', '#a9b2bc', '#e9eef3'], handleColor: '#3a2614',
                spark: ['#ffffff', '#ffe08a', '#ffa640'], emojis: ['⛓️', '⚙️', '🔩', '💥', '🏋️'] },
    ice:      { length: 330, segments: 28, width: 8,  tip: 1.5, handle: 4, stiff: 0.04, damping: 0.99,  gravity: 1,
                render: 'ice', colors: ['#3d86b8', '#9fe2ff', '#ffffff'], handleColor: '#1d3a52',
                spark: ['#ffffff', '#c9f1ff', '#7fd4ff'], emojis: ['❄️', '🧊', '⛄', '🥶', '💎'] },
    usb:      { length: 320, segments: 28, width: 5,  tip: 4.5, handle: 3, stiff: 0.05, damping: 0.99,  gravity: 1,
                render: 'cable', colors: ['#1b1b1f', '#3a3a42', '#6a6a75'], handleColor: '#d9dde3',
                spark: ['#ffffff', '#7cf3ff', '#ffe066'], emojis: ['🔌', '💾', '🤖', '🖥️', '⚡'] }
  };

  // ------------------------------------------------------------ estado
  let cfg = null;
  let origin = { x: 0, y: 0 };
  let cursor = null;          // coordenadas locais da janela
  let frameFrom = null;       // cursor no início do frame (interpolação)
  let cursorVel = { x: 0, y: 0 };
  let lastCursorMsg = 0;
  let rope = null;
  let particles = [];
  let texts = [];
  let rings = [];
  let trail = [];
  let flash = 0;
  let lastCrack = 0, lastLash = -1e9, pendingCrackAt = 0;
  let time = 0;
  let lastPhrase = '';

  // Direção da empunhadura a partir do cursor: para cima, levemente inclinada para a direita.
  const HANDLE_DIR = { x: 0.34, y: -0.94 };

  const SUB = 1 / 240;       // passo fixo da física
  const ITER = 14;            // iterações de restrição

  const type = () => TYPES[cfg && cfg.whip] || TYPES.classic;
  const cursorHere = () => cursor && cursor.x >= 0 && cursor.y >= 0 && cursor.x < W && cursor.y < H;

  // ------------------------------------------------------------ corda
  function buildRope() {
    if (!cursor || !cfg) return;
    const t = type();
    const n = t.segments;
    const seg = (t.length * cfg.lengthScale) / n;
    rope = { n, seg, x: new Float32Array(n + 1), y: new Float32Array(n + 1),
      px: new Float32Array(n + 1), py: new Float32Array(n + 1) };
    for (let i = 0; i <= n; i++) {
      // empunhadura para cima; o resto do chicote começa pendurado e a gravidade ajeita
      const k = Math.min(i, t.handle), rest = Math.max(0, i - t.handle);
      const hx = cursor.x + k * seg * HANDLE_DIR.x + rest * seg * 0.3;
      const hy = cursor.y + k * seg * HANDLE_DIR.y + rest * seg * 0.95;
      rope.x[i] = rope.px[i] = hx; rope.y[i] = rope.py[i] = hy;
    }
    trail = [];
  }

  function simulate(cx, cy) {
    const t = type(), r = rope, n = r.n, seg = r.seg;
    const g = 1900 * cfg.gravity * t.gravity * SUB * SUB;
    const damp = t.damping;
    const x = r.x, y = r.y, px = r.px, py = r.py;

    // âncora no cursor
    px[0] = x[0]; py[0] = y[0];
    x[0] = cx; y[0] = cy;

    // integração de Verlet
    for (let i = 1; i <= n; i++) {
      const vx = (x[i] - px[i]) * damp, vy = (y[i] - py[i]) * damp;
      px[i] = x[i]; py[i] = y[i];
      x[i] += vx; y[i] += vy + g;
    }

    // cabo: tende a apontar para baixo-direita (como se estivesse na mão)
    const hdx = HANDLE_DIR.x, hdy = HANDLE_DIR.y;
    for (let i = 1; i <= t.handle; i++) {
      const tx = cx + hdx * seg * i, ty = cy + hdy * seg * i;
      x[i] += (tx - x[i]) * 0.12; y[i] += (ty - y[i]) * 0.12;
    }

    // rigidez à flexão (cabo rígido, resto flexível)
    for (let i = 0; i < n - 1; i++) {
      const b = i + 2 <= t.handle ? 0.6 : t.stiff;
      if (b <= 0) continue;
      const tx = 2 * x[i + 1] - x[i], ty = 2 * y[i + 1] - y[i];
      x[i + 2] += (tx - x[i + 2]) * b;
      y[i + 2] += (ty - y[i + 2]) * b;
    }

    // restrições de distância
    for (let k = 0; k < ITER; k++) {
      for (let i = 0; i < n; i++) {
        const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i];
        const d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
        const diff = (d - seg) / d;
        if (i === 0) {
          x[1] -= dx * diff; y[1] -= dy * diff;
        } else {
          const hx = dx * diff * 0.5, hy = dy * diff * 0.5;
          x[i] += hx; y[i] += hy;
          x[i + 1] -= hx; y[i + 1] -= hy;
        }
      }
    }

    // detecção do estalo: a ponta passou da "barreira do som" (limiar de velocidade)
    const tvx = (x[n] - px[n]) / SUB, tvy = (y[n] - py[n]) / SUB;
    const speed = Math.hypot(tvx, tvy);
    const threshold = 5200 / Math.max(0.2, cfg.sensitivity) * Math.sqrt(cfg.lengthScale);
    const now = performance.now();
    if (speed > threshold && now - lastCrack > 350) {
      crack(x[n], y[n], tvx, tvy);
    }
  }

  // Chicotada provocada por clique/atalho: impulso angular em torno do cursor.
  function lash() {
    if (!rope || !cfg || !cfg.enabled) return;
    const r = rope, n = r.n;
    let sgn = Math.abs(cursorVel.x) > 80 ? Math.sign(cursorVel.x) : (r.x[n] > r.x[0] ? -1 : 1);
    const L = r.seg * n;
    const omega = (7500 * cfg.lashPower) / L;
    for (let i = 1; i <= n; i++) {
      const rx = r.x[i] - r.x[0], ry = r.y[i] - r.y[0];
      const f = Math.pow(i / n, 1.3);
      // rotação + leve puxão para cima
      const vx = -ry * omega * sgn * f;
      const vy = (rx * omega * sgn - 900 * cfg.lashPower) * f;
      r.px[i] = r.x[i] - vx * SUB;
      r.py[i] = r.y[i] - vy * SUB;
    }
    lastLash = performance.now();
    pendingCrackAt = lastLash + 110;
    if (cursorHere() && cfg.sound !== 'off') WhipAudio.whoosh(cfg.volume);
  }

  // ------------------------------------------------------------ efeitos
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function sparkColor() {
    const t = type();
    return t.spark ? pick(t.spark) : `hsl(${Math.floor(rand(0, 360))},100%,65%)`;
  }

  function crack(cx, cy, vx, vy) {
    lastCrack = performance.now();
    pendingCrackAt = 0;
    const fx = cfg.effects;
    const sp = Math.hypot(vx, vy) || 1;
    const dx = vx / sp, dy = vy / sp;

    if (fx.sparks) {
      for (let i = 0; i < 26; i++) {
        const a = Math.atan2(dy, dx) + rand(-1.4, 1.4) + (Math.random() < 0.3 ? Math.PI : 0);
        const s = rand(250, 900);
        particles.push({ kind: 'spark', x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0, max: rand(0.25, 0.6), size: rand(1.2, 2.8), color: sparkColor(), g: 900 });
      }
    }
    if (fx.smoke) {
      for (let i = 0; i < 7; i++) {
        particles.push({ kind: 'smoke', x: cx + rand(-6, 6), y: cy + rand(-6, 6), vx: rand(-40, 40) + dx * 60,
          vy: rand(-60, 0), life: 0, max: rand(0.6, 1.1), size: rand(6, 12), color: 'rgba(200,200,200,', g: -30 });
      }
    }
    if (fx.shockwave) {
      rings.push({ x: cx, y: cy, life: 0, max: 0.35, r0: 4, r1: 85, color: sparkColor() });
      rings.push({ x: cx, y: cy, life: -0.06, max: 0.4, r0: 4, r1: 130, color: 'rgba(255,255,255,0.8)' });
    }
    if (fx.comicText && cfg.phrases && cfg.phrases.length) {
      let phrase = pick(cfg.phrases);
      if (phrase === lastPhrase && cfg.phrases.length > 1) phrase = pick(cfg.phrases.filter((p) => p !== lastPhrase));
      lastPhrase = phrase;
      texts.push({ text: phrase, x: cx + rand(-30, 30), y: cy - rand(30, 60), life: 0, max: 1.1,
        rot: rand(-0.22, 0.22), hue: Math.floor(rand(0, 60)) });
      if (texts.length > 4) texts.shift();
    }
    if (fx.emojis) {
      const em = type().emojis;
      for (let i = 0; i < 7; i++) {
        const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
        const s = rand(250, 650);
        particles.push({ kind: 'emoji', x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0, max: rand(0.9, 1.5), size: rand(22, 38), text: pick(em), g: 1100, rot: rand(-3, 3) });
      }
    }
    if (fx.flash) flash = 0.22;

    // som e contador só na janela do monitor onde está o cursor (evita duplicar)
    if (cursorHere()) {
      WhipAudio.crack(cfg.sound, cfg.whip, cfg.volume);
      window.whip.cracked();
    }
  }

  function ambient(dt) {
    if (!cfg.effects.ambient || !rope) return;
    const t = type(), r = rope, n = r.n;
    if (t.render === 'fire') {
      for (let i = t.handle; i <= n; i += 2) {
        const v = Math.hypot(r.x[i] - r.px[i], r.y[i] - r.py[i]) / SUB;
        if (Math.random() < 0.08 + Math.min(0.5, v / 4000)) {
          particles.push({ kind: 'flame', x: r.x[i] + rand(-3, 3), y: r.y[i] + rand(-3, 3), vx: rand(-20, 20),
            vy: rand(-120, -40), life: 0, max: rand(0.25, 0.55), size: rand(3, 7) * (1 - i / n * 0.5), g: -200 });
        }
      }
    } else if (t.render === 'ice') {
      if (Math.random() < 0.35) {
        const i = Math.floor(rand(t.handle, n + 1));
        particles.push({ kind: 'snow', x: r.x[i], y: r.y[i], vx: rand(-15, 15), vy: rand(10, 50),
          life: 0, max: rand(0.8, 1.6), size: rand(1, 2.4), g: 20 });
      }
    } else if (t.render === 'rainbow') {
      if (Math.random() < 0.3) {
        const i = Math.floor(rand(t.handle, n + 1));
        particles.push({ kind: 'star', x: r.x[i], y: r.y[i], vx: rand(-20, 20), vy: rand(-20, 20),
          life: 0, max: rand(0.4, 0.8), size: rand(2, 4), color: `hsl(${Math.floor(rand(0, 360))},100%,70%)`, g: 0 });
      }
    } else if (t.render === 'electric') {
      if (Math.random() < 0.12) {
        const i = Math.floor(rand(t.handle, n + 1));
        const a = rand(0, Math.PI * 2), s = rand(100, 300);
        particles.push({ kind: 'spark', x: r.x[i], y: r.y[i], vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0, max: rand(0.1, 0.25), size: rand(1, 1.8), color: pick(t.spark), g: 0 });
      }
    }
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.life += dt;
      p.vy += p.g * dt;
      if (p.kind === 'spark' || p.kind === 'emoji') { p.vx *= 0.985; p.vy *= 0.985; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot *= 0.99;
    }
    particles = particles.filter((p) => p.life < p.max);
    if (particles.length > 900) particles.splice(0, particles.length - 900);
    for (const t of texts) t.life += dt;
    texts = texts.filter((t) => t.life < t.max);
    for (const r of rings) r.life += dt;
    rings = rings.filter((r) => r.life < r.max);
    flash = Math.max(0, flash - dt * 1.6);

    if (rope && cfg.effects.trail) {
      const now = performance.now();
      trail.push({ x: rope.x[rope.n], y: rope.y[rope.n], t: now });
      while (trail.length && now - trail[0].t > 160) trail.shift();
    } else trail = [];
  }

  // ------------------------------------------------------------ desenho
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(c1, c2, t) {
    const a = hexToRgb(c1), b = hexToRgb(c2);
    return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
  }

  function widthAt(i) {
    const t = type(), n = rope.n;
    const k = Math.pow(i / n, 0.75);
    return lerp(t.width, t.tip, k) * cfg.thickness;
  }

  function strokeSegments(colorFn, widthMul, alpha, offset) {
    const r = rope, n = r.n, t = type();
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha;
    for (let i = t.handle; i < n; i++) {
      let x0 = r.x[i], y0 = r.y[i], x1 = r.x[i + 1], y1 = r.y[i + 1];
      if (offset) {
        const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
        const o = offset * widthAt(i);
        x0 += (-dy / d) * o; y0 += (dx / d) * o; x1 += (-dy / d) * o; y1 += (dx / d) * o;
      }
      ctx.strokeStyle = colorFn(i / n, i);
      ctx.lineWidth = Math.max(0.6, widthAt(i) * widthMul);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function smoothPath(from, jitter) {
    const r = rope, n = r.n;
    ctx.beginPath();
    ctx.moveTo(r.x[from], r.y[from]);
    for (let i = from + 1; i <= n; i++) {
      const j = jitter ? jitter : 0;
      ctx.lineTo(r.x[i] + rand(-j, j), r.y[i] + rand(-j, j));
    }
  }

  function drawHandle() {
    const t = type(), r = rope, h = t.handle;
    const w = t.width * 1.7 * cfg.thickness;
    ctx.lineCap = 'round';
    if (t.render === 'cable') {
      // conector USB-C no cabo
      const ang = Math.atan2(r.y[h] - r.y[0], r.x[h] - r.x[0]);
      ctx.save(); ctx.translate(r.x[0], r.y[0]); ctx.rotate(ang);
      const len = Math.hypot(r.x[h] - r.x[0], r.y[h] - r.y[0]);
      roundRect(-4, -8, len * 0.55, 16, 5, '#2a2a30');
      roundRect(len * 0.45, -6, len * 0.6, 12, 4, '#3a3a42');
      roundRect(-14, -5, 12, 10, 4, '#c9ced6');
      ctx.restore();
      return;
    }
    ctx.strokeStyle = '#000'; ctx.globalAlpha = 0.35; ctx.lineWidth = w + 3;
    ctx.beginPath(); ctx.moveTo(r.x[0], r.y[0]);
    for (let i = 1; i <= h; i++) ctx.lineTo(r.x[i], r.y[i]);
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = t.handleColor; ctx.lineWidth = w;
    ctx.stroke();
    // faixas/empunhadura
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = w * 0.3;
    ctx.beginPath(); ctx.moveTo(r.x[0], r.y[0]);
    for (let i = 1; i <= h; i++) ctx.lineTo(r.x[i], r.y[i]);
    ctx.stroke();
    for (let i = 1; i < h; i++) {
      const dx = r.x[i + 1] - r.x[i - 1], dy = r.y[i + 1] - r.y[i - 1], d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d * w * 0.55, ny = dx / d * w * 0.55;
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r.x[i] - nx, r.y[i] - ny); ctx.lineTo(r.x[i] + nx, r.y[i] + ny); ctx.stroke();
    }
    // pomo
    ctx.fillStyle = t.handleColor;
    ctx.beginPath(); ctx.arc(r.x[0], r.y[0], w * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(r.x[0] - w * 0.2, r.y[0] - w * 0.2, w * 0.25, 0, Math.PI * 2); ctx.fill();
  }

  function roundRect(x, y, w, h, rad, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath(); ctx.fill();
  }

  function drawPopper(color) {
    const r = rope, n = r.n;
    const ang = Math.atan2(r.y[n] - r.y[n - 1], r.x[n] - r.x[n - 1]);
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.lineCap = 'round';
    for (const da of [-0.35, 0, 0.3]) {
      const l = 12 + Math.abs(da) * 6;
      ctx.beginPath(); ctx.moveTo(r.x[n], r.y[n]);
      ctx.lineTo(r.x[n] + Math.cos(ang + da) * l, r.y[n] + Math.sin(ang + da) * l); ctx.stroke();
    }
  }

  function drawWhip() {
    const t = type(), r = rope, n = r.n;
    const [c0, c1, c2] = t.colors;

    switch (t.render) {
      case 'leather':
        strokeSegments(() => 'rgba(0,0,0,0.55)', 1, 1, 0);
        strokeSegments((k) => mix(c1, c0, k), 0.82, 1, 0);
        strokeSegments((k) => mix(c2, c1, k), 0.3, 0.75, -0.2);
        // marcas de trança
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
        for (let i = t.handle; i < n * 0.8; i++) {
          const dx = r.x[i + 1] - r.x[i], dy = r.y[i + 1] - r.y[i], d = Math.hypot(dx, dy) || 1;
          const w = widthAt(i) * 0.42, mx = (r.x[i] + r.x[i + 1]) / 2, my = (r.y[i] + r.y[i + 1]) / 2;
          const ux = dx / d, uy = dy / d;
          ctx.beginPath();
          ctx.moveTo(mx - uy * w - ux * 2, my + ux * w - uy * 2);
          ctx.lineTo(mx + uy * w + ux * 2, my - ux * w + uy * 2);
          ctx.stroke();
        }
        drawPopper('#efe3c8');
        break;

      case 'fire':
        ctx.globalCompositeOperation = 'lighter';
        strokeSegments(() => 'rgba(255,80,0,1)', 3.2, 0.12, 0);
        strokeSegments(() => 'rgba(255,140,0,1)', 1.8, 0.25, 0);
        ctx.globalCompositeOperation = 'source-over';
        strokeSegments((k) => mix(c0, '#3a0a00', k * 0.5), 1, 1, 0);
        strokeSegments((k) => mix(c1, '#ff2200', k), 0.7, 1, 0);
        strokeSegments((k) => mix(c2, '#ff8800', k), 0.3, 1, 0);
        break;

      case 'electric': {
        ctx.globalCompositeOperation = 'lighter';
        strokeSegments(() => c1, 4, 0.1, 0);
        strokeSegments(() => c1, 2, 0.25, 0);
        strokeSegments(() => c1, 1, 0.9, 0);
        strokeSegments(() => c2, 0.4, 1, 0);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let b = 0; b < 2; b++) {
          smoothPath(t.handle, 7);
          ctx.strokeStyle = b ? '#ffffff' : c1; ctx.lineWidth = b ? 0.8 : 1.6; ctx.globalAlpha = 0.8;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        break;
      }

      case 'rainbow': {
        const off = time * 220;
        ctx.globalCompositeOperation = 'lighter';
        strokeSegments((k, i) => `hsl(${(i * 14 + off) % 360},100%,60%)`, 2.6, 0.18, 0);
        ctx.globalCompositeOperation = 'source-over';
        strokeSegments((k, i) => `hsl(${(i * 14 + off) % 360},95%,55%)`, 1, 1, 0);
        strokeSegments(() => '#ffffff', 0.3, 0.6, -0.2);
        break;
      }

      case 'chain': {
        for (let i = t.handle; i < n; i++) {
          const x0 = r.x[i], y0 = r.y[i], x1 = r.x[i + 1], y1 = r.y[i + 1];
          const ang = Math.atan2(y1 - y0, x1 - x0);
          const len = Math.hypot(x1 - x0, y1 - y0);
          const w = Math.max(3, widthAt(i));
          ctx.save();
          ctx.translate((x0 + x1) / 2, (y0 + y1) / 2); ctx.rotate(ang);
          ctx.lineWidth = Math.max(1.6, w * 0.35);
          if (i % 2 === 0) {
            ctx.strokeStyle = c0;
            ctx.beginPath(); ctx.ellipse(0, 0, len * 0.62, w * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = c2; ctx.lineWidth *= 0.45;
            ctx.beginPath(); ctx.ellipse(0, -0.6, len * 0.6, w * 0.7, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
          } else {
            ctx.strokeStyle = c1;
            ctx.lineWidth = Math.max(2.2, w * 0.45);
            ctx.beginPath(); ctx.moveTo(-len * 0.6, 0); ctx.lineTo(len * 0.6, 0); ctx.stroke();
          }
          ctx.restore();
        }
        // peso na ponta
        ctx.fillStyle = c1;
        ctx.beginPath(); ctx.arc(r.x[n], r.y[n], 4.5 * cfg.thickness, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'ice':
        ctx.globalCompositeOperation = 'lighter';
        strokeSegments(() => '#7fd4ff', 2.6, 0.15, 0);
        ctx.globalCompositeOperation = 'source-over';
        strokeSegments((k) => mix(c0, '#bfe9ff', k), 1, 0.95, 0);
        strokeSegments((k) => mix(c1, '#ffffff', k), 0.6, 0.9, 0);
        strokeSegments(() => c2, 0.22, 0.9, -0.25);
        // cristais
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
        for (let i = t.handle + 1; i < n; i += 3) {
          const s = widthAt(i) * 0.9;
          ctx.beginPath();
          ctx.moveTo(r.x[i] - s, r.y[i]); ctx.lineTo(r.x[i] + s, r.y[i]);
          ctx.moveTo(r.x[i], r.y[i] - s); ctx.lineTo(r.x[i], r.y[i] + s);
          ctx.stroke();
        }
        break;

      case 'cable': {
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        smoothPath(t.handle - 1, 0);
        ctx.strokeStyle = c0; ctx.lineWidth = t.width * cfg.thickness; ctx.stroke();
        smoothPath(t.handle - 1, 0);
        ctx.strokeStyle = c2; ctx.globalAlpha = 0.5; ctx.lineWidth = t.width * 0.3 * cfg.thickness; ctx.stroke();
        ctx.globalAlpha = 1;
        // conector USB-A na ponta
        const ang = Math.atan2(r.y[n] - r.y[n - 1], r.x[n] - r.x[n - 1]);
        ctx.save(); ctx.translate(r.x[n], r.y[n]); ctx.rotate(ang);
        const s = cfg.thickness;
        roundRect(-4 * s, -6 * s, 14 * s, 12 * s, 3 * s, '#2a2a30');
        roundRect(9 * s, -5.5 * s, 16 * s, 11 * s, 1.2 * s, '#d0d5dc');
        roundRect(12 * s, -3.5 * s, 11 * s, 4 * s, 0.8 * s, '#22252b');
        ctx.fillStyle = '#d0d5dc';
        ctx.fillRect(14 * s, -2.8 * s, 2.2 * s, 1.6 * s); ctx.fillRect(19 * s, -2.8 * s, 2.2 * s, 1.6 * s);
        ctx.restore();
        break;
      }
    }
    drawHandle();
  }

  function drawTrail() {
    if (trail.length < 2) return;
    const t = type();
    const now = performance.now();
    const col = t.render === 'rainbow' ? null : (t.spark ? t.spark[1] : '#ffffff');
    ctx.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const a = 1 - (now - trail[i].t) / 160;
      if (a <= 0) continue;
      ctx.strokeStyle = col || `hsl(${(i * 20 + time * 300) % 360},100%,65%)`;
      ctx.globalAlpha = a * 0.55;
      ctx.lineWidth = 1 + a * 3 * cfg.thickness;
      ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawFx() {
    for (const r of rings) {
      if (r.life < 0) continue;
      const k = r.life / r.max;
      const e = 1 - Math.pow(1 - k, 3);
      ctx.strokeStyle = r.color; ctx.globalAlpha = (1 - k) * 0.9;
      ctx.lineWidth = 1 + (1 - k) * 5;
      ctx.beginPath(); ctx.arc(r.x, r.y, lerp(r.r0, r.r1, e), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const p of particles) {
      const k = p.life / p.max;
      switch (p.kind) {
        case 'spark':
          ctx.strokeStyle = p.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = p.size; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.018, p.y - p.vy * 0.018); ctx.stroke();
          break;
        case 'smoke':
          ctx.fillStyle = p.color + (0.35 * (1 - k)).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + k * 2.5), 0, Math.PI * 2); ctx.fill();
          break;
        case 'flame': {
          ctx.globalCompositeOperation = 'lighter';
          const hue = lerp(50, 0, k);
          ctx.fillStyle = `hsla(${hue},100%,${lerp(65, 40, k)}%,${(1 - k) * 0.8})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.6), 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case 'snow':
          ctx.fillStyle = `rgba(255,255,255,${1 - k})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
          break;
        case 'star': {
          ctx.fillStyle = p.color; ctx.globalAlpha = 1 - k;
          const s = p.size * (1 - k * 0.5);
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const rr = j % 2 ? s * 0.4 : s * 1.6, a = j * Math.PI / 4 + time * 3;
            ctx.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill();
          break;
        }
        case 'emoji':
          ctx.save(); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          ctx.translate(p.x, p.y); ctx.rotate(p.rot * p.life);
          ctx.font = `${p.size}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(p.text, 0, 0);
          ctx.restore();
          break;
      }
    }
    ctx.globalAlpha = 1;

    for (const t of texts) {
      const k = t.life / t.max;
      let s;
      if (k < 0.12) { const q = k / 0.12; s = 0.3 + 1.0 * (1 + 2.7 * Math.pow(q - 1, 3) + 1.7 * Math.pow(q - 1, 2)); }
      else s = 1 + (k - 0.12) * 0.15;
      ctx.save();
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.translate(t.x, t.y - k * 30); ctx.rotate(t.rot); ctx.scale(s, s);
      ctx.font = '900 40px Impact, "Arial Black", "Anton", "Ubuntu Condensed", "DejaVu Sans Condensed", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 9; ctx.strokeStyle = '#000'; ctx.strokeText(t.text, 3, 3);
      ctx.lineWidth = 7; ctx.strokeText(t.text, 0, 0);
      const g = ctx.createLinearGradient(0, -20, 0, 20);
      g.addColorStop(0, `hsl(${t.hue + 50},100%,70%)`); g.addColorStop(1, `hsl(${t.hue},100%,50%)`);
      ctx.fillStyle = g; ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }

    if (flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flash})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ------------------------------------------------------------ loop
  let last = performance.now(), acc = 0;
  let wasEmpty = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; time += dt;

    const active = cfg && cfg.enabled && cursor;
    if (active && !rope) buildRope();

    if (active && rope) {
      acc += dt;
      const steps = Math.min(24, Math.floor(acc / SUB));
      acc -= steps * SUB;
      if (acc > SUB) acc = 0;
      const fx0 = frameFrom ? frameFrom.x : cursor.x, fy0 = frameFrom ? frameFrom.y : cursor.y;
      for (let s = 1; s <= steps; s++) {
        const a = s / steps;
        simulate(lerp(fx0, cursor.x, a), lerp(fy0, cursor.y, a));
      }
      frameFrom = { x: cursor.x, y: cursor.y };
      if (pendingCrackAt && now >= pendingCrackAt && lastCrack < lastLash) {
        const n = rope.n;
        crack(rope.x[n], rope.y[n], rope.x[n] - rope.x[n - 1], rope.y[n] - rope.y[n - 1]);
      }
      ambient(dt);
    }
    if (cfg) updateFx(dt);

    // velocidade do cursor decai quando ele para
    if (now - lastCursorMsg > 60) { cursorVel.x *= 0.8; cursorVel.y *= 0.8; }

    const empty = !active && !particles.length && !texts.length && !rings.length && flash <= 0;
    if (!(empty && wasEmpty)) {
      ctx.clearRect(0, 0, W, H);
      if (active && rope) {
        // só desenha o chicote se alguma parte dele estiver nesta tela
        let vis = false;
        for (let i = 0; i <= rope.n && !vis; i += 2) {
          if (rope.x[i] > -60 && rope.y[i] > -60 && rope.x[i] < W + 60 && rope.y[i] < H + 60) vis = true;
        }
        if (vis) { drawTrail(); drawWhip(); }
      }
      drawFx();
    }
    wasEmpty = empty;
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------ IPC
  window.whip.onInit(({ bounds, settings }) => {
    origin = { x: bounds.x, y: bounds.y };
    cfg = settings;
    resize();
  });

  window.whip.onSettings((s) => {
    const rebuild = !cfg || s.whip !== cfg.whip || s.lengthScale !== cfg.lengthScale || s.enabled !== cfg.enabled;
    cfg = s;
    if (rebuild) rope = null;
  });

  window.whip.onCursor((p) => {
    const now = performance.now();
    const local = { x: p.x - origin.x, y: p.y - origin.y };
    if (cursor) {
      const dtm = Math.max(1, now - lastCursorMsg) / 1000;
      const vx = (local.x - cursor.x) / dtm, vy = (local.y - cursor.y) / dtm;
      cursorVel.x = cursorVel.x * 0.6 + vx * 0.4;
      cursorVel.y = cursorVel.y * 0.6 + vy * 0.4;
    }
    lastCursorMsg = now;
    cursor = local;
  });

  window.whip.onLash(lash);

  requestAnimationFrame(frame);
})();
