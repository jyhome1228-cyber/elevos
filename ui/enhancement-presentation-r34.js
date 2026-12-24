/* Display an already-saved enhancement result. No inventory or wallet writes. */
(function (root) {
  'use strict';

  let active = null;
  let sequence = 0;
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = String(text);
    return node;
  };
  const grade = value => Math.max(1, Math.min(10, Math.floor(Number(value) || 1)));
  const tier = value => value >= 8 ? 'gold' : value >= 5 ? 'silver' : 'bronze';

  function open(data) {
    if (active) active.dispose(false);
    const priorFocus = document.activeElement;
    const before = grade(data.beforeLevel), target = grade(data.targetLevel), after = grade(data.afterLevel);
    const reducedMotion = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    const duration = reducedMotion?.matches ? 0 : target === 5 || target >= 8 ? 1800 : 1400;
    const dialog = element('dialog', 'r34-enhance-dialog');
    dialog.id = 'enhancement-animation';
    dialog.dataset.phase = 'charging';
    dialog.setAttribute('aria-labelledby', 'r34-enhance-heading');
    dialog.setAttribute('aria-describedby', 'r34-enhance-status');
    dialog.style.setProperty('--r34-charge-duration', duration + 'ms');

    const header = element('header', 'r34-enhance-header');
    const heading = element('h2', '', '선수 강화');
    heading.id = 'r34-enhance-heading';
    header.append(heading, element('span', '', data.sourceLabel || '선수단'));

    const identity = element('div', 'r34-enhance-identity');
    if (data.portraitHTML) {
      const portrait = element('div', 'r34-enhance-portrait');
      const template = document.createElement('template');
      template.innerHTML = data.portraitHTML;
      portrait.append(template.content);
      identity.append(portrait);
    }
    const player = element('div', 'r34-enhance-player');
    player.append(element('strong', '', data.name || '선수'));
    player.append(element('span', '', [data.position, data.season].filter(Boolean).join(' · ')));
    identity.append(player);

    const stage = element('div', 'r34-enhance-stage');
    const uniform = element('div', 'r34-enhance-uniform');
    uniform.dataset.tier = tier(before);
    uniform.setAttribute('aria-hidden', 'true');
    const gradient = 'r34-shirt-' + (++sequence);
    uniform.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="' + gradient + '" x1="0" y1="0" x2="1" y2="1"><stop class="r34-kit-light" offset="0"/><stop class="r34-kit-base" offset=".48"/><stop class="r34-kit-dark" offset="1"/></linearGradient></defs><path class="r34-kit-outline" fill="url(#' + gradient + ')" d="M35 11 18 20 4 40 21 54 32 43V105H88V43L99 54 116 40 102 20 85 11Q60 37 35 11Z"/><path class="r34-kit-seam" d="M35 11Q60 37 85 11M35 99H85M18 20 25 42M102 20 95 42"/></svg>';
    const badge = element('b', 'r34-enhance-badge');
    const emblem = element('img', 'enhancement-emblem-r61');
    emblem.width = 128; emblem.height = 72;
    const paintEmblem = value => {
      emblem.src = './assets/gui/enhancement/grade-' + String(grade(value)).padStart(2,'0') + '.svg?v=r61';
      emblem.alt = '+' + grade(value);
    };
    paintEmblem(before);
    badge.append(emblem);
    uniform.append(badge);
    const transition = element('p', 'r34-enhance-transition', '+' + before + ' → +' + target);
    stage.append(element('div', 'r34-enhance-light'), uniform, transition);

    const status = element('div', 'r34-enhance-status');
    status.id = 'r34-enhance-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    const title = element('h3', '', '강화 진행 중');
    const description = element('p', '', '결과를 확인하고 있습니다.');
    status.append(title, description);
    const progress = element('div', 'r34-enhance-progress');
    progress.setAttribute('aria-hidden', 'true');
    progress.append(element('i'));
    const receipt = element('p', 'r34-enhance-receipt');
    const costs = [];
    if (data.costLabel) costs.push('강화 비용 ' + data.costLabel);
    if (Number(data.materialCount) > 0) costs.push('재료 ' + Math.floor(data.materialCount) + '장 소모');
    receipt.textContent = costs.join(' · ');

    const footer = element('footer', 'r34-enhance-footer');
    const action = element('button', 'r34-enhance-action', '결과 바로 보기');
    action.type = 'button';
    footer.append(receipt, action);
    dialog.append(header, identity, stage, progress, status, footer);

    let timer = null, disposed = false, phase = 'charging';
    const controller = {
      reveal() {
        if (disposed || active !== controller || phase !== 'charging') return false;
        clearTimeout(timer); timer = null;
        phase = data.success ? 'success' : 'failure';
        dialog.dataset.phase = phase;
        uniform.dataset.tier = tier(after);
        paintEmblem(after);
        transition.textContent = '+' + before + ' → +' + after;
        title.textContent = data.success ? '강화 성공' : '강화 실패';
        description.textContent = data.success
          ? 'OVR ' + data.beforeOVR + ' → ' + data.afterOVR
          : after === before ? '강화 등급이 유지되었습니다. 선수는 유지됩니다.' : '강화 등급이 +' + after + '로 내려갔습니다. 선수는 유지됩니다.';
        action.textContent = '확인';
        action.focus({preventScroll:true});
        data.onReveal?.();
        return true;
      },
      close() {
        if (disposed || active !== controller) return false;
        controller.dispose(true);
        return true;
      },
      dispose(notify) {
        if (disposed) return;
        disposed = true;
        clearTimeout(timer); timer = null;
        reducedMotion?.removeEventListener?.('change', onMotionChange);
        dialog.removeEventListener('cancel', onCancel);
        dialog.removeEventListener('close', onNativeClose);
        if (active === controller) active = null;
        if (dialog.open) dialog.close();
        dialog.remove();
        if (notify) {
          data.onClose?.();
          if (priorFocus?.isConnected && priorFocus !== document.body) priorFocus.focus({preventScroll:true});
        }
      }
    };
    const onCancel = event => {
      event.preventDefault();
      if (phase === 'charging') controller.reveal(); else controller.close();
    };
    const onNativeClose = () => controller.close();
    const onMotionChange = event => { if (event.matches) controller.reveal(); };
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('close', onNativeClose);
    dialog.addEventListener('keydown', event => {
      if (event.repeat && (event.key === 'Escape' || event.key === 'Enter')) event.preventDefault();
    });
    action.addEventListener('click', () => phase === 'charging' ? controller.reveal() : controller.close());
    reducedMotion?.addEventListener?.('change', onMotionChange);
    active = controller;
    document.body.append(dialog);
    try { dialog.showModal(); } catch (error) { controller.dispose(false); throw error; }
    action.focus({preventScroll:true});
    if (duration === 0) controller.reveal();
    else timer = setTimeout(() => controller.reveal(), duration);
    return controller;
  }

  root.ElevosEnhancementUI = Object.freeze({
    open,
    close: () => active?.close() || false,
    reveal: () => active?.reveal() || false,
    isActive: () => !!active
  });
})(window);
