# A05 — Core gameplay flows
2026-12-03 KST. Design specification; no runtime changes. Based on A01–A04 and static inspection of index.html on v2-development.

## Existing integration points
completeOnboarding, onboardingNext/Back, setupChooseLeague/Club, startSimulation, commitSimulation, settleCupStage, creditCoachMatch, claimReward, autoClaimPendingRewardS06, saveTactics142, viewMatchCore, resumeAuthorizedSimulation. Existing preview verifies 11 available players and fixture validity. Existing navigation may auto-claim a pending reward and save tactics. Preserve these guards; audit call graph before modification.

## Core loop
Roster/formation -> fixture -> mode -> play -> result -> rewards -> recruit/enhance -> roster/next fixture. Advanced systems are contextual; no compulsory finance/facilities/collection tutorials before first match. Six primary menus per A04.

## First session
Public landing -> user-click dedicated popup (normal page fallback; no installation) -> guest practice or login. Guest uses isolated temporary roster and no production writes. Short controls overlay, AI practice match, demo pack opening, then optional signup and club selection. Offer skip and help; do not block existing users with tutorial. Guest demo rewards are not transferable by default; any future starter benefit requires authenticated one-time grant and duplicate checks. Target first meaningful action within 60 seconds, first taste of play within 5 minutes; full direct match target 4–6 minutes, so short guest practice recommended. Direct practice unavailable until G prototype passes QA; retain current auto practice fallback.
Returning account -> restore authoritative career and unresolved match/reward -> lobby next fixture; never reset inventory or force onboarding.

## Dual-engine lifecycle
Proposed state machine: idle -> preparing -> running -> result_pending -> settling -> settled -> reward_pending (if applicable) -> complete. Existing auto engine retains behavior until adapter regression. Create immutable match input snapshot with fixture/competition/season/round, roster IDs and effective stats, formation, mode, rules version, unique attempt ID and revision. Prevent concurrent official attempts for same fixture; cup replay/stage identity must distinguish valid attempts. Practice separated from official progression. Results: score, elapsed time, participating player IDs, events, substitutions, mode and attempt ID. Validate consistency, allowed IDs, rules and eligibility. Mode selection does not change roster or fixture. Lock official result once accepted; settlement idempotent by attempt/fixture identity, transactional server-side or equivalent validated authority. Client-side simulation is not inherently trustworthy; direct official rewards disabled until authority and abuse model reviewed. Existing owner-writable career rules require redesign before claiming tamper resistance. Preserve save/recovery and offline/reconnect handling; interruption in direct practice can restart without progression. For official direct disconnect, define resume/forfeit policy before enablement, no silent duplicate payout.

## Frequent flows
- Lobby match CTA -> preparation -> select auto/direct -> kickoff; if running, CTA resumes; if pending result/reward, resolve before next fixture.
- Team management -> select/swap starter via drag or button -> validate position/availability -> save -> return to fixture. Preserve explicit save failures and cloud status.
- Player details -> ability allocation/upgrade -> preview costs/effects -> confirm -> validated save -> same selected player. No automatic balance changes from navigation.
- Inventory -> pack select -> open -> display result -> add to squad or retain; preserve rarity and inventory IDs, no double grants.
- Enhancement -> select target/materials -> show odds/cost -> confirm -> outcome -> save; preserve current mechanics and locked-card restrictions.
- Match result -> score/events/XP/currency -> reward choice -> next fixture. Keep existing auto-claim fallback for leaving results until equivalent tested.

## Acceptance targets and measurement
First meaningful action <=60s and guest practice experience <=5min (targets, not measured). Reach mode selection in <=2 primary actions from lobby. One result and one reward settlement per eligible match, including refresh/retry. Preserve player IDs, balances, XP, roster and fixture progress across both modes. Practice causes zero official career mutations. Track privacy-minimized events landing_view, game_launch, guest_start, practice_complete, signup_complete, first_official_match_complete, return_visit; distinguish guest and official, avoid raw identity/PII. Validate in H/I/J; analytics not implemented here.

## Remaining decisions
Exact guest length, controls, official direct disconnect handling, mode-specific reward balancing and server authority design are proposals pending G/E/B implementation. A06: save schema and data preservation plan; A07: isolated test environment.
