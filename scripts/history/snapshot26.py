from pathlib import Path
import sys,urllib.request,urllib.parse,json,hashlib
P=Path(__file__).parent
key=Path('/tmp/sbkey.txt').read_text().strip();base='https://anwseucontumcwncsqnf.supabase.co/rest/v1/'
p=urllib.parse.urlencode({'select':'*','season_id':'eq.a1b2c3d4-0001-0001-0001-000000000001','order':'position.asc,driver_id.asc','limit':1000}); req=urllib.request.Request(base+'v_hypercar_driver_standings?'+p,headers={'apikey':key}); data=urllib.request.urlopen(req,timeout=10).read(); j=json.loads(data); assert isinstance(j,list) and len(j)>50,(len(j),type(j)); file=P/f'view-2026-{sys.argv[1]}.json'; file.write_bytes(data); print(file.name,len(j),hashlib.sha256(data).hexdigest(),j[0]['position'],j[-1]['position']);
