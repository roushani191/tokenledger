# Retrospective working notes

These notes describe the initial Codex-assisted build. The assignment calls for a personal retrospective after the full six-day window. Add first-hand observations and verify any claims before submission.

## 1. Hardest bug and diagnosis

The cache and batch test initially expected savings from a prefix shorter than the selected model's configured cutoff. The next test fixture used a model with both discounts and initially expected the amount of traffic going into batch to be the discount itself. The actual batch saving was $11, half of the $22 in traffic that moved into batch. The corrected fixture checks each of those quantities independently and reconciles all modeled savings with the final cost.

## 2. Reversed decision

The initial engine applied a sequential discount to a combined cost figure. The revised engine recomputes live and delayed traffic separately and compares that combined result with cache-only. This preserves cache savings when shifting traffic to batch would be a worse deal.

## 3. Intake prompt evolution

A mocked output with negative request volume demonstrated the need to validate both ranges and field names after receiving the provider's JSON. The prompt explicitly asks the provider to list uncertain fields, and the UI marks them for review. There is no live early-version prompt result yet. Add a real failed example after the API smoke test.

## 4. Use of AI coding tools

Codex researched public pricing documentation, implemented the first version, wrote validation and tests, and captured screens from the running app. A generated unit-test expectation initially confused batch volume cost with batch savings. The arithmetic was corrected against a hand-calculated fixture and the full tests were rerun.

## 5. Self-rating

Pending the author's personal assessment of discipline, code quality, design sense, problem-solving, and product thinking. Rate each from 1–10 and explain it using the actual six-day work.
