import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('react-router-dom', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { TextEncoder, TextDecoder } = require('util');
  if (typeof global.TextEncoder === 'undefined') {
    Object.assign(global, { TextEncoder, TextDecoder });
  }
  return jest.requireActual('react-router-dom');
});

import { SearchInput } from '@/components/ui/search-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Drivers from '@/pages/Drivers';
import Teams from '@/pages/Teams';
import Circuits from '@/pages/Circuits';
import Standings from '@/pages/Standings';
import DriverComparison from '@/pages/DriverComparison';
import { drivers2025 } from '@/data/wecData';

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

jest.mock('@/hooks/useDriverProfile', () => ({
  useDriverProfile: () => ({ data: null, isLoading: false }),
}));

jest.mock('@/hooks/useTeamProfile', () => ({
  useTeamProfile: () => ({ data: null, isLoading: false }),
}));

jest.mock('@/hooks/useWecData', () => ({
  useHypercarDriversStandings: () => ({ data: [], isLoading: false, error: null }),
  useHypercarManufacturersStandings: () => ({ data: [], isLoading: false, error: null }),
  useLmgt3DriversStandings: () => ({ data: [], isLoading: false, error: null }),
  useLmgt3TeamsStandings: () => ({ data: [], isLoading: false, error: null }),
}));

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  if (typeof global.ResizeObserver === 'undefined') {
    global.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

const renderWithProviders = (ui: React.ReactElement, initialEntries = ['/']) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
};

describe('SearchInput', () => {
  it('links label to input via useId, hides icons from AT, and restores focus on clear', async () => {
    const user = userEvent.setup();

    const Wrapper = () => {
      const [value, setValue] = React.useState('');
      return (
        <SearchInput
          label="Search drivers"
          clearLabel="Clear driver search"
          placeholder="Search drivers..."
          value={value}
          onChange={setValue}
        />
      );
    };

    const { container } = render(<Wrapper />);

    const input = screen.getByRole('textbox', { name: 'Search drivers' });
    const label = screen.getByText('Search drivers');
    expect(label).toHaveClass('sr-only');
    expect(label).toHaveAttribute('for', input.id);

    // Decorative search icon is hidden from assistive technology
    const svgsBefore = container.querySelectorAll('svg');
    expect(svgsBefore.length).toBeGreaterThanOrEqual(1);
    svgsBefore.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'));

    // Clear button does not render when empty
    expect(screen.queryByRole('button', { name: 'Clear driver search' })).not.toBeInTheDocument();

    await user.type(input, 'Ferrari');
    expect(input).toHaveValue('Ferrari');

    const clearButton = screen.getByRole('button', { name: 'Clear driver search' });
    expect(clearButton).toHaveAttribute('type', 'button');
    const clearIcon = clearButton.querySelector('svg');
    expect(clearIcon).toHaveAttribute('aria-hidden', 'true');

    await user.click(clearButton);
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('renders a visible label when showLabel is true', () => {
    render(
      <SearchInput
        label="Filter circuits"
        showLabel
        value=""
        onChange={() => {}}
      />,
    );

    const label = screen.getByText('Filter circuits');
    expect(label).not.toHaveClass('sr-only');
    expect(screen.getByRole('textbox', { name: 'Filter circuits' })).toBeInTheDocument();
  });
});

describe('Page search controls', () => {
  it('Drivers page exposes accessible search input and clear button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Drivers />, ['/drivers']);

    const input = screen.getByRole('textbox', { name: 'Search drivers' });
    await user.type(input, 'Pier Guidi');

    const clearButton = screen.getByRole('button', { name: 'Clear driver search' });
    await user.click(clearButton);

    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('Teams page exposes accessible search input and clear button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Teams />, ['/teams']);

    const input = screen.getByRole('textbox', { name: 'Search teams' });
    await user.type(input, 'Toyota');

    const clearButton = screen.getByRole('button', { name: 'Clear team search' });
    await user.click(clearButton);

    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('Circuits page exposes accessible search input and clear button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Circuits />, ['/circuits']);

    const input = screen.getByRole('textbox', { name: 'Search circuits' });
    await user.type(input, 'Le Mans');

    const clearButton = screen.getByRole('button', { name: 'Clear circuit search' });
    await user.click(clearButton);

    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });
});

describe('Labeled Select controls', () => {
  it('Standings season selector exposes accessible name "Season" and hides decorative icons', () => {
    renderWithProviders(<Standings />, ['/standings']);

    const seasonCombobox = screen.getByRole('combobox', { name: 'Season' });
    expect(seasonCombobox).toBeInTheDocument();

    const svgs = seasonCombobox.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThanOrEqual(2);
    svgs.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'));
  });

  it('DriverComparison links Driver 1 and Driver 2 labels and preserves mutual exclusion', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DriverComparison />, ['/compare']);

    const driver1Combobox = screen.getByRole('combobox', { name: 'Driver 1' });
    const driver2Combobox = screen.getByRole('combobox', { name: 'Driver 2' });
    const driver1Label = screen.getByText('Driver 1');
    const driver2Label = screen.getByText('Driver 2');

    expect(driver1Label).toHaveAttribute('for', driver1Combobox.id);
    expect(driver1Combobox).toHaveAttribute('aria-labelledby', driver1Label.id);
    expect(driver2Label).toHaveAttribute('for', driver2Combobox.id);
    expect(driver2Combobox).toHaveAttribute('aria-labelledby', driver2Label.id);

    // Clicking a visible label activates its associated combobox
    await user.click(driver1Label);
    expect(driver1Combobox).toHaveAttribute('aria-expanded', 'true');

    // Select the first driver in Driver 1
    const firstDriver = drivers2025[0];
    const firstDriverOptionText = `${firstDriver.carNumber} ${firstDriver.name}`;

    const listbox1 = await screen.findByRole('listbox');
    await user.click(within(listbox1).getByRole('option', { name: firstDriverOptionText }));

    // Open Driver 2 and verify the same driver is disabled
    await user.click(driver2Combobox);
    const listbox2 = await screen.findByRole('listbox');
    const excludedOption = within(listbox2).getByRole('option', { name: firstDriverOptionText });
    expect(excludedOption).toHaveAttribute('aria-disabled', 'true');
  });

  it('SelectTrigger with aria-label exposes accessible name and hides ChevronDown', () => {
    render(
      <Select defaultValue="UTC">
        <SelectTrigger aria-label="Timezone">
          <SelectValue placeholder="Select Timezone" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="UTC">UTC</SelectItem>
        </SelectContent>
      </Select>,
    );

    const trigger = screen.getByRole('combobox', { name: 'Timezone' });
    expect(trigger).toBeInTheDocument();
    const chevron = trigger.querySelector('svg');
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
  });
});
