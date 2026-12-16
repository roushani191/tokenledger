# Architecture

```mermaid
flowchart TD
    Browser["Browser and editable workloads"] --> API["Node HTTP API"]
    API --> Intake["OpenAI structured intake"]
    API --> Engine["TypeScript cost engine"]
    API --> DB["PostgreSQL"]
    API --> Email["Resend"]
    API --> Card["Open Graph PNG"]
    Intake --> API
    Engine --> API
```

The manual form stores up to eight rows in browser storage. Optional AI intake sends a bounded description through the server. The server requests schema-constrained JSON and validates fields again, including model membership and token limits. The browser shows the inferred fields for user review. The calculation endpoint validates the reviewed values and invokes the deterministic engine. It stores the complete, version-dated report as a JSON snapshot. A public UUID identifies the snapshot, which has no lead data. A separate table holds leads and alert or call intent. The share page emits absolute social metadata and an on-demand PNG, then loads the same report snapshot.

Vanilla browser JavaScript keeps the initial payload small and needs no client runtime framework. Strict TypeScript covers the catalog, validation and calculations shared by browser and server. The HTTP and DOM layers use native JavaScript APIs because the small route set and form interactions need minimal abstraction. PostgreSQL provides shared durable storage and atomic counters. Local development uses the same storage contract on SQLite.

Every intake call is limited to a 2,400-byte description, a fixed system prompt and schema, 2,000 generated tokens, reasoning effort none, and a ten-second timeout. There are no tools or automatic retries. A fixed API unit rate and a conservative $0.01 reservation cover the bounded request under the linked GPT-6 Luna standard pricing. The database atomically admits at most 500 calls per UTC day per deployment database. Failed calls consume their reservation. Run a dedicated key through this one database, use the standard text service tier, and recheck the bound before changing model, prompt, rates, or output limit. Add a provider-side credit limit where available. Each IP also has daily route-specific limits: 12 intake, 100 reports, and 8 lead submissions. The browser can compute locally through an intake or storage outage. For production, use the direct peer IP unless the trusted edge rewrites or appends the rightmost forwarded IP and origin egress prevents bypass.

The engine evaluates keep/switch/route plans independently. A switch changes the base model on the whole line. A routing scenario keeps the original model on complex traffic and assumes easy traffic for classification (40%), chat and summarisation (25%), and RAG (20%). These splits are heuristics for workflows with identifiable routine requests. Code and agentic work need sampled evidence before applying a split. The engine estimates batch and live caching on nonoverlapping traffic and compares combined pricing against cache-only. It models five-minute writes where charged, 80% reuse on eligible live traffic, and one explicit Gemini cached prefix active for up to 720 hours, bounded by 0.05 hours per live request. The model uses 4,096 tokens as a conservative screening floor for providers where exact prefix requirements vary. A 20% hypothetical commitment is applied once to residual spend and displayed separately.

At 10,000 reports per day, deploy multiple stateless web instances sharing a pooled database. Cache immutable reports and generated PNGs at the edge. Queue email delivery with idempotency and exponential retry and expire old rate buckets. Add a managed budget limiter and correlate availability, timeouts, lead delivery, and share loads. Partition report storage only if write volume or retention demands it. Log operational counters without storing intake descriptions.
