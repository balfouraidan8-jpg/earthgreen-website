# Project memory

## Product intent & audience

- Astro-built marketing site for "Earth Green" — a landscaping/green services business.
- Home page flows: service categories → "Why Earth Green" (before/after section removed).
- Services page retains before/after photos under individual services (intentionally kept).

## Brand personality & voice

- Friendly, service-oriented tone inferred from "Why Earth Green" section naming.

## Visual design & UX direction

- Home uses distinct content sections (services, value/why-us); gallery-style before/after showcase no longer desired on home.
- Before/after comparison patterns currently only on services page — user may later want them removed there too.

## Decisions, constraints & rationale

- Removed "Before & after / Completed work" section from home per user request; deleted its now-unused component file.
- Deliberately scoped removal to home only (services page before/after left untouched) — verify scope before touching other pages.

## Open questions & assumptions

- Does the user want before/after imagery removed from the services page as well?
- Are there other pages referencing the removed section component that need cleanup?