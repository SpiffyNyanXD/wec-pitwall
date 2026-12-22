from pathlib import Path
import json,sys,csv,urllib.request,urllib.parse,collections
from decimal import Decimal
P=Path(__file__).parent
key=Path('/tmp/sbkey.txt').read_text().strip();BASE='https://anwseucontumcwncsqnf.supabase.co/rest/v1/'
def get(t,p):
 req=urllib.request.Request(BASE+t+'?'+urllib.parse.urlencode(p),headers={'apikey':key}); return json.load(urllib.request.urlopen(req,timeout=10))
def stagefile(p): return list(csv.DictReader((P/p).open()))
def ids_fmt(ids):return 'in.('+','.join(dict.fromkeys(ids))+')'
def eq(v,w):
 if v is None:return w==''
 if isinstance(v,bool):return str(v).lower()==w
 if isinstance(v,(int,float)):return Decimal(str(v))==Decimal(w)
 return v==w
for y in (2024,2025):
 if len(sys.argv)>1 and str(y) not in sys.argv[1:]:continue
 rs=stagefile(f'p3-results-{y}.csv'); indexed={r['id']:r for r in rs}; fields=list(rs[0]); fields.remove('source_read_at');
 live=get('race_results',{'select':','.join(fields),'race_id':ids_fmt(r['race_id'] for r in rs)}); verified=0; discrepancies=[]
 for r in live:
  if r['id'] in indexed:
   mismatched=[(k,v,indexed[r['id']][k]) for k,v in r.items() if not eq(v,indexed[r['id']][k])]
   if not mismatched:verified+=1
   else: discrepancies.append((r['id'],mismatched))
  else:discrepancies.append((r['id'],'unmatched id'))
 print(y,'verified',verified,'of',len(live),len(rs),'mismatches',discrepancies[:3]);
 if live:
  races=sorted({r['race_id'] for r in rs})
  a=collections.Counter(r['race_id'] for r in live); b=collections.Counter(r['race_id'] for r in live if r['classified']); print('by-round',[(i+1,a[r],b[r]) for i,r in enumerate(sorted(races))]); print('statuses',collections.Counter(r['status'] for r in live))
