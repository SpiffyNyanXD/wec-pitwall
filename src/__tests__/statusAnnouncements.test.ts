import {
  formatCircuitRaceStatus,
  formatDriverComparisonAnnouncement,
  formatDriverProfileStatus,
  formatScheduleStatus,
  formatSeasonAnnouncement,
} from '@/lib/statusAnnouncements';

describe('formatSeasonAnnouncement', () => {
  it('formats an in-progress season summary', () => {
    expect(formatSeasonAnnouncement(2026, 2, 8, 'in-progress')).toBe(
      'Showing 2026 FIA World Endurance Championship standings. 2 of 8 rounds completed. Season in progress.'
    );
  });

  it('formats a completed season summary', () => {
    expect(formatSeasonAnnouncement(2025, 8, 8, 'completed')).toBe(
      'Showing 2025 FIA World Endurance Championship standings. 8 of 8 rounds completed. Season completed.'
    );
  });

  it('uses singular round label when totalRounds is 1', () => {
    expect(formatSeasonAnnouncement(2027, 0, 1, 'upcoming')).toBe(
      'Showing 2027 FIA World Endurance Championship standings. 0 of 1 round completed. Season upcoming.'
    );
  });
});

describe('formatDriverComparisonAnnouncement', () => {
  it('announces both drivers when a pair is selected', () => {
    expect(formatDriverComparisonAnnouncement('Antonio Fuoco', 'Sébastien Buemi')).toBe(
      'Comparing Antonio Fuoco and Sébastien Buemi 2025 season stats.'
    );
  });

  it('announces a single driver selection when only one driver is chosen', () => {
    expect(formatDriverComparisonAnnouncement('Antonio Fuoco', undefined)).toBe(
      'Selected Antonio Fuoco. Select a second driver to compare 2025 season stats.'
    );
    expect(formatDriverComparisonAnnouncement('', 'Sébastien Buemi')).toBe(
      'Selected Sébastien Buemi. Select a second driver to compare 2025 season stats.'
    );
  });

  it('announces the empty prompt when no drivers are selected', () => {
    expect(formatDriverComparisonAnnouncement()).toBe(
      'Select two drivers to compare their 2025 season stats.'
    );
  });
});

describe('formatScheduleStatus', () => {
  it('formats loading, error, and empty states', () => {
    expect(formatScheduleStatus('loading')).toBe('Loading 2026 race schedule...');
    expect(formatScheduleStatus('error', 'Network error')).toBe('Error loading races: Network error');
    expect(formatScheduleStatus('error')).toBe('Error loading 2026 race schedule.');
    expect(formatScheduleStatus('empty')).toBe('No 2026 races available at this time.');
  });
});

describe('formatDriverProfileStatus', () => {
  it('formats loading and unavailable profile messages', () => {
    expect(formatDriverProfileStatus('James Calado', 'loading')).toBe(
      'Loading career profile for James Calado...'
    );
    expect(formatDriverProfileStatus('James Calado', 'unavailable')).toBe(
      'Extended profile for James Calado is coming soon.'
    );
    expect(formatDriverProfileStatus('   ', 'loading')).toBe(
      'Loading career profile for driver...'
    );
  });
});

describe('formatCircuitRaceStatus', () => {
  it('formats loading, error, loaded, and unavailable circuit race messages', () => {
    expect(formatCircuitRaceStatus('Circuit de la Sarthe', 'loading')).toBe(
      'Loading 2026 race information for Circuit de la Sarthe...'
    );
    expect(formatCircuitRaceStatus('Circuit de la Sarthe', 'error')).toBe(
      'Unable to load 2026 race information for Circuit de la Sarthe.'
    );
    expect(
      formatCircuitRaceStatus('Circuit de la Sarthe', 'loaded', '24 Hours of Le Mans')
    ).toBe('2026 WEC race at Circuit de la Sarthe: 24 Hours of Le Mans.');
    expect(formatCircuitRaceStatus('Circuit de la Sarthe', 'loaded')).toBe(
      '2026 WEC race information loaded for Circuit de la Sarthe.'
    );
    expect(formatCircuitRaceStatus('Circuit de la Sarthe', 'unavailable')).toBe(
      'Race information not available yet.'
    );
  });
});
