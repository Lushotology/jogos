# Futebol de Botão (PWA para Android)

## Como instalar no celular
O PWA só instala e funciona offline se for servido por **HTTPS** (abrir o `index.html` direto do arquivo joga, mas não instala).

1. Envie o conteúdo da pasta para uma hospedagem estática (GitHub Pages, Netlify, Cloudflare Pages etc.).
2. Abra o endereço no Chrome do Android.
3. Menu ⋮ → **Instalar app** (ou **Adicionar à tela inicial**).
4. Abra uma vez com internet; depois funciona offline.

Teste no computador: `python3 -m http.server` e abra `http://localhost:8000`.

**Atualizações:** com internet, o app busca a versão publicada; sem internet, usa a cópia guardada. Arquivo novo precisa entrar na lista `FILES` de `sw.js` (e aumente a versão `CACHE`).

## Estrutura
| Caminho | Conteúdo |
|---|---|
| `css/base.css`, `menus.css`, `match.css` | cores e base, telas de menu, HUD da partida |
| `js/config.js` | configurações e regra de desempate |
| `js/data/teams.js`, `competitions.js` | times, seleções e campeonatos |
| `js/physics.js` / `ai.js` / `match.js` | física, IA, regras da partida |
| `js/champ.js` | lógica dos campeonatos |
| `js/render.js` / `audio.js` / `utils.js` | desenho, sons, utilidades |
| `js/ui/` | telas, escolha de times, chaves |
| `js/main.js` | HUD, toque, laço principal |
| `icons/`, `img/comps/` | ícones do app e pixel art |

## Mata-mata
Empate → prorrogação de 1 minuto → morte súbita (sem tempo, próximo gol decide).
Para reativar os pênaltis, em `js/config.js` use `const TIE_RULE = "penalties";` (volta também a opção de prorrogação nas Configurações).

## Orientação
O campo é sempre horizontal. Com o celular em pé, a partida pausa e pede para girar. No app instalado o manifest pede `landscape`, então os menus também abrem deitados; no navegador os menus funcionam em pé.

## Uniformes
Na partida de exibição e na sala online, o botão 👕 abre o editor: 9 estilos e duas cores (paleta ou qualquer cor). Trocar de time volta ao uniforme original. Os campeonatos usam os originais.

## Online
Conexão direta entre os dois celulares (WebRTC) usando a biblioteca PeerJS 1.5.4, carregada da internet, e o servidor público gratuito do PeerJS para os jogadores se encontrarem.
- "Salas disponíveis" mostra até 20 salas abertas no jogo. Salas com senha aparecem com cadeado; dá para desligar "Mostrar na lista de salas".
- O código da sala basta para entrar; pelo nome, é preciso a senha.
- O celular de quem cria a sala calcula o jogo: se ele sair do app, a partida congela.
- Algumas redes móveis ou corporativas bloqueiam conexão direta; nesse caso tente Wi-Fi.
- O servidor público não tem garantia de disponibilidade. Para algo estável, hospede um PeerServer e ajuste `new Peer()` em `js/online.js`.

## Times em 2027
- Séries A e B atualizadas com acessos e rebaixamentos de 2026 (consulta em 27/12/2026). Confira se houver mudança por decisão da CBF ou da Justiça antes do início do torneio.
- Clubes fora das duas divisões ficam em "Brasil · Outros".
- Libertadores, Sul-Americana e ligas europeias não foram atualizadas.
- Cores dos clubes novos são aproximadas.

## Copa do Mundo
32 seleções (8 grupos) ou 48 (12 grupos, com os 8 melhores terceiros). Os grupos são sorteados e o chaveamento de 48 é próprio do jogo (não é a tabela oficial da FIFA), evitando confronto do mesmo grupo na primeira fase eliminatória.

## Saves
Os saves usam `localStorage` do endereço onde o jogo está. Um torneio salvo na versão antiga só aparece se a nova for publicada no mesmo endereço.

## Versão 7
- **Ida e volta:** Copa do Brasil, Libertadores, Sul-Americana, Champions e Europa League (grupos e mata-mata), com final em jogo único. Sem gol qualificado fora.
- Champions e Europa League usam o formato simplificado de grupos (o torneio real tem fase de liga).
- **Série C 2027:** 24 clubes, turno único, 8 melhores em dois grupos, campeões dos grupos na final e 2 de cada grupo sobem.
- **Mundial de Clubes:** participantes, grupos e chaveamento de 2025.
- **Criar torneio, Meus times e Modo carreira:** salvos no aparelho.
- **Carreira:** 4 sobem e 4 caem entre A, B e C. Os 6 primeiros da A vão à Libertadores e do 7º ao 12º à Sul-Americana. Quem vence a Libertadores joga o Mundial no ano seguinte. Não há Série D.
- Cores de clubes menores são aproximadas.

## Versão 8
- **Sem goleiro:** opção antes da exibição, nas opções do torneio e da carreira, e na sala online. Não aparece nas configurações durante a partida.
- **Terceira cor:** no editor de uniforme, usada na borda e no centro do botão e numa faixa do goleiro.
