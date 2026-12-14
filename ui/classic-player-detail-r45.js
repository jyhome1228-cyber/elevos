/* R45: one player dossier across the roster, inventory and saved pack results. */
(function (root) {
  'use strict';
  if (root.ElevosClassicPlayerDetailR45 || typeof document === 'undefined') return;
  const previous = root.openPitchPlayer;
  let active = null;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const identity = p => collectionKey(p) + ':' + collectionTier(p);

  function collection(p) {
    const key = identity(p);
    const cards = coachCards.filter(q => !q.rewardKind && identity(q) === key);
    const squad = myPlayers().filter(q => identity(q) === key);
    const materials = cards.filter(q => classicMaterialEligible(p, q));
    return { cards: cards.length, squad: squad.length, materials: materials.length };
  }
  function find(id, source) {
    if (source === 'card') return coachCards.find(p => Number(p.id) === Number(id) && !p.rewardKind);
    if (source === 'market') return marketRows().find(p => Number(p.id) === Number(id));
    return myPlayers().find(p => Number(p.id) === Number(id));
  }
  function info(p, source) {
    const owned = source === 'squad' || source === 'card';
    const counts = collection(p), bonus = classicTeamEffect(p);
    const rows = [['카드 종류', specialLabel(p)], ['개인 강화', '+' + enhancementLevel(p)], ['팀 효과', '+' + bonus], ['최종 강화 효과', '+' + classicEnhancementBonus(p)], ['평균 능력치', overall(p)]];
    if (source === 'catalog') rows.unshift(['원본 선수 ID','#'+p.marketSourceIdR53],['구단',p.marketOriginR44||'미소속'],['국적 · 포지션',(p.nationality||'–')+' · '+p.pos]);
    if (owned) rows.push(['선수단 등록', counts.squad + '명'], ['동일 시즌 보유 카드', counts.cards + '장'], ['사용 가능한 강화 재료', counts.materials + '장']);
    return '<details class="r45-detail-notes"><summary class="r47-notes-toggle">카드 정보 · 강화 / 보유 현황</summary><div class="r47-notes-content"><dl>' + rows.map(([label, value]) => '<div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>').join('') + '</dl>' +
      (owned ? '<div class="r45-collection-note"><strong>' + (enhancementLevel(p) >= 10 ? '최대 강화에 도달했습니다.' : p.locked ? '잠금된 선수 카드입니다.' : counts.materials ? '강화 재료 ' + counts.materials + '장이 있습니다.' : '같은 선수 카드를 모아 보세요.') + '</strong><p>같은 선수·같은 시즌 카드 1장으로 강화에 도전할 수 있습니다.</p></div>' : '<div class="r45-collection-note"><strong>구매 전 능력치를 확인하세요.</strong><p>선수단에 등록하면 팀 구성에 따라 강화 효과가 달라질 수 있습니다.</p></div>') +
      '<details class="r45-detail-help"><summary>스탯 표시 안내</summary><p>유니폼 숫자는 모든 세부 능력치의 합계입니다. 각 막대는 현재 합계와 해당 그룹의 최대 합계를 표시합니다.</p><p>개인 강화와 팀 효과가 반영되며, 기본 능력치의 육성 상한은 99입니다.</p></details></div></details>';
  }
  function close() {
    const session = active;
    if (!session) return;
    if (session.el.open) session.el.close();
    session.finish();
  }
  function show(p, source, options = {}) {
    if (!p || p.rewardKind || !root.ElevosClassicPlayerInfoR45) return;
    close();
    const fromPack = options.origin === 'pack' || !!document.querySelector('#elevos-game-dialog.batch-opening-overlay');
    const owned = source === 'squad' || source === 'card';
    const oldFocus = document.activeElement;
    const parent = document.getElementById('elevos-game-dialog');
    const oldInert = parent?.inert;
    const oldAria = parent?.getAttribute('aria-hidden');
    const el = document.createElement('dialog');
    el.id = 'r45-player-detail';
    el.className = 'r45-player-dialog';
    el.setAttribute('aria-label', p.name + ' 선수 정보');
    if(source==='catalog'){el.dataset.catalogId=String(p.marketSourceIdR53);el.dataset.catalogGrade=String(enhancementLevel(p));}
    el.innerHTML = '<div class="r45-detail-heading"><h2>선수 정보</h2><button type="button" data-close aria-label="선수 정보 닫기">×</button></div><div class="r45-detail-body">' + root.ElevosClassicPlayerInfoR45.render(p, { readOnly:true, compact:true }) + info(p, source) + '</div><footer class="r45-detail-actions">' +
      (!fromPack && owned ? '<button type="button" data-manage>' + (source === 'card' ? '보관함에서 관리' : '선수단에서 육성') + '</button><button type="button" data-enhance ' + (simState || p.locked || enhancementLevel(p) >= 10 ? 'disabled' : '') + '>선수 강화</button>' : '') +
      '<button type="button" class="r45-detail-primary" data-close>' + (fromPack ? '개봉 결과로 돌아가기' : '확인') + '</button></footer>';
    el.querySelectorAll('[data-close]').forEach(button => { button.onclick = close; });
    const manage = el.querySelector('[data-manage]');
    if (manage) manage.onclick = () => {
      close();
      dismissGameDialog();
      if (source === 'card') { cardSelected = p.id; go('cards'); cardSelected = p.id; render(); }
      else { selectedPlayer = p.id; go('squad'); }
    };
    const enhance = el.querySelector('[data-enhance]');
    if (enhance) enhance.onclick = () => {
      if (simState || p.locked || enhancementLevel(p) >= 10 || find(p.id, source) !== p) return;
      close(); dismissGameDialog(); openEnhanceCenter(source === 'card' ? 'card' : 'squad', p.id);
    };
    let finished = false;
    const session = { el, finish() {
      if (finished) return;
      finished = true;
      if (active === session) active = null;
      if (parent?.isConnected) {
        parent.inert = !!oldInert;
        if (oldAria === null) parent.removeAttribute('aria-hidden'); else parent.setAttribute('aria-hidden', oldAria);
      }
      el.remove();
      if (oldFocus?.isConnected && !oldFocus.disabled) oldFocus.focus({ preventScroll:true });
    }};
    active = session;
    el.addEventListener('close', session.finish, { once:true });
    el.addEventListener('cancel', event => { event.preventDefault(); close(); });
    el.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (!event.repeat) close(); }
    });
    el.addEventListener('click', event => {
      if (event.target !== el) return;
      const bounds = el.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
    });
    document.body.append(el);
    el.showModal();
    if (parent) { parent.inert = true; parent.setAttribute('aria-hidden','true'); }
    el.querySelector('[data-close]').focus({ preventScroll:true });
  }
  function open(id, source = 'squad', options) {
    const p = find(id, source);
    if (!p || !root.ElevosClassicPlayerInfoR45) return previous?.apply(this, arguments);
    if (source === 'squad') selectedPlayer = p.id;
    return show(p, source, options);
  }
  function openCatalog(id, level = 1) {
    const card = root.ElevosClassicMarketR44?.catalogCard(id, level);
    if (card) show(card, 'catalog');
  }
  root.ElevosClassicPlayerDetailR45 = Object.freeze({ open, openCatalog, close, collection });
  root.openPitchPlayer = open;
})(window);
