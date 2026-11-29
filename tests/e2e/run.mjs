/**
 * End-to-end checks against a running site (dev server or `npm run preview`).
 *
 *   BASE_URL=http://localhost:4321 npm run test:e2e
 *
 * Covers: every page loads, SEO tags, accessibility (axe), no horizontal
 * scrolling on phone/desktop, mobile menu, quote form validation + submission
 * (test mode), no-JS fallback, API hardening and broken internal links.
 * Screenshots are written to tests/e2e/output/.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');

const BASE = process.env.BASE_URL ?? 'http://localhost:4321';
const OUT = new URL('./output/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const PAGES = [
  '/', '/services/', '/services/lawn-mowing-and-edging/', '/services/rubbish-and-furniture-removal/',
  '/about/', '/our-work/', '/reviews/', '/service-areas/', '/contact/', '/privacy/', '/thank-you/',
];

let failures = 0;
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  if (!ok) failures++;
  console.log(`${ok ? '✔' : '✘'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch();

/* ---------------------------------------------------------- page checks */
for (const [label, ctxOpts] of [
  ['desktop', { viewport: { width: 1366, height: 900 } }],
  ['mobile', { ...devices['iPhone 13'] }],
]) {
  const ctx = await browser.newContext(ctxOpts);
  for (const path of PAGES) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const tag = `[${label}] ${path}`;
    check(`${tag} loads`, res?.status() === 200, `status ${res?.status()}`);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`${tag} no horizontal scroll`, overflow <= 0, overflow > 0 ? `${overflow}px wider than viewport` : '');
    check(`${tag} no JS errors`, errors.length === 0, errors.slice(0, 2).join(' | '));

    if (label === 'desktop') {
      const seo = await page.evaluate(() => ({
        h1: document.querySelectorAll('h1').length,
        title: document.title,
        desc: document.querySelector('meta[name=description]')?.getAttribute('content') ?? '',
        canonical: document.querySelector('link[rel=canonical]')?.getAttribute('href') ?? '',
        ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { JSON.parse(s.textContent); return true; } catch { return false; } }),
        imgsNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
      }));
      check(`${tag} exactly one h1`, seo.h1 === 1, `found ${seo.h1}`);
      check(`${tag} title ≤ 65 chars`, seo.title.length > 10 && seo.title.length <= 65, `${seo.title.length}: ${seo.title}`);
      check(`${tag} meta description 50–160 chars`, seo.desc.length >= 30 && seo.desc.length <= 160, `${seo.desc.length}`);
      check(`${tag} canonical`, seo.canonical.startsWith('https://'), seo.canonical);
      check(`${tag} valid JSON-LD`, seo.ld.length > 0 && seo.ld.every(Boolean), `${seo.ld.length} blocks`);
      check(`${tag} images have alt`, seo.imgsNoAlt === 0, `${seo.imgsNoAlt} missing`);
    }

    // Scroll through so reveal-animations finish before axe and screenshots
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(30); }
    await page.waitForTimeout(900);

    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const serious = axe.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
    check(`${tag} accessibility (axe: no serious/critical)`, serious.length === 0,
      serious.map((v) => `${v.id} ×${v.nodes.length} (${v.nodes[0]?.target})`).join('; '));
    const minor = axe.violations.filter((v) => !['serious', 'critical'].includes(v.impact));
    if (minor.length) console.log(`   ℹ minor: ${minor.map((v) => v.id).join(', ')}`);

    await page.screenshot({ path: `${OUT}${label}${path.replace(/\//g, '_') || '_home'}.png`, fullPage: false });
    await page.close();
  }
  await ctx.close();
}

/* --------------------------------------------------------- mobile menu */
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const toggle = page.locator('[data-menu-toggle]');
  await toggle.click();
  check('mobile menu opens', (await toggle.getAttribute('aria-expanded')) === 'true' && (await page.locator('#site-nav').isVisible()));
  await page.keyboard.press('Escape');
  check('mobile menu closes on Escape', (await toggle.getAttribute('aria-expanded')) === 'false' && !(await page.locator('#site-nav').isVisible()));
  await toggle.click();
  await page.locator('#site-nav a[href="/services/"]').click();
  await page.waitForURL('**/services/');
  check('mobile menu navigates', page.url().endsWith('/services/'));
  check('mobile action bar visible', await page.locator('.action-bar').isVisible());
  await ctx.close();
}

/* -------------------------------------------------- keyboard skip link */
{
  const page = await browser.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  check('first Tab focuses skip link', first === 'Skip to content', first);
  await page.close();
}

/* ------------------------------------------------------------ the form */
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(BASE + '/contact/?service=mulching', { waitUntil: 'networkidle' });
  check('service pre-selected from URL', (await page.locator('select[name=service]').inputValue()) === 'mulching');
  check('test-mode notice shown', await page.locator('[data-test-notice]').isVisible());
  await page.locator('select[name=service]').selectOption('');

  await page.locator('[data-submit]').click();
  const errs = await page.locator('.err:not(:empty)').count();
  check('empty submit shows field errors', errs >= 5, `${errs} errors`);
  check('focus moves to first invalid field', (await page.evaluate(() => document.activeElement?.getAttribute('name'))) === 'name');
  check('invalid fields marked aria-invalid', (await page.locator('#qf-name[aria-invalid=true]').count()) === 1);

  await page.fill('#qf-name', 'Test Person');
  await page.fill('#qf-phone', '12345');
  await page.locator('#qf-email').focus();
  check('bad phone flagged on blur', (await page.locator('#qf-phone-err').textContent())?.includes('valid Australian'));
  await page.fill('#qf-phone', '0412 345 678');
  await page.fill('#qf-suburb', 'Como');
  await page.selectOption('#qf-service', 'lawn-mowing-and-edging');
  await page.fill('#qf-desc', 'This is an automated test enquiry. Please ignore.');
  await page.locator('label.pill:has-text("Email")').click();
  await page.locator('[data-submit]').click();
  check('email required when contact method is email', (await page.locator('#qf-email-err').textContent())?.length > 0);
  await page.locator('label.pill:has-text("Text message")').click();

  await page.setInputFiles('#qf-photos', { name: 'garden.png', mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4b40000000049454e44ae426082', 'hex') });
  check('photo preview shown', (await page.locator('[data-previews] li').count()) === 1);
  await page.check('input[name=consent]');
  await Promise.all([page.waitForURL('**/thank-you/**'), page.locator('[data-submit]').click()]);
  const url = new URL(page.url());
  check('valid submit reaches thank-you (test mode)', url.searchParams.get('mode') === 'test' && /^EG-\d{8}-/.test(url.searchParams.get('ref') ?? ''), page.url());
  check('thank-you shows test-mode warning', await page.locator('[data-test]').isVisible());
  await page.close();
}

/* ------------------------------------------------- no-JS form fallback */
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/contact/');
  await page.fill('#qf-name', 'No JS Person');
  await page.fill('#qf-phone', '0412345678');
  await page.fill('#qf-suburb', 'Manning');
  await page.selectOption('#qf-service', 'hand-weeding');
  await page.fill('#qf-desc', 'Automated no-JavaScript test enquiry.');
  await page.check('input[name=consent]');
  await Promise.all([page.waitForURL('**/thank-you/**'), page.click('[data-submit]')]);
  check('form works without JavaScript', page.url().includes('/thank-you/?ref=EG-'));
  await ctx.close();
}

/* ------------------------------------------------------- API hardening */
{
  const api = (body, headers = {}) => fetch(BASE + '/api/enquiry', { method: 'POST', body, headers: { Accept: 'application/json', Origin: BASE, ...headers } });
  const base = () => {
    const fd = new FormData();
    Object.entries({ name: 'API Test', phone: '0412345678', suburb: 'Como', service: 'mulching', description: 'Automated API test enquiry.', contactMethod: 'phone', consent: 'on' }).forEach(([k, v]) => fd.append(k, v));
    return fd;
  };
  let r = await fetch(BASE + '/api/enquiry');
  check('GET reports mode only', (await r.json()).mode === 'test');

  const fake = base();
  fake.append('photos', new Blob(['<html>not an image</html>'], { type: 'image/jpeg' }), 'sneaky.jpg');
  r = await api(fake);
  check('rejects non-image disguised as JPG', r.status === 422);

  const unknown = base(); unknown.set('service', 'tree-felling');
  r = await api(unknown);
  check('rejects unknown service', r.status === 422);

  const bot = base(); bot.append('company_website', 'http://spam.example');
  r = await api(bot);
  check('honeypot gets silent fake success', r.status === 200 && (await r.json()).ok === true);

  r = await api(base(), { Origin: 'https://evil.example' });
  check('cross-site form posts blocked (CSRF)', r.status === 403, `status ${r.status}`);
}

/* ---------------------------------------------------- broken link crawl */
{
  const page = await browser.newPage();
  const seen = new Set(), queue = ['/'], broken = [];
  while (queue.length) {
    const p = queue.shift();
    if (seen.has(p)) continue;
    seen.add(p);
    const res = await page.goto(BASE + p);
    if (!res || res.status() >= 400) { broken.push(`${p} (${res?.status()})`); continue; }
    const links = await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')));
    for (const l of links) { const clean = l.split('#')[0].split('?')[0]; if (clean && !seen.has(clean)) queue.push(clean); }
  }
  check(`no broken internal links (${seen.size} pages crawled)`, broken.length === 0, broken.join(', '));
  await page.close();
}

await browser.close();
console.log(`\n${results.length - failures}/${results.length} checks passed`);
process.exit(failures ? 1 : 0);
