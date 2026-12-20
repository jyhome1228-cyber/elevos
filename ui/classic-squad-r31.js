/* R31: one roster, one selected player. Career rules stay in game-legacy.js. */
(function (root) {
  'use strict';
  const state = { extraFilters: false, reserves: false, management: false, details: false, youth: false };
  // A01: read-only legacy-to-core boundary. Player command paths keep the
  // original live objects until the dedicated command adapter is validated.
  let careerReaderA01 = null;
  let careerReadErrorA01 = false;
  const a01ScriptUrl = root.document?.currentScript?.src;
  if (a01ScriptUrl) {
    const a01ModuleUrl = new URL('../core/career-state-a01.mjs', a01ScriptUrl).href;
    void import(a01ModuleUrl).then(({ createCareerReader }) => {
      careerReaderA01 = createCareerReader(() => ({
        managerId: manager,
        club: manager === null ? null : own(),
        season, round, formation, page, walletGBP,
        players: myPlayers(),
        cards: coachCards,
        record: manager === null ? null : points[manager],
        matchRunning: !!simState,
        rewardPending: !!pendingReward
      }));
    }).catch(error => {
      if (!careerReadErrorA01) root.ElevosDiagnosticsQ10?.record('career-read-a01-module', error);
      careerReadErrorA01 = true;
    });
  }
  function safeCareerReadA01() {
    if (!careerReaderA01) return null;
    try { return careerReaderA01.read(); }
    catch (error) {
      if (!careerReadErrorA01) root.ElevosDiagnosticsQ10?.record('career-read-a01', error);
      careerReadErrorA01 = true;
      return null; // keep the exact existing UI path on a projection failure
    }
  }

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

  /* R48: face art is independent of the club badge and season card.
     A verified direct portrait overlays the existing face atlas; if it fails,
     the deterministic atlas/SVG fallback remains visible. */
  function portraitR48(p, size = 94) {
    const label = escapeAttr((p?.name || '선수') + ' 얼굴');
    const candidate = [p?.faceImage, p?.faceUrl, p?.portraitImage, p?.portraitUrl, p?.photoUrl]
      .find(value => typeof value === 'string' && /^(https:\/\/|\.\.?\/|\/?assets\/)[^\s<>"']+$/i.test(value.trim()));
    const direct = candidate ? '<img class="r48-face-direct" alt="" src="' + escapeAttr(candidate.trim()) +
      '" loading="eager" decoding="async" data-state="loading"'+
      ' onload="this.dataset.state=\'loaded\'"'+
      ' onerror="this.dataset.state=\'failed\';this.style.display=\'none\'">' : '';
    return '<div class="r48-portrait" role="img" aria-label="' + label + '" data-photo="' + (candidate ? 'direct' : 'atlas') + '">' +
      '<span class="r48-face-atlas">' + (root.ElevosFaceR49?.render(p, size, { direct: false }) || avatar(p, size) || svgAvatarFallback(p, size)) + '</span>' + direct + '</div>';
  }
  function clubMarkR48(c) { return c ? '<span class="r48-club-mark" aria-label="' + escapeAttr(c.name + ' 구단 로고') + '">' + shield(c) + '</span>' : ''; }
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
  let lastGrowthPlayerR60 = null;
  function groupKey(p, attrs) {
    const allowed = new Set(growthKeysM30(p));
    return attrs.map(([key]) => key).filter(key => allowed.has(key) && growthRoomM38(p,key)>0)
      .sort((a,b) => trainedStatD11(p,a)-trainedStatD11(p,b))[0];
  }
  function playerInfoGroups(p) {
    const cap = 99 + classicEnhancementBonus(p);
    return tmStatGroups(p).map(group => ({
      ...group,
      base: group.attrs.reduce((sum, [key]) => sum + trainedStatD11(p, key), 0),
      value: group.attrs.reduce((sum, [key]) => sum + effectiveStat(p, key), 0),
      max: group.attrs.length * cap
    }));
  }
  function playerInfoRadar(groups) {
    const ordered = [groups[0], groups[3], groups[2], groups[1], groups[4]];
    const labels = ['공통', '수비', '패스', '공격', '골키핑'];
    const point = (index, radius) => {
      const angle = (-90 + index * 72) * Math.PI / 180;
      return [(86 + Math.cos(angle) * radius).toFixed(2), (77 + Math.sin(angle) * radius).toFixed(2)];
    };
    const ring = radius => ordered.map((_, index) => point(index, radius).join(',')).join(' ');
    const description = ordered.map(group => group.name + ' ' + group.value + ' / ' + group.max).join(', ');
    return '<div class="r45-radar"><svg viewBox="0 0 172 152" role="img" aria-label="' + escapeAttr('선수 능력치 오각형 그래프: ' + description) + '">' +
      [0.33, 0.67, 1].map(ratio => '<polygon class="r45-radar-grid" points="' + ring(51 * ratio) + '"/>').join('') +
      ordered.map((_, index) => '<path class="r45-radar-axis" d="M86 77L' + point(index, 51).join(' ') + '"/>').join('') +
      '<polygon class="r45-radar-value" points="' + ordered.map((group, index) => point(index, 51 * Math.max(0, Math.min(1, group.value / group.max))).join(',')).join(' ') + '"/>' +
      labels.map((label, index) => { const [x, y] = point(index, 68); return '<text x="' + x + '" y="' + y + '">' + label + '</text>'; }).join('') + '</svg></div>';
  }
  function renderPlayerInfo(p, options = {}) {
    if (!p) return '';
    const editable = options.readOnly === false && manager !== null && p.club === manager && p.id === selectedPlayer && players.includes(p);
    // R60: reveal the first trainable group when changing to a player with unspent PT.
    // This changes presentation only; no player data, level or XP is rewritten.
    if (editable && lastGrowthPlayerR60 !== p.id) {
      lastGrowthPlayerR60 = p.id;
      openGrowthGroups.clear();
      if (Number(p.pts) > 0) openGrowthGroups.add(0);
    }
    const groups = playerInfoGroups(p), allowed = editable ? new Set(growthKeysM30(p)) : new Set();
    const bonus = classicEnhancementBonus(p), level = enhancementLevel(p), team = classicTeamEffect(p), total = totalStatR26(p);
    const club = playerClubPS04(p) || clubs.find(c => String(c.id) === String(p.marketOriginClubR44)) || null;
    const league = club && LEAGUES[club.league];
    const xpNeed = playerLevelXpNeedP21(), xp = Math.max(0, Math.min(xpNeed, Number(p.xp) || 0));
    const valueText = (value, unit = '') => value === undefined || value === null || value === '' ? '–' : txt(value) + unit;
    const numberText = (value, unit = '') => Number.isFinite(Number(value)) && Number(value) > 0 ? txt(value) + unit : '–';
    const effectText = '개인 강화 +' + level + ' · 팀 효과 +' + team + ' · 능력치 효과 +' + bonus;
    const header = '<div class="r45-info-title"><h2>player info</h2><span>선수 정보</span></div>' +
      '<div class="r45-identity r48-profile-identity"><div class="r45-player-face r48-profile-face">' + portraitR48(p, 94) + '</div>' +
      '<div class="r45-total-kit ' + enhancementTier(p) + '" data-stat-tier="' + (total >= 1500 ? 'high' : total >= 1400 ? 'mid' : 'base') + '" data-team-effect="' + team + '" role="img" aria-label="' + escapeAttr('총 스탯 ' + total + ' · ' + effectText) + '" title="' + escapeAttr('18개 세부 능력치 합계 ' + total + ' · ' + effectText) + '"><b>' + total + '</b><em class="r47-kit-bonus">+' + bonus + '</em></div>' +
      '<div class="r45-identity-copy"><h3>' + txt(p.name) + '</h3><p class="r48-identity-club">' + clubMarkR48(club) + '<span>' + txt(club?.name || p.marketOriginR44 || '미소속') + '</span></p><small>' + txt(league ? league[0] + ' · ' + league[1] : specialLabel(p)) + '</small></div></div>';
    const pt = Math.max(0, Math.floor(Number(p.pts) || 0));
    const progress = '<div class="r45-level-strip r60-level-strip" data-points="' + pt + '"><b>LV. ' + (p.level || 1) + '</b><progress aria-label="선수 경험치 ' + xp + ' / ' + xpNeed + '" value="' + xp + '" max="' + xpNeed + '" title="경험치 ' + xp + ' / ' + xpNeed + '"></progress><span>잔여 PT <b>' + pt + '</b></span></div>' +
      (editable ? '<div class="r60-growth-guide" role="note"><strong>' + (pt ? '능력치 직접 투자 가능' : '경험치로 선수 성장') + '</strong><span>레벨업 시 1 PT · 세부 능력치를 펼쳐 +1 또는 전체 투자 · 육성 최대 99</span></div>' : '');
    const rows = groups.map(({ name, attrs, base, value, max }, index) => {
      const open = editable && openGrowthGroups.has(index), pct = Math.max(0, Math.min(100, 100 * value / max));
      const details = attrs.map(([key, label]) => {
        const stat = effectiveStat(p, key), trained = trainedStatD11(p, key);
        return '<div class="r45-stat-row"><span>' + txt(label) + '</span><b class="' + statClass(stat) + '" title="기본·육성 ' + trained + ' + 강화·팀 효과 ' + bonus + '">' + stat + '</b>' +
          (editable ? (allowed.has(key) ? growthButtonsM30(p, key) : '<span class="r45-stat-untrainable" title="필드 선수는 골키핑을 직접 육성할 수 없습니다.">–</span>') : '') + '</div>';
      }).join('');
      return '<section class="r45-stat-group" data-group-index="' + index + '"><div class="r45-group-label">' + txt(name) + '</div><div class="r45-gauge-row">' +
        '<button type="button" class="r45-group-toggle" data-group-name="' + escapeAttr(name) + '" aria-label="' + escapeAttr(name + ' 세부 능력치 ' + (open ? '접기' : '펼치기')) + '" aria-expanded="' + open + '" onclick="ElevosClassicPlayerInfoR45.toggleGroup(this)">' + (open ? '−' : '+') + '</button>' +
        '<div class="r45-gauge" role="meter" aria-label="' + escapeAttr(name) + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="' + value + '" aria-valuetext="' + value + ' / ' + max + '" title="' + escapeAttr(name + ' 합계 ' + value + ' / ' + max + ' · 기본·육성 ' + base + ' + 강화·팀 효과 ' + (value - base)) + '">' +
        '<span class="r45-gauge-track"><span class="r45-gauge-fill" style="width:' + pct.toFixed(3) + '%"><i class="r45-gauge-cursor"></i></span></span><b class="r45-gauge-value"><span>' + value + '</span><small>/' + max + '</small></b></div></div>' +
        '<div class="r45-group-details" ' + (open ? '' : 'hidden') + '>' + details + '</div></section>';
    }).join('');
    const facts = [['나이', numberText(p.age, '세')], ['키', numberText(p.height, ' cm')], ['주로 쓰는 발', valueText(p.foot)], ['국적', valueText(p.nationality)], ['몸무게', numberText(p.weight, ' kg')], ['포지션', valueText(p.pos)]];
    const bio = '<div class="r45-profile-bottom"><dl class="r45-bio">' + facts.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('') + '</dl>' + playerInfoRadar(groups) + '</div>';
    const footer = '<div class="r45-info-foot"><span title="' + escapeAttr(effectText) + '">강화 <b>+' + level + '</b><span class="r45-effect-divider">·</span>팀 <b>+' + team + '</b></span>' + (editable ? growthAutoButtonM30(p) : '<span>' + txt(p.pos) + '</span>') + '</div>';
    return '<section class="r45-player-info' + (options.compact ? ' r45-info-compact' : '') + '" data-editable="' + editable + '" data-stat-tier="' + (total >= 1500 ? 'high' : total >= 1400 ? 'mid' : 'base') + '" aria-label="' + escapeAttr(p.name + ' 선수 정보') + '">' + header + progress + '<div class="r45-stat-list">' + rows + '</div>' + bio + footer + '</section>';
  }
  root.ElevosClassicPlayerInfoR45 = Object.freeze({
    render: renderPlayerInfo,
    toggleGroup(button) {
      const group = button?.closest('.r45-stat-group'), details = group?.querySelector('.r45-group-details');
      if (!details) return;
      const open = details.hidden;
      details.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', button.dataset.groupName + ' 세부 능력치 ' + (open ? '접기' : '펼치기'));
      button.textContent = open ? '−' : '+';
      if (group.closest('.r45-player-info')?.dataset.editable === 'true') {
        const index = Number(group.dataset.groupIndex);
        if (open) openGrowthGroups.add(index); else openGrowthGroups.delete(index);
      }
    }
  });
  function growth(p) { return renderPlayerInfo(p, { readOnly: false }); }
  function selected(p, groups) {
    const available = !simState && !playerUnavailable(p) && !isBTeam213(p);
    const isStarter = groups.start.some(q => q.id === p.id);
    const isBench = groups.bench.some(q => q.id === p.id);
    const story = p.lnSpecial || p.growthSpecial || p.pioneersSpecial || p.ballonSpecial || p.momentSpecial || p.legendSpecial || p.redSpecial;
    const xpNeed = playerLevelXpNeedP21();
    const xp = Math.max(0, Math.min(xpNeed, Number(p.xp) || 0));
    const role = isStarter ? '선발' : isBench ? '후보' : '2군';
    const club = playerClubPS04(p) || clubs.find(c => String(c.id) === String(p.marketOriginClubR44)) || null;
    const summary = '<div class="r48-selected-heading"><div class="r48-selected-face">' + portraitR48(p, 108) + '</div><div class="r48-selected-copy"><h3>' + txt(p.name) + '</h3>' +
      '<p>' + txt(p.pos) + ' · LV. ' + p.level + ' · ' + role + '</p><p>' + txt(p.nationality || '–') + ' · ' + txt(p.age || '–') + '세 · ' + txt(p.foot || '–') + '</p>' +
      '<div class="r48-selected-club">' + clubMarkR48(club) + '<span>' + txt(club?.name || p.marketOriginR44 || '미소속') + '</span></div></div></div>' +
      '<div class="r48-secondary-card"><div class="r41-original-card">' + officialPlayerCard(p) + '</div><div class="r48-card-note"><strong>선수 카드</strong><span>' + txt(specialLabel(p)) + '</span><small>강화 +' + enhancementLevel(p) + ' · 총 스탯 ' + totalStatR26(p) + '</small></div></div>' +
      '<div class="r31-player-health"><span>컨디션 ' + condition(p) + '</span><span>체력 ' + fitness(p) + '</span></div><div class="r31-player-xp"><span>경험치</span><progress aria-label="레벨 경험치" value="' + xp + '" max="' + xpNeed + '"></progress><small>' + xp + ' / ' + xpNeed + '</small></div>' +
      (playerUnavailable(p) ? '<div class="r31-player-warning">' + txt(playerUnavailableLabel278(p)) + (Number(p.injuryMatches || 0) > 0 ? medicalButtonM27(p) : '') + '</div>' : '') +
      '<div class="r31-selected-actions"><button type="button" class="btn sub mini r54-place-player" onclick="ElevosClassicSquadR31.toggleLineup(true)" aria-pressed="' + (!!tmSwapArmed && tmSwapPlayerId === p.id) + '" ' + (simState || playerUnavailable(p) || isBTeam213(p) ? 'disabled' : '') + '>' + (tmSwapArmed && tmSwapPlayerId === p.id ? '배치 취소' : '선수 배치') + '</button><button class="btn sub mini" onclick="openPitchPlayer(' + p.id + ')">선수 카드</button><button class="btn sub mini" onclick="openTacticsEnhance108(' + p.id + ')" ' + (simState ? 'disabled' : '') + '>강화</button><button class="btn sub mini" onclick="openPotionUse(' + p.id + ')" ' + (simState ? 'disabled' : '') + '>경험치 포션</button></div>' +
      (!isStarter ? '<div class="r31-placement"><button class="btn mini" onclick="chooseSquadStarter(' + p.id + ')" ' + (!available ? 'disabled' : '') + '>선발 등록</button>' + (!isBench ? '<button class="btn sub mini" onclick="chooseSquadBench(' + p.id + ')" ' + (!available ? 'disabled' : '') + '>후보 등록</button>' : '') + '</div>' : '') +
      '<details class="r31-player-details" ' + (state.details ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'details\',this.open)"><summary>상세 정보 · 선수 관리</summary><div class="r31-details-body"><dl><div><dt>선수 가치</dt><dd>' + formatGBP(playerValueM30(p)) + '</dd></div><div><dt>계약 만료</dt><dd>' + txt(String(p.contractUntil || '–')) + '년</dd></div></dl>' +
      positionInfo171(p) + jerseyPickerControl(p) + '<div class="r31-detail-actions"><button class="btn sub mini" onclick="go(\'operations\')">계약 관리</button>' + (story ? '<button class="btn sub mini" onclick="openTacticsStory108(' + p.id + ')">선수 스토리</button>' : '') +
      '<button class="btn sub mini" onclick="confirmReturnCard(' + p.id + ')" ' + (!canRemoveSquadPlayer(p) ? 'disabled' : '') + '>카드로 이동</button><button class="btn sub mini r31-danger" onclick="confirmReleasePlayer(' + p.id + ')" ' + (!canRemoveSquadPlayer(p) ? 'disabled' : '') + '>방출</button></div></div></details>';
    return panel('선택 선수', summary, '<span>' + txt(p.pos) + '</span>', 'r31-player');
  }
  /* R54: a clear, reversible two-step selection/placement surface.
     Career lineup swaps and persistence remain in game-legacy.js. */
  function lineupPanel() {
    const markup = squadLineupStrip();
    if (!root.ElevosNavigationD01?.enabled()) return markup;
    const armed = !!tmSwapArmed && !simState;
    const sourceId = armed ? tmSwapPlayerId : selectedPlayer;
    const player = myPlayers().find(p => p.id === sourceId);
    const slots = formationSlots103(), starters = currentLineup();
    const from = player && starters.includes(player.id) ? '선발' : '후보·2군';
    const safeName = player ? txt(player.name) : '선수를 선택하세요';
    const title = armed ? '교체할 포지션 선택' : '선수 선택 후 배치';
    const instructions = armed
      ? '경기장의 위치를 선택하면 기존 선수와 교체됩니다. Esc 또는 배치 취소로 돌아갈 수 있습니다.'
      : '선발·후보·2군에서 선수를 선택하고, 선수 배치를 눌러 교체할 위치를 지정하세요.';
    const replaced = markup
      .replace('onclick="tmToggleSwap()"', 'onclick="ElevosClassicSquadR31.toggleLineup(false)"')
      .replace(/onclick="tmSelectSlot\((\d+)\)"/g, (whole, indexString) => {
        const i = Number(indexString), slot = slots[i];
        if (!slot) return whole;
        const exact = player?.pos === slot.r;
        const related = !!player && ROLE_FAMILY[player.pos] === ROLE_FAMILY[slot.r];
        const fit = exact ? 'natural' : related ? 'related' : 'other';
        return 'data-r54-slot="' + i + '" data-r54-fit="' + fit + '" data-r54-role="' +
          escapeAttr(slot.r) + '" onclick="ElevosClassicSquadR31.selectLineupSlot(' + i + ')"';
      });
    const guide = '<div class="r54-lineup-guide" role="status" aria-live="polite">' +
      '<div class="r54-guide-main"><strong>' + title + '</strong><span>' + safeName +
      (player ? ' · ' + txt(player.pos) + ' · ' + from : '') + '</span></div>' +
      '<p>' + instructions + '</p></div>';
    const foot = '<div class="r54-lineup-foot">' +
      '<span>선발 배치 후 자동 저장</span><small>드래그 또는 위치 클릭으로 교체</small></div>';
    return '<div class="r54-lineup" data-armed="' + armed + '">' + guide + replaced + foot + '</div>';
  }
  function renderSquad() {
    const squad = myPlayers().slice();
    const careerA01 = safeCareerReadA01();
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
    const tabs = '<div class="r31-roster-tabs" role="group" aria-label="선수단 구분">' + [['ALL', '전체'], ['선발', '선발'], ['후보 (최대 8명)', '후보'], ['2군', '2군']].map(([key, label]) => '<button type="button" data-r53-group="' + escapeAttr(key) + '" aria-pressed="' + (squadFilterGroup === key) + '" class="' + (squadFilterGroup === key ? 'active' : '') + '" onclick="ElevosClassicSquadR31.filterGroup(this.dataset.r53Group)" onkeydown="ElevosClassicSquadR31.filterKey(event)">' + label + '</button>').join('') + '</div>';
    const options = values => values.map(([key, label]) => '<option value="' + key + '" ' + (squadFilterSort === key ? 'selected' : '') + '>' + label + '</option>').join('');
    const filters = playerSearchBarPS02('squad-search', squadFilterQuery, 'ElevosClassicSquadR31.search', 'ElevosClassicSquadR31.resetSearch', count, squad.length) + '<div class="r31-filter-actions">' + tabs + '<details ' + (state.extraFilters ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'extraFilters\',this.open)"><summary>상세 검색</summary><div class="r31-filter-body">' + playerFilterBarPS03('squad', squad) + '<select aria-label="포지션" onchange="squadFilterSet(\'pos\',this.value)"><option value="ALL">전체 포지션</option>' + [...new Set(squad.map(q => q.pos))].sort().map(pos => '<option value="' + pos + '" ' + (pos === squadFilterPos ? 'selected' : '') + '>' + pos + '</option>').join('') + '</select><select aria-label="정렬" onchange="squadFilterSet(\'sort\',this.value)">' + options([['lineup', '배치 순'], ['ovr', '스탯 순'], ['fitness', '체력 순'], ['pts', '포인트 순'], ['level', '레벨 순'], ['enhance', '강화 순'], ['name', '이름 순']]) + '</select></div></details></div>';
    const club = own(), record = points[manager] || { w: 0, d: 0, l: 0 };
    const rank = standing(club.league).findIndex(q => q.id === manager) + 1;
    const clubHeader = '<div class="r31-club-heading">' + shield(club) + '<div><h1>' + txt(careerA01?.club?.name ?? club.name) + '</h1><p>' + (rank > 0 ? rank + '위 · ' : '') + record.w + '승 ' + record.d + '무 ' + record.l + '패</p></div><span>' + (careerA01?.rosterCount === squad.length ? careerA01.rosterCount : squad.length) + ' / ' + squadCapacity() + '명</span></div>';
    const team = classicTeamStatusEN04(groups.start[0] || p);
    const teamStrip = '<div class="r31-team-effect" title="선발 11명 충족 시 +1, 같은 기준의 후보 5명 추가 충족 시 +2"><span>팀 강화 <b>+' + team.effect + '</b></span><small>선발 ' + team.start + '/11 · 후보 ' + Math.min(5, team.bench) + '/5</small></div>';
    const rosterBody = selectedLists.map(([label, key, list]) => {
      const body = roster(key === 'starters' ? '선발 선수' : key === 'bench' ? '후보 선수' : '2군 선수', list, key);
      return key === 'reserves' && squadFilterGroup === 'ALL' && !hasSearch ? '<details class="r31-reserves" ' + (state.reserves ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'reserves\',this.open)"><summary>2군 선수 <b>' + list.length + '명</b></summary>' + body + '</details>' : body;
    }).join('');
    const bills = payrollClubV1().bills.filter(b => !b.paid), blocked = squad.filter(q => financeReason278(q));
    const warning = bills.length || blocked.length ? '<div class="r31-finance-warning" role="status"><span>' + [bills.length ? '미납 급여 ' + bills.length + '건' : '', blocked.length ? '출전 제한 ' + blocked.length + '명' : ''].filter(Boolean).join(' · ') + '</span><button class="btn sub mini" onclick="go(\'operations\')">청구서 확인</button></div>' : '';
    const squadMore = '<details class="r31-squad-more" ' + (state.management ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'management\',this.open)"><summary>선수단 관리</summary><div class="r31-detail-actions"><button class="btn sub mini" onclick="go(\'shop\');setShopTab(\'items\')">정원 확장</button><button class="btn sub mini" onclick="go(\'cards\')">보유 선수 카드</button><button class="btn sub mini" onclick="go(\'reserveTeam212\')">2군 운영</button></div><details ' + (state.youth ? 'open' : '') + ' ontoggle="ElevosClassicSquadR31.remember(\'youth\',this.open)"><summary>유소년 선수 보관함</summary>' + youthVaultHTML() + '</details></details>';
    return warning + '<div class="r31-squad r60-squad"><aside class="r31-squad-growth">' + growth(p) + '</aside><div class="r31-squad-roster">' + clubHeader + '<section class="r31-search">' + filters + teamStrip + '</section>' + rosterBody + squadMore + '</div><aside class="r31-squad-side">' + selected(p, groups) + panel('포메이션', lineupPanel(), '<button class="btn sub mini" onclick="go(\'tactics\')">전술</button>', 'r31-formation') + '</aside></div>';
  }
  const previous = root.viewSquad;
  if (typeof previous !== 'function') return;
  root.viewSquad = function () {
    if (!root.ElevosNavigationD01?.enabled() || manager === null) return previous.apply(this, arguments);
    return renderSquad();
  };
  /* R53: keep input focus and viewport position when a filter re-renders the squad. */
  const groupKeys = ['ALL', '선발', '후보 (최대 8명)', '2군'];
  function rememberViewport(action, focusSelector) {
    const y = Number(root.scrollY) || 0;
    const x = Number(root.scrollX) || 0;
    action();
    const target = focusSelector ? document.querySelector(focusSelector) : null;
    if (target && typeof target.focus === 'function') target.focus({ preventScroll:true });
    if (typeof root.scrollTo === 'function' &&
        (Math.abs((Number(root.scrollY) || 0) - y) > 1 || Math.abs((Number(root.scrollX) || 0) - x) > 1)) {
      root.scrollTo(x, y);
    }
  }
  function visibleRowScroll(row) {
    const scroll = row?.closest('.r31-table-scroll');
    if (!scroll) return;
    const bounds = scroll.getBoundingClientRect(), rect = row.getBoundingClientRect();
    if (rect.top < bounds.top) scroll.scrollTop += rect.top - bounds.top;
    else if (rect.bottom > bounds.bottom) scroll.scrollTop += rect.bottom - bounds.bottom;
  }
  root.ElevosClassicSquadR31 = Object.freeze({
    portraitHTML: portraitR48,
    remember(key, open) { if (Object.hasOwn(state, key)) state[key] = !!open; },
    toggleLineup(fromSelected = false) {
      if (simState) return;
      const selector = fromSelected
        ? '.r31-selected-actions .r54-place-player'
        : '.r54-lineup .tm-swap-toggle';
      rememberViewport(() => tmToggleSwap(), selector);
    },
    selectLineupSlot(index) {
      if (!Number.isSafeInteger(index) || index < 0 || index > 10) return;
      rememberViewport(() => tmSelectSlot(index),
        '.r54-lineup .tm-pitch-dot[data-r54-slot="' + index + '"]');
    },
    cancelLineup() {
      if (!tmSwapArmed || simState) return;
      rememberViewport(() => tmToggleSwap(), '.r54-lineup .tm-swap-toggle');
    },
    filterGroup(key) {
      if (!groupKeys.includes(key)) return;
      rememberViewport(() => squadFilterSet('group',key),
        '.r31-roster-tabs button[data-r53-group="'+key+'"]');
    },
    filterKey(event) {
      if (event.target !== event.currentTarget) return;
      const i = groupKeys.indexOf(event.currentTarget.dataset.r53Group);
      if (i < 0 || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? groupKeys.length-1 :
        (i + (event.key === 'ArrowRight' ? 1 : -1) + groupKeys.length) % groupKeys.length;
      this.filterGroup(groupKeys[next]);
    },
    search(value) {
      rememberViewport(() => applySquadSearchPS02(value), '#squad-search');
    },
    resetSearch() {
      rememberViewport(() => squadFilterReset(), '#squad-search');
    },
    growGroup(index) {
      const p=myPlayers().find(q=>q.id===selectedPlayer);
      if(!p||simState||p.pts<1)return;
      const group=tmStatGroups(p)[index];
      const key=group&&groupKey(p,group.attrs);
      if(key)upgrade(key,1);
    },
    toggleGrowth(index,button) {
      root.ElevosClassicPlayerInfoR45.toggleGroup(button);
    },
    pick(id) {
      if (!Number.isSafeInteger(Number(id)) || !myPlayers().some(p=>Number(p.id)===Number(id))) return;
      const wasFocused = document.activeElement?.classList?.contains('r31-roster-row');
      const offsets = [...document.querySelectorAll('.r31-table-scroll')].map(node => ({
        scroll: node.scrollTop, left: node.scrollLeft,
        section: node.closest('.r31-panel')?.className || ''
      }));
      rememberViewport(() => tmPickRoster(Number(id)), null);
      document.querySelectorAll('.r31-table-scroll').forEach((node, index) => {
        const sameSection = offsets.find(item => item.section && item.section === (node.closest('.r31-panel')?.className || '')) || offsets[index];
        if (!sameSection) return;
        node.scrollTop = sameSection.scroll;
        node.scrollLeft = sameSection.left;
      });
      if (wasFocused) document.querySelector('.r31-roster-row[data-player-id="'+id+'"]')?.focus({preventScroll:true});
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
      visibleRowScroll(selected);
    }
  });
  if (typeof document !== 'undefined') document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !document.querySelector('.r54-lineup[data-armed="true"]')) return;
    if (document.querySelector('dialog[open], #elevos-game-dialog')) return;
    event.preventDefault();
    root.ElevosClassicSquadR31.cancelLineup();
  });
})(window);
