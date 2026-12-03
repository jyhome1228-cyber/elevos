# A04 — ELEVOS 2.0 information architecture
Date: 2026-12-03 KST. Design specification only. Source: index.html on v2-development; A01–A03. No runtime code or production data modified.

## Navigation contract
Six primary destinations plus header utilities. Preserve existing route IDs and use existing guarded go(p) adapter until B/D refactoring. No new route ID should be passed into the old dispatcher before implementation. Every 47 NAV_GROUPS entry assigned exactly once below.

| Primary/utility | Default existing route | Owned existing route IDs |
|---|---|---|
| 로비 | dashboard | dashboard, news |
| 팀 관리 | tactics | tactics, squad, reserveTeam212, operations, facilities |
| 경기 | match | match, league, cupSchedule194, challengeCups, difficulty, pkPractice266 |
| 선수 보관함 | cards | cards, trade, market, enhance, immortal226, traits, growthUpgrade, starRoad, positionUpgrade, theList |
| 상점 | shop | shop, shopItems, marketItems, capsule, legendCapsule, pioneersCapsule, momentCapsule, ballonCapsule, lnCapsule, packs, items |
| 기록실 | archive | archive, immortalArchive226, trophies206, collection, hallRed, hallLegend, hallMoment, hallBallon, hallPioneers, hallLN |
| 공통 헤더 | coach | coach, gifts, missions |

Additional existing cup routes under 경기 > 대회: leagueCup, worldCup, europaPro, worldLegend, oneChamp, derbyShield, nationsLegend, legendarySilver, legendaryGold. Legacy hall alias redirects to hallRed. start remains career creation, not primary nav. Inspect additional runtime-only paths before D rollout.

## Visible hierarchy
- 로비: 구단 현황, 다음 경기, 구단 소식; league schedule/ranking and reward shortcuts link to owners.
- 팀 관리: 포메이션 (default), 선수단 (선발/후보/2군), 선수 상세/육성, 구단 운영 (재정/시설). Player detail and position/trait upgrade links return to selected player.
- 경기: 다음 경기, 리그 (일정/순위), 대회 (컵 일정/월드 리그/individual cups), 연습경기. Difficulty under match settings. Direct mode is a new future route, practice only at first.
- 선수 보관함: 보유 선수, 강화 (basic/special), 선수 영입 (trade/market). Special enhancement tabs show immortal, growth, star road and The List with original prerequisites; traits/position also accessible from player detail.
- 상점: 선수팩, 특수팩 (season selector), 아이템 (including market items), 보관함 (packs/items). Opening inventory accessible via header shortcut.
- 기록실: 구단 기록, 베스트 11, 트로피, 선수 도감, 명예의 전당 (six season tabs).
- Header utilities: coach/account/wealth, rewards (gifts/missions), inventory (packs/items), help, settings (existing account/save/recovery/coupon/theme/audio). Settings is a utility panel, not assumed new legacy route.
- Footer: six primary destinations, enhancement shortcut and one match-start CTA. In a live match, replace CTA with resume; never start parallel settlement. Preserve exit/auto-claim behavior.

## Frame and navigation rules
Desktop design target 1440x900; flexible viewport, header/footer fixed within game shell, content scrolls in panels; at small viewport allow vertical scrolling rather than clipping. Use original ELEVOS assets and accessible controls. Popup is optional browser window, no PWA installation; fallback current page.
Primary navigation maintains owning group selection when viewing nested/legacy routes. Back restores filters, selected player and scroll where feasible; no implicit economy action on navigation. Use existing go(p) guards for account entry, pending reward auto-claim, tactics save, practice teardown and match preview setup; do not bypass by setting page directly. Existing render() contains migration, grants and payroll recovery; audit and isolate side effects in B, do not claim current navigation is read-only.
Match CTA: open current fixture preparation, choose direct or automatic; direct practice unavailable for official reward until validated. Preserve fixture identity and prevent double match/reward.
Keyboard/touch accessible alternatives to drag and context menus. Focus visible, modal focus restoration, Escape closes modal or pauses direct match, no conflicting hotkeys in text input. Light/dark share structure.

## Validation gates
Static coverage: 47/47 explicit entries, no missing/extra/duplicates; 9 additional cup IDs and hall alias/start accounted for. Runtime route reachability, active state, save/auto-claim guards, browser popup, viewport and existing account regression not executed. Verify all before replacing navigation. No deletion of old routes or stored keys.
Next A05: first-session, returning player, automatic/direct match, roster and enhancement flows with measurable acceptance criteria.
