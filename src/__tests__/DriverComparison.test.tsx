import { render, screen, fireEvent } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import DriverComparison from '@/pages/DriverComparison';
import { drivers2025 } from '@/data/wecData';

jest.mock('@/components/Header', () => () => <header data-testid="mock-header" />);
jest.mock('@/components/AuthGate', () => ({
  AuthGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('DriverComparison', () => {
  it('renders a semantic comparison table with caption, headers associations, and accessible leader text', () => {
    render(
      <HelmetProvider>
        <DriverComparison />
      </HelmetProvider>
    );

    const selects = screen.getAllByRole('combobox');
    expect(selects).toHaveLength(2);

    const firstDriver = drivers2025[0];
    const secondDriver = drivers2025.find((d) => d.id !== firstDriver.id && d.points !== firstDriver.points) || drivers2025[1];

    fireEvent.change(selects[0], { target: { value: firstDriver.id } });
    fireEvent.change(selects[1], { target: { value: secondDriver.id } });

    const table = screen.getByRole('table', {
      name: new RegExp(`${firstDriver.name}.*${secondDriver.name}`),
    });
    expect(table).toBeInTheDocument();

    const driver1Header = table.querySelector('thead th#compare-driver-1[scope="col"]');
    const driver2Header = table.querySelector('thead th#compare-driver-2[scope="col"]');
    expect(driver1Header).toHaveTextContent(firstDriver.name);
    expect(driver2Header).toHaveTextContent(secondDriver.name);

    const metricKeys = ['points', 'wins', 'poles', 'podiums', 'fastestLaps', 'class'];
    metricKeys.forEach((key) => {
      const rowHeader = table.querySelector(`tbody th#compare-metric-${key}[scope="row"]`);
      expect(rowHeader).not.toBeNull();

      const leftCell = table.querySelector(`tbody td[headers="compare-driver-1 compare-metric-${key}"]`);
      const rightCell = table.querySelector(`tbody td[headers="compare-driver-2 compare-metric-${key}"]`);
      expect(leftCell).not.toBeNull();
      expect(rightCell).not.toBeNull();
    });

    // Decorative triangles are hidden from screen readers and paired with sr-only leader text
    const triangles = Array.from(table.querySelectorAll('span')).filter((el) => el.textContent === '▲');
    expect(triangles.length).toBeGreaterThan(0);
    triangles.forEach((triangle) => {
      expect(triangle).toHaveAttribute('aria-hidden', 'true');
    });

    const srLeaderLabels = Array.from(table.querySelectorAll('.sr-only')).filter((el) =>
      el.textContent?.includes('leads')
    );
    expect(srLeaderLabels.length).toBe(triangles.length);
  });
});
