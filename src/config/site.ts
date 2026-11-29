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
    'Owner-operated gardening and property maintenance from Victoria Park. Lawn mowing, hedges, weeding, garden clean-ups and green waste removal across Perth.',

  owner: {
    /** First name shown on the About page. */
    firstName: 'Aidan',
  },

  phone: {
    /** TODO(confirm): taken from the original flyer — check it is still current. */
    display: '0447 911 809',
    e164: '+61447911809',
  },

  whatsapp: {
    enabled: true,
    /** International format, digits only (no +, no spaces) */
    number: '61447911809',
    prefill: "Hi Earth Green, I'd like a quote for some garden work.",
  },

  email: {
    /**
     * TODO(confirm): PLACEHOLDER — mailbox not set up yet.
     * The address is hidden from the public site until `confirmed` is true,
     * so customers can't send mail to an inbox that doesn't exist.
     */
    address: 'aidan@earthgreen.com.au',
    confirmed: false,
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

  /** TODO(confirm): opening hours, e.g. [{ days: 'Mon–Fri', hours: '7am–5pm' }]. Hidden when empty. */
  hours: [] as { days: string; hours: string }[],

  social: {
    facebook: '',
    instagram: '',
  },
} as const;

export const contactLinks = {
  tel: `tel:${site.phone.e164}`,
  whatsapp: `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(site.whatsapp.prefill)}`,
  email: site.email.confirmed ? `mailto:${site.email.address}` : null,
};

const placeId = import.meta.env.PUBLIC_GOOGLE_PLACE_ID as string | undefined;
export const googleReviews = {
  placeId: placeId || null,
  /** Opens the "write a review" box on your Google Business Profile */
  writeUrl: placeId ? `https://search.google.com/local/writereview?placeid=${placeId}` : null,
  /** Shows your profile and existing reviews */
  readUrl: placeId ? `https://www.google.com/maps/place/?q=place_id:${placeId}` : null,
};

export const nav = [
  { label: 'Services', href: '/services/' },
  { label: 'Our work', href: '/our-work/' },
  { label: 'Reviews', href: '/reviews/' },
  { label: 'Service areas', href: '/service-areas/' },
  { label: 'About', href: '/about/' },
];

export const allowIndexing = import.meta.env.PUBLIC_ALLOW_INDEXING === 'true';
