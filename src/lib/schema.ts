/** schema.org structured data builders (JSON-LD) for local SEO. */
import { site } from '../config/site';
import { primaryAreas, nearbyAreas } from '../data/areas';

const origin = () => (import.meta.env.PUBLIC_SITE_URL || 'https://earthgreen.com.au').replace(/\/$/, '');
export const BUSINESS_ID = () => `${origin()}/#business`;

export function localBusiness(logoUrl: string, imageUrl: string) {
  const sameAs = [site.social.facebook, site.social.instagram].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': BUSINESS_ID(),
    name: site.name,
    legalName: site.legalName !== site.name ? site.legalName : undefined,
    description: site.description,
    url: `${origin()}/`,
    logo: logoUrl,
    image: imageUrl,
    telephone: site.phone.e164,
    email: site.email.confirmed ? site.email.address : undefined,
    // Service-area business: suburb only, no street address published.
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.base.suburb,
      addressRegion: site.base.region,
      postalCode: site.base.postcode,
      addressCountry: site.base.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: site.base.geo.lat, longitude: site.base.geo.lng },
    areaServed: [...primaryAreas, ...nearbyAreas].map((a) => ({
      '@type': 'Place',
      name: `${a.name} WA ${a.postcode}`,
    })),
    knowsAbout: ['Lawn mowing', 'Hedge trimming', 'Garden maintenance', 'Garden clean-ups', 'Green waste removal'],
    sameAs: sameAs.length ? sameAs : undefined,
    taxID: site.abn || undefined,
  };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${origin()}${it.path}`,
    })),
  };
}

export function serviceSchema(name: string, description: string, path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    serviceType: name,
    description,
    url: `${origin()}${path}`,
    provider: { '@id': BUSINESS_ID() },
    areaServed: { '@type': 'City', name: 'Perth, Western Australia' },
  };
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}
