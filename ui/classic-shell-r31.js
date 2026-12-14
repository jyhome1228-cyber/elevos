/* Classic client shell. Career state and existing actions stay owned by the game. */
(function (root) {
  'use strict';
  if (root.ElevosClassicShellR31 || typeof document === 'undefined') return;

  const expanded = {rival: false, extra: false};
  let frameObserver = null;
  let fixtureFrame = null;
  function node(tag, className, text) {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (text != null) result.textContent = text;
    return result;
  }
  function rememberDetails(details, key) {
    if (!details) return;
    details.open = expanded[key];
    details.setAttribute('ontoggle', "ElevosClassicShellR31.remember('" + key + "',this.open)");
  }
  function lobbyContext() {
    if (typeof manager === 'undefined' || manager === null) return {pair: null, starters: []};
    const club = own(), key = dashboardNextCompetition();
    const pair = simState?.club === manager ? [simState.home, simState.away]
      : key === 'league' ? (fixtures[club.league]?.[round] || []).find(game => game.includes(manager)) : cupPair(key);
    const groups = squadGroups();
    return {clubId: manager, pair, starters: currentLineup().map(id => players.find(player => player.id === id)), bench: groups.bench};
  }

  function lineupList(context) {
    const section = node('section', 'r35-lobby-lineup');
    const heading = node('div', 'r35-list-heading');
    heading.append(node('h3', '', '선발 · 후보'), node('span', '', '선수 / 능력치'));
    const list = node('div', 'r35-lineup-scroll');
    list.setAttribute('aria-label', '현재 선발과 후보 선수');
    for (const [label, players] of [['선발', context.starters], ['후보', context.bench || []]]) {
      const available = players.filter(Boolean);
      if (!available.length) continue;
      list.append(node('div', 'r35-lineup-group', label + ' ' + available.length + '명'));
      available.forEach(player => {
        const button = node('button', 'r35-lineup-row');
        button.type = 'button';
        button.setAttribute('onclick', 'openPitchPlayer(' + Number(player.id) + ')');
        button.setAttribute('aria-label', player.name + ' 선수 상세 정보');
        const total = totalStatR26(player);
        button.dataset.statTier = total >= 1500 ? 'high' : total >= 1400 ? 'mid' : 'base';
        const name = node('span', 'r35-lineup-name', player.name);
        name.title = player.name;
        const kit = node('span', 'r35-lineup-kit');
        kit.innerHTML = retroUniformBadgeR16(player);
        const value = overall(player);
        button.append(node('span', 'r35-lineup-pos', player.pos), name, kit,
          node('b', value >= 100 ? 'r35-stat-red' : value >= 90 ? 'r35-stat-orange' : '', value));
        list.append(button);
      });
    }
    section.append(heading, list);
    return section;
  }

  function prepareCalendarRows(grid) {
    grid.className = 'r35-fixture-list';
    grid.setAttribute('aria-label', '리그와 컵 대회 시즌 일정');
    grid.tabIndex = 0;
    grid.querySelectorAll('.season-tile').forEach(button => {
      button.classList.replace('season-tile', 'r35-fixture-row');
      button.querySelector('.calendar-tile-top')?.classList.replace('calendar-tile-top', 'r35-fixture-label');
      button.querySelector('.season-tile-crest')?.classList.replace('season-tile-crest', 'r35-fixture-crest');
      button.querySelector('.calendar-tile-bottom')?.classList.replace('calendar-tile-bottom', 'r35-fixture-score');
      button.querySelector('.calendar-status')?.classList.replace('calendar-status', 'r35-fixture-status');
    });
    return grid;
  }

  function simplifyLobby(markup) {
    if (typeof markup !== 'string' || !markup.includes('r12-lobby')) return markup;
    const template = document.createElement('template');
    template.innerHTML = markup;
    const content = template.content;
    const lobby = content.querySelector('.r12-lobby');
    if (!lobby || lobby.classList.contains('r31-lobby')) return markup;
    lobby.classList.add('r31-lobby');
    const context = lobbyContext();

    // The club and its formation are one unit, rather than two competing cards.
    const club = lobby.querySelector('.d12-club');
    const lineup = lobby.querySelector('.d12-lineup');
    if (club && lineup) {
      const clubBody = club.querySelector('.r12-panel-body');
      const lineupBody = lineup.querySelector('.r12-panel-body');
      const heading = club.querySelector('h2');
      if (clubBody && lineupBody) {
        if (heading) heading.textContent = '내 구단';
        club.classList.add('r31-club');
        const stats = node('div', 'r31-club-summary');
        clubBody.querySelectorAll(':scope > .home-datum').forEach(row => {
          const label = row.querySelector('span')?.textContent;
          if (label === '구단 가치') row.classList.add('r31-club-value');
          if (label === '리그 순위') row.querySelector('span').textContent = '순위';
          if (label === '전적') row.classList.add('r31-club-record');
          stats.append(row);
        });
        const recent = clubBody.querySelector('.recent-five');
        if (recent) {
          recent.querySelector('strong').textContent = '최근 리그 5경기';
          recent.title = '왼쪽부터 이전 경기, 오른쪽이 가장 최근 경기입니다.';
        }
        clubBody.append(stats);
        if (recent) clubBody.append(recent);
        const formation = node('div', 'r31-lobby-formation');
        while (lineupBody.firstChild) formation.append(lineupBody.firstChild);
        const fitness = node('div', 'r31-lineup-summary');
        formation.querySelectorAll(':scope > .home-datum').forEach(row => {
          const label = row.querySelector('span');
          if (label?.textContent === '전체 선수') row.remove();
          if (label?.textContent === '포메이션') {
            row.classList.add('r31-formation-heading');
            const value = row.querySelector('strong');
            if (/^\d{3,4}$/.test(value.textContent)) value.textContent = value.textContent.split('').join('-');
          }
          if (label?.textContent === '선발' || label?.textContent === '평균 OVR') {
            if (label.textContent === '평균 OVR') label.textContent = '평균 능력치';
            fitness.append(row);
          }
        });
        const lineupActions = formation.querySelector('.r12-lineup-actions');
        if (lineupActions) lineupActions.before(fitness);
        formation.querySelectorAll('.d12-pitch-player').forEach((marker, index) => {
          const player = context.starters[index];
          if (!player) return;
          const description = player.name + ' · ' + marker.querySelector('b').textContent + ' · 능력치 ' + marker.querySelector('span').textContent;
          marker.title = description;
          marker.setAttribute('role', 'img');
          marker.setAttribute('aria-label', description);
        });
        clubBody.append(formation, lineupList(context));
        lineup.remove();
      }
    }

    // The next fixture needs club identities, not two decorative player portraits.
    lobby.querySelectorAll('.r12-team-portrait,.r12-team-star').forEach(node => node.remove());
    const stage = lobby.querySelector('.r12-match-stage');
    stage?.querySelectorAll('.r12-match-label').forEach(label => label.remove());
    stage?.querySelectorAll('.r12-team').forEach((team, index) => {
      const clubId = context.pair?.[index], mine = clubId === context.clubId;
      const venue = node('div', 'r31-team-venue');
      venue.append(node('span', '', index === 0 ? 'HOME' : 'AWAY'));
      if (mine) {
        team.classList.add('r31-my-team');
        venue.append(node('b', 'r31-own-team', '내 구단'));
      }
      team.prepend(venue);
      const identity = team.querySelector('.r12-team-name');
      if (identity && Number.isInteger(clubId) && typeof openClubInfoL21 === 'function') {
        const button = node('button', 'r12-team-name r31-club-link');
        button.type = 'button';
        button.setAttribute('onclick', 'openClubInfoL21(' + clubId + ')');
        button.setAttribute('aria-label', identity.querySelector('strong').textContent + ' 구단 정보');
        while (identity.firstChild) button.append(identity.firstChild);
        identity.replaceWith(button);
      }
    });
    const fixture = lobby.querySelector('.d12-next-match');
    const competition = fixture?.querySelector('.r12-match-status > span');
    if (competition) {
      competition.className = 'r31-fixture-competition';
      fixture.querySelector('.home-heading').append(competition);
    }
    const actions = lobby.querySelector('.r12-match-actions');
    if (actions) {
      const play = actions.querySelector(':scope > .d12-play');
      if (play?.textContent === '경기 시작') play.textContent = '경기 준비';
      const secondary = actions.querySelector(':scope > div');
      if (secondary) {
        secondary.classList.add('r31-match-secondary');
        // Keep tactics in the formation panel; make batch play directly reachable.
        secondary.querySelectorAll('button').forEach(button => {
          if (button.getAttribute('onclick') === "go('tactics')") button.remove();
        });
      }
    }

    // Restore the real season schedule to the lobby. Keep its existing result
    // and next-match actions, including the chronological cup fixtures.
    const season = lobby.querySelector('.r12-season');
    const calendar = content.querySelector('.r12-extra .season-calendar');
    const calendarGrid = calendar?.querySelector('.season-calendar-grid');
    if (season) {
      const seasonBody = season.querySelector('.r12-panel-body');
      if (seasonBody) {
        season.classList.add('r35-season-panel');
        season.querySelector('h2').textContent = '시즌 경기 일정';
        const overview = node('div', 'r31-season-overview');
        const values = [...seasonBody.querySelectorAll(':scope > .home-datum')];
        const seasonValue = values[0]?.querySelector('strong')?.textContent;
        const progressValue = values[1]?.querySelector('strong')?.textContent;
        const progressLabel = node('div', 'r31-season-line');
        if (seasonValue) progressLabel.append(node('strong', '', seasonValue + ' 시즌'));
        if (progressValue) progressLabel.append(node('span', '', '리그 ' + progressValue + '경기'));
        overview.append(progressLabel);
        const meter = seasonBody.querySelector('.home-progress-meter');
        if (meter) overview.append(meter);
        values.forEach(row => row.remove());
        seasonBody.prepend(overview);
        if (calendarGrid) {
          const rows = prepareCalendarRows(calendarGrid);
          overview.after(rows);
          const completed = [...rows.children].filter(row => /\b(win|draw|loss)\b/.test(row.className)).slice(-5).reverse();
          const recent = node('section', 'card r12-panel r35-recent-matches');
          const head = node('div', 'home-heading r12-panel-head');
          head.append(node('h2', '', '리그 · 컵 최근 경기'));
          const history = node('div', 'r35-recent-list');
          history.setAttribute('aria-label', '리그와 컵 대회의 최근 5경기 결과');
          if (completed.length) completed.forEach(row => history.append(row.cloneNode(true)));
          else history.append(node('p', 'r35-empty-history', '첫 경기를 마치면 결과가 표시됩니다.'));
          recent.append(head, history);
          lobby.querySelector('.d02-right')?.append(recent);
          calendar.remove();
        }
      }
    }

    // Group the small inventory links beneath the standings. Keep every action.
    const standings = lobby.querySelector('.home-standings');
    const assets = lobby.querySelector('.d12-assets');
    const news = lobby.querySelector('.d12-news');
    if (standings && assets) {
      const links = assets.querySelector('.r12-asset-links');
      if (links) {
        const shortcuts = document.createElement('div');
        shortcuts.className = 'r31-lobby-shortcuts';
        shortcuts.setAttribute('aria-label', '선수팩과 보유 선수카드');
        links.querySelectorAll('button').forEach(button => {
          // The gift counter stays in the client header on every screen size.
          if (button.getAttribute('onclick') === 'openCoachGifts()') button.remove();
          const count = button.querySelector('b');
          if (count && /^\d+$/.test(count.textContent)) count.textContent = Number(count.textContent).toLocaleString('ko-KR');
        });
        shortcuts.append(links);
        const newsButton = news?.querySelector('button');
        if (newsButton) {
          newsButton.textContent = '구단 소식';
          newsButton.classList.add('r31-club-news');
          const clubHeading = club?.querySelector('.home-heading');
          (clubHeading || links).append(newsButton);
          news.remove();
        }
        standings.append(shortcuts);
        assets.remove();
      }
      const heading = standings.querySelector('h2');
      if (heading) heading.textContent = '리그 순위';
      const all = standings.querySelector('.home-heading button');
      if (all) all.textContent = '전체 보기';
    }
    rememberDetails(lobby.querySelector('.k26-rival-details'), 'rival');
    const extra = content.querySelector('.r12-extra');
    if (extra) {
      extra.classList.add('r35-club-details');
      lobby.querySelector('.d02-right')?.append(extra);
      rememberDetails(extra, 'extra');
    }

    // The main match button already expresses this first-match action.
    const firstGuide = content.querySelector('.first-match-guide-v33');
    if (firstGuide) {
      const note = document.createElement('p');
      note.className = 'r31-first-match-note';
      note.textContent = '경기 준비에서 직접 플레이 또는 자동 진행을 선택하세요.';
      const nextMatch = lobby.querySelector('.d12-next-match > .r12-panel-body');
      if (nextMatch) nextMatch.append(note);
      firstGuide.remove();
    }
    return template.innerHTML;
  }

  function install() {
    if (!root.ElevosNavigationD01?.enabled()) return;
    document.body.classList.add('r31-classic-shell');
    const updateFrame = () => {
      for (const [selector, variable, fallback] of [['body>header', '--elevos-header-height', 44], ['#sticky-game-nav52', '--elevos-nav-height', 83]]) {
        const height = Math.ceil(document.querySelector(selector)?.getBoundingClientRect().height || fallback) + 'px';
        if (document.body.style.getPropertyValue(variable) !== height) document.body.style.setProperty(variable, height);
      }
    };
    if (!frameObserver && typeof ResizeObserver === 'function') {
      frameObserver = new ResizeObserver(updateFrame);
      ['body>header', '#sticky-game-nav52'].forEach(selector => { const element = document.querySelector(selector); if (element) frameObserver.observe(element); });
      updateFrame();
    }
    const original = root.viewDashboard;
    if (typeof original !== 'function' || original.r31ClassicLobby) return;
    const compactDashboard = function () {
      const markup = simplifyLobby(original.apply(this, arguments));
      if (fixtureFrame !== null) root.cancelAnimationFrame(fixtureFrame);
      fixtureFrame = root.requestAnimationFrame(() => {
        fixtureFrame = null;
        const list = document.querySelector('.r35-fixture-list');
        const next = list?.querySelector('.next,.live');
        if (!next) return;
        const context = Math.min(60, Math.max(0, (list.clientHeight - next.offsetHeight) / 2));
        list.scrollTop += next.getBoundingClientRect().top - list.getBoundingClientRect().top - context;
      });
      return markup;
    };
    compactDashboard.r31ClassicLobby = true;
    root.viewDashboard = compactDashboard;
  }

  root.ElevosClassicShellR31 = Object.freeze({
    simplifyLobby, install,
    remember(key, open) { if (Object.hasOwn(expanded, key)) expanded[key] = !!open; }
  });
  install();
})(globalThis);
