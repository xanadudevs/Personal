# Prepara os materiais fotografados (Poly Haven, CC0) para o jogo: cor equilibrada + relevo e aspereza.
# Uso: python3 -I 5-materiais.py <pasta com d/ (cor), n/ (relevo nor_gl) e a/ (arm)> <saída>
import sys
import numpy as np
from PIL import Image
E, S = sys.argv[1:3]
# nome no jogo: (ficheiro, cor média pretendida, quanto se tira das manchas grandes, contraste, saturação)
MAT = {
    'estrada': ('asphalt_04', (98, 97, 95), .85, 1.15, .6), 'parque': ('asphalt_02', (112, 110, 106), .7, .9, .8),
    'relva': ('grass_ground', (88, 100, 52), .6, 1.25, 1.1), 'terra': ('dirt_floor', (145, 122, 86), .6, 1.1, .9),
    'lajes': ('concrete_pavement', (160, 155, 143), .5, 1.1, .7), 'mata': ('forest_leaves_03', (90, 74, 48), .5, 1, 1),
    'recreio': ('rubberized_track', (164, 82, 60), .6, 1, 1), 'reboco': ('painted_plaster_wall', (232, 230, 226), .5, 1, .4),
    'telha': ('clay_roof_tiles_02', (176, 98, 68), .4, .9, .75),
}
lin = lambda c: (c / 255.) ** 2.2
def borra(a, s):
    f = np.fft.fft2(a, axes=(0, 1)); n = a.shape[0]; k = np.fft.fftfreq(n); g = np.exp(-2 * (np.pi * s) ** 2 * (k[:, None] ** 2 + k[None, :] ** 2)); return np.real(np.fft.ifft2(f * g[..., None], axes=(0, 1)))
for nome, (f, alvo, manchas, con, sat) in MAT.items():
    le = lambda p: np.asarray(Image.open(f'{E}/{p}/{f}.jpg').convert('RGB'), float)
    c, n, arm = lin(le('d')), le('n'), le('a'); m = c.mean((0, 1)); c = c * (m / np.maximum(borra(c, 70), 1e-3)) ** manchas
    y = c.mean(2, keepdims=True); c = y + (c - y) * sat; c = np.maximum(c, 1e-4) / c.mean((0, 1)); c = c ** con; c *= (.45 + .55 * arm[..., :1] / 255); c = c / c.mean((0, 1)) * lin(np.array(alvo, float))
    c = (np.clip(c, 0, 1) ** (1 / 2.2) * 255).round().astype('uint8'); r = np.dstack([n[..., 0], n[..., 1], arm[..., 1]]).astype('uint8')
    for t, z in ((1024, ''), (512, '_p')):
        for a, k, q in ((c, 'c', 72), (r, 'n', 74)): Image.fromarray(a).resize((t, t), Image.LANCZOS).save(f'{S}/{nome}_{k}{z}.webp', quality=q, method=6)
