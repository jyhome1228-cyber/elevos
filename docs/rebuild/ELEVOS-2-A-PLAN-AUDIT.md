# ELEVOS 2.0 — A-plan rebuild audit and preservation baseline

Audit date: 2026-12-20 (Asia/Seoul)
Source: `main` @ `75c4e97788542338f65fa9e0c0d20e37fe5440cc` (2026-12-15 12:08:59 UTC).
Working branch: `refactor/elevos-2-simplified-core`.
Scope: static inspection through GitHub; NO live gameplay, production Firestore, login, CDN, or browser QA claimed.

## Approved goal

- KEEP the current FIFA Online 2-inspired UI and current design resources. No redesign of shell/squad/market/enhance/card screens unless fixing regressions.
- KEEP all fictional club/player IDs, images/portraits, cards, lineups, levels, enhancement, LP/other currencies, inventory, league/cup fixtures, match history, coach/account data and saved progress.
- REBUILD underlying logic into small independent modules and keep a thin compatibility adapter for existing UI callbacks.
- SIMPLIFY the visible core loop: lobby → squad/tactics → match (direct or auto, same result contract) → rewards → market/enhance → next fixture.
- Do NOT delete/zero player or account data or reset existing balancing merely to simplify implementation.

## What was verified in the current repository

| Area | Current source evidence | Rebuild decision |
|---|---|---|
| Game entry | `game/index.html` (~1,232,291 chars, 4,976 lines, 42 script tags, 504 inline style blocks) | Preserve output and CSS cascade; reduce inline UI coupling in separately tested steps |
| Game logic | `game-legacy.js` (~1,325,242 chars, 5,517 lines) contains data bootstrap, state, saves, match and economy actions | Treat as compatibility baseline, not as disposable code; isolate domains one at a time |
| Match | `engine/direct-match-d07.js`, `engine/direct-pitch-d0801.js` (~219 KB), `engine/match-controller.mjs` | Establish one stable input, tick and result contract; validate before any official match settlement |
| UI | `ui/classic-squad-r31.js`, `ui/classic-market-r44.js`, `ui/classic-packs-r45.js`, `ui/classic-match-r31.js`, enhancement and shell modules | Preserve existing HTML/CSS/interaction appearance; replace implicit legacy global dependencies with adapters |
| Club canon | `data/club-world-l17.json` (schemaVersion 2, stable club IDs and fictional histories/rivalries) | Keep IDs/content unchanged and test references |
| Saves | `game-legacy.js`, `cloud-save.js`, `firestore.rules` and `functions/index.js` | Preserve local save key, v1/v2 career compatibility, cloud manifests 1/2 and revision conflict checks |
| Regression | `tests/direct-engine-d09.cjs`, `tests/classic-market-r44.cjs`, `tests/classic-enhancement-r34.cjs`, other tests and Actions workflows | Keep tests running and add compatibility fixtures before replacing implementation |

The production game entry deliberately loads `game-legacy.js` before late classic UI scripts. The UI currently refers directly to legacy globals (e.g. `condition40`, `totalStatR26`, `retroUniformBadgeR16`, `selectedPlayer`, `simState`), so simply deleting the legacy file would break otherwise preserved screens.

Historical `README.md` and some `docs/v2/*` records are dated Nov 23–Dec 03; they are useful background, not proof of current runtime behavior. The current main includes later R55/R60 changes.

## Preservation invariant — never relax without an explicit migration

1. **Identity:** player/card/club IDs stable and unique; maintain original player and card source IDs, existing images and face mappings. Manager ID 0 is valid.
2. **Progress:** preserve formation, lineup, bench, stats, growth PT, level/XP, personal enhancement, team-set effects, cards and locked inventory, fixtures, season/round, all competitions, achievements, pending reward, pending simulation, and history.
3. **Economy:** maintain each user's existing LP/currency/balance, pack inventory, market/transaction history and grant flags. No automatic grant replay, no accidental double enhancement or double credit.
4. **Storage:** preserve `elevos-v1-save` and UID-scoped local keys, readable legacy save versions 1/2, `LZ1:` compressed cache, cloud nine-group snapshots and cloud manifest schemas 1/2, unknown fields, and concurrent-write protection.
5. **Safety:** no production read/write experiments and no destructive migration. Git branch/source history is a **code** checkpoint, not a backup of actual Firebase or browser user saves.

## Critical risks

- **P0: blended side effects.** Legacy `render()`, `go()`, `buildCareerSave()`, enhancement/packs and match settlement may mutate or persist state; do not treat current UI selectors as pure.
- **P0: mixed match paths.** Existing auto simulation and direct practice use different paths; official direct-match settlement must be idempotent and verified, not inferred from a practice score.
- **P0: save/restore.** An incompatible change can silently drop card fields, unknown fields, pending rewards or users' progression. Use pure fixture-based v1/v2 round-trips before any new writer is enabled.
- **P1: performance/UI coupling.** 504 inline style blocks, late theme overrides and global UI access create hard-to-predict cascade and render costs. File separation alone is not an FPS improvement.
- **P1: backend authority.** Client-held outcomes, market and currency are not authoritative for fair online competition. Keep existing rewards gated until a trusted backend path is designed and tested.
- **P1: device policy.** The current game entry redirects detected phones to `play-unavailable.html`. Mobile live play should not be claimed as implemented.

## Safe rebuild implementation sequence

### Phase 0 — baseline protection (next)
- Record immutable baseline commit and current asset/UI dependency map.
- Add read-only tests for legacy save compatibility and synthetic user profiles (new, active, pending reward, old save, large card inventory, manager ID 0).
- Run baseline CI and isolated browser smoke tests; log known failures separately rather than adjusting expectations to pass.
- Isolate tests from production Firebase: no real accounts, production credentials or live saves.

### Phase 1 — data gateway
- Introduce a `CareerRepository` read/write gateway and pure immutable view snapshots; preserve existing save format.
- Define `PlayerId`, `CardId`, `ClubId`, `Wallet`, `Lineup`, `MatchInput`, `MatchResult` schemas and contract fixtures.
- Repoint each current UI module to an adapter without changing markup, CSS, layouts or UI route IDs.
- Keep old state writer behind the adapter until parallel tests match field by field.

### Phase 2 — FIFA2-simple systems
- **Squad:** select player, XI/bench, formation, card/portrait, stats and PT growth.
- **Economy:** one LP wallet interface, simple +1..+10 enhancement, explicit team-set bonus, searchable +1..+8 market. Retain hidden legacy data for older items without exposing multiple upgrade subsystems.
- **Match:** one predictable simulation clock and authoritative match result contract. Same pitch, physics and visuals for manual/auto; manual input vs AI input only differs by controller. Fix passing reception, loose-ball chasing, goalkeeper, defense, transitions, shooting before adding advanced visuals.
- **Settlement:** one idempotent result/reward/fixture update path, and no writes for practice.

### Phase 3 — staged integration
- Compare original and new UI screenshots and interactions. No blanket refactor of 504 CSS blocks.
- Save/load and account isolation matrix; pack/market/enhance purchase rollback; fixture/result/reward once-only settlement; 30+ minute gameplay and frame-time QA.
- Release behind an opt-in flag/canary, with old implementation available for rollback until proven safe.
- Merge to `main` **only** after parity tests and explicit rollout review.

## Immediate acceptance gates

- [ ] Baseline automated tests executed and failure inventory captured.
- [ ] Real UI screenshot parity baseline captured in isolated browser.
- [ ] Save v1/v2 and cloud manifest 1/2 fixtures demonstrate zero unintended data changes.
- [ ] Existing IDs, player attributes, images, XP/PT, cards, LP and career history unchanged.
- [ ] Match results and wallet/rewards write exactly once; practice zero writes.
- [ ] No production Firebase read/write during development.
- [ ] Current UI smoke tests and game frame-time comparison passed.
- [ ] Explicit final release approval.

**Status:** Static source audit completed; working branch established; runtime/CI, account backup and migrations not yet performed. Main and production data untouched by this audit.
