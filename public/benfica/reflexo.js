// Reflexo planar: a cena vista por uma câmara espelhada no plano do chão, para o piso molhado e os centros comerciais.
import * as T from './three.js';
import { U, lerp, clamp } from './base.js';
const vazio = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); vazio.needsUpdate = true;
Object.assign(U, { uRf: { value: vazio }, uRm: { value: new T.Matrix4() }, uRp: { value: new T.Vector4(0, 1, 0, 0) }, uRk: { value: 0 }, uRt: { value: new T.Vector2(1, 1) } });
// refl(ponto, desvio da normal, aspereza): cor refletida, com o borrão a crescer com a aspereza; .a é a confiança (longe do plano não serve).
export const REFL = n => `uniform sampler2D uRf;uniform mat4 uRm;uniform vec4 uRp;uniform float uRk;uniform vec2 uRt;
vec4 refl(vec3 p,vec3 dn,float ro){float h=dot(p,uRp.xyz)-uRp.w,kk=uRk*(1.-smoothstep(.3,1.1,abs(h)));if(kk<.01)return vec4(0.);vec4 q=uRm*vec4(p-uRp.xyz*h,1.);vec2 uv=q.xy/q.w;float dd=length(p-cameraPosition);uv+=vec2(dn.x-dn.z*.3,dn.z+dn.x*.3)*.12*clamp(6./dd,.03,1.);float lo=clamp(9./dd,.06,1.);
vec3 s=vec3(0.);float w=0.,an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<${n};i++){float t=(float(i)+an)/${n}.;vec2 o=vec2(cos(float(i)*2.4+an*6.28)*.22,(t-.5)*2.)*ro*.11*lo;s+=clamp(texture2D(uRf,clamp(uv+o,.002,.998)).rgb,0.,2.2);w++;}return vec4(s/w,kk);}
float fresn(vec3 p,vec3 n){return .02+.98*pow(1.-clamp(dot(normalize(cameraPosition-p),n),0.,1.),5.);}
`;
export class Reflexo {
  constructor(ren, nivel) { this.ren = ren; this.nivel = nivel; this.max = [352, 960, 1440][nivel]; this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: nivel ? 2 : 0 }); this.cam = new T.PerspectiveCamera(); this.n = new T.Vector3(0, 1, 0); this.p = new T.Vector3(); this.f = 0; this.k = 0; this.dentro = null; }
  // plano: { p, n } do chão à frente; quer: 0 a 1; salta: sem transição (outro piso, outra sala)
  passo(scene, cam, plano, quer, dt, esconde, antes, depois) {
    this.k = clamp(this.k + (quer > this.k ? dt * 3 : -dt * 3), 0, 1); if (quer && dt >= 1) this.k = 1; U.uRk.value = this.k; if (!this.k) { U.uRf.value = vazio; return false; }
    if (plano.salta !== this.dentro || !this.f) { this.dentro = plano.salta; this.n.copy(plano.n); this.p.copy(plano.p); } else { this.n.lerp(plano.n, Math.min(1, dt * 5)).normalize(); this.p.x = plano.p.x; this.p.z = plano.p.z; this.p.y = lerp(this.p.y, plano.p.y, Math.min(1, dt * 14)); }
    if (this.f++ % (this.nivel ? 1 : 2)) return false;
    const { ren, rt, n, p } = this, c = this.cam, b = ren.getDrawingBufferSize(new T.Vector2()), k = Math.min(1, this.max / Math.max(b.x, b.y)) * (this.nivel === 2 ? 1 : .9), w = Math.max(4, Math.round(b.x * k)), h = Math.max(4, Math.round(b.y * k)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    const eye = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), d = eye.clone().sub(p).dot(n); if (d < .05) return false;
    const R = v => v.reflect(n), rot = new T.Matrix4().extractRotation(cam.matrixWorld), look = new T.Vector3(0, 0, -1).applyMatrix4(rot).add(eye);
    c.position.copy(eye).addScaledVector(n, -2 * d); const alvo = look.clone().addScaledVector(n, -2 * look.clone().sub(p).dot(n)); c.up.copy(R(new T.Vector3(0, 1, 0).applyMatrix4(rot))); c.lookAt(alvo); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix);
    U.uRm.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); U.uRp.value.set(n.x, n.y, n.z, p.dot(n));
    // corte oblíquo: o que está abaixo do chão não entra na imagem
    const pl = new T.Plane().setFromNormalAndCoplanarPoint(n, p.clone().addScaledVector(n, .04)).applyMatrix4(c.matrixWorldInverse), cl = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements, q = new T.Vector4((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cl.multiplyScalar(2 / cl.dot(q)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1 - .003; e[14] = cl.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis = []; for (const o of esconde) if (o?.visible) { o.visible = false; vis.push(o); } U.uRf.value = vazio; U.uRk.value = 0; antes?.(c); const au = ren.shadowMap.autoUpdate, at = ren.getRenderTarget(); ren.shadowMap.autoUpdate = false; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, c); ren.setRenderTarget(at); ren.shadowMap.autoUpdate = au; depois?.(); for (const o of vis) o.visible = true; U.uRf.value = rt.texture; U.uRk.value = this.k; return true;
  }
}
