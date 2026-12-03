// Sons sintetizados com WebAudio: nenhum arquivo de áudio necessário.
(function (root) {
  let ac = null;
  let noiseBuf = null;

  function ctx() {
    if (!ac) {
      ac = new AudioContext();
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function noise(a, t, dur) {
    const src = a.createBufferSource();
    src.buffer = noiseBuf;
    src.start(t, Math.random() * 0.5, dur);
    return src;
  }

  function env(a, t, peak, attack, decay) {
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }

  function filter(a, type, freq, q) {
    const f = a.createBiquadFilter();
    f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
    return f;
  }

  function chain(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }

  function crackClassic(a, out, t, v) {
    // transiente agudo (o "estalo" supersônico)
    chain(noise(a, t, 0.2), filter(a, 'highpass', 1800), env(a, t, 1.0 * v, 0.0015, 0.07), out);
    // corpo
    chain(noise(a, t, 0.3), filter(a, 'bandpass', 1100, 0.8), env(a, t, 0.6 * v, 0.002, 0.16), out);
    // clique inicial
    const o = a.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(3200, t);
    o.frequency.exponentialRampToValueAtTime(300, t + 0.025);
    chain(o, env(a, t, 0.25 * v, 0.001, 0.03), out);
    o.start(t); o.stop(t + 0.05);
  }

  function crackEcho(a, out, t, v) {
    const delay = a.createDelay(1);
    delay.delayTime.value = 0.13;
    const fb = a.createGain(); fb.gain.value = 0.38;
    const lp = filter(a, 'lowpass', 2600);
    delay.connect(lp); lp.connect(fb); fb.connect(delay);
    const wet = a.createGain(); wet.gain.value = 0.7;
    lp.connect(wet); wet.connect(out);
    const bus = a.createGain(); bus.connect(out); bus.connect(delay);
    crackClassic(a, bus, t, v);
  }

  function crackElectric(a, out, t, v) {
    chain(noise(a, t, 0.25), filter(a, 'highpass', 2500), env(a, t, 0.7 * v, 0.001, 0.06), out);
    for (let k = 0; k < 3; k++) {
      const o = a.createOscillator();
      o.type = 'sawtooth';
      const st = t + k * 0.035;
      o.frequency.setValueAtTime(1600 - k * 300, st);
      o.frequency.exponentialRampToValueAtTime(90, st + 0.18);
      chain(o, filter(a, 'lowpass', 4000), env(a, st, 0.22 * v, 0.002, 0.18), out);
      o.start(st); o.stop(st + 0.25);
    }
    // zumbido
    const hum = a.createOscillator();
    hum.type = 'square'; hum.frequency.value = 60;
    chain(hum, filter(a, 'bandpass', 180, 3), env(a, t, 0.25 * v, 0.003, 0.25), out);
    hum.start(t); hum.stop(t + 0.3);
  }

  function crackCartoon(a, out, t, v) {
    // "fiuuu-PÁ!"
    const o = a.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(500, t);
    o.frequency.exponentialRampToValueAtTime(2400, t + 0.09);
    chain(o, env(a, t, 0.3 * v, 0.02, 0.08), out);
    o.start(t); o.stop(t + 0.15);
    const t2 = t + 0.09;
    chain(noise(a, t2, 0.2), filter(a, 'bandpass', 1500, 1.2), env(a, t2, 0.9 * v, 0.001, 0.1), out);
    const p = a.createOscillator();
    p.type = 'sine';
    p.frequency.setValueAtTime(900, t2);
    p.frequency.exponentialRampToValueAtTime(120, t2 + 0.15);
    chain(p, env(a, t2, 0.5 * v, 0.001, 0.15), out);
    p.start(t2); p.stop(t2 + 0.2);
  }

  const CRACKS = { classic: crackClassic, echo: crackEcho, electric: crackElectric, cartoon: crackCartoon };
  const AUTO = { classic: 'classic', cowboy: 'echo', fire: 'classic', electric: 'electric',
    rainbow: 'cartoon', chain: 'echo', ice: 'classic', usb: 'electric' };

  root.WhipAudio = {
    crack(kind, whipId, volume) {
      if (kind === 'off' || volume <= 0) return;
      const a = ctx();
      const id = kind === 'auto' ? (AUTO[whipId] || 'classic') : kind;
      const master = a.createGain();
      master.gain.value = Math.min(1, volume);
      const comp = a.createDynamicsCompressor();
      master.connect(comp); comp.connect(a.destination);
      (CRACKS[id] || crackClassic)(a, master, a.currentTime + 0.005, 1);
    },
    whoosh(volume) {
      if (volume <= 0) return;
      const a = ctx(), t = a.currentTime;
      const bp = filter(a, 'bandpass', 300, 1.5);
      bp.frequency.setValueAtTime(300, t);
      bp.frequency.exponentialRampToValueAtTime(1800, t + 0.12);
      chain(noise(a, t, 0.2), bp, env(a, t, 0.18 * volume, 0.06, 0.08), a.destination);
    }
  };
})(this);
