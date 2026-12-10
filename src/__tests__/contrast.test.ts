import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { RaceBadge } from '@/components/RaceBadge';
import type { RaceBadgeStatus } from '@/utils/raceStatus';

type RGB = [number, number, number];

const WCAG_AA_NORMAL = 4.5;
const WCAG_AA_LARGE = 3.0;

/**
 * Tailwind CSS v3.4 palette hex values used by RaceBadge status pills.
 */
const TAILWIND_COLORS: Record<string, string> = {
  white: '#ffffff',
  black: '#000000',
  'amber-700': '#b45309',
  'red-600': '#dc2626',
  'zinc-300': '#d4d4d8',
  'zinc-400': '#a1a1aa',
  'zinc-700': '#3f3f46',
  'zinc-800': '#27272a',
  'zinc-900': '#18181b',
};

function hslToRgb(h: number, s: number, l: number): RGB {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r: number;
  let g: number;
  let b: number;

  if (h < 60) {
    [r, g, b] = [c, x, 0];
  } else if (h < 120) {
    [r, g, b] = [x, c, 0];
  } else if (h < 180) {
    [r, g, b] = [0, c, x];
  } else if (h < 240) {
    [r, g, b] = [0, x, c];
  } else if (h < 300) {
    [r, g, b] = [x, 0, c];
  } else {
    [r, g, b] = [c, 0, x];
  }

  return [r + m, g + m, b + m];
}

function parseHslToken(value: string): RGB {
  const match = value.trim().match(/^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/);
  if (!match) {
    throw new Error(`Invalid HSL token value: "${value}"`);
  }
  return hslToRgb(Number(match[1]), Number(match[2]), Number(match[3]));
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function compositeOver(fg: RGB, bg: RGB, alpha: number): RGB {
  return [
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ];
}

function linearizeChannel(channel: number): number {
  return channel <= 0.04045
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function relativeLuminance([r, g, b]: RGB): number {
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

function contrastRatio(fg: RGB, bg: RGB): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssBlockTokens(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const blockRegex = new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`, 'm');
  const match = css.match(blockRegex);
  if (!match) {
    throw new Error(`Could not find CSS selector block "${selector}" in src/index.css`);
  }

  const tokens: Record<string, string> = {};
  const varRegex = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let varMatch: RegExpExecArray | null;
  while ((varMatch = varRegex.exec(match[1])) !== null) {
    tokens[varMatch[1]] = varMatch[2].trim();
  }
  return tokens;
}

const indexCssPath = path.resolve(__dirname, '../index.css');
const indexCss = fs.readFileSync(indexCssPath, 'utf8');
const rootTokens = extractCssBlockTokens(indexCss, ':root');
const darkTokens = { ...rootTokens, ...extractCssBlockTokens(indexCss, '.dark') };
const lightTokens = { ...rootTokens, ...extractCssBlockTokens(indexCss, '.light') };

function buildThemeSurfaces(tokens: Record<string, string>) {
  const background = parseHslToken(tokens['--background']);
  const foreground = parseHslToken(tokens['--foreground']);
  const card = parseHslToken(tokens['--card']);
  const cardForeground = parseHslToken(tokens['--card-foreground']);
  const primary = parseHslToken(tokens['--primary']);
  const primaryForeground = parseHslToken(tokens['--primary-foreground']);
  const muted = parseHslToken(tokens['--muted']);
  const mutedForeground = parseHslToken(tokens['--muted-foreground']);

  const glassCard = compositeOver(card, background, 0.8);
  const primary20OverBg = compositeOver(primary, background, 0.2);
  const primary20OverGlass = compositeOver(primary, glassCard, 0.2);
  const muted20OverGlass = compositeOver(muted, glassCard, 0.2);
  const primary20OverMuted20 = compositeOver(primary, muted20OverGlass, 0.2);

  return {
    background,
    foreground,
    card,
    cardForeground,
    primary,
    primaryForeground,
    muted,
    mutedForeground,
    glassCard,
    primary20OverBg,
    primary20OverGlass,
    muted20OverGlass,
    primary20OverMuted20,
  };
}

describe('WCAG 2.1 AA contrast verification', () => {
  describe('CSS custom property definitions in src/index.css', () => {
    it('defines accessible --primary tokens for :root, .dark, and .light', () => {
      const explicitDarkTokens = extractCssBlockTokens(indexCss, '.dark');
      const explicitLightTokens = extractCssBlockTokens(indexCss, '.light');

      expect(rootTokens['--primary']).toBe('217 91% 68%');
      expect(explicitDarkTokens['--primary']).toBe('217 91% 68%');
      expect(explicitLightTokens['--primary']).toBe('217 91% 40%');
    });
  });

  describe('Dark mode token pairs', () => {
    const theme = buildThemeSurfaces(darkTokens);

    it('passes WCAG 2.1 AA for primary text on tinted primary surfaces', () => {
      expect(contrastRatio(theme.primary, theme.primary20OverBg)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.primary20OverGlass)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.primary20OverMuted20)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    });

    it('passes WCAG 2.1 AA for primary-foreground on primary background', () => {
      expect(contrastRatio(theme.primaryForeground, theme.primary)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    });

    it('passes WCAG 2.1 AA for foreground and muted-foreground on background and glass-card', () => {
      expect(contrastRatio(theme.foreground, theme.background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.cardForeground, theme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.mutedForeground, theme.background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.mutedForeground, theme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    });
  });

  describe('Light mode token pairs', () => {
    const theme = buildThemeSurfaces(lightTokens);

    it('passes WCAG 2.1 AA for primary text on tinted primary surfaces', () => {
      expect(contrastRatio(theme.primary, theme.primary20OverBg)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.primary20OverGlass)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.primary20OverMuted20)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    });

    it('passes WCAG 2.1 AA for primary-foreground on primary background', () => {
      expect(contrastRatio(theme.primaryForeground, theme.primary)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    });

    it('passes WCAG 2.1 AA for foreground and muted-foreground on background and glass-card', () => {
      expect(contrastRatio(theme.foreground, theme.background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.cardForeground, theme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.mutedForeground, theme.background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.mutedForeground, theme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(theme.primary, theme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    });
  });

  describe('RaceBadge status pills', () => {
    const badgeCases: Array<{
      status: RaceBadgeStatus;
      label: string;
      bgClass: string;
      textClass: string;
      bgColor: string;
      textColor: string;
      minRatio?: number;
    }> = [
      {
        status: 'done',
        label: 'Done',
        bgClass: 'bg-zinc-700',
        textClass: 'text-zinc-300',
        bgColor: TAILWIND_COLORS['zinc-700'],
        textColor: TAILWIND_COLORS['zinc-300'],
      },
      {
        status: 'live',
        label: 'LIVE',
        bgClass: 'bg-red-600',
        textClass: 'text-white',
        bgColor: TAILWIND_COLORS['red-600'],
        textColor: TAILWIND_COLORS['white'],
      },
      {
        status: 'next',
        label: 'Next',
        bgClass: 'bg-white',
        textClass: 'text-black',
        bgColor: TAILWIND_COLORS['white'],
        textColor: TAILWIND_COLORS['black'],
      },
      {
        status: 'upcoming',
        label: 'Upcoming',
        bgClass: 'bg-zinc-800',
        textClass: 'text-zinc-400',
        bgColor: TAILWIND_COLORS['zinc-800'],
        textColor: TAILWIND_COLORS['zinc-400'],
      },
      {
        status: 'postponed',
        label: 'Postponed',
        bgClass: 'bg-amber-700',
        textClass: 'text-white',
        bgColor: TAILWIND_COLORS['amber-700'],
        textColor: TAILWIND_COLORS['white'],
        minRatio: 5.0,
      },
      {
        status: 'cancelled',
        label: 'Cancelled',
        bgClass: 'bg-zinc-900',
        textClass: 'text-zinc-400',
        bgColor: TAILWIND_COLORS['zinc-900'],
        textColor: TAILWIND_COLORS['zinc-400'],
        minRatio: 6.9,
      },
    ];

    it.each(badgeCases)(
      'renders $status badge with WCAG 2.1 AA compliant classes ($bgClass $textClass)',
      ({ status, label, bgClass, textClass, bgColor, textColor, minRatio }) => {
        const { unmount } = render(React.createElement(RaceBadge, { status }));
        const badgeEl = screen.getByText(label).closest('div');
        expect(badgeEl).toHaveClass(bgClass);
        expect(badgeEl).toHaveClass(textClass);

        const ratio = contrastRatio(hexToRgb(textColor), hexToRgb(bgColor));
        expect(ratio).toBeGreaterThanOrEqual(minRatio ?? WCAG_AA_NORMAL);
        unmount();
      }
    );
  });

  describe('Component contrast regressions', () => {
    it('keeps cancelled Schedule cards legible without opacity-60 while retaining strikethrough', () => {
      const scheduleSource = fs.readFileSync(
        path.resolve(__dirname, '../pages/Schedule.tsx'),
        'utf8'
      );
      expect(scheduleSource).not.toContain('opacity-60');
      expect(scheduleSource).toContain('grayscale-[30%]');
      expect(scheduleSource).toContain('line-through text-muted-foreground');

      const darkTheme = buildThemeSurfaces(darkTokens);
      const lightTheme = buildThemeSurfaces(lightTokens);
      expect(contrastRatio(darkTheme.mutedForeground, darkTheme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
      expect(contrastRatio(lightTheme.mutedForeground, lightTheme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    });

    it('keeps DriverComparison VS label legible using text-muted-foreground instead of /30', () => {
      const comparisonSource = fs.readFileSync(
        path.resolve(__dirname, '../pages/DriverComparison.tsx'),
        'utf8'
      );
      expect(comparisonSource).not.toContain('text-muted-foreground/30');
      expect(comparisonSource).toContain('text-2xl font-black text-muted-foreground');

      const darkTheme = buildThemeSurfaces(darkTokens);
      const lightTheme = buildThemeSurfaces(lightTokens);
      expect(contrastRatio(darkTheme.mutedForeground, darkTheme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_LARGE);
      expect(contrastRatio(lightTheme.mutedForeground, lightTheme.glassCard)).toBeGreaterThanOrEqual(WCAG_AA_LARGE);
    });
  });
});
