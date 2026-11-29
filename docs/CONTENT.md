# Updating content

You can edit any of these files on github.com directly (open the file → pencil icon → *Commit changes*). The site rebuilds itself in a few minutes. If a change breaks a rule (say, a missing field), the build fails and **the live site stays as it was**. Check the error in Cloudflare Pages → Deployments.

## Business details

`src/config/site.ts`: phone, WhatsApp number, email, ABN, opening hours, social links, insurance badge.

- **Email** is hidden until you set `confirmed: true`, so customers can't write to an inbox that doesn't exist yet.
- **`publicLiabilityInsured: true`** adds "Fully insured" to the homepage. Only set it while a policy is current.
- **ABN** appears in the footer when filled in.

## Services

Each service is a Markdown file in `src/content/services/`. The file name becomes the web address, e.g. `mulching.md` → `/services/mulching/`.

```yaml
---
title: Mulching                      # Page heading
shortTitle: Mulching                 # Used in menus, cards and the quote form
seoTitle: Garden Mulching Service in Perth | Earth Green   # ≤ 60 characters
metaDescription: …                   # ≤ 155 characters, shown in Google results
summary: One sentence for cards.
category: cleanups                   # regular | cleanups | property
order: 7                             # Sort order
icon: wheelbarrow                    # mower, hedge, weed, secateurs, rake, clean, wheelbarrow, leaves, trailer, key, sign, couch
image: ../../assets/photos/soil-trowel.jpg
imageAlt: Describe the photo for screen readers
includes: [ … ]                      # Bullet list "What's included"
goodFor: [ … ]                       # Optional
byArrangement: false                 # true shows an "ask us first" note
faqs:                                # Optional, also shown in Google as FAQ data
  - q: Question?
    a: Answer.
---
Body text in plain paragraphs.
```

**Tip:** if a line contains a colon followed by a space, wrap the text in quotes, e.g. `summary: "Note: this is quoted"`.

To **remove** a service, delete its file. To **pause** one temporarily, rename it to start with `_` (e.g. `_mulching.md`).

## Suburbs

`src/data/areas.ts`. Add or remove suburbs from `primaryAreas` (shown in full) or `nearbyAreas` (shown as tags). Adding `lat`/`lng` puts a suburb on the distance diagram.

## Adding a before & after job (genuine work only)

1. Take **before** and **after** photos from the same spot, landscape orientation. Avoid house numbers, number plates and faces.
2. **Ask the customer** if you may publish them.
3. Put both photos in `src/content/gallery/images/` with clear names, e.g. `2027-03-como-hedge-before.jpg`.
4. Run `npm run images` (or keep photos under ~2 MB). This also strips GPS location data from phone photos, which matters because it can reveal a customer's address.
5. Copy `src/content/gallery/_EXAMPLE.md` to a new file without the underscore (e.g. `2027-03-como-hedge.md`) and fill it in. `customerPermission: true` is required or the build stops.
6. Commit and push. The job appears on **Our work**. Set `featured: true` to also show it on the homepage (latest two featured jobs).

## Replacing stock photos

All current photos are licensed stock (see `src/assets/photos/CREDITS.md`) and are labelled as illustrative in the footer. Your own photos will build more trust:

- **Top priority:** a friendly photo of you at work (with branded shirt or vehicle if you have one). It suits the About page and could replace the homepage hero.
- Replace a file **with the same name** to swap it everywhere, or point a service's `image:` at a new file.
- Use landscape JPGs at least 1600px wide, then run `npm run images`.

## Reviews

Reviews are never typed into the site. They come from Google:

1. Set up / claim your [Google Business Profile](https://business.google.com) as a **service-area business** (hide your street address, list your suburbs).
2. Find your **Place ID** with Google's [Place ID Finder](https://developers.google.com/maps/documentation/places/web-service/place-id).
3. Set `PUBLIC_GOOGLE_PLACE_ID` in Cloudflare and redeploy. "See us on Google" and "Leave a review" buttons appear automatically.
4. To *display* reviews on the page, see "Google reviews" in [INTEGRATIONS.md](INTEGRATIONS.md).

## Wording guidelines

- Keep claims verifiable: no "Perth's #1", no years of experience or job counts unless true.
- Avoid environmental claims ("eco-friendly", "sustainable") unless you can back them up. Australian Consumer Law treats unsupported green claims as misleading.
- Write like you talk to customers: friendly, plain Australian English, short sentences.
- Mention suburbs and services naturally. Don't stuff keywords.
