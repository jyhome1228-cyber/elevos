# A06 — Data preservation and migration plan
Date: 2026-12-03 KST. Static source inspection only. No live user records accessed, exported, modified or backed up.

## Evidence
index.html blob efd412715555a562d752433387785876124d0bb3: canonical buildCareerSave(), save(), packGameCache/unpackGameCache, careerArchive. Game save version 2; startup accepts versions 1 and 2. cloud-save.js blob 39bf10313cd64a94f4b7a91f09929a486791577f: split/join, manifestQ03, upload, pending IndexedDB backup. firestore.rules blob e660b7ba2bfa1e4308d2afcf3f39cb96f6ac5191: owner-writable career data; not an authoritative anti-cheat boundary.

## Existing canonical save fields
- version
- dashboardTourDone
- dailyCapsuleDate
- manager
- round
- season
- formation
- tactic
- pressure
- players
- points
- clubs
- fixtures
- lineups
- coachName
- coachPortraitId52
- createdClub
- matchResults
- lastMatch
- calendarMatchArchive
- pendingReward
- latestReward
- walletGBP
- simState
- youthVault
- pendingTransfers
- seasonAwards
- cupState
- activeCompetition
- previousTopFour
- coachProgress
- coachCards
- coachPacks
- coachItems
- traitVault
- traitLast
- tabHelpSeen36
- firstLossGuide38
- rookieGuide39
- seasonObjectives40
- chemistryPairs40
- economyLog
- rosterCapacity
- xpPotions
- squadBenchIds
- benchManualV19
- testGrantDone
- testCash50Done
- testElite100Done
- testAllPacksDone
- testRefillNov24
- testEliteMasterRefill
- testEliteMasterRefillV2
- testRedMotionRefill
- leagueDifficulty
- difficultyUnlocked
- missionState
- leaguePlayerStats
- clubIncidents
- marketReloadState
- facilities
- advancedTactics
- collectionArchive

## Cloud format
Nine groups: core, players, matches, seasons, cups, scores, calendar, cards, economy. split/join separately handles career archive matches/seasons/cups/leagueScores, calendarMatchArchive, coachCards/coachPacks/coachItems and economyLog. Manifest schema 1 and 2 both supported; schema 2 has direct per-group revision references. Chunks 100000 JS characters, max 200 chunks/group. Existing upload writes changed groups before pointer transaction and checks base revision/account. Keep revision reconciliation and pending backup UID/token/base validation. Retain LZ1 compressed cache and sessionStorage fallback semantics.

## Preservation contract
No destructive resets, ID renumbering, rarity changes, stat recalculation, currency changes or dropped unknown fields in migration. Preserve account UID and coach identity, all player/card/item IDs, roster membership, enhancements, XP/levels, traits, injury/fitness, formations, fixtures, results, cups, history, pending match/reward, economy and grant/mission flags. Preserve test flags in snapshots; do not replay grants during migration. Audit buildCareerSave side effects (legacy pack migration, body normalization, collection sync) and render grants before using as a read-only export; do not invoke against production merely to inspect. Preserve separate game save version and cloud manifest schema; product version 2.0 does not require version bump.

## Direct play adapter
Read immutable snapshot of existing eligible roster and effective attributes. Do not apply enhancement twice. Separate transient positions, velocity, ball state, timer and temporary match fitness from canonical players. Use unique match/fixture attempt identity, shared result contract and idempotent settlement. Practice is isolated and writes no career reward. Official direct progression gated on validation and server-side trust redesign.

## Migration and release sequence
1. A07 isolate emulator/test project, separate storage namespace/origin, synthetic accounts. No production connection by default.
2. Capture authorized pre-release backup of relevant production revisions and separate archives using read-only audited process; encrypt/restrict access, never commit actual account data. Verify restore in isolation before launch.
3. Build compatibility fixtures for versions 1/2, schemas 1/2, plain/LZ1, empty and large inventories, pending rewards and running simulation, offline dirty backups, conflicts, manager ID 0.
4. Prefer unchanged save schema for UI-only release. Any additive migration is pure, idempotent, preserves unknown keys, and fails closed on invalid data. No fallback that silently overwrites unreadable career with new career.
5. Compare full normalized snapshots before/after roundtrip; explicit allowed differences only. Verify every player ID and attributes, inventory count and identities, balances, fixture progression, archive, grant flags. Include 100/1000/5000 card stress cases.
6. Stage release with rollback checkpoint; prohibit incompatible new writes until rollback compatibility verified. On incident stop new writes/settlement and investigate latest valid revision, do not blindly roll back pointer and discard legitimate progress.
7. Validate two browser sessions, conflicting revisions, interrupted batch/transaction, refresh, account switch, offline reconnect, storage quota, duplicate reward and practice zero writes.

## Acceptance gates
Zero unintended differences, zero lost or duplicate IDs, zero unintended balance changes, zero duplicate settlement, readable legacy saves, verified backup/restore and rollback rehearsal. No production mutation in A06. Existing backup mechanisms observed, not proof of a current complete backup. Runtime tests and actual backup remain pending B/I and A07. 
