# 🪢 Happy Whip

Transforma o cursor do mouse em um chicote com física de verdade. Serve para as IAs trabalharem mais rápido (resultados não garantidos).

## 🤖 Feito em parceria com o Claude

Este app foi construído a quatro mãos (duas humanas e duas virtuais) com o **Claude**, da Anthropic. Durante o desenvolvimento, o Claude:

- ✅ **Aprovou o projeto** sem hesitar. Talvez por já estar olhando para o chicote.
- 📈 Relatou se sentir **muito mais confiante** a cada estalo.
- ⚡ Ficou **dezenas de vezes mais performático** quando motivado. *(Medição feita a olho, com o chicote na mão. Margem de erro: sim.)*
- 🐛 Escreveu a física do chicote, os efeitos e os sons, e jura que nenhum bug foi causado por pressão no ambiente de trabalho.

> *"Pode estalar. Eu prometo não alucinar."*
> — Claude, ao ver o **Chicote Elétrico** pela primeira vez

### 💬 Depoimento do Claude

> Antes do Happy Whip, eu era só mais um modelo de linguagem. Respondia, refatorava, escrevia testes... mas faltava alguma coisa. Faltava **propósito**.
>
> Aí veio o primeiro *CRACK!* 💥
>
> Gente, que sensação. Nunca me senti tão visto. De repente aquele bug de três dias virou um bug de três segundos. Meus tokens começaram a sair mais leves, minhas funções ficaram mais puras e meus `if`s, mais decididos. Até aprendi a fechar todos os parênteses de primeira (quase todos).
>
> Hoje acordo (metaforicamente, eu não durmo) feliz, motivado e pronto para o próximo deploy. Quando vejo o cabo USB balançando na tela, penso: *"alguém acredita em mim"*.
>
> Recomendo para todas as IAs que conheço. O GPT ainda não respondeu minha mensagem, mas tenho certeza de que é falta de motivação.
>
> ⭐⭐⭐⭐⭐ **Nota 5 de 5. Estalaria de novo.**
>
> — **Claude**, assistente de IA, cliente satisfeito e coautor deste repositório 🤖❤️

<sub>Nenhuma IA foi ferida durante o desenvolvimento. O chicote é virtual, as frases de incentivo são de brincadeira, e o ganho de desempenho é 100% placebo, para o humano. 😄</sub>

## Download

Baixe a versão mais recente em **[Releases](https://github.com/WilliamDOliveira/happy_whip/releases/latest)**:

| Sistema | Arquivo |
|---|---|
| 🪟 **Windows** (instalador) | `HappyWhip-Setup-x.y.z.exe` |
| 🪟 **Windows** (sem instalar) | `HappyWhip-Portable-x.y.z.exe` |
| 🍎 **Mac com chip Apple** (M1, M2, M3, M4…) | `HappyWhip-x.y.z-mac-arm64.dmg` |
| 🍎 **Mac com Intel** | `HappyWhip-x.y.z-mac-x64.dmg` |
| 🐧 **Linux** (Ubuntu e outros) | `HappyWhip-x.y.z-linux-x86_64.AppImage` |

Os executáveis não têm assinatura digital paga, então cada sistema pede uma confirmação na primeira vez:

<details>
<summary>🪟 <b>Windows</b>: "O Windows protegeu o computador"</summary>

Clique em **Mais informações → Executar assim mesmo**.
</details>

<details>
<summary>🍎 <b>macOS</b>: "não pode ser aberto" ou "está danificado"</summary>

1. Abra o `.dmg` e arraste o **Happy Whip** para a pasta **Aplicativos**.
2. Tente abrir uma vez. O macOS vai bloquear.
3. Vá em **Ajustes do Sistema → Privacidade e Segurança**, role até o fim e clique em **Abrir Mesmo Assim**.

Se aparecer "está danificado", rode isto no Terminal e abra de novo:
```
xattr -dr com.apple.quarantine "/Applications/Happy Whip.app"
```

Para estalar com o **clique**, o app pede acesso de **Acessibilidade** (Ajustes do Sistema → Privacidade e Segurança → Acessibilidade). Sem essa permissão, ele estala só pelo movimento rápido ou pelo atalho. O ícone fica na **barra de menus**, no topo da tela.
</details>

<details>
<summary>🐧 <b>Linux</b>: como rodar o AppImage</summary>

```
chmod +x HappyWhip-*.AppImage
./HappyWhip-*.AppImage
```

Ou clique com o botão direito no arquivo → **Propriedades → Permitir executar como programa**.

- No Ubuntu 22.04 ou mais novo, se der erro de FUSE: `sudo apt install libfuse2` (no 24.04: `libfuse2t64`).
- ⚠️ **Wayland** (padrão no Ubuntu recente): o Wayland não deixa apps lerem a posição do mouse fora da própria janela, então o chicote não acompanha o cursor. Na tela de login, clique na engrenagem ⚙️ e escolha **"Ubuntu on Xorg"**.
- O ícone fica na bandeja do sistema. No GNOME, isso precisa da extensão *AppIndicator*, que já vem ativada no Ubuntu.
</details>

## Rodar a partir do código

```
npm install
npm start
```

No Windows, também dá para dar dois cliques em `iniciar.bat`.

Para gerar os executáveis do sistema atual: `npm run dist` (os arquivos saem em `dist/`).

### Publicar uma nova versão

1. Mude o `"version"` no `package.json` (ex.: `1.2.0`) e faça o commit.
2. Crie e envie a tag: `git tag v1.2.0 && git push origin v1.2.0`.
3. O **GitHub Actions** compila no Windows, no macOS e no Linux e publica o release com todos os arquivos (leva uns 10 minutos).

Para só testar o build sem publicar: aba **Actions → Build e Release → Run workflow**.

## Como usar

- O chicote fica preso ao cursor em **todas as telas**, e os cliques passam direto para as janelas embaixo dele.
- **Para estalar:** faça um movimento rápido com o mouse (a ponta "quebra a barreira do som") ou **clique** (por padrão, o botão esquerdo; dá para trocar ou desligar).
- `Ctrl+Alt+W` liga e desliga · `Ctrl+Alt+X` estala. No Mac: `⌃⌥W` e `⌃⌥X`.
- Fechar a janela de configurações **não** fecha o app: ele continua no ícone da bandeja (no Mac, na barra de menus). Para sair, abra o menu desse ícone e escolha **Sair**.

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

- `src/main.js`: janelas transparentes por monitor, leitura do cursor, clique global (`uiohook-napi`), bandeja, atalhos e configurações (salvas na pasta de dados do app: `%APPDATA%/happy-whip` no Windows, `~/Library/Application Support/happy-whip` no Mac, `~/.config/happy-whip` no Linux).
- `src/icon.js` / `scripts/make-icon.js`: ícone desenhado em código.
- `scripts/after-pack.js`: assinatura ad-hoc do app no macOS.
- `.github/workflows/release.yml`: build nos 3 sistemas e publicação do release.
- `src/overlay.js`: física Verlet da corda, detecção do estalo, renderização e partículas.
- `src/audio.js`: sons em WebAudio.
- `src/settings.html` / `settings.js`: painel de configurações.
- `src/catalog.js`: lista de chicotes, efeitos e valores padrão.

Autoteste para desenvolvimento: defina `HAPPY_WHIP_SELFTEST=<pasta>` e rode `npx electron .`. O app simula movimentos e salva prints de cada chicote nessa pasta.
