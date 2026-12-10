/* On-screen keyboard. Chromium on the Pi has no built-in touch keyboard, so the app brings its own. */
const Keyboard = (() => {
  const el = document.getElementById('osk');
  const device = document.getElementById('device');
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const LAYOUTS = {
    abc: [
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
      ['{shift}', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '{bksp}'],
      ['{123}', ',', '{space}', '.', '{done}'],
    ],
    sym: [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['-', '/', ':', ';', '(', ')', '&', '@', '"'],
      ['+', '=', '?', '!', "'", '#', '_', '%', '{bksp}'],
      ['{abc}', ',', '{space}', '.', '{done}'],
    ],
    num: [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['{bksp}', '0', '{done}'],
    ],
  };
  const LABELS = { '{bksp}': '⌫', '{shift}': '⇧', '{space}': 'space', '{done}': 'Done', '{123}': '123', '{abc}': 'ABC' };
  const TEXT_INPUT = 'input[type=text], input[type=search], input:not([type]), textarea';

  let target = null, layer = 'abc', shift = false;
  const enabled = () => Store.state.settings.osk !== false;

  function render() {
    el.className = layer === 'num' ? 'num' : '';
    el.innerHTML = LAYOUTS[layer].map((row) => `<div class="osk-row">${row.map((k) => {
      const fn = k.length > 1 && k[0] === '{';
      const label = fn ? LABELS[k] : (shift ? k.toUpperCase() : k);
      const cls = fn ? ` fn k-${k.slice(1, -1)}${k === '{shift}' && shift ? ' on' : ''}` : '';
      return `<div class="osk-key${cls}" data-k="${esc(k)}">${esc(label)}</div>`;
    }).join('')}</div>`).join('');
  }

  function show(input) {
    if (!enabled()) return;
    target = input;
    shift = false;
    layer = input.dataset.osk === 'num' ? 'num' : 'abc';
    render();
    el.hidden = false;
    device.classList.add('osk-open');
    requestAnimationFrame(() => reveal(input));
  }

  function hide() {
    if (el.hidden) return;
    el.hidden = true;
    device.classList.remove('osk-open');
    target = null;
  }

  /** Scroll the field's container so the field sits above the keyboard. */
  function reveal(input) {
    const sc = input.closest('.scroll, .kb-pad');
    if (!sc) return;
    const scale = window.__deviceScale || 1;
    const r = input.getBoundingClientRect();
    const box = sc.getBoundingClientRect();
    const limit = Math.min(el.getBoundingClientRect().top, box.bottom) - 10 * scale;
    if (r.bottom > limit) sc.scrollTop += (r.bottom - limit) / scale;
    else if (r.top < box.top) sc.scrollTop -= (box.top - r.top + 10 * scale) / scale;
  }

  function edit(text, back) {
    const t = target;
    let s = t.selectionStart ?? t.value.length;
    const e = t.selectionEnd ?? s;
    if (back) { if (s === e && s > 0) s -= 1; text = ''; }
    else if (t.maxLength > 0 && t.value.length - (e - s) + text.length > t.maxLength) return;
    t.value = t.value.slice(0, s) + text + t.value.slice(e);
    const p = s + text.length;
    try { t.setSelectionRange(p, p); } catch (err) { /* not supported for this input */ }
    t.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function press(k) {
    const t = target;
    if (document.activeElement !== t) t.focus({ preventScroll: true });
    switch (k) {
      case '{bksp}': edit('', true); break;
      case '{space}': edit(' '); break;
      case '{shift}': shift = !shift; render(); break;
      case '{123}': layer = 'sym'; render(); break;
      case '{abc}': layer = 'abc'; render(); break;
      case '{done}': hide(); t.blur(); break;
      default:
        edit(shift ? k.toUpperCase() : k);
        if (shift) { shift = false; render(); }
    }
  }

  // Keys act on pointerdown and never take focus away from the field being typed in.
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const k = e.target.closest('[data-k]');
    if (k && target) press(k.dataset.k);
  });
  el.addEventListener('mousedown', (e) => e.preventDefault());

  device.addEventListener('focusin', (e) => { if (e.target.matches(TEXT_INPUT)) show(e.target); });
  // Tapping anywhere else closes the keyboard, after the tap has been handled.
  device.addEventListener('pointerdown', (e) => {
    if (el.hidden || el.contains(e.target)) return;
    setTimeout(() => {
      const a = document.activeElement;
      if (!(a && a.matches && a.matches(TEXT_INPUT) && device.contains(a))) hide();
    }, 250);
  });

  return { show, hide, get open() { return !el.hidden; } };
})();
