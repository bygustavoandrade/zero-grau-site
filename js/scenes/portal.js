// Ice portal (reference: igloo.inc "entry" shattered rings):
// - outer ring of chunky bevelled segments with a glossy icy finish
// - glowing rim on the inner edge + frosted, cracked ice membrane with light streaks
// - a broken inner "C" ring, small arcs and cubes sitting lower in the shaft
// - when the camera approaches, the membrane flares and the pieces open outwards (the portal "breaks open")
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function roundedProfile(rIn, rOut, h, bev, steps = 4) {
  const pts = [];
  const corner = (cx, cy, a0) => {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (i / steps) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * bev, cy + Math.sin(a) * bev));
    }
  };
  const y0 = -h / 2, y1 = h / 2;
  corner(rOut - bev, y0 + bev, -Math.PI / 2); // bottom-outer
  corner(rOut - bev, y1 - bev, 0);            // top-outer
  corner(rIn + bev, y1 - bev, Math.PI / 2);   // top-inner
  corner(rIn + bev, y0 + bev, Math.PI);       // bottom-inner
  pts.push(pts[0].clone());
  return pts;
}

// arc segment = rounded profile swept around Y from phi0 to phi1, with capped ends
export function arcSegment(rIn, rOut, h, phi0, phi1, bev = 0.08) {
  const prof = roundedProfile(rIn, rOut, h, Math.min(bev, (rOut - rIn) / 2.2, h / 2.2));
  const segs = Math.max(6, Math.round(((phi1 - phi0) / (Math.PI * 2)) * 96));
  const lathe = new THREE.LatheGeometry(prof, segs, phi0, phi1 - phi0);
  const shape = new THREE.Shape(prof.slice(0, -1));
  const capA = new THREE.ShapeGeometry(shape, 2); capA.rotateY(phi0 - Math.PI / 2);
  const capB = new THREE.ShapeGeometry(shape, 2); capB.rotateY(phi1 - Math.PI / 2);
  // flip cap A so it faces outward
  const idx = capA.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; }
  const g = mergeGeometries([lathe, capA, capB]);
  g.computeVertexNormals();
  return g;
}

export class Portal {
  constructor({ rnd, mat, uTime, crackTex }) {
    this.group = new THREE.Group();
    this.pieces = [];
    const R_IN = 1.42, R_OUT = 1.98, H = 0.62;
    this.rIn = R_IN;

    // outer ring: 8 chunky segments
    const N = 8;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2 + 0.025, a1 = ((i + 1) / N) * Math.PI * 2 - 0.025;
      const m = new THREE.Mesh(arcSegment(R_IN, R_OUT, H, a0, a1, 0.26), mat);
      m.position.y = (rnd() - 0.5) * 0.04;
      this.group.add(m);
      this.pieces.push({ m, dir: (a0 + a1) / 2, k: 0.16 + rnd() * 0.06, base: m.position.clone(), spin: (rnd() - 0.5) * 0.15, lift: 0.0 });
    }

    // inner broken ring and fragments, sitting lower in the shaft
    const inner = new THREE.Group(); inner.position.y = -0.28; this.inner = inner; this.group.add(inner);
    const addInner = (geo, dir, k, lift) => {
      const m = new THREE.Mesh(geo, mat); inner.add(m);
      this.pieces.push({ m, dir, k, base: m.position.clone(), spin: (rnd() - 0.5) * 0.6, lift, inner: true });
    };
    // thick "C" (two big arcs with a gap)
    addInner(arcSegment(0.6, 0.95, 0.46, 0.5, 3.4, 0.16), 1.95, 0.45, 0.15);
    addInner(arcSegment(0.6, 0.95, 0.46, 3.55, 4.6, 0.16), 4.07, 0.55, 0.1);
    // upper arcs (closer to the camera)
    addInner(arcSegment(1.0, 1.24, 0.34, 4.9, 5.85, 0.11), 5.37, 0.6, 0.35);
    addInner(arcSegment(1.0, 1.24, 0.34, 6.05, 6.9, 0.11), 6.47, 0.6, 0.35);
    // small inner arcs
    addInner(arcSegment(0.3, 0.46, 0.22, 2.2, 3.6, 0.06), 2.9, 0.75, 0.25);
    addInner(arcSegment(0.3, 0.46, 0.22, 4.0, 4.7, 0.06), 4.35, 0.75, 0.25);
    // cubes
    [[0.75, 0.2], [0.55, 5.0], [0.78, 5.9], [0.42, 1.2]].forEach(([r, a]) => {
      const g = new RoundedBoxGeometry(0.17, 0.17, 0.2, 3, 0.045);
      g.translate(Math.sin(a) * r, 0.12, Math.cos(a) * r);
      addInner(g, a, 0.9, 0.3);
    });

    // glowing rim on the inner edge of the outer ring
    this.rim = new THREE.Mesh(new THREE.TorusGeometry(R_IN + 0.02, 0.05, 10, 160),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9f3ff').multiplyScalar(2.1), toneMapped: false, transparent: true, opacity: 0.5, depthWrite: false }));
    this.rim.rotation.x = Math.PI / 2;
    this.group.add(this.rim);

    // frosted cracked ice membrane + light streaks
    this.U = { uTime, uProx: { value: 0 }, uAlpha: { value: 1 }, uCross: { value: 1 }, tCrack: { value: crackTex }, uSeed: { value: rnd() * 10 } };
    const mem = new THREE.ShaderMaterial({
      uniforms: this.U,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: [
        'uniform float uTime, uProx, uAlpha, uSeed, uCross; uniform sampler2D tCrack; varying vec2 vUv;',
        'float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }',
        'float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
        'void main(){',
        '  vec2 c = vUv - 0.5; float r = length(c) * 2.0; float a = atan(c.y, c.x);',
        '  if (r > 1.0) discard;',
        // ice veins from the crack texture (cell borders)
        '  float cell = texture2D(tCrack, vUv * 1.6 + uSeed).r;',
        '  float cellB = texture2D(tCrack, vUv * 1.6 + uSeed + vec2(0.003, 0.0)).r;',
        '  float vein = smoothstep(0.02, 0.12, abs(cell - cellB)) ;',
        '  float frost = 0.06 + n(c * 9.0 + uSeed) * 0.07 + vein * 0.22;',
        // rim glow and electric streaks crawling outwards from the rim
        '  float rim = smoothstep(0.78, 0.985, r) * smoothstep(1.0, 0.975, r);',
        '  float streak = pow(n(vec2(a * 9.0 + uSeed, r * 3.0 - uTime * 1.4)), 6.0) * smoothstep(0.35, 0.98, r);',
        '  float flicker = 0.75 + 0.25 * sin(uTime * 7.0 + a * 3.0);',
        '  float glow = rim * (0.7 + uProx * 1.1) + streak * (0.35 + uProx * 1.3) * flicker;',
        '  float a1 = frost * (0.6 + uProx * 0.6) + glow * 0.8;',
        '  vec3 col = mix(vec3(0.82, 0.88, 0.97), vec3(1.0), clamp(glow, 0.0, 1.0)) * (0.95 + glow * 0.55);',
        '  gl_FragColor = vec4(col, clamp(a1, 0.0, 1.0) * uAlpha * uCross);',
        '}',
      ].join('\n'),
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    this.membrane = new THREE.Mesh(new THREE.CircleGeometry(R_IN + 0.04, 96), mem);
    this.membrane.rotation.x = -Math.PI / 2;
    this.membrane.position.y = 0.02;
    this.membrane.renderOrder = 4;
    this.group.add(this.membrane);
  }

  // prox: 0 far … 1 when the camera crosses the portal
  update(prox, t, dt) {
    const open = prox * prox * (3 - 2 * prox);
    this.pieces.forEach((p, i) => {
      const r = open * p.k * (p.inner ? 1.0 : 0.6);
      p.m.position.set(p.base.x + Math.sin(p.dir) * r, p.base.y + open * p.lift + Math.sin(t * 0.8 + i) * 0.015, p.base.z + Math.cos(p.dir) * r);
      p.m.rotation.y = open * p.spin;
      p.m.rotation.z = open * p.spin * 0.4;
    });
    this.inner.rotation.y += dt * (0.08 + open * 0.6);
    this.rim.material.opacity = 0.45 + open * 0.55;
    this.rim.scale.setScalar(1 + open * 0.05);
    this.U.uProx.value = prox;
  }
}
