import { Helmet } from 'react-helmet-async';
import {
  SITE_URL,
  OG_IMAGE_URL,
  OG_IMAGE_WIDTH,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_ALT,
  SEO_METADATA,
  PublicRouteKey,
  formatSeoTitle,
  getCanonicalUrl,
} from '@/lib/seoMetadata';

export const BASE_URL = SITE_URL;

interface SEOHeadProps {
  routeKey?: PublicRouteKey;
  title?: string;
  description?: string;
  url?: string;
  ogTitle?: string;
  ogDescription?: string;
  canonical?: string;
  noIndex?: boolean;
}

const DEFAULT_DESCRIPTION = SEO_METADATA['/'].description;

const SEOHead = ({
  routeKey,
  title,
  description,
  url,
  ogTitle,
  ogDescription,
  canonical: propCanonical,
  noIndex = false,
}: SEOHeadProps) => {
  const routeMeta = routeKey ? SEO_METADATA[routeKey] : undefined;
  const resolvedTitle = formatSeoTitle(title ?? routeMeta?.title ?? '');
  const metaDescription = description ?? routeMeta?.description ?? DEFAULT_DESCRIPTION;
  const canonical = propCanonical || getCanonicalUrl(url ?? routeMeta?.path);
  const resolvedOgTitle = ogTitle ? formatSeoTitle(ogTitle) : resolvedTitle;
  const resolvedOgDescription = ogDescription || metaDescription;

  return (
    <Helmet>
      <title>{resolvedTitle}</title>
      <meta name="description" content={metaDescription} />
      <link rel="canonical" href={canonical} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:title" content={resolvedOgTitle} />
      <meta property="og:description" content={resolvedOgDescription} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={OG_IMAGE_URL} />
      <meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} />
      <meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} />
      <meta property="og:image:alt" content={OG_IMAGE_ALT} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={resolvedOgTitle} />
      <meta name="twitter:description" content={resolvedOgDescription} />
      <meta name="twitter:image" content={OG_IMAGE_URL} />
    </Helmet>
  );
};

export default SEOHead;
