// Portfolio: Porsche 911 GT3 RS photo viewer. Drag (or swipe) the photo to "turn" the car
// through its angles; arrows, keyboard and the angle buttons work too.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function initGarage() {
  const stage = $('#garageStage');
  if (!stage) return;
  const shots = $$('.gshot', stage);
  const views = $$('[data-view]', stage);
  const count = $('#garageCount');
  const N = shots.length;
  let cur = 0;

  const show = (i) => {
    cur = (i + N) % N;
    shots.forEach((s, k) => s.classList.toggle('on', k === cur));
    views.forEach((b, k) => b.setAttribute('aria-pressed', String(k === cur)));
    if (count) count.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
  };

  views.forEach((b, k) => b.addEventListener('click', () => { show(k); stage.classList.add('used'); }));
  $('#garagePrev').addEventListener('click', () => { show(cur - 1); stage.classList.add('used'); });
  $('#garageNext').addEventListener('click', () => { show(cur + 1); stage.classList.add('used'); });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); }
  });

  // drag / swipe: every ~90 px of horizontal travel steps one angle
  const frame = $('.garage-frame', stage);
  let down = false, startX = 0, startY = 0, moved = 0, horizontal = null;
  frame.addEventListener('pointerdown', (e) => { down = true; startX = e.clientX; startY = e.clientY; moved = 0; horizontal = null; });
  frame.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (horizontal === null && Math.abs(dx) + Math.abs(dy) > 8) {
      horizontal = Math.abs(dx) > Math.abs(dy);
      if (horizontal) { frame.setPointerCapture(e.pointerId); stage.classList.add('grabbing', 'used'); }
    }
    if (!horizontal) return;
    const step = Math.trunc((dx - moved) / 90);
    if (step) { show(cur - step); moved += step * 90; }
  });
  const up = () => { down = false; stage.classList.remove('grabbing'); };
  frame.addEventListener('pointerup', up);
  frame.addEventListener('pointercancel', up);
  frame.addEventListener('dragstart', (e) => e.preventDefault());

  show(0);
}
