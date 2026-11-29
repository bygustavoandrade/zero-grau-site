import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Clock, updateTweens, tween, fit, lerp, clamp } from './anim.js';
import { ScrollController } from './scroll.js';
import { makeCompositeMaterial, Screen, updateScreen, updatePointer, Pointer } from './core.js';
import { makeCrackTexture, makeBlueNoise } from './textures.js';
import { HomeScene } from './scenes/home.js';
import { ProductsScene } from './scenes/products.js';
import { ContactScene } from './scenes/contact.js';
import { UI } from './ui.js';
import { Ambience } from './audio.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('webgl');

// ---- loader ascii (same idea as the reference loader) ----
const asciiEl = document.querySelector('.ascii');
let asciiT = 0;
// same 10-character rotating band as the reference loader, but the characters spell the brand
const LOADER_TEXT = 'ZERO GRAU ';
asciiEl.textContent = LOADER_TEXT;
const asciiTimer = setInterval(() => {
  asciiT++;
  const n = LOADER_TEXT.length, k = asciiT % n;
  asciiEl.textContent = LOADER_TEXT.slice(n - k) + LOADER_TEXT.slice(0, n - k);
}, 110);

function webglOK() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }
if (!webglOK()) { document.getElementById('nowebgl').hidden = false; clearInterval(asciiTimer); throw new Error('no webgl2'); }

const touch = matchMedia('(pointer: coarse)').matches;
const quality = params.has('q') ? +params.get('q') : (touch || Math.min(screen.width, screen.height) < 700 ? 0.5 : 1);
const dpr = window.devicePixelRatio <= 2 ? Math.min(window.devicePixelRatio, 1.15) : Math.min(window.devicePixelRatio, 1.5);

Screen.dpr = dpr;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: params.has('capture') });
renderer.setPixelRatio(dpr);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = quality > 0.6;
renderer.shadowMap.type = THREE.PCFShadowMap;

const rtOpts = () => ({ type: THREE.HalfFloatType, samples: 0, depthBuffer: true });
const size = new THREE.Vector2();
renderer.getDrawingBufferSize(size);
const rtA = new THREE.WebGLRenderTarget(size.x, size.y, rtOpts());
const rtB = new THREE.WebGLRenderTarget(size.x, size.y, rtOpts());

// ---- scenes ----
const home = new HomeScene({ quality });
const products = new ProductsScene({ renderer, quality });
const contact = new ContactScene({ quality, renderer });
const scenes = [home, products, contact];
const ctrl = new ScrollController(scenes);

// ---- post: composite (scene transition) → bloom → output ----
const composite = makeCompositeMaterial(makeCrackTexture(512), makeBlueNoise(128));
composite.uniforms.uIntro.value = 0;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType }));
composer.setPixelRatio(dpr);
composer.setSize(window.innerWidth, window.innerHeight);
const compPass = new ShaderPass(composite);
composer.addPass(compPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.85, 0.9);
{ const set = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => set(Math.round(w * 0.5), Math.round(h * 0.5)); }
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---- UI ----
const ui = new UI();
const amb = new Ambience();
home.onUIIntro = () => ui.intro();
const soundBtn = document.getElementById('sound');
soundBtn.addEventListener('click', () => {
  const on = amb.toggle();
  soundBtn.setAttribute('aria-pressed', String(!!on));
  document.getElementById('soundState').textContent = on ? 'On' : 'Off';
});

// home rest point (reference: initialScrollAutocenter .495 of the HOME scene)
const homeRest = () => (home.initialScrollAutocenter - 1 / (home.height + 1)) * (home.height + 1);
document.querySelector('[data-home]').addEventListener('click', (e) => {
  e.preventDefault();
  if (detailIndex >= 0) closeDetail();
  // go forward to the next HOME occurrence (keeps the loop direction)
  const total = ctrl.scroll.total, y = ctrl.scroll.y;
  const k = Math.ceil((y - homeRest()) / total);
  const target = homeRest() + k * total;
  ctrl.centerScroll(Math.abs(target - y) < 0.01 ? y : target, Math.min(4, 1.2 + Math.abs(target - y) * 0.35));
});

// ---- product detail ----
let detailIndex = -1;
function openDetail(i) {
  if (detailIndex >= 0) return;
  detailIndex = i;
  ctrl.blocked = true;
  // center the clicked crystal first (reference: centerDetailScene)
  const c = products.cubes[i];
  const d = (c.centeredProgress - products.progress) * (products.height + 1);
  const dur = Math.abs(d) > 0.01 ? clamp(Math.abs(d) * 4, 0.4, 1) : 0;
  if (dur) ctrl.centerScroll(ctrl.scroll.y + d, dur);
  setTimeout(() => {
    products.detailOpen = true;
    products.openDetail(i);
    tween(composite.uniforms.uDetail, { value: 1 }, { duration: 1.1, ease: 'power2.inOut' });
    setTimeout(() => ui.openDetail(i), 900);
  }, dur * 1000);
}
function closeDetail() {
  if (detailIndex < 0) return;
  ui.closeDetail();
  products.closeDetail();
  tween(composite.uniforms.uDetail, { value: 0 }, { duration: 1.25, ease: 'power2.out' });
  setTimeout(() => { products.detailOpen = false; detailIndex = -1; ctrl.blocked = false; }, 600);
}
ui.onExplore = (i) => openDetail(i);
ui.onClose = () => closeDetail();
ui.onContact = (i) => contact.setShape(i);
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 8) return;
  Pointer.nx = (e.clientX / window.innerWidth) * 2 - 1; Pointer.ny = -(e.clientY / window.innerHeight) * 2 + 1;
  if (ctrl.current === 1 && detailIndex < 0) { const i = products.pick(); if (i >= 0) openDetail(i); }
});

// ---- resize ----
function resize() {
  updateScreen();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.getDrawingBufferSize(size);
  rtA.setSize(size.x, size.y); rtB.setSize(size.x, size.y);
  composer.setSize(window.innerWidth, window.innerHeight);
  scenes.forEach((s) => s.resize());
  composite.uniforms.uAspect.value = Screen.aspect;
  ctrl.stopAutoCenter(); ctrl.scroll.targetY2 = ctrl.scroll.targetY1 = ctrl.scroll.y; ctrl.auto.lastTarget = Infinity;
}
window.addEventListener('resize', resize);
resize();

// ---- loop ----
let last = performance.now();
let started = false;
const bloomFor = (s) => (s === contact ? { strength: 0.6, threshold: 0.86 } : s === products ? { strength: 0.3, threshold: 0.95 } : { strength: 0.55, threshold: 0.88 });

function renderScene(s, rt, dt) {
  s.update(dt, ctrl.scroll.velocity);
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(s.scene, s.camera);
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  Clock.delta = dt; Clock.ratio = dt * 60; Clock.time += dt;
  updatePointer();
  updateTweens(dt);
  ctrl.update();

  const cur = ctrl.current !== null ? scenes[ctrl.current] : home;
  const nxt = ctrl.next !== null ? scenes[ctrl.next] : null;
  renderScene(cur, rtA, dt);
  if (nxt && ctrl.progressBetween > 0) renderScene(nxt, rtB, dt);
  // keep the home intro timeline running even when home isn't on screen
  if (cur !== home && nxt !== home) home.introPlayer.update(dt);
  renderer.setRenderTarget(null);

  const U = composite.uniforms;
  U.tScene1.value = rtA.texture;
  U.tScene2.value = rtB.texture;
  U.uProgress.value = nxt ? ctrl.progressBetween : 0;
  U.uProgressVel.value = ctrl.scroll.velocity;
  U.uTime.value = Clock.time;
  U.uBlueOffset.value.set(Math.random(), Math.random());
  const b1 = bloomFor(cur), b2 = nxt ? bloomFor(nxt) : b1, k = nxt ? ctrl.progressBetween : 0;
  bloom.strength = lerp(b1.strength, b2.strength, k);
  bloom.threshold = lerp(b1.threshold, b2.threshold, k);
  composer.render(dt);

  // UI state
  const atHome = cur === home && !nxt;
  ui.setHome(cur === home, home.progress > 0.25 && home.progress < 0.8 && detailIndex < 0);
  if (started && Math.abs(ctrl.scroll.y - homeRest()) > home.height * 0.25) ui.hideScrollHint();
  const labels = ui.renderHomeLabels(home.labels, cur === home && k < 0.05);
  const hud = cur === products || nxt === products ? products.hudState : [];
  ui.renderProductHud(products.hudState.map((h) => ({ ...h, visible: h.visible && (cur === products) && k < 0.2 })));
  ui.renderLines(labels, hud.map((h) => ({ ...h, visible: h.visible && cur === products && k < 0.2 })));
  document.body.classList.toggle('scene-home', cur === home && k < 0.5);
  document.body.classList.toggle('hover-crystal', cur === products && products.hoverIdx >= 0);
  ui.showContact(cur === contact && contact.contactVisible && k < 0.3);

  // ambience levels (reference: wind follows HOME progress .05-.2 in / .75-.95 out)
  if (amb.on) {
    const wind = cur === home ? fit(home.progress, 0.05, 0.2, 0, 1) * fit(home.progress, 0.75, 0.95, 1, 0) : 0;
    amb.set('wind', wind * 0.4);
    amb.set('hum', (cur === products ? 1 : 0) * 0.25);
    amb.set('pad', (cur === contact ? fit(contact.progress, 0.45, 0.6, 0, 1) : 0) * 0.35);
  }
  requestAnimationFrame(frame);
}

// ---- start ----
ctrl.setY(homeRest());
const startY = params.has('y') ? parseFloat(params.get('y')) : null;
function start() {
  clearInterval(asciiTimer);
  const loader = document.getElementById('loader');
  loader.classList.add('out');
  setTimeout(() => loader.remove(), 1100);
  started = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (params.has('nointro') || reduce || startY !== null) {
    home.skipIntro();
    composite.uniforms.uIntro.value = 1;
    ui.intro();
    ctrl.blocked = false;
    if (startY !== null) ctrl.setY(startY);
  } else {
    tween(composite.uniforms.uIntro, { value: 1 }, { duration: 1, ease: 'inOut3' });
    home.playIntro();
    setTimeout(() => { ctrl.blocked = false; }, 5000);
  }
}
// expose for automated capture
window.__zg = { ctrl, home, products, contact, scenes, setY: (y) => ctrl.setY(y), get ready() { return started; } };

requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
document.fonts.ready.then(() => setTimeout(start, 400));
