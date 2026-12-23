from pathlib import Path
import csv,json
P=Path(__file__).parent
def q(v):
 if v is None or v=='':return 'NULL'
 return "'"+str(v).replace("'","''")+"'"
def inserts(table,rows,cols,conflict=None):
 out=[f"INSERT INTO public.{table} ({','.join(cols)}) VALUES"]
 vals=[]
 for r in rows:
  vals.append('('+','.join(q(r[c]) for c in cols)+')')
 out.append(',\n'.join(vals)+(' ON CONFLICT DO NOTHING' if conflict else '')+';')
 return '\n'.join(out)
def load(name):return list(csv.DictReader((P/name).open()))
cars=load('p2-cars.csv'); mfg=load('p2-manufacturers.csv'); prov=load('p2-car-country-provenance.csv'); pro=load('prologues.csv')
res=[r for y in (2024,2025) for r in load(f'p3-results-{y}.csv')]
drv=[r for y in (2024,2025) for r in load(f'p4-drivers-{y}.csv')]
lin=[r for y in (2024,2025) for r in load(f'p4-lineups-{y}.csv')]
pts=[r for y in (2024,2025) for r in load(f'p5-driver-points-{y}.csv')]
pprov=[r for y in (2024,2025) for r in load(f'p3-points-provenance-{y}.csv')]
head='''-- Historical seasons: 2024 and 2025, staged from official FIA WEC / Alkamel documents.
-- Every row is scoped to a season with is_active = false, so nothing a page reads today changes.
-- Generated from the staged CSVs in scripts/history/data; regenerate with scripts/history/gen_sql.py.
--
-- Sources: per-round final classifications, the ten final championship tables after Bahrain,
-- the two season entry lists and the two Le Mans entry lists. Each row carries its own
-- source_document, source_url and source_read_at; this header does not replace them.
BEGIN;
-- cars_category_check must accept LMP2 before any 2024/2025 Le Mans guest entry can be stored.
ALTER TABLE public.cars DROP CONSTRAINT IF EXISTS cars_category_check;
ALTER TABLE public.cars ADD CONSTRAINT cars_category_check CHECK (category IN ('Hypercar','LMGT3','LMP2'));
-- Not classified is a real official outcome, distinct from a retirement.
ALTER TABLE public.race_results DROP CONSTRAINT IF EXISTS race_results_status_check;
ALTER TABLE public.race_results ADD CONSTRAINT race_results_status_check CHECK (status IN ('finished','dnf','dsq','dns','not_classified'));
-- Season partition: the driver view ranked globally, which mixes seasons once historical points exist.
DO $$DECLARE v text:=pg_get_viewdef('public.v_hypercar_driver_standings'::regclass,true); b text:='OVER (ORDER BY'; BEGIN IF (length(v)-length(replace(v,b,'')))<>length(b) THEN RAISE EXCEPTION 'Unexpected standings view definition'; END IF; EXECUTE 'CREATE OR REPLACE VIEW public.v_hypercar_driver_standings AS '||replace(v,b,'OVER (PARTITION BY c.season_id ORDER BY'); END$$;
'''
body=[head,
 inserts('manufacturers',mfg,['id','name','source_document','source_url','source_read_at'],True),
 inserts('cars',cars,['id','season_id','car_number','team_name','manufacturer_id','category','model','country','source_document','source_url','source_read_at'],True),
 inserts('races',[dict(r,round_number='',duration_hours='',start_time_utc='') for r in pro],['id','season_id','round_number','name','circuit','country_code','scheduled_date','end_date','duration_hours','status','start_time_utc','source_document','source_url','source_read_at'],True),
 inserts('drivers',drv,['id','car_id','full_name','source_document','source_url','source_read_at'],True),
 inserts('race_results',res,['id','race_id','car_id','finish_position','classified','status','laps_completed','points_drivers','points_teams','points_manufacturers','total_time','gap','fastest_lap_time','source_document','source_url','source_read_at'],True),
 inserts('driver_lineups',lin,['id','race_id','car_id','driver_id','lineup_order','source_document','source_url','source_read_at'],True),
 inserts('driver_round_points',pts,['race_id','driver_id','car_id','points','source_document'],True),
 inserts('fact_provenance',prov,pprov and ['table_name','row_id','column_name','source_document','source_url','source_read_at']),
 inserts('fact_provenance',pprov,['table_name','row_id','column_name','source_document','source_url','source_read_at']),
 'COMMIT;\n']
sql='\n\n'.join(body)
Path('history_2024_2025.sql').write_text(sql)
print(len(sql),len(res),len(drv),len(lin),len(pts),len(prov),len(pprov))
