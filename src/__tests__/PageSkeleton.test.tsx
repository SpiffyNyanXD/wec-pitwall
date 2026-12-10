import { render } from '@testing-library/react';
import PageSkeleton, { SkeletonBox } from '@/components/PageSkeleton';

describe('PageSkeleton and SkeletonBox', () => {
  it('renders SkeletonBox as a div with animate-pulse and theme tokens', () => {
    const { container } = render(<SkeletonBox className="h-8 w-1/2" />);
    const el = container.firstElementChild;

    expect(el).not.toBeNull();
    expect(el?.tagName).toBe('DIV');
    expect(el).toHaveClass('rounded-lg', 'bg-muted/50', 'animate-pulse', 'h-8', 'w-1/2');
  });

  it('renders PageSkeleton cards, races, and teams variants with pulsing placeholders', () => {
    const { container: cardsContainer } = render(<PageSkeleton type="cards" count={3} />);
    expect(cardsContainer.querySelectorAll('.glass-card')).toHaveLength(3);
    expect(cardsContainer.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);

    const { container: racesContainer } = render(<PageSkeleton type="races" count={2} />);
    expect(racesContainer.querySelectorAll('.glass-card')).toHaveLength(2);

    const { container: teamsContainer } = render(<PageSkeleton type="teams" count={4} />);
    expect(teamsContainer.querySelectorAll('.glass-card')).toHaveLength(4);
  });
});
