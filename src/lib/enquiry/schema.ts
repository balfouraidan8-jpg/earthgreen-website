/**
 * Enquiry validation shared by the browser (instant feedback) and the server
 * (the rules that actually count). Dependency-free so it runs anywhere.
 *
 * The normalised output is the `EnquiryV1` contract that the private Earth
 * Green business system / n8n / GoHighLevel will receive. If you change it,
 * bump the version in `ENQUIRY_SCHEMA_VERSION` and update docs/INTEGRATIONS.md.
 */

export const ENQUIRY_SCHEMA_VERSION = 'earthgreen.enquiry.v1';

export const CONTACT_METHODS = ['phone', 'sms', 'whatsapp', 'email'] as const;
export type ContactMethod = (typeof CONTACT_METHODS)[number];

export const CONTACT_METHOD_LABELS: Record<ContactMethod, string> = {
  phone: 'Phone call',
  sms: 'Text message',
  whatsapp: 'WhatsApp',
  email: 'Email',
};

export const PHOTO_LIMITS = {
  maxFiles: 5,
  maxBytesEach: 8 * 1024 * 1024,
  acceptedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
};

export const FIELD_LIMITS = {
  name: 80,
  email: 120,
  suburb: 60,
  description: 2000,
};

export interface EnquiryInput {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  suburb?: unknown;
  service?: unknown;
  description?: unknown;
  preferredDate?: unknown;
  contactMethod?: unknown;
  consent?: unknown;
}

export interface EnquiryFields {
  name: string;
  phone: string; // E.164, e.g. +61447911809
  phoneDisplay: string;
  email: string | null;
  suburb: string;
  service: string; // service slug or "not-sure"
  description: string;
  preferredDate: string | null; // YYYY-MM-DD
  contactMethod: ContactMethod;
}

export type FieldErrors = Partial<Record<keyof EnquiryInput | 'photos', string>>;

export type ValidationResult =
  | { ok: true; data: EnquiryFields }
  | { ok: false; errors: FieldErrors };

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Collapse whitespace and strip control characters. */
const clean = (v: string) =>
  v
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();

/**
 * Accepts Australian mobiles and landlines in common formats:
 * 0447 911 809, +61 447 911 809, 61447911809, (08) 9123 4567
 */
export function normaliseAuPhone(raw: string): { e164: string; display: string } | null {
  let d = raw.replace(/[^\d+]/g, '');
  if (d.startsWith('+61')) d = '0' + d.slice(3);
  else if (d.startsWith('61') && d.length === 11) d = '0' + d.slice(2);
  if (!/^0[2-478]\d{8}$/.test(d)) return null;
  const e164 = '+61' + d.slice(1);
  const display = d.startsWith('04')
    ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
    : `(${d.slice(0, 2)}) ${d.slice(2, 6)} ${d.slice(6)}`;
  return { e164, display };
}

const EMAIL_RE = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i;

/** Today's date in Perth (YYYY-MM-DD), regardless of server time zone. */
export function todayInPerth(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Australia/Perth',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function validateEnquiry(input: EnquiryInput, now = new Date()): ValidationResult {
  const errors: FieldErrors = {};

  const name = clean(str(input.name));
  if (name.length < 2) errors.name = 'Please tell us your name.';
  else if (name.length > FIELD_LIMITS.name) errors.name = 'That name is a bit long — please shorten it.';

  const phone = normaliseAuPhone(str(input.phone));
  if (!str(input.phone)) errors.phone = 'Please enter a phone number so we can reach you.';
  else if (!phone) errors.phone = 'Please enter a valid Australian phone number, e.g. 0412 345 678.';

  const contactMethod = str(input.contactMethod) as ContactMethod;
  if (!CONTACT_METHODS.includes(contactMethod)) errors.contactMethod = 'Please choose how you’d like us to contact you.';

  const emailRaw = str(input.email).toLowerCase();
  let email: string | null = null;
  if (emailRaw) {
    if (emailRaw.length > FIELD_LIMITS.email || !EMAIL_RE.test(emailRaw)) {
      errors.email = 'Please check your email address.';
    } else {
      email = emailRaw;
    }
  } else if (contactMethod === 'email') {
    errors.email = 'Please add your email address, since you’d like us to email you.';
  }

  const suburb = clean(str(input.suburb));
  if (suburb.length < 2) errors.suburb = 'Please tell us your suburb.';
  else if (suburb.length > FIELD_LIMITS.suburb) errors.suburb = 'Please enter just the suburb name.';

  const service = str(input.service);
  if (!/^[a-z0-9-]{2,60}$/.test(service)) errors.service = 'Please choose the service you need.';

  const description = str(input.description).replace(/\r\n/g, '\n');
  if (description.length < 10) errors.description = 'Please give us a short description of the job (a sentence or two is fine).';
  else if (description.length > FIELD_LIMITS.description)
    errors.description = `Please keep the description under ${FIELD_LIMITS.description} characters.`;

  const dateRaw = str(input.preferredDate);
  let preferredDate: string | null = null;
  if (dateRaw) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateRaw) || Number.isNaN(Date.parse(dateRaw))) {
      errors.preferredDate = 'Please choose a valid date.';
    } else if (dateRaw < todayInPerth(now)) {
      errors.preferredDate = 'Please choose today or a future date.';
    } else {
      preferredDate = dateRaw;
    }
  }

  const consent = input.consent === true || input.consent === 'on' || input.consent === 'true';
  if (!consent) errors.consent = 'Please confirm you’re happy for us to use these details to reply to your enquiry.';

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      name,
      phone: phone!.e164,
      phoneDisplay: phone!.display,
      email,
      suburb,
      service,
      description: clean(description.replace(/\n{3,}/g, '\n\n')).replace(/ ?\n ?/g, '\n'),
      preferredDate,
      contactMethod,
    },
  };
}

export interface PhotoMeta {
  name: string;
  type: string;
  size: number;
}

export function validatePhotos(files: PhotoMeta[]): string | null {
  const real = files.filter((f) => f.size > 0);
  if (real.length > PHOTO_LIMITS.maxFiles) return `Please attach up to ${PHOTO_LIMITS.maxFiles} photos.`;
  for (const f of real) {
    if (!PHOTO_LIMITS.acceptedTypes.includes(f.type.toLowerCase()))
      return `“${f.name}” isn’t a supported photo type. Please use JPG, PNG, WebP or HEIC.`;
    if (f.size > PHOTO_LIMITS.maxBytesEach)
      return `“${f.name}” is larger than ${PHOTO_LIMITS.maxBytesEach / 1024 / 1024} MB. Please attach a smaller photo.`;
  }
  return null;
}

/** Lead-source attribution captured in the browser (first and latest touch). */
export interface Attribution {
  landingPage?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  gclid?: string;
  fbclid?: string;
  firstSeen?: string;
  submittedFrom?: string;
}

const ATTR_KEYS: (keyof Attribution)[] = [
  'landingPage', 'referrer', 'utmSource', 'utmMedium', 'utmCampaign',
  'utmTerm', 'utmContent', 'gclid', 'fbclid', 'firstSeen', 'submittedFrom',
];

/** Keep only known keys, short strings — attribution is untrusted input. */
export function sanitiseAttribution(raw: unknown): Attribution {
  const out: Attribution = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of ATTR_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === 'string' && v.trim()) out[k] = clean(v).slice(0, 300);
  }
  return out;
}

/** Simple human-friendly reference, e.g. EG-20261129-K7Q4 */
export function makeReference(now = new Date()): string {
  const date = todayInPerth(now).replace(/-/g, '');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `EG-${date}-${suffix}`;
}
