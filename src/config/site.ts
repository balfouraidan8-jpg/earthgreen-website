/**
 * EARTH GREEN — BUSINESS DETAILS
 * --------------------------------------------------------------
 * This is the one file to edit for contact details and business facts.
 * Anything marked `TODO(confirm)` must be checked before public launch.
 * Never put passwords, API keys or customer data in this file: it is public.
 */

export const site = {
  name: 'Earth Green',
  /** TODO(confirm): registered business / trading name as on your ABN record */
  legalName: 'Earth Green',
  tagline: 'Gardening & property maintenance',
  description:
    'Garden maintenance based in Victoria Park, servicing the Perth metropolitan area. Lawn mowing, hedge trimming, weeding, pruning and garden clean-ups. Free on-site quotes.',

  owner: {
    /** First name shown on the About page. */
    firstName: 'Aidan',
  },

  phone: {
    display: '0438 963 499',
    e164: '+61438963499',
  },

  whatsapp: {
    enabled: true,
    /** International format, digits only (no +, no spaces) */
    number: '61438963499',
    prefill: "Hi Earth Green, I'd like to arrange a quote for some garden work.",
  },

  email: {
    /** Business email (hosted with Google). Every Email button on the site opens a new message to it. */
    address: 'info@earthgreen.com.au',
    /** Subject line pre-filled when someone taps the email link */
    subject: 'Garden enquiry',
  },

  base: {
    suburb: 'Victoria Park',
    region: 'WA',
    postcode: '6100',
    country: 'AU',
    city: 'Perth',
    /** Approximate centre of Victoria Park (not a street address). */
    geo: { lat: -31.9767, lng: 115.8963 },
  },

  /** TODO(confirm): add your ABN to show it in the footer, e.g. '12 345 678 901' */
  abn: '',

  /**
   * Only set to true once a current public liability policy is in place.
   * When true, an "Insured" badge appears in the trust strip.
   */
  publicLiabilityInsured: false,

  /**
   * Set to false once the site uses your own photos — removes the
   * "illustrative stock images" note from the footer.
   */
  usesStockPhotos: true,

  /** TODO(confirm): opening hours, e.g. [{ days: 'Mon–Fri', hours: '7am–5pm' }]. Hidden when empty. */
  hours: [] as { days: string; hours: string }[],

  /**
   * Social media. Paste your full profile links here.
   * TODO(confirm): replace these placeholders with your real page links.
   * Leave a value as '' to hide that icon everywhere on the site.
   */
  social: {
    facebook: 'https://www.facebook.com/profile.php?id=61596675887629',
    instagram: 'https://www.instagram.com/',
    tiktok: '',
    googleBusiness: '',
  },
} as const;

export const contactLinks = {
  tel: `tel:${site.phone.e164}`,
  whatsapp: `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(site.whatsapp.prefill)}`,
  email: `mailto:${site.email.address}?subject=${encodeURIComponent(site.email.subject)}`,
};

export type SocialKey = keyof typeof site.social;
export const socialLabels: Record<SocialKey, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  googleBusiness: 'Google',
};
/** Only the social profiles that have a link filled in */
/** A bare home page like https://www.facebook.com/ is a placeholder, not your profile */
const isPlaceholder = (url: string) => {
  try { return new URL(url).pathname.length <= 1; } catch { return true; }
};
/**
 * Only the social profiles that have a link filled in. On the live site
 * (indexing on), placeholder links are hidden so customers never land on a
 * generic page; previews still show them so you can see the layout.
 */
export const socialLinks = (Object.keys(site.social) as SocialKey[])
  .filter((k) => site.social[k])
  .filter((k) => import.meta.env.PUBLIC_ALLOW_INDEXING !== 'true' || !isPlaceholder(site.social[k]))
  .map((k) => ({ key: k, label: socialLabels[k], href: site.social[k] }));

/** Where Earth Green works. Used everywhere the site mentions location. */
export const serviceArea = {
  region: 'Perth metropolitan area',
  statement: 'Based in Victoria Park, servicing the Perth metropolitan area.',
};

export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
];

export const allowIndexing = import.meta.env.PUBLIC_ALLOW_INDEXING === 'true';
