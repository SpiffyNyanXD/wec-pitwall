import { Helmet } from 'react-helmet-async';
import type { JsonLdObject } from '@/lib/structuredData';
export const BASE_URL = 'https://wec-pitwall.vercel.app';

interface SEOHeadProps {
  title: string;
  description?: string;
  url?: string;
  ogTitle?: string;
  ogDescription?: string;
  canonical?: string;
  noIndex?: boolean;
  jsonLd?: JsonLdObject | JsonLdObject[];
}

const DEFAULT_DESCRIPTION = 'Track WEC standings, race schedules, teams and drivers for the FIA World Endurance Championship.';

const SEOHead = ({
  title,
  description,
  url,
  ogTitle,
  ogDescription,
  canonical: propCanonical,
  noIndex = false,
  jsonLd,
}: SEOHeadProps) => {
  const metaDescription = description || DEFAULT_DESCRIPTION;
  const canonical = propCanonical || (url ? `${BASE_URL}${url}` : BASE_URL);
  const jsonLdItems = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={metaDescription} />
      <link rel="canonical" href={canonical} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:title" content={ogTitle || title} />
      <meta property="og:description" content={ogDescription || metaDescription} />
      <meta property="og:url" content={canonical} />
      {jsonLdItems.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema).replace(/</g, '\\u003c')}
        </script>
      ))}
    </Helmet>
  );
};

export default SEOHead;
