/* In-match event presentation. Engine owns event deduplication and game state. */
(function () {
  'use strict';
  if (window.ElevosClassicMatchR41) return;

  const scriptURL = new URL(document.currentScript?.src || 'ui/classic-match-r41.js', document.baseURI);
  const stylesheetURL = new URL('../styles/classic-match-r41.css', scriptURL);
  stylesheetURL.search = scriptURL.search;
  const assetURL = name => {
    const url = new URL('../assets/gui/classic/' + name + '.png', scriptURL);
    url.search = scriptURL.search;
    return url.href;
  };
  const instances = new WeakMap();
  const duration = {card: 4.5, substitution: 5.5};

  function ensureStyles() {
    if (document.querySelector('link[data-elevos-classic-match-r41]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheetURL.href;
    link.dataset.elevosClassicMatchR41 = 'r41-1';
    (document.head || document.documentElement).append(link);
  }

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = String(text);
    return element;
  }

  function icon(name, label) {
    const image = node('img', 'r41-notice-icon');
    image.src = assetURL(name);
    image.alt = label || '';
    image.width = 32;
    image.height = 32;
    image.decoding = 'async';
    image.draggable = false;
    return image;
  }

  function text(value, fallback) {
    const result = value == null ? '' : String(value).trim();
    return result || fallback || '';
  }

  function timeLabel(value) {
    const label = text(value);
    if (!label) return '';
    return /[′'분]$/.test(label) ? label : label + '′';
  }

  function metadata(event) {
    const label = [event.team, timeLabel(event.minute)].filter(Boolean).join(' · ');
    const element = node('span', 'r41-notice-meta', label);
    element.title = label;
    return element;
  }

  function create(stage) {
    if (!stage || stage.nodeType !== 1 || typeof stage.append !== 'function') {
      throw new TypeError('ElevosClassicMatchR41.create requires a stage element.');
    }
    if (instances.has(stage)) return instances.get(stage);
    ensureStyles();
    const hadStageClass = stage.classList.contains('r41-match-stage');
    stage.classList.add('r41-match-stage');
    const notice = node('section', 'r41-match-notice');
    notice.hidden = true;
    notice.setAttribute('role', 'status');
    notice.setAttribute('aria-live', 'polite');
    notice.setAttribute('aria-atomic', 'true');
    stage.append(notice);

    const queue = [];
    let current = null;
    let remaining = 0;
    let obscured = false;
    let disposed = false;

    function render(event) {
      notice.replaceChildren();
      notice.dataset.kind = event.type;
      const first = node('div', 'r41-notice-row r41-notice-top');
      const second = node('div', 'r41-notice-row r41-notice-bottom');
      if (event.type === 'card') {
        const cards = node('span', 'r41-notice-cards' + (event.secondYellow ? ' is-second-yellow' : ''));
        if (event.secondYellow) cards.append(icon('card-yellow'));
        cards.append(icon(event.red ? 'card-red' : 'card-yellow'));
        first.append(cards, node('span', 'r41-notice-kind', event.red ? '퇴장' : '경고'), metadata(event));
        const name = node('strong', 'r41-notice-name', event.name);
        name.title = event.name;
        const reason = node('span', 'r41-notice-detail', event.secondYellow ? '경고 누적' : event.red ? '레드카드' : '옐로카드');
        second.append(node('span', 'r41-notice-spacer'), name, reason);
      } else {
        const inName = node('strong', 'r41-notice-name', event.inName);
        const outName = node('strong', 'r41-notice-name', event.outName);
        inName.title = event.inName;
        outName.title = event.outName;
        first.append(icon('player-in', '투입'), inName, metadata(event));
        second.append(icon('player-out', '교체 아웃'), outName, node('span', 'r41-notice-detail', '선수 교체'));
      }
      notice.append(first, second);
      notice.hidden = obscured;
    }

    function showNext() {
      if (disposed || obscured || current || !queue.length) return;
      current = queue.shift();
      remaining = duration[current.type];
      render(current);
    }

    function enqueue(event) {
      if (disposed) return false;
      queue.push(event);
      showNext();
      return true;
    }

    const api = Object.freeze({
      showCard(event = {}) {
        const secondYellow = event.secondYellow === true;
        return enqueue({type: 'card', name: text(event.name, '선수'), team: text(event.team), minute: event.minute,
          red: secondYellow || /^(red|redcard|red-card)$/i.test(text(event.card)), secondYellow});
      },
      showSubstitution(event = {}) {
        return enqueue({type: 'substitution', inName: text(event.inName, '투입 선수'), outName: text(event.outName, '교체 선수'),
          team: text(event.team), minute: event.minute});
      },
      tick(seconds) {
        if (disposed || obscured || !Number.isFinite(seconds) || seconds <= 0) return;
        if (!current) { showNext(); return; }
        remaining -= seconds;
        if (remaining > 0) return;
        current = null;
        notice.hidden = true;
        notice.replaceChildren();
        // Discard overshoot so queued events always receive their own visible interval.
        showNext();
      },
      setObscured(value) {
        if (disposed) return;
        const next = Boolean(value);
        if (obscured === next) return;
        obscured = next;
        notice.hidden = obscured || !current;
        if (!obscured) showNext();
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        current = null;
        queue.length = 0;
        notice.remove();
        if (!hadStageClass) stage.classList.remove('r41-match-stage');
        instances.delete(stage);
      }
    });
    instances.set(stage, api);
    return api;
  }

  window.ElevosClassicMatchR41 = Object.freeze({version: 'r41-1', create});
})();
