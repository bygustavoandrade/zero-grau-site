// Virtual looping scroll: wheel / keys / touch move a value in "screens".
// Constants are the reference's (spec.md › Sistema de rolagem).
import { Clock, clamp, lerpFPS, lerpFPSLimited, frictionFPS, tween, killTweensOf, fit, ease } from './anim.js';

export const SCROLL_MULT = 0.00075;

export class ScrollController {
  constructor(scenes) {
    this.scenes = scenes; // [{height, initialScrollAutocenter, finalScrollAutocenter, autoCenter?}]
    this.scroll = { total: 0, targetY1: 0, targetY2: 0, y: 0, velocity: 0 };
    this.auto = { needed: false, animating: false, lastTarget: 0, lastTime: 0 };
    this.blocked = true;
    this.progressBetween = 0; // uProgress
    this.current = null; this.next = null;
    this._bind();
  }
  _bind() {
    const inPanel = (e) => e.target && e.target.closest && e.target.closest('#detail');
    window.addEventListener('wheel', (e) => {
      if (inPanel(e)) return;
      e.preventDefault();
      if (this.blocked) return;
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 33; else if (e.deltaMode === 2) d *= window.innerHeight;
      this.stopAutoCenter();
      this.scroll.targetY2 += d * SCROLL_MULT;
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (this.blocked) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { this.stopAutoCenter(); this.scroll.targetY2 += 150 * SCROLL_MULT * (e.key === 'ArrowDown' ? 1 : 4); }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') { this.stopAutoCenter(); this.scroll.targetY2 -= 150 * SCROLL_MULT * (e.key === 'ArrowUp' ? 1 : 4); }
    });
    // touch: drag in screen units (×1.25 like the reference)
    let lastY = null;
    window.addEventListener('touchstart', (e) => { lastY = e.touches[0].clientY; }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (lastY === null || inPanel(e)) return;
      const y = e.touches[0].clientY;
      const dy = (lastY - y) / window.innerHeight;
      lastY = y;
      if (this.blocked) return;
      e.preventDefault();
      this.stopAutoCenter();
      this.scroll.targetY2 += dy * 1.25;
    }, { passive: false });
    window.addEventListener('touchend', () => { lastY = null; }, { passive: true });
  }
  stopAutoCenter() { if (this.auto.animating) { killTweensOf(this.scroll); this.auto.animating = false; } }
  centerScroll(y, duration) {
    const s = Math.round(y * 100) / 100;
    this.auto.animating = true;
    if (duration <= 0) {
      this.scroll.y = this.scroll.targetY1 = this.scroll.targetY2 = s; this.auto.lastTarget = s; this.auto.animating = false; return;
    }
    tween(this.scroll, { y: s }, {
      duration, ease: 'inOut3',
      onUpdate: () => { this.scroll.targetY1 = this.scroll.y; this.scroll.targetY2 = this.scroll.y; this.auto.lastTarget = this.scroll.y; },
      onComplete: () => { this.auto.animating = false; },
    });
  }
  setY(y) { this.stopAutoCenter(); this.scroll.y = this.scroll.targetY1 = this.scroll.targetY2 = y; this.auto.lastTarget = y; this.auto.needed = false; }
  update() {
    const s = this.scroll, a = this.auto;
    if (s.targetY2 !== a.lastTarget) { a.needed = true; a.lastTarget = s.targetY2; a.lastTime = Clock.time; }
    const prevY = s.y;
    if (!a.animating) {
      s.targetY1 = lerpFPSLimited(s.targetY1, s.targetY2, 0.075, 100 * SCROLL_MULT);
      s.y = lerpFPS(s.y, s.targetY1, 0.15);
      const t = 750 * SCROLL_MULT;
      s.targetY2 = clamp(s.targetY2, s.y - t, s.y + t);
      if (Math.abs(s.y - s.targetY2) < 0.1 * SCROLL_MULT) { s.y = s.targetY2; s.targetY1 = s.targetY2; }
    }
    s.velocity += Math.abs(s.y - prevY);
    s.velocity *= frictionFPS(0.98);
    s.velocity = clamp(s.velocity, 0, 1);
    if (s.velocity < 0.001) s.velocity = 0;

    s.total = 0;
    this.scenes.forEach((sc) => { sc.__top = s.total; sc.__bottom = sc.__top + sc.height; s.total += sc.height; });
    const m = s.y % s.total;
    const n = s.y >= 0 ? m : s.total - Math.abs(m);
    const r = n + 1;
    const a2 = r % s.total;
    let cur = null, nxt = null, c = 0;
    const R = (v) => Math.round(v * 100) / 100;
    this.scenes.forEach((sc, i) => {
      const mm = R(n), gg = R(a2);
      const inA = mm >= sc.__top && mm < sc.__bottom;
      const inB = gg > sc.__top && gg <= sc.__bottom;
      if (inA || inB) {
        const yy = inA ? r : a2;
        sc.progress = (yy - sc.__top) / (sc.height + 1);
        if (inA) cur = i; else { nxt = i; c = a2 - sc.__top; }
        sc.visible = true;
      } else sc.visible = false;
    });
    this.current = cur; this.next = nxt; this.progressBetween = c;

    // auto-center after 1.4 s idle
    if (a.needed && !a.animating && !this.blocked && Clock.time - a.lastTime > 1.4) {
      a.needed = false;
      const mod = s.targetY2 % s.total;
      const A = s.targetY2 >= 0 ? mod : s.total - Math.abs(mod);
      const M = (A + 1) % s.total;
      if (c % 1 !== 0 && nxt !== null) {
        // between two scenes: snap to closest edge
        let best = Infinity, v = 0;
        [cur, nxt].forEach((idx) => {
          if (idx === null) return;
          const sc = this.scenes[idx];
          const screenTop = A > M ? A - s.total : A;
          const screenBottom = screenTop + 1;
          [sc.__top, sc.__bottom].forEach((edge) => {
            [screenTop, screenBottom].forEach((sEdge) => {
              const d = edge - sEdge;
              if (Math.abs(d) < best) { best = Math.abs(d); v = d; }
            });
          });
        });
        if (v !== 0) {
          let target = s.targetY2 + v, dur = 2;
          const w = v < 0 ? cur : nxt;
          const sc = this.scenes[w];
          if (typeof sc.initialScrollAutocenter === 'number' && typeof sc.finalScrollAutocenter === 'number') {
            const Mi = 1 / (sc.height + 1);
            const off = ((w === cur ? 1 - sc.finalScrollAutocenter : sc.initialScrollAutocenter) - Mi) * (sc.height + 1);
            target += off * Math.sign(v); dur += off * 2;
          }
          this.centerScroll(target, dur);
        }
      } else if (cur !== null && this.scenes[cur].autoCenter) {
        this.scenes[cur].autoCenter(this);
      }
    }
  }
}
