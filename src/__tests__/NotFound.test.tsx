import '@/__mocks__/textEncoder';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFound from '@/pages/NotFound';

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

describe('NotFound page', () => {
  beforeEach(() => {
    document.title = '';
  });

  it('renders 404 UI, displays the attempted path, and updates document.title', () => {
    render(
      <MemoryRouter initialEntries={['/nonexistent-page']}>
        <NotFound />
      </MemoryRouter>
    );

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('Off the Racing Line')).toBeInTheDocument();
    expect(screen.getByText('/nonexistent-page')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to dashboard/i })).toHaveAttribute('href', '/');
    expect(document.title).toBe('Page Not Found | WEC Pitwall');
  });
});
