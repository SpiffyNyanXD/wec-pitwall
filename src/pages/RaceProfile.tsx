import SportingFlag from '@/components/SportingFlag';
import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import VerifiedLayout, { Stat, cellStyle, selectStyle } from '@/components/VerifiedLayout';
import { races, raceResults, getRaceById } from '@/data/wecData';
import { computeAllRaceStatuses } from '@/utils/raceStatus';
import { RaceBadge } from '@/components/RaceBadge';
import NotFound from './NotFound';
// Status comes from the race window, not a hardcoded label, so a scheduled or
// live round does not render as completed.
const raceStatuses = computeAllRaceStatuses(races.map(r => ({
  id: r.id,
  scheduled_date: r.scheduled_date ?? r.date,
  duration_hours: r.duration_hours ?? 6,
  status: r.status,
})));
export default function RaceProfile() {
 const { id } = useParams(); const [cls,setCls] = useState('HYPERCAR');
 const race = getRaceById(id ?? ''); const result = raceResults.find(r => r.raceId === race?.id);
 if (!race) return <NotFound/>;
 const raceStatus = raceStatuses.get(race.id);
 const rows = result?.results.filter(r => r.class === cls) ?? [];
 return <VerifiedLayout url={`/race/${race.id}`} title={race.name}><Link className="text-primary" to="/schedule">← Race calendar</Link><p><SportingFlag flag={race.flag}/> {race.season} • Round {race.round} • {race.date} {raceStatus && <RaceBadge status={raceStatus} />}</p><Link className="text-primary" to={`/circuit/${race.circuitId}`}>{race.circuit}</Link><div className="grid sm:grid-cols-3 gap-3"><Stat label="Hypercar pole setter" value={result?.polePosition ?? 'Not verified'}/><Stat label="Pole time" value={result?.poleTime ?? 'Not verified'}/><Stat label="Hypercar fastest lap" value={result?.fastestLapTime ?? 'Not verified'}/></div><p>Fastest lap driver: {result?.fastestLapDriver ?? 'Not verified'}. These are event class performances, not circuit lap records.</p><section className="glass-card p-4 sm:p-6 space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Final race classification</h2><select className={selectStyle} aria-label="Race class" value={cls} onChange={e=>setCls(e.target.value)}>{['HYPERCAR','LMP2','LMGT3'].map(c=><option key={c}>{c}</option>)}</select></div>{rows.length ? <div className="overflow-x-auto"><table className="w-full text-sm min-w-[640px]"><thead><tr>{['Class pos','Car','Team / drivers','Laps','Gap','Status','Best lap'].map(h=><th className={cellStyle} key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr className="border-t border-border" key={r.carNumber}><td className={cellStyle}>{r.position || 'NC'}</td><td className={cellStyle}><Link className="text-primary" to={`/teams/entry-${race.season}-${r.carNumber.slice(1)}`}>{r.carNumber}</Link></td><td className={cellStyle}><strong>{r.team}</strong><div className="text-muted-foreground">{r.drivers.join(' / ')}</div></td><td className={cellStyle}>{r.laps}</td><td className={cellStyle}>{r.gap}</td><td className={cellStyle}>{r.status}</td><td className={cellStyle}>{r.fastestLap || 'N/A'}</td></tr>)}</tbody></table></div>:<p>No {cls} entries at this round. LMP2 competes at Le Mans only.</p>}</section><a className="text-primary underline" href={race.sourceUrl} target="_blank" rel="noreferrer">Official final classification PDF ↗</a></VerifiedLayout>;
}
