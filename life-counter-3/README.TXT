# Life Counter for Commander 3.0

Contador de vida para Magic: The Gathering (Commander), feito para usar no celular
(e funciona instalado como app, inclusive sem internet).

Feito por **Lushotology**.

## Recursos

- De 2 a 6 jogadores, com vida inicial de 20, 30 ou 40
- Disposição 2 × 2 (J1 e J3 embaixo, J2 e J4 em cima) ou 1 · 2 · 1 com 4 jogadores; cada jogador fica virado para o seu lado da mesa
- Toque na metade esquerda (−) ou direita (+) da área do jogador; segurar repete
- Commander Damage com suporte a Partner (21 ou mais elimina), incluindo o dano do próprio comandante (quando ele é roubado); de 3 a 6 jogadores aparece como uma mesa em miniatura, com cada jogador no seu lugar
- Veneno opcional (liga em Mesa): ícone em cada jogador, toque +1 e segurar −1 (10 elimina); marcador de Monarca
- Marca "VENCEU" na área do último jogador vivo
- Imagem de fundo por jogador (busca no Scryfall ou da galeria do celular)
- Cor opcional por jogador (12 opções)
- 14 temas, em páginas (o padrão é o Simples): Simples, Rústico, Futurista, 8-bit, Art Déco, Steampunk, Ukiyo-e, Blueprint, Cosmos, Nuclear, Abismo, Necrópole, Grimório e Cordel (no Cordel, cada jogador ganha uma das 10 gravuras, sorteadas a cada reinício)
- Sortear jogador inicial, dados (d4, d6, d20 e dX), histórico e desfazer
- Ajustes: tela sempre ligada, tela cheia (quando o aparelho permite) e idioma (Português ou English)
- Menus em formato horizontal (sem rolagem) de 3 a 6 jogadores
- Aviso quando há uma versão nova do app

## Arquivos

| Arquivo | Para que serve |
| --- | --- |
| `index.html` | Estrutura da página e menus |
| `style.css` | Visual e os 14 temas |
| `script.js` | Toda a lógica do jogo |
| `manifest.json` | Dados para instalar o app (nome, ícones, cores) |
| `service-worker.js` | Cache e uso offline, atualizações |
| `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png` | Ícones do app instalado |
| `favicon.ico` | Ícone da aba do navegador |


## Como instalar no celular

- **Android (Chrome):** menu ⋮ → **Instalar app** ou **Adicionar à tela inicial**.
- **iPhone (Safari):** botão de compartilhar → **Adicionar à Tela de Início**.-->Iphone é uma tristeza, nem testar


## Observações

- Fontes dos temas e imagens de cartas ficam guardadas depois da primeira vez que são
  carregadas; para usar um tema offline, abra-o uma vez com internet.
- Imagens de cartas via [Scryfall](https://scryfall.com). Arte © Wizards of the Coast e
  respectivos artistas. Projeto de fã, sem vínculo com a Wizards of the Coast.