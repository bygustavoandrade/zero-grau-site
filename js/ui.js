// HTML UI layer: scramble text reveal, home block labels, product HUD, detail panel, contact carousel.
import { PRODUCTS } from './scenes/products.js';

const CHARS = '!<>-_\\/[]{}—=+*^?#________0123456789';

export function scramble(el, { duration = 700, delay = 0, fresh = false } = {}) {
  if (fresh || !el._orig) { cancelAnimationFrame(el._raf); el._orig = el.innerHTML; }
  const html = el._orig;
  // keep <br> tags: scramble text nodes only
  const parts = html.split(/(<br\s*\/?>)/i);
  const start = performance.now() + delay;
  cancelAnimationFrame(el._raf);
  const step = (now) => {
    const t = Math.max(0, now - start) / duration;
    if (now < start) { el.innerHTML = parts.map((p) => (p.startsWith('<') ? p : p.replace(/[^\s]/g, ' '))).join(''); el._raf = requestAnimationFrame(step); return; }
    let out = '';
    parts.forEach((p) => {
      if (p.startsWith('<')) { out += p; return; }
      const txt = p.replace(/&amp;/g, '&').replace(/&#8209;/g, '‑');
      for (let i = 0; i < txt.length; i++) {
        const c = txt[i];
        const reveal = i / Math.max(1, txt.length);
        if (c === ' ' || reveal < t * 1.25 - 0.25) out += c === '&' ? '&amp;' : c;
        else if (reveal < t * 1.25) out += CHARS[(Math.random() * CHARS.length) | 0].replace('<', '&lt;').replace('>', '&gt;');
        else out += ' ';
      }
    });
    el.innerHTML = out;
    if (t < 1) el._raf = requestAnimationFrame(step); else el.innerHTML = html;
  };
  el._raf = requestAnimationFrame(step);
}

const $ = (s) => document.querySelector(s);

export class UI {
  constructor() {
    this.body = document.body;
    this.svg = $('#hudLines');
    this.homeLabels = $('#homeLabels');
    this.productHud = $('#productHud');
    this.credits = $('#credits');
    this.scrollHint = $('#scrollHint');
    this.contact = $('#contactHud');
    this.detail = $('#detail');
    this.labelEls = [];
    for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.className = 'hl'; this.homeLabels.appendChild(d); this.labelEls.push(d); }
    this.lineEls = [];
    this.hud = PRODUCTS.map((p, i) => {
      const title = document.createElement('div'); title.className = 'ph ph-title';
      title.innerHTML = `${p.code}<br>${p.short}`;
      const temp = document.createElement('div'); temp.className = 'ph ph-temp';
      temp.innerHTML = `TEMP <span class="tv">0.00°</span><br>+ <span class="d">${p.btu}</span>`;
      const cat = document.createElement('div'); cat.className = 'ph ph-cat';
      cat.textContent = p.category;
      const explore = document.createElement('div'); explore.className = 'ph ph-explore';
      explore.innerHTML = `<b>◆</b> ${p.btu}<br>Clique para explorar`;
      explore.addEventListener('click', () => this.onExplore && this.onExplore(i));
      [cat, title, temp, explore].forEach((e) => this.productHud.appendChild(e));
      return { cat, title, temp, explore, tempSpan: temp.querySelector('.tv'), on: false };
    });
    for (let i = 0; i < 12; i++) {
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('stroke', 'rgba(255,255,255,0.75)'); l.setAttribute('stroke-width', '1');
      this.svg.appendChild(l); this.lineEls.push(l);
    }
    // contact carousel
    this.contacts = [
      { name: 'WhatsApp', sub: '(21) 99999-9999', href: 'https://wa.me/5521999999999?text=Ol%C3%A1%2C%20Zero%20Grau!%20Quero%20um%20or%C3%A7amento%20de%20ar-condicionado.' },
      { name: 'Instagram', sub: '@zerograu.ar', href: 'https://instagram.com/' },
      { name: 'E-mail', sub: 'contato@zerograu.com.br', href: 'mailto:contato@zerograu.com.br' },
    ];
    this.cIndex = 0;
    $('#cPrev').addEventListener('click', () => this.setContact((this.cIndex + 2) % 3));
    $('#cNext').addEventListener('click', () => this.setContact((this.cIndex + 1) % 3));
    this.setContact(0, true);
    $('#detailClose').addEventListener('click', () => this.onClose && this.onClose());
    // "Adicionar ao carrinho": simple cart kept in the browser (localStorage)
    $('#detailCart').addEventListener('click', () => {
      const p = PRODUCTS[this.detailIndex];
      if (!p) return;
      let cart = [];
      try { cart = JSON.parse(localStorage.getItem('zg-cart') || '[]'); } catch {}
      const item = cart.find((c) => c.code === p.code);
      if (item) item.qty += 1; else cart.push({ code: p.code, name: p.name, btu: p.btu, qty: 1 });
      try { localStorage.setItem('zg-cart', JSON.stringify(cart)); } catch {}
      const total = cart.reduce((n, c) => n + c.qty, 0);
      $('#cartMsg').innerHTML = `✓ Adicionado ao carrinho — <b>${total}</b> ${total === 1 ? 'item' : 'itens'}`;
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.detailOn) this.onClose && this.onClose(); });
  }

  setContact(i, silent) {
    this.cIndex = i;
    const c = this.contacts[i];
    $('#cName').textContent = c.name;
    $('#cSub').textContent = c.sub;
    $('#cCount').textContent = `${i + 1}/3`;
    const a = $('#cLink'); a.href = c.href;
    if (c.href.startsWith('mailto')) a.removeAttribute('target'); else a.setAttribute('target', '_blank');
    if (!silent) { scramble($('#cName'), { duration: 450, fresh: true }); this.onContact && this.onContact(i); }
  }

  intro() {
    this.body.classList.add('ui-in');
    document.querySelectorAll('[data-scramble]').forEach((el, i) => scramble(el, { delay: i * 90, duration: 800 }));
  }

  setHome(at, manifestoOn) {
    const was = this.body.classList.contains('at-home');
    this.body.classList.toggle('at-home', at && manifestoOn);
    if (!was && at && manifestoOn && this.body.classList.contains('ui-in')) document.querySelectorAll('.home-only [data-scramble]').forEach((el, i) => scramble(el, { delay: i * 70, duration: 600 }));
  }
  hideScrollHint() { this.scrollHint.classList.add('hidden'); }

  renderHomeLabels(labels, show) {
    this.labelEls.forEach((el, i) => {
      const l = labels[i];
      if (!show || !l) { el.style.opacity = 0; return; }
      el.style.opacity = l.a;
      el.style.transform = `translate(${l.x}px, ${l.y}px) translate(-50%, -150%)`;
      if (el.textContent !== l.text) el.textContent = l.text;
    });
    return show ? labels.slice(0, 4) : [];
  }

  renderLines(homeLabels, hud) {
    let k = 0;
    const BABY = 'rgb(168,214,255)', WHITE = 'rgba(255,255,255,0.75)';
    const set = (x1, y1, x2, y2, o = 0.75, color = WHITE) => {
      const l = this.lineEls[k++]; if (!l) return;
      l.setAttribute('stroke', color);
      l.setAttribute('stroke-width', color === BABY ? '1.6' : '1');
      l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); l.setAttribute('stroke-opacity', o);
    };
    // plexus between home labels
    for (let i = 0; i + 1 < homeLabels.length; i++) set(homeLabels[i].x, homeLabels[i].y, homeLabels[i + 1].x, homeLabels[i + 1].y, Math.min(homeLabels[i].a, homeLabels[i + 1].a) * 0.95, BABY);
    // product HUD connectors
    hud.forEach((h) => {
      if (!h.visible) return;
      set(h.title.x + 150, h.title.y, h.center.x - 20, h.center.y - 60, 0.6);
      set(h.explore.x - 165, h.explore.y + 4, h.explore.x - 210, h.explore.y + 4, 0.0);
      set(h.explore.x, h.explore.y + 6, h.explore.x + 8, h.explore.y + 70, 0.6);
      set(h.temp.x - 6, h.temp.y - 4, h.center.x + 40, h.center.y - 110, 0.9, BABY);
    });
    for (; k < this.lineEls.length; k++) this.lineEls[k].setAttribute('stroke-opacity', 0);
  }

  renderProductHud(state) {
    state.forEach((s, i) => {
      const h = this.hud[i];
      const on = s.visible;
      if (on !== h.on) {
        h.on = on;
        [h.cat, h.title, h.temp, h.explore].forEach((e) => e.classList.toggle('on', on));
        if (on) { scramble(h.title, { duration: 500 }); scramble(h.explore, { duration: 500, delay: 120 }); scramble(h.cat, { duration: 650, delay: 60 }); }
      }
      if (!on && !h.title.classList.contains('on')) return;
      const tw = h.title.offsetWidth, th = h.title.offsetHeight, ew = h.explore.offsetWidth;
      h.title.style.transform = `translate(${s.title.x}px, ${s.title.y - th}px)`;
      h.temp.style.transform = `translate(${s.temp.x}px, ${s.temp.y}px)`;
      h.explore.style.transform = `translate(${s.explore.x - ew}px, ${s.explore.y}px)`;
      const cw = h.cat.offsetWidth, mx = Math.max(12, Math.min(s.cat.x, window.innerWidth - 12) - cw);
      h.cat.style.transform = `translate(${Math.min(mx, window.innerWidth - cw - 12)}px, ${s.cat.y}px)`;
      if (h.tempSpan) h.tempSpan.textContent = s.tempValue + '°';
      s.title.x += 0; s.title.w = tw;
    });
  }

  showContact(on) { this.contact.classList.toggle('on', on); }

  openDetail(i) {
    const p = PRODUCTS[i];
    $('#detailCode').textContent = `${p.code} — ${p.category} — ${p.btu}`;
    $('#detailTitle').textContent = p.name;
    $('#detailText').textContent = p.summary;
    $('#detailSpecs').innerHTML = p.specs.map((s) => `<li>${s}</li>`).join('');
    // "Comprar agora": finishes the purchase with the sales team (no online checkout yet)
    const msg = encodeURIComponent(`Olá, Zero Grau! Quero comprar agora o ar-condicionado ${p.name} ${p.btu}.`);
    $('#detailBuy').href = `https://wa.me/5521999999999?text=${msg}`;
    this.detailIndex = i;
    $('#cartMsg').textContent = '';
    this.detail.classList.add('on'); this.detail.setAttribute('aria-hidden', 'false');
    this.detailOn = true;
    scramble($('#detailCode'), { duration: 500, fresh: true });
    scramble($('#detailTitle'), { duration: 700, fresh: true });
    this.detail.querySelector('.detail-inner').scrollTop = 0;
  }
  closeDetail() { this.detail.classList.remove('on'); this.detail.setAttribute('aria-hidden', 'true'); this.detailOn = false; }
}
