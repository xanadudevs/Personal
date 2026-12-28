// Árvores, candeeiros, semáforos, paragens, pessoas e comboio.
import { T, U, patch, Geo, rnd, canvas, tex, clamp } from './base.js';
import { leafTex, cascaTex, dot } from './pinturas.js';
import { M, terra, piso, material } from './mundo.js';
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export class Grupo { // instâncias preenchidas conforme a distância
  constructor(scene, g, mat, max, o = {}) { this.m = new T.InstancedMesh(g, mat, max); this.m.frustumCulled = false; this.m.count = 0; this.m.castShadow = !!o.sombra; this.m.receiveShadow = o.recebe !== false; this.max = max; this.n = 0; scene.add(this.m); }
  zero() { this.n = 0; }
  put(x, y, z, a, s = 1, cor) { if (this.n >= this.max) return -1; m4.compose(v3.set(x, y, z), q4.setFromAxisAngle(UP, a), s3.set(s, s, s)); this.m.setMatrixAt(this.n, m4); if (cor) this.m.setColorAt(this.n, cor); return this.n++; }
  fim() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
const LOBOS = [ // raio e altura da copa, quantos ramos com folha e tamanho de cada um
  { H: 8.5, tr: 2.7, C: [2.9, 2.8], cy: 5.7, n: 9, rl: 1.45 }, { H: 9.5, tr: 3, C: [2.2, 3.5], cy: 6.2, n: 9, rl: 1.3 }, { H: 13, tr: 7.6, C: [3.4, 1.9], cy: 10.8, n: 9, rl: 1.4 }];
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
  const N0 = [118, 112, 116][k] * (leve ? .68 : 1), area = L.reduce((s, l) => s + l[3] * l[3], 0); for (const l of L) for (let i = Math.round(N0 * l[3] * l[3] / area); i > 0; i--) {
    const a = r() * 6.283, y = 1 - 2 * r(), w = Math.sqrt(1 - y * y), R = l[3] * (.5 + .42 * Math.cbrt(r())), m = [w * Math.cos(a), y, w * Math.sin(a)], c = [l[0] + m[0] * R, l[1] + m[1] * R * .82, l[2] + m[2] * R], s = [.92, .84, .95][k] * (leve ? 1.14 : 1) * (.72 + r() * .5);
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
    for (let k = 0; k < 3; k++) {
      const [w, f, H, C] = arvore(k, !nivel), lt = leafTex(k), cb = cascaTex(k), cw = [0x75644f, 0x8d8478, 0x6b4a35][k], bark = patch(new T.MeshStandardMaterial({ color: cw, map: cb, bumpMap: nivel ? cb : null, bumpScale: 3, roughness: 1 }), 'casca'), fol = patch(new T.MeshStandardMaterial({ map: lt, alphaTest: .42, side: T.DoubleSide, roughness: 1, vertexColors: true }), 'folha', { fo: 'gl_FragColor.rgb-=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*.85;', vb: VENTO, fc: FOLHA + PERFIL, fn: 'normal=normalize(vNormal);', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*uLamp*luz().g*uNight*1.6;float tl=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*uGlow*tl*.9;' }); fol.shadowSide = T.DoubleSide;
      const a = new Grupo(scene, w, bark, max, { sombra: 1 }), b = new Grupo(scene, f, fol, max, { sombra: 1 });
      // retrato da árvore para as distantes
      const lam = new T.MeshLambertMaterial({ map: lt, alphaTest: .4, side: T.DoubleSide, vertexColors: true }); lam.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + FOLHA); }; const sc = new T.Scene(); sc.add(new T.AmbientLight(0xffffff, 2.1)); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(.4, 1, .6); sc.add(dl); sc.add(new T.Mesh(w, new T.MeshLambertMaterial({ color: cw, map: cb })), new T.Mesh(f, lam));
      const hw = C[0] + 1.2, top = H + 1.4, cam = new T.OrthographicCamera(-hw, hw, top, 0, .1, 60); cam.position.set(0, 0, 25); const rt = new T.WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, colorSpace: T.SRGBColorSpace }); const ocl = ren.getClearAlpha(), oc = ren.getClearColor(new T.Color()); ren.setClearColor([0x4b5a2e, 0x50623a, 0x35491f][k], 0); ren.setRenderTarget(rt); ren.clear(); ren.render(sc, cam); ren.setRenderTarget(null); ren.setClearColor(oc, ocl);
      const g = new T.PlaneGeometry(2 * hw, top).translate(0, top / 2, 0), im = patch(new T.MeshStandardMaterial({ map: rt.texture, alphaTest: .32, roughness: 1, side: T.DoubleSide }), 'retrato', { vb: 'vec2 cd=normalize(cameraPosition.xz-vec2(instanceMatrix[3][0],instanceMatrix[3][2]));transformed=vec3(position.x*cd.y,position.y,-position.x*cd.x);', vn: 'objectNormal=vec3(0.,1.,0.);', fc: 'diffuseColor.rgb*=.9;', fn: 'normal=normalize(vNormal+vec3(0.,0.,.35));' });
      this.t.push([a, b, new Grupo(scene, g, im, 9000, { recebe: false })]);
    }
  }
  refaz(x, z) {
    for (const g of this.t) g.forEach(q => q.zero()); const A = M.treeA, R2 = this.R ** 2, F2 = this.F ** 2, R1 = (this.R * .5) ** 2; for (let i = 0; i < this.n; i++) { const dx = A[4 * i] - x, dz = A[4 * i + 1] - z, d = dx * dx + dz * dz; if (d > F2 || this.fora.has(i)) continue; const [a, b, c] = this.t[A[4 * i + 2]], s = A[4 * i + 3]; if (d < R2 && a.n < a.max * (d < R1 ? 1 : .75)) { a.put(A[4 * i], this.y[i], A[4 * i + 1], i * 2.4, s); b.put(A[4 * i], this.y[i], A[4 * i + 1], i * 2.4, s, tom(i)); } else c.put(A[4 * i], this.y[i], A[4 * i + 1], 0, s, tom(i)); }
    for (const g of this.t) g.forEach(q => q.fim());
  }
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
    this.b = new T.InstancedMesh(new T.CircleGeometry(.1, 14).rotateY(Math.PI), new T.MeshBasicMaterial({ toneMapped: false }), n * 3); this.b.frustumCulled = false; const c = new T.Color(0); this.L.forEach((s, i) => { for (let k = 0; k < 3; k++) { m4.compose(v3.set(s.x - Math.sin(s.a) * .125, s.y + 3.36 - k * .3, s.z - Math.cos(s.a) * .125), q4.setFromAxisAngle(UP, s.a), s3.set(1, 1, 1)); this.b.setMatrixAt(i * 3 + k, m4); this.b.setColorAt(i * 3 + k, c); } }); scene.add(this.b);
  }
  estado(cl, ph, t) { const u = ((t + cl * 7.3) % 38 + (ph ? 0 : 19)) % 38; return u < 15 ? 0 : u < 17.6 ? 1 : 2; } // 0 verde, 1 amarelo, 2 vermelho
  pinta(t) { const K = [[.02, .02, .02], [6, .25, .1], [5, 2.6, .1], [.3, 5, 1.6]], c = new T.Color(); this.L.forEach((s, i) => { const e = this.estado(s.cl, s.ph, t); for (let k = 0; k < 3; k++) { const on = (e === 2 && k === 0) || (e === 1 && k === 1) || (e === 0 && k === 2); this.b.setColorAt(i * 3 + k, c.setRGB(...(on ? K[k + 1] : K[0]))); } }); this.b.instanceColor.needsUpdate = true; }
}
export function mobiliario(scene) {
  const G = new Geo({ color: 3 }), V = new Geo(), at = (x, z, a) => { const y = piso(x, z).y, c = Math.cos(a), s = Math.sin(a); return (w, h, d, u, v, t, cor, geo = G) => geo.box(x + u * c + t * s, y + v, z - u * s + t * c, a, w / 2, h, d / 2, geo === G ? { color: cor } : undefined, true); };
  M.postes = [];
  for (const [x, z, a] of M.bus) { const b = at(x, z, a), k = [.16, .17, .19]; for (const u of [-1.7, 1.7]) b(.08, 2.4, .08, u, 0, -.6, k); b(3.8, .1, 1.5, 0, 2.4, -.1, k); b(3.4, 1.7, .03, 0, .45, -.62, 0, V); b(2.2, .06, .4, -.4, .48, -.35, [.55, .4, .25]); b(.12, 1.9, 1.1, 1.75, .35, -.1, [.92, .9, .82]); b(.07, 2.7, .07, 2.7, 0, .4, k); b(.05, .5, .5, 2.7, 2.3, .4, [.95, .78, .1]); M.postes.push([x, z, .5]); }
  for (const [x, z, a] of M.eco) { const b = at(x, z, a); [[.1, .45, .2], [.12, .3, .62], [.9, .72, .1]].forEach((c, i) => { b(1.15, 1.35, 1.1, (i - 1) * 1.35, 0, 0, c); b(.95, .28, .9, (i - 1) * 1.35, 1.35, 0, c.map(q => q * .8)); }); M.postes.push([x, z, 1]); }
  for (const [x, z, a] of M.bench) { const b = at(x, z, a), m = [.5, .33, .18]; b(1.7, .06, .42, 0, .42, 0, m); b(1.7, .4, .05, 0, .55, -.22, m); for (const u of [-.7, .7]) b(.07, .42, .4, u, 0, 0, [.12, .13, .13]); }
  const m = new T.Mesh(G.build(), patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), 'mob')); m.castShadow = m.receiveShadow = true; scene.add(m); scene.add(new T.Mesh(V.build(), patch(new T.MeshStandardMaterial({ color: 0xaac4c8, transparent: true, opacity: .28, roughness: .05 }), 'vidro')));
}
// Pessoas: um boneco articulado no próprio shader.
export class Pessoas {
  constructor(scene, max) {
    const p = [], n = [], a = [], v = (P, N, k, c) => { p.push(...P); n.push(...N); a.push(k, c); };
    // Corpo feito de anéis: [altura, meia-largura, meia-profundidade, desvio x, desvio z]
    const anel = (R, k, cor, L = 12) => { const pt = (r, i) => { const t = i / L * 6.2832, x = Math.sin(t), z = Math.cos(t); return [[(r[3] || 0) + x * r[1], r[0], (r[4] || 0) + z * r[2]], x, z]; }; for (let q = 0; q < R.length - 1; q++) for (let i = 0; i < L; i++) { const A = R[q], B = R[q + 1], f = (r, i) => { const m = R.indexOf(r), a = R[Math.max(0, m - 1)], b = R[Math.min(R.length - 1, m + 1)], [P, x, z] = pt(r, i), dy = b[0] - a[0] || 1e-3, inc = -(b[1] - a[1] + b[2] - a[2]) / 2 / Math.abs(dy), N = new T.Vector3(x / Math.max(r[1], .01) * .1, 0, z / Math.max(r[2], .01) * .1).normalize(); N.y = clamp(inc, -3, 3) * Math.sign(dy); N.normalize(); return [P, N.toArray()]; }, a0 = f(A, i), a1 = f(A, i + 1), b0 = f(B, i), b1 = f(B, i + 1), T3 = B[0] > A[0] ? [a0, a1, b1, a0, b1, b0] : [a0, b1, a1, a0, b0, b1]; for (const [P, N] of T3) v(P, N, k, cor); } };
    const geo = (g, k, cor) => { g = g.toNonIndexed(); const P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length; i += 3) v([P[i], P[i + 1], P[i + 2]], [N[i], N[i + 1], N[i + 2]], k, cor); }, bola = (rx, ry, rz, x, y, z, k, cor, s = 10, t = 7) => geo(new T.SphereGeometry(1, s, t).scale(rx, ry, rz).translate(x, y, z), k, cor);
    anel([[.86, .02, .02], [.87, .13, .1], [.93, .16, .118], [1, .152, .11]], 0, 2, 16);
    anel([[.955, .163, .121], [1, .158, .114], [1.09, .14, .1], [1.2, .155, .11, 0, .004], [1.31, .178, .12, 0, .006], [1.385, .186, .112, 0, -.004], [1.43, .168, .09, 0, -.012], [1.452, .13, .078, 0, -.014], [1.468, .088, .066, 0, -.014], [1.482, .062, .058, 0, -.01]], 0, 1, 16);
    anel([[1.45, .054, .054, 0, -.008], [1.5, .047, .05, 0, 0], [1.57, .046, .05, 0, .004]], 0, 3, 10);
    anel([[1.502, .012, .012, 0, .05], [1.51, .034, .034, 0, .04], [1.535, .055, .062, 0, .024], [1.57, .066, .08, 0, .012], [1.62, .074, .09, 0, .006], [1.67, .076, .093, 0, 0], [1.71, .068, .084, 0, -.004], [1.745, .04, .05, 0, -.006], [1.755, .003, .003, 0, -.006]], 0, 3, 16);
    geo(new T.ConeGeometry(.014, .05, 5).rotateX(-.32).translate(0, 1.617, .1), 0, 3); for (const s of [1, -1]) bola(.012, .026, .018, s * .077, 1.615, -.004, 0, 3, 6, 5);
    geo(new T.SphereGeometry(1, 16, 8, 0, 6.2832, 0, 1.62).rotateX(-.62).scale(.086, .104, .106).translate(0, 1.664, -.006), 0, 5); anel([[1.545, .05, .03, 0, -.045], [1.6, .078, .06, 0, -.036], [1.67, .082, .07, 0, -.03]], 0, 5, 10);
    anel([[1.35, .07, .02, 0, -.137], [1.43, .096, .04, 0, -.1], [1.53, .092, .056, 0, -.046], [1.64, .088, .07, 0, -.032]], 0, 6, 12);
    geo(new T.CapsuleGeometry(.1, .17, 4, 10).scale(1.18, 1, .62).translate(0, 1.22, -.165), 0, 7); for (const s of [1, -1]) geo(new T.TorusGeometry(.115, .012, 4, 12, 3.3).rotateZ(-.1).rotateY(Math.PI / 2).translate(s * .095, 1.33, .012), 0, 7);
    for (const s of [1, -1]) {
      const L = s > 0 ? 1 : 2, x = s * .083; anel([[.44, .056, .062, x], [.5, .062, .068, x, .004], [.66, .076, .082, x], [.82, .088, .096, x], [.92, .082, .09, x]], L, 2); anel([[.06, .054, .062, x, .004], [.1, .05, .058, x], [.3, .055, .064, x, -.008], [.42, .058, .064, x], [.52, .058, .064, x, .002]], L + 2, 2);
      anel([[.0, .044, .13, x, .045], [.022, .047, .136, x, .046], [.03, .043, .128, x, .044], [.062, .041, .105, x, .026], [.095, .036, .05, x, -.004], [.11, .03, .036, x, -.006]], L + 2, 4);
      const b = s * .2; anel([[1.12, .042, .045, b + s * .012], [1.2, .045, .049, b + s * .008], [1.31, .048, .055, b], [1.38, .045, .053, b - s * .012], [1.418, .033, .04, b - s * .026], [1.436, .004, .004, b - s * .036]], L + 4, 1, 10); anel([[.905, .024, .029, b + s * .022, .012], [.96, .029, .034, b + s * .02, .008], [1.07, .037, .041, b + s * .014], [1.15, .037, .041, b + s * .012]], L + 6, 8, 10);
      bola(.017, .046, .036, b + s * .022, .868, .018, L + 6, 3, 8, 6); bola(.013, .036, .025, b + s * .018, .818, .024, L + 6, 3, 8, 5); bola(.01, .032, .012, b + s * .012, .862, .055, L + 6, 3, 6, 4);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(a, 2)); this.tri = p.length / 9;
    const at = s => new T.InstancedBufferAttribute(new Float32Array(max * s), s); this.iS = at(4); this.iA = at(3); this.iB = at(3); this.iE = at(1); for (const k of ['iS', 'iA', 'iB', 'iE']) g.setAttribute(k, this[k]);
    // iE escolhe o aspeto: cabelo comprido, mochila, mangas, cor do cabelo e barba
    const VP = 'attribute vec2 aP;attribute vec4 iS;attribute vec3 iA,iB;attribute float iE;varying vec3 vC;varying vec3 vL;varying vec4 vQ;vec3 rx(vec3 p,float y,float a){float c=cos(a),s=sin(a);p.y-=y;return vec3(p.x,y+p.y*c+p.z*s,-p.y*s+p.z*c);}\n';
    const POSE = 'float se=step(1.5,iS.z),zB=iS.z*(1.-se),am=iS.y,ph=iS.x,k=aP.x,sg=mod(k,2.)>.5?1.:-1.;float hip=sin(ph)*sg*am*.62,kn=max(0.,sin(ph+(sg>0.?0.:3.1416)+1.9))*am*1.05,om=hip*.8-zB*2.6-se*.55,co=-(.16+am*.75+zB*.35+se*.8);hip=mix(hip,-1.45,se);kn=mix(kn,-1.4,se);float e1=fract(iE*7.13),e2=fract(iE*13.7),e3=fract(iE*29.3),e4=fract(iE*51.9);';
    const MOVE = 'if(k>.5&&k<2.5)transformed=rx(transformed,.9,-hip);else if(k>2.5&&k<4.5){transformed=rx(transformed,.48,kn);transformed=rx(transformed,.9,-hip);}else if(k>4.5){if(k>6.5)transformed=rx(transformed,1.14,co);transformed=rx(transformed,1.4,om);}else if(transformed.y>1.05){float tw=sin(ph)*am*.1;transformed.xz=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*transformed.xz;}if(aP.y>5.5&&aP.y<6.5&&e1<.55)transformed=vec3(0.,1.62,0.);if(aP.y>6.5&&aP.y<7.5&&e2<.72)transformed=vec3(0.,1.2,0.);if(aP.y>4.5&&aP.y<5.5&&position.y>1.64)transformed+=normal*(.004+.007*fract(sin(dot(floor(position*60.),vec3(12.9,78.2,37.7)))*437.5))*(.5+e4);transformed.y+=abs(sin(ph))*am*.035;';
    const m = patch(new T.MeshStandardMaterial({ roughness: .85 }), 'gente', {
      vp: VP, vn: POSE + 'if(k>.5&&k<2.5)objectNormal=rx(objectNormal,0.,-hip);else if(k>2.5&&k<4.5)objectNormal=rx(objectNormal,0.,kn-hip);else if(k>6.5)objectNormal=rx(objectNormal,0.,co+om);else if(k>4.5)objectNormal=rx(objectNormal,0.,om);',
      vb: 'vL=position;vQ=vec4(aP.y,k,e1<.55?e4:0.,e3);vec3 pele=mix(vec3(.62,.36,.25),vec3(.13,.065,.04),iS.w),cab=iS.w>.45||e3<.45?vec3(.022,.016,.013):e3<.75?vec3(.07,.038,.02):e3<.9?vec3(.26,.15,.06):vec3(.33,.32,.31);' + MOVE + 'float q=aP.y;vC=q<1.5?iA:q<2.5?iB:q<3.5?pele:q<4.5?(e4<.5?vec3(.03):vec3(.6,.58,.54)):q<6.5?cab:q<7.5?mix(iB,vec3(.05,.06,.07),.6):e3<.5?pele:iA;', fp: 'varying vec3 vC;varying vec3 vL;varying vec4 vQ;',
      fc: `diffuseColor.rgb=vC;float q=vQ.x;vec3 l=vL;
if(q>2.5&&q<3.5&&l.y>1.5&&l.z>.03){float X=abs(l.x);vec2 o=vec2(X-.03,l.y-1.632);float olho=smoothstep(1.15,.85,length(o/vec2(.0128,.0056)));diffuseColor.rgb*=1.-.4*smoothstep(1.7,.6,length(o/vec2(.02,.015)));diffuseColor.rgb=mix(diffuseColor.rgb,vC*.25+vec3(.3),olho);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.018,.012),smoothstep(.0066,.005,length(o))*olho);
float s=smoothstep(1.2,.8,length((vec2(X,l.y)-vec2(.031,1.653+.12*(X-.03)))/vec2(.02,.0042)));diffuseColor.rgb=mix(diffuseColor.rgb,vC*.18,s*.85);
float b=smoothstep(1.2,.75,length((vec2(X,l.y)-vec2(0.,1.562))/vec2(.024,.0065)));diffuseColor.rgb=mix(diffuseColor.rgb,vC*vec3(.72,.4,.38),b);diffuseColor.rgb*=1.-.3*smoothstep(.0016,.0004,abs(l.y-1.562))*step(X,.022);
diffuseColor.rgb*=mix(vec3(1.),vec3(1.1,.92,.88),smoothstep(.03,.0,length(vec2(X-.045,l.y-1.595))));
if(vQ.z>.62)diffuseColor.rgb*=1.-.62*smoothstep(1.592,1.572,l.y+.35*max(0.,.03-X)*step(1.565,l.y))*(.8+.2*h21(floor(l.xy*900.)));}
if(q>4.5&&q<6.5)diffuseColor.rgb*=.65+.6*vn(vec2(atan(l.x,l.z)*22.,l.y*9.));
if(q<1.5&&vQ.y<.5){diffuseColor.rgb*=.86+.22*vn(l.xy*vec2(16.,9.)+l.z*8.);if(vQ.w>.5&&l.z>0.){diffuseColor.rgb*=1.-.5*smoothstep(.004,.001,abs(l.x));vec2 bt=vec2(l.x-.009,mod(l.y,.085)-.042);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7),smoothstep(.0055,.004,length(bt)));}diffuseColor.rgb*=1.-.35*smoothstep(.012,.0,l.y-.955)-.3*smoothstep(1.458,1.47,l.y);}
if(q>1.5&&q<2.5){diffuseColor.rgb*=.84+.26*vn(vec2(l.x*26.+l.z*13.,l.y*11.));if(vQ.y>.5)diffuseColor.rgb*=1.-.3*smoothstep(.004,.001,abs(l.z));}
if(q>7.5&&vQ.w<.5&&l.y>1.09)diffuseColor.rgb*=.75;
if(q>3.5&&q<4.5&&l.y<.026)diffuseColor.rgb=mix(vec3(.55),vec3(.03),step(vC.r,.2)*.8);`,
      fr: 'roughnessFactor=vQ.x>2.5&&vQ.x<3.5?.58:vQ.x>4.5&&vQ.x<6.5?.5:.9;', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*(uLamp*luz().g*uNight*4.2+uDen*vec3(1.,.88,.72)*(.45+1.3*uNight));',
    });
    this.G = new Grupo(scene, g, m, max, { sombra: 1 });
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + POSE + MOVE); }; dm.customProgramCacheKey = () => 'genteS'; this.G.m.customDepthMaterial = dm; // a sombra acompanha o passo
  }
  zero() { this.G.zero(); }
  put(p) { const i = this.G.put(p.x, p.y, p.z, p.a, p.t || 1); if (i < 0) return; this.iS.setXYZW(i, p.f, p.amp, p.br || 0, p.pele); this.iA.setXYZ(i, ...p.c1); this.iB.setXYZ(i, ...p.c2); this.iE.setX(i, p.est ??= Math.random()); }
  fim() { this.G.fim(); this.iS.needsUpdate = this.iA.needsUpdate = this.iB.needsUpdate = this.iE.needsUpdate = true; }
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
