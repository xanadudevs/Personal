# Constrói as pessoas a partir dos dados CC0 do MakeHuman (www.makehumancommunity.org):
# corpo deformado, roupa ajustada, esqueleto de 21 ossos e uma textura por pessoa.
# Uso: 1-corpos.py <pasta makehuman/data com 3dobjs, targets e rigs> <pasta data com clothes, hair, skins> <saída>
import sys, json, re, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
BASE, ROUPA, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
PEOPLE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pessoas.json')))

V0, UV0, F, FT, g = [], [], [], [], ''
for l in open(BASE + '/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V0.append([float(q) for q in p[1:4]])
    elif p[0] == 'vt': UV0.append([float(q) for q in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f' and g == 'body': q = [r.split('/') for r in p[1:]]; F.append([int(r[0]) - 1 for r in q]); FT.append([int(r[1]) - 1 for r in q])
V0, UV0, F, FT = np.array(V0), np.array(UV0), np.array(F), np.array(FT)
RIG = json.load(open(BASE + '/rigs/default.mhskel')); PES = json.load(open(BASE + '/rigs/default_weights.mhw'))['weights']
OSSOS = ['bacia', 'coluna', 'peito', 'pescoco', 'cabeca'] + [a + s for s in 'LR' for a in ('clav', 'braco', 'antebraco', 'mao')] + [a + s for s in 'LR' for a in ('coxa', 'perna', 'pe', 'dedos')]
RAIZ = {'root': 0, 'spine04': 1, 'spine02': 2, 'neck01': 3, 'head': 4}
for i, s in enumerate('LR'):
    for k, b in enumerate(('clavicle', 'upperarm01', 'lowerarm01', 'wrist')): RAIZ[f'{b}.{s}'] = 5 + 4 * i + k
    for k, b in enumerate(('upperleg01', 'lowerleg01', 'foot')): RAIZ[f'{b}.{s}'] = 13 + 4 * i + k
    for t in range(1, 6): RAIZ[f'toe{t}-1.{s}'] = 16 + 4 * i
CAB = ['root', 'spine04', 'spine02', 'neck01', 'head'] + [f'{b}.{s}' for s in 'LR' for b in ('clavicle', 'upperarm01', 'lowerarm01', 'wrist')] + [f'{b}.{s}' for s in 'LR' for b in ('upperleg01', 'lowerleg01', 'foot', 'toe2-1')]
def alvo(b):
    while b not in RAIZ: b = RIG['bones'][b]['parent']
    return RAIZ[b]
def ordem(b): n = 0; p = RIG['bones'][b]['parent']; return 0 if p is None else 1 + ordem(p)
W = np.zeros((len(V0), 21)); WF = {}
for b, l in PES.items():
    k = alvo(b)
    for i, w in l: W[i, k] += w
    if b.startswith(('finger', 'metacarpal')): a = np.zeros(len(V0)); a[[i for i, _ in l]] = [w for _, w in l]; WF[b] = a

def alvo_mh(nome, k, V):
    for l in open(f'{BASE}/targets/{nome}.target'):
        p = l.split()
        if len(p) == 4 and p[0] != '#': V[int(p[0])] += k * np.array([float(q) for q in p[1:]])
def junta(V, b, fim='head'): return V[RIG['joints'][RIG['bones'][b][fim]]].mean(0)
def roda(eixo, a): eixo = eixo / np.linalg.norm(eixo); K = np.array([[0, -eixo[2], eixo[1]], [eixo[2], 0, -eixo[0]], [-eixo[1], eixo[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def dedos(V):  # a mão descontraída, com os dedos meio fechados
    N = V.copy()
    for s in 'LR':
        pul = junta(V, f'wrist.{s}'); ind, mind = junta(V, f'finger2-1.{s}'), junta(V, f'finger5-1.{s}'); palma = np.cross(ind - pul, mind - pul) * (1 if s == 'R' else -1)
        for d in range(1, 6):
            M = np.eye(4)
            for f, a in zip((1, 2, 3), ((6, 6, 8) if d == 1 else (9 + 2 * d, 20, 12))):
                b = f'finger{d}-{f}.{s}'; h, t = junta(V, b), junta(V, b, 'tail'); eixo = np.cross(t - h, palma); R = roda(eixo, np.radians(a)); T = np.eye(4); T[:3, :3] = R; T[:3, 3] = h - R @ h; M = M @ T
                w = WF.get(b)
                if w is None: continue
                N += w[:, None] * ((V @ M[:3, :3].T + M[:3, 3]) - V)
    return N
def mhclo(p, V):
    pos, esc, apaga, modo = [], {}, set(), ''; ref = {}
    for l in open(p):
        q = l.split()
        if not q or q[0].startswith('#'): continue
        if q[0] in ('x_scale', 'y_scale', 'z_scale'): esc[q[0][0]] = (int(q[1]), int(q[2]), float(q[3])); continue
        if q[0] == 'verts': modo = 'v'; continue
        if q[0] == 'delete_verts': modo = 'd'; continue
        if modo == 'v' and re.match(r'-?\d', q[0]): pos.append((int(q[0]),) * 3 + (1., 0., 0., 0., 0., 0.) if len(q) == 1 else tuple(int(x) for x in q[:3]) + tuple(float(x) for x in q[3:9]))
        elif modo == 'd':
            q = ' '.join(q).replace(' - ', '-').split()
            for r in q: a = r.split('-'); apaga.update(range(int(a[0]), int(a[-1]) + 1))
    a = np.array(pos); i = a[:, :3].astype(int); w = a[:, 3:6]; d = a[:, 6:9] if a.shape[1] > 6 else np.zeros((len(a), 3)); S = np.ones(3)
    for k, c in enumerate('xyz'):
        if c in esc: v1, v2, r = esc[c]; S[k] = abs(V[v1, k] - V[v2, k]) / r
    return (V[i] * w[:, :, None]).sum(1) + d * S, (W[i] * w[:, :, None]).sum(1), apaga
def peca(pasta, V):
    n = os.path.basename(pasta); arq = [f for f in os.listdir(pasta) if f.endswith('.mhclo')][0]; z = np.load(f'{pasta}/{arq[:-6]}.npz', allow_pickle=True); P, w, ap = mhclo(f'{pasta}/{arq}', V); return P, w, z['fvert'].astype(int), z['texco'], z['fuvs'].astype(int), ap
def tex(p, modo='RGBA'): return Image.open(p).convert(modo)
ZONAS = {'roupa': (0, 0, 640, 640), 'cara': (640, 0, 384, 384), 'peito': (640, 384, 192, 256), 'mao': (832, 384, 192, 256), 'sapato': (0, 640, 384, 384), 'cabelo': (384, 640, 384, 384), 'olho': (768, 640, 128, 128), 'sobr': (768, 768, 256, 128), 'perna': (768, 896, 256, 128)}

def pessoa(nome, c):
    V = V0.copy()
    for t, k in c['alvos'].items(): alvo_mh(t, k, V)
    V = dedos(V); partes = []  # (posições, pesos, faces, uv, faces uv, zona, tinta)
    atlas = Image.new('RGBA', (1024, 1024), (128, 128, 128, 255)); nor = Image.new('RGB', (1024, 1024), (128, 128, 255)); esconde = set()
    def poe(zona, uv, fuv, imagem, normal=None, folga=.004, fatia=None):
        u = uv[np.unique(fuv)]; a, b = np.maximum(u.min(0) - folga, 0), np.minimum(u.max(0) + folga, 1); x, y, w, h = ZONAS[zona]
        if fatia: x, w = x + w * fatia[0] // fatia[1], w // fatia[1]
        W_, H_ = imagem.size; cx = (int(a[0] * W_), int((1 - b[1]) * H_), int(np.ceil(b[0] * W_)), int(np.ceil((1 - a[1]) * H_))); atlas.paste(imagem.crop(cx).resize((w, h), Image.LANCZOS), (x, y))
        if normal: k = normal.size[0] / W_; nor.paste(normal.crop(tuple(int(q * k) for q in cx)).resize((w, h), Image.LANCZOS), (x, y))
        l, t, r, bb = cx; X = uv[:, 0] * W_; Y = (1 - uv[:, 1]) * H_; return np.stack([(x + (X - l) / (r - l) * w) / 1024, (y + (Y - t) / (bb - t) * h) / 1024], 1)
    for tipo, zona in (('roupa', 'roupa'), ('sapato', 'sapato')):
        P, w, f, uv, fu, ap = peca(f'{ROUPA}/clothes/{c[tipo]}', V); esconde |= ap; d = f'{ROUPA}/clothes/{c[tipo]}/{c[tipo]}'; im = tex(d + '_diffuse.png')
        if os.path.exists(d + '_ao.png'):
            ao = np.asarray(tex(d + '_ao.png', 'L').resize(im.size), float)[..., None] / 255; A = np.asarray(im, float); A[..., :3] *= .35 + .65 * ao; im = Image.fromarray(A.astype('uint8'))
        A = np.asarray(im, float).copy(); fu_ = A[..., 3:] < 200; al = Image.fromarray(np.dstack([A[..., :3] * ~fu_, ~fu_ * 255.]).astype('uint8')).filter(ImageFilter.BoxBlur(24)); al = np.asarray(al, float); A[..., :3] = np.where(fu_, al[..., :3] / np.maximum(al[..., 3:] / 255, .02), A[..., :3]).clip(0, 255); A[..., 3] = 255
        if tipo == 'roupa' and (c.get('tinta') or 'matiz' in c):  # só a parte de cima: a camisola fica neutra e recebe a cor de cada pessoa
            H, L = A.shape[:2]; pai = np.arange(len(P))
            def raiz(q):
                while pai[q] != q: pai[q] = pai[pai[q]]; q = pai[q]
                return q
            for a_ in f:
                for q in a_[1:]: pai[raiz(q)] = raiz(a_[0])
            comp = np.array([raiz(q) for q in range(len(P))]); anca = junta(V, 'upperleg01.L')[1]; cima = {q for q in set(comp) if P[comp == q][:, 1].mean() > anca + 1.1}; mk = Image.new('L', (L, H)); dr = ImageDraw.Draw(mk)
            for a_, u_ in zip(f, fu):
                if comp[a_[0]] in cima: dr.polygon([(uv[q, 0] * L, (1 - uv[q, 1]) * H) for q in u_], fill=255)
            m = np.asarray(mk.filter(ImageFilter.MaxFilter(9)), float)[..., None] / 255
            if c.get('tinta'):
                lum = A[..., :3] @ [.3, .59, .11]; d_ = m[..., 0] > .5; med = np.median(lum[d_]); r, b_ = A[..., 0], A[..., 2]; fora_ = d_ & ((r > b_ * 1.1) & (r > 45) | (lum > med * 1.7)); q = Image.fromarray((fora_ * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)); q = q.resize((L // 4, H // 4)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(4)).resize((L, H)); q = np.asarray(q, float) / 255
                liso = np.asarray(Image.fromarray(np.where(fora_, med, lum).astype('uint8')).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(14)), float); lum = lum * (1 - q) + (med * .7 + liso * .3) * q; A[..., :3] = A[..., :3] * (1 - m) + np.clip(lum / med * 165, 30, 240)[..., None] * m; A[..., 3:] = 255 - 80 * m
            else: h = np.asarray(Image.fromarray(A[..., :3].astype('uint8')).convert('HSV')).copy(); h[..., 0] = (h[..., 0].astype(int) + c['matiz']) % 256; h[..., 1] = h[..., 1] * .75; A[..., :3] = A[..., :3] * (1 - m) + np.asarray(Image.fromarray(h, 'HSV').convert('RGB'), float) * m
        A[..., 3] = np.where(fu_[..., 0], 0, A[..., 3])
        im = Image.fromarray(A.astype('uint8')); n = d + '_normal.png'; partes.append((P, w, f, poe(zona, uv, fu, im, tex(n, 'RGB') if os.path.exists(n) else None), fu, {'roupa': 1, 'sapato': 2}[tipo]))
    # pele à vista: cara, mãos e, com saia, as pernas
    fica = ~np.array([all(i in esconde for i in f) for f in F]); y = V[F].mean(1)[:, 1]; lingua = sum(np.isin(np.arange(len(V)), [i for i, w in l if w > .3]) for b, l in PES.items() if b.startswith('tongue')) > 0; fica &= ~lingua[F].any(1); pesc = junta(V, 'neck01')[1]; joelho = junta(V, 'lowerleg01.L')[1]; dom = W[F].sum(1).argmax(1); pele = tex(f'{ROUPA}/skins/textures/{c["pele"]}.png'); A = np.asarray(pele, float).copy(); A[..., 3] = 255; pele = Image.fromarray(A.astype('uint8'))
    saia = c.get('saia', 0); nu = c.get('manga', 0); cab = dom == 4
    t_ = np.asarray(pele); um = UV0[FT].mean(1); ct = t_[((1 - um[:, 1]) * (t_.shape[0] - 1)).astype(int), (um[:, 0] * (t_.shape[1] - 1)).astype(int)].astype(float); cab_uv = um[cab & (V[F].mean(1)[:, 2] > np.percentile(V[F].mean(1)[cab, 2], 92))]; lim = cab_uv[:, 0].max() - .26; boca = cab & (ct[:, 0] > 1.75 * ct[:, 1]) & ((um[:, 0] < lim) | (um[:, 1] < np.percentile(cab_uv[:, 1], 2) - .12)); fica &= ~boca; resto = cab & (um[:, 0] < lim); cab &= ~resto
    grupos = {'cara': cab, 'peito': resto | ~cab & (y > pesc - c.get('decote', 1.3)) & np.isin(dom, [2, 3, 5, 9]), 'mao': np.isin(dom, [8, 12] + ([6, 7, 10, 11] if nu else [])), 'perna': saia * np.isin(dom, [13, 14, 17, 18]) * (y < joelho + 1.6) > 0}
    for z, m in grupos.items():
        m = m & fica
        if m.sum() < 5: continue
        # da pele só segue o que se vê; o resto fica de cor lisa
        mk = Image.new('L', pele.size); dr = ImageDraw.Draw(mk); w_, h_ = pele.size
        for u_ in FT[m]: dr.polygon([(UV0[q, 0] * w_, (1 - UV0[q, 1]) * h_) for q in u_], fill=255)
        mk = mk.filter(ImageFilter.MaxFilter(7)); lisa = np.asarray(pele)[np.asarray(mk) > 0].mean(0); sk = Image.composite(pele, Image.new('RGBA', pele.size, tuple(int(q) for q in lisa)), mk); partes.append((V, W, F[m], poe(z, UV0, FT[m], sk), FT[m], 0))
    P, w, f, uv, fu, _ = peca(f'{ROUPA}/eyes/low-poly', V); im = np.asarray(tex(f'{ROUPA}/eyes/materials/{c.get("olhos", "brown")}_eye.png'), float).copy(); im[..., 3] = 255; partes.append((P, w, f, poe('olho', uv, fu, Image.fromarray(im.astype('uint8'))), fu, 4))
    for k, z in (('cabelo', 'cabelo'), ('sobr', 'sobr')):
        d = f'{ROUPA}/{"hair" if k == "cabelo" else "eyebrows"}/{c[k]}'; P, w, f, uv, fu, _ = peca(d, V); im = [q for q in os.listdir(d) if q.endswith('.png') and 'normal' not in q and 'ao' not in q and 'bump' not in q and 'spec' not in q]; im = tex(f'{d}/{sorted(im, key=lambda q: "diffuse" not in q)[0]}')
        A = np.asarray(im, float).copy(); a = A[..., 3:] / 255; cor = (A[..., :3] * a).sum((0, 1)) / max(1, a.sum())
        if 'tom' in c: l = A[..., :3].mean(-1, keepdims=True) / max(1, cor.mean()); A[..., :3] = np.clip(np.array(c['tom']) * (.45 + .55 * l), 0, 255); cor = np.array(c['tom'])
        A[..., :3] = A[..., :3] * a + cor * (1 - a); w = w * 0; w[:, 4] = 1; partes.append((P, w, f, poe(z, uv, fu, Image.fromarray(A.astype('uint8')), None, 0), fu, 3))
    # uma só malha: um vértice por par (posição, uv)
    pos, pes, uvs, tri, mat, nn = [], [], [], [], [], 0; nrm = []
    for P, w, f, uv, fu, m in partes:
        n = np.zeros_like(P); T = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); TT = np.concatenate([fu[:, [0, 1, 2]], fu[:, [0, 2, 3]]]); ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, TT = T[ok], TT[ok]
        ff, base = (F, V) if m == 0 else (f, P); t2 = np.concatenate([ff[:, [0, 1, 2]], ff[:, [0, 2, 3]]]); c_ = np.cross(base[t2[:, 1]] - base[t2[:, 0]], base[t2[:, 2]] - base[t2[:, 0]])
        for k in range(3): np.add.at(n, t2[:, k], c_)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); par, inv = np.unique(np.stack([T.ravel(), TT.ravel()], 1), axis=0, return_inverse=True); inv = inv.ravel()
        pos.append(P[par[:, 0]]); nrm.append(n[par[:, 0]]); pes.append(w[par[:, 0]]); uvs.append(uv[par[:, 1]]); tri.append(inv.reshape(-1, 3) + nn); mat += [m] * len(par); nn += len(par)
    pos, pes, uvs, tri, nrm = map(np.concatenate, (pos, pes, uvs, tri, nrm)); J = np.array([junta(V, b) for b in CAB]); chao = pos[:, 1].min(); esc = c['altura'] / (V[F].reshape(-1, 3)[:, 1].max() - chao); zc = J[0, 2]
    for a in (pos, J): a[:, 1] -= chao; a[:, 2] -= zc; a *= esc
    o = np.argsort(-pes, 1)[:, :3]; ww = np.take_along_axis(pes, o, 1); ww /= ww.sum(1, keepdims=True)
    # sola: calcanhar e ponta de cada pé, para o pé assentar mesmo no chão
    sola = []
    for k in (15, 19): m = (np.array(mat) == 2) & (np.isin(o[:, 0], [k, k + 1])); q = pos[m]; b = q[q[:, 1] < .035]; sola += [b[b[:, 2].argmin()].tolist(), b[b[:, 2].argmax()].tolist()]
    json.dump({'nome': nome, 'pos': pos.ravel().round(5).tolist(), 'nor': nrm.ravel().round(4).tolist(), 'uv': uvs.ravel().round(6).tolist(), 'tri': tri.ravel().tolist(), 'mat': mat, 'osso': o.ravel().tolist(), 'peso': ww.ravel().round(4).tolist(), 'juntas': J.round(5).tolist(), 'sola': sola, 'tinta': c.get('tinta', 0), 'mulher': c.get('mulher', 0)}, open(f'{OUT}/{nome}.json', 'w'))
    atlas.save(f'{OUT}/{nome}.png'); nor.resize((512, 512), Image.LANCZOS).save(f'{OUT}/{nome}n.png'); print(nome, len(pos), 'vértices', len(tri), 'triângulos; por material', [int((np.array(mat)[tri[:, 0]] == k).sum()) for k in range(5)])
so = sys.argv[4:]
for n, c in PEOPLE.items():
    if not so or n in so: pessoa(n, c)
