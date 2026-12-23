import { lmgt3Teams2026, teams2025 } from '@/data/wecData';
import { resolveTeamHrefByCarNumber, resolveTeamHrefByLabel } from '@/lib/teamLookup';

describe('teamLookup', () => {
  it('resolves LMGT3 car numbers to real team profile routes', () => {
    expect(resolveTeamHrefByCarNumber('33', lmgt3Teams2026, 'TF Sport')).toBe('/teams/tf-sport-33');
    expect(resolveTeamHrefByCarNumber('#92', lmgt3Teams2026)).toBe('/teams/the-bend-manthey-92');
    expect(resolveTeamHrefByCarNumber('69', lmgt3Teams2026)).toBe('/teams/team-wrt-69');
  });

  it('falls back to /standings for unknown car numbers', () => {
    expect(resolveTeamHrefByCarNumber('999', lmgt3Teams2026)).toBe('/standings');
    expect(resolveTeamHrefByCarNumber('', lmgt3Teams2026)).toBe('/standings');
    expect(resolveTeamHrefByCarNumber(null, lmgt3Teams2026)).toBe('/standings');
  });

  it('resolves StandingsWidget 2025 driver crew labels to team routes or /standings', () => {
    expect(resolveTeamHrefByLabel('Ferrari AF Corse #51', teams2025)).toBe('/teams/ferrari-51-2025');
    expect(resolveTeamHrefByLabel('Ferrari AF Corse #50', teams2025)).toBe('/teams/ferrari-50-2025');
    // #83 has no entry in teams2025, so it must fall back cleanly instead of 404ing
    expect(resolveTeamHrefByLabel('AF Corse #83', teams2025)).toBe('/standings');
    expect(resolveTeamHrefByLabel(undefined, teams2025)).toBe('/standings');
  });
});
