import { createContext, useContext, useEffect } from 'react';
import * as HelmetAsync from 'react-helmet-async';

const helmetNs = HelmetAsync as Record<string, unknown>;
const Helmet = (helmetNs.Helmet ?? (helmetNs['default'] as Record<string, unknown> | undefined)?.Helmet) as typeof HelmetAsync.Helmet;

export const BASE_URL = 'https://wec-pitwall.vercel.app';

export interface CollectedSEO {
  title: string;
  description: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  noIndex: boolean;
}

export const SEOServerContext = createContext<((meta: CollectedSEO) => void) | null>(null);

interface SEOHeadProps {
  title: string;
  description?: string;
  url?: string;
  ogTitle?: string;
  ogDescription?: string;
  canonical?: string;
  noIndex?: boolean;
}

const DEFAULT_DESCRIPTION = 'Track WEC standings, race schedules, teams and drivers for the FIA World Endurance Championship.';

// index.html ships a static canonical, description and Open Graph values so a
// crawler that never runs JS still gets them. React Helmet only manages the tags
// it created itself, so those shell copies survived every client render: each
// route ended up with two canonicals, two descriptions and two sets of OG values,
// and a 404 kept a canonical pointing at the home page. This component therefore
// owns the shell tags (marked data-shell in index.html) rather than adding a
// second copy of each: it writes the current route's values into them, and
// removes the canonical and og:url outright when the page must not be indexed.
// Tags are created if they are missing, so a route that follows a noindex page
// gets its canonical back.

function headTag<K extends 'meta' | 'link'>(tag: K, selector: string, attrs: Record<string, string>): Element {
  const existing = document.head.querySelector(selector);
  if (existing) return existing;
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  document.head.appendChild(el);
  return el;
}

const SEOHead = ({
  title,
  description,
  url,
  ogTitle,
  ogDescription,
  canonical: propCanonical,
  noIndex = false
}: SEOHeadProps) => {
  const metaDescription = description || DEFAULT_DESCRIPTION;
  const canonical = propCanonical || (url ? `${BASE_URL}${url}` : BASE_URL);
  const socialTitle = ogTitle || title;
  const socialDescription = ogDescription || metaDescription;
  const reportServerSEO = useContext(SEOServerContext);

  if (reportServerSEO) {
    reportServerSEO({
      title,
      description: metaDescription,
      canonical,
      ogTitle: socialTitle,
      ogDescription: socialDescription,
      noIndex,
    });
  }

  useEffect(() => {
    headTag('meta', 'meta[name="description"]', { name: 'description' })
      .setAttribute('content', metaDescription);
    headTag('meta', 'meta[property="og:title"]', { property: 'og:title' })
      .setAttribute('content', socialTitle);
    headTag('meta', 'meta[property="og:description"]', { property: 'og:description' })
      .setAttribute('content', socialDescription);
    headTag('meta', 'meta[name="twitter:title"]', { name: 'twitter:title' })
      .setAttribute('content', socialTitle);
    headTag('meta', 'meta[name="twitter:description"]', { name: 'twitter:description' })
      .setAttribute('content', socialDescription);

    if (noIndex) {
      // A 404 or a private page has no canonical of its own; pointing one at the
      // home page would claim the junk URL is the home page.
      document.head.querySelector('link[rel="canonical"]')?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
    } else {
      headTag('link', 'link[rel="canonical"]', { rel: 'canonical' })
        .setAttribute('href', canonical);
      headTag('meta', 'meta[property="og:url"]', { property: 'og:url' })
        .setAttribute('content', canonical);
    }
  }, [metaDescription, socialTitle, socialDescription, canonical, noIndex]);

  return (
    <Helmet>
      <title>{title}</title>
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
};

export default SEOHead;
