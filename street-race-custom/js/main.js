// Street Race Custom — page orchestration: start lights loader, smooth scroll, HUD (gear + km/h + tach),
// text reveals, hero motion, horizontal portfolio, particle brands and the car configurator.
import { initBrands } from './particles.js';
import { initConfigurator } from './configurator.js';
import { rev } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const WA = '5521997174825';
const params = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- WhatsApp links ---------- */
$$('[data-wa]').forEach((a) => { a.href = `https://wa.me/${WA}?text=${encodeURIComponent(a.dataset.wa)}`; });
$('#year').textContent = new Date().getFullYear();

/* ---------- scramble (HUD labels) ---------- */
const CHARS = '!<>-_\\/[]{}—=+*^?#0123456789';
function scramble(el, duration = 800) {
  const txt = el._orig ?? (el._orig = el.textContent);
  const start = performance.now();
  cancelAnimationFrame(el._raf);
  const step = (now) => {
    const t = (now - start) / duration;
    let out = '';
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i], r = i / txt.length;
      if (c === ' ' || r < t * 1.3 - 0.3) out += c;
      else if (r < t * 1.3) out += CHARS[(Math.random() * CHARS.length) | 0];
      else out += ' ';
    }
    el.textContent = out;
    if (t < 1) el._raf = requestAnimationFrame(step); else el.textContent = txt;
  };
  el._raf = requestAnimationFrame(step);
}

/* ---------- split text ---------- */
function splitChars(el, baseDelay = 0) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((word) => {
          if (!word) return;
          if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          [...word].forEach((ch) => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
  $$('.c', el).forEach((c, i) => c.style.setProperty('--i', i));
  if (baseDelay) el.style.setProperty('--base', baseDelay + 'ms');
}
$$('[data-split]').forEach((el) => splitChars(el));
$$('.ht-line').forEach((el, i) => { splitChars(el, i * 260 + 150); $$('.w', el).forEach((w) => { w.style.overflow = 'visible'; }); });

/* manifesto: word-by-word light-up on scroll */
const mani = $('#manifestoText');
const HL = ['diagnóstico', 'preciso,', 'prazo', 'cumprido,', 'galpão', 'limpo', 'orçamento', 'justo', 'performance,', 'presença'];
mani.innerHTML = mani.textContent.split(/\s+/).map((w) => `<span class="mw${HL.includes(w.toLowerCase()) ? ' hl' : ''}">${w}</span>`).join(' ');
const maniWords = $$('.mw', mani);

/* ---------- reveal on view ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('in');
    if (el.hasAttribute('data-scramble')) scramble(el);
    if (el.hasAttribute('data-count')) countUp(el);
    io.unobserve(el);
  });
}, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
$$('[data-split], .reveal, .stat, .stars, .bars, [data-count], .showcase').forEach((el) => io.observe(el));
const scrambleTargets = $$('[data-scramble]');

function countUp(el) {
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pad = +(el.dataset.pad || 0);
  const dur = reduce ? 1 : 1600, t0 = performance.now();
  const fmt = (v) => { let s = v.toFixed(dec).replace('.', ','); if (pad) s = s.padStart(pad, '0'); return s; };
  const step = (now) => {
    const t = clamp((now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
    el.textContent = fmt(to * e);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- sound toggle ---------- */
let soundOn = false;
const soundBtn = $('#soundBtn');
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  soundBtn.setAttribute('aria-pressed', String(soundOn));
  $('#soundState').textContent = soundOn ? 'ON' : 'OFF';
  if (soundOn) rev('full', { short: true });
});
$$('[data-rev]').forEach((b) => b.addEventListener('pointerenter', () => { if (soundOn) rev('valve', { short: true }); }));
$$('.wave-bars').forEach((w) => { for (let i = 0; i < 56; i++) { const b = document.createElement('i'); b.style.setProperty('--d', (Math.random() * -1.2).toFixed(2) + 's'); b.style.setProperty('--h', (0.25 + Math.random() * 0.75).toFixed(2)); w.appendChild(b); } });
$$('[data-sound]').forEach((b) => b.addEventListener('click', () => {
  const ms = rev(b.dataset.sound);
  const card = b.closest('.svc');
  b.classList.add('is-playing'); if (card) card.classList.add('playing');
  setTimeout(() => { b.classList.remove('is-playing'); if (card) card.classList.remove('playing'); }, ms);
}));

/* ---------- mobile menu ---------- */
const burger = $('#burger'), menu = $('#mobileMenu');
const setMenu = (open) => {
  burger.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
  menu.setAttribute('aria-hidden', String(!open));
  if (lenis) open ? lenis.stop() : lenis.start();
};
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
$$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));

/* ---------- smooth scroll ---------- */
let lenis = null;
function initLenis() {
  if (reduce || !window.Lenis) return;
  lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  const target = id === '#' ? null : $(id);
  if (!target) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(target, { offset: id === '#inicio' ? 0 : -60, duration: 1.6 });
  else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
});

/* ---------- custom cursor + magnetic + tilt ---------- */
if (fine && !reduce) {
  document.documentElement.classList.add('has-cursor');
  const cur = $('.cursor'), ring = $('.cursor-ring'), dot = $('.cursor-dot');
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  addEventListener('pointerdown', () => cur.classList.add('is-down'));
  addEventListener('pointerup', () => cur.classList.remove('is-down'));
  document.addEventListener('pointerover', (e) => cur.classList.toggle('is-hover', !!e.target.closest('a, button, [role=button], .bcell, input, select, label')));
  const tick = () => {
    rx = lerp(rx, mx, 0.2); ry = lerp(ry, my, 0.2);
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    requestAnimationFrame(tick);
  };
  tick();

  $$('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * 0.22}px, ${dy * 0.3}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
      el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 6}deg) rotateY(${(px - 0.5) * 8}deg) translateZ(0)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // hero car parallax
  const hero = $('.hero'), heroImg = $('.hero-car img');
  hero.addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    heroImg.style.setProperty('--mx', `${-x * 22}px`); heroImg.style.setProperty('--my', `${-y * 14}px`);
  });
}

/* ---------- hero speed lines (canvas) ---------- */
const speed = { v: 0 };
function initSpeedlines() {
  const cv = $('#speedlines'); if (!cv || reduce) return;
  const ctx = cv.getContext('2d');
  let W, H, dpr;
  const N = innerWidth < 700 ? 60 : 140;
  const P = Array.from({ length: N }, () => reset({}, true));
  function reset(p, init) {
    p.a = Math.random() * Math.PI * 2;
    p.d = init ? Math.random() * 0.9 : Math.random() * 0.05;
    p.s = 0.002 + Math.random() * 0.006;
    p.c = Math.random() < 0.5 ? '196,248,42' : Math.random() < 0.6 ? '255,43,214' : '255,255,255';
    p.w = Math.random() * 1.6 + 0.4;
    return p;
  }
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.width = cv.offsetWidth * dpr; H = cv.height = cv.offsetHeight * dpr; };
  size(); addEventListener('resize', size);
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
  const draw = () => {
    requestAnimationFrame(draw);
    if (!visible) return;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.42, R = Math.hypot(W, H) * 0.6;
    const boost = 1 + Math.min(6, Math.abs(speed.v) * 0.06);
    for (const p of P) {
      p.d += p.s * boost * (0.4 + p.d * 2);
      if (p.d > 1) reset(p);
      const r1 = p.d * R, r0 = Math.max(0, r1 - (20 + p.d * 160) * dpr * (0.6 + boost * 0.3));
      const ca = Math.cos(p.a), sa = Math.sin(p.a);
      ctx.strokeStyle = `rgba(${p.c},${Math.min(0.55, p.d * 0.8)})`;
      ctx.lineWidth = p.w * dpr * (0.5 + p.d);
      ctx.beginPath(); ctx.moveTo(cx + ca * r0, cy + sa * r0 * 0.62); ctx.lineTo(cx + ca * r1, cy + sa * r1 * 0.62); ctx.stroke();
    }
  };
  draw();
}

/* ---------- hero dial: rotates through the specialities ---------- */
function initDial() {
  const items = $$('#dialItems li');
  const N = items.length, STEP = 8;
  items.forEach((li, i) => li.style.setProperty('--n', i));
  let c = 2;
  const rel = (n, center) => ((n - center + 2 + N * 2) % N) - 2;
  const place = (center, prevCenter) => {
    items.forEach((li, n) => {
      const r = rel(n, center);
      const jumped = prevCenter !== undefined && rel(n, prevCenter) === -2 && r === 2;
      if (jumped) { li.classList.add('jump'); void li.offsetWidth; }
      li.style.setProperty('--a', `${r * STEP}deg`);
      li.classList.toggle('on', r === 0);
      li.classList.toggle('edge', Math.abs(r) === 2);
      if (jumped) requestAnimationFrame(() => requestAnimationFrame(() => li.classList.remove('jump')));
    });
  };
  place(c);
  setTimeout(() => setInterval(() => { if (!document.hidden) { const p = c; c = (c + 1) % N; place(c, p); } }, 2200), 2500);
}

/* ---------- horizontal portfolio ---------- */
const proj = $('.projects'), track = $('#projectsTrack');
let projOverflow = 0;
const isWide = () => innerWidth > 860;
function sizeProjects() {
  if (!isWide()) { proj.style.height = ''; projOverflow = 0; track.style.transform = ''; return; }
  projOverflow = Math.max(0, track.scrollWidth - innerWidth);
  proj.style.height = `${innerHeight + projOverflow}px`;
}

/* ---------- scroll-driven frame ---------- */
const nav = $('#nav'), tach = $('#tachFill'), gearEl = $('#gear'), kmhEl = $('#kmh');
const sections = $$('[data-gear]');
const navLinks = $$('.nav-links a');
const showcase = $('.showcase'), lineDraws = $$('#lineart .draw'), showBg = $('.showcase-bg'), ruler = $('.ruler');
let lastY = scrollY, lastT = performance.now(), gear = 'N', kmh = 0, hidden = false;

function frame(now) {
  const y = scrollY, dt = Math.max(1, now - lastT);
  const v = ((y - lastY) / dt) * 1000; // px/s
  lastY = y; lastT = now;
  speed.v = lerp(speed.v, v / 60, 0.15);
  const max = document.documentElement.scrollHeight - innerHeight;
  tach.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  // nav state
  nav.classList.toggle('is-solid', y > 40);
  const hide = v > 400 && y > innerHeight * 0.8 && !$('.mobile-menu.open');
  if (hide !== hidden && Math.abs(v) > 150) { hidden = hide; nav.classList.toggle('is-hidden', hidden); }

  // gear + km/h
  const mid = innerHeight * 0.5;
  let cur = sections[0];
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid) cur = s; }
  const g = cur.dataset.gear;
  if (g !== gear) {
    gear = g; gearEl.textContent = g; gearEl.classList.remove('shift'); void gearEl.offsetWidth; gearEl.classList.add('shift');
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + cur.id));
  }
  kmh = lerp(kmh, Math.min(320, Math.abs(v) * 0.09), 0.08);
  kmhEl.textContent = String(Math.round(kmh)).padStart(3, '0');

  // manifesto words
  const mr = mani.getBoundingClientRect();
  const mp = clamp((innerHeight * 0.85 - mr.top) / (mr.height + innerHeight * 0.35));
  const lit = Math.round(mp * maniWords.length);
  maniWords.forEach((w, i) => w.classList.toggle('lit', i < lit));

  // showcase: draw the line-art, slide the giant word
  const sr = showcase.getBoundingClientRect();
  const sp = clamp((innerHeight - sr.top) / (innerHeight * 0.9));
  lineDraws.forEach((p, i) => p.style.setProperty('--draw', String(1 - clamp(sp * 1.3 - i * 0.05))));
  showBg.style.setProperty('--bgx', `${(0.5 - clamp((innerHeight - sr.top) / (sr.height + innerHeight))) * 30}%`);

  // portfolio horizontal travel
  if (projOverflow) {
    const pr = proj.getBoundingClientRect();
    const pp = clamp(-pr.top / (pr.height - innerHeight));
    track.style.transform = `translate3d(${-pp * projOverflow}px,0,0)`;
  }
  // brand ruler drift
  const rr = ruler.getBoundingClientRect();
  ruler.style.setProperty('--rx', `${(rr.top / innerHeight - 0.5) * -60}px`);

  requestAnimationFrame(frame);
}

/* ---------- loader: F1-style start lights ---------- */
async function runLoader() {
  const loader = $('#loader');
  const lights = $$('.lights span');
  const pct = $('#loaderPct'), txt = $('#loaderTxt');
  const heroImg = $('.hero-car img');
  const assets = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve(),
  ]);
  const skip = params.has('nointro') || reduce;
  if (!skip) {
    const words = ['Aquecendo motor', 'Calibrando turbo', 'Pressão de óleo ok', 'Pneus na temperatura', 'Alinhando no grid'];
    for (let i = 0; i < lights.length; i++) {
      await wait(380);
      lights[i].classList.add('on');
      pct.textContent = `${(i + 1) * 20}%`;
      txt.textContent = words[i];
    }
    await assets;
    await wait(400 + Math.random() * 500);
    lights.forEach((l) => l.classList.remove('on'));
    $('.lights').classList.add('go');
    txt.textContent = 'Largada'; pct.textContent = '';
    loader.classList.add('is-go');
    if (soundOn) rev('valve');
    await wait(380);
  } else { await assets; }
  loader.classList.add('done');
  document.body.classList.remove('is-loading');
  document.body.classList.add('is-ready');
  scrambleTargets.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) { scramble(el, 900); } });
  setTimeout(() => loader.remove(), 1000);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- boot ---------- */
window.addEventListener('load', sizeProjects);
addEventListener('resize', sizeProjects);
initLenis();
if (lenis) { const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
initSpeedlines();
initDial();
initBrands($('#brandGrid'));
initConfigurator({ isSoundOn: () => soundOn });
sizeProjects();
requestAnimationFrame(frame);
runLoader();
