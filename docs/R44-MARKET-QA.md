# R44 market QA
- First entry opens My Uniform Cards. Both tabs stay in the same market route.
- Owned list uses coachCards; selection, lock, registration, enhancement and sale use career functions.
- Search normalizes Korean/English names and supports Hangul initial consonants; exact/prefix matches precede substring and team matches.
- Full current normal player roster is searchable, not just the ten current NPC offers. Special season players remain subject to the existing rare-market system.
- Detail offers eight grade options. NPC purchase clones a normal player into coachCards, never transfers the original. Price uses current transfer valuation, grade multipliers and a resale floor. GBP is the existing currency.
- Confirm checks career owner, source, quoted price, grade and available funds. Save failure restores card list, wallet and economy log. Existing bids, claims and special offers remain accessible in the legacy details.
- Manual authenticated QA still required: real account with sufficient/insufficient GBP, save/reload, IME input, actual player names, 15-row pagination, and tablet layout.

- Mocked regression test: `node tests/classic-market-r44.cjs`; covers search ordering, initials, all eight options, no-sale arbitrage, grade purchase, double confirmation, insufficient funds, and rollback.
