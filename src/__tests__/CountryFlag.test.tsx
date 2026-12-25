import { fireEvent, render, screen } from '@testing-library/react';
import CountryFlag from '@/components/CountryFlag';

describe('CountryFlag', () => {
  it('renders the bundled SVG and a country name for an emoji flag', () => {
    render(<CountryFlag flag="🇰🇷" />);
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', '/flags/KR.svg');
    expect(img).toHaveAttribute('alt', 'South Korea');
    expect(img).toHaveAttribute('title', 'South Korea');
  });

  it('renders an alpha-3 code from a DB row', () => {
    render(<CountryFlag flag="LUX" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/flags/LU.svg');
  });

  it('resets the failure when the flag prop changes to one that exists', () => {
    const { rerender } = render(<CountryFlag flag="🇰🇷" />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('🇰🇷')).toBeInTheDocument();

    rerender(<CountryFlag flag="🇫🇷" />);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/flags/FR.svg');
  });

  it('keeps the chequered flag when there is no country', () => {
    render(<CountryFlag />);
    expect(screen.getByText('🏁')).toBeInTheDocument();
  });

  it('uses the label for alt text when one is given', () => {
    render(<CountryFlag flag="🇱🇹" label="Lithuania squad" />);
    expect(screen.getByRole('img')).toHaveAttribute('alt', 'Lithuania squad');
  });
});
