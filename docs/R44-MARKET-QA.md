# R44 market QA
- First entry opens My Uniform Cards. Both tabs stay in the same market route.
- Owned list uses coachCards; selection, lock, registration, enhancement and sale use career functions.
- Search normalizes Korean/English names and supports Hangul initial consonants; exact/prefix matches precede substring and team matches.
- Full current normal player roster is searchable, not just the ten current NPC offers. Special season players remain subject to the existing rare-market system.
- Detail offers eight grade options. NPC purchase clones a normal player into coachCards, never transfers the original. Price uses current transfer valuation, grade multipliers and a resale floor. GBP is the existing currency.
- Confirm checks career owner, source, quoted price, grade and available funds. Save failure restores card list, wallet and economy log. Existing bids, claims and special offers remain accessible in the legacy details.
- Manual authenticated QA still required: real account with sufficient/insufficient GBP, save/reload, IME input, actual player names, 15-row pagination, and tablet layout.

- Mocked regression test: `node tests/classic-market-r44.cjs`; covers search ordering, initials, all eight options, no-sale arbitrage, grade purchase, double confirmation, insufficient funds, and rollback.

## R52 market detailed filters
- Position family or exact position, nationality, league, club, and +1 OVR band can be used alone or together with the existing Korean/English/initials search.
- League changes reset the club choice; filter or search changes clear the prior selection and first-page results. Reset clears all search criteria. Actual roster nationalities and league/club data supply the dropdowns.
- Search result rows show nationality and the same +1 OVR as the auction profile and eight grade offers. The existing pricing, wallet, purchase confirmation, rollback, and portrait functions are unchanged.
- Native selects and responsive 5/3/2-column filter layout; real signed-in desktop/tablet visual and IME QA remains required.

## R53 market identity
- Same-name results keep individual player IDs and show an additional ID/English name line. Multiple results require explicit selection; one result can be selected by Enter.
- Null, blank and invalid IDs do not resolve to player zero. Duplicate player IDs in the live roster are excluded and cannot be previewed or purchased. Existing records are not rewritten.
- Selected player ID and grade resolve through the same market catalog function in the dossier. Purchase confirmation shows the club, nationality, position and source ID. Purchased cards retain source ID, original club, existing canonical identity and face mapping; collection and enhancement rules are unchanged.
- Unit coverage includes same-name players, ID zero, duplicate ID rejection, mismatched preview and purchased face preservation. Browser regression verifies exact dossier ID and grade. Live account and CDN image QA remain separate.

## R54 market owned cards
- Combined name/club, position, personal grade, and locked/unlocked filters; sortable headers include season. Current selected card is retained on sorting and when still matching a filter.
- Row management is reduced to lock and player info; selected-card actions and sale quote appear in the footer. Locked or maximum-grade cards cannot invoke restricted actions. LP-only enhancement uses the existing entry point.
- Duplicate/invalid IDs and non-player rewards are excluded. Lock changes require a successful verified save and restore state on failure.
- Mock regressions cover 24 cards, cross-page sorting, combined filters, maximum grade, lock rollback and duplicate IDs. Live account verification remains separate.

## R55 LP-only enhancement economy
- NPC +1 price uses the existing transfer valuation and a 25% minimum resale spread. +2–+8 prices add 125% of expected LP-only enhancement expenditure (cost divided by success chance, summed over safe grades). +9/+10 remain enhancement-only.
- System sale value: ordinary +1 cards use 80% of their season pack price; existing special-season base sale amounts are preserved. All grades add only 60% of the minimum cumulative enhancement cost, rounded down. Existing cards and wallet balances are not rewritten; displayed sale values change for existing inventory too.
- Regression checks all six ordinary tiers, special seasons, monotonic +1–+8 quotes, all buy/upgrade/resale grade pairs through +10, stale prices, invalid balances, duplicate confirmations and rollback. This protects the direct card buy/upgrade/sell loop, not every possible source of LP (e.g. rare pack draws).
- Single-card sale validates exact card ID, current owner, current grade, quoted price and save success. The market displays immediate resale beneath each purchase price, and insufficient funds disable purchase.
