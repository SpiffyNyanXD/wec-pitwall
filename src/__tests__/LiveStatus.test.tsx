import { render, screen } from '@testing-library/react';
import { LiveStatus, LoadingRegion } from '@/components/LiveStatus';
import PageSkeleton, { SkeletonBox } from '@/components/PageSkeleton';

describe('LiveStatus', () => {
  it('renders a polite mounted status live region hidden visually by default', () => {
    render(<LiveStatus message="Showing 2026 standings." />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-atomic', 'true');
    expect(region).toHaveClass('sr-only');
    expect(region).toHaveTextContent('Showing 2026 standings.');
  });

  it('stays mounted in the DOM when message is empty and updates in place', () => {
    const { rerender } = render(<LiveStatus message="" />);
    const initialNode = screen.getByRole('status');
    expect(initialNode).toBeInTheDocument();
    expect(initialNode).toHaveTextContent('');

    rerender(<LiveStatus message="Comparing Driver A and Driver B." />);
    const updatedNode = screen.getByRole('status');
    expect(updatedNode).toBe(initialNode);
    expect(updatedNode).toHaveTextContent('Comparing Driver A and Driver B.');
  });

  it('renders an assertive alert region when politeness is assertive', () => {
    render(<LiveStatus politeness="assertive" message="Error loading races." />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('aria-atomic', 'true');
    expect(alert).toHaveTextContent('Error loading races.');
  });

  it('supports visible rendering and aria-busy for async containers', () => {
    render(
      <LiveStatus srOnly={false} busy className="space-y-4">
        <p>Loading 2026 race information...</p>
      </LiveStatus>
    );
    const region = screen.getByRole('status');
    expect(region).not.toHaveClass('sr-only');
    expect(region).toHaveClass('space-y-4');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveTextContent('Loading 2026 race information...');
  });
});

describe('LoadingRegion', () => {
  it('renders role="status", aria-busy="true", and sr-only label without hiding children', () => {
    render(
      <LoadingRegion label="Loading 2026 race schedule..." className="custom-grid">
        <div data-testid="skeleton-child" />
      </LoadingRegion>
    );
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveClass('custom-grid');

    const label = screen.getByText('Loading 2026 race schedule...');
    expect(label).toHaveClass('sr-only');
    expect(screen.getByTestId('skeleton-child')).toBeInTheDocument();
  });

  it('falls back to a default loading label when none is provided', () => {
    render(<LoadingRegion />);
    const label = screen.getByText('Loading content...');
    expect(label).toHaveClass('sr-only');
  });
});

describe('SkeletonBox and PageSkeleton', () => {
  it('marks SkeletonBox as aria-hidden="true"', () => {
    const { container } = render(<SkeletonBox className="h-8 w-full" />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
  });

  it('wraps PageSkeleton with LoadingRegion and type-specific sr-only label', () => {
    const { container } = render(<PageSkeleton type="races" count={2} />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading races...')).toHaveClass('sr-only');

    const hiddenSkeletons = container.querySelectorAll('[aria-hidden="true"]');
    expect(hiddenSkeletons.length).toBeGreaterThan(0);
  });
});
