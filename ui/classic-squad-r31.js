/* R31: one roster, one selected player. Career rules stay in game-legacy.js. */
(function (root) {
  'use strict';
  const state = { extraFilters: false, reserves: false, management: false, details: false, youth: false };
  const panel = (title, body, extra = '', className = '') =>
    '<section class="r31-panel ' + className + '"><div class="r31-panel-title"><h2>' + title + '</h2>' + extra + '</div>' + body + '</section>';
  const statClass = value => value >= 100 ? 'r31-stat-red' : value >= 90 ? 'r31-stat-orange' : '';
  function condition(p) {
    const [label, bonus, kind] = condition40(p);
    const arrow = bonus > 0 ? 'M3 9L9 3M3 3H9V9' : bonus < 0 ? 'M6 2V10M2 6L6 10L10 6' : 'M2 6H10M6 2L10 6L6 10';
    return '<span class="r31-condition ' + kind + '" title="컨디션 ' + escapeAttr(label) + '" role="img" aria-label="컨디션 ' + escapeAttr(label) + '"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="' + arrow + '"/></svg></span>';
  }
  function fitness(p) {
    const n = Math.round(Math.max(0, Math.min(100, playerFitness(p))));
    return '<span class="r31-fitness ' + (n < 30 ? 'low' : n < 60 ? 'tired' : '') + '" role="meter" aria-label="체력" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + n + '" title="체력 ' + n + '"><i style="width:' + n + '%"></i></span>';
  }
  function row(p, focusable = false) {
    const selected = p.id === selectedPlayer;
    const available = !simState && !playerUnavailable(p) && !isBTeam213(p);
    const family = ROLE_FAMILY[p.pos] || 'MF';
    const stat = totalStatR26(p);
    const blocked = playerUnavailable(p) ? playerUnavailableLabel278(p) : isBTeam213(p) ? '2군 운영 중' : '';
    return '<tr class="r31-roster-row' + (selected ? ' selected' : '') + (blocked ? ' unavailable' : '') + '" data-player-id="' + p.id + '" data-family="' + family + '" data-stat-tier="' + (stat >= 1500 ? 'high' : stat >= 1400 ? 'mid' : 'base') + '" aria-selected="' + selected + '" tabindex="' + (selected || focusable ? '0' : '-1') + '" draggable="' + available + '" onclick="ElevosClassicSquadR31.pick(' + p.id + ')" onkeydown="ElevosClassicSquadR31.key(event,' + p.id + ')" ondragstart="squadDragStart(event,' + p.id + ')" ondragend="squadDragId=null">' +
      '<td class="r31-pos">' + txt(p.pos) + '</td><td class="r31-player-name"><div><b title="' + escapeAttr(p.name) + '">' + txt(p.name) + '</b>' + (blocked ? '<span class="r31-unavailable" title="' + escapeAttr(blocked) + '" aria-label="' + escapeAttr(blocked) + '">!</span>' : '') + '</div></td><td class="r31-player-kit">' + retroUniformBadgeR16(p) + '</td>' +
      '<td>' + condition(p) + '</td><td class="r31-total" title="세부 능력치 합계">' + stat + '</td><td>' + fitness(p) + '</td></tr>';
  }
  function roster(title, list, kind) {
    const table = '<div class="r31-table-scroll"><table class="r31-roster-table" aria-label="' + title + '"><colgroup><col class="r31-col-pos"><col><col class="r31-col-kit"><col class="r31-col-condition"><col class="r31-col-stat"><col class="r31-col-fitness"></colgroup><thead><tr>' +
      ps05Header('포지션', 'position', ps05SortState.squad, 'ps05SquadSort') + ps05Header('선수', 'name', ps05SortState.squad, 'ps05SquadSort') + '<th scope="col">강화</th><th>컨디션</th>' + ps05Header('스탯', 'stat', ps05SortState.squad, 'ps05SquadSort') + ps05Header('체력', 'fitness', ps05SortState.squad, 'ps05SquadSort') + '</tr></thead><tbody>' +
      (list.length ? list.map((player, index) => row(player, index === 0 && !list.some(q => q.id === selectedPlayer))).join('') : '<tr><td colspan="6" class="r31-empty">해당하는 선수가 없습니다.</td></tr>') + '</tbody></table></div>';
    return panel(title, table, '<span>' + list.length + '명</span>', 'r31-roster-' + kind);
  }
  const openGrowthGroups = new Set();
  function groupKey(p, attrs) {
    const allowed = new Set(growthKeysM30(p));
    return attrs.map(([key]) => key).filter(key => allowed.has(key) && growthRoomM38(p,key)>0)
      .sort((a,b) => trainedStatD11(p,a)-trainedStatD11(p,b))[0];
  }
  function growth(p) {
    const allowed = new Set(growthKeysM30(p)), groups = tmStatGroups(p);
    const xpNeed = playerLevelXpNeedP21(), xp = Math.max(0, Math.min(xpNeed, Number(p.xp)||0));
    const bonus = classicEnhancementBonus(p), total = totalStatR26(p);
    const cap = 99 + bonus;
    const rows = groups.map(({ name, attrs }, index) => {
      const base = attrs.reduce((sum,[key])=>sum+trainedStatD11(p,key),0);
      const value = attrs.reduce((sum,[key])=>sum+effectiveStat(p,key),0);
      const max = attrs.length * cap, pct = Math.max(0,Math.min(100,100*base/max));
      const key = groupKey(p,attrs), disabled = simState || !key || p.pts<1;
      const details = attrs.map(([key,label])=>{
        const v=effectiveStat(p,key);
        return '<div class="r31-stat-row"><span>'+txt(label)+'</span><b class="'+statClass(v)+'">'+v+'</b>'+(allowed.has(key)?growthButtonsM30(p,key):'<span></span>')+'</div>';
      }).join('');
      return '<section class="r40-growth-group"><div class="r40-group-label">'+txt(name)+'</div><div class="r40-gauge-row"><button type="button" class="r40-group-plus" aria-label="'+escapeAttr(name+' 능력치 1포인트 배분')+'" onclick="ElevosClassicSquadR31.growGroup('+index+')" '+(disabled?'disabled':'')+'>+</button><div class="r40-gauge" role="meter" aria-label="'+escapeAttr(name)+'" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+value+'"><i style="width:'+pct+'%"></i><em style="left:'+Math.max(0,Math.min(100,100*base/max))+'%;width:'+Math.max(0,Math.min(100,100*(value-base)/max))+'%"></em><b>'+value+'</b></div><button type="button" class="r40-group-toggle" aria-label="'+escapeAttr(name+' 세부 능력치')+'" aria-expanded="'+openGrowthGroups.has(index)+'" onclick="ElevosClassicSquadR31.toggleGrowth('+index+',this)">'+(openGrowthGroups.has(index)?'▴':'▾')+'</button></div><div class="r40-group-details" '+(openGrowthGroups.has(index)?'':'hidden')+'>'+details+'</div></section>';
    }).join('');
    const bio = '<div class="r40-bio"><div><span>국적</span><b>'+txt(p.nationality)+'</b></div><div><span>나이</span><b>'+p.age+'세</b></div><div><span>신장</span><b>'+p.height+' cm</b></div><div><span>체중</span><b>'+p.weight+' kg</b></div><div><span>주 사용 발</span><b>'+txt(p.foot)+'</b></div><div><span>포지션</span><b>'+txt(p.pos)+'</b></div></div>';
    return panel('선수 능력치', '<div class="r40-growth-summary"><div class="r40-level"><span>레벨</span><strong>'+p.level+'</strong><small>잔여 포인트 <b>'+p.pts+'</b></small><progress aria-label="레벨 경험치" value="'+xp+'" max="'+xpNeed+'"></progress></div><dl><div><dt>기본 능력치</dt><dd>'+(total - bonus * new Set(groups.flatMap(g=>g.attrs.map(([key])=>key))).size)+'</dd></div><div><dt>강화 효과</dt><dd>+'+bonus+'</dd></div><div><dt>총 스탯</dt><dd>'+total+'</dd></div></dl></div><div class="r31-stat-list r40-stat-list">'+rows+'</div><div class="r40-auto">'+growthAutoButtonM30(p)+'</div>'+bio, '', 'r31-growth r40-growth');
  }
  function selected(p, groups) {
    const available = !simState && !playerUnavailable(p) && !isBTeam213(p);
    const isStarter = groups.start.some(q => q.id === p.id);
    const isBench = groups.bench.some(q => q.id === p.id);
    const story = p.lnSpecial || p.growthSpecial || p.pioneersSpecial || p.ballonSpecial || p.momentSpecial || p.legendSpecial || p.redSpecial;
    const xpNeed = playerLevelXpNeedP21();
    const xp = Math.max(0, Math.min(xpNeed, Number(p.xp) || 0));
    const role = isStarter ? '선발' : isBench ? '후보' : '2군';
    const summary = '<div class="r31-player-summary r41-selected-summary"><div class="r41-original-card">' + officialPlayerCard(p) + '</div><div class="r41-selected-meta"><h3>' + txt(p.name) + '</h3><p>' + txt(p.pos) + ' · LV. ' + p.level + ' · ' + role + '</p><p>' + txt(p.nationality) + ' · ' + p.age + '세 · ' + txt(p.foot) + '</p></div></div>' +
      '<div class="r31-player-health"><span>컨디션 ' + condition(p) + '</span><span>체력 ' + fitness(p) + '</span></div><div class="r31-player-xp"><span>경험치</span><progress aria-label="레벨 경험치" value="' + xp + '" max="' + xpNeed + '"></progress><small>' + xp + ' / ' + xpNeed + '</small></div>' +
      (playerUnavailable(p) ? '<div class="r31-player-warning">' + txt(playerUnavailableLabel278(p)) + (Number(p.injuryMatches || 0) > 0 ? medicalButtonM27(p) : '') + '</div>' : '') +
      '<div class="r31-selected-actions"><button class="btn sub mini" onclick="openPitchPlayer(' + p.id + ')">선수 카드</button><button class="btn sub mini" onclick="openTacticsEnhance108(' + p.id + ')" ' + (simState ? 'disabled' : '') + '>강화</button><button class="btn sub mini" onclick="openPotionUse(' + p.id + ')" ' + (simState ? 'disabled' : '') + '>경험치 포션</button></div>' +
      (!isStarter ? '<div class="r31-placement"><button class="btn mini" onclick="chooseSquadStarter(' + p.id + ')" ' + (!available ? 'disabled' : '') + '>선발 등록</button>' + (!isBench ? '<button class="btn sub mini" onclick="chooseSquadBench(' + p.id + ')" ' + (!available ? 'disabled' : '') + '>후보 등록</button>' : '') + '</div>' : '') +
      '<details class="r31-player-details" ' + (state.details ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'details\',this.open)"><summary>상세 정보 · 선수 관리</summary><div class="r31-details-body"><dl><div><dt>선수 가치</dt><dd>' + formatGBP(playerValueM30(p)) + '</dd></div><div><dt>계약 만료</dt><dd>' + txt(String(p.contractUntil || '–')) + '년</dd></div></dl>' +
      positionInfo171(p) + jerseyPickerControl(p) + '<div class="r31-detail-actions"><button class="btn sub mini" onclick="go(\'operations\')">계약 관리</button>' + (story ? '<button class="btn sub mini" onclick="openTacticsStory108(' + p.id + ')">선수 스토리</button>' : '') +
      '<button class="btn sub mini" onclick="confirmReturnCard(' + p.id + ')" ' + (!canRemoveSquadPlayer(p) ? 'disabled' : '') + '>카드로 이동</button><button class="btn sub mini r31-danger" onclick="confirmReleasePlayer(' + p.id + ')" ' + (!canRemoveSquadPlayer(p) ? 'disabled' : '') + '>방출</button></div></div></details>';
    return panel('선택 선수', summary, '<span>' + txt(p.pos) + '</span>', 'r31-player');
  }
  function renderSquad() {
    const squad = myPlayers().slice();
    if (!squad.length) return '<div class="r31-empty">소속 선수가 없습니다.</div>';
    const groups = squadGroups(), order = currentLineup();
    if (!squad.some(p => p.id === selectedPlayer)) selectedPlayer = groups.start[0]?.id ?? squad[0].id;
    const p = squad.find(q => q.id === selectedPlayer);
    playerBio(p);
    const matching = q => (squadFilterPos === 'ALL' || q.pos === squadFilterPos) && cardNameMatchesP12(q, squadFilterQuery) && playerFilterMatchPS03(q, 'squad');
    const sort = list => {
      if (ps05SortState.squad) return ps05Rows(list, 'squad', true);
      return list.slice().sort((a, b) => squadFilterSort === 'fitness' ? playerFitness(b) - playerFitness(a) : squadFilterSort === 'pts' ? b.pts - a.pts : squadFilterSort === 'level' ? b.level - a.level : squadFilterSort === 'enhance' ? enhancementLevel(b) - enhancementLevel(a) : squadFilterSort === 'name' ? String(a.name).localeCompare(String(b.name), 'ko') : squadFilterSort === 'lineup' ? (order.includes(a.id) ? order.indexOf(a.id) : 99) - (order.includes(b.id) ? order.indexOf(b.id) : 99) || totalStatR26(b) - totalStatR26(a) : totalStatR26(b) - totalStatR26(a));
    };
    const lists = [['선발', 'starters', groups.start], ['후보 (최대 8명)', 'bench', groups.bench], ['2군', 'reserves', groups.reserve]].map(([label, key, list]) => [label, key, sort(list.filter(matching))]);
    const selectedLists = lists.filter(([label]) => squadFilterGroup === 'ALL' || label === squadFilterGroup);
    const count = selectedLists.reduce((n, [, , list]) => n + list.length, 0);
    const hasSearch = !!squadFilterQuery || squadFilterPos !== 'ALL' || squad.some(q => !playerFilterMatchPS03(q, 'squad'));
    const tabs = '<div class="r31-roster-tabs" role="group" aria-label="선수단 구분">' + [['ALL', '전체'], ['선발', '선발'], ['후보 (최대 8명)', '후보'], ['2군', '2군']].map(([key, label]) => '<button type="button" aria-pressed="' + (squadFilterGroup === key) + '" class="' + (squadFilterGroup === key ? 'active' : '') + '" onclick="squadFilterSet(\'group\',\'' + key + '\')">' + label + '</button>').join('') + '</div>';
    const options = values => values.map(([key, label]) => '<option value="' + key + '" ' + (squadFilterSort === key ? 'selected' : '') + '>' + label + '</option>').join('');
    const filters = playerSearchBarPS02('squad-search', squadFilterQuery, 'applySquadSearchPS02', 'squadFilterReset', count, squad.length) + '<div class="r31-filter-actions">' + tabs + '<details ' + (state.extraFilters ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'extraFilters\',this.open)"><summary>상세 검색</summary><div class="r31-filter-body">' + playerFilterBarPS03('squad', squad) + '<select aria-label="포지션" onchange="squadFilterSet(\'pos\',this.value)"><option value="ALL">전체 포지션</option>' + [...new Set(squad.map(q => q.pos))].sort().map(pos => '<option value="' + pos + '" ' + (pos === squadFilterPos ? 'selected' : '') + '>' + pos + '</option>').join('') + '</select><select aria-label="정렬" onchange="squadFilterSet(\'sort\',this.value)">' + options([['lineup', '배치 순'], ['ovr', '스탯 순'], ['fitness', '체력 순'], ['pts', '포인트 순'], ['level', '레벨 순'], ['enhance', '강화 순'], ['name', '이름 순']]) + '</select></div></details></div>';
    const club = own(), record = points[manager] || { w: 0, d: 0, l: 0 };
    const rank = standing(club.league).findIndex(q => q.id === manager) + 1;
    const clubHeader = '<div class="r40-selected-header"><div class="r40-portrait" role="img" aria-label="' + escapeAttr(p.name+' 선수 얼굴') + '">' + (avatar(p,72)||svgAvatarFallback(p,72)).replace(/loading="lazy"/g,'loading="eager"') + '</div><div class="r40-club-crest">' + shield(club) + '</div><div class="r40-selected-heading"><h1>' + txt(p.name) + '</h1><p>' + txt(club.name) + '</p><small>' + (rank > 0 ? rank + '위 · ' : '') + record.w + '승 ' + record.d + '무 ' + record.l + '패</small></div><div class="r40-selected-meta"><b>LV. ' + p.level + '</b><span>' + txt(p.pos) + ' · ' + p.age + '세</span><small>' + squad.length + ' / ' + squadCapacity() + '명</small></div></div>';
    const team = classicTeamStatusEN04(groups.start[0] || p);
    const teamStrip = '<div class="r31-team-effect" title="선발 11명 충족 시 +1, 같은 기준의 후보 5명 추가 충족 시 +2"><span>팀 강화 <b>+' + team.effect + '</b></span><small>선발 ' + team.start + '/11 · 후보 ' + Math.min(5, team.bench) + '/5</small></div>';
    const rosterBody = selectedLists.map(([label, key, list]) => {
      const body = roster(key === 'starters' ? '선발 선수' : key === 'bench' ? '후보 선수' : '2군 선수', list, key);
      return key === 'reserves' && squadFilterGroup === 'ALL' && !hasSearch ? '<details class="r31-reserves" ' + (state.reserves ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'reserves\',this.open)"><summary>2군 선수 <b>' + list.length + '명</b></summary>' + body + '</details>' : body;
    }).join('');
    const bills = payrollClubV1().bills.filter(b => !b.paid), blocked = squad.filter(q => financeReason278(q));
    const warning = bills.length || blocked.length ? '<div class="r31-finance-warning" role="status"><span>' + [bills.length ? '미납 급여 ' + bills.length + '건' : '', blocked.length ? '출전 제한 ' + blocked.length + '명' : ''].filter(Boolean).join(' · ') + '</span><button class="btn sub mini" onclick="go(\'operations\')">청구서 확인</button></div>' : '';
    const squadMore = '<details class="r31-squad-more" ' + (state.management ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'management\',this.open)"><summary>선수단 관리</summary><div class="r31-detail-actions"><button class="btn sub mini" onclick="go(\'shop\');setShopTab(\'items\')">정원 확장</button><button class="btn sub mini" onclick="go(\'cards\')">보유 선수 카드</button><button class="btn sub mini" onclick="go(\'reserveTeam212\')">2군 운영</button></div><details ' + (state.youth ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'youth\',this.open)"><summary>유소년 선수 보관함</summary>' + youthVaultHTML() + '</details></details>';
    return warning + '<div class="r31-squad"><aside class="r31-squad-growth">' + growth(p) + '</aside><div class="r31-squad-roster">' + clubHeader + '<section class="r31-search">' + filters + teamStrip + '</section>' + rosterBody + squadMore + '</div><aside class="r31-squad-side">' + selected(p, groups) + panel('포메이션', squadLineupStrip(), '<button class="btn sub mini" onclick="go(\'tactics\')">전술</button>', 'r31-formation') + '</aside></div>';
  }
  const previous = root.viewSquad;
  if (typeof previous !== 'function') return;
  root.viewSquad = function () {
    if (!root.ElevosNavigationD01?.enabled() || manager === null) return previous.apply(this, arguments);
    return renderSquad();
  };
  root.ElevosClassicSquadR31 = Object.freeze({
    remember(key, open) { if (Object.hasOwn(state, key)) state[key] = !!open; },
    growGroup(index) {
      const p=myPlayers().find(q=>q.id===selectedPlayer);
      if(!p||simState||p.pts<1)return;
      const group=tmStatGroups(p)[index];
      const key=group&&groupKey(p,group.attrs);
      if(key)upgrade(key,1);
    },
    toggleGrowth(index,button) {
      const open=!openGrowthGroups.has(index);
      if(open)openGrowthGroups.add(index);else openGrowthGroups.delete(index);
      const details=button.closest('.r40-growth-group')?.querySelector('.r40-group-details');
      if(details)details.hidden=!open;
      button.setAttribute('aria-expanded',String(open));button.textContent=open?'▴':'▾';
    },
    pick(id) {
      const active = document.activeElement;
      const restore = active?.classList?.contains('r31-roster-row');
      const offsets = [...document.querySelectorAll('.r31-table-scroll')].map(node => node.scrollTop);
      tmPickRoster(id);
      document.querySelectorAll('.r31-table-scroll').forEach((node, index) => { node.scrollTop = offsets[index] || 0; });
      if (restore) document.querySelector('.r31-roster-row[data-player-id="' + id + '"]')?.focus({ preventScroll: true });
    },
    key(event, id) {
      if (event.target !== event.currentTarget) return;
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.pick(id); return; }
      if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      const rows = [...document.querySelectorAll('.r31-roster-row')].filter(row => !row.closest('details:not([open])') && row.getClientRects().length);
      const index = rows.findIndex(row => Number(row.dataset.playerId) === id);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
      if (!rows[next]) return;
      event.preventDefault(); this.pick(Number(rows[next].dataset.playerId));
      const selected = document.querySelector('.r31-roster-row[data-player-id="' + rows[next].dataset.playerId + '"]');
      selected?.focus({ preventScroll: true });
      selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
})(window);
