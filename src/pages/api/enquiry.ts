/**
 * POST /api/enquiry — the only server-side route on the public website.
 *
 * TEST mode (default): validates everything, then discards it. Nothing is
 * stored, emailed or forwarded, so no real customer data is collected.
 * LIVE mode: delivers via webhook / email, photos to a private R2 bucket.
 */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import {
  makeReference,
  sanitiseAttribution,
  validateEnquiry,
  validatePhotos,
  ENQUIRY_SCHEMA_VERSION,
  type FieldErrors,
} from '../../lib/enquiry/schema';
import { deliverEnquiry, readPhotos, storePhotos, verifyTurnstile, type EnquiryEnv, type EnquiryRecord } from '../../lib/enquiry/deliver';

export const prerender = false;

const MAX_BODY_BYTES = 45 * 1024 * 1024;
const FALLBACK = 'Sorry, something went wrong sending your enquiry. Please call or WhatsApp us instead and we’ll sort it out.';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const env: EnquiryEnv = (locals.runtime?.env ?? {}) as EnquiryEnv;
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');

  const fail = (status: number, message: string, errors?: FieldErrors) =>
    wantsJson
      ? Response.json({ ok: false, message, errors }, { status, headers: { 'Cache-Control': 'no-store' } })
      : redirect(`/contact/?error=${status === 422 ? 'validation' : 'server'}#quote`, 303);

  const succeed = (reference: string, mode: 'test' | 'live') =>
    wantsJson
      ? Response.json({ ok: true, reference, mode }, { headers: { 'Cache-Control': 'no-store' } })
      : redirect(`/thank-you/?ref=${reference}&mode=${mode}`, 303);

  // CSRF protection: only accept submissions from our own pages.
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  const sameHost = (o: string) => {
    try { return new URL(o).host === new URL(request.url).host; } catch { return false; }
  };
  if ((origin && !sameHost(origin)) || fetchSite === 'cross-site') {
    return new Response('Forbidden', { status: 403 });
  }

  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY_BYTES) return fail(413, 'Those photos are too large in total. Please attach fewer or smaller photos.');

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, FALLBACK);
  }

  const mode = env.ENQUIRY_MODE === 'live' ? 'live' : 'test';

  // Honeypot: real people never see or fill this field. Bots get a fake success.
  if (String(form.get('company_website') ?? '').trim() !== '') return succeed(makeReference(), mode);

  if (env.TURNSTILE_SECRET_KEY) {
    const token = String(form.get('cf-turnstile-response') ?? '');
    const ok = await verifyTurnstile(token, env.TURNSTILE_SECRET_KEY, request.headers.get('CF-Connecting-IP'));
    if (!ok) return fail(422, 'Please complete the spam check and try again.', { consent: 'Please complete the spam check.' });
  }

  const result = validateEnquiry({
    name: form.get('name'),
    phone: form.get('phone'),
    email: form.get('email'),
    suburb: form.get('suburb'),
    service: form.get('service'),
    description: form.get('description'),
    preferredDate: form.get('preferredDate'),
    contactMethod: form.get('contactMethod'),
    consent: form.get('consent'),
  });

  const services = await getCollection('services');
  const serviceLabel =
    result.ok && result.data.service === 'not-sure'
      ? 'Not sure / several services'
      : services.find((s) => s.id === (result.ok ? result.data.service : ''))?.data.title;

  const errors: FieldErrors = result.ok ? {} : { ...result.errors };
  if (result.ok && !serviceLabel) errors.service = 'Please choose the service you need.';

  const files = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0);
  const photoError = validatePhotos(files.map((f) => ({ name: f.name, type: f.type, size: f.size })));
  if (photoError) errors.photos = photoError;

  if (!result.ok || Object.keys(errors).length) {
    return fail(422, 'Please check the highlighted fields.', errors);
  }

  const { photos, error: sniffError } = await readPhotos(files);
  if (sniffError) return fail(422, sniffError, { photos: sniffError });

  const reference = makeReference();

  if (mode === 'test') {
    // Deliberately do nothing with the data. See docs/PRE-LAUNCH-CHECKLIST.md.
    return succeed(reference, 'test');
  }

  try {
    const stored = env.ENQUIRY_UPLOADS
      ? await storePhotos(env.ENQUIRY_UPLOADS, reference, photos)
      : photos.map((p) => ({ filename: p.file.name, contentType: p.contentType, size: p.bytes.byteLength }));

    let attribution = {};
    try {
      attribution = sanitiseAttribution(JSON.parse(String(form.get('attribution') ?? '{}')));
    } catch {
      /* ignore malformed attribution */
    }

    const record: EnquiryRecord = {
      schema: ENQUIRY_SCHEMA_VERSION,
      reference,
      receivedAt: new Date().toISOString(),
      source: 'website',
      fields: { ...result.data, serviceLabel: serviceLabel! },
      attribution,
      photos: stored,
    };

    const outcome = await deliverEnquiry(record, env, photos);
    if (!outcome.ok) {
      console.error(`[enquiry ${reference}] not delivered: ${outcome.reason}`);
      return fail(outcome.reason === 'not-configured' ? 503 : 502, FALLBACK);
    }
    return succeed(reference, 'live');
  } catch (err) {
    console.error(`[enquiry ${reference}] unexpected error: ${(err as Error)?.message}`);
    return fail(500, FALLBACK);
  }
};

/** GET reports only the mode, so the contact page can show a "testing" notice. */
export const GET: APIRoute = ({ locals }) => {
  const env = (locals.runtime?.env ?? {}) as EnquiryEnv;
  return Response.json({ mode: env.ENQUIRY_MODE === 'live' ? 'live' : 'test' }, { headers: { 'Cache-Control': 'no-store' } });
};

export const ALL: APIRoute = () => new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, POST' } });
