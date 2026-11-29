# Pre-launch checklist

Work through this before the site goes public on earthgreen.com.au. Nothing here is optional unless marked.

## Business facts (src/config/site.ts)
- [ ] Phone **0447 911 809** confirmed current (taken from the original flyer)
- [ ] WhatsApp works on that number (send yourself a test from the site)
- [ ] `aidan@earthgreen.com.au` mailbox created, test email received → set `email.confirmed: true`
- [ ] Trading name (`legalName`) matches ABN record; ABN added (recommended)
- [ ] `publicLiabilityInsured` set to `true` **only** if you hold a current policy
- [ ] Opening hours added (optional)

## Content review
- [ ] Read every page aloud. Does it sound like you, and is every statement true about how you work? Pay attention to the About page, the four "Why Earth Green" promises, the FAQs and the service descriptions ("What's included", "We don't handle hazardous materials…", "no lock-in contracts", "work while you're out").
- [ ] Remove any service you don't want to offer yet (e.g. mulch supply, verge mowing)
- [ ] Service suburbs list is right
- [ ] Privacy policy reviewed (retention period: 12 months for unsuccessful enquiries; adjust if needed)
- [ ] Ideally: replace the About page photo / homepage hero with a genuine photo of you at work

## Enquiry pipeline: test before collecting real data
- [ ] At least one delivery channel configured (email via Resend and/or webhook)
- [ ] Webhook receiver verifies the HMAC signature
- [ ] If storing photos: R2 bucket created, **not public**, lifecycle deletion rule set
- [ ] Turnstile keys added; form shows the spam check
- [ ] Rate-limit rule on `/api/enquiry` (once domain is on Cloudflare)
- [ ] Set `ENQUIRY_MODE=live` on a **preview** deployment first and submit 3 test enquiries:
  - [ ] minimal (name, phone, suburb, service, description)
  - [ ] with email + preferred date + 3 photos (including an iPhone HEIC)
  - [ ] with `?utm_source=test` in the URL → check attribution arrives
- [ ] Each arrives once, with photos, within a minute; reply-to works on the email
- [ ] Turn off one channel deliberately → enquiry still arrives via the other
- [ ] Break both (wrong URL) → visitor sees "please call or WhatsApp" message, not a fake success
- [ ] Delete the test data from your inbox / CRM / sheet / bucket
- [ ] Then set `ENQUIRY_MODE=live` on Production

## Domain & SEO
- [ ] earthgreen.com.au transferred, nameservers on Cloudflare, custom domain added to Pages, HTTPS working
- [ ] `www` redirects to the bare domain
- [ ] Email DNS records (MX, SPF, DKIM, DMARC) in place and tested
- [ ] `PUBLIC_ALLOW_INDEXING=true` on Production → redeploy → check `https://earthgreen.com.au/robots.txt` allows crawling
- [ ] Google Search Console verified, sitemap submitted
- [ ] Google Business Profile: service-area business, suburbs listed, website link with UTM tags, `PUBLIC_GOOGLE_PLACE_ID` set
- [ ] GA4 property created, `PUBLIC_GA_ID` set, key events marked (see INTEGRATIONS.md)

## Final checks (run on the live domain)
- [ ] `BASE_URL=https://earthgreen.com.au npm run test:e2e` passes. **Note:** it submits test enquiries, so run it while `ENQUIRY_MODE=test` or delete the results afterwards.
- [ ] Phone link dials from your mobile; WhatsApp opens with the pre-filled message
- [ ] Share the homepage link in a message → preview image and title look right
