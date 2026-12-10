import { fetchTeamDrivers } from '@/lib/teamDrivers';

type MockSupabase = {
  from: jest.Mock;
};

let mockSupabase: MockSupabase | null = null;

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockSupabase;
  },
}));

describe('fetchTeamDrivers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSupabase = null;
  });

  it('returns an empty array when supabase is null', async () => {
    mockSupabase = null;

    const result = await fetchTeamDrivers('Ferrari AF Corse');
    expect(result).toEqual([]);
  });

  it('returns an empty array when teamName is empty', async () => {
    const fromMock = jest.fn();
    mockSupabase = { from: fromMock };

    expect(await fetchTeamDrivers('')).toEqual([]);
    expect(await fetchTeamDrivers('   ')).toEqual([]);
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('selects only valid drivers columns and enriches rows from driver_profiles by full_name', async () => {
    const driversEq = jest.fn().mockResolvedValue({
      data: [
        {
          full_name: 'Antonio Fuoco',
          cars: { team_name: 'Ferrari AF Corse', car_number: '50' },
        },
        {
          full_name: 'Miguel Molina',
          cars: { team_name: 'Ferrari AF Corse', car_number: '50' },
        },
      ],
      error: null,
    });
    const driversSelect = jest.fn().mockReturnValue({ eq: driversEq });

    const profilesIn = jest.fn().mockResolvedValue({
      data: [
        {
          full_name: 'Antonio Fuoco',
          nationality: 'Italy',
          nationality_code: 'IT',
        },
      ],
      error: null,
    });
    const profilesSelect = jest.fn().mockReturnValue({ in: profilesIn });

    const fromMock = jest.fn((table: string) => {
      if (table === 'drivers') {
        return { select: driversSelect };
      }
      if (table === 'driver_profiles') {
        return { select: profilesSelect };
      }
      throw new Error(`Unexpected table: ${table}`);
    });
    mockSupabase = { from: fromMock };

    const result = await fetchTeamDrivers('Ferrari AF Corse');

    expect(fromMock).toHaveBeenNthCalledWith(1, 'drivers');
    expect(driversSelect).toHaveBeenCalledWith('full_name, cars!inner(team_name, car_number)');
    expect(driversSelect.mock.calls[0][0]).not.toContain('nationality');
    expect(driversEq).toHaveBeenCalledWith('cars.team_name', 'Ferrari AF Corse');

    expect(fromMock).toHaveBeenNthCalledWith(2, 'driver_profiles');
    expect(profilesSelect).toHaveBeenCalledWith('full_name, nationality, nationality_code');
    expect(profilesIn).toHaveBeenCalledWith('full_name', ['Antonio Fuoco', 'Miguel Molina']);

    expect(result).toEqual([
      {
        full_name: 'Antonio Fuoco',
        cars: { team_name: 'Ferrari AF Corse', car_number: '50' },
        nationality: 'Italy',
        nationality_code: 'IT',
      },
      {
        full_name: 'Miguel Molina',
        cars: { team_name: 'Ferrari AF Corse', car_number: '50' },
        nationality: null,
        nationality_code: null,
      },
    ]);
  });

  it('falls back gracefully when driver_profiles returns empty rows', async () => {
    const driversEq = jest.fn().mockResolvedValue({
      data: [
        {
          full_name: 'Sébastien Buemi',
          cars: { team_name: 'Toyota Gazoo Racing', car_number: '8' },
        },
      ],
      error: null,
    });
    const driversSelect = jest.fn().mockReturnValue({ eq: driversEq });

    const profilesIn = jest.fn().mockResolvedValue({
      data: [],
      error: null,
    });
    const profilesSelect = jest.fn().mockReturnValue({ in: profilesIn });

    mockSupabase = {
      from: jest.fn((table: string) =>
        table === 'drivers' ? { select: driversSelect } : { select: profilesSelect },
      ),
    };

    const result = await fetchTeamDrivers('Toyota Gazoo Racing');

    expect(result).toEqual([
      {
        full_name: 'Sébastien Buemi',
        cars: { team_name: 'Toyota Gazoo Racing', car_number: '8' },
        nationality: null,
        nationality_code: null,
      },
    ]);
  });

  it('treats driver_profiles errors as non-fatal and still returns drivers', async () => {
    const driversEq = jest.fn().mockResolvedValue({
      data: [
        {
          full_name: 'Kamui Kobayashi',
          cars: { team_name: 'Toyota Gazoo Racing', car_number: '7' },
        },
      ],
      error: null,
    });
    const driversSelect = jest.fn().mockReturnValue({ eq: driversEq });

    const profilesIn = jest.fn().mockResolvedValue({
      data: null,
      error: { code: '42501', message: 'permission denied for table driver_profiles' },
    });
    const profilesSelect = jest.fn().mockReturnValue({ in: profilesIn });

    mockSupabase = {
      from: jest.fn((table: string) =>
        table === 'drivers' ? { select: driversSelect } : { select: profilesSelect },
      ),
    };

    const result = await fetchTeamDrivers('Toyota Gazoo Racing');

    expect(result).toEqual([
      {
        full_name: 'Kamui Kobayashi',
        cars: { team_name: 'Toyota Gazoo Racing', car_number: '7' },
        nationality: null,
        nationality_code: null,
      },
    ]);
  });

  it('treats rejected driver_profiles queries as non-fatal', async () => {
    const driversEq = jest.fn().mockResolvedValue({
      data: [
        {
          full_name: 'Mike Conway',
          cars: { team_name: 'Toyota Gazoo Racing', car_number: '7' },
        },
      ],
      error: null,
    });
    const driversSelect = jest.fn().mockReturnValue({ eq: driversEq });

    const profilesIn = jest.fn().mockRejectedValue(new Error('Network error'));
    const profilesSelect = jest.fn().mockReturnValue({ in: profilesIn });

    mockSupabase = {
      from: jest.fn((table: string) =>
        table === 'drivers' ? { select: driversSelect } : { select: profilesSelect },
      ),
    };

    const result = await fetchTeamDrivers('Toyota Gazoo Racing');

    expect(result).toEqual([
      {
        full_name: 'Mike Conway',
        cars: { team_name: 'Toyota Gazoo Racing', car_number: '7' },
        nationality: null,
        nationality_code: null,
      },
    ]);
  });

  it('returns an empty array without querying driver_profiles on PGRST116 from drivers', async () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const driversEq = jest.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' },
    });
    const driversSelect = jest.fn().mockReturnValue({ eq: driversEq });

    const fromMock = jest.fn().mockReturnValue({ select: driversSelect });
    mockSupabase = { from: fromMock };

    const result = await fetchTeamDrivers('Unknown Team');

    expect(result).toEqual([]);
    expect(fromMock).toHaveBeenCalledTimes(1);
    expect(fromMock).toHaveBeenCalledWith('drivers');
    consoleSpy.mockRestore();
  });

  it('propagates non-PGRST116 errors from drivers', async () => {
    const dbError = { code: '42703', message: 'column drivers.nationality does not exist' };
    const driversEq = jest.fn().mockResolvedValue({
      data: null,
      error: dbError,
    });
    const driversSelect = jest.fn().mockReturnValue({ eq: driversEq });

    const fromMock = jest.fn().mockReturnValue({ select: driversSelect });
    mockSupabase = { from: fromMock };

    await expect(fetchTeamDrivers('Ferrari AF Corse')).rejects.toEqual(dbError);
    expect(fromMock).toHaveBeenCalledTimes(1);
    expect(fromMock).toHaveBeenCalledWith('drivers');
  });
});
