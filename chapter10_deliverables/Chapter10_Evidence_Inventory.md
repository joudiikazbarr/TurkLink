# TurkLink – Chapter 10 Evidence Inventory

**Prepared:** 22 December 2026. Paths under `evidence/` are relative to `chapter10_deliverables/`. Repository files are on `main` `211b8b1`.

## Available evidence

| File / location | What it shows | Supports | Type | Usable? | Notes |
|---|---|---|---|---|---|
| JN-136-Test-Sign-out-and-Session-Handling.md (repo, main) | Manual sign-out/session results on the deployed app (5 PASS, 1 NOT VERIFIED) | CH10-AU-01 to AU-05, CH10-15-01 | Written test report | Yes – written record only | No screenshots. The lead '4 PASS, 1 FAIL, 1 NOT VERIFIED' matches neither version: first version c2a7f60 (10 Dec) = 5 PASS (TC-02 'PASS – observed behavior'), 1 'OBSERVED – REVIEW REQUIRED' (TC-04); current 69f8549 (14 Dec) = 5 PASS, 0 FAIL, 1 NOT VERIFIED (TC-02). |
| JN-36_Final_Test_Report.md (repo) | Manual product ownership, edit, delete (7/7 passed) | CH10-04-01 to 04-05, CH10-15-02, 15-03 | Written test report | Partly – environment and commit not recorded | No screenshots. |
| JN-43-Test-Report.md (repo) | Manual search/filter/empty results; 'Partially Verified' | CH10-05-06, 06-04 to 06-09, 07-01 to 07-07, 15-04 to 15-07 | Written test report | Partly – environment not recorded | Screenshots were shared in a conversation and are not available. |
| JN-71_Test_Text_Messaging.md (repo) | Manual messaging on the demo-only UI ('merhaba') | CH10-12-01 to 12-04 | Written test report | Yes, but historical (pre-PR #76/#77) | No screenshots. |
| JN-78_Test_Product_Comparison.md (repo) | Local comparison tests on main b662307, all passed | CH10-08-01 to 08-12 | Written test report | Yes | Supported by the screenshots and JSON below. |
| evidence/jn78-local/usd-compare-4.png | Compare Products page with 4 products, USD prices, 7 approved rows | CH10-08-01 to 08-03 | Screenshot (local) | Yes – data matches JN-78 report | Commit not embedded in the file; time-matched (22 Dec 14:18) to the JN-78 retest. Older screenshots with EUR/TRY data in the session workspace were NOT used because they do not match the report. |
| evidence/jn78-local/usd-tc05-*.png, usd-tc05-after-reload.png | Comparison selection before/after refresh, user switch | CH10-08-05 | Screenshots (local) | Yes | Same note on commit. |
| evidence/jn78-local/usd-results.json, usd-tc05-results.json | Raw scripted results for JN-78 TC-01 to TC-10 and TC-05 | CH10-08-01 to 08-10 | Raw result file (local) | Yes | Contains local test account emails (no passwords). |
| JN-123_Basic_Performance_Testing_Report.md (repo) | Local performance timings on main 75889a8 | CH10-04-10, 05-04, 05-08, 06-12, 08-16, 10-06 | Written test report | Yes – local only |  |
| Test-Chat-Attachments.md (repo) | Local attachment preview tests on badd9ea; production BLOCKED | CH10-12-05, 12-06, 13-01 to 13-08, 14-01 | Written test report | Yes – local stand-in only | No screenshots. |
| Test-Price-Request-Visibility-and-Access-Restrictions.md (repo) | Mapping of 17 cases to automated backend tests | CH10-09-05, 10-04 | Written test report | Yes | Counts are automated tests, not extra manual tests. |
| Verify-Application-Reliability.md (repo) | Local repetition and error handling on main f8233ea | CH10-AU-08, 03-04, 09-02 to 09-04, 10-03, 12-07, 12-08, 14-02, 15-16 | Written test report | Yes – local only | Raw logs exist only in an ephemeral session workspace (not archived). |
| docs/SECURITY_VERIFICATION_REPORT.md (repo) | Local security/access verification on main 1cdf303 | CH10-AU-07, 10-08, 15-08 to 15-15, 15-21 | Written test report | Yes – local only | Raw logs not archived. |
| evidence/production/TurkLink_Production_Testing_Report.md | Production smoke test of main 211b8b1, 22 Dec 2026; verdict NOT READY | All PRODUCTION rows | Written test report | Yes | NOT in the repository; copied here from the session workspace. |
| evidence/production/prod-api-results.json | Raw production API results A-01 to A-23 | Production API rows | Raw result file | Yes | No credentials inside. |
| evidence/production/prod-e2e-results.json | Raw production browser results P-01 to P-21, console and API logs | Production browser rows | Raw result file | Yes | Many FAILs here are timeouts caused by the Vercel challenge; the report classifies them as BLOCKED. |
| evidence/production/prod-importer-ui-results.json | Raw browser re-check U-01 to U-07 with Vercel 403 challenge | CH10-01-02, 01-05, 05-02, 06-03, 12-11 | Raw result file | Yes |  |
| evidence/production/ui-U-02.png | Production Products page: 'Something went wrong', 0 products; fixed badges 3 and 5 | CH10-05-02, 12-11 (BUG-01, BUG-03) | Screenshot (production) | Yes | Shows the label 'PRODTEST Importer' only; no credentials. |
| GitHub Actions CI runs (51102013852 main; 51127797787 PR #93; 51133106808 PR #94; 51149485080 PR #95) | Backend and frontend test counts and results | All AUTOMATED rows; Test Summary section A | CI log | Yes | Logs retrieved via the GitHub API on 22 Dec 2026. |
| evidence/automated-test-runs/*.log | Local verbose re-runs: every backend and frontend test name, main 211b8b1 and PR #95 c5e803a | Test Summary section A | Local test log | Yes | Counts match CI exactly. |
| CI runs 50873378919, 50873946639 (PR #89) | 1 failing backend test (500 != 400) | BUG-09 | CI log | Yes |  |

## Missing evidence

| Item | Status | Notes |
|---|---|---|
| Postman collections / exports | **NOT FOUND** | No Postman files in the repository or its history. Do not claim Postman testing. |
| Screenshots for JN-36, JN-43, JN-71, JN-136, chat attachments, JN-122, JN-125 | **NOT FOUND** | None committed; JN-43 says its screenshots are not embedded. |
| Jira test records | **NOT VERIFIED** | No Jira access in this audit. |
| Production retest after PRs #93, #94 and #95 are deployed | NOT COMPLETED | Needed for workflows 5 (speed), 9, 10, 12, 13 and 14 |
| Production chat-attachment checks PROD-01 to PROD-08 | NOT COMPLETED | Needs BUG-02 fixed in production |
| Render deployed commit and logs (D-04, D-05) | NOT COMPLETED | Needs an authorized team member with dashboard access |
| Vercel Firewall / challenge logs (BUG-03) | NOT COMPLETED | Needs Vercel dashboard access |
| Production browser checks in a normal (non-automated) browser | NOT COMPLETED | Products, delete, filters, comparison refresh, session refresh |
| JN-136 TC-02: direct protected URL after sign-out | NOT VERIFIED | Manual retest |
| JN-43 controlled retest of MS-02, MS-04, MS-05, MS-07, VA-03 and VA-04 | NOT VERIFIED | Manual retest with screenshots |
| Environment and version for JN-36, JN-43 and JN-71 | NOT FOUND | Ask the testers |
| Screenshots for the manual reports | NOT FOUND | Capture during the retests |
| Archived raw logs for JN-122, JN-123 and JN-125 | NOT FOUND (not archived) | Exist only in an ephemeral session workspace |
| Automated tests for filters, product edit, My Products and refused sign-in | NOT FOUND | Recorded as test gaps |

## Integrity notes

- Every file in `evidence/` is a copy of an existing artefact. None was created or edited for this audit.
- The `evidence/` files were scanned for secrets. They contain no passwords, tokens or keys. The only match was the warning "SUPABASE_URL, SUPABASE_SECRET_KEY not set", which names variables and holds no values.
- The JN-78 JSON contains local test account emails (`@local.test`, no passwords). The production files contain no account details.
- Earlier JN-78 screenshots in the session workspace (EUR/TRY prices, "0 pcs") were **not** used: they do not match the final JN-78 report data.