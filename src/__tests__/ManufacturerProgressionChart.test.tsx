import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ManufacturerProgressionChart from '@/components/charts/ManufacturerProgressionChart';

jest.mock('recharts', () => {
  const actual = jest.requireActual('recharts');
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement }) =>
      mockReact.cloneElement(children, { width: 800, height: 340 }),
  };
});

describe('ManufacturerProgressionChart accessibility', () => {
  const seasons = [
    {
      season: '2025',
      expectedLeader: 'Ferrari',
      expectedPoints: '236',
      expectedRounds: '8 rounds',
      expectedFinalRound: 'R8 Bahrain',
      expectedNormalizedRound: 'R4 Le Mans',
      expectedManufacturers: [
        'Ferrari',
        'Toyota',
        'Porsche',
        'Alpine',
        'BMW',
        'Cadillac',
        'Peugeot',
        'Aston Martin',
      ],
    },
    {
      season: '2024',
      expectedLeader: 'Toyota',
      expectedPoints: '190',
      expectedRounds: '8 rounds',
      expectedFinalRound: 'R8 Bahrain',
      expectedNormalizedRound: 'R4 Le Mans',
      expectedManufacturers: [
        'Toyota',
        'Porsche',
        'Ferrari',
        'Alpine',
        'BMW',
        'Peugeot',
        'Cadillac',
        'Lamborghini',
      ],
    },
    {
      season: '2026',
      expectedLeader: 'Toyota',
      expectedPoints: '50',
      expectedRounds: '2 rounds',
      expectedFinalRound: 'R2 Spa',
      expectedNormalizedRound: 'R1 Imola',
      expectedManufacturers: [
        'Toyota',
        'Ferrari',
        'BMW',
        'Aston Martin',
        'Alpine',
        'Cadillac',
        'Peugeot',
        'Genesis',
      ],
    },
  ];

  test.each(seasons)(
    'renders accessible ARIA chart label, summary, distinct dash patterns, and semantic table for $season',
    ({
      season,
      expectedLeader,
      expectedPoints,
      expectedRounds,
      expectedFinalRound,
      expectedNormalizedRound,
      expectedManufacturers,
    }) => {
      const { container } = render(<ManufacturerProgressionChart season={season} />);

      const chartImg = screen.getByRole('img', {
        name: new RegExp(`Manufacturers Championship ${season}`, 'i'),
      });
      expect(chartImg).toBeInTheDocument();

      const describedById = chartImg.getAttribute('aria-describedby');
      expect(describedById).toBeTruthy();

      const summaryEl = container.querySelector(`#${CSS.escape(describedById!)}`);
      expect(summaryEl).not.toBeNull();
      expect(summaryEl?.textContent).toContain(expectedLeader);
      expect(summaryEl?.textContent).toContain(expectedPoints);
      expect(summaryEl?.textContent).toContain(expectedRounds);
      expect(summaryEl?.textContent).toContain(expectedFinalRound);
      expect(summaryEl?.textContent).not.toContain('\n');

      // Decorative Recharts SVG wrapper should be hidden from assistive tech
      const hiddenWrapper = chartImg.querySelector('[aria-hidden="true"]');
      expect(hiddenWrapper).not.toBeNull();

      // Verify distinct strokeDasharray patterns and distinct colors across all rendered series
      const legendLines = Array.from(
        chartImg.querySelectorAll('svg[viewBox="0 0 28 14"] > line')
      );
      expect(legendLines).toHaveLength(expectedManufacturers.length);

      const dashPatterns = legendLines.map(
        (line) => line.getAttribute('stroke-dasharray') ?? 'solid'
      );
      expect(new Set(dashPatterns).size).toBe(expectedManufacturers.length);

      const strokeColors = legendLines.map((line) => line.getAttribute('stroke'));
      expect(new Set(strokeColors).size).toBe(expectedManufacturers.length);

      // Single semantic table accessible to screen readers (visually sr-only in chart mode)
      const tables = screen.getAllByRole('table');
      expect(tables).toHaveLength(1);
      const table = tables[0];

      expect(table.querySelector('caption')?.textContent).toContain(season);

      const colHeaders = Array.from(table.querySelectorAll('th[scope="col"]'));
      expect(colHeaders.some((th) => th.textContent === 'Manufacturer')).toBe(true);
      expect(colHeaders.some((th) => th.textContent === expectedNormalizedRound)).toBe(true);
      expect(colHeaders.every((th) => !th.textContent?.includes('\n'))).toBe(true);

      const rowHeaders = Array.from(table.querySelectorAll('th[scope="row"]')).map((th) =>
        th.textContent?.trim()
      );
      for (const manufacturer of expectedManufacturers) {
        expect(rowHeaders).toContain(manufacturer);
      }
    }
  );

  it('toggles between chart view and visible data table via keyboard', async () => {
    const user = userEvent.setup();
    render(<ManufacturerProgressionChart season="2025" />);

    const toggleButton = screen.getByRole('button', { name: /view data table/i });
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');

    const controlsId = toggleButton.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();

    const tablePanel = document.getElementById(controlsId!);
    expect(tablePanel).not.toBeNull();
    expect(tablePanel).toHaveClass('sr-only');

    // Focus and toggle with Enter
    toggleButton.focus();
    expect(toggleButton).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(toggleButton).toHaveAttribute('aria-pressed', 'true');
    expect(toggleButton).toHaveAccessibleName(/view chart/i);
    expect(tablePanel).not.toHaveClass('sr-only');
    expect(
      screen.queryByRole('img', { name: /Manufacturers Championship 2025/i })
    ).not.toBeInTheDocument();

    // Verify table data is rendered with exact final points
    const table = screen.getByRole('table');
    const ferrariRow = within(table).getByRole('row', { name: /Ferrari/i });
    expect(within(ferrariRow).getByText('236')).toBeInTheDocument();

    // Toggle back with Space
    await user.keyboard(' ');
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');
    expect(toggleButton).toHaveAccessibleName(/view data table/i);
    expect(tablePanel).toHaveClass('sr-only');
    expect(
      screen.getByRole('img', { name: /Manufacturers Championship 2025/i })
    ).toBeInTheDocument();
  });
});
