import { selectActiveSeason, sortActiveSeasonsNewestFirst } from '@/lib/activeSeasons';

const s2024 = { id: 'id-2024', year: 2024 };
const s2025 = { id: 'id-2025', year: 2025 };
const s2026 = { id: 'id-2026', year: 2026 };

describe('activeSeasons', () => {
  it('sorts active seasons newest first without mutating input', () => {
    const input = [s2024, s2026, s2025];
    expect(sortActiveSeasonsNewestFirst(input)).toEqual([s2026, s2025, s2024]);
    expect(input).toEqual([s2024, s2026, s2025]);
  });

  it('returns null when there are zero active seasons', () => {
    expect(selectActiveSeason([], 2026)).toBeNull();
    expect(selectActiveSeason([], null)).toBeNull();
  });

  it('returns the sole active season even if stored year points elsewhere', () => {
    expect(selectActiveSeason([s2026], 2024)).toEqual(s2026);
    expect(selectActiveSeason([s2026], null)).toEqual(s2026);
  });

  it('defaults to the newest active season when no choice is stored', () => {
    expect(selectActiveSeason([s2024, s2025, s2026], null)).toEqual(s2026);
  });

  it('honors a stored choice when that season is active', () => {
    expect(selectActiveSeason([s2024, s2025, s2026], 2024)).toEqual(s2024);
    expect(selectActiveSeason([s2024, s2025, s2026], 2025)).toEqual(s2025);
  });

  it('falls back to the newest active season when stored choice is no longer active', () => {
    expect(selectActiveSeason([s2025, s2026], 2024)).toEqual(s2026);
    expect(selectActiveSeason([s2024, s2025, s2026], 2027)).toEqual(s2026);
  });
});
