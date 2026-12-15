import sys,csv,json,urllib.request,urllib.parse,itertools
from pathlib import Path
from decimal import Decimal as D
P=Path(__file__).parent; key=Path('/tmp/sbkey.txt').read_text().strip(); BASE='https://anwseucontumcwncsqnf.supabase.co/rest/v1/'
def get(t,p):return json.load(urllib.request.urlopen(urllib.request.Request(BASE+t+'?'+urllib.parse.urlencode(p),headers={'apikey':key}),timeout=10))
def vals(v):return 'in.('+','.join(dict.fromkeys(v))+')'
def eq(v,w):
 if v is None:return w==''
 if isinstance(v,bool):return str(v).lower()==w
 if isinstance(v,(int,float)):return D(str(v))==D(w)
 return v==w
for name in sys.argv[1:]:
 p=P/name; expected=list(csv.DictReader(p.open())); fields=[k for k in expected[0] if k!='source_read_at'];
 if name.startswith('p3'):t='fact_provenance'; idx=('row_id','column_name'); query={'table_name':'eq.race_results','column_name':'in.(points_drivers,points_teams,points_manufacturers)'}; filterkey='row_id'
 elif name.startswith('p4-drivers'):t='drivers';idx=('id',);query={};filterkey='id'
 elif name.startswith('p4-lineups'):t='driver_lineups';idx=('id',);query={};filterkey='id'
 elif name.startswith('p5'):t='driver_round_points';idx=('race_id','driver_id');query={};filterkey='driver_id'
 else:raise RuntimeError(name)
 fetched={}; keys=list(dict.fromkeys(r[filterkey] for r in expected));
 for i in range(0,len(keys),100):
  p=dict(query,select=','.join(fields),**{filterkey:vals(keys[i:i+100])}); data=get(t,p);
  fetched.update({tuple(r[k] for k in idx):r for r in data})
 matches=0; misses=[]; wrong=[]
 for r in expected:
  k=tuple(r[z] for z in idx); actual=fetched.get(k)
  if actual is None:misses.append(k);continue
  diff=[(z,r[z],actual[z]) for z in fields if not eq(actual[z],r[z])];
  if diff:wrong.append((k,diff))
  else:matches+=1
 print(name,matches,'/',len(expected),'missing',len(misses),'mismatch',len(wrong),wrong[:1])
