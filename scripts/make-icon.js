// Gera build/icon.png (256x256) a partir do mesmo desenho do ícone da bandeja.
// Uso: npx electron scripts/make-icon.js
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

app.whenReady().then(() => {
  const { makeIcon } = require('../src/icon');
  const out = path.join(__dirname, '..', 'build');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'icon.png'), makeIcon(256).toPNG());
  console.log('build/icon.png gerado');
  app.exit(0);
});
