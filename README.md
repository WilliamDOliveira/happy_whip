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
