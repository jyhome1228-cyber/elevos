# A02 — FIFA Online 2 reference analysis
Date: 2026-12-03 KST. Scope: historical public screenshots and contemporary articles; no original executable or complete menu tree inspected.

## Reference baseline
Use the May 2011 league-play update and December 2011 formation update as the reference era. Preserve ELEVOS identity and existing data. No copying original copyrighted assets, logos, UI textures or code. Recreate functional patterns with original visuals.

## Evidence
- https://www.etnews.com/201105270029 (2011-05-27): league progress, team information, fixture overview, news events and repeat-play incentives.
- https://www.gamemeca.com/view.php?gid=123183 (May 2011): revised league calendar and main view.
- https://www.dailygame.co.kr/view.php?ud=201112021531310052894_26 (2011-12-02): formation editing, drag/drop, player context menu, preset tactics and equipment overview.
- https://www.gamemeca.com/view.php?gid=123306 (2011-12-02): formation-focused team management and position suitability.
- https://www.inven.co.kr/webzine/news/?news=40747 (2011-12-08): formation update announcement.
- https://yachuk.com/news/articleView.html?idxno=120571 : retrospective squad screenshot; lower confidence for exact historical version.

## Screen mapping
| Screen | Requirements for ELEVOS | Work |
|---|---|---|
| Game frame | Dedicated browser popup with fallback, persistent header and bottom navigation, no installation, avoid whole-page scrolling on desktop | D01-D02 |
| League lobby | Club status, next opponent, round progress, fixtures, news and clear match CTA | D03,D11 |
| Team management | Large pitch, compact starter/substitute/reserve lists, drag/drop and keyboard/touch alternative, position suitability | D04-D05 |
| Player management | Compact sortable roster, selection-driven details, contextual management actions, level/OVR/enhancement/condition visible | D06-D08 |
| Card collection, trade, shop | ELEVOS mechanics retained, compact browse/filter, preview and explicit confirmation; exact historical screens not verified | D07-D10 |
| Match preparation | Both lineups, formation and opponent strength, clear direct/automatic selection | D12 |
| Results | Shared score, events, experience and rewards; no duplicate settlement | D12,F09,G25 |

## Interaction rules
Primary path: lobby -> next fixture -> select direct or automatic -> prepare -> play -> result -> next fixture. Both modes use the same player IDs, roster and career state. Direct 2D starts as isolated AI practice with no production rewards until validated.
Selection details appear in-place; right-click is optional shortcut, never exclusive. Retain visible buttons and keyboard access. Lists default to compact rows, cards reserved for collecting and pack opening.
Persistent primary action area, no duplicate competing actions. Progressive disclosure of advanced systems. Desktop reference 1440x900 is a design target, not a fixed minimum; adapt to available window. Original ELEVOS visual assets, Pretendard, clear contrast, subtle borders, compact hierarchy; palette finalized in C.

## Verification criteria
From lobby, reach match selection within two primary actions. Change a starter without leaving team management. Inspect player details without navigating away. Both modes show the same fixture and lineup. No old account data changes from UI navigation. Validate browser popup restrictions and blocked-popup fallback.

## Limitations and next step
No live FIFA Online 2 client, exhaustive legacy menus, exact keyboard mapping, enhancement/shop flows or pixel-perfect source assets verified. Those are design proposals, not historical claims. No gameplay code changed in A02. Next: A03 retain/merge/hide matrix; destructive deletion prohibited until explicit approval and data migration review.
