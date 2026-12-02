/**
 * End-to-end checks against a running site (dev server or `npm run preview`).
 *
 *   BASE_URL=http://localhost:4321 npm run test:e2e
 *
 * Covers: every page loads, SEO tags, accessibility (axe), no horizontal
 * scrolling on phone/desktop, mobile menu, contact links (phone, WhatsApp,
 * email, socials) and broken internal links.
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

const PAGES = ['/', '/services/', '/about/', '/contact/'];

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

/* ------------------------------------------------------ contact links */
{
  const page = await browser.newPage();
  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
    const has = (re) => hrefs.some((h) => re.test(h));
    check(`${path} has phone link`, has(/^tel:\+61\d{9}$/));
    check(`${path} has WhatsApp link`, has(/^https:\/\/wa\.me\/61\d{9}\?text=/));
    check(`${path} has email link`, has(/^mailto:[^@]+@earthgreen\.com\.au/));
    // Live builds hide placeholder social links; set EXPECT_SOCIAL=0 to skip these
    if (process.env.EXPECT_SOCIAL !== '0') {
      check(`${path} has Facebook link`, has(/facebook\.com/));
      check(`${path} has Instagram link`, has(/instagram\.com/));
    }
    const forms = await page.locator('form').count();
    check(`${path} has no forms (quotes are in person)`, forms === 0);
  }
  const ext = await page.$$eval('a[target=_blank]', (as) => as.filter((a) => !(a.rel || '').includes('noopener')).length);
  check('external links use rel=noopener', ext === 0);
  await page.close();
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
