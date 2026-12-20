# Build log

## Day 1 — 2026-12-16

Day 1 — 2026-12-16

Hours worked: 2

Shipped today: I set up TokenLedger locally, calculated a sample workload, and verified that the savings report opened from its copied link in a new tab. I ran `npm test` and all 15 tests passed.

Learned: The report-sharing feature needs the browser address to match the app’s configured origin. The `127.0.0.1` address initially showed the estimate without a share button, but switching to `localhost` resolved it.

Stuck on: No remaining blockers for the local calculator and share-link checks.

Tomorrow: Calculate a sample workload’s expected cost by hand and compare it with the app. Check how batch pricing and prompt caching affect the estimate.

## Day 2 — 2026-12-17
Hours worked: 1
Shipped today: I tested a single GPT-6 Luna workload. TokenLedger showed $55.00 in current monthly spend, $9.65 in prompt caching savings, $11.00 in batch savings, and $34.35 in optimized monthly spend. [Add your npm test result.]
Learned: Batch pricing applies to the 40% of requests that can wait. The caching estimate uses the remaining live requests, so the two discounts apply to separate traffic.
Stuck on: No blockers in today's calculator check.
Tomorrow: Test the plain-English AI intake, verify that inferred fields are editable, and check the manual fallback.

## Day 3 — 2026-12-18
Hours worked: 2
Shipped today: I tested the plain-English AI intake with a sample workload. I reviewed the extracted fields, edited an estimated value, and calculated the savings report.
Learned: The intake uses details from the description and estimates missing values. Reviewing those estimates matters because they affect the final cost calculation.
Stuck on: AI intake initially showed an unavailable message because the OpenAI API key was missing from my PowerShell session. I configured the key and continued testing.
Tomorrow: Conduct three customer interviews and document their feedback in `CUSTOMER_CONVERSATIONS.md`.

## Day 4 — 2026-12-19
**Hours worked:** 3
**Shipped today:** I pushed TokenLedger to GitHub, deployed it on Render, and confirmed that the live calculator displayed a savings estimate.
**Learned:** The calculator can display an estimate even when the deployed server cannot save a shareable report.
**Stuck on:** Report sharing is unavailable on the live app. I still need to check the production configuration and retest the public link.
**Tomorrow:** Troubleshoot report sharing, verify a public report link, and conduct three customer interviews.

## Day 5 — 2026-12-20
**Hours worked:** 4
**Shipped today:** I verified report sharing on the live Render deployment. I generated a savings report, copied its public link, and opened it successfully in an incognito window. I also updated `CUSTOMER_CONVERSATIONS.md` with student feedback and three proposed improvements: clearer input-token guidance, a batch eligibility example, and a quality check before switching models.
**Learned:** A report link can be tested in a separate browser session to confirm it works for another visitor. The student feedback also showed where clearer guidance could help users interpret the estimate.
**Stuck on:** Mobile Lighthouse and live report email still need to be verified.
**Tomorrow:** Run mobile Lighthouse, check report email, finish `RETRO.md`, and verify the repository and live app links before submission.

## Day 6 — 2026-12-21
**Hours worked:** 2
**Shipped today:** I ran mobile Lighthouse on the live TokenLedger homepage. It scored 100 in Performance, 100 in Accessibility, 96 in Best Practices, and 100 in SEO. I configured Resend on Render and verified that a report email arrived at my test address and opened the same savings report.
**Learned:** Report sharing and report email are separate flows. I checked the report URL and email delivery independently.
**Stuck on:** The Resend test sender supports delivery to my account address. Sending to other users requires a verified sending domain.
**Tomorrow:** Keep the live app available for review and check for submission confirmation.