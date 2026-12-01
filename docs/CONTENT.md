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
summary: One sentence.
category: cleanups                   # regular | cleanups | property
order: 7                             # Sort order
icon: wheelbarrow                    # mower, hedge, weed, secateurs, rake, clean, wheelbarrow, leaves, trailer, key, sign, couch
image: ../../assets/photos/soil-trowel.jpg
imageAlt: Describe the photo for screen readers
includes: [ … ]                      # "What's included" bullet list
byArrangement: false                 # true shows an "ask us first" note
---
Body text in plain paragraphs.
```

**Tip:** if a line contains a colon followed by a space, wrap the text in quotes.

To **remove** a service, delete its file. To **hide** one temporarily, rename it to start with `_`.

## Suburbs

`src/data/areas.ts`. Shown on the homepage, Contact page and footer. Add or remove suburbs from `primaryAreas` (shown in full) or `nearbyAreas` (shown as tags). Adding `lat`/`lng` puts a suburb on the distance diagram.

## Replacing stock photos

All current photos are licensed stock (see `src/assets/photos/CREDITS.md`) and are labelled as illustrative in the footer. Your own photos will build more trust:

- **Top priority:** a friendly photo of you at work (with branded shirt or vehicle if you have one). It suits the About page and could replace the homepage hero.
- The photo strip under the homepage hero is in `src/components/PhotoStrip.astro`. It's a great spot for your own job photos.
- Replace a file **with the same name** to swap it everywhere, or point a service's `image:` at a new file.
- Use landscape JPGs at least 1600px wide, then run `npm run images`.

## Wording guidelines

- Keep claims verifiable: no "Perth's #1", no years of experience or job counts unless true.
- Avoid environmental claims ("eco-friendly", "sustainable") unless you can back them up. Australian Consumer Law treats unsupported green claims as misleading.
- Write like you talk to customers: friendly, plain Australian English, short sentences.
- Mention suburbs and services naturally. Don't stuff keywords.
