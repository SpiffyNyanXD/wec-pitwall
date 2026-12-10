import { render, screen } from '@testing-library/react';
import Dsar from '@/pages/Dsar';

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

describe('Dsar page iframe security', () => {
  it('renders the Termly DSAR iframe with sandbox and no-referrer policy', () => {
    render(<Dsar />);

    const iframe = screen.getByTitle('Data Subject Access Request Form');
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute(
      'src',
      'https://app.termly.io/dsar/0f2158a4-214c-4d05-9c7a-31977bf28326',
    );
    expect(iframe).toHaveAttribute(
      'sandbox',
      'allow-scripts allow-forms allow-same-origin',
    );
    expect(iframe).toHaveAttribute('referrerpolicy', 'no-referrer');
  });
});
