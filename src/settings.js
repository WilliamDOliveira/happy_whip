(async function () {
  'use strict';
  const { WHIPS, EFFECTS, SOUNDS, BUTTONS } = window.CATALOG;
  const $ = (id) => document.getElementById(id);
  let s = await window.whip.getSettings();

  const set = async (partial) => { s = await window.whip.setSettings(partial); render(); };

  // tipos de chicote
  const whipEls = WHIPS.map((w) => {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `<div class="em">${w.emoji}</div><div class="nm">${w.name}</div><div class="ds">${w.desc}</div>`;
    el.onclick = () => set({ whip: w.id });
    $('whips').appendChild(el);
    return [w.id, el];
  });

  // efeitos
  const fxEls = EFFECTS.map((e) => {
    const el = document.createElement('div');
    el.className = 'chip';
    el.textContent = `${e.emoji} ${e.name}`;
    el.onclick = () => set({ effects: { [e.id]: !s.effects[e.id] } });
    $('effects').appendChild(el);
    return [e.id, el];
  });

  // selects
  for (const [id, list] of [['sound', SOUNDS], ['clickButton', BUTTONS]]) {
    for (const o of list) {
      const opt = document.createElement('option');
      opt.value = o.id; opt.textContent = o.name;
      $(id).appendChild(opt);
    }
    $(id).onchange = (ev) => set({ [id]: ev.target.value });
  }

  // sliders
  const sliders = ['lengthScale', 'thickness', 'sensitivity', 'lashPower', 'gravity', 'volume'];
  for (const id of sliders) {
    const input = $(id);
    input.oninput = () => {
      input.nextElementSibling.textContent = fmt(id, +input.value);
      set({ [id]: +input.value });
    };
  }
  const fmt = (id, v) => id === 'volume' ? Math.round(v * 100) + '%' : v.toFixed(2) + '×';

  // frases
  let phraseTimer;
  $('phrases').oninput = () => {
    clearTimeout(phraseTimer);
    phraseTimer = setTimeout(() => {
      const phrases = $('phrases').value.split('\n').map((l) => l.trim()).filter(Boolean);
      window.whip.setSettings({ phrases }).then((ns) => { s = ns; });
    }, 400);
  };

  $('enabled').onclick = () => set({ enabled: !s.enabled });
  $('test').onclick = () => window.whip.testCrack();
  $('reset').onclick = async () => { s = await window.whip.resetSettings(); render(true); };

  let autostart = await window.whip.getAutoStart();
  $('autostart').onclick = async () => {
    autostart = await window.whip.setAutoStart(!autostart);
    $('autostart').classList.toggle('on', autostart);
  };

  if (!(await window.whip.hookAvailable())) {
    $('hookWarn').innerHTML = '<span class="warn">⚠ Clique global indisponível: o chicote estala só pelo movimento rápido ou pelo atalho.</span>';
  } else {
    $('hookWarn').textContent = 'Dica: dê um movimento rápido com o mouse para estalar sem clicar.';
  }

  window.whip.onSettings((ns) => { s = ns; render(); });
  window.whip.onCount((n) => { $('count').textContent = n.toLocaleString('pt-BR'); });

  function render(full) {
    for (const [id, el] of whipEls) el.classList.toggle('on', s.whip === id);
    for (const [id, el] of fxEls) el.classList.toggle('on', !!s.effects[id]);
    $('enabled').classList.toggle('on', !!s.enabled);
    $('enabled').querySelector('span').textContent = s.enabled ? 'Chicote ativo' : 'Chicote desligado';
    $('sound').value = s.sound;
    $('clickButton').value = s.clickButton;
    for (const id of sliders) {
      const input = $(id);
      if (document.activeElement !== input) input.value = s[id];
      input.nextElementSibling.textContent = fmt(id, +s[id]);
    }
    if (full || document.activeElement !== $('phrases')) $('phrases').value = (s.phrases || []).join('\n');
    $('count').textContent = (s.crackCount || 0).toLocaleString('pt-BR');
    $('autostart').classList.toggle('on', autostart);
  }
  render(true);
})();
