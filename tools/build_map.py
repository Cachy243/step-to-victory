"""Step to Victory - map builder.
Builds province map data from Natural Earth (public domain) + basemap shaded relief.
Outputs into game/data/: provinces.png (id map), relief.jpg, map.json
Run: python tools/build_map.py <natural-earth-geojson-dir> <relief-dir> <out-dir>
"""
import json, math, sys, os, collections, random
import numpy as np
import cairo
from PIL import Image, ImageFilter
from shapely.geometry import shape, box, Point, MultiPoint, Polygon, MultiPolygon
from shapely.ops import unary_union, voronoi_diagram
from shapely.validation import make_valid

random.seed(7); np.random.seed(7)
NE, RELIEF, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)

LON0, LON1, LAT0, LAT1 = -25.0, 50.5, 18.5, 71.5
W = 3600
def my(lat): return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
Y0, Y1 = my(LAT0), my(LAT1)
H = int(round(W * (Y1 - Y0) / math.radians(LON1 - LON0)))
def proj(lon, lat): return ((lon - LON0) / (LON1 - LON0) * W, (Y1 - my(lat)) / (Y1 - Y0) * H)
def unproj(x, y):
    lon = LON0 + x / W * (LON1 - LON0)
    lat = math.degrees(2 * math.atan(math.exp(Y1 - y / H * (Y1 - Y0))) - math.pi / 2)
    return lon, lat
print('map size', W, H)

# ---------------- countries ----------------
# NE admin name -> (TAG, display name)
COUNTRIES = {
 'Iceland':('ISL','Iceland'),'Ireland':('IRL','Ireland'),'United Kingdom':('GBR','United Kingdom'),'Portugal':('PRT','Portugal'),
 'Spain':('ESP','Spain'),'Andorra':('AND','Andorra'),'France':('FRA','France'),'Monaco':('MCO','Monaco'),'Belgium':('BEL','Belgium'),
 'Netherlands':('NLD','Netherlands'),'Luxembourg':('LUX','Luxembourg'),'Germany':('DEU','Germany'),'Denmark':('DNK','Denmark'),
 'Norway':('NOR','Norway'),'Sweden':('SWE','Sweden'),'Finland':('FIN','Finland'),'Estonia':('EST','Estonia'),'Latvia':('LVA','Latvia'),
 'Lithuania':('LTU','Lithuania'),'Poland':('POL','Poland'),'Czech Republic':('CZE','Czechia'),'Slovakia':('SVK','Slovakia'),
 'Austria':('AUT','Austria'),'Switzerland':('CHE','Switzerland'),'Liechtenstein':('LIE','Liechtenstein'),'Italy':('ITA','Italy'),
 'San Marino':('SMR','San Marino'),'Vatican':('VAT','Vatican City'),'Malta':('MLT','Malta'),'Slovenia':('SVN','Slovenia'),
 'Croatia':('HRV','Croatia'),'Bosnia and Herzegovina':('BIH','Bosnia and Herzegovina'),'Republic of Serbia':('SRB','Serbia'),
 'Montenegro':('MNE','Montenegro'),'Kosovo':('XKX','Kosovo'),'Macedonia':('MKD','North Macedonia'),'North Macedonia':('MKD','North Macedonia'),
 'Albania':('ALB','Albania'),'Greece':('GRC','Greece'),'Bulgaria':('BGR','Bulgaria'),'Romania':('ROU','Romania'),'Moldova':('MDA','Moldova'),
 'Hungary':('HUN','Hungary'),'Ukraine':('UKR','Ukraine'),'Belarus':('BLR','Belarus'),'Russia':('RUS','Russia'),'Cyprus':('CYP','Cyprus'),
 'Northern Cyprus':('NCY','Northern Cyprus'),'Turkey':('TUR','Turkey'),'Georgia':('GEO','Georgia'),'Armenia':('ARM','Armenia'),
 'Azerbaijan':('AZE','Azerbaijan'),'Morocco':('MAR','Morocco'),'Western Sahara':('MAR','Morocco'),'Algeria':('DZA','Algeria'),
 'Tunisia':('TUN','Tunisia'),'Libya':('LBY','Libya'),'Egypt':('EGY','Egypt'),'Israel':('ISR','Israel'),'Palestine':('PSE','Palestine'),
 'Gaza Strip':('PSE','Palestine'),'West Bank':('PSE','Palestine'),'Lebanon':('LBN','Lebanon'),'Syria':('SYR','Syria'),'Jordan':('JOR','Jordan'),
 'Iraq':('IRQ','Iraq'),'Kuwait':('KWT','Kuwait'),
 'Aland':('FIN','Finland'),'Faroe Islands':('DNK','Denmark'),'Gibraltar':('GBR','United Kingdom'),'Jersey':('GBR','United Kingdom'),
 'Guernsey':('GBR','United Kingdom'),'Isle of Man':('GBR','United Kingdom'),'Dhekelia Sovereign Base Area':('GBR','United Kingdom'),
 'Akrotiri Sovereign Base Area':('GBR','United Kingdom'),
}
# population 2019 (millions); RUS = European part on map
POP2019 = {'ISL':0.36,'IRL':4.9,'GBR':66.8,'PRT':10.3,'ESP':47.1,'AND':0.077,'FRA':67.2,'MCO':0.039,'BEL':11.5,'NLD':17.3,'LUX':0.62,
 'DEU':83.1,'DNK':5.8,'NOR':5.35,'SWE':10.3,'FIN':5.52,'EST':1.33,'LVA':1.91,'LTU':2.79,'POL':37.97,'CZE':10.69,'SVK':5.45,'AUT':8.88,
 'CHE':8.6,'LIE':0.038,'ITA':60.3,'SMR':0.034,'VAT':0.0008,'MLT':0.5,'SVN':2.09,'HRV':4.07,'BIH':3.3,'SRB':6.95,'MNE':0.62,'XKX':1.79,
 'MKD':2.08,'ALB':2.85,'GRC':10.7,'BGR':6.95,'ROU':19.4,'MDA':2.66,'HUN':9.77,'UKR':41.9,'BLR':9.45,'RUS':108.0,'CYP':0.88,'NCY':0.33,
 'TUR':83.4,'GEO':3.72,'ARM':2.96,'AZE':10.0,'MAR':36.5,'DZA':43.1,'TUN':11.7,'LBY':6.8,'EGY':100.4,'ISR':9.05,'PSE':4.7,'LBN':6.8,
 'SYR':17.1,'JOR':10.1,'IRQ':39.3,'KWT':4.2}
CAPITALS = {'ISL':'Reykjavík','IRL':'Dublin','GBR':'London','PRT':'Lisbon','ESP':'Madrid','AND':'Andorra','FRA':'Paris','MCO':'Monaco',
 'BEL':'Brussels','NLD':'Amsterdam','LUX':'Luxembourg','DEU':'Berlin','DNK':'Copenhagen','NOR':'Oslo','SWE':'Stockholm','FIN':'Helsinki',
 'EST':'Tallinn','LVA':'Riga','LTU':'Vilnius','POL':'Warsaw','CZE':'Prague','SVK':'Bratislava','AUT':'Vienna','CHE':'Bern','LIE':'Vaduz',
 'ITA':'Rome','SMR':'San Marino','VAT':'Vatican City','MLT':'Valletta','SVN':'Ljubljana','HRV':'Zagreb','BIH':'Sarajevo','SRB':'Belgrade',
 'MNE':'Podgorica','XKX':'Pristina','MKD':'Skopje','ALB':'Tirana','GRC':'Athens','BGR':'Sofia','ROU':'Bucharest','MDA':'Chisinau',
 'HUN':'Budapest','UKR':'Kiev','BLR':'Minsk','RUS':'Moscow','CYP':'Nicosia','NCY':'Nicosia','TUR':'Ankara','GEO':'Tbilisi','ARM':'Yerevan',
 'AZE':'Baku','MAR':'Rabat','DZA':'Algiers','TUN':'Tunis','LBY':'Tripoli','EGY':'Cairo','ISR':'Jerusalem','PSE':'Ramallah','LBN':'Beirut',
 'SYR':'Damascus','JOR':'Amman','IRQ':'Baghdad','KWT':'Kuwait'}
MICRO = {'AND','MCO','LIE','SMR','VAT','MLT','LUX'}

def km2(g):
    c = g.centroid
    return g.area * 111.32 ** 2 * math.cos(math.radians(c.y))

def fix(g):
    if not g.is_valid: g = make_valid(g)
    if g.geom_type == 'GeometryCollection':
        g = unary_union([x for x in g.geoms if x.geom_type in ('Polygon', 'MultiPolygon')])
    return g.buffer(0)

clip = box(LON0 - 0.5, LAT0 - 0.5, LON1, LAT1 + 0.5)
adm1 = json.load(open(os.path.join(NE, 'admin1.geojson')))
units = collections.defaultdict(list)   # tag -> [ {name, geom} ]
for f in adm1['features']:
    if not f['geometry']: continue
    a = f['properties']['admin']
    if a not in COUNTRIES: continue
    g = fix(shape(f['geometry']))
    if not g.intersects(clip): continue
    g = fix(g.intersection(clip))
    if g.is_empty: continue
    tag = COUNTRIES[a][0]
    nm = f['properties'].get('name_en') or f['properties']['name'] or a
    units[tag].append({'name': nm, 'geom': g})
NAMES = {}
for a, (t, n) in COUNTRIES.items(): NAMES.setdefault(t, n)
print('countries', len(units), 'admin units', sum(len(v) for v in units.values()))

# ---------------- province sizing ----------------
def limits(tag, g):
    c = g.centroid
    mn, mx = 6500, 26000
    if tag in ('RUS',): mx = 52000; mn = 12000
    if tag in ('DZA', 'LBY', 'EGY') and c.y < 31.5: mx = 170000; mn = 15000
    if tag in ('MAR',) and c.y < 30: mx = 90000
    if tag in ('IRQ', 'SYR', 'JOR') : mx = 40000; mn = 9000
    if tag in ('NOR', 'SWE', 'FIN') and c.y > 63: mx = 50000
    if tag in ('ISL',): mx = 40000
    if tag in ('UKR', 'BLR', 'TUR', 'ROU'): mx = 32000; mn = 9000
    if tag in ('FRA', 'ESP', 'ITA', 'DEU', 'POL', 'GBR'): mn = 9000; mx = 28000
    return mn, mx

def shared(a, b):
    i = a.boundary.intersection(b.boundary)
    return i.length if not i.is_empty else 0

def merge_small(tag, us):
    us = [dict(u, area=km2(u['geom'])) for u in us]
    changed = True
    while changed and len(us) > 1:
        changed = False
        us.sort(key=lambda u: u['area'])
        for i, u in enumerate(us):
            mn, _ = limits(tag, u['geom'])
            if u['area'] >= mn: continue
            best, bl = None, 0
            for j, v in enumerate(us):
                if j == i: continue
                if not u['geom'].buffer(0.02).intersects(v['geom']): continue
                l = shared(u['geom'].buffer(0.01), v['geom']) + 1e-6
                l = l / (1 + v['area'] / 20000)  # prefer small neighbours
                if l > bl: bl, best = l, j
            if best is None:
                if u['area'] > 700: continue  # island, keep
                best = min((j for j in range(len(us)) if j != i), key=lambda j: us[j]['geom'].distance(u['geom']))
            v = us[best]
            big = v if v['area'] >= u['area'] else u
            ng = fix(unary_union([u['geom'], v['geom']]))
            nu = {'name': big['name'], 'geom': ng, 'area': u['area'] + v['area']}
            us = [w for k, w in enumerate(us) if k not in (i, best)] + [nu]
            changed = True
            break
    return us

DIRS8 = ['East', 'North-East', 'North', 'North-West', 'West', 'South-West', 'South', 'South-East']
def split_big(tag, u):
    mn, mx = limits(tag, u['geom'])
    a = km2(u['geom'])
    k = int(math.ceil(a / mx))
    if k <= 1: return [u]
    g = u['geom']
    minx, miny, maxx, maxy = g.bounds
    pts = []
    tries = 0
    from shapely.prepared import prep
    pg = prep(g)
    while len(pts) < 60 * k and tries < 200000:
        tries += 1
        x, y = random.uniform(minx, maxx), random.uniform(miny, maxy)
        if pg.contains(Point(x, y)): pts.append((x * math.cos(math.radians(y)), y))
    P = np.array(pts)
    C = P[np.random.choice(len(P), k, replace=False)]
    for _ in range(40):
        dd = ((P[:, None, :] - C[None]) ** 2).sum(-1); lab = dd.argmin(1)
        for j in range(k):
            if (lab == j).any(): C[j] = P[lab == j].mean(0)
    centers = [Point(cx / math.cos(math.radians(cy)), cy) for cx, cy in C]
    vor = voronoi_diagram(MultiPoint(centers), envelope=g.envelope.buffer(1))
    pieces = []
    gc = g.centroid
    for cell in vor.geoms:
        p = fix(cell.intersection(g))
        if p.is_empty or km2(p) < 50: continue
        pc = p.centroid
        ang = math.degrees(math.atan2(pc.y - gc.y, (pc.x - gc.x) * math.cos(math.radians(gc.y))))
        d = DIRS8[int(((ang + 22.5) % 360) // 45)]
        pieces.append({'name': u['name'], 'geom': p, 'dir': d, 'dist': pc.distance(gc)})
    # naming
    used = collections.Counter()
    pieces.sort(key=lambda p: p['dist'])
    if len(pieces) >= 3 and pieces[0]['dist'] < 0.35 * max(p['dist'] for p in pieces):
        pieces[0]['dir'] = 'Central'
    out = []
    for p in pieces:
        used[p['dir']] += 1
        nm = f"{p['name']} ({p['dir']})" if used[p['dir']] == 1 else f"{p['name']} ({p['dir']} {used[p['dir']]})"
        if len(pieces) == 1: nm = p['name']
        out.append({'name': nm, 'geom': p['geom']})
    return out

provinces = []
for tag, us in sorted(units.items()):
    if tag in MICRO:
        g = fix(unary_union([u['geom'] for u in us]))
        if tag == 'MLT':
            parts = sorted(list(g.geoms) if g.geom_type == 'MultiPolygon' else [g], key=lambda p: -p.area)
            provinces.append({'tag': tag, 'name': 'Malta', 'geom': fix(unary_union(parts))})
        elif tag == 'LUX':
            provinces.append({'tag': tag, 'name': 'Luxembourg', 'geom': g})
        else:
            provinces.append({'tag': tag, 'name': NAMES[tag], 'geom': g})
        continue
    ms = merge_small(tag, us)
    for u in ms:
        for p in split_big(tag, u):
            provinces.append({'tag': tag, 'name': p['name'], 'geom': p['geom']})
cnt = collections.Counter(p['tag'] for p in provinces)
print('provinces', len(provinces)); print(cnt.most_common())

# de-duplicate names inside a country
seen = collections.Counter()
for p in provinces:
    seen[(p['tag'], p['name'])] += 1
dup = {k for k, v in seen.items() if v > 1}
c2 = collections.Counter()
for p in provinces:
    k = (p['tag'], p['name'])
    if k in dup:
        c2[k] += 1; p['name'] = f"{p['name']} {c2[k]}"

# ---------------- rasterize id map ----------------
def draw_geom(ctx, g):
    polys = [g] if g.geom_type == 'Polygon' else [x for x in getattr(g, 'geoms', []) if x.geom_type == 'Polygon']
    for p in polys:
        for ring in [p.exterior] + list(p.interiors):
            pts = [proj(x, y) for x, y in ring.coords]
            ctx.move_to(*pts[0])
            for q in pts[1:]: ctx.line_to(*q)
            ctx.close_path()

surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
ctx = cairo.Context(surf); ctx.set_antialias(cairo.ANTIALIAS_NONE); ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
ctx.set_source_rgb(0, 0, 0); ctx.paint()
WASTE = 0xFFFF
# non playable land (admin0)
adm0 = json.load(open(os.path.join(NE, 'ne_10m_admin_0_countries.geojson')))
def setid(i):
    ctx.set_source_rgb((i & 255) / 255, ((i >> 8) & 255) / 255, 0)
for f in adm0['features']:
    g = fix(shape(f['geometry']))
    if not g.intersects(clip): continue
    setid(WASTE); draw_geom(ctx, g); ctx.fill()
# sort big first so small/micro drawn on top
order = sorted(range(len(provinces)), key=lambda i: -provinces[i]['geom'].area)
for i in order:
    setid(i + 1); draw_geom(ctx, provinces[i]['geom']); ctx.fill()
# lakes -> water
lakes = json.load(open(os.path.join(NE, 'ne_10m_lakes.geojson')))
for f in lakes['features']:
    if (f['properties'].get('scalerank') or 9) > 3: continue
    g = fix(shape(f['geometry']))
    if not g.intersects(clip): continue
    setid(0); draw_geom(ctx, g); ctx.fill()
# micro states minimum footprint
for i, p in enumerate(provinces):
    if p['tag'] in ('MCO', 'VAT', 'SMR', 'LIE', 'AND'):
        c = p['geom'].representative_point(); x, y = proj(c.x, c.y)
        setid(i + 1); ctx.arc(x, y, {'VAT': 2.6, 'MCO': 3.2}.get(p['tag'], 4.2), 0, 2 * math.pi); ctx.fill()
surf.flush()
buf = np.frombuffer(surf.get_data(), np.uint8).reshape(H, surf.get_stride() // 4, 4)[:, :W]
ids = buf[:, :, 2].astype(np.int32) | (buf[:, :, 1].astype(np.int32) << 8)  # BGRA: R=byte2, G=byte1
present = set(np.unique(ids).tolist())
missing = [i for i in range(len(provinces)) if (i + 1) not in present]
print('missing provinces (too small):', [provinces[i]['name'] for i in missing])
for i in missing:  # stamp tiny ones
    c = provinces[i]['geom'].representative_point(); x, y = proj(c.x, c.y)
    xi, yi = int(x), int(y)
    ids[max(0, yi - 1):yi + 2, max(0, xi - 1):xi + 2] = i + 1

# ---------------- sea zones (navy) ----------------
from scipy import ndimage
sea = ids == 0
dland = ndimage.distance_transform_edt(sea)
seed = np.zeros((H, W), np.int32); zc = 0
step = 115
for gy in range(step // 2, H, step):
    for gx in range(step // 2, W, step):
        if not sea[gy, gx] or dland[gy, gx] < 5: continue
        i_, j_ = gx // step, gy // step
        if dland[gy, gx] > 150 and (i_ % 2 or j_ % 2): continue   # open ocean: 1/4 density
        if 70 < dland[gy, gx] <= 150 and (i_ + j_) % 2: continue  # off-shore: 1/2 density
        zc += 1; seed[gy, gx] = zc
# guarantee small enclosed seas (Sea of Marmara, Gulf of Corinth...) get a seed
lab, nlab = ndimage.label(sea)
has = ndimage.maximum(seed, lab, index=np.arange(1, nlab + 1))
sizes = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, nlab + 1))
for i in range(nlab):
    if has[i] == 0 and sizes[i] > 400:
        ys, xs = np.nonzero(lab == i + 1); k = len(ys) // 2; zc += 1; seed[ys[k], xs[k]] = zc
_, (iy, ix) = ndimage.distance_transform_edt(seed == 0, return_indices=True)
zone = seed[iy, ix]
zone[~sea] = 0
# drop sea pixels in tiny disconnected lakes (stay impassable water)
for i in range(nlab):
    if sizes[i] <= 400: zone[lab == i + 1] = 0
SEA0 = 60000
ids = np.where(zone > 0, SEA0 + zone, ids)
print('sea zones', zc)
# ---------------- relief texture ----------------
sr = Image.open(os.path.join(RELIEF, 'shadedrelief.jpg'))
et = Image.open(os.path.join(RELIEF, 'etopo1.jpg')).convert('L')
xs = np.arange(W); ys = np.arange(H)
lon = LON0 + xs / W * (LON1 - LON0)
merc = Y1 - ys / H * (Y1 - Y0); lat = np.degrees(2 * np.arctan(np.exp(merc)) - math.pi / 2)
def sample(img, ppd, blur=0):
    x0 = int((LON0 + 180) * ppd) - ppd; y0 = int((90 - LAT1) * ppd) - ppd
    x1 = int((LON1 + 180) * ppd) + ppd; y1 = int((90 - LAT0) * ppd) + ppd
    cr = img.crop((x0, y0, x1, y1))
    if blur: cr = cr.filter(ImageFilter.GaussianBlur(blur))
    a = np.asarray(cr, np.float32) / 255
    px = np.clip(((lon + 180) * ppd - x0).astype(int), 0, a.shape[1] - 1)
    py = np.clip(((90 - lat) * ppd - y0).astype(int), 0, a.shape[0] - 1)
    return a[py[:, None], px[None, :]]
lumimg = sr.convert('L')
lum = sample(lumimg, 30); blur = sample(lumimg, 30, 18)
hp = lum - blur
shade = np.clip(0.5 + hp * 1.9, 0, 1)
rgbs = sample(sr, 30)  # natural colours -> land cover hints
rough = np.asarray(Image.fromarray((np.clip(np.abs(hp) * 4, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10)), np.float32) / 255
depth = np.clip((185 - rgbs[:, :, 1] * 255) / 60, 0, 1)
elev = np.where(sea, depth, rough)
shade_s = Image.fromarray((shade * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
relief = np.dstack([np.asarray(shade_s), (elev * 255).astype(np.uint8), np.zeros((H, W), np.uint8)])
# rivers into blue channel
rsurf = cairo.ImageSurface(cairo.FORMAT_A8, W, H); rc = cairo.Context(rsurf)
rivers = json.load(open(os.path.join(NE, 'ne_10m_rivers_lake_centerlines.geojson')))
river_lines = []
for f in rivers['features']:
    sr_ = f['properties'].get('scalerank') or 9
    if sr_ > 5 or not f['geometry']: continue
    g = shape(f['geometry'])
    if not g.intersects(clip): continue
    lines = [g] if g.geom_type == 'LineString' else list(g.geoms)
    for l in lines:
        river_lines.append(l)
        pts = [proj(x, y) for x, y in l.coords]
        rc.move_to(*pts[0])
        for q in pts[1:]: rc.line_to(*q)
    rc.set_line_width(2.2 if sr_ <= 3 else 1.5); rc.set_source_rgba(0, 0, 0, 1); rc.stroke()
rsurf.flush()
rmask = np.frombuffer(rsurf.get_data(), np.uint8).reshape(H, rsurf.get_stride())[:, :W]
relief[:, :, 2] = rmask
Image.fromarray(relief).save(os.path.join(OUT, 'relief.jpg'), quality=86)

# id map png (R=low byte, G=high byte)
idimg = np.dstack([(ids & 255).astype(np.uint8), ((ids >> 8) & 255).astype(np.uint8), np.zeros((H, W), np.uint8)])
Image.fromarray(idimg).save(os.path.join(OUT, 'provinces.png'), optimize=False, compress_level=6)

# ---------------- province attributes ----------------
N = len(provinces)
flat = np.where(ids >= SEA0, 0, ids).ravel()
cnts = np.bincount(flat, minlength=N + 2)[:N + 2] if True else None
cnts = np.bincount(np.minimum(flat, N + 1), minlength=N + 2)
yy, xx = np.mgrid[0:H, 0:W]
fl = np.minimum(flat, N + 1)
sx = np.bincount(fl, weights=xx.ravel(), minlength=N + 2); sy = np.bincount(fl, weights=yy.ravel(), minlength=N + 2)
el = np.bincount(fl, weights=elev.ravel(), minlength=N + 2); el2 = np.bincount(fl, weights=(elev ** 2).ravel(), minlength=N + 2)
rr = np.bincount(fl, weights=rgbs[:, :, 0].ravel(), minlength=N + 2)
gg = np.bincount(fl, weights=rgbs[:, :, 1].ravel(), minlength=N + 2)
bb = np.bincount(fl, weights=rgbs[:, :, 2].ravel(), minlength=N + 2)
# adjacency (4-neighbour)
adj = collections.defaultdict(set); coast = set(); psea = collections.defaultdict(set); zadj = collections.defaultdict(set)
for a, b in ((ids[:, :-1], ids[:, 1:]), (ids[:-1, :], ids[1:, :])):
    m = a != b
    pa, pb = a[m], b[m]
    pairs = np.unique(np.stack([np.minimum(pa, pb), np.maximum(pa, pb)], 1), axis=0)
    for x, y in pairs:
        x, y = int(x), int(y)
        if x == 0 and 0 < y <= N: coast.add(y)
        elif 0 < x <= N and 0 < y <= N: adj[x].add(y); adj[y].add(x)
        elif 0 < x <= N and SEA0 < y < 65535: coast.add(x); psea[x].add(y - SEA0)
        elif SEA0 < x < 65535 and SEA0 < y < 65535: zadj[x - SEA0].add(y - SEA0); zadj[y - SEA0].add(x - SEA0)
# river borders: province pairs whose shared border lies on a major river
rivpair = collections.Counter()
rm = rmask > 100
for a, b, ra, rb in ((ids[:, :-1], ids[:, 1:], rm[:, :-1], rm[:, 1:]), (ids[:-1, :], ids[1:, :], rm[:-1, :], rm[1:, :])):
    m = (a != b) & (ra | rb) & (a > 0) & (a <= N) & (b > 0) & (b <= N)
    for x, y in zip(np.minimum(a[m], b[m]).tolist(), np.maximum(a[m], b[m]).tolist()): rivpair[(x, y)] += 1
riv = collections.defaultdict(set)
for (x, y), c in rivpair.items():
    if c >= 6: riv[x].add(y); riv[y].add(x)
print('river borders', sum(len(v) for v in riv.values()) // 2)
# straits / short sea links
STRAITS = [((-5.6, 35.9), (-5.6, 36.1)), ((28.98, 41.0), (29.03, 41.05)), ((26.4, 40.1), (26.7, 40.3)), ((15.6, 38.2), (15.65, 38.3)),
           ((12.6, 55.6), (12.7, 56.0)), ((10.9, 55.3), (10.2, 55.3)), ((1.4, 51.0), (1.7, 50.9))]
def prov_at(lon_, lat_):
    x, y = proj(lon_, lat_); x, y = int(x), int(y)
    best = None
    for r in range(0, 30):
        for dx in range(-r, r + 1):
            for dy in (-r, r) if abs(dx) != r else range(-r, r + 1):
                X, Y = x + dx, y + dy
                if 0 <= X < W and 0 <= Y < H and 0 < ids[Y, X] <= N: return int(ids[Y, X])
    return None
for a, b in STRAITS:
    pa, pb = prov_at(*a), prov_at(*b)
    if pa and pb and pa != pb: adj[pa].add(pb); adj[pb].add(pa)

# cities
places = json.load(open(os.path.join(NE, 'ne_10m_populated_places_simple.geojson')))
cities = collections.defaultdict(list)
for f in places['features']:
    pr = f['properties']; lo, la = f['geometry']['coordinates'][:2]
    if not (LON0 <= lo <= LON1 and LAT0 <= la <= LAT1): continue
    x, y = proj(lo, la); xi, yi = int(x), int(y)
    if not (0 <= xi < W and 0 <= yi < H): continue
    pid = int(ids[yi, xi])
    if not (0 < pid <= N): pid = prov_at(lo, la) or 0
    if not pid: continue
    cities[pid].append({'name': pr['name'], 'pop': pr.get('pop_max') or 0, 'cap': pr.get('adm0cap') == 1 or pr.get('featurecla', '').startswith('Admin-0 capital'), 'x': round(x, 1), 'y': round(y, 1)})

tags = sorted(set(p['tag'] for p in provinces))
# population distribution
_me = [el[i] / max(1, cnts[i]) for i in range(1, N + 1)]
RQ = (float(np.percentile(_me, 62)), float(np.percentile(_me, 86)))
out_p = []
cpop_sum = collections.Counter(); area_sum = collections.Counter()
for i, p in enumerate(provinces):
    pid = i + 1
    cpop_sum[p['tag']] += sum(c['pop'] for c in cities[pid])
    area_sum[p['tag']] += km2(p['geom'])
for i, p in enumerate(provinces):
    pid = i + 1; n = max(1, int(cnts[pid]))
    tag = p['tag']
    area = km2(p['geom'])
    cp = sum(c['pop'] for c in cities[pid])
    share = 0.35 * area / max(area_sum[tag], 1) + 0.65 * (cp / cpop_sum[tag] if cpop_sum[tag] else area / max(area_sum[tag], 1))
    pop = int(POP2019[tag] * 1e6 * share)
    me = el[pid] / n; sd = math.sqrt(max(0, el2[pid] / n - me * me))
    r_, g_, b_ = rr[pid] / n, gg[pid] / n, bb[pid] / n
    dens = pop / max(area, 1)
    latp = unproj(sx[pid] / n, sy[pid] / n)[1]
    if me > RQ[1]: terrain = 'mountains'
    elif me > RQ[0]: terrain = 'hills'
    elif r_ > g_ + 0.01 and latp < 38: terrain = 'desert'
    elif latp > 57 or (g_ - r_ > 0.13): terrain = 'forest'
    elif g_ - r_ > 0.085 and (pid * 7919) % 3 == 0: terrain = 'forest'
    else: terrain = 'plains'
    best = max(cities[pid], key=lambda c: (c['cap'] and CAPITALS.get(tag, '') in c['name'], c['pop']), default=None)
    if dens > 900 and area < 6000: terrain = 'urban'
    cx, cy = sx[pid] / n, sy[pid] / n
    if ids[int(cy), int(cx)] != pid:  # centroid outside -> use city or representative point
        if best: cx, cy = best['x'], best['y']
        else:
            rp = p['geom'].representative_point(); cx, cy = proj(rp.x, rp.y)
    out_p.append({'riv': sorted(riv[pid]), 'sea': sorted(psea[pid]), 'id': pid, 'name': p['name'], 'tag': tag, 'x': round(cx, 1), 'y': round(cy, 1), 'area': int(area), 'pop': pop,
                  'terrain': terrain, 'coastal': pid in coast, 'adj': sorted(adj[pid]),
                  'city': best['name'] if best else p['name'].split(' (')[0], 'cityPop': int(best['pop']) if best else 0,
                  'cx': best['x'] if best else round(cx, 1), 'cy': best['y'] if best else round(cy, 1)})
# capitals
cap_prov = {}
for t in tags:
    cand = [q for q in out_p if q['tag'] == t]
    want = CAPITALS.get(t, '')
    hit = [q for q in cand if q['city'] and want.split(' ')[0].lower() in q['city'].lower()]
    if not hit:
        for q in cand:
            for c in cities[q['id']]:
                if want and want.split(' ')[0].lower() in c['name'].lower(): hit = [q]; q['city'] = c['name']; q['cx'], q['cy'] = c['x'], c['y']; break
            if hit: break
    cap_prov[t] = (hit or sorted(cand, key=lambda q: -q['pop']))[0]['id']
COLORS = {'ESP':(232,184,92),'FRA':(92,124,196),'GBR':(198,80,80),'DEU':(120,120,124),'ITA':(110,168,96),'TUR':(176,160,96),'PRT':(96,160,120),
 'MAR':(196,120,88),'DZA':(120,176,150),'LBY':(200,170,120),'EGY':(214,196,128),'TUN':(160,110,160),'GRC':(110,170,210),'RUS':(80,130,90),
 'UKR':(200,190,90),'POL':(200,110,130),'SWE':(90,140,190),'NOR':(170,100,90),'SYR':(150,150,110),'IRQ':(130,170,130),'ROU':(210,180,100),
 'AUT':(220,220,220),'NLD':(230,140,70),'BEL':(200,180,110),'CHE':(200,90,90),'HUN':(150,180,120),'BGR':(120,160,110),'SRB':(170,110,110),
 'BLR':(160,200,150),'FIN':(225,225,238),'DNK':(180,110,90),'CZE':(110,150,200),'IRL':(110,190,110),'ISR':(130,170,220),'JOR':(170,140,110),
 'HRV':(130,130,200),'ALB':(170,80,80),'GEO':(230,140,140),'CYP':(200,160,90),'LBN':(110,180,170),'ISL':(150,170,220),'EST':(140,180,220),
 'LVA':(170,90,110),'LTU':(200,200,120),'SVK':(120,170,190),'SVN':(140,200,170),'BIH':(200,200,150),'MNE':(190,140,90),'XKX':(110,130,190),
 'MKD':(230,170,140),'MDA':(200,160,110),'ARM':(220,150,90),'AZE':(110,170,200),'KWT':(120,160,120),'PSE':(100,150,100),'NCY':(190,120,130),
 'AND':(160,110,180),'MCO':(220,100,120),'LIE':(90,110,170),'SMR':(120,190,220),'VAT':(240,220,120),'MLT':(200,70,90),'LUX':(110,190,210)}
out_c = []
for t in tags:
    ps = [q for q in out_p if q['tag'] == t]
    out_c.append({'tag': t, 'name': NAMES[t], 'color': COLORS.get(t, (160, 160, 160)), 'capital': cap_prov[t],
                  'pop': sum(q['pop'] for q in ps), 'provinces': len(ps)})
# sea zone info
zf = np.where(ids >= SEA0, ids - SEA0, 0).ravel(); zf = np.where(ids.ravel() == 65535, 0, zf)
zn = np.bincount(zf, minlength=zc + 1); zx = np.bincount(zf, weights=xx.ravel(), minlength=zc + 1); zy = np.bincount(zf, weights=yy.ravel(), minlength=zc + 1)
def seaname(x, y):
    lo, la = unproj(x, y)
    if lo > 46.5 and la > 36: return 'Caspian Sea'
    if lo > 46 and la < 31: return 'Persian Gulf'
    if lo > 32 and la < 30.5: return 'Red Sea'
    if 27 < lo < 42 and 40.5 < la < 47.5: return 'Black Sea'
    if 34 < lo < 40 and 44.5 < la < 47.5: return 'Sea of Azov'
    if 12 < lo < 20 and 40 < la < 46: return 'Adriatic Sea'
    if 22 < lo < 28 and 35 < la < 41: return 'Aegean Sea'
    if -6 < lo < 36.5 and 30 < la < 44: return 'Mediterranean Sea'
    if 9 < lo < 31 and 53.5 < la < 66: return 'Baltic Sea'
    if -4 < lo < 9.5 and 50.5 < la < 61: return 'North Sea'
    if lo > 15 and la > 68: return 'Barents Sea'
    if -12 < lo < 16 and la > 61: return 'Norwegian Sea'
    if -10 < lo < -1 and 43 < la < 48.5: return 'Bay of Biscay'
    return 'Atlantic Ocean'
seaz = []
cnt_names = collections.Counter()
for z in range(1, zc + 1):
    if zn[z] == 0: continue
    nm = seaname(zx[z] / zn[z], zy[z] / zn[z]); cnt_names[nm] += 1
    seaz.append({'id': z, 'name': f'{nm} {cnt_names[nm]}', 'x': round(zx[z] / zn[z], 1), 'y': round(zy[z] / zn[z], 1), 'adj': sorted(zadj[z]), 'area': int(zn[z])})
meta = {'seaBase': SEA0, 'seaZones': seaz, 'width': W, 'height': H, 'lon0': LON0, 'lon1': LON1, 'lat0': LAT0, 'lat1': LAT1, 'waste': WASTE,
        'provinces': out_p, 'countries': out_c}
json.dump(meta, open(os.path.join(OUT, 'map.json'), 'w'), separators=(',', ':'))
print('done', N, 'provinces', len(out_c), 'countries')
print(collections.Counter(q['terrain'] for q in out_p))
