import { SEASON_2027_MOVES, SEASON_2027_DEPARTURES, get2027CarMove } from '@/data/season2027Moves';

describe('season2027Moves', () => {
  const entries = Object.values(SEASON_2027_MOVES);

  it('covers all 35 official 2027 entries (17 Hypercar, 18 LMGT3)', () => {
    expect(entries).toHaveLength(35);
    expect(entries.filter((e) => e.category === 'HYPERCAR')).toHaveLength(17);
    expect(entries.filter((e) => e.category === 'LMGT3')).toHaveLength(18);
  });

  it('excludes exited manufacturers/partnerships (Alpine, Peugeot, Racing Team Turkey)', () => {
    for (const entry of entries) {
      expect(entry.teamName).not.toMatch(/Alpine|Peugeot|Racing Team Turkey/i);
    }
    expect(SEASON_2027_DEPARTURES.join(' ')).toMatch(/Alpine/);
    expect(SEASON_2027_DEPARTURES.join(' ')).toMatch(/Peugeot/);
    expect(SEASON_2027_DEPARTURES.join(' ')).toMatch(/Racing Team Turkey/);
  });

  it('includes Ford, McLaren, TF Sport DK Engineering, TF Sport #11, Team Qatar #62, and Team WRT #84', () => {
    expect(get2027CarMove('66')?.teamName).toBe('Ford Racing');
    expect(get2027CarMove('67')?.teamName).toBe('Ford Racing');
    expect(get2027CarMove('59')?.teamName).toBe('McLaren United AS');
    expect(get2027CarMove('95')?.teamName).toBe('McLaren United AS');
    expect(get2027CarMove('4')?.teamName).toBe('TF Sport DK Engineering');
    expect(get2027CarMove('#11')?.teamName).toBe('TF Sport');
    expect(get2027CarMove('62')?.teamName).toBe('Team Qatar by Iron Lynx');
    expect(get2027CarMove('84')?.teamName).toBe('Team WRT');
    expect(get2027CarMove('84')?.summary).toMatch(/Andrew Gilbert/);
    expect(get2027CarMove('84')?.summary).toMatch(/Fran Rueda/);
  });

  it('provides at least one https source URL for every car', () => {
    for (const entry of entries) {
      expect(entry.summary.trim().length).toBeGreaterThan(10);
      expect(entry.sources.length).toBeGreaterThan(0);
      for (const source of entry.sources) {
        expect(source.url).toMatch(/^https:\/\//);
        expect(source.label.trim().length).toBeGreaterThan(3);
      }
    }
  });
});
