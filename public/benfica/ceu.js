// Céu, sol, nuvens, estrelas e luz ambiente conforme a hora.
import { T, U, lerp, smooth } from './base.js';
const V = 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
const F = `varying vec3 vD;uniform vec3 uS,uZen,uHor,uGl;uniform float uT,uN,uCl,uEnv,uNev,uFl;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),mu=max(dot(d,uS),0.);vec3 c=mix(uHor,uZen,1.-exp(-y*4.2));c+=uGl*(pow(mu,6.)*.35*exp(-y*2.5)+pow(mu,90.)*.8);
if(uEnv<.5)c+=uGl*smoothstep(.99985,.99995,dot(d,uS))*60.*(1.-uCl);
if(uN>.05&&uEnv<.5){vec3 q=d*260.,qi=floor(q);float s=step(.9965,h(qi.xy+qi.z*7.1))*smoothstep(.42,.1,length(fract(q)-.5))*(.4+.9*h(qi.yz));c+=s*uN*.7*smoothstep(.0,.35,d.y)*(1.-uCl);}
if(d.y>.015){vec2 p=d.xz/(d.y+.09)*.75+uT*.004;float f=fb(p*1.15),g=fb(p*1.15+uS.xz*.22);float th=mix(.56,.2,uCl);float a=smoothstep(th,th+.26,f)*smoothstep(.015,.16,d.y);float sh=clamp(.62+(f-g)*2.4,0.,1.);vec3 cl=mix(uHor*.62+uZen*.25,uHor*.9+uGl*(.65+.8*pow(mu,3.)),sh);c=mix(c,cl*mix(1.,.72,uCl),a*mix(.82,1.,uCl));}
c=mix(c,uHor*.86,uNev*exp(-y*y*2.));if(uEnv<.5)c+=vec3(.5,.56,.72)*uFl*(.4+.9*fb(d.xz/(y+.2)*1.3))*smoothstep(-.02,.12,d.y);
if(d.y<0.)c=mix(c,uHor*.55,smoothstep(0.,-.06,d.y));
if(uEnv>.5)c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.,1.,1.02),.62);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const K = [ // altura do sol: zénite, horizonte, brilho, sol
  [-.3, [.012, .017, .040], [.055, .052, .066], [.0, .0, .0], [.34, .42, .66]], [-.1, [.03, .05, .12], [.23, .17, .19], [.5, .2, .1], [.16, .16, .24]], [.0, [.10, .17, .33], [.80, .47, .32], [1.6, .62, .22], [1.6, .7, .3]], [.14, [.13, .27, .55], [.80, .62, .48], [1.5, .8, .38], [4.9, 2.9, 1.45]], [.4, [.12, .29, .66], [.58, .68, .80], [.8, .7, .55], [5.9, 4.7, 3.35]], [1, [.09, .25, .64], [.52, .67, .86], [.6, .58, .52], [6.1, 5.35, 4.3]]];
export class Ceu {
  constructor(scene, ren) {
    this.u = { uS: { value: U.uSun.value }, uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uGl: { value: new T.Color() }, uT: U.uTime, uN: { value: 0 }, uCl: { value: 0 }, uEnv: { value: 0 }, uNev: { value: 0 }, uFl: { value: 0 } };
    this.m = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: this.u, side: T.BackSide, depthWrite: false, depthTest: true })); this.m.frustumCulled = false; this.m.renderOrder = -10; scene.add(this.m);
    this.env = new T.Scene(); this.env.add(this.m.clone()); this.gnd = new T.Mesh(new T.CylinderGeometry(6, 6, 1.1, 24, 1, true).translate(0, -.2, 0), new T.MeshBasicMaterial({ side: T.BackSide })); this.gd = new T.Mesh(new T.CircleGeometry(8, 24).rotateX(-Math.PI / 2).translate(0, -.75, 0), new T.MeshBasicMaterial()); this.env.add(this.gnd, this.gd); this.pm = new T.PMREMGenerator(ren); this.ren = ren; this.scene = scene; this.sol = new T.Color(); this.last = null;
  }
  hora(h, nuv) { // dia de primavera em Lisboa
    const H = (h - 13.4) / 24 * 2 * Math.PI, la = .6763, de = .17, al = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(de) * Math.cos(la)); this.alt = al;
    const sy = Math.sin(al); let i = 0; while (i < K.length - 2 && sy > K[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (sy - K[i][0]) / (K[i + 1][0] - K[i][0]))), g = k => K[i][k].map((v, j) => lerp(v, K[i + 1][k][j], t));
    const dia = smooth(-.12, .2, sy), cz = [.42, .45, .49].map(v => v * lerp(.05, 1, dia)); const mx = (c, k) => c.map((v, j) => lerp(v, cz[j] * k, nuv * .85)); this.u.uZen.value.setRGB(...mx(g(1), .75)); this.u.uHor.value.setRGB(...mx(g(2), 1)); this.u.uGl.value.setRGB(...g(3).map(v => v * (1 - nuv * .92))); this.u.uCl.value = nuv; this.u.uN.value = U.uNight.value = 1 - smooth(-.10, .10, sy);
    const lua = sy < -.08, a = lua ? .9 : Math.max(al, .035); U.uSun.value.set(-Math.sin(az) * Math.cos(a), Math.sin(a), Math.cos(az) * Math.cos(a)); if (lua) U.uSun.value.set(.45, .8, .35).normalize(); this.sol.setRGB(...g(4)).multiplyScalar((1 - nuv * .86) * (lua ? 1 : smooth(-.09, .05, sy) || .0)); U.uGlow.value.copy(this.u.uGl.value).multiplyScalar(.55);
    const k = `${(h * 5 | 0)}|${nuv.toFixed(1)}`; if (k !== this.last) { this.last = k; const f = this.u.uHor.value; const s = this.sol, q = .16 + .1 * dia; this.gnd.material.color.setRGB(f.r * .5 + s.r * .075, f.g * .48 + s.g * .07, f.b * .45 + s.b * .062); this.gd.material.color.setRGB(f.r * .2 + s.r * q * .4, f.g * .2 + s.g * q * .4, f.b * .2 + s.b * q * .38); this.u.uEnv.value = 1; const old = this.rt, tm = this.ren.toneMapping; this.ren.toneMapping = T.NoToneMapping; this.rt = this.pm.fromScene(this.env, 0, .1, 100); this.ren.toneMapping = tm; this.scene.environment = this.rt.texture; if (old) old.dispose(); this.u.uEnv.value = 0; }
  }
}
