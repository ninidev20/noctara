"""Convierte las láminas de concepto en sprites a su tamaño real.

Quita el fondo, reduce cada figura a su cuadrícula con el color que manda en cada celda (y prefiere el
contorno, que es lo que da la silueta) y escribe src/juego/laminas.ts.

    python3 herramientas/laminas.py CARPETA_DE_LAMINAS
"""
import json
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

LETRAS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

def figura(ruta, caja, alto, colores, fondo=30, oscuro=0.36, por_tinta=False, huecos=60):
    """alto: píxeles finos que debe medir. por_tinta: el fondo tiene textura y la figura se cierra con su contorno."""
    im = np.asarray(Image.open(ruta).convert('RGB').crop(caja)).astype(float)
    h, w, _ = im.shape
    if por_tinta:
        borde = np.concatenate([im[:3].reshape(-1, 3), im[-3:].reshape(-1, 3), im[:, :3].reshape(-1, 3), im[:, -3:].reshape(-1, 3)])
        f = np.median(borde, 0)
    else:
        f = np.median(np.concatenate([im[0], im[-1]]), 0)
    libre = np.linalg.norm(im - f, axis=2) < fondo
    lab, n = nd.label(libre)
    orilla = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fuera = np.isin(lab, list(orilla))
    # Huecos encerrados del mismo color que el fondo (un rizo cerrado, un asa).
    if huecos:
        tam = nd.sum(libre, lab, range(1, n + 1))
        fuera |= np.isin(lab, [i + 1 for i, t in enumerate(tam) if t > huecos and np.linalg.norm(np.median(im[lab == i + 1], 0) - f) < 9])
    dentro = nd.binary_opening(~fuera, iterations=1)
    lab, n = nd.label(nd.binary_dilation(dentro, iterations=4))
    # Lo que toca un costado del recorte es del vecino.
    vecinos = set(np.unique(np.concatenate([lab[:, 0], lab[:, -1]]))) - {0, int(np.argmax(np.bincount(lab.ravel())[1:])) + 1 if n else 0}
    if not por_tinta: dentro &= ~np.isin(lab, list(vecinos))
    if n > 1:
        tam = nd.sum(dentro, lab, range(1, n + 1))
        dentro &= np.isin(lab, [i + 1 for i, t in enumerate(tam) if t > max(tam) * (0.004 if not por_tinta else 0.2)])
    ys, xs = np.where(dentro)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    im, dentro = im[y0:y1, x0:x1], dentro[y0:y1, x0:x1]
    paso = (y1 - y0) / alto
    ancho = max(1, round((x1 - x0) / paso))
    # Paleta corta sacada solo de la figura.
    px = Image.fromarray(im[dentro].astype('uint8').reshape(-1, 1, 3))
    q = px.quantize(colores, method=Image.Quantize.MEDIANCUT, kmeans=3)
    pal = np.array(q.getpalette()[:colores * 3]).reshape(-1, 3).astype(float)
    ind = np.linalg.norm(im[:, :, None] - pal[None, None], axis=3).argmin(2)
    luz = pal @ [0.3, 0.59, 0.11]
    tinta = luz < luz.min() + 16
    sal = np.full((alto, ancho), -1)
    for j in range(alto):
        for i in range(ancho):
            a, b = int(j * paso), max(int(j * paso) + 1, int((j + 1) * paso))
            c, d = int(i * paso), max(int(i * paso) + 1, int((i + 1) * paso))
            m = dentro[a:b, c:d]
            if m.size == 0 or m.mean() < 0.45: continue
            v = np.bincount(ind[a:b, c:d][m], minlength=len(pal)).astype(float)
            t = v[tinta].sum() / v.sum()
            if t < oscuro: v[tinta] = 0
            sal[j, i] = v.argmax() if v.any() else int(np.where(tinta)[0][0])
    return sal, pal

from PIL import ImageDraw

TINTA = np.array([0x3d, 0x10, 0x33], float)

def recortar(sal, puntos):
    m = Image.new('1', (sal.shape[1] * 4, sal.shape[0] * 4))
    ImageDraw.Draw(m).polygon([(x * 4 + 2, y * 4 + 2) for x, y in puntos], fill=1)
    sal[~(np.asarray(m.resize((sal.shape[1], sal.shape[0]), 0)))] = -1
    return sal

def contornear(sal, pal):
    """Añade contorno solo donde la figura toca el vacío sin tenerlo."""
    pal = np.vstack([pal, TINTA]); k = len(pal) - 1
    s = np.pad(sal, 1, constant_values=-1)
    luz = pal @ [0.3, 0.59, 0.11]
    claro = (s >= 0) & (luz[np.maximum(s, 0)] > 52)
    junto = np.zeros_like(claro)
    for a, e in ((0, 1), (0, -1), (1, 1), (1, -1)): junto |= np.roll(claro, e, a)
    s[(s < 0) & junto] = k
    return s, pal

def cambiar(im_pal, reglas):
    """Cambia familias de color de la paleta: (condición, función)."""
    out = im_pal.copy()
    for c, f in reglas:
        for i, v in enumerate(im_pal):
            if c(*v): out[i] = np.clip(f(v), 0, 255)
    return out

def escribir(n, sal, pal):
    usados = [i for i in range(len(pal)) if (sal == i).any()]
    cod = {v: LETRAS[i] for i, v in enumerate(usados)}
    filas = '/'.join(''.join('.' if v < 0 else cod[v] for v in f).rstrip('.') for f in sal)
    return f"\t{n}: ['{''.join('%02x%02x%02x' % tuple(int(round(v)) for v in pal[i]) for i in usados)}', {sal.shape[1]}, '{filas}']"

RAZAS = '02-Razas.png'; B1 = '03-Bichos-I.png'; B2 = '04-Bichos-II.png'; JEFES = '05-Jefes.png'; ZONAS = '06-Entornos.png'
# nombre: lámina, recorte, alto final, colores, y qué se quita (la espada: en el juego el arma cambia).
FIGURAS = {
    'humano': (RAZAS, (70, 25, 520, 665), 46, 9, lambda x, y: (x >= 22 and y >= 37) or (x >= 25 and y >= 34)),
    'elfo': (RAZAS, (556, 95, 1010, 665), 41, 11, lambda x, y: (x >= 25 and y >= 32) or (x >= 26 and y >= 31)),
    'brotal': (RAZAS, (1080, 55, 1565, 668), 45, 9, lambda x, y: (x >= 28 and y >= 36) or (x >= 27 and y >= 38)),
    'nacaro': (RAZAS, (1580, 80, 2120, 668), 43, 9, lambda x, y: (x >= 32 and y >= 34) or (x >= 31 and y >= 35)),
    'murmullo': (B1, (15, 235, 386, 560), 32, 6, None), 'zarpa': (B1, (388, 285, 845, 562), 28, 7, None),
    'escupidor': (B1, (846, 220, 1222, 560), 34, 8, None), 'saltarin': (B1, (1204, 245, 1625, 560), 31, 7, None),
    'mole': (B1, (1618, 150, 2160, 560), 48, 8, None), 'hinchado': (B2, (35, 105, 430, 595), 42, 8, None),
    'escudero': (B2, (440, 200, 812, 595), 38, 9, None), 'polilla': (B2, (806, 170, 1250, 535), 34, 9, None),
    'llamador': (B2, (1262, 150, 1692, 595), 42, 10, None), 'sombra': (B2, (1660, 165, 2140, 585), 36, 6, None),
    'rey': (JEFES, (5, 90, 618, 735), 92, 16, None), 'madre': (JEFES, (590, 80, 1324, 735), 88, 16, None), 'farero': (JEFES, (1300, 5, 2015, 735), 106, 18, None)
}
ADORNOS = {
    'menhir': ((532, 468, 652, 652), [(5, 8), (12, 1), (34, 0), (37, 6), (36, 50), (37, 60), (3, 60), (4, 30)]),
    'roca': ((398, 596, 482, 676), [(5, 10), (8, 5), (22, 3), (27, 12), (28, 24), (20, 26), (3, 25), (0, 20)]),
    'hongo': ((738, 336, 832, 402), [(1, 7), (5, 3), (14, 1), (24, 0), (29, 8), (27, 15), (20, 21), (7, 20), (1, 14)]),
    'tocon': ((806, 24, 1030, 214), [(0, 42), (10, 37), (14, 30), (13, 8), (16, 2), (24, 0), (44, 0), (47, 8), (47, 30), (52, 36), (60, 38), (70, 40), (73, 48), (62, 50), (50, 52), (46, 55), (36, 60), (22, 60), (12, 57), (2, 54), (0, 48)]),
    'rama': ((752, 212, 876, 350), [(1, 45), (2, 30), (8, 14), (11, 2), (15, 1), (16, 14), (19, 22), (24, 22), (30, 17), (38, 14), (39, 18), (31, 25), (28, 32), (33, 41), (20, 42), (10, 45)]),
    'lena': ((1600, 562, 1784, 664), [(3, 15), (14, 12), (28, 11), (42, 9), (52, 3), (57, 1), (59, 5), (64, 9), (63, 14), (50, 15), (38, 20), (30, 22), (16, 29), (10, 33), (9, 27), (17, 22), (5, 21)]),
    'estrella': ((1658, 642, 1724, 692), [(1, 6), (6, 3), (10, 1), (14, 3), (20, 3), (21, 9), (17, 12), (12, 16), (5, 15), (5, 10)]),
    'flor': ((526, 650, 570, 690), None),
    'arco': ((1514, 150, 1612, 232), [(3, 12), (6, 5), (14, 1), (26, 1), (30, 6), (31, 20), (28, 24), (24, 25), (22, 26), (13, 26), (5, 26), (5, 20)]),
    'charco': ((1980, 104, 2130, 176), [(0, 4), (10, 1), (36, 2), (46, 8), (45, 16), (36, 22), (20, 23), (12, 16), (2, 12)]),
    'peñon': ((1990, 46, 2110, 116), [(1, 14), (5, 6), (14, 1), (24, 0), (31, 6), (34, 15), (30, 22), (6, 22), (2, 18)]),
    'torre': ((1600, 0, 1770, 186), [(3, 2), (8, 0), (48, 0), (49, 12), (46, 16), (49, 30), (52, 44), (54, 52), (45, 56), (42, 61), (12, 60), (3, 56), (0, 44), (4, 32), (6, 20), (4, 12)]),
    'arbol': ((536, 0, 722, 234), [(2, 20), (6, 13), (12, 11), (15, 5), (22, 3), (30, 1), (44, 1), (53, 5), (60, 10), (61, 18), (58, 26), (50, 30), (44, 34), (44, 50), (47, 62), (54, 67), (52, 70), (40, 70), (28, 73), (31, 64), (32, 50), (25, 38), (14, 36), (4, 30)])
}

# ── Segunda entrega: fondo liso y recortes medidos por Arais en recortes.json ──
# lámina: (colores, [(nombre, alto final) en el orden de la lámina])
SEGUNDA = {
    '01-Pueblo.png': (16, [('forja', 104), ('telar', 99), ('joyas', 104), ('mercado', 92), ('fogata', 60), ('casaLila', 122), ('casaCupula', 122), ('farola', 72), ('pozo', 62), ('barril', 46), ('cajas', 48), ('letrero', 54), ('cerca', 44)]),
    '02-Portales.png': (16, [('pPueblo', 82), ('pFuria', 82), ('pEnjambre', 82), ('pNobleza', 86), ('pCristal', 84), ('pAcero', 86), ('pCosecha', 86)]),
    '03-Encuentros.png': (12, [('cofre', 38), ('cofreAbierto', 44), ('altar', 50), ('mercader', 46), ('madera', 20), ('piedra', 20), ('hierba', 22), ('cuerno', 21), ('colmillo', 20), ('esencia', 22), ('corona', 18), ('melena', 21), ('farol', 24), ('armadura', 24), ('anillo', 22), ('collar', 24)]),
    '04-Topo.png': (9, [('topo', 38), ('bostezo', 42), ('tejedor', 37), ('copion', 41), ('racimo', 42)]),
    '05-Campanero.png': (9, [('campanero', 42), ('ladron', 38), ('cangrejo', 40), ('medusa', 43), ('curandero', 45)]),
    '06-Erizo.png': (8, [('erizo', 31), ('vela', 40), ('cometa', 38), ('cascara', 42)]),
    '07-Jefes-I.png': (20, [('reina', 94), ('sapo', 98), ('abuela', 104)]),
    '08-Jefes-II.png': (22, [('relojero', 104), ('noche', 136)]),
    '10-Adornos.png': (10, [('cristales', 50), ('setas', 52), ('estalagmitas', 52), ('cristal', 24), ('seta', 20), ('guijarro', 11), ('sauce', 72), ('arcoRaices', 62), ('juncos', 54), ('farolito', 32), ('nenufar', 14), ('junquitos', 24), ('pino', 74), ('banderin', 68), ('apiladas', 46), ('pasto', 32), ('piedrita', 19), ('pluma', 24)]),
    '11-Razas.png': (10, [('rata', 41), ('roca2', 52), ('ave', 42), ('humo', 46)]),
    '12-Formas.png': (13, [('humano2', 47), ('elfo2', 42), ('brotal2', 45), ('nacaro2', 43), ('humano3', 48), ('elfo3', 43), ('brotal3', 46), ('nacaro3', 44)]),
}
RENOMBRA = {'roca2': 'petreo'}

def pelar(s, p):
    """Todo lleva contorno oscuro: un píxel claro que da al vacío es resto del fondo."""
    luz = p @ [0.3, 0.59, 0.11]
    q = np.pad(s, 1, constant_values=-1)
    vacio, oscuro = np.zeros_like(q, bool), np.zeros_like(q, bool)
    for a, e in ((0, 1), (0, -1), (1, 1), (1, -1)):
        v = np.roll(q, e, a)
        vacio |= v < 0
        oscuro |= (v >= 0) & (luz[np.maximum(v, 0)] < 60)
    q[(q >= 0) & (luz[np.maximum(q, 0)] > 105) & vacio & oscuro] = -1
    return q[1:-1, 1:-1]

def segunda(D):
    recortes = json.load(open(D + 'recortes.json'))['laminas']
    sale = []
    for lam, (k, figs) in SEGUNDA.items():
        for (n, alto), c in zip(figs, recortes[lam], strict=True):
            m = 6
            s, p = figura(D + lam, (c['x'] - m, c['y'] - m, c['x'] + c['w'] + m, c['y'] + c['h'] + m), alto, k, fondo=16, por_tinta=True, oscuro=0.42, huecos=0 if n == 'abuela' else 60)
            if lam == '02-Portales.png':
                # El morado liso del centro es el hueco: la luz la pone el juego.
                for i, v in enumerate(p):
                    if abs(v[0] - 0x94) < 26 and abs(v[1] - 0x50) < 26 and abs(v[2] - 0xad) < 30: s[s == i] = -1
            sale.append(escribir(RENOMBRA.get(n, n), pelar(s, p), p))
    return sale

if __name__ == '__main__':
    D = sys.argv[1].rstrip('/') + '/'
    if os.path.exists(D + 'recortes.json'):
        sale = segunda(D)
        open('src/juego/laminas2.ts', 'w').write('// Generado por herramientas/laminas.py a partir de la segunda entrega de Arais. No se edita a mano.\n// Va en un archivo aparte porque se descarga después de que el juego ya se puede usar.\nexport const LAMINAS2 = {\n' + ',\n'.join(sale) + '\n} as const;\n')
        print(len(sale), 'láminas')
        sys.exit()
    sale = []
    for n, (f, caja, alto, k, quita) in FIGURAS.items():
        s, p = figura(D + f, caja, alto, k)
        if quita:
            for y in range(s.shape[0]):
                for x in range(s.shape[1]):
                    if quita(x, y): s[y, x] = -1
        if n == 'elfo':
            # Pelo y ropa propios: rubio con túnica verde recordaba demasiado a un héroe ajeno.
            p = cambiar(p, [(lambda r, g, b: r > 240 and 180 < g < 200 and b < 132, lambda v: v * 0 + [214, 226, 232]),
                            (lambda r, g, b: 80 < r < 120 and g >= r - 6 and b < g, lambda v: v * 0 + [122, 62, 104]),
                            (lambda r, g, b: 160 < r < 200 and 150 < g and b > 100, lambda v: v * 0 + [203, 156, 196])])
        if n in ('murmullo', 'sombra', 'rey'):
            # Los rizos se perdían sobre el pasto: suben un tono.
            p = cambiar(p, [(lambda r, g, b: g > r + 25 and g < 150 and r < 110, lambda v: v * 1.22 + 8)])
            s, p = contornear(s, p)
        sale.append(escribir(n, s, p))
    for n, (caja, corte) in ADORNOS.items():
        s, p = figura(D + ZONAS, caja, round((caja[3] - caja[1]) / 3), 8, fondo=5 if n == 'peñon' else 34, por_tinta=True, oscuro=0.45)
        if corte: s = recortar(s, corte)
        # Fuera las hebras de pasto que quedaron pegadas al borde.
        lab, k = nd.label(nd.binary_opening(np.pad(s >= 0, 1), np.ones((2, 2))))
        if k: s[~nd.binary_dilation(lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1)[1:-1, 1:-1]] = -1
        s, p = contornear(s, p)
        ys, xs = np.where(s >= 0); s = s[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        sale.append(escribir(n.replace('ñ', 'n'), s, p))
        if n == 'arbol':
            q = cambiar(p, [(lambda r, g, b: b > g + 30 and r > 120, lambda v: np.array([v[0] * 1.24, v[1] * 0.98 + 4, v[2] * 0.42]))])
            sale.append(escribir('arbolRojo', s, q))
    open('src/juego/laminas.ts', 'w').write('// Generado por herramientas/laminas.py a partir del arte de Arais. No se edita a mano.\n// nombre: [paleta, ancho, filas]\nexport const LAMINAS = {\n' + ',\n'.join(sale) + '\n} as const;\nexport type Lamina = keyof typeof LAMINAS;\n')
    print(len(sale), 'láminas')
