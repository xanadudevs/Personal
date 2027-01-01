// A rua refletida na pintura e nos vidros: dois planos de fachadas à distância e altura verdadeiras, céu e alcatrão.
// Não desenha a cena outra vez, por isso também serve no telemóvel.
import { T, U, lerp, wrapA } from './base.js';
Object.assign(U, { uRuaE: { value: new T.Vector4(0, 0, 0, 1) }, uRuaP: { value: new T.Vector4(14, 10, 14, 10) }, uRuaY: { value: 0 }, uRuaH: { value: new T.Color() }, uRuaZ: { value: new T.Color() }, uRuaS: { value: new T.Color() } });
export const RUA = `uniform vec4 uRuaE,uRuaP;uniform float uRuaY;uniform vec3 uRuaH,uRuaZ,uRuaS;
vec3 rua(vec3 p,vec3 r){vec2 la=vec2(uRuaE.w,-uRuaE.z),fr=uRuaE.zw;float u=dot(p.xz-uRuaE.xy,la),s=dot(p.xz,fr),ru=dot(r.xz,la),rs=dot(r.xz,fr);
vec3 c=mix(uRuaH,uRuaZ,1.-exp(-max(r.y,0.)*3.6))+uGlow*.5*pow(max(dot(r,uSun),0.),8.);
float D=ru>0.?uRuaP.x:uRuaP.z,A=ru>0.?uRuaP.y:uRuaP.w,t=max(.5,D-u*sign(ru))/max(abs(ru),.02),h=p.y+r.y*t-uRuaY,z=s+rs*t,lg=smoothstep(95.,35.,t);
float b=h21(vec2(floor(z/15.),sign(ru)*3.+7.)),al=A*(.72+.4*b)*step(.1,fract(z/15.)+b*.1);
float pd=smoothstep(al+.35,al-.35,h);vec3 cp=mix(vec3(.62,.53,.42),vec3(.66,.64,.6),h21(vec2(b,2.)));cp=mix(cp,vec3(.6,.42,.33),step(.78,b));
vec2 j=abs(fract(vec2(z/2.9,h/3.05))-vec2(.5,.56));float jn=smoothstep(.3,.14,j.x)*smoothstep(.34,.18,j.y)*lg*.8;
float so=max(0.,-sign(ru)*dot(uSun.xz,la));vec3 lu=uRuaS*so+uRuaH*.42;cp=mix(cp*lu,uRuaH*.16+vec3(1.,.66,.34)*uNight*step(.6,h21(floor(vec2(z/2.9,h/3.05))+b))*.5,jn);
c=mix(c,cp,pd*(.35+.65*lg));
float cx=abs(fract(z/9.)-.5)*9.,cy=h-5.1,ar=smoothstep(1.,.8,length(vec2(cx/2.3,cy/2.1))+.3*(vn(vec2(z,h)*1.7)-.5));c=mix(c,vec3(.1,.17,.05)*(uRuaS*.5+uRuaH*.4),ar*lg*.9);
if(h<0.){float q=(uRuaY-p.y)/min(r.y,-.01),uq=abs(u+ru*q);vec3 g=mix(vec3(.1),vec3(.42,.4,.36),smoothstep(.2,-.2,(ru>0.?uRuaP.x:uRuaP.z)*.55-uq));c=g*(uRuaS*max(uSun.y,0.)+uRuaH*.5);}
return c;}
`;
// Segue a rua do carro: direção, distância às paredes de cada lado e altura delas.
export class Rua {
  constructor() { this.t = 0; this.P = [14, 10, 14, 10]; this.a = null; }
  lado(W, x, z, y, cx, cz) { for (let d = 2; d < 46; d += .8) { const l = W.paredes(x + cx * d, z + cz * d); if (!l) continue; let m = null; for (const w of l) { if (w[5] < y + 2.6) continue; const ex = w[2] - w[0], ez = w[3] - w[1], k = cx * ez - cz * ex; if (Math.abs(k) < 1e-3) continue; const q = ((w[0] - x) * ez - (w[1] - z) * ex) / k, v = ((w[0] - x) * cz - (w[1] - z) * cx) / k; if (q > 1 && q < 48 && v >= -.02 && v <= 1.02 && (!m || q < m[0])) m = [q, w[5] - y]; } if (m) return m; } return [46, 6]; }
  passo(dt, J, W, R, ceu) {
    const u = ceu.u, s = ceu.sol; U.uRuaH.value.copy(u.uHor.value); U.uRuaZ.value.copy(u.uZen.value); U.uRuaS.value.copy(s).multiplyScalar(.3183); this.t -= dt;
    if (this.t <= 0 || this.a === null) { this.t = .12; const r = R.perto(J.x, J.z, J.y, 30), q = r && R.em(r.e, r.s); let a = q ? Math.atan2(q[3], q[4]) : J.a; if (this.a !== null && Math.abs(wrapA(a - this.a)) > Math.PI / 2) a += Math.PI; this.alvo = a; const c = Math.cos(a), n = Math.sin(a); this.Q = [...this.lado(W, J.x, J.z, J.y, c, -n), ...this.lado(W, J.x, J.z, J.y, -c, n)]; }
    const k = this.a === null || dt >= 1 ? 1 : Math.min(1, dt * 3); this.a = this.a === null ? this.alvo : this.a + wrapA(this.alvo - this.a) * k; for (let i = 0; i < 4; i++) this.P[i] = lerp(this.P[i], this.Q[i], k);
    U.uRuaE.value.set(J.x, J.z, Math.sin(this.a), Math.cos(this.a)); U.uRuaP.value.set(...this.P); U.uRuaY.value = J.y;
  }
}
