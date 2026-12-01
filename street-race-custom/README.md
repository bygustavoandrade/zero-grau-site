# Street Race Custom — site

Site da Street Race Custom, oficina de alta performance e customização em Pedra de Guaratiba (RJ). *Construímos máquinas.*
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
- **Serviços**: cards com spotlight e tilt; o escapamento em inox é o destaque, com botão "Ouvir o ronco" (som sintetizado no navegador, sem arquivos de áudio).
- **Projeto vitrine**: contorno do Eclipse (traçado da própria foto) desenhado em neon conforme a rolagem.
- **Portfólio**: galeria com rolagem horizontal (arrastar no celular).
- **Marcas**: logos que se montam com partículas e se desintegram ao passar o mouse/tocar.
- **Avaliações** (5,0 no Google), **localização** com mapa e **CTA final**.
- Botão de WhatsApp fixo, som opcional (botão SOM), botões magnéticos, rolagem suave (Lenis).
- Tipografia: Unbounded (títulos), Michroma (rótulos) e Manrope (texto); o logo segue em Saira itálico. Cores: preto, grafite, prata e o verde-limão do logo.

## Para revisar antes de publicar

- **Fotos do portfólio**: as legendas (BMW M2, BMW E46, Volvo V40) são genéricas; troque pelo serviço feito em cada carro.
- **Foto do Eclipse (`assets/img/eclipse-450cv.webp`)**: é um recorte de uma foto de evento enviada como referência, não do carro da oficina, e a pintura é a do filme. Antes de publicar, troque por uma foto do Eclipse da Street Race (vista 3/4 lateral, fundo removido, mesmo nome de arquivo) — as partículas e o contorno da vitrine se ajustam sozinhos à nova imagem (o contorno precisa ser traçado de novo).
- **Avaliações**: o site mostra os 4 pontos que os clientes elogiam, sem inventar depoimentos. Com autorização, dá para colocar comentários reais do Google.

## Estrutura

- `index.html`, `css/style.css` — página e visual
- `js/main.js` — rolagem, HUD, animações
- `js/hero.js` — disco, faixa curva e o Eclipse em partículas (WebGL)
- `js/particles.js` + `js/brands.js` — logos em partículas
- `js/audio.js` — ronco sintetizado
- `assets/img/` — fotos e logo
- `vendor/lenis.min.js` — rolagem suave (MIT, ver `vendor/LENIS-LICENSE`)
- `vendor/three/` — three.js r165 (MIT, ver `vendor/three/LICENSE`)

Logos das marcas: [Simple Icons](https://simpleicons.org) (CC0). As marcas pertencem aos seus donos e aparecem só para indicar os carros atendidos.
