# B01 — Source and dependency audit
Date: 2026-12-03 KST. Baseline index.html blob efd412715555a562d752433387785876124d0bb3. Static inspection only.

## Script execution inventory
| Order | Attributes | Body characters | Named function matches |
|---|---|---:|---:|
| 1 | src="./diagnostics-q10.js?v=1" | 0 | 0 |
| 2 | src="./tutorial/guide-launcher.js?v=22" | 0 | 0 |
| 3 | id="theme-bootstrap250" | 178 | 0 |
| 4 | inline classic | 489 | 0 |
| 5 | src="./firebase-config.js" | 0 | 0 |
| 6 | inline classic | 1055293 | 1258 |
| 7 | inline classic | 4207 | 2 |
| 8 | inline classic | 194 | 0 |
| 9 | inline classic | 5162 | 1 |
| 10 | inline classic | 581 | 0 |
| 11 | inline classic | 682 | 0 |
| 12 | inline classic | 612 | 0 |
| 13 | inline classic | 546 | 0 |
| 14 | inline classic | 1704 | 2 |
| 15 | type="module" src="./cloud-save.js?v=66" | 0 | 0 |
| 16 | inline classic | 155 | 0 |
| 17 | inline classic | 427 | 0 |
| 18 | inline classic | 333 | 0 |
| 19 | inline classic | 858 | 0 |
| 20 | inline classic | 376 | 1 |
| 21 | inline classic | 9970 | 12 |
| 22 | inline classic | 5085 | 15 |
| 23 | src="./password-visibility.js?v=1" | 0 | 0 |
| 24 | id="theme-controller242" | 1802 | 1 |
| 25 | inline classic | 156 | 0 |

## Dependency findings
- Main classic script (#6) contains 1,055,293 characters and 1,258 named function matches. Keep classic global lexical scope and parser execution order on first extraction. Do not convert to ESM or add async/defer yet.
- 456 style blocks; preserve cascade and order, media queries, theme selectors and relative asset URLs. Do not combine blindly.
- 502 onclick pattern matches, 104 distinct window assignment names, 5 setInterval and 11 requestAnimationFrame pattern matches. Counts are regex observations, not runtime graph.
- go (2 declarations), nav (4), overall (2), viewSquad (4), viewTactics (3), viewMatch (3). Resolve scope and overrides before removing any declaration.
- render() calls settleLegacyTransfersV45, normalizePlayerBody45, migration, grant and payroll recovery routines; rendering is not pure.
- go() handles entry guard, practice teardown, pending reward auto-claim and tactics save. Preserve adapter.
- buildCareerSave() normalizes data and migrates packs; save() writes local data and queues cloud sync only under conditions. Do not replace with read-only assumptions.
- startSimulation() verifies fixture, saves tactics, validates 11 unique eligible starters and handles pending reward/active simulation.
- commitSimulation() checks completion and unresolved events, builds simFinalOverride, delegates to finishFriendly/playRound/finishDerby196/playCupMatch. Preserve settlement and score source.
- claimReward() includes backup/rollback on local save failure; openPackBatch() validates identities and persists pack/card changes. enhanceStoredCard() mixes state mutation, mission, economy, save and UI; audit failure atomicity separately.
- Firebase config precedes main script; cloud-save.js is a module after entry splash script. Existing window.ElevosLocal/ElevosCloud interface must survive extraction. No production account tests.
- Late load/pagehide handlers include grants, market refresh, periodic gifts and auto-claim; preserve order until separately audited.

## B02 extraction sequence
1. Add reproducible static audit/check script and baseline tests.
2. Extract the largest inline classic script verbatim to root-level or dedicated same-origin JS file; replace with blocking classic script at same DOM position. Verify source equality, JS parse, global symbols and script order; reject if HTML escaping changes semantics.
3. Move isolated low-risk audio/theme/dialog helpers only after dependency inspection; preserve timing and global exports. Keep theme bootstrap early to prevent flash.
4. Extract CSS without changing cascade or relative URLs. Start with contiguous verified blocks, do not reorder. Keep critical theme rules.
5. Establish explicit adapter interfaces before splitting player/roster/economy/fixture/save/engine functions. No destructive cleanup until parity tests.
6. Add independent direct-play prototype with no production writes.

## Gates
A07 sandbox runtime and emulator still pending; before B02 rollout run isolated browser smoke test, compare existing account flow using synthetic emulator data, roster and pack actions, auto match and save/reward recovery. Source extraction only on v2-development; main unchanged. No performance gain claimed from file separation alone. Full call graph and runtime measurements pending.
