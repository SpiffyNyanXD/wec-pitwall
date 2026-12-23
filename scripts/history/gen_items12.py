from pathlib import Path
from datetime import datetime,timezone
from collections import defaultdict
import json,re,unicodedata,csv
P=Path(__file__).parent; NOW=datetime.now(timezone.utc).isoformat(timespec='seconds')
def norm(x): return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode().casefold())
SRC=json.loads((P/'final-points-sources.json').read_text())
cars={(x['season_id'],x['car_number']):x for x in json.loads((P/'p2-cars.json').read_text())}
drivers=list(csv.DictReader((P/'p4-drivers-2024.csv').open()))+list(csv.DictReader((P/'p4-drivers-2025.csv').open()))
carids={c['id']:c for c in cars.values()}
byname=defaultdict(list)
for d in drivers: byname[norm(d['full_name'])].append(d['id'])
def q(v): return 'NULL' if v in (None,'') else "'"+str(v).replace("'","'")+"'" if False else "'"+str(v).replace("'","''")+"'"
rows=[]; missing=[]
for y in (2024,2025):
 sid=cars[(f'a1b2c3d4-000{y-2020}-000{y-2020}-000{y-2020}-000000000001', '7')]['season_id'] if False else ('a1b2c3d4-0002-0002-0002-000000000001' if y==2024 else 'a1b2c3d4-0003-0003-0003-000000000001')
 for idx,cat,kind in ((1,'Hypercar','driver'),(4,'LMGT3','driver'),(2,'Hypercar','manufacturer'),(3,'Hypercar','team'),(5,'LMGT3','team')):
  for r in json.loads((P/f'final-{y}-0{idx}.json').read_text()):
   if kind=='driver':
    key=norm(r['name']); ids=byname.get(key,[])
    if not ids: missing.append((y,r['name']))
   else:
    key=r['name'].split()[0]; ids=[]
   rows.append(dict(season_id=sid,category=cat,subject=kind,subject_key=key,position=r['position'],points=r['total'],source_document=f'FIA WEC {y} official final championship after Bahrain',source_url=SRC[f'final-{y}-0{idx}.pdf'],source_read_at=NOW,driver_ids='{'+','.join(ids)+'}' if ids else None))
print('positions',len(rows),'unmatched driver names',missing)
def vals(r):
 return '('+','.join([q(r['season_id']),q(r['category']),q(r['subject']),q(r['subject_key']),str(r['position']),str(r['points']),q(r['source_document']),q(r['source_url']),q(r['source_read_at']),q(r['driver_ids'])])+')'
sql1='''-- Historical championship positions, printed by the FIA, not derived.
-- Countback splits ties that a points total cannot, and the official tables also print positions
-- for drivers who scored nothing, so position is stored rather than computed.
CREATE TABLE IF NOT EXISTS public.championship_positions (
  season_id uuid NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('Hypercar','LMGT3')),
  subject text NOT NULL CHECK (subject IN ('driver','team','manufacturer')),
  subject_key text NOT NULL,
  position integer NOT NULL,
  points numeric(6,2) NOT NULL,
  source_document text NOT NULL,
  source_url text NOT NULL,
  source_read_at timestamptz NOT NULL,
  driver_ids uuid[],
  PRIMARY KEY (season_id, category, subject, subject_key)
);
INSERT INTO public.championship_positions (season_id,category,subject,subject_key,position,points,source_document,source_url,source_read_at,driver_ids) VALUES
'''+',\n'.join(vals(r) for r in rows)+'''
ON CONFLICT DO NOTHING;
-- Unpublished read path: no grant to anon/authenticated, no page reads it.
CREATE OR REPLACE VIEW public.v_historical_driver_standings AS
SELECT cp.season_id, cp.category, cp.position, cp.points AS official_points,
       (SELECT min(d.full_name) FROM public.drivers d WHERE d.id = ANY(cp.driver_ids)) AS driver_name,
       (SELECT string_agg(DISTINCT c.car_number, '/' ORDER BY c.car_number)
          FROM public.drivers d JOIN public.cars c ON c.id = d.car_id
         WHERE d.id = ANY(cp.driver_ids)) AS car_numbers,
       (SELECT COALESCE(sum(p.points),0) FROM public.driver_round_points p WHERE p.driver_id = ANY(cp.driver_ids)) AS points_from_rounds
FROM public.championship_positions cp
WHERE cp.subject = 'driver'
ORDER BY cp.season_id, cp.category, cp.position;
'''
Path('item1-standings.sql').write_text(sql1)
# item 2: pole flags, derived from the championship tables
scales={6:[25,18,15,12,10,8,6,4,2,1],8:[38,27,23,18,15,12,9,6,3,2],10:[38,27,23,18,15,12,9,6,3,2],24:[50,36,30,24,20,16,12,8,4,2]}
lengths=[10,6,6,24,6,6,6,8]
brands={r['id']:r['name'] for r in json.loads((P/'live-manufacturers.json').read_text())}; brands.update({r['id']:r['name'] for r in csv.DictReader((P/'p2-manufacturers.csv').open())})
annual={y:{m.group(1) for l in (P/f'entries-{y}.txt').read_text().splitlines() if (m:=re.match(r'^\s*(\d{1,3})\s+.*?\s+[A-Z]{3}\s+[MG]\s+',l))} for y in (2024,2025)}
pairs=[]
for y in (2024,2025):
 final={i:json.loads((P/f'final-{y}-0{i}.json').read_text()) for i in (1,2)}
 drivers_final={norm(x['name']):x for x in final[1]}
 rlist=json.loads((P/f'rounds-{y}.json').read_text())
 teams={('Hypercar' if i==3 else 'LMGT3',r['name'].split()[0]) for i in (3,5) for r in json.loads((P/f'final-{y}-0{i}.json').read_text())}
 privateers={n for c,n in teams if c=='Hypercar'}
 for rd in range(1,9):
  pole={m['name']:m['rounds'].get(str(rd),{}).get('Pole','0') for m in final[2] if m['rounds'].get(str(rd),{}).get('Pole','0') not in ('0','*','/','-',None)}
  for mname,pv in pole.items():
   hits=[]
   for r in rlist:
    if r['round']!=rd or r['class']!='Hypercar' or r['number'] not in annual[y]-privateers: continue
    if brands[cars[(r['season_id'],r['number'])]['manufacturer_id']]!=mname: continue
    if any((drivers_final.get(norm(d),{}).get('rounds',{}).get(str(rd),{}).get('Pole','0'))==pv for d in r['drivers']): hits.append(r['number'])
   assert len(hits)==1,(y,rd,mname,hits)
   car=cars[(r['season_id'],hits[0])]; pairs.append((rlist[0]['season_id'],rd,car['id'],car['car_number'],mname))
print('pole cars',len(pairs),pairs[:4])
bycar=defaultdict(list)
for y,rd,cid,num,m in pairs: bycar[(y,cid)].append(rd)
upd=[]
for (y,cid),rds in bycar.items():
 sid='a1b2c3d4-0002-0002-0002-000000000001' if y==2024 else 'a1b2c3d4-0003-0003-0003-000000000001'
 upd.append(f"UPDATE public.race_results SET is_pole_position = true, had_pole_position = true WHERE car_id = '{cid}' AND race_id IN (SELECT id FROM public.races WHERE season_id = '{sid}' AND round_number IN ({','.join(map(str,rds))}));")
Path('item2-pole.sql').write_text('\n'.join(upd)+'\n')
print('updates',len(upd))
