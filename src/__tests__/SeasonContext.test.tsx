import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { SeasonProvider, useSeason } from '@/contexts/SeasonContext';

describe('SeasonProvider', () => {
  it('keeps availableSeasons and context value referentially stable across parent re-renders when currentSeason is unchanged', () => {
    const capturedValues: ReturnType<typeof useSeason>[] = [];

    const Consumer = () => {
      const value = useSeason();
      capturedValues.push(value);
      return (
        <div>
          <span data-testid="season">{value.currentSeason}</span>
          <button onClick={() => value.setCurrentSeason(2026)}>Switch to 2026</button>
        </div>
      );
    };

    const Harness = () => {
      const [count, setCount] = useState(0);
      return (
        <div>
          <button onClick={() => setCount((c) => c + 1)}>Rerender ({count})</button>
          <SeasonProvider>
            <Consumer />
          </SeasonProvider>
        </div>
      );
    };

    render(<Harness />);
    expect(capturedValues).toHaveLength(1);
    expect(screen.getByTestId('season')).toHaveTextContent('2025');

    // Trigger a parent re-render without changing currentSeason
    fireEvent.click(screen.getByText(/Rerender/));
    expect(capturedValues).toHaveLength(2);
    expect(capturedValues[1]).toBe(capturedValues[0]);
    expect(capturedValues[1].availableSeasons).toBe(capturedValues[0].availableSeasons);

    // Change season — context value updates while availableSeasons stays referentially stable
    fireEvent.click(screen.getByText('Switch to 2026'));
    expect(screen.getByTestId('season')).toHaveTextContent('2026');
    const latest = capturedValues[capturedValues.length - 1];
    expect(latest).not.toBe(capturedValues[0]);
    expect(latest.currentSeason).toBe(2026);
    expect(latest.seasonInfo.year).toBe(2026);
    expect(latest.availableSeasons).toBe(capturedValues[0].availableSeasons);
  });
});
