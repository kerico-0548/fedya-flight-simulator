"""Build the compact land airport index from the OurAirports public data files."""
from pathlib import Path
import csv, json, re, urllib.request
cache = Path('.cache')
cache.mkdir(exist_ok=True)
def rows(name):
    p = cache / (name+'.csv')
    if not p.exists():
        urllib.request.urlretrieve('https://davidmegginson.github.io/ourairports-data/'+p.name,p)
    with p.open(encoding='utf-8-sig',newline='') as f:
        yield from csv.DictReader(f)

def num(x,default=0): return float(x) if x else default
rways={}
for p in rows('runways'):
    i=p['airport_ident']
    le=round(num(p['length_ft'])*.3048)
    if p['closed']=='1' or le<100 or le<=rways.get(i,[0])[0]: continue
    head=re.search(r'\d+',p['le_ident'])
    angle=round(num(p['le_heading_degT'],int(head[0])*10 if head else 0),1)%360
    la,lo=[round((num(p['le_'+k])+num(p['he_'+k]))/2,5) if p['le_'+k] and p['he_'+k] else None for k in ('latitude_deg','longitude_deg')]
    rways[i]=[le,angle,la,lo,round(num(p['width_ft'])*.3048),p['le_ident'][:3],p['he_ident'][:3]]
types=['large_airport','medium_airport','small_airport']
db=[]
for a in rows('airports'):
    if a['type'] not in types: continue
    k=a['ident']
    s,h,x,y,w,l,r=rways.get(k,[0,0,None,None,0,'',''])
    db.append([k,a['iata_code'],a['municipality'],a['name'],a['iso_country'],x or round(float(a['latitude_deg']),5),y or round(float(a['longitude_deg']),5),round(num(a['elevation_ft'])*.3048),s,h,w,types.index(a['type']),l,r])
db.sort(key=lambda a:(a[11],-bool(a[1]),-a[8]))
Path('public/airports.json').write_text(json.dumps(db,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(db),sum(a[8]>0 for a in db))
print('Airport catalog ready.')
