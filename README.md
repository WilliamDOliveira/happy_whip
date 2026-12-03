# 🪢 Happy Whip

Transforma o cursor do mouse em um chicote com física de verdade. Serve para as IAs trabalharem mais rápido (resultados não garantidos).

## ⬇️ Download (Windows)

Baixe a versão mais recente em **[Releases](https://github.com/WilliamDOliveira/happy_whip/releases/latest)**:

- **`HappyWhip-Setup-x.y.z.exe`**: instalador, com atalho na área de trabalho e no menu Iniciar.
- **`HappyWhip-Portable-x.y.z.exe`**: portátil, roda direto sem instalar.

> O executável não tem assinatura digital, então o Windows pode mostrar "O Windows protegeu o computador". Clique em **Mais informações → Executar assim mesmo**.

## Rodar a partir do código

```
npm install
npm start
```

Ou dê dois cliques em `iniciar.bat`.

Para gerar os executáveis: `npm run dist` (os arquivos saem em `dist/`).

## Como usar

- O chicote fica preso ao cursor em **todas as telas**, e os cliques passam direto para as janelas embaixo dele.
- **Para estalar:** faça um movimento rápido com o mouse (a ponta "quebra a barreira do som") ou **clique** (por padrão, o botão esquerdo; dá para trocar ou desligar).
- `Ctrl+Alt+W` liga e desliga · `Ctrl+Alt+X` estala.
- Fechar a janela de configurações **não** fecha o app: ele continua no ícone da bandeja, perto do relógio. Para sair, clique com o botão direito nesse ícone e escolha **Sair**.

## Chicotes

| | |
|---|---|
| 🤠 Couro Clássico | 🐂 Bullwhip Longo |
| 🔥 Fogo (solta chamas) | ⚡ Elétrico (raios neon) |
| 🌈 Arco-íris (animado) | ⛓️ Corrente (pesada) |
| 🧊 Gelo (neve e cristais) | 🔌 Cabo USB |

## Efeitos (combináveis)

Faíscas, onda de choque, frases de "incentivo" (editáveis), rastro da ponta, fumaça, chuva de emojis, flash na tela e efeito contínuo de cada chicote.

Sons sintetizados na hora (sem arquivos de áudio): estalo seco, com eco, choque elétrico e desenho animado.

## Estrutura

- `src/main.js`: janelas transparentes por monitor, leitura do cursor, clique global (`uiohook-napi`), bandeja, atalhos e configurações (salvas em `%APPDATA%/happy-whip/settings.json`).
- `src/overlay.js`: física Verlet da corda, detecção do estalo, renderização e partículas.
- `src/audio.js`: sons em WebAudio.
- `src/settings.html` / `settings.js`: painel de configurações.
- `src/catalog.js`: lista de chicotes, efeitos e valores padrão.

Autoteste para desenvolvimento: defina `HAPPY_WHIP_SELFTEST=<pasta>` e rode `npx electron .`. O app simula movimentos e salva prints de cada chicote nessa pasta.
