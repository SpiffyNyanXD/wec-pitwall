import { render, screen } from '@testing-library/react';
import { Badge, badgeVariants } from '@/components/ui/badge';
import { CarNumberChip } from '@/components/CarNumberChip';

describe('Badge semantic contrast variants', () => {
  const semanticVariants = [
    ['hypercar', 'bg-badge-hypercar-bg', 'text-badge-hypercar-fg'],
    ['lmp2', 'bg-badge-lmp2-bg', 'text-badge-lmp2-fg'],
    ['lmgt3', 'bg-badge-lmgt3-bg', 'text-badge-lmgt3-fg'],
    ['status-active', 'bg-badge-status-active-bg', 'text-badge-status-active-fg'],
    ['status-completed', 'bg-badge-status-completed-bg', 'text-badge-status-completed-fg'],
    ['tinted-primary', 'bg-badge-tinted-primary-bg', 'text-badge-tinted-primary-fg'],
  ] as const;

  it.each(semanticVariants)(
    'applies contrast-verified surface and foreground classes for %s',
    (variant, expectedBg, expectedFg) => {
      const classes = badgeVariants({ variant });
      expect(classes).toContain(expectedBg);
      expect(classes).toContain(expectedFg);

      render(<Badge variant={variant}>{variant}</Badge>);
      const el = screen.getByText(variant);
      expect(el.className).toContain(expectedBg);
      expect(el.className).toContain(expectedFg);
    }
  );
});

describe('CarNumberChip', () => {
  it('renders car number with neutral high-contrast text and livery left border stripe', () => {
    const { container } = render(<CarNumberChip carNumber="#51" color="#DC0000" size="lg" />);
    const chip = container.firstChild as HTMLElement;

    expect(screen.getByText('#51')).toBeTruthy();
    expect(chip.className).toContain('bg-card');
    expect(chip.className).toContain('text-foreground');
    expect(chip.className).toContain('border-l-4');
    expect(chip.style.borderLeftColor).toBe('#DC0000');
  });

  it('supports compact sm size for manufacturer grids', () => {
    const { container } = render(<CarNumberChip carNumber="#83" color="#E8C840" size="sm" />);
    const chip = container.firstChild as HTMLElement;

    expect(screen.getByText('#83')).toBeTruthy();
    expect(chip.className).toContain('w-12');
    expect(chip.className).toContain('h-12');
    expect(chip.style.borderLeftColor).toBe('#E8C840');
  });
});
