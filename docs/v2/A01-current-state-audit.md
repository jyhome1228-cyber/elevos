# A01 — ELEVOS 2.0 existing system audit

Date: 2026-12-03 KST. Baseline main commit: 030b5d4a159c453f6b021ee78b201612efce8e20.

## Scope and evidence
Static inspection of repository tree (67 entries, including directories), index.html, README.md, cloud-save.js, functions/index.js, firestore.rules, QA-Q10.md and docs/performance/P01-audit.md. No live browser, production Firestore or analytics test executed. README contains historical descriptions and is not authoritative for current gameplay values.

- index.html: 2,282,424 bytes in tree; retrieved text 2,183,062 characters; 25 script tags, 456 style tags, 1,292 named function declaration pattern matches, 1,250 distinct names. Duplicate names may be intentional overrides or separate scopes; audit execution order before extraction.
- cloud-save.js: revision manifests, delta groups, offline backup, retry/reconciliation and account restore routines present.
- functions/index.js: account and coupon endpoints; no verified authoritative match settlement endpoint.
- firestore.rules: career owner read/create/update permitted; review trust boundary before rewarding direct play.
- Existing public pages, account, admin, tutorial, diagnostics and visitor tracking present. Actual acquisition funnel and production performance unmeasured.

## Feature inventory and disposition
| System | Direction |
|---|---|
| Account, coach identity, player IDs, cards, rarity, enhancement, levels, balances, career history | Preserve; no destructive migration or rebalance without explicit decision |
| Starting XI, substitutes, reserve squad, formation, tactics | Preserve rules; redesign interaction |
| Packs, opening, trade, enhancement, player growth | Preserve mechanics; simplify UI |
| League, cup, fixtures, standings, rewards | Preserve; common match settlement contract |
| Existing simulation and events | Maintain; isolate with regression tests |
| Direct 2D play | New independent Canvas prototype, user vs AI, practice only until validated |
| Salary, injury, stamina, finances, missions, hall | Audit complexity; consolidate navigation without deleting data |
| Public landing, signup, guides, feedback, admin | Preserve routes; improve discovery and onboarding |

## Priorities
P0: preserve save schema and player identity; map runtime call graph; isolate common match inputs and results; establish test data and no production writes; authoritative or validated idempotent settlement before competitive rewards.
P1: shared UI tokens, FIFA Online 2 interaction reference with original visual assets; large-inventory and save recovery regression; measure visits, signup and first match funnel.
P2: mobile experience and advanced direct play features after core loop validation.

## Branch policy
v2-development created from main. Keep production main unchanged until integration review. Branch isolation does not isolate Firebase: use emulator or separate test project before live tests. Do not connect new reward paths to production before validation. No forced installation; browser popup remains supported with ordinary browser fallback.

## Next
A02: reference analysis (2011-era FIFA Online 2 layouts, navigation, squad interaction, match entry); A03: feature retain/merge/hide matrix; A04–A07: IA, flows, data preservation and environment setup. A01 is static inventory baseline, not completed runtime QA. Open items: exact save schema and current balance values, active function overrides, production analytics, actual browser performance and account recovery.
