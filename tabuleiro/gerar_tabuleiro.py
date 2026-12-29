#!/usr/bin/env python3
"""Tabuleiro cartesiano do Sapi em MDF 3 mm, para a laser (mesa 300 x 400 mm). Gera os SVG do LaserLink e as figuras.

Placa de 300 x 300 mm (chapa pronta): 2 x 2 pontos, a 150 mm um do outro. Nada passa por cima: discos por baixo unem as placas.
Uso: python3 gerar_tabuleiro.py   (precisa de shapely e fonttools)
Cores: vermelho corta, azul grava linha, preto grava preenchido. Um caminho fechado por forma, sem miolo.
"""
import os
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from shapely import affinity as A
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

AQUI = os.path.dirname(os.path.abspath(__file__))
FONTES = os.path.join(AQUI, 'fontes')
CASA, MDF = 150, 3
FURO, CANTO = 8.0, 14.0        # furo do pino e distância dele até as bordas
PINO = 7.8                     # disco que entra no furo
_f = {}

def texto(t, alt, cx, cy, peso='Bold', giro=0):
    """Texto como polígonos (y para baixo), centrado em (cx, cy)."""
    f = _f.setdefault(peso, TTFont(os.path.join(FONTES, f'Poppins-{peso}.ttf'))); gs, cm = f.getGlyphSet(), f.getBestCmap()
    x, partes = 0, []
    for ch in t:
        g = cm[ord(ch)]; pen = DecomposingRecordingPen(gs); gs[g].draw(pen); aneis, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a); p0 = cur[-1]
                for i, c in enumerate(pts[:-1]):
                    fim = pts[-1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2)
                    for k in range(1, 7):
                        u = k / 6; cur.append(tuple((1 - u) ** 2 * p0[j] + 2 * u * (1 - u) * c[j] + u * u * fim[j] for j in (0, 1)))
                    p0 = fim
            elif op == 'closePath' and len(cur) > 2: aneis.append(cur)
        forma = Polygon()
        for r in aneis: forma = forma.symmetric_difference(Polygon(r).buffer(0))
        if not forma.is_empty: partes.append(A.translate(forma, x, 0))
        x += gs[g].width
    u = unary_union(partes); e = alt / f['OS/2'].sCapHeight
    u = A.scale(u, e, -e, origin=(0, 0)); b = u.bounds
    return A.rotate(A.translate(u, cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2), giro, origin=(cx, cy))

def simbolo(cx, cy, h):
    """Robô da Sapienza numa cor só: corpo cheio, trilhas vazadas."""
    corpo = unary_union([box(527, 290, 552, 350), box(259 + 14, 517 + 14, 820 - 14, 665 - 14).buffer(14), box(294 + 63, 346 + 63, 785 - 63, 836 - 63).buffer(63), Point(540, 272).buffer(30)])
    trilha = unary_union([LineString([(630, 429), (470, 429), (407, 492), (407, 525), (470, 596), (608, 596), (672, 660), (672, 700), (608, 763), (440, 763)]).buffer(22, cap_style=2), Point(662, 429).buffer(44), Point(417, 763).buffer(44)])
    g = corpo.difference(trilha).union(Point(417, 763).buffer(18)); s = h / 594
    return A.translate(A.scale(A.translate(g, -539.5, -539), s, s, origin=(0, 0)), cx, cy)

def selo(cx, cy, h):
    s = simbolo(0, 0, h); w = h * 2.98; x = h * .47 + h * .2
    n = texto('SAPIENZA', h * .3, 0, 0); b = n.bounds; n = A.scale(n, w / (b[2] - b[0]), 1); n = A.translate(n, x + w / 2 - (n.bounds[0] + n.bounds[2]) / 2, -h * .1)
    d = texto('TECNOLOGIA EDUCACIONAL', h * .125, 0, 0, 'Regular'); b = d.bounds; d = A.scale(d, w / (b[2] - b[0]), 1); d = A.translate(d, x + w / 2 - (d.bounds[0] + d.bounds[2]) / 2, h * .28)
    g = unary_union([s, n, d]); b = g.bounds
    return A.translate(g, cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2)

def sem_miolo(g):
    fila, ok = [g], []
    while fila:
        p = fila.pop()
        if p.geom_type != 'Polygon': fila += list(getattr(p, 'geoms', [])); continue
        if p.is_empty or p.area < .02: continue
        if not p.interiors: ok.append(p); continue
        x0, y0, x1, y1 = p.bounds; r = p.interiors[0].bounds; x = (r[0] + r[2]) / 2
        fila += [p.intersection(box(x0 - 1, y0 - 1, x, y1 + 1)), p.intersection(box(x, y0 - 1, x1 + 1, y1 + 1))]
    return ok

class Folha:
    def __init__(s): s.itens = []
    def corta(s, g): s.itens.append(('c', g))
    def risca(s, g): s.itens.append(('l', g))
    def cheio(s, g): s.itens += [('p', q) for q in sem_miolo(g)]
    def salva(s, nome):
        est = {'c': 'fill="none" stroke="#ff0000" stroke-width="0.2"', 'l': 'fill="none" stroke="#0000ff" stroke-width="0.2"', 'p': 'fill="#000000" stroke="none"'}
        ln = []
        for k in 'plc':
            for t, g in s.itens:
                if t != k: continue
                assert g.geom_type == 'Polygon' and not g.interiors and g.is_valid, nome
                b = g.bounds; assert b[0] >= 0 and b[1] >= 0 and b[2] <= 300 and b[3] <= 400, (nome, b)
                ln.append(f'<path {est[k]} d="M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in g.exterior.coords[:-1]) + 'Z"/>')
        open(os.path.join(AQUI, nome), 'w').write('<svg xmlns="http://www.w3.org/2000/svg" width="300mm" height="400mm" viewBox="0 0 300 400" data-laserlink="mesa">\n' + '\n'.join(ln) + '\n</svg>\n')
        return s

def placa(com_logo):
    """Só grava e fura: use chapas de MDF já cortadas em 300 x 300. Encoste a chapa na origem (canto de baixo, à esquerda)."""
    f, y0 = Folha(), 100
    for n in (75, 225):
        for a, b in ((4, 66), (84, 216), (234, 296)):      # as linhas param antes do ponto e das bordas
            f.risca(box(n - .8, y0 + a, n + .8, y0 + b)); f.risca(box(a, y0 + n - .8, b, y0 + n + .8))
        for m in (75, 225): f.risca(Point(n, y0 + m).buffer(8, 32)); f.cheio(Point(n, y0 + m).buffer(2.5, 16))
    for x in (CANTO, 300 - CANTO):
        for y in (CANTO, 300 - CANTO): f.corta(Point(x, y0 + y).buffer(FURO / 2, 32))
    if com_logo: f.cheio(selo(150, y0 + 150, 22))
    return f

def conectores():
    """25 discos-base e 36 pinos: servem para o tabuleiro de 9 placas."""
    f = Folha()
    for i in range(25): f.corta(Point(32 + (i % 5) * 59, 32 + (i // 5) * 57).buffer(26, 48))
    for i in range(40): f.corta(Point(15 + (i % 20) * 14.2, 315 + (i // 20) * 14).buffer(PINO / 2, 24))
    return f

def reguas(eixo):
    """Réguas de 296 x 30 com os números, encostadas por fora do tabuleiro. Seis por folha, em pé."""
    f = Folha(); pares = [(-4, -3), (-2, -1), (0, 1), (2, 3), (4, 5), (6, 7)]
    for i, (a, b) in enumerate(pares):
        x = 8 + i * 48; y = 8; f.corta(box(x + 4, y + 4, x + 26, y + 292).buffer(4, 12))
        for n, p in ((a, 73), (b, 223)):                    # 2 mm a menos em cada ponta: os números ficam em 75 e 225 da placa
            yy = y + (p if eixo == 'x' else 296 - p); f.cheio(texto(str(n).replace('-', '−'), 12, x + 15, yy, giro=90 if eixo == 'x' else 0))
            f.risca(box(x + 1.5, yy - .8, x + 4.5, yy + .8) if eixo == 'x' else box(x + 26, yy - .8, x + 28.5, yy + .8))
        f.cheio(texto(eixo, 7, x + 15, y + 148, giro=90 if eixo == 'x' else 0))
    return f

def painel(f, x, y, titulo, w=100, h=150, telhado=False):
    """Painel em pé com dois rasgos embaixo. Largo e liso, para o som do sensor voltar."""
    e = MDF + .1
    forma = box(x, y, x + w, y + h)
    if telhado: forma = Polygon([(x, y + 34), (x + w / 2, y), (x + w, y + 34), (x + w, y + h), (x, y + h)])
    for r in (22, w - 22): forma = forma.difference(box(x + r - e / 2, y + h - 16, x + r + e / 2, y + h + 1))
    f.corta(forma)
    if titulo: f.cheio(texto(titulo, 9, x + w / 2, y + (50 if telhado else 24)))

def pe(f, x, y):
    """Pé de 80 x 32, com rasgo em cima."""
    e = MDF + .1; g = Polygon([(x, y + 32), (x, y + 20), (x + 26, y), (x + 54, y), (x + 80, y + 20), (x + 80, y + 32)]).difference(box(x + 40 - e / 2, y - 1, x + 40 + e / 2, y + 16)); f.corta(g)

def cenario():
    f = Folha()
    painel(f, 5, 5, 'ESCOLA', telhado=True); painel(f, 112, 5, 'CASA', telhado=True)
    f.risca(box(43, 105, 67, 135)); f.risca(box(150, 105, 174, 135))
    for i in range(4): f.risca(box(15 + 107 * (i // 2) + (i % 2) * 58, 70, 37 + 107 * (i // 2) + (i % 2) * 58, 92))
    for i in range(2):
        painel(f, 5 + 107 * i, 162, 'PARE')
        f.cheio(simbolo(55 + 107 * i, 235, 52))
    for i in range(6): pe(f, 217, 5 + i * 37)
    for i in range(2): pe(f, 5 + i * 86, 320)
    return f

FOLHAS = {'1-placa.svg': placa(False), '2-placa-com-logo.svg': placa(True), '3-conectores-e-pinos.svg': conectores(), '4-reguas-eixo-x.svg': reguas('x'), '5-reguas-eixo-y.svg': reguas('y'), '6-casa-escola-obstaculos.svg': cenario()}

def figura_folhas():
    s = ''; rot = ['Placa (corte 8)', 'Placa com logo (corte 1)', 'Conectores e pinos', 'Réguas do eixo x', 'Réguas do eixo y', 'Casa, escola e obstáculos']
    for i, (n, f) in enumerate(FOLHAS.items()):
        ox, oy = 20 + (i % 3) * 330, 40 + (i // 3) * 450; s += f'<g transform="translate({ox} {oy})"><text x="0" y="-10" font-size="17" font-family="Poppins,Arial" font-weight="700" fill="#13233f">{i + 1}. {rot[i]}</text><rect width="300" height="400" fill="#fff" stroke="#c3cfe6"/>' + (f'<rect y="100" width="300" height="300" fill="#ecd9b4"/>' if i < 2 else '')
        s += ''.join(f'<path d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in g.exterior.coords[:-1]) + 'Z" ' + {'c': 'fill="none" stroke="#e02020" stroke-width="1"', 'l': 'fill="none" stroke="#2040e0" stroke-width=".8"', 'p': 'fill="#222"'}[t] + '/>' for t, g in f.itens) + '</g>'
    open(os.path.join(AQUI, 'folhas.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 920"><rect width="1000" height="920" fill="#eef2fa"/>{s}</svg>')

def figura_montado():
    """Vista isométrica do tabuleiro montado, com o eixo y no meio (x de -2 a 3)."""
    c, sn = .866, .5; P = lambda x, y, z=0: ((x - y) * c, -(x + y) * sn - z)         # x para a direita, y para o fundo
    out = []; poly = lambda pts, fill, ex='': out.append('<path d="M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + f'Z" fill="{fill}" {ex}/>')
    def chapa(g, tr, fill, ex=''):
        for q in sem_miolo(g): poly([P(*tr(x, y)) for x, y in q.exterior.coords[:-1]], fill, ex)
    def caixa(x0, y0, x1, y1, z0, z1, cor):
        poly([P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], cor[0]); poly([P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)], cor[1]); poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], cor[2])
    mad = ('#c9a56c', '#b08a52', '#ecd9b4'); caixa(0, 0, 900, 900, 0, 6, mad)
    for i in range(3):
        for j in range(3):
            f = FOLHAS['2-placa-com-logo.svg' if (i, j) == (2, 0) else '1-placa.svg']; tr = lambda x, y, i=i, j=j: (300 * i + x, 300 * j + 400 - y, 6)
            poly([P(300 * i, 300 * j, 6), P(300 * i + 300, 300 * j, 6), P(300 * i + 300, 300 * j + 300, 6), P(300 * i, 300 * j + 300, 6)], 'none', 'stroke="#b08a52" stroke-width="1.5"')
            for t, g in f.itens: chapa(g, tr, {'c': '#c9a56c', 'l': '#5a3a1a', 'p': '#3a2413'}[t])
    for n, (a, b) in enumerate([(-2, -1), (0, 1), (2, 3)]):
        caixa(300 * n + 2, -34, 300 * n + 298, -4, 0, 3, mad)
        for v, p in ((a, 75), (b, 225)): chapa(texto(str(v).replace('-', '−'), 14, 0, 0), lambda x, y, p=p, n=n: (300 * n + p + x, -19 - y, 3), '#3a2413')
    for n, (a, b) in enumerate([(0, 1), (2, 3), (4, 5)]):
        caixa(-34, 300 * n + 2, -4, 300 * n + 298, 0, 3, mad)
        for v, p in ((a, 75), (b, 225)): chapa(texto(str(v), 14, 0, 0), lambda x, y, p=p, n=n: (-19 + x, 300 * n + p - y, 3), '#3a2413')
    ox, oy = 375, 75
    rota = [(0, 0), (1, 0), (1, 3)]; out.append('<path d="M' + 'L'.join('%.1f %.1f' % P(ox + 150 * x, oy + 150 * y, 7) for x, y in rota) + '" fill="none" stroke="#f5b81f" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/>')
    def em_pe(x, y, tit, tel):
        X, Y = ox + 150 * x, oy + 150 * y; f = Folha(); painel(f, 0, 0, tit, telhado=tel)
        for px in (-28, 28): caixa(X + px - 1.5, Y - 40, X + px + 1.5, Y + 40, 6, 28, mad)
        if tit == 'PARE': f.cheio(simbolo(50, 73, 52))
        for t, g in f.itens: poly([P(X - 50 + a, Y - 1.5, 6 + 150 - b) for a, b in g.exterior.coords[:-1]], '#ecd9b4' if t == 'c' else '#3a2413', 'stroke="#8a6535" stroke-width="1.5"' if t == 'c' else '')
    em_pe(1, 5, 'ESCOLA', True); em_pe(-2, 3, 'PARE', False)
    X, Y = ox, oy                                                                  # Sapi simplificado: caixas nas medidas dele
    az = ('#1f4fa3', '#183f86', '#2b62c4'); am = ('#f5b81f', '#c98f0c', '#ffd35c')
    for d in (-24, 24): caixa(X + d - 20, Y - 38, X + d + 20, Y + 26, 6, 34, am); caixa(X + d - 14, Y - 14, X + d + 14, Y + 14, 34, 62, az)
    caixa(X - 48, Y - 40, X + 48, Y + 40, 62, 166, az); mv = lambda x0, z0, x1, z1, cor: poly([P(X + x0, Y - 40.5, z0), P(X + x1, Y - 40.5, z0), P(X + x1, Y - 40.5, z1), P(X + x0, Y - 40.5, z1)], cor)
    mv(-38, 122, 38, 146, '#f3efe4'); mv(-20, 126, -12, 142, '#163a7d'); mv(12, 126, 20, 142, '#163a7d'); mv(-30, 90, 30, 112, '#f5b81f'); mv(-24, 92, -8, 110, '#2c6fb0'); mv(8, 92, 24, 110, '#2c6fb0'); caixa(X - 12, Y - 12, X + 12, Y + 12, 166, 190, am)
    open(os.path.join(AQUI, 'montado.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-850 -1130 1700 1220"><rect x="-850" y="-1130" width="1700" height="1220" fill="#e6ecf7"/>{"".join(out)}</svg>')

if __name__ == '__main__':
    for n, f in FOLHAS.items(): f.salva(n)
    figura_folhas(); figura_montado(); print(len(FOLHAS), 'folhas')
