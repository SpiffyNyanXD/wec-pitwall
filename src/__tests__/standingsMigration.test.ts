/**
 * SQL verification checks for the index optimization and season-partitioned
 * standings views migration (20260503000004_indexes_and_partitioned_standings_views.sql).
 */
import fs from 'node:fs';
import path from 'node:path';

const MIGRATION_PATH = path.resolve(
  __dirname,
  '../../supabase/migrations/20260503000004_indexes_and_partitioned_standings_views.sql'
);

const sql = fs.readFileSync(MIGRATION_PATH, 'utf8');

function extractViewBody(viewName: string): string {
  const regex = new RegExp(
    `CREATE\\s+(?:OR\\s+REPLACE\\s+)?VIEW\\s+public\\.${viewName}\\s+AS([\\s\\S]*?);`,
    'i'
  );
  const match = sql.match(regex);
  if (!match) {
    throw new Error(`View definition not found for public.${viewName}`);
  }
  return match[1];
}

describe('20260503000004_indexes_and_partitioned_standings_views.sql', () => {
  it('drops the two duplicate indexes backed by UNIQUE constraints', () => {
    expect(sql).toMatch(/DROP\s+INDEX\s+IF\s+EXISTS\s+public\.race_results_race_id_idx\s*;/i);
    expect(sql).toMatch(/DROP\s+INDEX\s+IF\s+EXISTS\s+public\.races_season_id_round_number_idx\s*;/i);
  });

  it('creates all seven required targeted indexes', () => {
    const requiredIndexes: Array<{ name: string; pattern: RegExp }> = [
      {
        name: 'drivers(car_id)',
        pattern: /CREATE\s+INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\w+\s+ON\s+public\.drivers\s*\(\s*car_id\s*\)\s*;/i,
      },
      {
        name: 'cars(manufacturer_id)',
        pattern: /CREATE\s+INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\w+\s+ON\s+public\.cars\s*\(\s*manufacturer_id\s*\)\s*;/i,
      },
      {
        name: 'cars(team_name)',
        pattern: /CREATE\s+INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\w+\s+ON\s+public\.cars\s*\(\s*team_name\s*\)\s*;/i,
      },
      {
        name: 'races(season_id, scheduled_date)',
        pattern:
          /CREATE\s+INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\w+\s+ON\s+public\.races\s*\(\s*season_id\s*,\s*scheduled_date\s*\)\s*;/i,
      },
      {
        name: 'races(status, scheduled_date DESC)',
        pattern:
          /CREATE\s+INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\w+\s+ON\s+public\.races\s*\(\s*status\s*,\s*scheduled_date\s+DESC\s*\)\s*;/i,
      },
      {
        name: 'race_results(race_id, finish_position)',
        pattern:
          /CREATE\s+INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\w+\s+ON\s+public\.race_results\s*\(\s*race_id\s*,\s*finish_position\s*\)\s*;/i,
      },
      {
        name: 'seasons(is_active) WHERE is_active = true',
        pattern:
          /CREATE\s+INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?\w+\s+ON\s+public\.seasons\s*\(\s*is_active\s*\)\s*WHERE\s+is_active\s*=\s*true\s*;/i,
      },
    ];

    for (const { pattern } of requiredIndexes) {
      expect(sql).toMatch(pattern);
    }
  });

  const standingsViews = [
    'v_hypercar_drivers_standings',
    'v_hypercar_manufacturers_standings',
    'v_lmgt3_teams_standings',
    'v_lmgt3_drivers_standings',
  ] as const;

  it.each(standingsViews)(
    'partitions %s by season_id, groups by season_id, and omits top-level ORDER BY total_points DESC',
    (viewName) => {
      const body = extractViewBody(viewName);

      expect(body).toMatch(/SELECT[\s\S]*\bseason_id\b/i);
      expect(body).toMatch(/GROUP\s+BY[\s\S]*\bseason_id\b/i);
      expect(body).toMatch(/RANK\s*\(\s*\)\s+OVER\s*\(\s*PARTITION\s+BY\s+(?:[a-z]+\.)?season_id\b/i);
      expect(body).not.toMatch(/ORDER\s+BY\s+total_points\s+DESC\s*$/i);
    }
  );

  it('partitions ROW_NUMBER() by season_id inside v_hypercar_manufacturers_standings for predicate pushdown', () => {
    const body = extractViewBody('v_hypercar_manufacturers_standings');
    expect(body).toMatch(
      /ROW_NUMBER\s*\(\s*\)\s+OVER\s*\(\s*PARTITION\s+BY\s+c\.season_id\s*,\s*rr\.race_id\s*,\s*m\.id\b/i
    );
  });

  it.each(standingsViews)(
    'preserves GRANT SELECT TO anon, authenticated on %s',
    (viewName) => {
      const grantPattern = new RegExp(
        `GRANT\\s+SELECT\\s+ON\\s+public\\.${viewName}\\s+TO\\s+anon\\s*,\\s*authenticated\\s*;`,
        'i'
      );
      expect(sql).toMatch(grantPattern);
    }
  );
});
