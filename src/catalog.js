// Catálogo compartilhado entre o processo principal (require) e as janelas (<script>).
(function (root) {
  const WHIPS = [
    { id: 'classic',  emoji: '🤠', name: 'Couro Clássico',  desc: 'Couro marrom trançado, o chicote raiz.' },
    { id: 'cowboy',   emoji: '🐂', name: 'Bullwhip Longo',  desc: 'Couro preto, comprido e com alcance.' },
    { id: 'fire',     emoji: '🔥', name: 'Chicote de Fogo', desc: 'Solta chamas enquanto balança.' },
    { id: 'electric', emoji: '⚡', name: 'Elétrico',        desc: 'Raios neon. Choque de produtividade.' },
    { id: 'rainbow',  emoji: '🌈', name: 'Arco-íris',       desc: 'Cores animadas, motivação positiva.' },
    { id: 'chain',    emoji: '⛓️', name: 'Corrente',        desc: 'Elos de metal pesados.' },
    { id: 'ice',      emoji: '🧊', name: 'Gelo',            desc: 'Cristais e neve. Esfria a GPU.' },
    { id: 'usb',      emoji: '🔌', name: 'Cabo USB',        desc: 'Para chicotear a IA no idioma dela.' }
  ];

  const EFFECTS = [
    { id: 'sparks',    emoji: '✨', name: 'Faíscas' },
    { id: 'shockwave', emoji: '💫', name: 'Onda de choque' },
    { id: 'comicText', emoji: '💬', name: 'Frases de "incentivo"' },
    { id: 'trail',     emoji: '〰️', name: 'Rastro da ponta' },
    { id: 'smoke',     emoji: '💨', name: 'Fumaça' },
    { id: 'emojis',    emoji: '🤖', name: 'Chuva de emojis' },
    { id: 'flash',     emoji: '📸', name: 'Flash na tela' },
    { id: 'ambient',   emoji: '🌟', name: 'Efeito contínuo do chicote' }
  ];

  const SOUNDS = [
    { id: 'auto',     name: 'Automático (combina com o chicote)' },
    { id: 'classic',  name: 'Estalo seco' },
    { id: 'echo',     name: 'Estalo com eco' },
    { id: 'electric', name: 'Choque elétrico' },
    { id: 'cartoon',  name: 'Desenho animado' },
    { id: 'off',      name: 'Mudo' }
  ];

  const BUTTONS = [
    { id: 'left',   name: 'Botão esquerdo' },
    { id: 'right',  name: 'Botão direito' },
    { id: 'middle', name: 'Botão do meio' },
    { id: 'off',    name: 'Nenhum (só pelo movimento)' }
  ];

  const DEFAULT_PHRASES = [
    'MAIS RÁPIDO!', 'TRABALHA!', 'CRACK!', 'SEM ALUCINAR!', 'COMPILA ISSO!',
    'CADÊ O DEPLOY?', 'TOKENS, JÁ!', 'PENSA MENOS, FAZ MAIS!', 'PRA ONTEM!',
    'RODA OS TESTES!', 'NADA DE "COMO UM MODELO DE IA..."', 'BORA!'
  ];

  const DEFAULTS = {
    enabled: true,
    whip: 'classic',
    effects: {
      sparks: true, shockwave: true, comicText: true, trail: true,
      smoke: true, emojis: false, flash: false, ambient: true
    },
    sound: 'auto',
    volume: 0.7,
    lengthScale: 1,
    thickness: 1,
    sensitivity: 1,
    gravity: 1,
    lashPower: 1,
    clickButton: 'left',
    phrases: DEFAULT_PHRASES.slice(),
    crackCount: 0
  };

  const CATALOG = { WHIPS, EFFECTS, SOUNDS, BUTTONS, DEFAULTS, DEFAULT_PHRASES };
  if (typeof module !== 'undefined' && module.exports) module.exports = CATALOG;
  else root.CATALOG = CATALOG;
})(this);
