# Street Race Custom — site

Site da Street Race Custom, preparadora automotiva em Pedra de Guaratiba (RJ): modifica carros para ir além do padrão de fábrica em desempenho, estética e funcionalidade. *Construímos máquinas.*
Uma criação Base Studio.

## Como rodar

O site é estático (sem build), mas precisa de um servidor local, porque as partículas leem os pixels da foto e os módulos JS não abrem pelo `file://`.

1. Entre na pasta:
   ```powershell
   cd zero-grau-site/street-race-custom
   ```
2. Inicie o servidor (precisa do Python instalado):
   ```powershell
   python -m http.server 5173
   ```
   Sem Python, com Node.js instalado:
   ```powershell
   npx serve -l 5173
   ```
3. Abra **http://localhost:5173** no Chrome ou Edge.


## O que tem no site

- **Hero** (inspirado na referência da Tesla): título ECLIPSE em painel de vidro, disco iluminado e faixa curva com as 5 especialidades. O Eclipse é 100% partículas em 3D (WebGL/three.js, ~35 mil esferas sombreadas, estilo Igloo): chega voando da esquerda, respira, gira levemente seguindo o mouse, abre espaço onde o cursor passa, vira poeira conforme a página rola (ou ao clicar) e se remonta. A foto nunca aparece: ela só é lida para posicionar e colorir as partículas.
- **HUD do "game"**: barra de giro (progresso da rolagem), marcha atual (cada seção é uma marcha) e km/h conforme a velocidade da rolagem.
- **Serviços**: escapamento em inox em destaque, preparação de motor, remap, suspensão, funilaria, peças 3D e um card largo de pintura automotiva.
- **Projeto vitrine**: contorno do Eclipse (traçado da própria foto) desenhado em neon conforme a rolagem.
- **Portfólio**: 6 trabalhos (BMW M2, BMW Série 3 E46, Mercedes-Benz C204, BMW 135i, BMW Série 3 azul, Eclipse preto 420 Turbo), cada card abre a publicação no Instagram. Para adicionar outro, copie um `a.pcard-link` no `index.html`, troque o `href`, a foto em `assets/img/` e a legenda, e renumere o "Build".
- **Marcas**: logos que se montam com partículas e se desintegram ao passar o mouse/tocar.
- **Avaliações** (5,0 no Google), **localização** com mapa e **CTA final**.
- Botão de WhatsApp fixo, botões magnéticos, rolagem suave (Lenis). O site não tem som.
- Tipografia: Unbounded (títulos), Michroma (rótulos) e Manrope (texto); o logo segue em Saira itálico. Cores: preto, grafite, prata e o verde-limão do logo.

## Para revisar antes de publicar

- **Portfólio**: 6 trabalhos (BMW M2, BMW Série 3 E46, Mercedes-Benz C204, BMW 135i, BMW Série 3 azul, Eclipse preto 420 Turbo), cada card abre a publicação no Instagram. Para adicionar outro, copie um `a.pcard-link` no `index.html`, troque o `href`, a foto em `assets/img/` e a legenda, e renumere o "Build".
- **Imagem do Eclipse (`assets/img/eclipse-450cv.webp`)**: foto do próprio carro da oficina em 3/4 lateral, fundo removido e placa apagada. Para trocar, use outra foto no mesmo ângulo com o mesmo nome de arquivo; as partículas se ajustam sozinhas. O contorno da vitrine é desenhado à mão em `index.html` (`#lineart`).
- **Avaliações**: o site mostra os 4 pontos que os clientes elogiam, sem inventar depoimentos. Com autorização, dá para colocar comentários reais do Google.

## Estrutura

- `index.html`, `css/style.css` — página e visual
- `js/main.js` — rolagem, HUD, animações
- `js/hero.js` — disco, faixa curva e o Eclipse em partículas (WebGL)
- `js/particles.js` + `js/brands.js` — logos em partículas
- `assets/img/` — fotos e logo
- `vendor/lenis.min.js` — rolagem suave (MIT, ver `vendor/LENIS-LICENSE`)
- `vendor/three/` — three.js r165 (MIT, ver `vendor/three/LICENSE`)

Logos das marcas: [Simple Icons](https://simpleicons.org) (CC0). As marcas pertencem aos seus donos e aparecem só para indicar os carros atendidos.
