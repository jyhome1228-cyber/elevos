/* Compact match preparation and results. Presentation only; settlement stays in game-legacy.js. */
(function () {
  'use strict';
  if (window.ElevosClassicMatchR31) return;
  if (!window.ElevosNavigationD01?.enabled()) return;

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const family = position => ({GK:'gk',CB:'df',LB:'df',RB:'df',LWB:'df',RWB:'df',WB:'df',ST:'fw',CF:'fw',LW:'fw',RW:'fw'}[position] || 'mf');
  const parse = html => { const template = document.createElement('template'); template.innerHTML = html; return template; };
  const section = (className, html = '') => { const el = document.createElement('section'); el.className = className; el.innerHTML = html; return el; };

  function condition(player) {
    const [label, bonus, state] = condition40(player);
    const path = bonus > 0 ? 'M3 10L10 3M4 3H10V9' : bonus < 0 ? 'M7 2V11M3 7L7 11L11 7' : 'M2 7H11M7 3L11 7L7 11';
    return '<span class="r31-match-condition ' + state + '" title="' + escape(label) + '" aria-label="컨디션 ' + escape(label) + '"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="' + path + '"/></svg></span>';
  }

  function lineupRow(player, position) {
    if (!player) return '<tr class="r31-lineup-empty"><td>' + escape(position) + '</td><td colspan="5">선수 미배정</td></tr>';
    const fit = Math.max(0, Math.min(100, Math.round(playerFitness(player))));
    const stat = totalStatR26(player);
    const tier = stat >= 1500 ? 'high' : stat >= 1400 ? 'mid' : 'base';
    const unavailable = playerUnavailable(player);
    const note = unavailable && typeof playerUnavailableLabel278 === 'function' ? playerUnavailableLabel278(player) : '';
    return '<tr class="r31-match-player r58-selectable ' + family(position) + (unavailable ? ' unavailable' : '') + '" data-player-id="' + escape(player.id) + '" data-stat-tier="' + tier + '" tabindex="0" aria-selected="false" title="' + escape(player.name) + ' 선수 정보 보기"><td>' + escape(position) + '</td><td><div class="r31-match-name"><span title="' + escape(player.name) + '">' + escape(player.name) + '</span></div>' + (note ? '<small class="r31-player-unavailable">' + escape(note) + '</small>' : '') + '</td><td class="r31-match-kit">' + retroUniformBadgeR16(player) + '</td><td>' + condition(player) + '</td><td class="r31-match-stat">' + stat + '</td><td><span class="r31-match-fitness' + (fit < 40 ? ' low' : fit < 70 ? ' tired' : '') + '" role="meter" aria-label="체력" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + fit + '" title="체력 ' + fit + '"><i style="width:' + fit + '%"></i></span></td></tr>';
  }

  // R55: validate presentation against the live club roster, not stale cached rows.
  function lineupTable(ids, slots, label, scroll = false, clubId = null) {
    return '<div class="r31-lineup-scroll"' + (scroll ? ' tabindex="0" aria-label="' + escape(label) + ' 스크롤"' : '') + '><table class="r31-lineup-table" aria-label="' + escape(label) + '"><colgroup><col class="r31-pos-col"><col><col class="r31-kit-col"><col class="r31-cond-col"><col class="r31-stat-col"><col class="r31-fit-col"></colgroup><thead><tr><th scope="col">포지션</th><th scope="col">선수</th><th scope="col">강화</th><th scope="col"><abbr title="컨디션">컨디션</abbr></th><th scope="col">스탯</th><th scope="col">체력</th></tr></thead><tbody>' + ids.map((id, i) => {
      const player = players.find(item => String(item.id) === String(id) &&
        (clubId == null || String(item.club) === String(clubId)));
      return lineupRow(player, slots?.[i]?.r || player?.pos || '–');
    }).join('') + '</tbody></table></div>';
  }

  function miniFormation(slots, ids) {
    return '<div class="r31-match-mini-pitch" aria-hidden="true">' + slots.map((slot, i) => ids[i] == null ? '' : '<i class="' + family(slot.r) + '" style="left:' + slot.x + '%;top:' + slot.y + '%"></i>').join('') + '</div>';
  }

  const previousLineup = window.pregameLineupHTML;
  if (typeof previousLineup === 'function') window.pregameLineupHTML = function (clubId, side, ids, form) {
    if (window.ElevosNavigationD01?.enabled() !== true || typeof players === 'undefined' || typeof FORMATIONS === 'undefined' || !clubs[clubId]) return previousLineup.apply(this, arguments);
    const club = clubs[clubId], slots = FORMATIONS[form] || FORMATIONS['433'];
    const ownTeam = String(clubId) === String(manager);
    const valid = id => players.some(player => String(player.id) === String(id) &&
      String(player.club) === String(clubId));
    // Preparation must use the just-saved squad. Never change an in-progress match snapshot.
    let starting = Array.isArray(ids) ? ids.slice() : [];
    if (ownTeam && !simState && typeof currentLineup === 'function') {
      try {
        const saved = currentLineup();
        if (Array.isArray(saved) && saved.length === 11 &&
            new Set(saved.map(String)).size === 11 && saved.every(valid)) starting = saved.slice();
      } catch (_) { /* Retain the fixture's original snapshot if roster storage is unavailable. */ }
    }
    const unique = new Set();
    starting = starting.map(id => {
      const key = String(id);
      if (unique.has(key) || !valid(id)) return null;
      unique.add(key);
      return id;
    });
    const bench = ownTeam && Array.isArray(squadBenchIds)
      ? [...new Set(squadBenchIds.map(String))].filter(id => !unique.has(id) && valid(id)).slice(0, 8)
      : [];
    const invalidCount = starting.filter(id => id == null).length;
    const notice = invalidCount
      ? '<p class="r31-lineup-warning" role="status" style="padding:7px 10px;color:#a33b2e;font-size:12px">선발 명단에 소속 오류 또는 중복 선수가 있습니다. 선수단에서 배치를 확인해 주세요.</p>'
      : '';
    return '<section class="pregame-lineup r31-lineup-section' + (ownTeam ? ' is-own' : '') + '"><div class="r31-match-panel-title">' + (ownTeam ? '내 팀' : '상대 팀') + '<span>' + (side === 'HOME' ? '홈' : '원정') + '</span></div><div class="r31-lineup-identity">' + shield(club) + '<div><strong>' + escape(club.name) + '</strong><small>' + escape(String(form).replace(/(\d)(?=\d)/g, '$1-')) + '</small>' + (typeof clubInfoButtonL21 === 'function' ? clubInfoButtonL21(clubId, '구단 정보') : '') + '</div>' + miniFormation(slots, starting) + '</div>' + notice + lineupTable(starting, slots, club.name + ' 선발 선수', false, clubId) + (bench.length ? '<h3 class="r31-match-panel-title r31-bench-title">후보<span>' + bench.length + '명</span></h3>' + lineupTable(bench, null, club.name + ' 후보 선수', true, clubId) : '') + '</section>';
  };

  function compactPreparation(html) {
    if (typeof html !== 'string' || !html.includes('d06-preparation')) return html;
    const template = parse(html), panel = template.content.querySelector('.d06-preparation.s0405-match');
    if (!panel || panel.classList.contains('r31-match-preparation')) return html;
    panel.classList.add('r31-match-preparation');
    const extra = panel.querySelector('.s0405-extra');
    const lineups = extra?.querySelector('.pregame-lineups');
    if (!lineups) return template.innerHTML;
    lineups.classList.add('r31-preparation-lineups');
    const ownLineup = lineups.querySelector('.r31-lineup-section.is-own');
    if (ownLineup) lineups.prepend(ownLineup);
    panel.querySelector('.d06-fixture')?.remove();
    const status = panel.querySelector('.s0405-status');
    if (status && !status.textContent.trim()) status.remove();
    const readiness = panel.querySelector('.d06-readiness');
    if (readiness) {
      readiness.classList.add('r31-preparation-readiness');
      [...readiness.children].slice(1).forEach(child => child.remove());
      readiness.before(lineups);
    } else panel.querySelector('.match-tabs')?.after(lineups);
    const info = extra.querySelector('.pregame-info');
    if (info) info.classList.add('r31-match-ground');
    const footer = section('r31-match-preparation-footer');
    [readiness, panel.querySelector('.s0405-actions'), panel.querySelector('.s0405-secondary')].filter(Boolean).forEach(node => footer.append(node));
    const opponent = lineups.querySelector('.r31-lineup-section:not(.is-own)');
    const opponentColumn = section('r31-opponent-column');
    if (opponent) { opponent.before(opponentColumn); opponentColumn.append(opponent, footer); }
    else lineups.after(footer);
    const informationHost = opponent ? opponentColumn : panel;
    if (status && status.textContent.trim()) informationHost.append(status);
    const keys = panel.querySelector('.i03-key-help');
    const disclosure = section('r31-match-disclosures');
    if (keys) disclosure.append(keys);
    if (extra) { extra.querySelector('summary').textContent = '상대 전력 · 경기 정보'; disclosure.append(extra); }
    // Rival history is useful on demand, but should not displace the two lineups.
    const rivalry = [...panel.children].filter(node => /rivalry|rival-banner/.test(node.className || ''));
    if (extra) rivalry.forEach(node => extra.append(node));
    if (info && extra) extra.append(info);
    informationHost.append(disclosure);
    return template.innerHTML;
  }

  function ratingPitch(result) {
    const rows = (result.lineup || []).filter(row => Number.isFinite(row.rating)).map(row => ({...row, player:players.find(player => player.id === row.id)}));
    if (!rows.length) return {html:'', average:null};
    const average = rows.reduce((sum, row) => sum + Number(row.rating), 0) / rows.length;
    const groups = ['gk', 'df', 'mf', 'fw'];
    const html = '<section class="r31-rating-panel"><h2 class="r31-match-panel-title">포지션별 평점<span>' + rows.length + '명 출전</span></h2><div class="r31-ratings-pitch">' + groups.map(group => '<div class="r31-rating-lane ' + group + '">' + rows.filter(row => family(row.player?.pos) === group).map(row => '<div class="r31-rating-marker" title="' + escape(row.player?.name || '선수') + ' · ' + Number(row.rating).toFixed(1) + '"><b>' + Number(row.rating).toFixed(1) + '</b><span>' + escape(row.player?.name || '선수') + '</span></div>').join('') + '</div>').join('') + '</div></section>';
    return {html, average};
  }

  function compactResult(html) {
    if (typeof html !== 'string' || !html.includes('s0406-result')) return html;
    const template = parse(html), root = template.content.querySelector('.match-result-page.s0406-result');
    if (!root || root.classList.contains('r31-match-result') || typeof lastMatch === 'undefined' || lastMatch?.club !== manager) return html;
    const hero = root.querySelector(':scope > .match-result-hero');
    if (!hero) return html;
    root.classList.add('r31-match-result');
    const detail = root.querySelector(':scope > details');
    const summary = section('r31-result-summary');
    const pitch = ratingPitch(lastMatch);
    if (pitch.average !== null) summary.innerHTML = '<div class="r31-team-rating"><span>팀 평점</span><strong>' + pitch.average.toFixed(1) + '</strong><small>출전 선수 평균</small></div>';
    const best = (lastMatch.lineup || []).filter(row => Number.isFinite(row.rating)).slice().sort((a, b) => matchImpact(b.id, lastMatch.events || []) - matchImpact(a.id, lastMatch.events || []) || b.rating - a.rating || a.id - b.id)[0];
    const bestPlayer = best && players.find(player => player.id === best.id);
    const mvp = bestPlayer ? parse(matchMvpCard(bestPlayer, best, lastMatch.events || [])).content.querySelector('.match-mvp-v2') : null;
    if (mvp) {
      mvp.querySelector('.mvp-stat-grid')?.remove();
      const label = mvp.querySelector('.mvp-identity small');
      if (label) label.textContent = 'MVP';
      summary.append(mvp);
    }
    const rewards = hero.querySelector('.d06-readiness');
    if (rewards) summary.append(rewards);
    const body = section('r31-result-body', pitch.html);
    body.append(summary);
    hero.querySelector('.match-complete')?.after(body);
    // Keep the existing settled reward receipt and continuation controls verbatim.
    const receipt = hero.querySelector('.s0607-reward-receipt');
    if (receipt) summary.append(receipt);
    // Keep the settled base pay and individual bonuses inside the expanded record.
    // Only its repeated scoreboard is removed; the receipt is still reviewable.
    const detailHero = detail?.querySelector('.match-result-hero');
    const income = detailHero?.querySelector('.match-income-v20');
    if (income) detailHero.before(income);
    detailHero?.remove();
    root.querySelectorAll(':scope > .loss-guide38').forEach(node => {
      const help = document.createElement('details'); help.className = 'r31-result-help';
      const heading = document.createElement('summary'); heading.textContent = '선수단 보강 안내';
      node.before(help); help.append(heading, node);
    });
    return template.innerHTML;
  }

  const previousCore = window.viewMatchCore, previousFinished = window.viewMatchFinished;
  if (typeof previousCore === 'function') window.viewMatchCore = function () { return compactPreparation(previousCore.apply(this, arguments)); };
  if (typeof previousFinished === 'function') window.viewMatchFinished = function () { return compactResult(previousFinished.apply(this, arguments)); };
  window.ElevosClassicMatchR31 = Object.freeze({version:'r31-1'});
})();
