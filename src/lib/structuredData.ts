import { BASE_URL } from '@/components/SEOHead';

export type JsonLdObject = Record<string, unknown>;

export interface RaceSchemaInput {
  id: string;
  name: string;
  date: string;
  endDate?: string | null;
  circuit: string;
  country?: string | null;
  status?: string | null;
}

export interface DriverSchemaInput {
  id: string;
  name: string;
  nationality?: string | null;
  dateOfBirth?: string | null;
  team?: string | null;
  teamId?: string | null;
  description?: string | null;
  url?: string;
}

export interface TeamDriverSchemaInput {
  id?: string | null;
  name: string;
}

export interface TeamSchemaInput {
  id: string;
  name: string;
  country?: string | null;
  description?: string | null;
  drivers?: TeamDriverSchemaInput[];
  url?: string;
}

export interface CircuitSchemaInput {
  id: string;
  name: string;
  location?: string | null;
  country?: string | null;
  description?: string | null;
  url?: string;
}

export interface StandingsTableSchemaInput {
  name: string;
  about: string;
  description?: string | null;
  url?: string;
}

export interface ManufacturerSchemaInput {
  name: string;
  country?: string | null;
  url?: string;
}

function cleanString(value?: string | null): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${BASE_URL}${normalizedPath}`;
}

function mapEventStatus(status?: string | null): string {
  switch (status?.toLowerCase()) {
    case 'cancelled':
      return 'https://schema.org/EventCancelled';
    case 'postponed':
      return 'https://schema.org/EventPostponed';
    default:
      return 'https://schema.org/EventScheduled';
  }
}

export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function buildSportsEventNode(
  race: RaceSchemaInput,
  options?: { url?: string; includeContext?: boolean }
): JsonLdObject {
  const endDate = cleanString(race.endDate);
  const country = cleanString(race.country);

  const location: JsonLdObject = {
    '@type': 'Place',
    name: race.circuit,
  };

  if (country) {
    location.address = {
      '@type': 'PostalAddress',
      addressCountry: country,
    };
  }

  const schema: JsonLdObject = {};
  if (options?.includeContext !== false) {
    schema['@context'] = 'https://schema.org';
  }

  schema['@type'] = 'SportsEvent';
  schema.name = race.name;
  schema.startDate = race.date;

  if (endDate) {
    schema.endDate = endDate;
  }

  schema.location = location;
  schema.sport = 'Endurance Racing';
  schema.organizer = {
    '@type': 'Organization',
    name: 'FIA World Endurance Championship',
    url: 'https://www.fiawec.com',
  };
  schema.url = toAbsoluteUrl(options?.url ?? `/race/${race.id}`);
  schema.eventStatus = mapEventStatus(race.status);
  schema.eventAttendanceMode = 'https://schema.org/OfflineEventAttendanceMode';

  return schema;
}

export function buildSportsEventSchema(
  race: RaceSchemaInput,
  options?: { url?: string }
): JsonLdObject {
  return buildSportsEventNode(race, { url: options?.url, includeContext: true });
}

export function buildRaceScheduleSchema(
  races: RaceSchemaInput[],
  options?: { name?: string; url?: string }
): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: options?.name ?? '2026 FIA World Endurance Championship Calendar',
    url: toAbsoluteUrl(options?.url ?? '/schedule'),
    numberOfItems: races.length,
    itemListElement: races.map((race, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: buildSportsEventNode(race, { includeContext: false }),
    })),
  };
}

export function buildDriverSchema(driver: DriverSchemaInput): JsonLdObject {
  const nationality = cleanString(driver.nationality);
  const birthDate = cleanString(driver.dateOfBirth);
  const description = cleanString(driver.description);
  const teamName = cleanString(driver.team);
  const teamId = cleanString(driver.teamId);

  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: driver.name,
    jobTitle: 'Racing Driver',
    url: toAbsoluteUrl(driver.url ?? `/drivers/${driver.id}`),
  };

  if (nationality) {
    schema.nationality = nationality;
  }

  if (birthDate) {
    schema.birthDate = birthDate;
  }

  if (description) {
    schema.description = description;
  }

  if (teamName) {
    const memberOf: JsonLdObject = {
      '@type': 'SportsTeam',
      name: teamName,
    };
    if (teamId) {
      memberOf.url = toAbsoluteUrl(`/teams/${teamId}`);
    }
    schema.memberOf = memberOf;
  }

  return schema;
}

export function buildTeamSchema(team: TeamSchemaInput): JsonLdObject {
  const description = cleanString(team.description);
  const country = cleanString(team.country);
  const athletes = (team.drivers ?? [])
    .map((driver) => {
      const name = cleanString(driver.name);
      if (!name) return null;
      const athlete: JsonLdObject = {
        '@type': 'Person',
        name,
      };
      const id = cleanString(driver.id);
      if (id) {
        athlete.url = toAbsoluteUrl(`/drivers/${id}`);
      }
      return athlete;
    })
    .filter((item): item is JsonLdObject => item !== null);

  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'SportsTeam',
    name: team.name,
    sport: 'Endurance Racing',
    url: toAbsoluteUrl(team.url ?? `/teams/${team.id}`),
  };

  if (description) {
    schema.description = description;
  }

  if (country) {
    schema.location = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressCountry: country,
      },
    };
  }

  if (athletes.length > 0) {
    schema.athlete = athletes;
  }

  return schema;
}

export function buildCircuitSchema(circuit: CircuitSchemaInput): JsonLdObject {
  const locality = cleanString(circuit.location);
  const country = cleanString(circuit.country);
  const description = cleanString(circuit.description);

  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: circuit.name,
    url: toAbsoluteUrl(circuit.url ?? `/circuit/${circuit.id}`),
  };

  if (description) {
    schema.description = description;
  }

  if (locality || country) {
    const address: JsonLdObject = {
      '@type': 'PostalAddress',
    };
    if (locality) {
      address.addressLocality = locality;
    }
    if (country) {
      address.addressCountry = country;
    }
    schema.address = address;
  }

  return schema;
}

export function buildStandingsTableSchema(input: StandingsTableSchemaInput): JsonLdObject {
  const description = cleanString(input.description);

  const schema: JsonLdObject = {
    '@context': 'https://schema.org',
    '@type': 'Table',
    name: input.name,
    about: input.about,
    url: toAbsoluteUrl(input.url ?? '/standings'),
  };

  if (description) {
    schema.description = description;
  }

  return schema;
}

export function buildManufacturersListSchema(
  manufacturers: ManufacturerSchemaInput[],
  options?: { name?: string; url?: string }
): JsonLdObject {
  const validItems = manufacturers
    .map((manufacturer) => {
      const name = cleanString(manufacturer.name);
      if (!name) return null;
      const org: JsonLdObject = {
        '@type': 'Organization',
        name,
      };
      const country = cleanString(manufacturer.country);
      if (country) {
        org.location = {
          '@type': 'Place',
          address: {
            '@type': 'PostalAddress',
            addressCountry: country,
          },
        };
      }
      const url = cleanString(manufacturer.url);
      if (url) {
        org.url = toAbsoluteUrl(url);
      }
      return org;
    })
    .filter((item): item is JsonLdObject => item !== null);

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: options?.name ?? '2026 FIA WEC Hypercar Manufacturers',
    url: toAbsoluteUrl(options?.url ?? '/manufacturers'),
    numberOfItems: validItems.length,
    itemListElement: validItems.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item,
    })),
  };
}
