# TokenLedger

TokenLedger estimates the cost of LLM workloads for engineers and founders paying for inference. It compares model changes, routing, caching, and batch pricing, then provides a shareable estimate without requiring an account.

## Screenshots

![Landing](docs/screenshots/landing.png)
![Workload editor](docs/screenshots/workloads.png)
![Savings report](docs/screenshots/results.png)

[Demo video](docs/demo.mp4) · [Mobile report](docs/screenshots/mobile-report.png) · [Social preview](docs/screenshots/social-preview.png)

## Quick start

Requires Node.js 24.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:3000. The manual path and share links use local SQLite without API keys. Copy .env.example to .env to configure integrations. Set OPENAI_API_KEY for AI intake. Set RESEND_API_KEY and REPORT_FROM_EMAIL to send mail from a verified Resend sender.

For Render, connect the public repository and use render.yaml or run the build command `npm ci --include=dev && npm run build` and the start command `npm start`. Set DATABASE_URL to an owned PostgreSQL database, PUBLIC_ORIGIN to the actual HTTPS origin, NODE_ENV to production, and RATE_SALT to a random secret. Set TRUST_PROXY=1 only when the ingress configuration matches ARCHITECTURE.md. Run intake and email smoke tests against the live URL. Deployment URL pending authenticated hosting setup.

## Decisions

1. Kept the cost engine deterministic and shared between browser and server to support instant, reproducible calculation.
2. Used per-task screening tiers so a low price cannot override a quality floor.
3. Priced batch and live cache traffic independently to avoid assuming that providers stack discounts.
4. Stored public snapshots separately from email and company details so share links never expose contact data.
5. Reserved a bounded call slot before AI requests so retries, concurrent workers, and malformed provider responses cannot bypass the daily limit.

See [tests](TESTS.md), [architecture](ARCHITECTURE.md), and [pricing](PRICING_SOURCES.md).
