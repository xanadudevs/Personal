// Árvores, candeeiros, semáforos, paragens, pessoas e comboio.
import { T, U, patch, Geo, rnd, canvas, tex, clamp } from './base.js';
import { leafTex, cascaTex, dot } from './pinturas.js';
import { M, terra, piso, material } from './mundo.js';
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), eu = new T.Euler();
export class Grupo { // instâncias preenchidas conforme a distância
  constructor(scene, g, mat, max, o = {}) { this.m = new T.InstancedMesh(g, mat, max); this.m.frustumCulled = false; this.m.count = 0; this.m.castShadow = !!o.sombra; this.m.receiveShadow = o.recebe !== false; this.max = max; this.n = 0; scene.add(this.m); }
  zero() { this.n = 0; }
  put(x, y, z, a, s = 1, cor, pi = 0, ro = 0) { if (this.n >= this.max) return -1; m4.compose(v3.set(x, y, z), pi || ro ? q4.setFromEuler(eu.set(pi, a, ro, 'YXZ')) : q4.setFromAxisAngle(UP, a), s3.set(s, s, s)); this.m.setMatrixAt(this.n, m4); if (cor) this.m.setColorAt(this.n, cor); return this.n++; }
  fim() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
const LOBOS = [ // raio e altura da copa, quantos ramos com folha e tamanho de cada um
  { H: 8.5, tr: 2.7, C: [2.9, 2.8], cy: 5.7, n: 9, rl: 1.45 }, { H: 9.5, tr: 3, C: [2.2, 3.5], cy: 6.2, n: 9, rl: 1.3 }, { H: 13, tr: 7.6, C: [3.4, 1.9], cy: 10.8, n: 9, rl: 1.4 }, { H: 8.6, tr: 2.5, C: [3.5, 2.3], cy: 5.7, n: 11, rl: 1.3 }];
function arvore(k, leve) {
  const r = rnd(77 + k), W = new Geo(), F = new Geo({ color: 3 }), { H, tr, C, cy, n, rl } = LOBOS[k];
  // tronco e ramos: tubo curvo com normais lisas
  const tubo = (P, R, L) => {
    const an = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new T.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), v = d.clone().cross(u); return Array.from({ length: L + 1 }, (_, q) => { const t = q / L * 6.2832, x = Math.cos(t), y = Math.sin(t), N = [u.x * x + v.x * y, u.y * x + v.y * y, u.z * x + v.z * y]; return [[p[0] + N[0] * R[i], p[1] + N[1] * R[i], p[2] + N[2] * R[i]], N]; }); });
    let s = 0; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]) * .5; for (let q = 0; q < L; q++) { const a = an[i][q], b = an[i][q + 1], d = an[i + 1][q + 1], e = an[i + 1][q]; W.quad(a[0], b[0], d[0], e[0], a[1].map((v, w) => v + b[1][w]), [[q / L, s], [(q + 1) / L, s], [(q + 1) / L, s + l], [q / L, s + l]]); W.n.splice(-12, 12, ...a[1], ...b[1], ...d[1], ...e[1]); } s += l; }
  };
  const tx = (r() - .5) * .35, tz = (r() - .5) * .35; tubo([[0, -.3, 0], [0, .12, 0], [tx * .3, tr * .35, tz * .4], [tx, tr * .75, tz * .8], [tx * .8, tr, tz], [tx * .5, cy, tz * .6]], [.36, .23, .18, .16, .15, .06], leve ? 5 : 8);
  // a copa é feita de tufos, cada um na ponta de um ramo
  const L = [[0, C[1] - rl * .72, 0, rl]]; for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * .7, h = k == 2 ? (r() - .5) * .9 : 1 - 1.75 * (i + .5) / n, w = Math.sqrt(Math.max(0, 1 - h * h)), q = rl * (.82 + r() * .36), e = Math.max(0, C[0] - q * .8) * (.8 + r() * .3); L.push([Math.cos(a) * w * e, h * (C[1] - q * .7), Math.sin(a) * w * e, q]); }
  L.forEach((l, i) => { if (!i) return; const b = tr * (.8 + r() * .22) + (l[1] > 0 ? (cy - tr) * .4 : 0); tubo([[tx * .8, b, tz * .8], [l[0] * .45 + tx * .4, (b + cy + l[1]) / 2 - .15, l[2] * .45 + tz * .4], [l[0] * .9, cy + l[1] * .95, l[2] * .9]], [.085, .055, .02], leve ? 3 : 4); });
  const N0 = [118, 112, 116, 124][k] * (leve ? .68 : 1), area = L.reduce((s, l) => s + l[3] * l[3], 0); for (const l of L) for (let i = Math.round(N0 * l[3] * l[3] / area); i > 0; i--) {
    const a = r() * 6.283, y = 1 - 2 * r(), w = Math.sqrt(1 - y * y), R = l[3] * (.5 + .42 * Math.cbrt(r())), m = [w * Math.cos(a), y, w * Math.sin(a)], c = [l[0] + m[0] * R, l[1] + m[1] * R * .82, l[2] + m[2] * R], s = [.92, .84, .95, .84][k] * (leve ? 1.14 : 1) * (.72 + r() * .5);
    const fr = Math.min(1.1, Math.hypot(c[0] / C[0], c[1] / C[1], c[2] / C[0])), ao = (.36 + .64 * Math.min(1, Math.max(0, (fr - .3) / .6))) * (.8 + .2 * y) * (.9 + r() * .2), u = new T.Vector3(r() - .5, (r() - .5) * .8, r() - .5).normalize(), v = u.clone().cross(new T.Vector3(m[0] + r() - .5, m[1] + r() * .8, m[2] + r() - .5)).normalize();
    const N = [m[0] * .6 + c[0] / C[0] * .6, m[1] * .6 + c[1] / C[1] * .5 + .35, m[2] * .6 + c[2] / C[0] * .6], P = (x, z) => [c[0] + (u.x * x + v.x * z) * s, cy + c[1] + (u.y * x + v.y * z) * s, c[2] + (u.z * x + v.z * z) * s]; F.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), N, undefined, { color: [ao, ao, ao * .94] });
  }
  return [W.build(), F.build(), H, C];
}
// A média dos texels transparentes escurecia as folhas ao longe; de perfil, cada tufo desaparece.
const FOLHA = 'if(diffuseColor.a>.02)diffuseColor.rgb/=diffuseColor.a;', PERFIL = 'vec3 fg=normalize(cross(dFdx(vW),dFdy(vW)));diffuseColor.a*=smoothstep(.04,.3,abs(dot(fg,normalize(vW-cameraPosition))));vec2 fq=fwidth(vMapUv)*512.;diffuseColor.a*=1.+.22*max(0.,log2(max(fq.x,fq.y)));';
const VENTO = 'float wv=max(position.y-1.5,0.)*.012;vec3 wp0=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]);transformed.x+=sin(uTime*1.3+wp0.x*.3+position.y*.6)*wv;transformed.z+=cos(uTime*1.1+wp0.z*.3+position.x*.7)*wv;';
const TOM = Array.from({ length: 16 }, (_, i) => new T.Color(.86 + (i * 7 % 16) / 16 * .3, .9 + (i * 5 % 16) / 16 * .2, .8 + (i * 3 % 16) / 16 * .25)), tom = i => TOM[i * 11 & 15];
export { tom };
export class Arvores {
  constructor(scene, ren, nivel) {
    this.fora = new Set(); this.R = [90, 130, 170][nivel]; this.F = [650, 1100, 1700][nivel]; const max = [160, 340, 600][nivel]; this.t = []; this.n = M.treeA.length / 4; this.y = new Float32Array(this.n); for (let i = 0; i < this.n; i++) this.y[i] = terra(M.treeA[4 * i], M.treeA[4 * i + 1]) + .08;
    this.q = new Map(); this.caldeiras(scene, nivel);
    for (let k = 0; k < 4; k++) {
      const [w, f, H, C] = arvore(k, !nivel), lt = leafTex(k), cb = cascaTex(k), cw = [0x75644f, 0x8d8478, 0x6b4a35, 0x857a6c][k], bark = patch(new T.MeshStandardMaterial({ color: cw, map: cb, bumpMap: nivel ? cb : null, bumpScale: 3, roughness: 1 }), 'casca'), fol = patch(new T.MeshStandardMaterial({ map: lt, alphaTest: .42, side: T.DoubleSide, roughness: 1, vertexColors: true }), 'folha', { fo: 'gl_FragColor.rgb-=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*.85;', vb: VENTO, fc: FOLHA + PERFIL + 'float mv=vn(vW.xz*.9+vW.y*.7),mw=vn(vW.xz*.21+4.);diffuseColor.rgb*=mix(vec3(.84,.9,.86),vec3(1.2,1.1,.84),mv)*mix(.88,1.1,mw);', fn: 'normal=normalize(vNormal);', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*uLamp*luz().g*uNight*1.6;vec3 ol=normalize(vW-cameraPosition);float tl=pow(max(dot(ol,uSun),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*(uGlow*tl*1.1+vec3(.1,.115,.085)*(1.-uNight)*(1.-.45*uWet))*vec3(1.08,1.06,.8);' }); fol.shadowSide = T.DoubleSide;
      const a = new Grupo(scene, w, bark, max, { sombra: 1 }), b = new Grupo(scene, f, fol, max, { sombra: 1 });
      // retrato da árvore para as distantes
      const lam = new T.MeshLambertMaterial({ map: lt, alphaTest: .4, side: T.DoubleSide, vertexColors: true }); lam.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + FOLHA); }; const sc = new T.Scene(); sc.add(new T.AmbientLight(0xffffff, 2.1)); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(.4, 1, .6); sc.add(dl); sc.add(new T.Mesh(w, new T.MeshLambertMaterial({ color: cw, map: cb })), new T.Mesh(f, lam));
      const hw = C[0] + 1.2, top = H + 1.4, cam = new T.OrthographicCamera(-hw, hw, top, 0, .1, 60); cam.position.set(0, 0, 25); const rt = new T.WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, colorSpace: T.SRGBColorSpace }); const ocl = ren.getClearAlpha(), oc = ren.getClearColor(new T.Color()); ren.setClearColor([0x4b5a2e, 0x50623a, 0x35491f, 0x8a84a4][k], 0); ren.setRenderTarget(rt); ren.clear(); ren.render(sc, cam); ren.setRenderTarget(null); ren.setClearColor(oc, ocl);
      const g = new T.PlaneGeometry(2 * hw, top).translate(0, top / 2, 0), im = patch(new T.MeshStandardMaterial({ map: rt.texture, alphaTest: .32, roughness: 1, side: T.DoubleSide }), 'retrato', { vb: 'vec2 cd=normalize(cameraPosition.xz-vec2(instanceMatrix[3][0],instanceMatrix[3][2]));transformed=vec3(position.x*cd.y,position.y,-position.x*cd.x);', vn: 'objectNormal=vec3(0.,1.,0.);', fc: 'diffuseColor.rgb*=.9;', fn: 'normal=normalize(vNormal+vec3(0.,0.,.35));' });
      this.t.push([a, b, new Grupo(scene, g, im, 9000, { recebe: false })]);
    }
  }
  refaz(x, z) {
    for (const g of this.t) g.forEach(q => q.zero()); const A = M.treeA, R2 = this.R ** 2, F2 = this.F ** 2, R1 = (this.R * .5) ** 2; for (let i = 0; i < this.n; i++) { const dx = A[4 * i] - x, dz = A[4 * i + 1] - z, d = dx * dx + dz * dz; if (d > F2 || this.fora.has(i)) continue; const [a, b, c] = this.t[A[4 * i + 2]], s = A[4 * i + 3]; if (d < R2 && a.n < a.max * (d < R1 ? 1 : .75)) { a.put(A[4 * i], this.y[i], A[4 * i + 1], i * 2.4, s); b.put(A[4 * i], this.y[i], A[4 * i + 1], i * 2.4, s, tom(i)); } else c.put(A[4 * i], this.y[i], A[4 * i + 1], 0, s, tom(i)); }
    for (const g of this.t) g.forEach(q => q.fim()); this.cova(x, z);
  }
  // Caldeira: quadrado de terra com bordadura de pedra, alinhado com a rua, debaixo das árvores que saem do passeio.
  caldeiras(scene, nivel) {
    const P = [[.68, 0, .1, 1.46], [-.68, 0, .1, 1.46], [0, .68, 1.26, .1], [0, -.68, 1.26, .1]].map(([x, z, w, d]) => [new T.BoxGeometry(w, .3, d).translate(x, -.1, z), 0xb9b4a8]); P.push([new T.PlaneGeometry(1.27, 1.27, 4, 4).rotateX(-Math.PI / 2).translate(0, .022, 0), 0x6e5a44]);
    const m = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 'caldeira', { fc: 'diffuseColor.rgb*=(.72+.5*vn(vW.xz*9.))*(.85+.3*vn(vW.xz*37.))*(1.-.35*uWet);', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*uLamp*luz().g*uNight*2.4;' }); this.cal = new Grupo(scene, juntar(P), m, [90, 180, 320][nivel]); this.ca = new Map();
  }
  cova(x, z) { const g = this.cal, A = M.treeA, R2 = (this.R * .7) ** 2; g.zero(); for (let i = 0; i < this.n; i++) { const X = A[4 * i], Z = A[4 * i + 1], d = (X - x) ** 2 + (Z - z) ** 2; if (d > R2) continue; let q = this.ca.get(i); if (q === undefined) { q = null; const r = this.rumo?.(X, Z) ?? 0, S = Math.sin(r), K = Math.cos(r), t = [1, .78, .6].find(s => [[0, 0], [.74, 0], [-.74, 0], [0, .74], [0, -.74], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]].every(([u, v]) => [1, 5, 6, 11].includes(material(X + (S * v + K * u) * s, Z + (K * v - S * u) * s)))); if (t) { const s = S * .6, c = K * .6, h = (u, v) => terra(X + s * v + c * u, Z + c * v - s * u); q = [r, -Math.atan((h(0, 1) - h(0, -1)) / 1.2), Math.atan((h(1, 0) - h(-1, 0)) / 1.2), t]; } this.ca.set(i, q); } if (q) g.put(X, this.y[i] + .045, Z, q[0], q[3], null, q[1], q[2]); } g.fim(); }
}
// Escurecido no chão onde as coisas assentam: troncos, postes, pessoas.
export class Contacto {
  constructor(scene, nivel) {
    const t = tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(.3, 'rgba(0,0,0,.6)'); q.addColorStop(.65, 'rgba(0,0,0,.18)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })), g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const m = () => new T.MeshBasicMaterial({ map: t, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); this.max = [220, 420, 700][nivel]; this.F = new Grupo(scene, g, m(), this.max, { recebe: false }); this.P = new Grupo(scene, g.clone(), m(), 70, { recebe: false }); this.F.m.renderOrder = this.P.m.renderOrder = 2; this.x = 1e9; this.z = 0;
    this.L = []; const A = M.treeA; for (let i = 0; i < A.length; i += 4) this.L.push([A[i], A[i + 1], .85 * A[i + 3]]); const B = M.lampA; for (let i = 0; i < B.length; i += 5) if (B[i + 4] < -90) this.L.push([B[i], B[i + 1], .42]); this.L.forEach(l => l.push(0)); this.J = []; this.k = 0;
  }
  fixos(x, z) { // refeito só quando se anda uns metros
    if (Math.hypot(x - this.x, z - this.z) < 9) return; this.x = x; this.z = z; const l = []; for (const p of this.L) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < 6400) l.push([d, p]); } l.sort((a, b) => a[0] - b[0]); this.F.zero(); for (const [, p] of l.slice(0, this.max)) this.F.put(p[0], p[3] || (p[3] = terra(p[0], p[1]) + .1), p[1], 0, p[2]); this.F.fim();
  }
}
const cil = (r0, r1, h, x, y, z) => new T.CylinderGeometry(r1, r0, h, 8).translate(x, y + h / 2, z);
function juntar(l) { const p = [], n = [], u = [], c = []; for (const [g, cor, e = 0] of l) { const q = g.index ? g.toNonIndexed() : g; p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); const k = q.attributes.position.count, C = new T.Color(cor); for (let i = 0; i < k; i++) { c.push(C.r, C.g, C.b); u.push(e, 0); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
const bx = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
export const corMat = (key, { apagado, ...o } = {}) => patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .15, ...o }), key, { vp: 'varying float vE;', vb: 'vE=uv.x;', fp: 'varying float vE;', fe: (apagado ? '' : 'totalEmissiveRadiance+=vE*vec3(1.,.74,.42)*uNight*9.;') + 'totalEmissiveRadiance+=diffuseColor.rgb*uLamp*luz().g*uNight*.7;' });
export class Candeeiros {
  constructor(scene, nivel) {
    this.fora = new Set(); const p = juntar([[cil(.09, .06, 6.4, 0, 0, 0), 0x6d7073], [bx(.07, .07, 1.5, 0, 6.35, .7), 0x6d7073], [bx(.24, .1, .6, 0, 6.3, 1.5), 0x55585b], [bx(.2, .03, .5, 0, 6.27, 1.5), 0xeeeeee, 1]]), g = juntar([[cil(.13, .08, 10.4, 0, 0, 0), 0x7d8083], [bx(.09, .09, 2.2, 0, 10.35, 1), 0x7d8083], [bx(.3, .12, .8, 0, 10.3, 2.2), 0x55585b], [bx(.26, .03, .7, 0, 10.27, 2.2), 0xeeeeee, 1]]), mt = corMat('poste');
    this.g = [new Grupo(scene, p, mt, 700, { sombra: nivel > 0 }), new Grupo(scene, g, mt, 300, { sombra: nivel > 0 })]; const A = M.lampA, n = A.length / 5; this.n = n; this.y = new Float32Array(n); const pos = []; for (let i = 0; i < n; i++) { const [x, z, a, b, y] = A.subarray(5 * i, 5 * i + 5); this.y[i] = y > -90 ? y : terra(x, z) + .1; const s = b ? 2.2 : 1.5; pos.push(x + Math.sin(a) * s, this.y[i] + (b ? 10.2 : 6.2), z + Math.cos(a) * s); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); this.pts = new T.Points(G, new T.PointsMaterial({ map: dot(), size: 3.4, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffb066, fog: true })); this.pts.frustumCulled = false; scene.add(this.pts);
  }
  refaz(x, z) { this.g.forEach(g => g.zero()); const A = M.lampA; for (let i = 0; i < this.n; i++) { const dx = A[5 * i] - x, dz = A[5 * i + 1] - z; if (dx * dx + dz * dz < 67600 && !this.fora.has(i)) this.g[A[5 * i + 3]].put(A[5 * i], this.y[i], A[5 * i + 1], A[5 * i + 2]); } this.g.forEach(g => g.fim()); }
}
export class Semaforos {
  constructor(scene) {
    this.L = M.signals.map(([x, z, a, off, cl, ph, y]) => { const rx = -Math.cos(a), rz = Math.sin(a), X = x + rx * off, Z = z + rz * off; return { x: X, z: Z, y: y ?? terra(X, Z) + .1, a, cl, ph, px: x, pz: z }; }); const n = this.L.length;
    const g = juntar([[cil(.07, .06, 3.3, 0, 0, 0), 0x3a4a3f], [bx(.3, .95, .22, 0, 2.6, 0), 0x16191a]]), P = new Grupo(scene, g, corMat('sempo'), n, { sombra: 1 }); for (const s of this.L) P.put(s.x, s.y, s.z, s.a); P.fim();
    this.b = new T.InstancedMesh(new T.CircleGeometry(.1, 14).rotateY(Math.PI), new T.MeshBasicMaterial({ toneMapped: false }), n * 3); this.b.frustumCulled = false; const c = new T.Color(0); this.L.forEach((s, i) => { for (let k = 0; k < 3; k++) { m4.compose(v3.set(s.x - Math.sin(s.a) * .125, s.y + 3.36 - k * .3, s.z - Math.cos(s.a) * .125), q4.setFromAxisAngle(UP, s.a), s3.set(1, 1, 1)); this.b.setMatrixAt(i * 3 + k, m4); this.b.setColorAt(i * 3 + k, c); } }); scene.add(this.b); this.P = P;
  }
  // Põe um semáforo noutra posição (a cair); as três luzes vão com ele. Caído, fica apagado.
  poe(i, mt) { this.P.m.setMatrixAt(i, mt); this.P.m.instanceMatrix.needsUpdate = true; for (let k = 0; k < 3; k++) this.b.setMatrixAt(i * 3 + k, m4.makeTranslation(0, 3.36 - k * .3, -.125).premultiply(mt)); this.b.instanceMatrix.needsUpdate = true; }
  estado(cl, ph, t) { const u = ((t + cl * 7.3) % 38 + (ph ? 0 : 19)) % 38; return u < 15 ? 0 : u < 17.6 ? 1 : 2; } // 0 verde, 1 amarelo, 2 vermelho
  pinta(t) { const K = [[.02, .02, .02], [6, .25, .1], [5, 2.6, .1], [.3, 5, 1.6]], c = new T.Color(); this.L.forEach((s, i) => { const e = this.estado(s.cl, s.ph, t); for (let k = 0; k < 3; k++) { const on = !s.caido && ((e === 2 && k === 0) || (e === 1 && k === 1) || (e === 0 && k === 2)); this.b.setColorAt(i * 3 + k, c.setRGB(...(on ? K[k + 1] : K[0]))); } }); this.b.instanceColor.needsUpdate = true; }
}
// O que está na rua e vai abaixo com um embate: semáforos, abrigos das paragens e ecopontos.
// Cada peça: lugar, ângulo, altura (H), meia largura do lado para onde tomba (w2) e pontos de choque (pts).
export class Tombaveis {
  constructor(scene, sem) {
    this.sem = sem; this.l = []; const mt = corMat('tomba', { apagado: 1, metalness: .05 }), k = 0x5c5f63, g = juntar([[bx(.08, 2.4, .08, -1.7, 0, -.6), k], [bx(.08, 2.4, .08, 1.7, 0, -.6), k], [bx(3.8, .1, 1.5, 0, 2.4, -.1), k], [bx(2.2, .06, .4, -.4, .48, -.35), 0xc5aa87], [bx(.12, 1.9, 1.1, 1.75, .35, -.1), 0xf6f3e8], [bx(.07, 2.7, .07, 2.7, 0, .4), k], [bx(.05, .5, .5, 2.7, 2.3, .4), 0xf9e459]]), e = juntar([[bx(1.15, 1.35, 1.1, 0, 0, 0), 0xffffff], [bx(.95, .28, .9, 0, 1.35, 0), 0xe6e6e6], [bx(.5, .16, .03, 0, 1.05, .55), 0x222222]]);
    const n = M.bus.length, V = new T.MeshStandardMaterial({ color: 0xaac4c8, transparent: true, opacity: .28, roughness: .05 }); this.bus = [new Grupo(scene, g, mt, n, { sombra: 1 }), new Grupo(scene, bx(3.4, 1.7, .03, 0, .45, -.62), patch(V, 'vidro'), n)]; this.eco = [new Grupo(scene, e, mt, M.eco.length * 3, { sombra: 1 })];
    const at = (x, z, a, u, t) => [x + u * Math.cos(a) + t * Math.sin(a), z - u * Math.sin(a) + t * Math.cos(a)], peca = (o, P) => { o.pts = P.map(([x, z, r]) => [x, z, r, o]); this.l.push(o); };
    M.bus.forEach(([x, z, a], i) => { const y = piso(x, z).y; for (const q of this.bus) q.put(x, y, z, a); peca({ mob: 'bus', i, x, z, y, ang: a, s: 1, H: 2.5, w2: .7 }, [[...at(x, z, a, -1.7, -.6), .12], [...at(x, z, a, 0, -.4), .45], [...at(x, z, a, 1.7, -.4), .3], [...at(x, z, a, 2.7, .4), .1]]); });
    const C = [0x5ab87c, 0x6295cf, 0xf3dd59].map(c => new T.Color(c)); M.eco.forEach(([x, z, a], i) => { const y = piso(x, z).y; for (let k = 0; k < 3; k++) { const [X, Z] = at(x, z, a, (k - 1) * 1.35, 0); this.eco[0].put(X, y, Z, a, 1, C[k]); peca({ mob: 'eco', i: i * 3 + k, x: X, z: Z, y, ang: a, s: 1, H: 1.6, w2: .55 }, [[X, Z, .6]]); } });
    for (const q of [...this.bus, ...this.eco]) q.fim(); sem.L.forEach((s, i) => peca({ mob: 'sem', i, x: s.x, z: s.z, y: s.y, ang: s.a, s: 1, H: 3.55, w2: .07, luz: s }, [[s.x, s.z, .1]]));
  }
  poe(o, mt) { if (o.mob === 'sem') this.sem.poe(o.i, mt); else for (const g of this[o.mob]) { g.m.setMatrixAt(o.i, mt); g.m.instanceMatrix.needsUpdate = true; } }
}
export function mobiliario(scene) {
  const G = new Geo({ color: 3 }), at = (x, z, a) => { const y = piso(x, z).y, c = Math.cos(a), s = Math.sin(a); return (w, h, d, u, v, t, cor, geo = G) => geo.box(x + u * c + t * s, y + v, z - u * s + t * c, a, w / 2, h, d / 2, geo === G ? { color: cor } : undefined, true); };
  for (const [x, z, a] of M.bench) { const b = at(x, z, a), m = [.5, .33, .18]; b(1.7, .06, .42, 0, .42, 0, m); b(1.7, .4, .05, 0, .55, -.22, m); for (const u of [-.7, .7]) b(.07, .42, .4, u, 0, 0, [.12, .13, .13]); }
  const m = new T.Mesh(G.build(), patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), 'mob')); m.castShadow = m.receiveShadow = true; scene.add(m);
}
export class Comboio {
  constructor(scene) {
    this.L = M.trilhos.slice().sort((a, b) => b.length - a.length).slice(0, 2).map((p, i) => { const c = [0]; for (let k = 1; k < p.length; k++) c.push(c[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][2] - p[k - 1][2])); return { p: i ? p.slice().reverse() : p, c: i ? c.map(q => c[c.length - 1] - q).reverse() : c, s: i * 900 + 700, v: 15 }; });
    const t = tex(canvas(1024, 128, g => { g.fillStyle = '#c9ccce'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#16191c'; g.fillRect(0, 28, 1024, 42); g.fillStyle = '#e4b32a'; for (let i = 0; i < 4; i++) g.fillRect(100 + i * 250, 22, 74, 92); g.fillStyle = '#1b2023'; for (let i = 0; i < 4; i++) g.fillRect(108 + i * 250, 30, 58, 42); g.fillStyle = '#2c6e56'; g.fillRect(0, 88, 1024, 10); })); const G = new Geo(); for (const s of [1, -1]) G.quad([s * 1.45, .9, -10], [s * 1.45, .9, 10], [s * 1.38, 3.7, 10], [s * 1.38, 3.7, -10], [s, 0, 0]); G.quad([-1.38, 3.7, -10], [1.38, 3.7, -10], [1.38, 3.7, 10], [-1.38, 3.7, 10], [0, 1, 0], [[0, 0], [.03, 0], [.03, .03], [0, .03]]); for (const s of [1, -1]) G.quad([-1.45, .9, s * 10], [1.45, .9, s * 10], [1.38, 3.7, s * 10], [-1.38, 3.7, s * 10], [0, 0, s], [[0, 0], [.09, 0], [.09, 1], [0, 1]]);
    this.G = new Grupo(scene, G.build(), patch(new T.MeshStandardMaterial({ map: t, roughness: .4, metalness: .3 }), 'comboio', { fe: 'totalEmissiveRadiance+=step(diffuseColor.b,.03)*vec3(1.,.85,.6)*uNight*.7;' }), 8, { sombra: 1 }); const b = new Geo(); for (const z of [-7, 7]) b.box(0, .25, z, 0, 1.1, .7, 1.4); b.box(0, .8, 0, 0, 1.3, .2, 9.8); this.B = new Grupo(scene, b.build(), patch(new T.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .9 }), 'bogie'), 8, { sombra: 1 });
  }
  at(l, s) { let i = 1; while (i < l.c.length - 1 && l.c[i] < s) i++; const t = clamp((s - l.c[i - 1]) / (l.c[i] - l.c[i - 1] || 1), 0, 1), a = l.p[i - 1], b = l.p[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  passo(dt) { this.G.zero(); this.B.zero(); for (const l of this.L) { const tot = l.c[l.c.length - 1]; l.s += l.v * dt; if (l.s > tot + 260) l.s = -500; for (let k = 0; k < 4; k++) { const s = l.s - k * 20.6; if (s - 9 < 0 || s + 9 > tot) continue; const a = this.at(l, s - 7), b = this.at(l, s + 7), an = Math.atan2(b[0] - a[0], b[2] - a[2]); for (const g of [this.G, this.B]) { g.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .2, (a[2] + b[2]) / 2, an); } l.x = (a[0] + b[0]) / 2; l.z = (a[2] + b[2]) / 2; } } this.G.fim(); this.B.fim(); }
}
