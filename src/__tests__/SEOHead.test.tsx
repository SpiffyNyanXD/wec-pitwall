import { TextEncoder, TextDecoder } from 'util';
import type { ComponentProps } from 'react';
import { render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import type SEOHeadComponent from '@/components/SEOHead';

if (typeof globalThis.TextEncoder === 'undefined') {
  Object.assign(globalThis, { TextEncoder, TextDecoder });
}

let MemoryRouter: typeof import('react-router-dom').MemoryRouter;
let SEOHead: typeof SEOHeadComponent;
let BASE_URL: string;

beforeAll(async () => {
  const routerModule = await import('react-router-dom');
  const seoModule = await import('@/components/SEOHead');
  MemoryRouter = routerModule.MemoryRouter;
  SEOHead = seoModule.default;
  BASE_URL = seoModule.BASE_URL;
});

const renderSEOHead = (
  props: ComponentProps<typeof SEOHeadComponent>,
  initialRoute = '/'
) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <SEOHead {...props} />
      </MemoryRouter>
    </HelmetProvider>
  );

describe('SEOHead', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.title = '';
  });

  it('replaces static data-rh="true" fallback tags instead of duplicating them', async () => {
    document.head.innerHTML = `
      <meta name="description" content="Static fallback description" data-rh="true" />
      <meta property="og:title" content="Static OG Title" data-rh="true" />
      <meta property="og:description" content="Static OG Description" data-rh="true" />
      <meta property="og:url" content="${BASE_URL}" data-rh="true" />
      <link rel="canonical" href="${BASE_URL}" data-rh="true" />
    `;

    renderSEOHead(
      {
        title: 'Standings — WEC Pitwall',
        description: '2026 FIA WEC championship standings.',
        url: '/standings',
      },
      '/standings'
    );

    await waitFor(() => {
      expect(document.title).toBe('Standings — WEC Pitwall');
    });

    const canonicals = document.head.querySelectorAll('link[rel="canonical"]');
    const descriptions = document.head.querySelectorAll('meta[name="description"]');
    const ogTitles = document.head.querySelectorAll('meta[property="og:title"]');
    const ogDescriptions = document.head.querySelectorAll('meta[property="og:description"]');
    const ogUrls = document.head.querySelectorAll('meta[property="og:url"]');

    expect(canonicals).toHaveLength(1);
    expect(canonicals[0].getAttribute('href')).toBe(`${BASE_URL}/standings`);

    expect(descriptions).toHaveLength(1);
    expect(descriptions[0].getAttribute('content')).toBe('2026 FIA WEC championship standings.');

    expect(ogTitles).toHaveLength(1);
    expect(ogTitles[0].getAttribute('content')).toBe('Standings — WEC Pitwall');

    expect(ogDescriptions).toHaveLength(1);
    expect(ogDescriptions[0].getAttribute('content')).toBe('2026 FIA WEC championship standings.');

    expect(ogUrls).toHaveLength(1);
    expect(ogUrls[0].getAttribute('content')).toBe(`${BASE_URL}/standings`);
  });

  it('derives the canonical URL from useLocation().pathname when url and canonical are omitted', async () => {
    renderSEOHead(
      {
        title: 'Cookie Policy — WEC Pitwall',
        description: 'Cookie policy for WEC Pitwall.',
      },
      '/cookie-policy'
    );

    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        `${BASE_URL}/cookie-policy`
      );
    });

    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      `${BASE_URL}/cookie-policy`
    );
  });

  it('normalizes root path to BASE_URL without a trailing slash', async () => {
    renderSEOHead(
      {
        title: 'WEC Pitwall',
        url: '/',
      },
      '/'
    );

    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        BASE_URL
      );
    });

    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      BASE_URL
    );
  });

  it('drops trailing slashes on non-root pathname and url values', async () => {
    const { unmount } = renderSEOHead(
      {
        title: 'Standings — WEC Pitwall',
      },
      '/standings/'
    );

    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        `${BASE_URL}/standings`
      );
    });

    unmount();
    document.head.innerHTML = '';

    renderSEOHead(
      {
        title: 'Terms — WEC Pitwall',
        url: '/terms///',
      },
      '/other'
    );

    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        `${BASE_URL}/terms`
      );
    });
  });

  it('respects explicit url and canonical overrides', async () => {
    const { unmount } = renderSEOHead(
      {
        title: 'Circuit — WEC Pitwall',
        url: '/circuit/le-mans',
      },
      '/circuits'
    );

    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        `${BASE_URL}/circuit/le-mans`
      );
    });

    unmount();
    document.head.innerHTML = '';

    const customCanonical = 'https://wec-pitwall.vercel.app/custom-canonical';
    renderSEOHead(
      {
        title: 'Custom — WEC Pitwall',
        url: '/ignored-url',
        canonical: customCanonical,
      },
      '/ignored-path'
    );

    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        customCanonical
      );
    });

    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      customCanonical
    );
  });

  it('renders robots noindex, nofollow only when noIndex is true', async () => {
    const { unmount } = renderSEOHead(
      {
        title: 'Public Page — WEC Pitwall',
      },
      '/standings'
    );

    await waitFor(() => {
      expect(document.title).toBe('Public Page — WEC Pitwall');
    });
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();

    unmount();
    document.head.innerHTML = '';

    renderSEOHead(
      {
        title: 'Reset Password — WEC Pitwall',
        url: '/reset-password',
        noIndex: true,
      },
      '/reset-password'
    );

    await waitFor(() => {
      expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
        'noindex, nofollow'
      );
    });
  });
});
