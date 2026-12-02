# A03 — Feature disposition and navigation consolidation
2026-12-03 KST. Scope: static inspection of v2-development index.html NAV_GROUPS, view functions, A01 and A02. No runtime routes removed or modified.

## Baseline
9 primary groups; 47 explicit subnavigation entries. 52 distinct named view-prefixed function identifiers by regex; not equivalent to route count. Earlier narrower scan returned 48. Nine additional cup route IDs recognized by nav logic: leagueCup, worldCup, europaPro, worldLegend, oneChamp, derbyShield, nationsLegend, legendarySilver, legendaryGold; retain and place under 경기/대회.

## Principles
Preserve every existing player/card ID, rarity, enhancement, level, XP, currency, inventory, fixture, achievement and account. No balance changes, resets or data deletion in this stage. Consolidate navigation and visual duplication, not underlying mechanics. Advanced systems remain accessible with prerequisites and a visible entry point; no exclusive right-click interactions. Defer old route removal until parity tests and approval.

## Existing route mapping
| Current group | Route ID | Current label | Proposed destination |
|---|---|---|---|
| 홈 | dashboard | 구단 대시보드 | 로비 |
| 홈 | gifts | 선물함 | 보상 센터 |
| 홈 | news | 구단 소식 | 로비 |
| 구단 관리 | tactics | 전술 설정 | 팀 관리 |
| 구단 관리 | squad | 선수단 · 육성 | 팀 관리 |
| 구단 관리 | immortalArchive226 | 베스트 11 기록실 | 기록실 |
| 구단 관리 | reserveTeam212 | B TEAM 운영 | 팀 관리 |
| 구단 관리 | coach | 감독 관리 | 감독 정보 |
| 구단 관리 | operations | 계약 및 운영 | 구단 관리 |
| 구단 관리 | facilities | 구단 시설 | 구단 관리 |
| 구단 관리 | archive | 구단 기록실 | 기록실 |
| 경기 센터 | match | 경기 진행 | 경기 |
| 경기 센터 | league | 리그 일정 | 경기 |
| 경기 센터 | cupSchedule194 | 컵 일정 | 경기 |
| 경기 센터 | challengeCups | 월드 리그 | 경기 |
| 경기 센터 | difficulty | 리그 난이도 | 경기 설정 |
| 경기 센터 | trophies206 | 나의 트로피 | 기록실 |
| 경기 센터 | pkPractice266 | 연습 경기 | 연습경기 |
| 선수 카드 | cards | 카드 보관함 | 선수 보관함 |
| 선수 카드 | trade | 트레이드 | 선수 영입 |
| 선수 카드 | collection | 컬렉션 도감 | 기록실 |
| 선수 카드 | hallRed | RED 명예의 전당 | 기록실 |
| 선수 카드 | hallLegend | LEGEND 명예의 전당 | 기록실 |
| 선수 카드 | hallMoment | ONE MOMENT 명예의 전당 | 기록실 |
| 선수 카드 | hallBallon | BALLON D’OR 명예의 전당 | 기록실 |
| 선수 카드 | hallPioneers | PIONEERS 명예의 전당 | 기록실 |
| 선수 카드 | hallLN | LOST NATIONS 명예의 전당 | 기록실 |
| 강화 | enhance | 선수 강화 | 강화 |
| 강화 | immortal226 | 불멸 강화 | 특수 강화 |
| 강화 | traits | 특성 강화 | 선수 상세 |
| 강화 | growthUpgrade | 그로스 강화 | 특수 강화 |
| 강화 | starRoad | 스타로드 강화 | 특수 강화 |
| 강화 | positionUpgrade | 포지션 강화 | 선수 상세 |
| 강화 | theList | 더 리스트 강화 | 특수 강화 |
| 아이템 | packs | 선수팩 개봉 | 보관함 |
| 아이템 | items | 보유 아이템 | 보관함 |
| 상점 | shop | 선수팩 구매 | 상점 |
| 상점 | shopItems | 육성 아이템 | 상점 |
| 상점 | capsule | RED CAPSULE | 상점/특수팩 |
| 상점 | legendCapsule | LEGEND CAPSULE | 상점/특수팩 |
| 상점 | pioneersCapsule | PIONEERS CAPSULE | 상점/특수팩 |
| 상점 | momentCapsule | ONE MOMENT CAPSULE | 상점/특수팩 |
| 상점 | ballonCapsule | BALLON D’OR CAPSULE | 상점/특수팩 |
| 상점 | lnCapsule | LOST NATIONS CAPSULE | 상점/특수팩 |
| 이적시장 | market | 이적시장 | 선수 영입 |
| 이적시장 | marketItems | 이적시장 아이템 | 상점 |
| 퀘스트 | missions | 퀘스트 | 보상 센터 |

## Proposed primary navigation (A04 to finalize)
1. 로비 — next fixture, club status, news, reward shortcuts.
2. 팀 관리 — formation, roster, reserve, player details and club operations.
3. 경기 — league, cups, practice, automatic and direct 2D selection.
4. 선수 보관함 — cards, player recruitment/trade, enhancement center with advanced tabs.
5. 상점 — packs, capsules, items; inventory/pack opening shortcut.
6. 기록실 — collections, halls, trophies, archives.
Header utilities: coach/account, balances, rewards, settings, help. Visible shortcuts to enhancement and inventory from appropriate contexts. This is a provisional IA, not final layout.

## Hide / removal candidates
Progressive disclosure: hidden stats, special enhancement, facilities, detailed finance and difficulty settings. Keep routes and data. Remove only duplicate labels, redundant dashboard cards, duplicated standalone action paths, and obsolete UI overrides after dependency and regression analysis. Do not remove working features or legacy save keys.

## New scope
2D direct match: independent practice prototype, no production settlement until validation. Shared fixture/roster/result contract; existing auto simulation maintained. Guest experience and first-match onboarding to be planned in A05/H.

## Acceptance criteria
All 47 explicit current entries and nine additional cup route IDs accounted for; no inaccessible advanced feature; no data mutations from navigation; previous save loads unchanged; new direct play cannot alter production rewards before authorization. Validate actual go()/render() dispatch, deep links, prerequisites and browser behavior in A04/B/I. Unmapped explicit entries: 0.
