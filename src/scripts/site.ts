/**
 * Small site-wide script:
 *  - sends click events (calls, WhatsApp, email, socials) to Google Analytics
 *    when it's enabled; does nothing otherwise
 *  - fades sections in as you scroll (skipped if the visitor prefers reduced motion)
 */
export function track(event: string, params: Record<string, string> = {}) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  w.gtag?.('event', event, params);
}

document.addEventListener('click', (e) => {
  const el = (e.target as Element | null)?.closest<HTMLElement>('[data-track]');
  if (el) track(el.dataset.track!, { location: el.dataset.trackLocation ?? '' });
});

document.documentElement.classList.add('js');
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io?.unobserve(en.target); }
    }, { rootMargin: '0px 0px 15% 0px' }) // start fading in just before it scrolls into view
  : null;
document.querySelectorAll('[data-reveal]').forEach((el) => (io ? io.observe(el) : el.classList.add('is-in')));
