import React from 'react';
import { render, screen } from '@testing-library/react';
import { CardTitle } from '@/components/ui/card';

describe('CardTitle', () => {
  it('renders an h3 element by default', () => {
    render(<CardTitle>Default Title</CardTitle>);

    const heading = screen.getByRole('heading', { level: 3, name: 'Default Title' });
    expect(heading.tagName).toBe('H3');
    expect(heading).toHaveClass('text-2xl', 'font-semibold', 'leading-none', 'tracking-tight');
  });

  it('renders an h2 element when as="h2" is passed', () => {
    render(
      <CardTitle as="h2" className="flex items-center gap-2">
        Circuit Information
      </CardTitle>,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Circuit Information' });
    expect(heading.tagName).toBe('H2');
    expect(heading).toHaveClass('text-2xl', 'font-semibold', 'flex', 'items-center', 'gap-2');
  });

  it('forwards ref to the rendered heading element', () => {
    const ref = React.createRef<HTMLHeadingElement>();
    render(
      <CardTitle as="h2" ref={ref}>
        2026 WEC RACE
      </CardTitle>,
    );

    expect(ref.current).toBeInstanceOf(HTMLHeadingElement);
    expect(ref.current?.tagName).toBe('H2');
  });
});
