# Construit src/geo.js (fond de carte réel des villes) à partir du cache produit par tools/geo_fetch.py.
#   python3 tools/geo_build.py <dossier cache>
# Données : Overture Maps (dérivées d'OpenStreetMap) — © contributeurs OpenStreetMap, licence ODbL.
# Chaque couche est découpée à l'emprise de la ville, simplifiée (Douglas-Peucker), quantifiée sur une grille de
# Q pas et encodée en entiers delta + zigzag, en base 64 (A-Z a-z 0-9 - _), 5 bits par caractère.
import sys, os, json
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import box, LineString, MultiLineString, Polygon, MultiPolygon, GeometryCollection
from shapely.ops import linemerge
from shapely.geometry.polygon import orient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'out', 'geo')
Q = 4095
A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
B = json.load(open(os.path.join(CACHE, 'bbox.json')))

def zz(v): return (v << 1) if v >= 0 else ((-v) << 1) - 1

def enc_u(v, out):
    while True:
        c = v & 31; v >>= 5
        out.append(A[c | 32] if v else A[c])
        if not v: break

class Enc:
    def __init__(s, bb):
        s.bb = bb; s.out = []; s.px = 0; s.py = 0; s.n = 0
    def q(s, x, y):
        x1, y1, x2, y2 = s.bb
        return round((x - x1) / (x2 - x1) * Q), round((y2 - y) / (y2 - y1) * Q)
    def pts(s, coords):
        qs = []
        for x, y in coords:
            p = s.q(x, y)
            if not qs or p != qs[-1]: qs.append(p)
        return qs
    def ring(s, qs):
        enc_u(len(qs), s.out)
        for x, y in qs:
            enc_u(zz(x - s.px), s.out); enc_u(zz(y - s.py), s.out); s.px, s.py = x, y
        s.n += 1
    def line(s, coords):
        qs = s.pts(coords)
        if len(qs) >= 2: s.ring(qs)
    def poly(s, p):
        p = orient(p, 1.0)  # extérieur et trous en sens opposés : remplissage « nonzero » sans annulation entre polygones voisins
        rings = [s.pts(p.exterior.coords)] + [s.pts(r.coords) for r in p.interiors]
        rings = [r for r in rings if len(r) >= 3]
        if not rings: return
        enc_u(len(rings), s.out)
        for r in rings: s.ring(r)
    def s(s): return ''.join(s.out)

def parts(g, kind):
    if g is None or g.is_empty: return []
    if isinstance(g, (GeometryCollection, MultiPolygon, MultiLineString)):
        r = []
        for x in g.geoms: r += parts(x, kind)
        return r
    if kind == 'poly' and isinstance(g, Polygon): return [g]
    if kind == 'line' and isinstance(g, LineString): return [g]
    return []

def deg_m(lat):  # mètres par degré (lon, lat)
    import math
    return 111320 * math.cos(math.radians(lat)), 110540

ROADS = {'r0': {'motorway', 'trunk'}, 'r1': {'primary'}, 'r2': {'secondary', 'tertiary'},
         'r3': {'residential', 'unclassified', 'living_street', 'pedestrian'}}
GREEN = {'park', 'garden', 'grass', 'recreation_ground', 'golf', 'allotments', 'meadow', 'dog_park', 'pitch', 'playground',
         'village_green', 'nature_reserve', 'forest', 'wood', 'fairway', 'green', 'orchard', 'flowerbed', 'farmland'}
WATER_POLY = {'ocean', 'sea', 'river', 'lake', 'water', 'reservoir', 'pond', 'canal', 'basin', 'bay', 'lagoon', 'dock', 'harbour', 'oxbow'}
WATER_LINE = {'river', 'canal'}

def build(city):
    x1, y1, x2, y2 = B[city]; bb = (x1, y1, x2, y2); clip = box(x1, y1, x2, y2)
    mx, my = deg_m((y1 + y2) / 2)
    tol = lambda m: m / my  # tolérance en degrés pour m mètres
    L = {}
    def area_m2(p): return p.area * mx * my

    # eau
    t = pq.read_table(os.path.join(CACHE, city + '_water.parquet')).to_pylist()
    ew, el = Enc(bb), Enc(bb)
    for r in t:
        if r['subtype'] == 'human_made' or r['class'] in ('swimming_pool', 'reflecting_pool', 'fountain', 'wastewater'): continue
        g = wkb.loads(r['geometry']).intersection(clip) if True else None
        for p in parts(g, 'poly'):
            if r['class'] in WATER_POLY and area_m2(p) > 6000:
                p = p.simplify(tol(9), preserve_topology=True)
                for pp in parts(p, 'poly'): ew.poly(pp)
        if r['class'] in WATER_LINE:
            for l in parts(g, 'line'):
                l = l.simplify(tol(10))
                if l.length * my > 150: el.line(l.coords)
    L['w'] = ew.s(); L['wl'] = el.s()

    # occupation du sol
    t = pq.read_table(os.path.join(CACHE, city + '_land_use.parquet')).to_pylist()
    eg, ec, ei = Enc(bb), Enc(bb), Enc(bb)
    for r in t:
        cl = r['class']; st = r['subtype']
        tgt = eg if (cl in GREEN or st == 'park') else ec if cl == 'cemetery' else ei if cl in ('industrial', 'railway', 'brownfield') else None
        if tgt is None: continue
        g = wkb.loads(r['geometry']).intersection(clip)
        for p in parts(g, 'poly'):
            if area_m2(p) < (2500 if tgt is eg else 8000): continue
            p = p.simplify(tol(7), preserve_topology=True)
            for pp in parts(p, 'poly'): tgt.poly(pp)
    L['g'] = eg.s(); L['c'] = ec.s(); L['i'] = ei.s()

    # routes et rail : fusion des tronçons par classe puis simplification
    t = pq.read_table(os.path.join(CACHE, city + '_segment.parquet')).to_pylist()
    groups = {k: [] for k in list(ROADS) + ['rl']}
    for r in t:
        k = None
        if r['subtype'] == 'road':
            for kk, cls in ROADS.items():
                if r['class'] in cls: k = kk
        elif r['subtype'] == 'rail' and r['class'] == 'standard_gauge': k = 'rl'
        if not k: continue
        g = wkb.loads(r['geometry']).intersection(clip)
        groups[k] += parts(g, 'line')
    for k, ls in groups.items():
        e = Enc(bb)
        if ls:
            m = linemerge(ls)
            for l in parts(m, 'line'):
                l = l.simplify(tol(6 if k == 'r3' else 8))
                if l.length * my < (25 if k == 'r3' else 10): continue
                e.line(l.coords)
        L[k] = e.s()
    return {'bb': [round(v, 5) for v in bb], 'q': Q, 'L': L}

out = {}
for c in B:
    out[c] = build(c)
    print(c, ' '.join('%s:%dk' % (k, len(v) // 1000) for k, v in out[c]['L'].items()), 'total %dk' % (sum(len(v) for v in out[c]['L'].values()) // 1000))
js = ('// Fond de carte réel des villes, généré par tools/geo_build.py — ne pas modifier à la main.\n'
      '// Données Overture Maps dérivées d\u2019OpenStreetMap : © contributeurs OpenStreetMap, licence ODbL.\n'
      'window.TM_GEO=' + json.dumps(out, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'src', 'geo.js'), 'w').write(js)
print('src/geo.js : %d ko' % (len(js) // 1024))
