import { render, screen, within } from '@testing-library/react';
import { StandingsTable, StandingsTableRow } from '@/components/StandingsTable';
import { CHAMPIONSHIPS } from '@/lib/constants';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

const sampleRows: StandingsTableRow[] = [
  {
    id: '51',
    position: 1,
    name: 'Pier Guidi / Calado / Giovinazzi',
    subtitle: 'Ferrari AF Corse #51',
    points: 133,
    href: '/drivers/51',
  },
  {
    id: '83',
    position: 2,
    name: 'Kubica / Hanson / Ye',
    subtitle: 'AF Corse #83',
    points: 75,
    href: '/drivers/83',
  },
  {
    id: '50',
    position: 3,
    name: 'Fuoco / Molina / Nielsen',
    subtitle: 'Ferrari AF Corse #50',
    points: 60,
    href: '/drivers/50',
  },
  {
    id: '8',
    position: 4,
    name: 'Buemi / Hartley / Hirakawa',
    subtitle: 'Toyota Gazoo Racing #8',
    points: 45,
    href: '/drivers/8',
  },
];

describe('StandingsTable', () => {
  it('renders a semantic table with caption, scoped column headers, and tbody', () => {
    render(
      <StandingsTable
        caption={`2026 ${CHAMPIONSHIPS.HYPERCAR_DRIVERS}`}
        entrantLabel="Driver"
        rows={sampleRows}
      />
    );

    const table = screen.getByRole('table', {
      name: `2026 ${CHAMPIONSHIPS.HYPERCAR_DRIVERS}`,
    });
    expect(table).toBeInTheDocument();

    const caption = table.querySelector('caption');
    expect(caption).toHaveTextContent(`2026 ${CHAMPIONSHIPS.HYPERCAR_DRIVERS}`);

    const colHeaders = table.querySelectorAll('thead th[scope="col"]');
    expect(colHeaders).toHaveLength(3);
    expect(colHeaders[0]).toHaveTextContent('Position');
    expect(colHeaders[1]).toHaveTextContent('Driver');
    expect(colHeaders[2]).toHaveTextContent('Points');

    const bodyRows = table.querySelectorAll('tbody tr');
    expect(bodyRows).toHaveLength(4);
  });

  it('exposes sr-only rank labels and hides medal SVGs for positions 1 to 3', () => {
    render(
      <StandingsTable
        caption={`2025 ${CHAMPIONSHIPS.HYPERCAR_DRIVERS}`}
        entrantLabel="Driver"
        rows={sampleRows}
      />
    );

    const rows = screen.getAllByRole('row').slice(1); // skip header row

    expect(within(rows[0]).getByText('1st place')).toHaveClass('sr-only');
    expect(rows[0].querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    expect(within(rows[1]).getByText('2nd place')).toHaveClass('sr-only');
    expect(rows[1].querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    expect(within(rows[2]).getByText('3rd place')).toHaveClass('sr-only');
    expect(rows[2].querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    expect(within(rows[3]).getByText('4')).toBeInTheDocument();
    expect(rows[3].querySelector('svg')).toBeNull();
  });

  it('places navigation links inside table cells instead of wrapping table rows', () => {
    render(
      <StandingsTable
        caption={`2026 ${CHAMPIONSHIPS.HYPERCAR_TEAMS}`}
        entrantLabel="Entry"
        rows={sampleRows}
      />
    );

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(4);
    links.forEach((link) => {
      expect(link.closest('td')).not.toBeNull();
      expect(link.querySelector('tr')).toBeNull();
    });
  });
});
