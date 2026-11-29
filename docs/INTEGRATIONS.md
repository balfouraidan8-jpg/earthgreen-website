# Integrations & automation architecture

The public website is deliberately **thin**. It shows information and hands each enquiry to systems you control. It never stores customer data and contains no admin tools.

```
 Visitor ──► earthgreen.com.au (static pages, Cloudflare CDN)
                 │  quote form (POST /api/enquiry)
                 ▼
        Enquiry function (Cloudflare)
        validate · spam-check · reference no.
                 │
     ┌───────────┼──────────────────┐
     ▼           ▼                  ▼
  Email      Signed webhook     Private R2 bucket
 (Resend)   (enquiry.created)    (customer photos)
                 │
                 ▼
     n8n / GoHighLevel / Earth Green business system   ◄── PRIVATE: separate login, separate hosting
       ├─ CRM contact + lead (with lead source)
       ├─ Google Sheets / Excel backup row
       ├─ Auto-reply SMS / email to customer
       ├─ Digital quote → job → calendar (Google / Outlook)
       ├─ Invoice
       └─ Review request after job completion
```

**Nothing is connected yet.** Each channel switches on only when its secret is added in Cloudflare (see [DEPLOYMENT.md](DEPLOYMENT.md)), and nothing is delivered at all until `ENQUIRY_MODE=live`.

## The enquiry contract: `earthgreen.enquiry.v1`

Every delivered enquiry has this exact JSON shape, defined in `src/lib/enquiry/schema.ts` and `deliver.ts`. Build automations against it.

```json
{
  "schema": "earthgreen.enquiry.v1",
  "reference": "EG-20261129-K7Q4",
  "receivedAt": "2026-11-29T02:14:07.512Z",
  "source": "website",
  "fields": {
    "name": "Sam Citizen",
    "phone": "+61412345678",
    "phoneDisplay": "0412 345 678",
    "email": "sam@example.com",
    "suburb": "Como",
    "service": "hedge-trimming-and-shaping",
    "serviceLabel": "Hedge trimming & shaping",
    "description": "Front hedge along the driveway, about 12m long and 1.5m high.",
    "preferredDate": "2026-12-05",
    "contactMethod": "sms"
  },
  "attribution": {
    "landingPage": "/services/hedge-trimming-and-shaping/",
    "referrer": "https://www.google.com/",
    "utmSource": "google",
    "utmMedium": "cpc",
    "utmCampaign": "hedges-summer",
    "gclid": "…",
    "firstSeen": "2026-11-29T02:09:51.000Z",
    "submittedFrom": "/contact/"
  },
  "photos": [
    { "filename": "IMG_2041.jpg", "contentType": "image/jpeg", "size": 1834221,
      "storageKey": "enquiries/EG-20261129-K7Q4/photo-1.jpg" }
  ]
}
```

Notes:
- `phone` is always E.164 (`+614…`), ready for SMS APIs.
- `email`, `preferredDate` may be `null`. `service` may be `"not-sure"`.
- `contactMethod` is one of `phone | sms | whatsapp | email`. Use it to pick the auto-reply channel.
- `attribution` fields are present only when known.
- `storageKey` is present only when the private R2 bucket is configured.
- `reference` is unique and sent as the `Idempotency-Key` header. Use it to ignore duplicates if a delivery is retried.

## Webhook security

Requests carry:

| Header | Value |
|---|---|
| `X-EarthGreen-Event` | `enquiry.created` |
| `X-EarthGreen-Timestamp` | Unix seconds |
| `X-EarthGreen-Signature` | `sha256=` + HMAC-SHA256(secret, `timestamp + "." + rawBody`) in hex |
| `Idempotency-Key` | the enquiry reference |

**Always verify the signature** and reject timestamps older than 5 minutes. Node.js example (works in an n8n Code node):

```js
const crypto = require('crypto');
function verify(rawBody, headers, secret) {
  const ts = headers['x-earthgreen-timestamp'];
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
  const given = headers['x-earthgreen-signature'] ?? '';
  return given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
```

## Recipe: n8n (self-hosted or n8n Cloud)

1. **Webhook** node (POST, "Raw body" on) → copy its production URL into `ENQUIRY_WEBHOOK_URL`.
2. **Code** node: signature check (above). Stop if false.
3. **Google Sheets / Microsoft Excel** node: append a row (reference, date, name, phone, suburb, service, source). This is your backup ledger.
4. **CRM** node (HubSpot, Pipedrive, GoHighLevel, or your own system's API): upsert contact by phone, create a lead with `attribution.utmSource` as lead source.
5. **Switch** on `fields.contactMethod` → **auto-reply**:
   - SMS via Twilio / ClickSend / MessageMedia (Australian sender ID): *"Hi Sam, thanks for contacting Earth Green about hedge trimming. We'll be in touch shortly. Ref EG-20261129-K7Q4."*
   - Email via Gmail / Outlook / Resend.
   - WhatsApp requires the WhatsApp Business API (Meta-approved message templates).
6. Later: when a quote is accepted in your business system → **Google Calendar / Outlook Calendar** event → after job marked complete, wait 1 day → **review request** SMS/email with the `writeUrl` link (see below). Send at most one request per job and honour opt-outs, as the privacy policy says.

## Recipe: GoHighLevel

GoHighLevel can receive the webhook via an **Inbound Webhook** workflow trigger. Map `fields.*` to contact fields and `attribution.utmSource` to the contact's source. GHL then handles auto-replies, pipeline stages, calendar booking and review requests natively. Verify the signature in a Custom Code step, or put n8n in front to verify and forward.

## Lead source tracking

`src/scripts/attribution.ts` captures UTM tags, `gclid`/`fbclid`, the external referrer and the landing page in **sessionStorage** (no cookies), and sends them only when the visitor submits the form.

Tag your marketing links so sources show up, e.g.:
- Flyers / QR codes: `https://earthgreen.com.au/?utm_source=flyer&utm_medium=print&utm_campaign=vicpark-letterbox`
- Google Business Profile website link: `?utm_source=google&utm_medium=organic&utm_campaign=gbp`
- Facebook posts: `?utm_source=facebook&utm_medium=social`

## Analytics (Google Analytics 4)

Set `PUBLIC_GA_ID`. These events are sent (and also pushed to `dataLayer` for Google Tag Manager):

| Event | When | Param |
|---|---|---|
| `quote_click` | Any "Free quote" button | `location` |
| `call_click` | Any phone link | `location` |
| `whatsapp_click` | Any WhatsApp link | `location` |
| `generate_lead` | Quote form submitted successfully | `service` |

In GA4, mark `generate_lead`, `call_click` and `whatsapp_click` as **key events** (conversions). If you run Google Ads, import them.

## Google reviews

The page component `ReviewsPanel` already accepts genuine reviews: `reviews: { author, rating, text, relativeTime }[]`. To show live Google reviews:

1. Google Cloud → enable **Places API (New)** → create an API key restricted to that API.
2. Fetch at **build time** (keeps the key off the public site), e.g. in `src/lib/reviews.ts`:
   `GET https://places.googleapis.com/v1/places/{PLACE_ID}?fields=rating,userRatingCount,reviews` with headers `X-Goog-Api-Key` and `X-Goog-FieldMask`.
3. Pass the result to `<ReviewsPanel reviews={…} />` on `/reviews/` and the homepage. Show reviews unedited, including author attribution as Google requires. Rebuild daily with a Cloudflare deploy hook triggered by a free cron (e.g. n8n schedule) to stay fresh.
4. Only add `aggregateRating` structured data if it comes from these genuine reviews. Never hard-code ratings.

## Keeping public and private separate

- The website repo contains **no** customer data, credentials or admin pages, and should stay that way.
- Build the business management system as a **separate** app/repo with its own authentication (e.g. on a subdomain like `app.earthgreen.com.au`, protected by Cloudflare Access or proper login).
- The only link between them is the signed webhook (and, optionally, the private R2 bucket, read with a separate scoped API token).
