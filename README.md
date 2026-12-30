# Invoice Maker

Free, unlimited, mobile-first invoice and estimate maker. Works offline as a PWA and keeps every record on the device in `localStorage`.

This is an independent, no-paywall replica of the core workflow in Invoice Maker by Saldo Apps: invoices, estimates, one-tap convert, clients, saved items, tax, payments, reports, PDF export, and send options.

## Features

- Invoices (`INV-1001`) and estimates (`EST-1001`) with due terms, discounts, tax-exclusive or tax-inclusive math, shipping, and live totals
- One-tap **Convert to Invoice**
- Business profile, logo, digital signature, Classic / Modern / Minimal templates, accent color, and payment instructions
- Clients, saved items, payment status (Draft, Sent, Paid, Partial, Overdue), and reports
- Client-side PDF, print, native share, shareable `#view=` links, email, and SMS
- JSON backup export / import
- Relative asset paths so the built app runs at `/` and at a GitHub Pages subpath such as `/Invoice-Maker/`

The home-screen icon and in-app emblem show a Plumbing Co. invoice illustration. The business profile in Settings stays fully editable.

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

GitHub Pages deploys from `main` via `.github/workflows/deploy-pages.yml`.
