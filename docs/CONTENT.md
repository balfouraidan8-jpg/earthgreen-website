# Updating content

You can edit any of these files on github.com directly (open the file → pencil icon → *Commit changes*). The site rebuilds itself in a few minutes. If a change breaks a rule (say, a missing field), the build fails and **the live site stays as it was**. Check the error in Cloudflare Pages → Deployments.

## Business details

`src/config/site.ts`: phone, WhatsApp number, email, ABN, opening hours, social links, insurance badge.

- **Social links:** paste your full page addresses into `social`, e.g. `facebook: 'https://www.facebook.com/earthgreenperth'`. Leave one as `''` to hide it. Adding `tiktok` or `googleBusiness` links makes those icons appear automatically.
- **Email:** make sure the mailbox exists before launch, since every email button uses it.
- **`publicLiabilityInsured: true`** adds "Fully insured" to the homepage. Only set it while a policy is current.
- **ABN** appears in the footer when filled in.

## Services

Each service is a Markdown file in `src/content/services/`. All of them appear on the **Services** page, each with its own section (e.g. `/services/#mulching`).

```yaml
---
title: Mulching                      # Section heading
shortTitle: Mulching                 # Used in menus and lists
summary: One factual sentence describing the service.
category: cleanups                   # regular | cleanups | property
order: 7                             # Sort order
icon: wheelbarrow                    # mower, hedge, weed, secateurs, rake, clean, wheelbarrow, leaves, trailer, key, sign, couch
image: ../../assets/photos/soil-trowel.jpg
imageAlt: Describe the photo for screen readers
includes: [ … ]                      # "What's included" bullet list
byArrangement: false
---
```

No body text is needed: the summary and the "includes" list are all that's shown.

**Tip:** if a line contains a colon followed by a space, wrap the text in quotes.

To **remove** a service, delete its file. To **hide** one temporarily, rename it to start with `_`.

## Suburbs

`src/data/areas.ts`. Shown on the homepage, Contact page and footer.

Suburbs with `lat`/`lng` get a pin on the Contact page map (a real OpenStreetMap map restyled in Earth Green colours). If you add a suburb outside the current map area, run `python3 scripts/make-map.py` after widening its bounds. Instructions are at the top of that file. The "© OpenStreetMap contributors" credit under the map is required by their licence, so keep it. Add or remove suburbs from `primaryAreas` (shown in full) or `nearbyAreas` (shown as tags). Adding `lat`/`lng` puts a suburb on the distance diagram.

## Adding before & after photos

Before/after pairs show side by side on the **homepage** (newest 4) and under the matching service on the **Services** page.

1. Take the **before** and **after** photos from the same spot and angle, in landscape. Avoid house numbers, number plates and faces.
2. Ask the customer if you can share them.
3. Put both photos in `src/content/results/images/`, e.g. `2027-01-como-lawn-before.jpg` and `2027-01-como-lawn-after.jpg`.
4. Run `npm run images` to shrink them and strip GPS location data from phone photos.
5. Copy `src/content/results/_EXAMPLE.md` to a new file without the underscore (e.g. `2027-01-como-lawn.md`) and fill it in. `service:` must match a service file name, e.g. `lawn-mowing-and-edging` or `hedge-trimming-and-shaping`.
6. Rebuild and upload (or push). Done.

Until you add your first pair, preview builds show two empty example frames (lawn mowing and hedge trimming) with a yellow "preview only" note. The **live** site (`PUBLIC_ALLOW_INDEXING=true`) hides the section completely until real photos exist, so it never looks unfinished.

**If a build complains about a missing image** after you delete or rename photos, delete the hidden `.astro` folder in the project and build again. It's just a cache.

## Replacing stock photos

All current photos are licensed stock (see `src/assets/photos/CREDITS.md`) and are labelled as illustrative in the footer. Your own photos will build more trust:

- **Top priority:** a friendly photo of you at work (with branded shirt or vehicle if you have one). Save it as `src/assets/photos/about-photo.jpg` (portrait works best) and it appears on the About page.
- When all the stock photos are gone, set `usesStockPhotos: false` in `src/config/site.ts` to remove the footer note.
- The photo strip under the homepage hero is in `src/components/PhotoStrip.astro`. It's a great spot for your own job photos.
- Replace a file **with the same name** to swap it everywhere, or point a service's `image:` at a new file.
- Use landscape JPGs at least 1600px wide, then run `npm run images`.

## Wording guidelines

**Describe the service, not the sales pitch.** Use as few words as possible.
- State what the service is and what it includes. Nothing else.
- Don't explain techniques, justify basic expectations (turning up on time, cleaning up), or upsell other services.
- No casual phrases, jokes or exaggeration.


- Keep claims verifiable: no "Perth's #1", no years of experience or job counts unless true.
- Avoid environmental claims ("eco-friendly", "sustainable") unless you can back them up. Australian Consumer Law treats unsupported green claims as misleading.
- Write like you talk to customers: friendly, plain Australian English, short sentences.
- Mention suburbs and services naturally. Don't stuff keywords.
