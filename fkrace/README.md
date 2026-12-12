# FKRace — site

Site da **FKRace**, uma marca fictícia de preparação automotiva criada para conteúdo. *Construímos máquinas.*
Uma criação Base Studio.

## Como rodar

O site é estático (sem build), mas precisa de um servidor local, porque as partículas leem os pixels da foto e os módulos JS não abrem pelo `file://`.

1. Entre na pasta:
   ```powershell
   cd zero-grau-site/fkrace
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

- **Hero** (inspirado na referência da Tesla): título GT3 RS em painel de vidro, disco iluminado e faixa curva com as 5 especialidades. O Porsche 911 GT3 RS é 100% partículas em 3D (WebGL/three.js, ~35 mil esferas sombreadas): chega voando da esquerda, respira, gira levemente seguindo o mouse, abre espaço onde o cursor passa, vira poeira conforme a página rola (ou ao clicar) e se remonta.
- **HUD do "game"**: barra de giro (progresso da rolagem), marcha atual (cada seção é uma marcha) e km/h conforme a velocidade da rolagem.
- **Quem somos** com números, **Serviços** (escapamento em inox em destaque, motor, remap, suspensão, funilaria, peças 3D e pintura), **Projeto vitrine** com o contorno do GT3 RS desenhado em neon e 525 cv.
- **Portfólio**: Porsche 911 GT3 RS em 5 fotos (`assets/img/gt3rs/`); arrastar troca o ângulo como se girasse o carro, com setas, teclado, botões de ângulo e ficha técnica.
- **Marcas**: logos que se montam com partículas e se desintegram ao passar o mouse/tocar.
- **Nosso padrão** (4 regras da marca) e **CTA final**.
- Botão de WhatsApp fixo (abre o WhatsApp sem número, já que a marca é fictícia), botões magnéticos, rolagem suave (Lenis). Sem som.
- Visual: preto, grafite, prata e o vermelho do logo FKRace. Tipografia Unbounded (títulos), Michroma (rótulos), Manrope (texto) e Saira itálico no logo.

## Para revisar antes de publicar

- **WhatsApp**: os botões abrem o WhatsApp com a mensagem pronta, mas sem número. Para usar um número, preencha `WA` em `js/main.js` (ex.: `'5521999999999'`).
- **Imagens de terceiros**: as fotos do GT3 RS (divulgação da Porsche), usadas nas partículas do topo e no portfólio, são referências. Para uso público, confirme os direitos ou troque por imagens próprias. Os logos das marcas vêm do [Simple Icons](https://simpleicons.org) (CC0); as marcas pertencem aos seus donos.

## Estrutura

- `index.html`, `css/style.css` — página e visual
- `js/main.js` — rolagem, HUD, animações
- `js/hero.js` — disco, faixa curva e o Eclipse em partículas (WebGL)
- `js/garage.js` — galeria do GT3 RS no portfólio
- `js/particles.js` + `js/brands.js` — logos em partículas
- `assets/img/` — `gt3rs-particulas.webp` (base das partículas do topo, sem placa e espelhada) e as fotos do GT3 RS
- `vendor/lenis.min.js` — rolagem suave (MIT, ver `vendor/LENIS-LICENSE`)
- `vendor/three/` — three.js r165 (MIT, ver `vendor/three/LICENSE`)
