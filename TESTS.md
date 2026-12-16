# Tests

Run `npm ci`, then `npm test` using Node 24. The test script compiles TypeScript and runs the Node test runner. CI also runs lint and strict type checking.

| File | Test coverage |
|---|---|
| test/engine.test.js | Input and output list cost use separate rates |
| test/engine.test.js | Candidate options respect task tiers and the frontier floor |
| test/engine.test.js | Cache and batch use disjoint traffic and add up exactly to the selected savings |
| test/engine.test.js | Model switching uses the replacement pricing for subsequent levers |
| test/engine.test.js | Zero deferrable share yields zero batch savings |
| test/engine.test.js | Routing is exposed for eligible chat and disabled for a frontier-only requirement |
| test/engine.test.js | Already efficient low-volume workloads can yield zero savings |
| test/engine.test.js | Valid intake keeps allowed inferred flags |
| test/engine.test.js | Intake rejects unknown model IDs and unexpected fields |
| test/engine.test.js | Intake rejects fractional counts, invalid percentages and unknown flags |
| test/engine.test.js | Candidates respect model output limits |
| test/server.test.js | Create, email and reopen a report, verify PNG and social tags, and confirm private details stay private |
| test/server.test.js | Mocked AI schema response succeeds, invalid response falls back and IP limiter blocks further requests |
| test/server.test.js | Manual estimate works without provider keys and rejects invalid workloads |
| test/server.test.js | Atomic daily budget admits 500 of 520 concurrent reservation attempts |

The HTTP tests use in-memory SQLite and mocked upstream calls. The PostgreSQL adapter and live email/AI delivery need a production smoke test with configured credentials.
