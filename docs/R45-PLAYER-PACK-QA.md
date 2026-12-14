# R45 — Player information, packs and LP

Date: 2026-12-14

## User-facing changes

- The roster and player detail share a compact silver player-information panel: portrait, uniform with the total of 18 effective attributes, club and league, five category gauges, personal profile, and a pentagonal radar.
- Gauges show the actual category sum divided by the category's maximum. Each attribute has a base/training cap of 99; the current individual and team enhancement effect is included in both values. A category's square `+` expands its individual attributes without spending a growth point. Existing `+1` training controls remain in the owned squad panel.
- Packs use a silver foil wrapper with the same uniform motif. The shop separates normal and enhancement packs. Existing quantities and opening controls are retained.
- Opened cards show total stats, individual enhancement, the number owned for that player and season, and eligible enhancement materials. The selected card and locked cards are excluded from material counts.
- Clicking a revealed player opens a read-only native dialog. Closing it restores the original result grid, its focus and its interactivity. Catalog grade previews use the same panel without making a purchase.
- Currency is displayed as LP at 100 LP per previous GBP unit. Example: a stored balance of 1,000 displays as 100,000 LP; a standard pack priced at 130 costs 13,000 LP. Existing stored balances, save keys, rewards, prices and economic arithmetic remain in their original units. Tutorial completion and reward version keys stay unchanged.

## Implementation boundaries

`ui/classic-squad-r31.js` exports the shared player-information renderer. The new detail and pack modules provide presentation; pack draws, rarity probabilities, rewards, enhancement outcomes, transactions and verified saves remain in `game-legacy.js`.

The displayed maximum uses the actual number of game attributes in each category (4/3/5/3/3), rather than copying numeric denominators from the visual reference. Missing birthdays are not invented: the profile shows the age already stored by the game. Incomplete card metadata remains untouched when its information is opened.

LP changes cover the game, market, administration balance display, tutorials and public information pages. Currency-related numeric search inputs are compared in display units. `walletGBP` and other persistent identifiers deliberately retain their names.

## Verification

Run the end-to-end suite with an installed Playwright Chromium:

```sh
ELEVOS_CHROMIUM_PATH=/path/to/chromium node tests/classic-player-packs-r45.cjs
```

The suite starts the existing isolated development server, which substitutes an empty Firebase configuration. It also blocks all requests outside localhost. No production account, inventory, balance or cloud save is used.

The 11 integration cases cover:

1. LP formatting without a balance change, real category sums/caps, and matching uniform total.
2. Expanding a group without spending a point.
3. Read-only detail, compact heading and Escape.
4. Buying ten packs with the exact displayed deduction and verified persistence.
5. Opening ten packs, inspecting a card, and restoring the result, focus and economy.
6. Consecutive detail opens without duplicate dialogs or an inert result grid.
7. Inspecting incomplete metadata without filling or rewriting the player.
8. Desktop and tablet widths without horizontal overflow.
9. Legacy entry preserving the underlying pack results.
10. Eight catalog grades and a grade-specific read-only preview without a purchase.
11. No uncaught browser errors across the complete flow.

Additional verification passed:

- `tests/classic-market-r44.cjs`: 15 assertions, including quote floors, duplicate confirmation protection and rollback.
- `tests/stat99-s03.test.cjs`: 10 stat conversion and training tests.
- `tests/classic-enhancement-r34.cjs`: 12 enhancement transaction/presentation cases.
- Actual squad clicks: `+1` consumes exactly one point, adds one trained stat, and leaves the expanded category open after rendering.
- Layout review at 1440, 1024, 820 and 640 pixels, including light and dark player panels.
- Ten-card and fifty-card reveal layouts; the 50-card grid scrolls inside the dialog at tablet width.
- Face sprites keep their original 400%/600% dimensions and offsets. External face requests are blocked in the offline visual fixture, so fixture screenshots show the existing fallback portraits.
- Syntax checks and `git diff --check`.

## Reference and integration notes

Visual direction comes from the two player-information images provided in the chat. The linked Naver article was inaccessible during this task and its text was not used as evidence.

The concurrent R43 player-gait work and its cache versions are preserved when integrating this change into main.
