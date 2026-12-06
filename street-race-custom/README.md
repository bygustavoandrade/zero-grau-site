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
- **Portfólio**: Porsche 911 GT3 RS (992) em 3D, girando com o mouse/dedo, com botões de vista e ficha técnica. Hoje o carro é modelado em código (`js/garage.js`). Para usar um modelo 3D real, coloque o arquivo em `assets/3d/gt3rs.glb` e adicione `data-model="assets/3d/gt3rs.glb"` na `div#garageStage` do `index.html` (se o carro aparecer de ré, acrescente `data-flip="1"`). Lembre de dar o crédito exigido pela licença do modelo.
- **Marcas**: logos que se montam com partículas e se desintegram ao passar o mouse/tocar.
- **Avaliações** (5,0 no Google), **localização** com mapa e **CTA final**.
- Botão de WhatsApp fixo, botões magnéticos, rolagem suave (Lenis). O site não tem som.
- Tipografia: Unbounded (títulos), Michroma (rótulos) e Manrope (texto); o logo segue em Saira itálico. Cores: preto, grafite, prata e o verde-limão do logo.

## Para revisar antes de publicar

- **Modelo 3D do portfólio**: o GT3 RS feito em código é ilustrativo. Um modelo .glb real (ex.: o "Porsche 911 GT3 RS" de musiss no Sketchfab, licença CC-BY) deixa o carro fiel às fotos; veja acima como trocar.
- **Imagem do Eclipse (`assets/img/eclipse-450cv.webp`)**: recorte do Eclipse verde estilo *Velozes e Furiosos* (foto de evento). As partículas são geradas a partir dela; para trocar, use outra foto no mesmo ângulo com o mesmo nome de arquivo.
- **Avaliações**: o site mostra os 4 pontos que os clientes elogiam, sem inventar depoimentos. Com autorização, dá para colocar comentários reais do Google.

## Estrutura

- `index.html`, `css/style.css` — página e visual
- `js/main.js` — rolagem, HUD, animações
- `js/hero.js` — disco, faixa curva e o Eclipse em partículas (WebGL)
- `js/garage.js` — GT3 RS em 3D do portfólio
- `js/particles.js` + `js/brands.js` — logos em partículas
- `assets/img/` — fotos e logo
- `vendor/lenis.min.js` — rolagem suave (MIT, ver `vendor/LENIS-LICENSE`)
- `vendor/three/` — three.js r165 e o GLTFLoader (MIT, ver `vendor/three/LICENSE`)

Logos das marcas: [Simple Icons](https://simpleicons.org) (CC0). As marcas pertencem aos seus donos e aparecem só para indicar os carros atendidos.
