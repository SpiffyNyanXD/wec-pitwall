import SEOHead from "@/components/SEOHead";
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AuthGate } from "@/components/AuthGate";
import Header from '@/components/Header';
import ManufacturerProgressionChart from '@/components/charts/ManufacturerProgressionChart';
import { standings2025, standings2024 } from '@/data/wecData';
import { useHypercarDriverStandings, useHypercarManufacturersStandings, useLmgt3DriversStandings, useLmgt3TeamsStandings, useSeasonDrivers, useRaces, useSeasonStats } from '@/hooks/useWecData';
import type { HypercarDriverStandingRow } from '@/utils/driverStandings';

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

const manufacturerData2025 = [
  { round: 'R1 Qatar',    Ferrari: 43, Toyota: 28, Porsche: 36, Cadillac: 22, BMW: 12 },
  { round: 'R2 Imola',    Ferrari: 93, Toyota: 53, Porsche: 72, Cadillac: 40, BMW: 22 },
  { round: 'R3 Spa',      Ferrari: 118, Toyota: 68, Porsche: 107, Cadillac: 54, BMW: 30 },
  { round: 'R4 Le Mans',  Ferrari: 168, Toyota: 101, Porsche: 132, Cadillac: 76, BMW: 42 },
];

const driversData2025 = [
  { round: 'R1 Qatar',   '#51 Ferrari': 25, '#83 AF Corse': 15, '#50 Ferrari': 12, '#6 Porsche': 18, '#7 Toyota': 10, '#8 Toyota': 8 },
  { round: 'R2 Imola',   '#51 Ferrari': 50, '#83 AF Corse': 33, '#50 Ferrari': 22, '#6 Porsche': 36, '#7 Toyota': 23, '#8 Toyota': 16 },
  { round: 'R3 Spa',     '#51 Ferrari': 68, '#83 AF Corse': 48, '#50 Ferrari': 30, '#6 Porsche': 61, '#7 Toyota': 33, '#8 Toyota': 24 },
  { round: 'R4 Le Mans', '#51 Ferrari': 83, '#83 AF Corse': 73, '#50 Ferrari': 38, '#6 Porsche': 76, '#7 Toyota': 48, '#8 Toyota': 32 },
];

const manufacturerData2024 = [
  { round: 'R1 Qatar',    Porsche: 39, Toyota: 9, Ferrari: 12, Alpine: 15, BMW: 12 },
  { round: 'R2 Imola',    Porsche: 53, Toyota: 43, Ferrari: 34, Alpine: 23, BMW: 17 },
  { round: 'R3 Spa',      Porsche: 83, Toyota: 50, Ferrari: 49, Alpine: 37, BMW: 24 },
  { round: 'R4 Le Mans',  Porsche: 108, Toyota: 96, Ferrari: 109, Alpine: 50, BMW: 36 },
  { round: 'R5 Sao Paulo',Porsche: 126, Toyota: 122, Ferrari: 137, Alpine: 65, BMW: 42 },
  { round: 'R6 COTA',     Porsche: 141, Toyota: 147, Ferrari: 154, Alpine: 78, BMW: 55 },
  { round: 'R7 Fuji',     Porsche: 161, Toyota: 162, Ferrari: 154, Alpine: 93, BMW: 65 },
  { round: 'R8 Bahrain',  Porsche: 184, Toyota: 200, Ferrari: 175, Alpine: 111, BMW: 80 },
];

const driversData2024 = [
  { round: 'R1 Qatar',   '#6 Porsche': 38, '#50 Ferrari': 12, '#7 Toyota': 15, '#51 Ferrari': 0,  '#5 Porsche': 24, '#8 Toyota': 4 },
  { round: 'R2 Imola',   '#6 Porsche': 56, '#50 Ferrari': 27, '#7 Toyota': 40, '#51 Ferrari': 12, '#5 Porsche': 24, '#8 Toyota': 14 },
  { round: 'R3 Spa',     '#6 Porsche': 74, '#50 Ferrari': 40, '#7 Toyota': 55, '#51 Ferrari': 35, '#5 Porsche': 54, '#8 Toyota': 26 },
  { round: 'R4 Le Mans', '#6 Porsche': 99, '#50 Ferrari': 90, '#7 Toyota': 77, '#51 Ferrari': 65, '#5 Porsche': 71, '#8 Toyota': 58 },
  { round: 'R5 Sao Paulo','#6 Porsche': 117, '#50 Ferrari': 105, '#7 Toyota': 95, '#51 Ferrari': 83, '#5 Porsche': 86, '#8 Toyota': 76 },
  { round: 'R6 COTA',    '#6 Porsche': 125, '#50 Ferrari': 113, '#7 Toyota': 113, '#51 Ferrari': 101, '#5 Porsche': 94, '#8 Toyota': 94 },
  { round: 'R7 Fuji',    '#6 Porsche': 150, '#50 Ferrari': 115, '#7 Toyota': 113, '#51 Ferrari': 119, '#5 Porsche': 104, '#8 Toyota': 109 },
  { round: 'R8 Bahrain', '#6 Porsche': 152, '#50 Ferrari': 115, '#7 Toyota': 113, '#51 Ferrari': 137, '#5 Porsche': 114, '#8 Toyota': 134 },
];

type HistoricStandings = typeof standings2025 | typeof standings2024;
type MfgStandingRow = { manufacturer: string | null; position: number | null; total_points: number };
type DriverStandingRow = { car_number: string | null; team_name: string | null; manufacturer?: string | null; position: number | null; total_points: number };

const ManufacturerStandingsTable = ({ season, hcMfg, standings }: { season: string, hcMfg: MfgStandingRow[], standings: HistoricStandings }) => (
  <div className="glass-card p-6 rounded-xl">
    <h3 className="font-bold text-xl mb-4 text-gradient">
      {season === '2026' ? "Manufacturers Championship" : "Final Manufacturer Standings"}
    </h3>
    <div className="space-y-3">
      {season === '2026' ? (
        hcMfg.map((mfg, idx) => {
          const isTied = hcMfg.filter((m) => m.total_points === mfg.total_points).length > 1;
          return (
            <div key={mfg.manufacturer ?? idx} className="flex justify-between items-center p-3 rounded-lg bg-muted/20 border border-border/50">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-muted-foreground w-4">{mfg.position}</span>
                  {isTied && <span className="text-[10px] font-bold text-yellow-500 bg-yellow-500/20 px-1 rounded">TIE</span>}
                </div>
                <span className="font-medium">{mfg.manufacturer}</span>
              </div>
              <span className="font-racing text-lg">{mfg.total_points}</span>
            </div>
          );
        })
      ) : (
        standings.hypercars.manufacturers.slice(0, 5).map((mfg, idx) => (
          <div key={`item-${idx}`} className="flex justify-between items-center p-3 rounded-lg bg-muted/20 border border-border/50">
            <div className="flex items-center gap-3">
              <span className="font-bold text-muted-foreground w-4">{mfg.position}</span>
              <span className="font-medium">{mfg.manufacturer}</span>
            </div>
            <span className="font-racing text-lg">{mfg.points}</span>
          </div>
        ))
      )}
    </div>
  </div>
);

const DriverStandingsTable = ({ season, hcDrivers, standings, driverNamesMap }: { season: string, hcDrivers: HypercarDriverStandingRow[], standings: HistoricStandings, driverNamesMap: Record<string, string> }) => (
  <div className="glass-card p-6 rounded-xl">
    <h3 className="font-bold text-xl mb-4 text-gradient">
      {season === '2026' ? "Hypercar Drivers Championship" : "Final Driver Standings"}
    </h3>
    <div className="space-y-3">
      {season === '2026' ? (
        hcDrivers.map((driver, idx) => {
          const driverName = driver.driver_name?.trim() || (driver.car_number ? driverNamesMap[driver.car_number] : undefined) || driver.team_name || '';
          const carAndTeam = [
            driver.car_number ? `#${driver.car_number}` : null,
            driver.team_name || driver.manufacturer || null,
          ].filter(Boolean).join(' ');
          return (
            <div key={driver.driver_id ?? `${driver.car_number}-${driverName}-${idx}`} className="flex justify-between items-center gap-3 p-3 rounded-lg bg-muted/20 border border-border/50">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-bold text-muted-foreground w-6 shrink-0 tabular-nums">{driver.position}</span>
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate" title={driverName}>
                    {driverName}
                  </div>
                  {carAndTeam && (
                    <div className="text-xs text-muted-foreground truncate" title={carAndTeam}>
                      {carAndTeam}
                    </div>
                  )}
                </div>
              </div>
              <span className="font-racing text-lg shrink-0 tabular-nums">{driver.total_points}</span>
            </div>
          );
        })
      ) : (
        standings.hypercars.drivers.slice(0, 6).map((driver, idx) => (
          <div key={`item-${idx}`} className="flex justify-between items-center p-3 rounded-lg bg-muted/20 border border-border/50">
            <div className="flex items-center gap-3">
              <span className="font-bold text-muted-foreground w-4">{driver.position}</span>
              <span className="font-medium text-sm truncate max-w-[200px]">{driver.drivers}</span>
            </div>
            <span className="font-racing text-lg">{driver.points}</span>
          </div>
        ))
      )}
    </div>
  </div>
);

const Lmgt3StandingsTable = ({ lmgt3Drivers, driverNamesMap }: { lmgt3Drivers: DriverStandingRow[], driverNamesMap: Record<string, string> }) => (
  <div
    className="grid md:grid-cols-2 gap-8 animate-fade-in"
  >
    <div className="glass-card p-6 rounded-xl">
      <h3 className="font-bold text-xl mb-4 text-gradient">LMGT3 Drivers Championship</h3>
      <div className="space-y-3">
        {lmgt3Drivers.map((driver) => {
          const names = (driver.car_number ? driverNamesMap[driver.car_number] : undefined) || driver.team_name || '';
          return (
            <div key={`${driver.car_number}-${driver.team_name}`} className="flex justify-between items-center p-3 rounded-lg bg-muted/20 border border-border/50">
              <div className="flex items-center gap-3">
                <span className="font-bold text-muted-foreground w-4">{driver.position}</span>
                <span className="font-medium text-sm truncate max-w-[200px]" title={names}>
                  #{driver.car_number} {driver.team_name} — {names}
                </span>
              </div>
              <span className="font-racing text-lg">{driver.total_points}</span>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

export default function Championship() {
  const [season, setSeason] = useState<'2026' | '2025' | '2024'>('2026');

  const selectedSeason = Number(season);
  const is2026 = selectedSeason === 2026;
  const { data: hcDrivers }   = useHypercarDriverStandings(is2026 ? SEASON_2026_ID : null);
  const { data: hcMfg }       = useHypercarManufacturersStandings(is2026 ? SEASON_2026_ID : null);
  const { data: lmgt3Drivers }= useLmgt3DriversStandings(is2026 ? SEASON_2026_ID : null);
  const { data: driverNamesMap } = useSeasonDrivers(SEASON_2026_ID);
  const { data: races }       = useRaces(is2026 ? SEASON_2026_ID : null);
  useLmgt3TeamsStandings(SEASON_2026_ID);
  useSeasonStats(SEASON_2026_ID);

  const standings = season === '2025' ? standings2025 : standings2024;

  return (
    <div className="min-h-screen bg-background">

            <SEOHead
        title="Championship Battle | WEC Pitwall"
        description="WEC Championship progression charts — see how the title fights evolved round by round across 2024, 2025 and 2026."
        url="/championship"
      />
      <Header />
      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8">
        <AuthGate featureName="Championship Battle">
        <div
          className="space-y-8 animate-fade-in"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-4xl font-bold text-gradient mb-2">Championship Battle</h1>
              <p className="text-muted-foreground">Round-by-round point progression</p>
            </div>

            <Tabs value={season} onValueChange={(v) => setSeason(v as '2026' | '2025' | '2024')} className="w-[300px]">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="2026">2026</TabsTrigger>
                <TabsTrigger value="2025">2025</TabsTrigger>
                <TabsTrigger value="2024">2024</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="grid gap-8">


            <div
              className="grid md:grid-cols-2 gap-8 animate-fade-in"
            >
              <ManufacturerStandingsTable season={season} hcMfg={hcMfg} standings={standings} />
              <DriverStandingsTable season={season} hcDrivers={hcDrivers} standings={standings} driverNamesMap={driverNamesMap} />
            </div>

            {season === '2026' && lmgt3Drivers.length > 0 && (
              <Lmgt3StandingsTable lmgt3Drivers={lmgt3Drivers} driverNamesMap={driverNamesMap} />
            )}

            <div
              className="text-center text-muted-foreground italic py-4 animate-fade-in-only"
            >
              {season === '2026' ? (
                <div className="flex flex-col items-center gap-1">
                  {(() => {
                    const completedRounds = races?.filter(r => r.status === 'completed').length ?? 0;
                    const totalRounds = races?.length ?? 8;
                    return (
                      <>
                        <span className="font-medium">After Round {completedRounds}</span>
                        <span>{completedRounds} of {totalRounds} rounds completed</span>
                      </>
                    );
                  })()}
                </div>
              ) : season === '2025'
                ? "Rounds 5–8 data will be available after each race."
                : "Final standings — Season complete."}
            </div>
          </div>
        </div>
      </AuthGate>
      </main>
    </div>
  );
}
