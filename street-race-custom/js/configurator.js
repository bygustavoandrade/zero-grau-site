// "Monte o seu carro": paint, lights, engine, exhaust, suspension and extras.
// The preview repaints the real photo; the build is sent to WhatsApp at the end.
import { Painter } from './paint.js';
import { rev } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const WA = '5521997174825';

const COLORS = [
  { id: 'roxo', name: 'Roxo Street', hex: '#6a1fd1', original: true },
  { id: 'lima', name: 'Verde Limão', hex: '#b8f21c' },
  { id: 'rosa', name: 'Rosa Neon', hex: '#ff2bb4' },
  { id: 'azul', name: 'Azul Nitro', hex: '#1d5cff' },
  { id: 'vermelho', name: 'Vermelho Corsa', hex: '#d8121f' },
  { id: 'laranja', name: 'Laranja Fire', hex: '#ff6410' },
  { id: 'amarelo', name: 'Amarelo Track', hex: '#ffc812' },
  { id: 'verde', name: 'Verde Britânico', hex: '#0f5a36' },
  { id: 'nardo', name: 'Cinza Nardo', hex: '#8b9096' },
  { id: 'preto', name: 'Preto Profundo', hex: '#101014' },
  { id: 'branco', name: 'Branco Gelo', hex: '#f1f3f6' },
];
const FINISHES = [
  { id: 'gloss', name: 'Brilho' },
  { id: 'metal', name: 'Metálico' },
  { id: 'matte', name: 'Fosco' },
  { id: 'chameleon', name: 'Camaleão' },
];
const DRLS = [
  { id: 'orig', name: 'Original', hex: '#ff5a2a', original: true },
  { id: 'gelo', name: 'Branco Gelo', hex: '#e8f6ff' },
  { id: 'azul', name: 'Azul Laser', hex: '#2b8bff' },
  { id: 'lima', name: 'Verde Limão', hex: '#b6ff2a' },
  { id: 'roxo', name: 'Roxo', hex: '#a24bff' },
  { id: 'rosa', name: 'Rosa', hex: '#ff2bd6' },
];
const ENGINES = {
  turbo: [
    { id: 'orig', name: 'Original', desc: 'Mantém o motor como saiu de fábrica.', fx: {} },
    { id: 's1', name: 'Stage 1 — Remap', desc: 'Reprogramação da central, sem trocar peças.', tag: 'Mais pedido', fx: { pot: 20, tor: 22 } },
    { id: 's2', name: 'Stage 2', desc: 'Remap + admissão, downpipe e escape.', fx: { pot: 34, tor: 36, ron: 8 } },
    { id: 's3', name: 'Stage 3 — Turbo maior', desc: 'Upgrade de turbina e preparação completa.', tag: 'Projeto', fx: { pot: 52, tor: 48, ron: 14, exc: 12 } },
  ],
  aspirado: [
    { id: 'orig', name: 'Original', desc: 'Mantém o motor como saiu de fábrica.', fx: {} },
    { id: 'remap', name: 'Remap', desc: 'Ajuste fino da central para resposta e torque.', fx: { pot: 8, tor: 9 } },
    { id: 'prep', name: 'Preparação aspirada', desc: 'Admissão, comando e escape trabalhando juntos.', fx: { pot: 22, tor: 16, ron: 12 } },
    { id: 'turbo', name: 'Turbinar', desc: 'Kit turbo completo, montado e acertado aqui.', tag: 'Projeto', fx: { pot: 52, tor: 52, ron: 12, exc: 12 } },
  ],
};
const EXHAUSTS = [
  { id: 'stock', name: 'Original', desc: 'Silencioso de fábrica.', fx: {} },
  { id: 'sport', name: 'Abafador esportivo inox', desc: 'Ronco mais grave, sem incomodar no dia a dia.', fx: { ron: 25, pot: 2 } },
  { id: 'full', name: 'Full inox', desc: 'Sistema completo em inox, fluxo livre.', tag: 'Carro-chefe', fx: { ron: 44, pot: 5, est: 6 } },
  { id: 'valve', name: 'Full inox com válvula', desc: 'Discreto ou bravo: você escolhe no botão.', fx: { ron: 58, pot: 5, est: 8, exc: 8 } },
];
const SUSPS = [
  { id: 'orig', name: 'Original', desc: 'Altura e acerto de fábrica.', fx: {} },
  { id: 'molas', name: 'Molas esportivas', desc: 'Rebaixa e firma sem mudar o resto.', fx: { han: 16, est: 6 } },
  { id: 'rosca', name: 'Suspensão de rosca', desc: 'Altura regulável e acerto de pista.', fx: { han: 34, est: 10 } },
  { id: 'ar', name: 'Suspensão a ar', desc: 'Lá embaixo parado, na altura certa rodando.', fx: { han: 14, est: 22, exc: 12 } },
];
const EXTRAS = [
  { id: 'pincas', name: 'Pinças de freio pintadas', desc: 'Na cor que contrasta com o carro.', fx: { est: 5 } },
  { id: 'p3d', name: 'Peças em impressão 3D', desc: 'Acabamentos e peças sob medida.', fx: { est: 5, exc: 12 } },
  { id: 'funilaria', name: 'Funilaria e correção', desc: 'Lataria alinhada antes da pintura.', fx: { est: 6 } },
  { id: 'pops', name: 'Pops & bangs no remap', desc: 'Estalos no alívio do acelerador.', fx: { ron: 12, exc: 4 } },
];
const STATS = [
  { id: 'pot', name: 'Potência', base: 40 },
  { id: 'tor', name: 'Torque', base: 40 },
  { id: 'ron', name: 'Ronco', base: 22 },
  { id: 'han', name: 'Curva', base: 40 },
  { id: 'est', name: 'Estilo', base: 45 },
  { id: 'exc', name: 'Exclusivo', base: 30 },
];

export function initConfigurator({ isSoundOn }) {
  const state = {
    color: 'roxo', finish: 'gloss', drl: 'orig', asp: 'turbo', engine: 's1', exhaust: 'full', susp: 'rosca', height: 30, extras: new Set(),
  };
  const buildId = 'SRC-' + String(Math.floor(1000 + Math.random() * 9000));
  $('#buildId').textContent = 'BUILD #' + buildId;

  // ---------- painter ----------
  const base = $('#paintBase'), next = $('#paintNext'), sweep = $('#paintSweep');
  const painter = new Painter();
  let ready = false, queued = false, animating = false;
  const paintSpec = () => {
    const c = COLORS.find((x) => x.id === state.color);
    const f = state.finish;
    return { hex: c.hex, finish: f, original: c.original && f === 'gloss', hue: c.id === 'roxo' ? 270 : undefined };
  };
  const drlSpec = () => DRLS.find((x) => x.id === state.drl);
  painter.init('assets/img/bmw-m2-roxo.webp', 'assets/img/bmw-m2-mask.png').then(() => {
    ready = true;
    painter.render(base, paintSpec(), drlSpec());
  }).catch(() => {
    // (e.g. opened from file://) – show the plain photo
    const img = new Image(); img.src = 'assets/img/bmw-m2-roxo.webp';
    img.onload = () => { base.width = img.naturalWidth; base.height = img.naturalHeight; base.getContext('2d').drawImage(img, 0, 0); };
  });
  const repaint = () => {
    if (!ready) return;
    if (animating) { queued = true; return; }
    animating = true;
    painter.render(next, paintSpec(), drlSpec());
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reduce ? 1 : 750;
    const anim = next.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: dur, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
    sweep.animate([{ left: '0%', opacity: 1 }, { left: '100%', opacity: 1 }, { left: '100%', opacity: 0 }], { duration: dur + 120, easing: 'cubic-bezier(.76,0,.24,1)' });
    anim.onfinish = () => {
      base.getContext('2d').drawImage(next, 0, 0);
      anim.cancel();
      animating = false;
      if (queued) { queued = false; repaint(); }
    };
  };
  const updateStageLabel = () => {
    const c = COLORS.find((x) => x.id === state.color), f = FINISHES.find((x) => x.id === state.finish);
    $('#stageColor').textContent = `${c.name} · ${f.name}`;
  };

  // ---------- builders ----------
  const swatch = (item, group, light) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sw' + (light ? ' light' : '');
    b.style.setProperty('--c', item.hex);
    b.innerHTML = `<i class="dot"></i><span>${item.name}${item.original ? '<br><small>original</small>' : ''}</span>`;
    b.dataset.id = item.id;
    b.setAttribute('aria-pressed', String(state[group] === item.id));
    b.addEventListener('click', () => { state[group] = item.id; syncPressed(b.parentElement, item.id); onChange(group); });
    return b;
  };
  const segBtn = (item, group) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = item.name; b.dataset.id = item.id;
    b.setAttribute('aria-pressed', String(state[group] === item.id));
    b.addEventListener('click', () => { state[group] = item.id; syncPressed(b.parentElement, item.id); onChange(group); });
    return b;
  };
  const optBtn = (item, group, playable) => {
    const b = document.createElement('div');
    b.className = 'opt'; b.dataset.id = item.id; b.setAttribute('role', 'button'); b.tabIndex = 0;
    b.setAttribute('aria-pressed', String(state[group] === item.id));
    b.innerHTML = `<span class="radio" aria-hidden="true"></span><span><strong>${item.name}</strong><small>${item.desc}</small></span>` +
      (playable ? `<button type="button" class="play" aria-label="Ouvir ${item.name}">▶</button>` : item.tag ? `<span class="tag">${item.tag}</span>` : '<span></span>');
    const pick = () => { state[group] = item.id; syncPressed(b.parentElement, item.id); onChange(group); };
    b.addEventListener('click', (e) => { if (e.target.closest('.play')) return; pick(); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    if (playable) {
      const pl = b.querySelector('.play');
      pl.addEventListener('click', () => {
        pick();
        const ms = rev(item.id);
        pl.classList.add('is-playing');
        setTimeout(() => pl.classList.remove('is-playing'), ms);
      });
    }
    return b;
  };
  const syncPressed = (wrap, id) => wrap.querySelectorAll('[data-id]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.id === id)));

  COLORS.forEach((c) => $('#swatches').appendChild(swatch(c, 'color')));
  const finSw = FINISHES.map((f) => segBtn(f, 'finish'));
  finSw.forEach((b) => $('#finishes').appendChild(b));
  // chameleon gets a special swatch look in the segmented control
  DRLS.forEach((d) => $('#drls').appendChild(swatch(d, 'drl', true)));
  [{ id: 'turbo', name: 'Turbo' }, { id: 'aspirado', name: 'Aspirado' }].forEach((a) => $('#aspiration').appendChild(segBtn(a, 'asp')));
  const renderEngines = () => {
    const w = $('#engineOpts'); w.innerHTML = '';
    if (!ENGINES[state.asp].some((e) => e.id === state.engine)) state.engine = ENGINES[state.asp][1].id;
    ENGINES[state.asp].forEach((e) => w.appendChild(optBtn(e, 'engine')));
  };
  renderEngines();
  EXHAUSTS.forEach((e) => $('#exhaustOpts').appendChild(optBtn(e, 'exhaust', true)));
  SUSPS.forEach((s) => $('#suspOpts').appendChild(optBtn(s, 'susp')));
  EXTRAS.forEach((x) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'check'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span class="box" aria-hidden="true">✓</span><span><strong>${x.name}</strong><small>${x.desc}</small></span>`;
    b.addEventListener('click', () => {
      state.extras.has(x.id) ? state.extras.delete(x.id) : state.extras.add(x.id);
      b.setAttribute('aria-pressed', String(state.extras.has(x.id)));
      onChange('extras');
    });
    $('#extras').appendChild(b);
  });

  // height slider + stance drawing
  const hIn = $('#height');
  const syncHeight = () => {
    hIn.style.setProperty('--p', (state.height / 80) * 100 + '%');
    $('#heightOut').textContent = state.height ? `-${state.height} mm` : 'Original';
    $('#stanceBody').style.transform = `translateY(${state.height * 0.16}px)`;
  };
  hIn.addEventListener('input', () => { state.height = +hIn.value; syncHeight(); onChange('height'); });
  syncHeight();

  // ---------- stats ----------
  const statsEl = $('#cfgStats');
  STATS.forEach((s) => {
    const li = document.createElement('li'); li.dataset.id = s.id;
    li.innerHTML = `<span>${s.name}</span><span class="meter"><i></i></span><b>0</b>`;
    statsEl.appendChild(li);
  });
  let prev = {};
  const computeStats = () => {
    const v = Object.fromEntries(STATS.map((s) => [s.id, s.base]));
    const add = (fx = {}) => Object.entries(fx).forEach(([k, n]) => { v[k] += n; });
    const c = COLORS.find((x) => x.id === state.color);
    add(c.original ? { est: 10, exc: 6 } : { est: 14, exc: 8 });
    add({ gloss: {}, metal: { est: 5 }, matte: { est: 6, exc: 10 }, chameleon: { est: 10, exc: 20 } }[state.finish]);
    if (state.drl !== 'orig') add({ est: 7, exc: 6 });
    add(ENGINES[state.asp].find((e) => e.id === state.engine).fx);
    add(EXHAUSTS.find((e) => e.id === state.exhaust).fx);
    add(SUSPS.find((e) => e.id === state.susp).fx);
    state.extras.forEach((id) => add(EXTRAS.find((e) => e.id === id).fx));
    v.est += Math.round(state.height * 0.12);
    v.han += state.height <= 50 ? Math.round(state.height * 0.08) : Math.round(4 - (state.height - 50) * 0.12);
    Object.keys(v).forEach((k) => { v[k] = Math.max(0, Math.min(100, v[k])); });
    return v;
  };
  const renderStats = () => {
    const v = computeStats();
    statsEl.querySelectorAll('li').forEach((li) => {
      const k = li.dataset.id;
      li.querySelector('i').style.setProperty('--v', v[k] / 100);
      li.querySelector('b').textContent = v[k];
      if (prev[k] !== undefined && v[k] > prev[k]) { li.classList.remove('up'); void li.offsetWidth; li.classList.add('up'); clearTimeout(li._t); li._t = setTimeout(() => li.classList.remove('up'), 900); }
    });
    prev = v;
  };

  // ---------- summary + WhatsApp ----------
  const lines = () => {
    const c = COLORS.find((x) => x.id === state.color), f = FINISHES.find((x) => x.id === state.finish);
    const d = DRLS.find((x) => x.id === state.drl);
    const e = ENGINES[state.asp].find((x) => x.id === state.engine);
    const ex = EXHAUSTS.find((x) => x.id === state.exhaust);
    const s = SUSPS.find((x) => x.id === state.susp);
    const extras = [...state.extras].map((id) => EXTRAS.find((x) => x.id === id).name);
    return [
      ['Pintura', `${c.name} — ${f.name}`],
      ['Faróis', d.name],
      ['Motor', `${state.asp === 'turbo' ? 'Turbo' : 'Aspirado'} · ${e.name}`],
      ['Escape', ex.name],
      ['Suspensão', `${s.name}${state.height ? ` · -${state.height} mm` : ''}`],
      ['Extras', extras.length ? extras.join(', ') : 'Nenhum'],
    ];
  };
  const renderSummary = () => {
    $('#summary').innerHTML = lines().map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  };

  $('#sendForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const model = $('#fModel');
    if (!model.value.trim()) {
      model.classList.remove('err'); void model.offsetWidth; model.classList.add('err'); model.focus();
      return;
    }
    const name = $('#fName').value.trim();
    const msg = [
      `Olá, Street Race Custom! Montei meu build no site (#${buildId}):`,
      '',
      `🚗 Carro: ${$('#fBrand').value} ${model.value.trim()}`,
      ...lines().map(([k, v]) => `• ${k}: ${v}`),
      '',
      name ? `Meu nome é ${name}. Podem me passar um orçamento?` : 'Podem me passar um orçamento?',
    ].join('\n');
    // plain link click (works where window.open is blocked, e.g. sandboxed previews)
    const a = document.createElement('a');
    a.href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  });
  $('#fModel').addEventListener('input', (e) => e.target.classList.remove('err'));

  // ---------- steps ----------
  const tabs = [...document.querySelectorAll('#cfgTabs button')];
  const steps = [...document.querySelectorAll('#cfgSteps .step')];
  let cur = 0;
  const go = (i) => {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === cur)); t.classList.toggle('done', k < cur); });
    steps.forEach((s, k) => s.classList.toggle('on', k === cur));
    $('#cfgProgress').style.transform = `scaleX(${(cur + 1) / steps.length})`;
    $('#cfgPrev').disabled = cur === 0;
    const nextBtn = $('#cfgNext');
    nextBtn.style.visibility = cur === steps.length - 1 ? 'hidden' : 'visible';
    nextBtn.querySelector('span').textContent = cur === steps.length - 2 ? 'Revisar e enviar →' : 'Próxima etapa →';
    // keep the active tab visible inside the (scrollable on mobile) tab bar without moving the page
    const bar = tabs[cur].parentElement, t = tabs[cur];
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
    if (cur === steps.length - 1) renderSummary();
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
  $('#cfgPrev').addEventListener('click', () => go(cur - 1));
  $('#cfgNext').addEventListener('click', () => go(cur + 1));

  function onChange(group) {
    if (group === 'asp') renderEngines();
    if (group === 'color' || group === 'finish' || group === 'drl') { repaint(); updateStageLabel(); }
    if (group === 'engine' && isSoundOn()) rev(state.exhaust, { short: true });
    if (group === 'susp') {
      const defaults = { orig: 0, molas: 30, rosca: 40, ar: 60 };
      state.height = defaults[state.susp]; hIn.value = state.height; syncHeight();
    }
    renderStats();
    renderSummary();
  }

  updateStageLabel();
  renderStats();
  renderSummary();
  go(0);
}
