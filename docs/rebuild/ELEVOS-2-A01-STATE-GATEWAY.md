# ELEVOS 2.0 — Phase 1 / A01: read-only career state boundary

Branch: `refactor/elevos-2-simplified-core`
Date: 2026-12-20 KST

## Added

- `core/career-state-a01.mjs`: pure immutable `projectCareerState(raw)` and `createCareerReader(readLegacy)`.
- `ui/classic-squad-r31.js`: loads the core through a module URL resolved from its own script URL and consumes the new read-only projection for the squad page club name, W/D/L display and roster count. Existing player references, player-level enhancement actions, formation callbacks and all HTML/CSS remain unchanged. If the core is unavailable or projection fails, the original UI data path remains active and a diagnostic is recorded when possible.
- `tests/career-state-a01.test.cjs`: synthetic manager ID 0, unique player identity, record and wallet read, immutability, guest isolation, duplicate ID rejection, no source mutations, one snapshot per read and UI bridge source guard.
- `.github/workflows/elevos-rebuild-baseline.yml`: protects the isolated branch with A01 checks and existing squad/market node regressions.

## Deliberately not changed

- `main`, deployed site, game UI markup/CSS, player records, canonical save schema, cloud save, Firebase project, match rewards, wallet data, market/enhancement mutations.
- Existing `myPlayers()` returns mutable legacy player objects because growth and squad actions still depend on reference identity. **Do not** replace these with frozen copies until command adapters and integration tests are ready.
- The read projection does not use `buildCareerSave()`, `currentLineup()` or `squadGroups()` because they can mutate game state.
- No real-user data was read or backed up. Git revision preserves source code, not user save contents.

## Next Phase 1 increments

1. Add pure selectors for lineup and card inventory without invoking legacy side-effect getters.
2. Define command gateway for intentional actions (lineup, PT, enhance, buy/sell); validate once-only commits, idempotency and rollback using synthetic fixtures before moving any live mutations.
3. Move additional read-only UI surfaces through the gateway with screenshot and browser parity tests.
4. Set up isolated Firebase Auth/Firestore emulators and perform true save round-trips for v1/v2 and cloud manifests 1/2. No deployment until those gates pass.

## Current verification

GitHub Actions must pass before treating the A01 branch as tested. Static and node synthetic tests do not prove production browser behavior, storage migration or accounts.
