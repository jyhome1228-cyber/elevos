# ELEVOS 2.0 — Phase 1 / A02: guarded market purchase command

Date: 2026-12-20 KST
Branch: `refactor/elevos-2-simplified-core`
PR: #7 (draft, not released)

## Implementation

- `core/career-commands-a02.mjs` adds a synchronous, framework-neutral command executor. It validates the command contract, checks current state immediately before mutation, blocks duplicate/re-entrant tokens, checks a postcondition and requires a successful persistence callback. A partial mutation or failed save invokes rollback; a potentially incomplete save also invokes compensation. If rollback or compensation cannot be confirmed, it fails closed for the rest of the current gateway instance.
- `validateMarketPurchase` validates manager ID, source player ID (including ID 0), enhancement grade +1 through +8, safe integer internal fee and available balance. UI LP formatting remains unchanged.
- `ui/classic-market-r44.js` connects the **existing** normal-player +1..+8 purchase confirmation to this executor after the standalone ES module loads. Current search, page markup, cards, face handling, quotes, LP formatting, confirmation dialog and result UI are preserved. Confirmation still checks the same selected player, manager, card source, fee, balance and page before executing.
- If the module is unavailable, the original tested purchase/rollback path is retained for compatibility. This fallback is not yet eliminated; availability and UI parity should be checked before release.
- `tests/career-commands-a02.test.cjs` exercises synthetic ID 0, invalid/stale quote/balance, single-flight, in-session replay, failed mutation, failed verified save, successful compensation, recovery-required lockout, invalid postconditions and UI bridge source presence.
- The isolated branch GitHub Actions workflow runs new tests as well as preexisting classic squad and market regressions.

## Limitations and safety gates

1. In-session duplicate token prevention is **not** server-side idempotency. It does not prevent races from another browser tab, another device, network retries or malicious clients.
2. A local `save(true)` confirmation is **not** proof of durable Firestore synchronization. Backend authoritative purchase ledger and conflict resolution are still future requirements.
3. No changes to production main, deployed site, real user careers, Firestore or saved account balances. No production browser interaction was performed.
4. Current buy/lock/enhance/upgrade code outside this single market purchase path still uses legacy mutation flow. Each must be moved only after dedicated test fixtures and rollback checks.
5. Phase 1 is not complete until player lineup and PT actions have their own validated commands, save/restore fixture parity (v1/v2 and cloud manifest 1/2), isolated emulator tests and browser screenshot tests.

## Next steps

- A03: refactor squad lineup assignment and PT into isolated commands, using the existing mutable player identity only inside explicit legacy adapters.
- A04: refactor enhancement and card sale + lock actions with balance verification and rollback.
- A05: test multi-tab/restore conflicts and create server-backed purchase/settlement idempotency before competitive economy features.
- Only then consider promoting the draft PR into a merge candidate.
