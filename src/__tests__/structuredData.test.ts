import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import SEOHead, { BASE_URL } from '@/components/SEOHead';
import {
  buildCircuitSchema,
  buildDriverSchema,
  buildManufacturersListSchema,
  buildRaceScheduleSchema,
  buildSportsEventSchema,
  buildStandingsTableSchema,
  buildTeamSchema,
  serializeJsonLd,
} from '@/lib/structuredData';
import { circuits, hypercars2026, races2026 } from '@/data/wecData';

describe('Schema.org structured data builders', () => {
  describe('buildSportsEventSchema', () => {
    it('builds valid SportsEvent schema for 2026 Le Mans with endDate and custom URL', () => {
      const leMans = races2026.find((race) => race.id === '2026-4');
      expect(leMans).toBeDefined();

      const schema = buildSportsEventSchema(leMans!, { url: '/le-mans' });

      expect(schema).toMatchObject({
        '@context': 'https://schema.org',
        '@type': 'SportsEvent',
        name: '24 Hours of Le Mans',
        startDate: '2026-06-13',
        endDate: '2026-06-14',
        sport: 'Endurance Racing',
        url: `${BASE_URL}/le-mans`,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: 'Circuit de la Sarthe',
          address: {
            '@type': 'PostalAddress',
            addressCountry: 'France',
          },
        },
      });
    });

    it('omits optional endDate and country when missing and maps postponed/cancelled statuses', () => {
      const postponed = buildSportsEventSchema({
        id: '2026-1',
        name: 'Qatar 1812 km',
        date: '2026-10-17',
        circuit: 'Lusail International Circuit',
        status: 'postponed',
      });

      expect(postponed).not.toHaveProperty('endDate');
      expect(postponed.eventStatus).toBe('https://schema.org/EventPostponed');
      expect(postponed.url).toBe(`${BASE_URL}/race/2026-1`);
      expect(postponed.location).toEqual({
        '@type': 'Place',
        name: 'Lusail International Circuit',
      });

      const cancelled = buildSportsEventSchema({
        id: 'test-cancel',
        name: 'Test Race',
        date: '2026-08-01',
        endDate: '   ',
        circuit: 'Test Circuit',
        country: null,
        status: 'cancelled',
      });

      expect(cancelled).not.toHaveProperty('endDate');
      expect(cancelled.eventStatus).toBe('https://schema.org/EventCancelled');
    });
  });

  describe('buildRaceScheduleSchema', () => {
    it('builds an ItemList covering all 8 rounds of races2026', () => {
      const schema = buildRaceScheduleSchema(races2026);
      const items = schema.itemListElement as Array<Record<string, unknown>>;

      expect(schema['@context']).toBe('https://schema.org');
      expect(schema['@type']).toBe('ItemList');
      expect(schema.url).toBe(`${BASE_URL}/schedule`);
      expect(schema.numberOfItems).toBe(8);
      expect(items).toHaveLength(8);
      expect(items[0].position).toBe(1);
      expect(items[7].position).toBe(8);

      items.forEach((entry, index) => {
        expect(entry['@type']).toBe('ListItem');
        expect(entry.position).toBe(index + 1);
        const item = entry.item as Record<string, unknown>;
        expect(item['@type']).toBe('SportsEvent');
        expect(item.name).toBe(races2026[index].name);
        expect(item.url).toBe(`${BASE_URL}/race/${races2026[index].id}`);
      });
    });
  });

  describe('buildDriverSchema', () => {
    it('builds a valid Person schema with team affiliation and birthDate', () => {
      const schema = buildDriverSchema({
        id: 'kevin-magnussen',
        name: 'Kevin Magnussen',
        nationality: 'Danish',
        dateOfBirth: '1992-10-05',
        team: 'BMW M Team WRT',
        teamId: 'bmw-15',
        description: 'Danish endurance racing driver.',
      });

      expect(schema).toEqual({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Kevin Magnussen',
        jobTitle: 'Racing Driver',
        url: `${BASE_URL}/drivers/kevin-magnussen`,
        nationality: 'Danish',
        birthDate: '1992-10-05',
        description: 'Danish endurance racing driver.',
        memberOf: {
          '@type': 'SportsTeam',
          name: 'BMW M Team WRT',
          url: `${BASE_URL}/teams/bmw-15`,
        },
      });
    });

    it('omits undefined, null, or empty optional fields', () => {
      const schema = buildDriverSchema({
        id: 'minimal-driver',
        name: 'Test Driver',
        nationality: '',
        dateOfBirth: null,
        team: undefined,
        description: '   ',
      });

      expect(schema).toEqual({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Test Driver',
        jobTitle: 'Racing Driver',
        url: `${BASE_URL}/drivers/minimal-driver`,
      });
      expect(schema).not.toHaveProperty('nationality');
      expect(schema).not.toHaveProperty('birthDate');
      expect(schema).not.toHaveProperty('memberOf');
      expect(schema).not.toHaveProperty('description');
    });
  });

  describe('buildTeamSchema', () => {
    it('builds a valid SportsTeam schema with country, description, and athlete roster', () => {
      const schema = buildTeamSchema({
        id: 'ferrari-50',
        name: 'Ferrari AF Corse',
        country: 'Italy',
        description: 'Factory Hypercar team.',
        drivers: [
          { id: 'fuoco', name: 'Antonio Fuoco' },
          { id: 'molina', name: 'Miguel Molina' },
        ],
      });

      expect(schema).toEqual({
        '@context': 'https://schema.org',
        '@type': 'SportsTeam',
        name: 'Ferrari AF Corse',
        sport: 'Endurance Racing',
        url: `${BASE_URL}/teams/ferrari-50`,
        description: 'Factory Hypercar team.',
        location: {
          '@type': 'Place',
          address: {
            '@type': 'PostalAddress',
            addressCountry: 'Italy',
          },
        },
        athlete: [
          {
            '@type': 'Person',
            name: 'Antonio Fuoco',
            url: `${BASE_URL}/drivers/fuoco`,
          },
          {
            '@type': 'Person',
            name: 'Miguel Molina',
            url: `${BASE_URL}/drivers/molina`,
          },
        ],
      });
    });

    it('omits athlete and location when absent', () => {
      const schema = buildTeamSchema({
        id: 'privateer-1',
        name: 'Privateer Racing',
        country: null,
        drivers: [],
      });

      expect(schema).not.toHaveProperty('athlete');
      expect(schema).not.toHaveProperty('location');
      expect(schema).not.toHaveProperty('description');
    });
  });

  describe('buildCircuitSchema', () => {
    it('builds a valid Place schema for Circuit de la Sarthe', () => {
      const leMansCircuit = circuits.find((c) => c.id === 'le-mans');
      expect(leMansCircuit).toBeDefined();

      const schema = buildCircuitSchema(leMansCircuit!);

      expect(schema).toEqual({
        '@context': 'https://schema.org',
        '@type': 'Place',
        name: 'Circuit de la Sarthe',
        url: `${BASE_URL}/circuit/le-mans`,
        description: leMansCircuit!.description,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Le Mans',
          addressCountry: 'France',
        },
      });
    });
  });

  describe('buildStandingsTableSchema', () => {
    it('builds a valid Table schema for championship standings', () => {
      const schema = buildStandingsTableSchema({
        name: '2026 FIA WEC Championship Standings',
        about: '2026 FIA World Endurance Championship standings',
        description: 'Hypercar drivers, manufacturers and LMGT3 standings.',
      });

      expect(schema).toEqual({
        '@context': 'https://schema.org',
        '@type': 'Table',
        name: '2026 FIA WEC Championship Standings',
        about: '2026 FIA World Endurance Championship standings',
        description: 'Hypercar drivers, manufacturers and LMGT3 standings.',
        url: `${BASE_URL}/standings`,
      });
    });
  });

  describe('buildManufacturersListSchema', () => {
    it('builds a valid ItemList schema for 2026 Hypercar manufacturers', () => {
      const uniqueManufacturers = Array.from(
        new Map(
          hypercars2026.map((car) => [car.manufacturer, { name: car.manufacturer, country: car.country }])
        ).values()
      );

      const schema = buildManufacturersListSchema(uniqueManufacturers);
      const items = schema.itemListElement as Array<Record<string, unknown>>;

      expect(schema['@context']).toBe('https://schema.org');
      expect(schema['@type']).toBe('ItemList');
      expect(schema.url).toBe(`${BASE_URL}/manufacturers`);
      expect(schema.numberOfItems).toBe(uniqueManufacturers.length);
      expect(items).toHaveLength(uniqueManufacturers.length);
      expect((items[0].item as Record<string, unknown>)['@type']).toBe('Organization');
    });
  });

  describe('serializeJsonLd XSS escaping', () => {
    it('escapes < characters as \\u003c to prevent script breakout', () => {
      const serialized = serializeJsonLd({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Test </script><script>alert(1)</script>',
      });

      expect(serialized).not.toContain('<');
      expect(serialized).toContain('\\u003c/script>\\u003cscript>alert(1)\\u003c/script>');
      expect(JSON.parse(serialized)).toEqual({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Test </script><script>alert(1)</script>',
      });
    });
  });
});

describe('SEOHead Helmet JSON-LD injection', () => {
  afterEach(() => {
    document.head
      .querySelectorAll('script[type="application/ld+json"]')
      .forEach((node) => node.remove());
  });

  it('injects a single escaped JSON-LD script into document.head and removes it on unmount', async () => {
    const schema = buildDriverSchema({
      id: 'xss-driver',
      name: 'Driver </script><script>alert("xss")</script>',
    });

    const { unmount } = render(
      React.createElement(
        HelmetProvider,
        null,
        React.createElement(SEOHead, {
          title: 'Driver Profile',
          url: '/drivers/xss-driver',
          jsonLd: schema,
        })
      )
    );

    await waitFor(() => {
      const scripts = document.head.querySelectorAll('script[type="application/ld+json"]');
      expect(scripts).toHaveLength(1);
    });

    const script = document.head.querySelector('script[type="application/ld+json"]');
    expect(script?.textContent).not.toContain('</script>');
    expect(script?.textContent).toContain('\\u003c/script>');
    expect(JSON.parse(script?.textContent || '')).toEqual(schema);

    unmount();

    await waitFor(() => {
      const remaining = document.head.querySelectorAll('script[type="application/ld+json"]');
      expect(remaining).toHaveLength(0);
    });
  });

  it('supports an array of JSON-LD objects and replaces scripts cleanly on route change', async () => {
    const firstSchemas = [
      buildStandingsTableSchema({
        name: 'Standings Table',
        about: 'WEC Standings',
      }),
      buildCircuitSchema({
        id: 'le-mans',
        name: 'Circuit de la Sarthe',
      }),
    ];

    const secondSchema = buildSportsEventSchema({
      id: '2026-4',
      name: '24 Hours of Le Mans',
      date: '2026-06-13',
      endDate: '2026-06-14',
      circuit: 'Circuit de la Sarthe',
      country: 'France',
    });

    const { rerender } = render(
      React.createElement(
        HelmetProvider,
        null,
        React.createElement(SEOHead, {
          title: 'Standings',
          url: '/standings',
          jsonLd: firstSchemas,
        })
      )
    );

    await waitFor(() => {
      const scripts = document.head.querySelectorAll('script[type="application/ld+json"]');
      expect(scripts).toHaveLength(2);
    });

    rerender(
      React.createElement(
        HelmetProvider,
        null,
        React.createElement(SEOHead, {
          title: '24 Hours of Le Mans',
          url: '/race/2026-4',
          jsonLd: secondSchema,
        })
      )
    );

    await waitFor(() => {
      const scripts = document.head.querySelectorAll('script[type="application/ld+json"]');
      expect(scripts).toHaveLength(1);
      expect(JSON.parse(scripts[0].textContent || '')).toEqual(secondSchema);
    });
  });
});
