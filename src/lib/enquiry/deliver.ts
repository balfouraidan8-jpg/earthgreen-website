/**
 * Server-only enquiry delivery. Runs on Cloudflare (never in the browser).
 *
 * Channels (each optional, configured by environment secrets):
 *  - Webhook  → n8n / GoHighLevel / the private Earth Green system (HMAC signed)
 *  - Email    → notification to the business inbox via Resend
 *  - R2       → private bucket for customer photos (never publicly listed)
 *
 * The public website keeps NO database of customers. Once delivered, the
 * enquiry lives only in the systems you control.
 */
import type { R2Bucket } from '@cloudflare/workers-types';
import { ENQUIRY_SCHEMA_VERSION, type Attribution, type EnquiryFields } from './schema';

export interface EnquiryEnv {
  ENQUIRY_MODE?: string;
  ENQUIRY_WEBHOOK_URL?: string;
  ENQUIRY_WEBHOOK_SECRET?: string;
  RESEND_API_KEY?: string;
  ENQUIRY_NOTIFY_TO?: string;
  ENQUIRY_NOTIFY_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
  ENQUIRY_UPLOADS?: R2Bucket;
}

export interface StoredPhoto {
  filename: string;
  contentType: string;
  size: number;
  /** Key in the private R2 bucket, when R2 is configured */
  storageKey?: string;
}

export interface EnquiryRecord {
  schema: typeof ENQUIRY_SCHEMA_VERSION;
  reference: string;
  receivedAt: string;
  source: 'website';
  fields: EnquiryFields & { serviceLabel: string };
  attribution: Attribution;
  photos: StoredPhoto[];
}

export interface PhotoUpload {
  file: File;
  bytes: Uint8Array;
  contentType: string;
}

/* ---------------------------------------------------------------- spam */

export async function verifyTurnstile(token: string, secret: string, ip?: string | null): Promise<boolean> {
  if (!token) return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------- photos */

/** Identify the real file type from its first bytes — never trust the browser's label. */
export function sniffImageType(b: Uint8Array): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  const ascii = (s: number, e: number) => String.fromCharCode(...b.slice(s, e));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12);
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand)) return 'image/heic';
  }
  return null;
}

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};

export async function readPhotos(files: File[]): Promise<{ photos: PhotoUpload[]; error?: string }> {
  const photos: PhotoUpload[] = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = sniffImageType(bytes);
    if (!contentType) return { photos: [], error: `“${file.name}” doesn’t look like a photo. Please attach JPG, PNG, WebP or HEIC images.` };
    photos.push({ file, bytes, contentType });
  }
  return { photos };
}

export async function storePhotos(bucket: R2Bucket, reference: string, photos: PhotoUpload[]): Promise<StoredPhoto[]> {
  return Promise.all(
    photos.map(async (p, i) => {
      const key = `enquiries/${reference}/photo-${i + 1}.${EXT[p.contentType]}`;
      await bucket.put(key, p.bytes, {
        httpMetadata: { contentType: p.contentType },
        customMetadata: { reference, originalName: p.file.name.slice(0, 120) },
      });
      return { filename: p.file.name, contentType: p.contentType, size: p.bytes.byteLength, storageKey: key };
    }),
  );
}

/* ------------------------------------------------------------- webhook */

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * POST the enquiry as JSON. Receivers should verify:
 *   X-EarthGreen-Signature = "sha256=" + HMAC_SHA256(secret, `${timestamp}.${rawBody}`)
 * and reject timestamps older than 5 minutes. See docs/INTEGRATIONS.md.
 */
export async function sendWebhook(record: EnquiryRecord, url: string, secret: string): Promise<void> {
  const body = JSON.stringify(record);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = await hmacHex(secret, `${timestamp}.${body}`);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-EarthGreen-Event': 'enquiry.created',
      'X-EarthGreen-Timestamp': timestamp,
      'X-EarthGreen-Signature': `sha256=${signature}`,
      'Idempotency-Key': record.reference,
    },
    body,
  });
  if (!res.ok) throw new Error(`webhook responded ${res.status}`);
}

/* --------------------------------------------------------------- email */

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function sendEmail(
  record: EnquiryRecord,
  env: Required<Pick<EnquiryEnv, 'RESEND_API_KEY' | 'ENQUIRY_NOTIFY_TO' | 'ENQUIRY_NOTIFY_FROM'>>,
  attachments: PhotoUpload[],
): Promise<void> {
  const f = record.fields;
  const a = record.attribution;
  const rows: [string, string][] = [
    ['Reference', record.reference],
    ['Name', f.name],
    ['Phone', f.phoneDisplay],
    ['Email', f.email ?? '—'],
    ['Suburb', f.suburb],
    ['Service', f.serviceLabel],
    ['Preferred date', f.preferredDate ?? 'Flexible'],
    ['Contact via', f.contactMethod],
    ['Photos', record.photos.length ? `${record.photos.length} attached${record.photos[0]?.storageKey ? ' (stored in R2)' : ''}` : 'None'],
    ['Lead source', [a.utmSource, a.utmMedium, a.utmCampaign].filter(Boolean).join(' / ') || a.referrer || 'Direct / unknown'],
    ['Landing page', a.landingPage ?? '—'],
  ];
  const html = `<div style="font-family:system-ui,sans-serif;color:#41200a">
  <h2 style="margin:0 0 12px">New quote request — ${esc(f.serviceLabel)} in ${esc(f.suburb)}</h2>
  <table cellpadding="6" style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="color:#6b5340">${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`)
    .join('')}</table>
  <h3 style="margin:18px 0 6px">Job description</h3>
  <p style="white-space:pre-wrap;margin:0">${esc(f.description)}</p></div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.ENQUIRY_NOTIFY_FROM,
      to: [env.ENQUIRY_NOTIFY_TO],
      reply_to: f.email ?? undefined,
      subject: `Quote request ${record.reference}: ${f.serviceLabel} — ${f.suburb}`,
      html,
      attachments: attachments.map((p, i) => ({
        filename: `${record.reference}-photo-${i + 1}.${EXT[p.contentType]}`,
        content: toBase64(p.bytes),
      })),
    }),
  });
  if (!res.ok) throw new Error(`email provider responded ${res.status}`);
}

/* ------------------------------------------------------------ dispatch */

export type DeliveryOutcome = { ok: true; channels: string[] } | { ok: false; reason: 'not-configured' | 'failed' };

export async function deliverEnquiry(record: EnquiryRecord, env: EnquiryEnv, photos: PhotoUpload[]): Promise<DeliveryOutcome> {
  const jobs: { channel: string; run: () => Promise<void> }[] = [];

  if (env.ENQUIRY_WEBHOOK_URL && env.ENQUIRY_WEBHOOK_SECRET) {
    const { ENQUIRY_WEBHOOK_URL: url, ENQUIRY_WEBHOOK_SECRET: secret } = env;
    jobs.push({ channel: 'webhook', run: () => sendWebhook(record, url, secret) });
  }
  if (env.RESEND_API_KEY && env.ENQUIRY_NOTIFY_TO && env.ENQUIRY_NOTIFY_FROM) {
    const emailEnv = { RESEND_API_KEY: env.RESEND_API_KEY, ENQUIRY_NOTIFY_TO: env.ENQUIRY_NOTIFY_TO, ENQUIRY_NOTIFY_FROM: env.ENQUIRY_NOTIFY_FROM };
    // Attach photos to the email only when they aren't already in private storage.
    const attach = record.photos.some((p) => p.storageKey) ? [] : photos;
    jobs.push({ channel: 'email', run: () => sendEmail(record, emailEnv, attach) });
  }

  if (jobs.length === 0) return { ok: false, reason: 'not-configured' };

  const results = await Promise.allSettled(jobs.map((j) => j.run()));
  const delivered: string[] = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') delivered.push(jobs[i].channel);
    // Log the channel and reference only — never customer details.
    else console.error(`[enquiry ${record.reference}] ${jobs[i].channel} delivery failed: ${(r.reason as Error)?.message}`);
  });
  return delivered.length ? { ok: true, channels: delivered } : { ok: false, reason: 'failed' };
}
