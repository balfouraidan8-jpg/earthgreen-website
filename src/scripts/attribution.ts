/**
 * Lead-source tracking without cookies. Stores where a visitor first came
 * from (UTM tags, ad click IDs, referrer, landing page) in sessionStorage,
 * so the quote form can send it with the enquiry. Nothing leaves the browser
 * unless the visitor submits the form.
 */
const KEY = 'eg_attr_v1';

type Attr = Record<string, string>;

function read(): Attr | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function capture() {
  const params = new URLSearchParams(location.search);
  const fromParams: Attr = {};
  const map: Record<string, string> = {
    utm_source: 'utmSource', utm_medium: 'utmMedium', utm_campaign: 'utmCampaign',
    utm_term: 'utmTerm', utm_content: 'utmContent', gclid: 'gclid', fbclid: 'fbclid',
  };
  for (const [p, k] of Object.entries(map)) {
    const v = params.get(p);
    if (v) fromParams[k] = v.slice(0, 200);
  }
  const existing = read();
  // A new campaign click overrides; otherwise keep the first touch for the session.
  if (existing && Object.keys(fromParams).length === 0) return;
  const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : '';
  const attr: Attr = {
    ...fromParams,
    landingPage: location.pathname,
    referrer: ref,
    firstSeen: new Date().toISOString(),
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(attr));
  } catch {
    /* storage unavailable (private mode) — fine */
  }
}

export function getAttribution(): Attr {
  return { ...(read() ?? {}), submittedFrom: location.pathname };
}

/** Push a conversion event to dataLayer / GA4 if present. */
export function track(event: string, params: Record<string, string> = {}) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  w.gtag?.('event', event, params);
}

capture();

document.addEventListener('click', (e) => {
  const el = (e.target as Element | null)?.closest<HTMLElement>('[data-track]');
  if (el) track(el.dataset.track!, { location: el.dataset.trackLocation ?? '' });
});

// Scroll-reveal for elements marked [data-reveal]
document.documentElement.classList.add('js');
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io?.unobserve(en.target); }
    }, { rootMargin: '0px 0px -8% 0px' })
  : null;
document.querySelectorAll('[data-reveal]').forEach((el) => (io ? io.observe(el) : el.classList.add('is-in')));
