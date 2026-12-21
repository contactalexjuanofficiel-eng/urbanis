# Télécharge, pour chaque ville, les données cartographiques Overture Maps (dérivées d'OpenStreetMap, licence ODbL)
# dans la zone de la ville : eau, occupation du sol, routes et voies ferrées.
#   pip install pyarrow shapely
#   python3 tools/geo_fetch.py <dossier cache>      (puis python3 tools/geo_build.py <dossier cache>)
# Emprise : quartiers + 80 % de marge (on voit au-delà de la zone jouable, floutée) ; geo_build.py limite les petites rues au centre.
# Accès anonyme au bucket public S3 « overturemaps-us-west-2 » ; filtre par emprise (bbox) : quelques secondes par couche.
import sys, os, json, re
import pyarrow.fs as pf, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'out', 'geo')
os.makedirs(OUT, exist_ok=True)
fs = pf.S3FileSystem(anonymous=True, region='us-west-2')
rel = sorted(i.path for i in fs.get_file_info(pf.FileSelector('overturemaps-us-west-2/release')) if i.type == pf.FileType.Directory)[-1]
print('version Overture :', rel.split('/')[-1])

def bboxes():
    import subprocess
    js = "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));const o={};for(const c of window.TM_CITIES){const la=c.nodes.map(n=>n[1]),lo=c.nodes.map(n=>n[2]);const a=Math.min(...la),b=Math.max(...la),x=Math.min(...lo),y=Math.max(...lo),mx=(y-x)*0.8,my=(b-a)*0.8;o[c.id]=[x-mx,a-my,y+mx,b+my]}console.log(JSON.stringify(o))"
    return json.loads(subprocess.check_output(['node', '-e', js, os.path.join(ROOT, 'src', 'data.js')]))

B = bboxes()
json.dump(B, open(os.path.join(OUT, 'bbox.json'), 'w'))
for city, (x1, y1, x2, y2) in B.items():
    for theme in ['base/type=water', 'base/type=land_use', 'transportation/type=segment']:
        d = ds.dataset(rel + '/theme=' + theme, filesystem=fs, format='parquet')
        f = (pc.field('bbox', 'xmin') < x2) & (pc.field('bbox', 'xmax') > x1) & (pc.field('bbox', 'ymin') < y2) & (pc.field('bbox', 'ymax') > y1)
        tb = d.to_table(columns=['geometry', 'subtype', 'class'], filter=f)
        pq.write_table(tb, os.path.join(OUT, '%s_%s.parquet' % (city, theme.split('=')[1])))
        print(city, theme, tb.num_rows)

# bâtiments réels autour de chaque quartier (rayon RB mètres) : une requête par ville, filtre OU sur les emprises
RB = 320
import math
nodes = json.loads(__import__('subprocess').check_output(['node', '-e',
    "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));const o={};for(const c of window.TM_CITIES)o[c.id]=c.nodes.map(n=>[n[0],n[1],n[2]]);console.log(JSON.stringify(o))",
    os.path.join(ROOT, 'src', 'data.js')]))
json.dump(nodes, open(os.path.join(OUT, 'nodes.json'), 'w'))
db = ds.dataset(rel + '/theme=buildings/type=building', filesystem=fs, format='parquet')
for city, ns in nodes.items():
    f = None
    for _, lat, lon in ns:
        dy = RB / 110540; dx = RB / (111320 * math.cos(math.radians(lat)))
        g = (pc.field('bbox', 'xmin') < lon + dx) & (pc.field('bbox', 'xmax') > lon - dx) & (pc.field('bbox', 'ymin') < lat + dy) & (pc.field('bbox', 'ymax') > lat - dy)
        f = g if f is None else (f | g)
    tb = db.to_table(columns=['geometry', 'height', 'num_floors', 'class'], filter=f)
    pq.write_table(tb, os.path.join(OUT, '%s_building.parquet' % city))
    print(city, 'bâtiments', tb.num_rows)
