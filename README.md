# ZERO GRAU — site

Site experimental de rolagem em 3D (three.js) para a ZERO GRAU, venda de ar-condicionado novo.
Uma criação Base Studio.

## Como rodar em outro computador

O site é estático (sem build). Precisa apenas de um servidor local, porque os módulos JavaScript não abrem direto pelo `file://`.

1. Baixe o projeto:
   ```powershell
   gh repo clone bygustavoandrade/zero-grau-site
   ```
   (ou, no GitHub, **Code → Download ZIP** e descompacte)
2. Entre na pasta:
   ```powershell
   cd zero-grau-site
   ```
3. Inicie o servidor (precisa do Python instalado):
   ```powershell
   python -m http.server 5173
   ```
   Sem Python, com Node.js instalado:
   ```powershell
   npx serve -l 5173
   ```
4. Abra **http://localhost:5173** no Chrome ou Edge.

## Dicas para gravar vídeos

- Use o Chrome/Edge em tela cheia (F11) e espere a animação de entrada terminar (~5 s) antes de rolar.
- `http://localhost:5173/?nointro` pula a animação de entrada.
- Para qualidade máxima em PC com placa de vídeo boa: `http://localhost:5173/?q=1`.
- A rolagem é feita pela roda do mouse (ou setas ↑ ↓); o site volta para a HOME no final (loop).

## Estrutura

- `index.html`, `css/style.css` — página e interface
- `js/main.js` — renderização, transições e interface
- `js/scroll.js` — rolagem virtual em loop
- `js/scenes/home.js` — HOME (condensadora de gelo na neve)
- `js/scenes/products.js` — produtos (blocos de gelo com os aparelhos)
- `js/scenes/contact.js`, `js/scenes/portal.js` — portais e sala de contato
- `assets/products/` — fotos dos aparelhos (fundo removido)
- `vendor/three/` — three.js r165 (licença MIT, ver `vendor/three/LICENSE`)
