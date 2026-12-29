// Habitáculo do carro do jogador: tabliê, volante, painel, navegação e espelho.
import { T, patch, canvas, tex, clamp } from './base.js';
import { estrela } from './carro.js';
const EM = 'totalEmissiveRadiance+=diffuseColor.rgb*uLamp*luz().g*uNight*.35+diffuseColor.rgb*uNight*vec3(.10,.09,.08);';
export function interior(hero, mapa, nivel) {
  const k = hero.k, f = k.f, G = new T.Group(), L = k.L, Z = s => L / 2 - s * L, mt = (cor, r, m = 0) => patch(new T.MeshStandardMaterial({ color: cor, roughness: r, metalness: m, side: T.DoubleSide, envMapIntensity: .42 }), 'dentro', { fe: EM });
  const pele = mt(0x1d1e20, .82), couro = mt(0x5b4635, .62), claro = mt(0x9b968c, .95), metal = mt(0xb9bdc1, .3, .85), preto = mt(0x0b0b0c, .35), add = (g, m, x = 0, y = 0, z = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); G.add(q); return q; };
  const s0 = k.cw, s1 = k.wsT, z0 = Z(s0), z1 = Z(s1), yb = f.yb(s0), topo = f.yr(s1) - .02, larg = s => f.w(s) * .9, van = k.L > 4.8, eye = new T.Vector3(.36, Math.min(topo - .19, yb + .36), z1 - (van ? .3 : .4)), zt = eye.z + .66, yt = Math.min(yb - .005, eye.y - .25);
  const ye = Math.min(topo - .075, eye.y + .2);
  // superfície entre duas linhas de pontos
  const malha = (l, m) => { const p = [], ix = [], n = l[0].length; l.forEach(r => r.forEach(q => p.push(...q))); for (let i = 0; i < l.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return add(g, m); };
  const perfil = (pts, w, m, n = 10) => malha(pts.map(([y, z, b = 0]) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1; return [u * w, y - b * u * u, z + .05 * (1 - u * u)]; })), m);
  const W = larg(.5) - .03; perfil([[yb - .03, z0 + .02], [yt + .005, zt + .16], [yt, zt + .04], [yt - .018, zt - .005], [yt - .06, zt - .02]], W, pele); perfil([[yt - .06, zt - .02], [yt - .075, zt + .005], [yt - .13, zt], [yt - .145, zt - .015]], W, couro); perfil([[yt - .145, zt - .015], [yt - .24, zt + .02], [yt - .42, zt + .16]], W, pele);
  // saídas de ar com aro
  for (const x of [-W + .13, -.17, 0, .17, W - .1]) { const a = add(new T.TorusGeometry(.042, .007, 8, 22), metal, x, yt - .1, zt + .035 - .05 * (x / W) ** 2 * 1), b = add(new T.CircleGeometry(.04, 18).rotateY(Math.PI), preto, x, yt - .1, zt + .036); a.position.z = b.position.z = zt - .008 + .05 * (1 - (x / W) ** 2) - .012; for (const r of [0, 1]) { const c = add(new T.BoxGeometry(r ? .006 : .076, r ? .076 : .006, .006), metal); c.position.copy(a.position); } }
  // painel e ecrã central
  const tela = canvas(512, 192), tp = tex(tela), tm = new T.CanvasTexture(mapa); tm.colorSpace = T.SRGBColorSpace; const luzE = (t, w, h, x, y, z, ry) => { const q = add(new T.PlaneGeometry(w, h).rotateY(Math.PI), new T.MeshBasicMaterial({ map: t, fog: false }), x, y, z); q.rotation.set(-.1, ry, 0, 'YXZ'); const b = add(new T.BoxGeometry(w + .02, h + .02, .014), preto, x, y, z); b.rotation.copy(q.rotation); b.translateZ(.009); return q; };
  const pn = luzE(tp, .31, .116, eye.x, yt + .035, zt + .02, 0), nav = luzE(tm, .185, .185, .02, yt + .035, zt + .02, .14);
  // volante
  const vol = new T.Group(), roda = new T.Group(); vol.add(roda); vol.position.set(eye.x, yt - .125, eye.z + .44); vol.rotation.x = .42; const vm = (g, m, x = 0, y = 0, z = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); roda.add(q); return q; }; vm(new T.TorusGeometry(.18, .0155, 12, 44), pele); vm(new T.TorusGeometry(.18, .0162, 10, 12, .7).rotateZ(-Math.PI / 2 - .35), couro);
  vm(new T.SphereGeometry(1, 20, 12).scale(.068, .056, .024), pele); for (const a of [0, Math.PI, -Math.PI / 2]) { const q = vm(new T.BoxGeometry(.125, a === -Math.PI / 2 ? .03 : .038, .013), a === -Math.PI / 2 ? metal : pele, Math.cos(a) * .112, Math.sin(a) * .112, .004); q.rotation.z = a; } if (hero.tipo === 'brake') { const e = estrela(.024, metal); e.position.z = -.026; roda.add(e); } for (const x of [-.075, .075]) vm(new T.BoxGeometry(.034, .024, .006), metal, x, 0, -.008);
  const col = new T.Mesh(new T.CylinderGeometry(.03, .045, .26, 12).rotateX(Math.PI / 2), pele); col.position.z = .14; vol.add(col); for (const x of [1, -1]) { const h = new T.Mesh(new T.CapsuleGeometry(.007, .11, 3, 8).rotateZ(Math.PI / 2 - x * .2), preto); h.position.set(x * .1, .035, .05); vol.add(h); } G.add(vol);
  // pilares, tejadilho, portas
  const fim = k.rf, n = 9, bordo = i => { const s = s1 + (fim - s1) * i / n; return [k.top * .98, f.yr(s) - .055, Z(s)]; };
  for (const x of [1, -1]) {
    const barra = (a, b, w, d, m) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), q = add(new T.BoxGeometry(w, A.distanceTo(B), d), m); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return q; };
    barra([x * larg(s0) * .99, yb - .14, z0 + .03], [x * k.top * .99, topo - .02, z1 - .02], .045, .06, claro); for (let i = 0; i < n; i++) { const a = bordo(i), b = bordo(i + 1); barra([x * a[0], a[1], a[2]], [x * b[0], b[1], b[2]], .07, .06, claro); }
    for (const s of k.pil) if (s < fim) barra([x * larg(s) * .98, f.yb(s) - .05, Z(s)], [x * k.top * .99, f.yr(s) - .06, Z(s)], .05, .1, s > .7 ? pele : claro);
    const lin = (dy, dx) => Array.from({ length: 12 }, (_, i) => { const s = s0 + .01 + (Math.min(.93, fim) - s0) * i / 11; return [x * (larg(s) - dx), f.yb(s) + dy, Z(s)]; }); malha([lin(.012, .0), lin(.02, .035), lin(-.03, .06)], pele); malha([lin(-.03, .06), lin(-.2, .062)], couro); malha([lin(-.2, .062), lin(-.52, .05)], pele); const p = add(new T.BoxGeometry(.055, .03, .3), pele, x * (larg(.5) - .085), f.yb(.5) - .2, eye.z + .12); p.castShadow = false; barra([x * (larg(.45) - .07), f.yb(.45) - .1, eye.z + .33], [x * (larg(.45) - .07), f.yb(.45) - .1, eye.z + .21], .012, .02, metal);
  }
  malha([-1, -.5, 0, .5, 1].map(u => Array.from({ length: n + 1 }, (_, i) => { const b = bordo(i); return [u * b[0], b[1] + .045 * (1 - u * u) - .005, b[2]]; })), claro);
  // bancos, consola e chapeleira
  const banco = (x, z) => { const g = (w, h, d, X, Y, Q, rx) => { const q = add(new T.CapsuleGeometry(.5, .55, 5, 14), couro, X, Y, Q); q.scale.set(w, h / 1.55, d); q.rotation.x = rx; }; g(.5, .16, .56, x, yt - .55, z + .18, 0); g(.48, .74, .15, x, yt - .16, z - .13, -.2); g(.26, .2, .1, x, yt + .27, z - .25, -.12); }; banco(eye.x, eye.z - .2); banco(-eye.x, eye.z - .2); if (!van) { const z = eye.z - 1.08; for (const x of [.42, 0, -.42]) { const q = add(new T.CapsuleGeometry(.5, .5, 5, 12), couro, x, yt - .16, z); q.scale.set(.44, .42, .15); q.rotation.x = -.25; } } else add(new T.PlaneGeometry(1.7, 1.5), claro, 0, yt - .1, eye.z - .62);
  add(new T.BoxGeometry(.24, .2, .85), pele, 0, yt - .44, eye.z + .22); const al = add(new T.CapsuleGeometry(.021, .05, 4, 10), metal, 0, yt - .27, eye.z + .38); al.rotation.x = .25; add(new T.BoxGeometry(.2, .05, .32), couro, 0, yt - .33, eye.z - .06);
  // espelho: a imagem vem de uma câmara virada para trás
  const rw = [256, 384, 512][nivel], rt = new T.WebGLRenderTarget(rw, rw / 4, { type: T.HalfFloatType, samples: nivel ? 2 : 0 }), ce = new T.PerspectiveCamera(17, 4, .3, 700), pl = new T.PlaneGeometry(.24, .06).rotateY(Math.PI), uv = pl.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, 1 - uv.getX(i)); const esp = add(pl, new T.MeshBasicMaterial({ map: rt.texture, fog: false, color: 0xd8dde0 }), .0, ye, z1 + .07), cx = add(new T.BoxGeometry(.25, .075, .02), preto, 0, 0, 0), pe = add(new T.CylinderGeometry(.008, .008, .09, 8), preto, 0, ye + .045, z1 + .09); pe.rotation.x = .2; esp.lookAt(eye.clone().multiplyScalar(-1).add(esp.position.clone().multiplyScalar(2))); cx.position.copy(esp.position); cx.quaternion.copy(esp.quaternion); cx.translateZ(.012); esp.rotation.z = 0;
  G.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = false; }); hero.body.add(G);
  let t0 = 0, tn = 0, fr = 0; const g = tela.getContext('2d');
  return {
    G, eye, roda, ce, rt,
    passo(dt, J, d) {
      roda.rotation.z = J.st * 9; t0 -= dt; tn -= dt; if (tn <= 0) { tn = nivel ? .12 : .3; tm.needsUpdate = true; } if (t0 > 0) return; t0 = nivel ? .07 : .14;
      g.fillStyle = '#05080a'; g.fillRect(0, 0, 512, 192); const arc = (x, v, cor, txt, sub) => { g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = '#1b2a31'; g.beginPath(); g.arc(x, 104, 70, 2.3, 7.12); g.stroke(); g.strokeStyle = cor; g.beginPath(); g.arc(x, 104, 70, 2.3, 2.3 + 4.82 * clamp(v, .004, 1)); g.stroke(); g.fillStyle = '#f4efe3'; g.textAlign = 'center'; g.font = '700 58px "Barlow Condensed",sans-serif'; g.fillText(txt, x, 120); g.font = '500 19px "Barlow",sans-serif'; g.fillStyle = '#9fb3ba'; g.fillText(sub, x, 146); };
      arc(100, J.v * 3.6 / 240, '#5fd0e6', Math.round(J.v * 3.6), 'km/h'); arc(412, J.rpm / 7000, J.rpm > 5600 ? '#ff5a3c' : '#ff9d3c', (J.rpm / 1000).toFixed(1).replace('.', ','), 'x1000'); g.fillStyle = '#f4efe3'; g.font = '700 54px "Barlow Condensed",sans-serif'; g.fillText(J.re ? 'R' : 'D' + J.g, 256, 118); g.font = '500 24px "Barlow",sans-serif'; g.fillStyle = '#9fb3ba'; g.fillText(d.hora, 256, 40); g.font = '600 21px "Barlow Condensed",sans-serif'; g.fillStyle = d.luz ? '#6fe08c' : '#33444b'; g.fillText('LUZES', 256, 172); tp.needsUpdate = true;
    },
    espelho(ren, scene) { // de tantos em tantos fotogramas, para não pesar
      if (fr++ % (nivel ? 2 : 6)) return; const b = hero.body; b.updateWorldMatrix(true, false); const p = b.localToWorld(new T.Vector3(0, topo - .1, -L / 2 - .05)), q = b.localToWorld(new T.Vector3(0, topo - .75, -L / 2 - 14)); ce.position.copy(p); ce.lookAt(q); ce.updateMatrixWorld(); const v = hero.G.visible, au = ren.shadowMap.autoUpdate; hero.G.visible = false; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, ce); ren.setRenderTarget(null); ren.shadowMap.autoUpdate = au; hero.G.visible = v;
    },
    fora() { rt.dispose(); tp.dispose(); tm.dispose(); G.traverse(q => q.isMesh && q.geometry.dispose()); },
  };
}
