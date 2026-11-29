// Shared rendering pieces: camera rig, pointer, scene base, composite (scene transition) material.
import * as THREE from 'three';
import { Clock, lerpFPS, clamp } from './anim.js';

export const Pointer = { x: 0, y: 0, nx: 0, ny: 0, sx: 0, sy: 0, down: false, moved: false, client: new THREE.Vector2() };
window.addEventListener('pointermove', (e) => {
  Pointer.client.set(e.clientX, e.clientY);
  Pointer.nx = (e.clientX / window.innerWidth) * 2 - 1;
  Pointer.ny = -(e.clientY / window.innerHeight) * 2 + 1;
  Pointer.moved = true;
});
export function updatePointer() {
  Pointer.sx = lerpFPS(Pointer.sx, Pointer.nx, 0.05);
  Pointer.sy = lerpFPS(Pointer.sy, Pointer.ny, 0.05);
}

export const Screen = { w: window.innerWidth, h: window.innerHeight, aspect: window.innerWidth / window.innerHeight, mobile: false, small: false, dpr: 1 };
// drawing-buffer pixels per world unit at distance 1 for a camera (for gl_PointSize)
export const pxScale = (cam) => (Screen.h * Screen.dpr * (cam.zoom || 1)) / (2 * Math.tan((cam.fov * Math.PI) / 360));
export function updateScreen() {
  Screen.w = window.innerWidth; Screen.h = window.innerHeight; Screen.aspect = Screen.w / Screen.h;
  Screen.small = Screen.w < 1600 || Screen.h < 800;
  Screen.mobile = Screen.w < 640 || Screen.h < 640;
}
updateScreen();

// Camera rig: base position/target + pointer displacement + shake (reference: camera.displacement / shake / touchAmount)
export class CameraRig {
  constructor(fov = 45) {
    this.camera = new THREE.PerspectiveCamera(fov, Screen.aspect, 0.1, 400);
    this.basePosition = new THREE.Vector3(0, 0, 5);
    this.baseTarget = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.displacement = new THREE.Vector2(0.07, 0.025);
    this.shake = new THREE.Vector3(0.01, 0.01, 0.01);
    this.shakeSpeed = new THREE.Vector3(0.5, 0.5, 0.5);
    this.touchAmount = 1;
    this.lerpPosition = 1; this.lerpTarget = 1;
    this.up = new THREE.Vector3(0, 1, 0);
    this._pos = new THREE.Vector3(); this._tar = new THREE.Vector3();
    this._first = true;
  }
  update() {
    const c = this.camera;
    const dir = new THREE.Vector3().subVectors(this.basePosition, this.baseTarget);
    const dist = dir.length();
    dir.normalize();
    const right = new THREE.Vector3().crossVectors(this.up, dir).normalize();
    const upv = new THREE.Vector3().crossVectors(dir, right).normalize();
    const t = Clock.time;
    const dx = Pointer.sx * this.displacement.x * dist * this.touchAmount;
    const dy = Pointer.sy * this.displacement.y * dist * this.touchAmount;
    const sh = (s, sp, o) => (Math.sin(t * sp * 1.7 + o) * 0.6 + Math.sin(t * sp * 2.9 + o * 2.1) * 0.4) * s;
    const pos = this._pos.copy(this.basePosition)
      .addScaledVector(right, dx + sh(this.shake.x, this.shakeSpeed.x, 1.3) * dist)
      .addScaledVector(upv, dy + sh(this.shake.y, this.shakeSpeed.y, 4.1) * dist);
    const tar = this._tar.copy(this.baseTarget);
    if (this._first || this.lerpPosition >= 1) c.position.copy(pos); else c.position.lerp(pos, 1 - Math.pow(1 - this.lerpPosition, Clock.ratio));
    if (this._first || this.lerpTarget >= 1) this.target.copy(tar); else this.target.lerp(tar, 1 - Math.pow(1 - this.lerpTarget, Clock.ratio));
    this._first = false;
    c.up.copy(this.up);
    c.lookAt(this.target);
  }
  resize() { this.camera.aspect = Screen.aspect; this.camera.updateProjectionMatrix(); }
}

// Base class for scroll scenes
export class ScrollScene {
  constructor({ height, fov = 45 }) {
    this.height = height;
    this.progress = 0;
    this.visible = false;
    this.scene = new THREE.Scene();
    this.rig = new CameraRig(fov);
    this.camera = this.rig.camera;
    this.rt = null;
  }
  update(/* dt */) {}
  resize() { this.rig.resize(); }
}

// ---- composite: two scene textures, diagonal ice-cut wipe with chromatic aberration ----
export function makeCompositeMaterial(crackTex, blueTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      tScene1: { value: null }, tScene2: { value: null }, tCrack: { value: crackTex }, tBlue: { value: blueTex },
      uBlueOffset: { value: new THREE.Vector2() },
      uProgress: { value: 0 }, uProgressVel: { value: 0 }, uAspect: { value: 1 },
      uDetail: { value: 0 }, uIntro: { value: 1 }, uBg: { value: new THREE.Color('#a2a7b2') }, uTime: { value: 0 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D tScene1, tScene2, tCrack, tBlue;
      uniform vec2 uBlueOffset;
      uniform float uProgress, uProgressVel, uAspect, uDetail, uIntro, uTime;
      uniform vec3 uBg;
      varying vec2 vUv;

      float linstep(float a, float b, float x){ return clamp((x - a) / (b - a), 0.0, 1.0); }
      // band that sweeps from below 0 to above 1 as p goes 0->1; 1 behind the front, 0 ahead
      float sweep(float x, float margin, float p){ float q = mix(-margin, 1.0, p); return linstep(q + margin, q, x); }

      // spectral weights for a 5-tap chromatic split
      vec3 spectrum(float t){
        return clamp(vec3(1.5 - 3.0 * t, 1.5 - abs(t * 3.0 - 1.5), 3.0 * t - 1.5), 0.0, 1.0);
      }
      vec2 barrel(vec2 uv, float amt){ vec2 c = uv - 0.5; float r2 = dot(c, c); return 0.5 + c * (1.0 + amt * r2); }
      vec3 chroma(sampler2D tex, vec2 uv, float strength){
        if (strength < 0.0005) return texture2D(tex, uv).rgb;
        vec3 sum = vec3(0.0), w = vec3(0.0);
        for (int i = 0; i < 5; i++) {
          float t = float(i) / 4.0;
          vec3 s = spectrum(t);
          w += s;
          sum += s * texture2D(tex, barrel(uv, strength * t)).rgb;
        }
        return sum / w;
      }

      void main(){
        vec3 color;
        vec4 noise = texture2D(tBlue, gl_FragCoord.xy / 128.0 + uBlueOffset);
        if (uProgress > 0.0) {
          vec2 uvT = (vUv - 0.5) * vec2(uAspect, 1.0) + 0.5;
          vec3 cr = texture2D(tCrack, uvT).rgb;
          float slopeDisp = (cr.b * 2.0 - 1.0) * 0.4;
          float slope = 0.2 * uAspect;
          float d = vUv.y + (vUv.x + slopeDisp) * slope;
          float p = uProgress * (1.0 + slope);
          float blurBand = sweep(d, 2.0, p);
          float techBand = sweep(d, 0.9, p);
          float tech = linstep(techBand, techBand - 0.0001, cr.g) ; // hard tech split
          tech = mix(tech, techBand, 0.5);
          float cutBand = sweep(d, 0.2, p);
          float cut = clamp((cutBand * 3.0 - 1.0) - (cr.r - 0.5) * 2.0 + 0.5, 0.0, 1.0);
          cut = smoothstep(0.35, 0.65, cut);
          float mod = 12.0 * smoothstep(1.0, 0.7, abs(vUv.x * 2.0 - 1.0)) * smoothstep(1.0, 0.7, abs(vUv.y * 2.0 - 1.0));
          float p3 = uProgress * uProgress * uProgress;          // power2In(p)
          float q = 1.0 - uProgress; float q3 = q * q * q;       // power2In(1-p)
          vec3 s1 = vec3(0.0), s2 = vec3(0.0);
          if (cut < 1.0) s1 = chroma(tScene1, vUv - vec2(0.0, 0.4 * p3 + 0.025 * tech), mod * blurBand * noise.r * 0.3);
          if (cut > 0.0) s2 = chroma(tScene2, vUv + vec2(0.0, 0.4 * q3 + 0.025 * (1.0 - tech)), mod * (1.0 - blurBand) * noise.g * 0.3);
          color = clamp(mix(s1, s2, cut), 0.0, 1.0);
          color += vec3(0.9, 0.95, 1.0) * (1.0 - abs(cut * 2.0 - 1.0)) * 0.12;
        } else {
          color = texture2D(tScene1, vUv).rgb;
        }
        // detail (product open) frost distortion overlay
        if (uDetail > 0.0) {
          vec2 uvT = (vUv - 0.5) * vec2(uAspect, 1.0) + 0.5;
          float f = texture2D(tCrack, uvT * 2.0 + uTime * 0.01).r * 2.0 - 1.0;
          float k = sin(uDetail * 3.14159);
          vec2 disp = vec2(f, f) * 0.06 * k;
          vec3 c2 = chroma(tScene1, vUv + disp, 0.6 * k);
          color = mix(color, c2, k);
          color = mix(color, vec3(0.86, 0.9, 0.96), smoothstep(0.55, 1.0, uDetail) * 0.0);
        }
        color = mix(uBg, color, uIntro);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
    depthTest: false, depthWrite: false,
  });
}
