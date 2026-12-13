/* R31: compact lobby composition. Career state and existing actions stay owned by the game. */
(function (root) {
  'use strict';
  if (root.ElevosClassicShellR31 || typeof document === 'undefined') return;

  function simplifyLobby(markup) {
    if (typeof markup !== 'string' || !markup.includes('r12-lobby')) return markup;
    const template = document.createElement('template');
    template.innerHTML = markup;
    const content = template.content;
    const lobby = content.querySelector('.r12-lobby');
    if (!lobby || lobby.classList.contains('r31-lobby')) return markup;
    lobby.classList.add('r31-lobby');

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
        const stats = document.createElement('div');
        stats.className = 'r31-club-summary';
        clubBody.querySelectorAll(':scope > .home-datum').forEach(row => stats.append(row));
        const recent = clubBody.querySelector('.recent-five');
        if (recent) stats.append(recent);
        clubBody.append(stats);
        const formation = document.createElement('div');
        formation.className = 'r31-lobby-formation';
        while (lineupBody.firstChild) formation.append(lineupBody.firstChild);
        // Retain the formation, squad health and roster actions. The overall roster
        // count is already available in the roster, so do not repeat it on the lobby.
        formation.querySelectorAll(':scope > .home-datum').forEach(row => {
          const label = row.querySelector('span');
          if (label?.textContent === '전체 선수') row.remove();
          if (label?.textContent === '평균 OVR') label.textContent = '평균 능력치';
        });
        clubBody.append(formation);
        lineup.remove();
      }
    }

    // The next fixture needs club identities, not two decorative player portraits.
    lobby.querySelectorAll('.r12-team-portrait,.r12-team-star').forEach(node => node.remove());
    const actions = lobby.querySelector('.r12-match-actions');
    if (actions) {
      const secondary = actions.querySelector(':scope > div');
      if (secondary) {
        const options = document.createElement('details');
        options.className = 'r31-match-options';
        const summary = document.createElement('summary');
        summary.textContent = '경기 준비 옵션';
        options.append(summary, secondary);
        actions.append(options);
      }
    }

    // Season controls are still one click away, but no longer need their own card.
    const season = lobby.querySelector('.r12-season');
    const matchBody = lobby.querySelector('.d12-next-match > .r12-panel-body');
    if (season && matchBody) {
      const seasonBody = season.querySelector('.r12-panel-body');
      if (seasonBody) {
        const details = document.createElement('details');
        details.className = 'r31-season';
        const summary = document.createElement('summary');
        summary.textContent = '시즌 일정';
        details.append(summary);
        while (seasonBody.firstChild) details.append(seasonBody.firstChild);
        matchBody.append(details);
        season.remove();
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
        shortcuts.setAttribute('aria-label', '보유 자산과 구단 소식');
        shortcuts.append(links);
        const newsButton = news?.querySelector('button');
        if (newsButton) {
          newsButton.textContent = '구단 소식';
          links.append(newsButton);
          news.remove();
        }
        standings.append(shortcuts);
        assets.remove();
      }
      const heading = standings.querySelector('h2');
      if (heading) heading.textContent = '리그 순위';
    }

    // The main match button already expresses this first-match action.
    const firstGuide = content.querySelector('.first-match-guide-v33');
    if (firstGuide) {
      const note = document.createElement('p');
      note.className = 'r31-first-match-note';
      note.textContent = '경기 시작 후 직접 플레이 또는 자동 진행을 선택하세요.';
      const nextMatch = lobby.querySelector('.d12-next-match > .r12-panel-body');
      if (nextMatch) nextMatch.append(note);
      firstGuide.remove();
    }
    return template.innerHTML;
  }

  function install() {
    if (!root.ElevosNavigationD01?.enabled()) return;
    document.body.classList.add('r31-classic-shell');
    const original = root.viewDashboard;
    if (typeof original !== 'function' || original.r31ClassicLobby) return;
    const compactDashboard = function () {
      return simplifyLobby(original.apply(this, arguments));
    };
    compactDashboard.r31ClassicLobby = true;
    root.viewDashboard = compactDashboard;
  }

  root.ElevosClassicShellR31 = Object.freeze({simplifyLobby, install});
  install();
})(globalThis);
