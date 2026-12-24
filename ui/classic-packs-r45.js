/* R45: the pack wrapper and reveal face are views; all draws and saves stay in game-legacy.js. */
(function (root) {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const palette = {
    50: ['#686e68', '#eaebe5'], 60: ['#4d7861', '#e5ebe3'], 70: ['#476e83', '#e5eaeb'],
    80: ['#96763b', '#eee9da'], 90: ['#9a6038', '#eee6dc'], 100: ['#65573b', '#ece8dc'],
    110: ['#97494b', '#eee0dc'], 120: ['#867440', '#eeeadc'], 123: ['#676a60', '#e8e8e0'],
    125: ['#4d7660', '#e1ebe2'], 128: ['#7b6e51', '#e9e6dd'], 130: ['#96753a', '#eee7d5']
  };
  let serial = 0, shopKind = 'normal', revealIndex = null;
  const nextId = prefix => prefix + (++serial);
  const tierColor = tier => palette[Number(tier)] || palette[50];

  function shirtArt(number, tier = 'bronze', className = '') {
    const id = nextId('r45shirt');
    const colors = tier === 'gold' ? ['#fff1b7', '#d3ad55', '#866529'] : tier === 'silver' ? ['#f5f4eb', '#bec2b9', '#747e74'] : ['#f1ce9e', '#ba8653', '#774b2b'];
    return '<svg class="r45-uniform-art ' + esc(className) + '" viewBox="0 0 88 78" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'a" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="' + colors[0] + '"/><stop offset=".45" stop-color="' + colors[1] + '"/><stop offset="1" stop-color="' + colors[2] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'b"><stop stop-color="#ffffff70"/><stop offset=".24" stop-color="#fff0"/><stop offset=".56" stop-color="#0002"/><stop offset=".85" stop-color="#fff3"/><stop offset="1" stop-color="#0003"/></linearGradient></defs>' +
      '<path d="M25 7L34 3Q44 11 54 3L63 7L84 25L70 40L63 34V72Q44 76 25 72V34L18 40L4 25Z" fill="#fff9" stroke="#fff" stroke-width="2"/>' +
      '<path d="M25 7L34 3Q44 11 54 3L63 7L84 25L70 40L63 34V72Q44 76 25 72V34L18 40L4 25Z" fill="url(#' + id + 'a)" stroke="' + colors[2] + '" stroke-width="1"/>' +
      '<path d="M25 7L34 3Q44 11 54 3L63 7L84 25L70 40L63 34V72Q44 76 25 72V34L18 40L4 25Z" fill="url(#' + id + 'b)"/>' +
      '<path d="M34 4Q44 23 54 4M25 9L29 31L26 68M63 9L59 31L62 68M9 25L18 33M79 25L70 33" fill="none" stroke="' + colors[2] + '" stroke-width="1.5" opacity=".6"/>' +
      '<path d="M35 6Q44 17 53 6M29 71Q44 73 59 71" fill="none" stroke="' + colors[0] + '" stroke-width="1"/>' +
      (number === '' ? '<path d="M35 39H53M35 44H49M35 49H53" fill="none" stroke="' + colors[0] + '" stroke-width="2" opacity=".65"/>' : '<text x="44" y="49" fill="#fffdf4" stroke="#4e331a55" stroke-width=".3" paint-order="stroke" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="17" letter-spacing="-.6">' + esc(number) + '</text>') + '</svg>';
  }

  function foilArt(options) {
    const id = nextId('r45foil'), colors = tierColor(options.tier), ink = colors[0], paper = colors[1];
    const top = options.enhanced ? 'ENHANCEMENT PACK' : options.guaranteed ? 'SEASON COLLECTION' : 'UNIFORM CARD';
    const title = options.name || 'PLAYER';
    const grade = options.enhanced ? '+7–10' : options.guaranteed ? 'SEASON' : String(options.tier) + '+';
    const shirt = shirtArt('', options.enhanced || Number(options.tier) >= 80 ? 'gold' : 'bronze').replace('viewBox="0 0 88 78"', 'x="29" y="49" width="62" height="56" viewBox="0 0 88 78"');
    const teeth = Array.from({ length: 24 }, (_, i) => '<path d="M' + (11 + i * 4.25) + ' 6v8M' + (11 + i * 4.25) + ' 155v8"/>').join('');
    return '<svg class="pack-art premium-pack-art r45-foil-pack' + (options.guaranteed ? ' guaranteed-pack-art-v4' : '') + '" viewBox="0 0 120 168" role="img" aria-label="' + esc(options.label) + '"><defs>' +
      '<linearGradient id="' + id + 'f"><stop stop-color="#888e84"/><stop offset=".07" stop-color="#e6e8df"/><stop offset=".16" stop-color="#fffef6"/><stop offset=".45" stop-color="' + paper + '"/><stop offset=".8" stop-color="#d1d4cb"/><stop offset=".93" stop-color="#f4f4eb"/><stop offset="1" stop-color="#969b91"/></linearGradient>' +
      '<linearGradient id="' + id + 's" x2="0" y2="1"><stop stop-color="#fdfdf5"/><stop offset=".46" stop-color="#a9afa3"/><stop offset=".52" stop-color="#e9ebdf"/><stop offset="1" stop-color="#92998d"/></linearGradient>' +
      '<linearGradient id="' + id + 'h" x2="0.8" y2="1"><stop stop-color="#fff" stop-opacity=".8"/><stop offset=".46" stop-color="#fff" stop-opacity="0"/><stop offset=".49" stop-color="#fff" stop-opacity=".48"/><stop offset=".64" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="M8 4H112L113 15L111 153L113 164H7L9 153L7 15Z" fill="url(#' + id + 'f)" stroke="#8d9388" stroke-width=".8"/>' +
      '<path d="M9 4H111V15H9ZM9 153H111V164H9Z" fill="url(#' + id + 's)"/>' +
      '<g stroke="#818879" stroke-width=".55" opacity=".6">' + teeth + '</g>' +
      '<path d="M12 16H108V151H12Z" fill="none" stroke="#fff" stroke-width=".6"/>' +
      '<path d="M15 18H105V149H15Z" fill="none" stroke="' + ink + '" stroke-opacity=".3" stroke-width=".6"/>' +
      '<path d="M15 18H105V44H15Z" fill="' + ink + '"/>' +
      '<path d="M15 18H105V20H15ZM15 42H105V44H15Z" fill="#fff" opacity=".27"/>' +
      '<path d="M18 47H22V105H18ZM98 47H102V105H98Z" fill="' + ink + '" opacity=".23"/>' +
      '<text x="60" y="32" fill="#fffdf3" font-family="Arial,sans-serif" font-size="12" font-weight="900" font-style="italic" letter-spacing="1" text-anchor="middle">ELEVOS</text>' +
      '<text x="60" y="39.5" fill="#fffdf3" font-family="Arial,sans-serif" font-size="4.3" font-weight="700" letter-spacing="1.15" text-anchor="middle">' + top + '</text>' +
      '<path d="M25 54H95M25 99H95" stroke="' + ink + '" stroke-opacity=".15" stroke-width=".5"/>' + shirt +
      '<path d="M17 107H103V134H17Z" fill="' + ink + '" opacity=".07"/>' +
      '<text x="60" y="118" fill="' + ink + '" font-family="Arial,sans-serif" font-size="' + (options.guaranteed ? '14' : '22') + '" font-weight="900" font-style="italic" letter-spacing="-.5" text-anchor="middle">' + grade + '</text>' +
      '<text x="60" y="129" fill="' + ink + '" font-family="Arial,sans-serif" font-size="' + (title.length > 14 ? '5.4' : '6.3') + '" font-weight="700" letter-spacing=".55" text-anchor="middle">' + esc(title) + '</text>' +
      '<path d="M20 136H100" stroke="' + ink + '" stroke-opacity=".35" stroke-width=".6"/>' +
      '<text x="60" y="145" fill="' + ink + '" font-family="Arial,sans-serif" font-size="5.2" letter-spacing="1" text-anchor="middle">1 PLAYER CARD</text>' +
      '<path d="M9 16H111V152H9Z" fill="url(#' + id + 'h)" opacity=".35"/>' + '</svg>';
  }

  function packArtR45(tier) {
    const base = basePackTier193(tier), enhanced = enhancePackTier193(tier);
    return foilArt({ tier: base, name: PACK_INFO[base]?.name || 'PLAYER', enhanced, label: packTitle193(tier) });
  }
  function guaranteedArtR45(rank) {
    const info = guaranteedPackInfoV4(Number(rank));
    return info ? foilArt({ tier: Number(rank), name: info.name, guaranteed: true, label: info.name + ' 확정팩' }) : '';
  }
  function keyOf(p) { return collectionKey(p) + '\u0000' + collectionTier(p); }
  function buildCollectionIndex() {
    const index = new Map();
    const eligibleIds = new Map();
    index.eligibleIds = eligibleIds;
    const add = (p, source) => {
      if (!p || p.rewardKind) return;
      const key = keyOf(p), entry = index.get(key) || { owned: 0, stored: 0, squad: 0, youth: 0, eligible: 0 };
      entry.owned++; entry[source]++;
      if (source === 'stored' && !p.locked) { entry.eligible++; eligibleIds.set(p.id, key); }
      index.set(key, entry);
    };
    coachCards.forEach(p => add(p, 'stored'));
    myPlayers().forEach(p => add(p, 'squad'));
    youthVault.forEach(p => add(p, 'youth'));
    return index;
  }
  function summaryFrom(p, index) {
    const entry = index.get(keyOf(p)) || { owned: 0, stored: 0, squad: 0, youth: 0, eligible: 0 };
    const self = index.eligibleIds.get(p.id) === keyOf(p);
    return { ...entry, materials: Math.max(0, entry.eligible - Number(self)) };
  }
  function collectionSummary(p) { return summaryFrom(p, buildCollectionIndex()); }

  function face(p, options = {}) {
    if (p.rewardKind) return capsuleRewardFace(p);
    const level = enhancementLevel(p), metal = level >= 8 ? 'gold' : level >= 5 ? 'silver' : 'bronze';
    const total = totalStatR26(p), summary = summaryFrom(p, options.fresh ? buildCollectionIndex() : revealIndex || buildCollectionIndex()), label = specialLabel(p);
    // R52: use the same season atlas / direct JPG / SVG fallback as squad and original cards.
    const portrait = root.ElevosFaceR49?.render(p, 64) || avatar(p, 64) || (typeof svgAvatarFallback === 'function' ? svgAvatarFallback(p, 64) : '');
    const season = p.ballonSpecial ? 'ballon' : p.momentSpecial ? 'moment' : p.pioneersSpecial ? 'pioneers' : p.lnSpecial ? 'lost' : p.legendSpecial ? 'legend' : p.redSpecial ? 'elite' : 'normal';
    const collection = summary.owned ? '동일 시즌 ' + summary.owned + '장 보유' : '미보유 선수';
    const material = p.locked ? '잠금 해제 후 강화 가능' : summary.materials ? '강화 재료 ' + summary.materials + '장' : '선수 정보를 확인하세요';
    return '<span class="r45-result-card ' + metal + ' r47-stats-' + (total >= 1500 ? 'high' : total >= 1400 ? 'mid' : 'base') + '" data-season-r56="' + season + '" data-player-card-r45="' + Number(p.id) + '">' +
      '<span class="r45-card-top"><small>' + esc(label) + '</small><b class="r45-card-grade emblem-standalone-r61" aria-label="개인 강화 ' + level + '강">' + (typeof enhancementEmblemR61 === 'function' ? enhancementEmblemR61(level,true) : '+' + level) + '</b></span>' +
      '<span class="r45-card-identity"><span class="r45-card-portrait">' + portrait + '</span><span class="r45-card-shirt" aria-label="총 스탯 ' + total + '">' + shirtArt(total, metal) + '<small>총 스탯</small></span></span>' +
      '<strong class="r45-card-name" title="' + esc(p.name) + '">' + esc(p.name) + '</strong>' +
      '<span class="r45-card-position"><b>' + esc(p.pos) + '</b><span>' + esc(p.nationality || '') + '</span></span>' +
      '<span class="r45-card-collection"><span>' + collection + '</span><small class="' + (summary.materials ? 'has-materials' : '') + '">' + material + '</small></span>' +
      '<span class="r45-card-inspect">선수 정보 보기</span></span>';
  }
  function back(p, sourceTier) {
    const art = p.guaranteedSourceV13 ? guaranteedArtR45(p.guaranteedSourceV13) : packArtR45(Number(sourceTier) || Number(p.sourcePackTier) || Math.min(100, Number(p.packTier) || 50));
    return '<span class="r45-pack-back-art">' + art + '</span><span class="r45-pack-back-label">선수 카드 공개</span>';
  }
  function decorateReveal(el, result, sourceTier) {
    revealIndex = buildCollectionIndex();
    el.classList.add('r45-pack-opening');
    el.dataset.r45Players = String(result.filter(p => !p.rewardKind).length);
    el.classList.toggle('r56-bulk-reveal', result.length >= 20);
    el.querySelector('.batch-opening-head small')?.classList.add('r45-pack-window-label');
    el.querySelectorAll('.batch-grid>.flip-card').forEach((card, index) => {
      const backNode = card.querySelector('.flip-back');
      if (backNode && result[index] && !card.classList.contains('flipped')) backNode.innerHTML = back(result[index], sourceTier);
    });
    const skip = el.querySelector('.batch-skip');
    if (skip) skip.textContent = '한 번에 보기';

    // A collector's receipt appears only after every card is flipped.
    // Results have already been committed by the existing opening logic.
    const cards = [...el.querySelectorAll('.batch-grid > .flip-card')];
    const grid = el.querySelector('.batch-grid');
    if (grid && cards.length && !el.querySelector('.r47-pack-summary')) {
      const receipt = document.createElement('section');
      receipt.className = 'r47-pack-summary';
      receipt.setAttribute('aria-label', '팩 개봉 결과 요약');
      receipt.hidden = true;
      grid.after(receipt);
      let observer;
      const refresh = () => {
        if (!el.isConnected) { observer?.disconnect(); return; }
        if (!cards.every(card => card.classList.contains('flipped'))) return;
        const valid = result.filter(p => p && !p.rewardKind);
        const top = valid.reduce((best, p) => !best || totalStatR26(p) > totalStatR26(best) ? p : best, null);
        const highest = valid.reduce((n, p) => Math.max(n, enhancementLevel(p)), 0);
        const rare = valid.filter(p => p.lnSpecial || p.pioneersSpecial || p.redSpecial || p.legendSpecial || p.momentSpecial || p.ballonSpecial).length;
        receipt.innerHTML = '<div class="r47-summary-lead"><b>개봉 완료</b><span>획득 카드 ' + valid.length + '장 · 보관함 저장</span></div>' +
          (top ? '<div class="r47-summary-metrics"><span>최고 스탯 <strong>' + totalStatR26(top).toLocaleString('ko-KR') + '</strong></span><span>대표 선수 <strong>' + esc(top.name) + '</strong></span><span>최고 강화 <strong>+' + highest + '</strong></span><span>특별 선수 <strong>' + rare + '명</strong></span></div>' : '');
        receipt.hidden = false;
        observer?.disconnect();
      };
      observer = new MutationObserver(refresh);
      cards.forEach(card => observer.observe(card, { attributes:true, attributeFilter:['class'] }));
      refresh();
    }
  }

  const originalShop = root.viewItemShop;
  function shopView() {
    if (shopTab !== 'packs' || !root.ElevosNavigationD01?.enabled() || manager === null) return originalShop.apply(this, arguments);
    const enhanced = shopKind === 'enhanced';
    const entries = enhanced ? ENHANCE_PACK_ENTRIES193 : Object.entries(PACK_INFO);
    const counts = new Map();
    coachPacks.forEach(p => { if (!p.guaranteedRank) counts.set(Number(p.tier), (counts.get(Number(p.tier)) || 0) + 1); });
    const products = entries.map(([key, info]) => {
      const tier = Number(key), count = counts.get(tier) || 0;
      return '<article class="r45-shop-pack"><div class="r45-shop-pack-art">' + packArtR45(tier) + '</div><div class="r45-shop-pack-copy"><span class="r45-shop-pack-series">' + esc(PACK_INFO[basePackTier193(tier)]?.name || info.name) + '</span><h3>' + esc(packTitle193(tier)) + '</h3><p>' + (enhanced ? '일반 +7~10 · 특별 +4~7' : '선수 1명 획득') + '</p><small>미개봉 <b>' + count.toLocaleString('ko-KR') + '</b>개</small></div><div class="r45-shop-pack-buy"><strong>' + formatGBP(info.price) + '</strong><button type="button" class="btn mini" onclick="buyItemPack(' + tier + ')"' + (simState ? ' disabled' : '') + '>구매</button></div></article>';
    }).join('');
    return '<section class="game-module r07-shop r45-pack-shop">' + r07Tabs('shop') + '<div class="r45-pack-toolbar"><div class="r45-pack-tabs" role="group" aria-label="선수팩 종류"><button type="button" aria-pressed="' + !enhanced + '" class="' + (!enhanced ? 'active' : '') + '" onclick="ElevosClassicPacksR45.setShopKind(\'normal\')">일반 선수팩</button><button type="button" aria-pressed="' + enhanced + '" class="' + (enhanced ? 'active' : '') + '" onclick="ElevosClassicPacksR45.setShopKind(\'enhanced\')">강화 시즌 팩</button></div><span class="r45-shop-balance">보유 금액 <strong>' + formatGBP(walletGBP) + '</strong></span></div><div class="r45-shop-pack-grid">' + products + '</div><footer class="r45-pack-shop-footer"><span>' + (simState ? '경기 종료 후 구매할 수 있습니다.' : '구매한 팩은 미개봉 선수팩에 보관됩니다.') + '</span><button type="button" class="btn sub mini" onclick="go(\'packs\')">보유 선수팩 개봉</button></footer></section>';
  }

  if (typeof root.packArt === 'function') root.packArt = packArtR45;
  if (typeof root.guaranteedPackArtV4 === 'function') root.guaranteedPackArtV4 = guaranteedArtR45;
  if (typeof originalShop === 'function') root.viewItemShop = shopView;
  root.ElevosClassicPacksR45 = Object.freeze({
    art: packArtR45, guaranteedArt: guaranteedArtR45, shirtArt, face, back, decorateReveal, collectionSummary,
    setShopKind(kind) { shopKind = kind === 'enhanced' ? 'enhanced' : 'normal'; render(); },
    clearRevealCache() { revealIndex = null; }
  });
})(window);
