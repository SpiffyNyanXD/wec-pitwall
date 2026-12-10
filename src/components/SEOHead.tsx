import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
export const BASE_URL = 'https://wec-pitwall.vercel.app';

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

const normalizeCanonicalPath = (path: string): string => {
  const trimmed = path.replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const SEOHead = ({
  title,
  description,
  url,
  ogTitle,
  ogDescription,
  canonical: propCanonical,
  noIndex = false
}: SEOHeadProps) => {
  const { pathname } = useLocation();
  const metaDescription = description || DEFAULT_DESCRIPTION;
  const resolvedPath = normalizeCanonicalPath(url || pathname);
  const canonical = propCanonical || `${BASE_URL}${resolvedPath}`;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={metaDescription} />
      <link rel="canonical" href={canonical} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:title" content={ogTitle || title} />
      <meta property="og:description" content={ogDescription || metaDescription} />
      <meta property="og:url" content={canonical} />
    </Helmet>
  );
};

export default SEOHead;
