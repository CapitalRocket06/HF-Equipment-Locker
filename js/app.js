/* HF Equipment Locker: touchscreen kiosk UI for an 800×480 display. */
(function () {
  'use strict';

  // ---------- helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = () => Store.state;
  const byId = (list, id) => list.find((x) => x.id === id);
  const drawerOf = (it) => it && byId(st().drawers, it.drawerId);
  const catOf = (it) => it && byId(st().categories, it.categoryId);
  const drawerNum = (it) => drawerOf(it)?.number ?? 999;
  const isLow = (it) => it.qty <= it.par;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const firstName = (name) => String(name).split(' ')[0];

  const app = $('#app');
  const device = $('#device');
  const modalRoot = $('#modal-root');
  const toastEl = $('#toast');

  const ICONS = {
    out: '<path d="M12 15V3m0 0L8 7m4-4l4 4"/><path d="M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5"/>',
    in: '<path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    box: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M10 6h4M10 12h4M10 18h4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.6-1.8"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    cloud: '<path d="M7 18h10a4 4 0 000-8 6 6 0 00-11.5 1.6A3.5 3.5 0 007 18z"/>',
    alert: '<path d="M12 9v4m0 4h.01"/><path d="M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  const icon = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;

  const COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#3b82f6', '#a78bfa', '#ec4899', '#94a3b8'];

  const MODES = {
    REMOVE: { label: 'Remove', verb: 'Take', past: 'Removed', cls: 'remove', sub: 'Take items out of a drawer', ic: 'out',
      reasons: ['Training', 'Call / Incident', 'Maintenance', 'Other'] },
    RESTOCK: { label: 'Restock', verb: 'Add', past: 'Restocked', cls: 'restock', sub: 'Add new stock to a drawer', ic: 'plus',
      reasons: ['New delivery', 'Transfer in', 'Count correction'] },
  };

  // ---------- UI state ----------
  let screen = 'home';
  let pinBuf = '';
  let pinMode = 'member';   // 'member' | 'admin'
  let session = null;       // { member, mode, cart, reason, cat, search }
  let admin = false;
  let adminTab = 'inventory';
  let unlock = null;        // { groups, idx, done, skipped }
  let idle = 0;
  let modal = null;         // handlers of the open modal

  function setScreen(name, html) {
    Keyboard.hide();
    screen = name;
    app.innerHTML = html;
  }

  function toast(msg, kind = '') {
    toastEl.textContent = msg;
    toastEl.className = `show ${kind}`;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { toastEl.className = ''; }, 2600);
  }

  const clockText = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const dateText = () => new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const shortTime = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  // ---------- shared chrome ----------
  // Badge: a gold-ringed Star of Life. If img/logo.png exists next to index.html, that image is shown instead.
  let logoOk = false;
  const STAR = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19.5" fill="#f5c400"/><circle cx="20" cy="20" r="16" fill="#0b2b4c"/>
    <circle cx="20" cy="20" r="14" fill="#3a9bdc"/><g fill="#fff">${[0, 60, 120].map((a) => `<rect x="17.4" y="8.5" width="5.2" height="23" rx=".8" transform="rotate(${a} 20 20)"/>`).join('')}</g>
    <path d="M20 13v14M18.2 16.5c2.4-1.6 4.2.6 1.8 2s-.6 3.6 1.8 2" fill="none" stroke="#0b2b4c" stroke-width="1.3" stroke-linecap="round"/></svg>`;
  const badge = (size) => `<span class="badge" style="width:${size}px;height:${size}px">${logoOk ? '<img src="img/logo.png" alt="">' : STAR}</span>`;
  const ecg = (cls = '') => `<svg class="ecg ${cls}" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40H170l12-26 14 40 14-52 14 46 10-8H400"/></svg>`;

  function header(title, right = '') {
    const s = st().settings;
    return `<header class="bar">
      <div class="brand">${badge(38)}<div class="brand-text"><b>${esc(s.orgName)}</b><small>${esc(s.stationName)}</small></div></div>
      <nav class="bar-title"><span class="nav-active">${title}</span></nav>
      <div class="bar-right">${right}</div>
    </header>`;
  }
  const timerEl = () => `<span class="timer" id="idle" title="Auto-logout"></span>`;
  const memberRight = () => `<span class="who">${icon('user', 18)}<span>${esc(session.member.name)}</span></span>
      ${timerEl()}<button class="btn primary sm" data-act="logout">Log out</button>`;

  // ---------- home / PIN ----------
  function renderHome() {
    session = null; admin = false; unlock = null; pinBuf = '';
    const s = st();
    const low = s.items.filter(isLow).length;
    setScreen('home', `
    <div class="home">
      <section class="home-left hero">
        ${ecg('hero-ecg')}
        <div class="hero-brand">${badge(52)}<div class="brand-text"><b>${esc(s.settings.orgName)}</b><small>${esc(s.settings.orgTagline)}</small></div></div>
        <h1 class="display">${esc(s.settings.stationName)}</h1>
        <div class="clock" id="clock">${clockText()}</div>
        <div class="date" id="date">${dateText()}</div>
        <div class="home-meta">
          <span>${plural(s.drawers.length, 'drawer')} · ${plural(s.items.length, 'item')}</span>
          ${low ? `<span class="warn-text">${icon('alert', 16)} ${low} low on stock</span>` : ''}
          <span class="sync-line">${icon('cloud', 16)} <span id="sync-status">${esc(Sync.statusText())}</span></span>
        </div>
      </section>
      <section class="home-right" id="pinpad"></section>
    </div>`);
    renderPinpad();
  }

  function renderPinpad() {
    const adm = pinMode === 'admin';
    $('#pinpad').innerHTML = `
      <div class="pin-title ${adm ? 'adm' : ''}">${adm ? `${icon('lock', 18)} Admin PIN` : 'Enter your PIN'}</div>
      <div class="pin-dots" id="pin-dots"></div>
      <div class="pin-msg" id="pin-msg"></div>
      <div class="keypad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-act="pin-key" data-k="${n}">${n}</button>`).join('')}
        <button class="kp-fn" data-act="pin-clear">Clear</button>
        <button data-act="pin-key" data-k="0">0</button>
        <button class="kp-fn" data-act="pin-back" aria-label="Backspace">⌫</button>
      </div>
      <button class="btn ${adm ? 'navy' : 'primary'} big block" data-act="pin-enter">Enter</button>
      <button class="link-btn" data-act="pin-mode">${adm ? 'Cancel, back to member login' : 'Admin access'}</button>`;
    updateDots();
  }

  function updateDots() {
    const el = $('#pin-dots');
    if (!el) return;
    const n = Math.max(4, pinBuf.length);
    el.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < pinBuf.length ? 'on' : ''}"></i>`).join('');
  }

  function pinFail(msg) {
    pinBuf = '';
    updateDots();
    $('#pin-msg').textContent = msg;
    const d = $('#pin-dots');
    d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
  }

  function pinEnter() {
    if (!pinBuf) return;
    const s = st();
    if (pinMode === 'admin') {
      if (pinBuf === s.settings.adminPin) { pinMode = 'member'; openAdmin(); }
      else pinFail('Incorrect admin PIN');
      return;
    }
    const m = s.members.find((x) => x.pin === pinBuf);
    if (!m) return pinFail('PIN not recognized');
    if (!m.active) return pinFail('This member is inactive. See an admin.');
    session = { member: m, mode: null, cart: {}, reason: null, cat: 'all', search: '' };
    idle = 0;
    renderMenu();
    toast(`Welcome, ${firstName(m.name)}`, 'ok');
  }

  function logout(msg) {
    closeModal();
    pinMode = 'member';
    renderHome();
    if (msg) toast(msg);
  }

  // ---------- member: main menu ----------
  function renderMenu() {
    const recent = st().log.filter((e) => e.memberId === session.member.id).slice(-6).reverse();
    const tile = (mode) => {
      const M = MODES[mode];
      return `<button class="tile ${M.cls}" data-act="mode" data-mode="${mode}">
        <span class="tile-ic">${icon(M.ic, 34)}</span><span class="display tile-title">${M.label}</span><small>${M.sub}</small>${ecg('tile-ecg')}</button>`;
    };
    setScreen('menu', header('Main menu', memberRight()) + `
    <main class="menu">
      <div class="tiles">${tile('REMOVE')}${tile('RESTOCK')}</div>
      <aside class="panel recent-panel">
        <h3>Your recent activity</h3>
        <div class="recent-list">${recent.length
          ? recent.map((e) => `<div class="recent-line"><span class="pill ${e.action === 'REMOVE' ? 'remove' : 'restock'}">${e.action === 'REMOVE' ? '−' : '+'}${e.qty}</span>
              <span class="rl-name">${esc(e.itemName)}<small>${esc(shortTime(e.ts))}</small></span></div>`).join('')
          : '<div class="empty">No activity yet</div>'}</div>
      </aside>
    </main>`);
  }

  // ---------- member: choose items ----------
  function renderSelect(mode) {
    const M = MODES[mode];
    Object.assign(session, { mode, cart: {}, reason: null, cat: 'all', search: '' });
    setScreen('select', header(`${M.label} items`, memberRight()) + `
    <div class="subnav mode-${M.cls}"><button class="subnav-back" data-act="menu">${icon('back', 18)} Menu</button><nav class="tabs" id="cats"></nav></div>
    <main class="select mode-${M.cls}">
      <section class="items">
        <div class="search-row"><input id="search" type="text" placeholder="Search items…" autocomplete="off" spellcheck="false"></div>
        <div class="item-list kb-pad" id="item-list"></div>
      </section>
      <aside class="cart" id="cart"></aside>
    </main>`);
    $('#search').addEventListener('input', (e) => { session.search = e.target.value; renderItemList(); });
    renderCats();
    renderItemList();
    renderCart();
  }

  function renderCats() {
    const cats = [{ id: 'all', name: 'All items', color: '#64748b' }];
    cats.push(...st().categories);
    $('#cats').innerHTML = cats.map((c) => `<button class="tab ${session.cat === c.id && !session.search ? 'on' : ''}" data-act="cat" data-id="${c.id}">
        <span class="dot" style="background:${c.color}"></span><span class="cat-name">${esc(c.name)}</span></button>`).join('');
  }

  function visibleItems() {
    const q = session.search.trim().toLowerCase();
    const list = st().items.filter((it) => {
      if (q) return it.name.toLowerCase().includes(q) || (catOf(it)?.name || '').toLowerCase().includes(q);
      if (session.cat === 'all') return true;
      return it.categoryId === session.cat;
    });
    return list.sort((a, b) =>
      drawerNum(a) - drawerNum(b) || a.name.localeCompare(b.name));
  }

  function renderItemList() {
    const list = visibleItems();
    $('#item-list').innerHTML = list.length ? list.map((it) => {
      const d = drawerOf(it), c = catOf(it), inCart = session.cart[it.id] || 0;
      const empty = session.mode === 'REMOVE' && it.qty === 0;
      return `<button class="item-row ${isLow(it) ? 'low' : ''} ${inCart ? 'in-cart' : ''}" data-act="add-item" data-id="${it.id}" ${empty ? 'disabled' : ''}>
        <span class="dot" style="background:${c?.color || '#64748b'}"></span>
        <span class="item-name">${esc(it.name)}<small>${esc(c?.name || 'Uncategorized')}</small></span>
        ${inCart ? `<span class="sel-badge">${inCart} selected</span>` : ''}
        <span class="drawer-badge">D${d?.number ?? '?'}</span>
        <span class="qty"><b>${it.qty}</b><small>${empty ? 'out of stock' : isLow(it) ? 'low' : 'in drawer'}</small></span>
      </button>`;
    }).join('') : '<div class="empty">No items match.</div>';
    renderCats();
  }

  function renderCart() {
    const M = MODES[session.mode];
    const ids = Object.keys(session.cart);
    const total = ids.reduce((a, id) => a + session.cart[id], 0);
    const drawerCount = new Set(ids.map((id) => byId(st().items, id)?.drawerId)).size;
    $('#cart').innerHTML = `
      <h3>${M.verb} <span class="muted">(${total})</span></h3>
      <div class="cart-list">${ids.length ? ids.map((id) => {
        const it = byId(st().items, id);
        return `<div class="cart-line">
          <div class="nm">${esc(it.name)}<small>Drawer ${drawerOf(it)?.number ?? '?'}</small></div>
          <div class="stepper">
            <button data-act="cart-dec" data-id="${id}" aria-label="Less">−</button>
            <span>${session.cart[id]}</span>
            <button data-act="cart-inc" data-id="${id}" aria-label="More">+</button>
          </div></div>`;
      }).join('') : '<div class="empty">Tap an item to add it.</div>'}</div>
      <div class="reason-box">
        <div class="lbl">Reason <span class="muted">(optional)</span></div>
        <div class="chips">${M.reasons.map((r) => `<button class="chip ${session.reason === r ? 'on' : ''}" data-act="reason" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
      </div>
      <button class="btn ${M.cls} big block" data-act="start-unlock" ${ids.length ? '' : 'disabled'}>
        ${icon('unlock', 20)} ${drawerCount > 1 ? `Open ${drawerCount} drawers` : 'Open drawer'}</button>`;
  }

  function addToCart(id, n) {
    const it = byId(st().items, id);
    if (!it) return;
    let next = (session.cart[id] || 0) + n;
    if (session.mode === 'REMOVE' && next > it.qty) {
      toast(`Only ${it.qty} ${it.name} in the drawer`, 'err');
      next = it.qty;
    }
    if (next <= 0) delete session.cart[id];
    else session.cart[id] = Math.min(next, 999);
    renderItemList();
    renderCart();
  }

  // ---------- member: drawer unlock sequence ----------
  function startUnlock() {
    const groups = new Map();
    for (const [id, qty] of Object.entries(session.cart)) {
      const it = byId(st().items, id);
      if (!it) continue;
      const d = drawerOf(it);
      const key = d ? d.id : 'none';
      if (!groups.has(key)) groups.set(key, { drawer: d, lines: [] });
      groups.get(key).lines.push({ item: it, qty });
    }
    unlock = {
      groups: [...groups.values()].sort((a, b) => (a.drawer?.number ?? 999) - (b.drawer?.number ?? 999)),
      idx: 0, done: [], skipped: [],
    };
    renderUnlock();
  }

  function renderUnlock() {
    const M = MODES[session.mode];
    const { groups, idx } = unlock;
    const g = groups[idx];
    const d = g.drawer;
    setScreen('unlock', header(`${M.label}: drawer ${idx + 1} of ${groups.length}`, memberRight()) + `
    <main class="unlock mode-${M.cls}">
      <div class="drawer-visual">
        <div class="dv-label">Drawer</div>
        <div class="dv-num display">${d ? d.number : '?'}</div>
        <div class="dv-name">${esc(d?.name || 'Unassigned')}</div>
        <div class="dv-status pending" id="lock-status">${icon('lock', 16)} Unlocking…</div>
        ${ecg('dv-ecg')}
      </div>
      <div class="unlock-body">
        <div class="progress">${groups.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
        <div class="instruction">Open drawer ${d ? d.number : ''}, ${M.verb.toLowerCase()} these items, then close it.</div>
        <ul class="lines">${g.lines.map((l) => `<li><b>${l.qty}×</b><span>${esc(l.item.name)}<small>${
          session.mode === 'REMOVE' ? `${l.item.qty - l.qty} will be left` : `${l.item.qty + l.qty} after this`}</small></span></li>`).join('')}</ul>
        <div class="unlock-actions">
          <button class="btn ghost big" data-act="drawer-skip">Skip drawer</button>
          <button class="btn ${M.cls} big" data-act="drawer-done">${icon('check', 20)} Done, drawer closed</button>
        </div>
      </div>
    </main>`);
    const token = unlock;
    Hardware.unlockDrawer(d?.number).then((r) => {
      const el = $('#lock-status');
      if (!el || unlock !== token || unlock.idx !== idx) return;
      el.className = `dv-status ${r.ok ? 'open' : 'err'}`;
      el.innerHTML = r.ok ? `${icon('unlock', 16)} Unlocked${r.simulated ? ' (demo)' : ''}` : `${icon('alert', 16)} ${esc(r.message)}`;
    });
  }

  function finishDrawer(skip) {
    const g = unlock.groups[unlock.idx];
    if (skip) unlock.skipped.push(...g.lines);
    else for (const l of g.lines) unlock.done.push(Store.transact(session.member, session.mode, l.item, l.qty, session.reason));
    if (g.drawer) Hardware.lockDrawer(g.drawer.number);
    unlock.idx += 1;
    if (unlock.idx < unlock.groups.length) renderUnlock();
    else renderDone();
  }

  function renderDone() {
    const M = MODES[session.mode];
    const { done, skipped } = unlock;
    unlock = null;
    const total = done.reduce((a, e) => a + e.qty, 0);
    setScreen('done', header('Complete', memberRight()) + `
    <main class="done">
      <div class="done-check ${done.length ? '' : 'warn'}">${icon(done.length ? 'check' : 'alert', 60)}</div>
      <div class="done-body">
        <h2 class="display">${done.length ? `${M.past} ${plural(total, 'item')}` : 'Nothing was recorded'}</h2>
        <ul class="done-list">${done.map((e) => `<li><b>${e.qty}×</b> ${esc(e.itemName)} <span class="muted">· Drawer ${e.drawer} · ${e.qtyAfter} now in drawer</span></li>`).join('')}</ul>
        ${skipped.length ? `<div class="muted skipped">Skipped: ${skipped.map((l) => esc(l.item.name)).join(', ')}</div>` : ''}
        <div class="sync-note">${icon('cloud', 16)} ${Sync.configured() ? 'Saved. Sending to Google Sheets.' : 'Saved on this locker. Google Sheets is not connected yet.'}</div>
        <div class="done-actions">
          <button class="btn ghost big" data-act="menu">Another transaction</button>
          <button class="btn primary big" data-act="logout">Log out</button>
        </div>
      </div>
    </main>`);
  }

  // ---------- modals & forms ----------
  function openModal(html, handlers = {}) {
    Keyboard.hide();
    modalRoot.innerHTML = html;
    modal = handlers;
  }
  function closeModal() {
    Keyboard.hide();
    modalRoot.innerHTML = '';
    modal = null;
  }

  function confirmBox(message, { ok = 'OK', danger = false } = {}) {
    return new Promise((resolve) => {
      openModal(`<div class="modal sm">
        <div class="modal-body"><p class="confirm-msg">${esc(message)}</p></div>
        <div class="modal-foot"><span class="spacer"></span>
          <button class="btn ghost" data-act="modal-close">Cancel</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" data-act="modal-ok">${esc(ok)}</button></div>
      </div>`, { ok() { closeModal(); resolve(true); }, cancel() { resolve(false); } });
    });
  }

  function fieldHtml(f) {
    const cls = `field${f.wide ? ' wide' : ''}`;
    const v = f.value ?? '';
    const lbl = `<span>${esc(f.label)}</span>`;
    switch (f.type) {
      case 'select':
        return `<label class="${cls}">${lbl}<select name="${f.key}">${f.options.map((o) =>
          `<option value="${esc(o.value)}"${String(o.value) === String(v) ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>`;
      case 'check':
        return `<label class="check${f.wide ? ' wide' : ''}"><input type="checkbox" name="${f.key}"${v ? ' checked' : ''}><span>${esc(f.label)}</span></label>`;
      case 'color':
        return `<div class="${cls}">${lbl}<input type="hidden" name="${f.key}" value="${esc(v)}"><div class="swatches">${COLORS.map((c) =>
          `<button type="button" class="swatch${c === v ? ' on' : ''}" style="background:${c}" data-act="swatch" data-color="${c}" aria-label="${c}"></button>`).join('')}</div></div>`;
      case 'num':
      case 'pin':
        return `<label class="${cls}">${lbl}<input type="text" inputmode="numeric" data-osk="num" name="${f.key}" value="${esc(v)}" maxlength="${f.max || 6}" autocomplete="off"></label>`;
      case 'section':
        return `<div class="section-title wide">${esc(f.label)}</div>`;
      default:
        return `<label class="${cls}">${lbl}<input type="text" name="${f.key}" value="${esc(v)}" placeholder="${esc(f.placeholder || '')}" maxlength="${f.max || 80}" autocomplete="off" spellcheck="false"></label>`;
    }
  }

  function readFields(form, fields) {
    const out = {};
    for (const f of fields) {
      const el = form.elements[f.key];
      if (!el) continue;
      if (f.type === 'check') out[f.key] = el.checked;
      else if (f.type === 'num') out[f.key] = /^\d+$/.test(el.value.trim()) ? Number(el.value.trim()) : NaN;
      else out[f.key] = el.value.trim();
    }
    return out;
  }

  function formModal({ title, fields, onSave, onDelete }) {
    openModal(`<div class="modal">
      <div class="modal-head"><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-act="modal-close" aria-label="Close">✕</button></div>
      <form class="modal-body form scroll" id="mform" autocomplete="off">${fields.map(fieldHtml).join('')}</form>
      <div class="modal-foot">
        ${onDelete ? '<button type="button" class="btn danger ghost" data-act="modal-delete">Delete</button>' : ''}
        <div class="form-err" id="form-err"></div>
        <button type="button" class="btn ghost" data-act="modal-close">Cancel</button>
        <button type="button" class="btn primary" data-act="modal-save">Save</button>
      </div>
    </div>`, {
      save() {
        const err = onSave(readFields($('#mform'), fields));
        if (err) $('#form-err').textContent = err;
        else closeModal();
      },
      del: onDelete,
    });
  }

  // ---------- admin ----------
  const TABS = [['inventory', 'Inventory'], ['drawers', 'Drawers'], ['categories', 'Categories'],
    ['members', 'Members'], ['activity', 'Activity'], ['settings', 'Settings']];

  function openAdmin() {
    session = null;
    admin = true;
    idle = 0;
    adminTab = 'inventory';
    renderAdmin();
    toast('Admin mode', 'ok');
  }

  function renderAdmin(keepScroll) {
    const prev = keepScroll ? ($('#admin-body')?.scrollTop || 0) : 0;
    const s = st();
    const low = s.items.filter(isLow).length;
    const pend = Sync.configured() ? Sync.pending().length : 0;
    const counts = { inventory: low ? `<em class="nb warn">${low}</em>` : '', activity: pend ? `<em class="nb">${pend}</em>` : '' };
    setScreen('admin', header(`${icon('lock', 17)} Admin`, `${timerEl()}<button class="btn primary sm" data-act="admin-exit">Exit admin</button>`) + `
    <div class="subnav"><nav class="tabs">${TABS.map(([k, l]) => `<button class="tab ${adminTab === k ? 'on' : ''}" data-act="admin-tab" data-tab="${k}">${l}${counts[k] || ''}</button>`).join('')}</nav></div>
    <main class="admin">
      <section class="admin-body kb-pad" id="admin-body">${ADMIN[adminTab]()}</section>
    </main>`);
    $('#admin-body').scrollTop = prev;
  }

  const ADMIN = {
    inventory() {
      const s = st();
      const items = [...s.items].sort((a, b) => drawerNum(a) - drawerNum(b) || a.name.localeCompare(b.name));
      return `<div class="tab-head"><h2>Inventory</h2><span class="muted">${plural(items.length, 'item')} · ${s.items.filter(isLow).length} low</span>
          <button class="btn primary sm" data-act="item-edit">+ Add item</button></div>
        ${items.length ? `<table class="tbl"><thead><tr><th>Item</th><th>Category</th><th>Drawer</th><th class="num">Qty</th><th class="num">Par</th><th></th></tr></thead><tbody>
        ${items.map((it) => {
          const c = catOf(it), d = drawerOf(it);
          return `<tr class="${isLow(it) ? 'low' : ''}">
            <td><b>${esc(it.name)}</b></td>
            <td><span class="dot" style="background:${c?.color || '#64748b'}"></span> ${esc(c?.name || '—')}</td>
            <td>${d ? `D${d.number}` : '—'}</td>
            <td class="num qtycell">${it.qty}</td><td class="num muted">${it.par}</td>
            <td class="num"><button class="btn ghost sm" data-act="item-edit" data-id="${it.id}">Edit</button></td></tr>`;
        }).join('')}</tbody></table>` : '<div class="empty">No items yet. Add a drawer and a category, then add items.</div>'}`;
    },

    drawers() {
      const s = st();
      const list = [...s.drawers].sort((a, b) => a.number - b.number);
      return `<div class="tab-head"><h2>Drawers</h2><span class="muted">${plural(list.length, 'drawer')}</span>
          <button class="btn primary sm" data-act="drawer-edit">+ Add drawer</button></div>
        <div class="cards">${list.map((d) => {
          const n = s.items.filter((it) => it.drawerId === d.id).length;
          return `<div class="card drawer-card">
            <div class="dc-num">${d.number}</div>
            <div class="dc-info"><b>${esc(d.name)}</b><small>${plural(n, 'item')}</small></div>
            <div class="dc-actions">
              <button class="btn ghost sm" data-act="drawer-test" data-id="${d.id}">${icon('unlock', 16)} Test</button>
              <button class="btn ghost sm" data-act="drawer-edit" data-id="${d.id}">Edit</button>
            </div></div>`;
        }).join('') || '<div class="empty">No drawers yet.</div>'}</div>`;
    },

    categories() {
      const s = st();
      return `<div class="tab-head"><h2>Item categories</h2><span class="muted">${plural(s.categories.length, 'category').replace('categorys', 'categories')}</span>
          <button class="btn primary sm" data-act="cat-edit">+ Add category</button></div>
        <div class="cards">${s.categories.map((c) => {
          const n = s.items.filter((it) => it.categoryId === c.id).length;
          return `<div class="card cat-card">
            <span class="swatch-lg" style="background:${c.color}"></span>
            <div class="dc-info"><b>${esc(c.name)}</b><small>${plural(n, 'item')}</small></div>
            <button class="btn ghost sm" data-act="cat-edit" data-id="${c.id}">Edit</button></div>`;
        }).join('') || '<div class="empty">No categories yet.</div>'}</div>`;
    },

    members() {
      const s = st();
      const list = [...s.members].sort((a, b) => a.name.localeCompare(b.name));
      return `<div class="tab-head"><h2>Members</h2><span class="muted">${list.filter((m) => m.active).length} active</span>
          <button class="btn primary sm" data-act="member-edit">+ Add member</button></div>
        <table class="tbl"><thead><tr><th>Name</th><th>PIN</th><th>Status</th><th>Last activity</th><th></th></tr></thead><tbody>
        ${list.map((m) => {
          const last = [...st().log].reverse().find((e) => e.memberId === m.id);
          return `<tr class="${m.active ? '' : 'inactive'}"><td><b>${esc(m.name)}</b></td><td class="muted">${'•'.repeat(m.pin.length)}</td>
            <td>${m.active ? '<span class="pill green">Active</span>' : '<span class="pill">Inactive</span>'}</td>
            <td class="muted">${last ? esc(shortTime(last.ts)) : '—'}</td>
            <td class="num"><button class="btn ghost sm" data-act="member-edit" data-id="${m.id}">Edit</button></td></tr>`;
        }).join('')}</tbody></table>`;
    },

    activity() {
      const s = st();
      const rows = s.log.slice(-150).reverse();
      const conf = Sync.configured();
      return `<div class="tab-head"><h2>Activity</h2>
          <button class="btn ghost sm" data-act="sync-now" ${conf ? '' : 'disabled'}>${icon('cloud', 16)} Sync now</button>
          <button class="btn ghost sm" data-act="export-csv">Export CSV</button></div>
        <div class="sync-banner ${conf ? '' : 'off'}">${icon('cloud', 16)} ${esc(Sync.statusText())}${conf ? '' : '. Add the web app URL under Settings.'}</div>
        ${rows.length ? `<table class="tbl log"><thead><tr><th>Time</th><th>Member</th><th>Action</th><th>Item</th><th class="num">Qty</th><th class="num">Left</th><th></th></tr></thead><tbody>
        ${rows.map((e) => `<tr>
          <td class="muted nowrap">${esc(shortTime(e.ts))}</td>
          <td>${esc(e.memberName)}</td>
          <td><span class="pill ${{ REMOVE: 'remove', RESTOCK: 'restock' }[e.action] || ''}">${esc(e.action)}</span></td>
          <td>${esc(e.itemName)}<small>D${esc(e.drawer)}${e.reason ? ` · ${esc(e.reason)}` : ''}</small></td>
          <td class="num"><b>${e.action === 'ADJUST' && e.qty > 0 ? '+' : ''}${e.qty}</b></td>
          <td class="num muted">${e.qtyAfter}</td>
          <td class="num" title="${e.synced ? 'Synced' : 'Waiting to sync'}">${e.synced ? `<span class="ok-ic">${icon('check', 16)}</span>` : `<span class="muted">${icon('clock', 16)}</span>`}</td>
        </tr>`).join('')}</tbody></table>` : '<div class="empty">No activity yet.</div>'}`;
    },

    settings() {
      return `<div class="tab-head"><h2>Settings</h2></div>
        <form class="form" id="settings-form" autocomplete="off">${SETTINGS_FIELDS().map(fieldHtml).join('')}
          <div class="wide row-end"><button type="button" class="btn primary" data-act="settings-save">Save settings</button></div>
        </form>
        <div class="danger-zone">
          <h3>Demo data</h3>
          <p class="muted">This demo keeps its data in this browser. Reset it to start over with the sample fire/EMS gear.</p>
          <button class="btn danger ghost sm" data-act="clear-log">Clear activity log</button>
          <button class="btn danger sm" data-act="reset-demo">Reset to demo data</button>
        </div>`;
    },
  };

  const SETTINGS_FIELDS = () => {
    const s = st().settings;
    return [
      { key: 'orgName', label: 'Organization', value: s.orgName, max: 40 },
      { key: 'stationName', label: 'Locker name', value: s.stationName, max: 40 },
      { key: 'orgTagline', label: 'Tagline (home screen)', value: s.orgTagline, wide: true, max: 60 },
      { key: 'adminPin', label: 'Admin PIN (4–6 digits)', type: 'pin', value: s.adminPin },
      { key: 'autoLogoutSec', label: 'Auto-logout (seconds)', type: 'num', value: s.autoLogoutSec, max: 3 },
      { type: 'section', label: 'Google Sheets (for the ETCO)' },
      { key: 'sheetsUrl', label: 'Apps Script web app URL', value: s.sheetsUrl, wide: true, max: 300, placeholder: 'https://script.google.com/macros/s/…/exec' },
      { key: 'syncToken', label: 'Sync token (optional)', value: s.syncToken, max: 60 },
      { key: 'lockUrl', label: 'Lock controller URL', value: s.lockUrl, max: 120, placeholder: 'blank = demo, no locks' },
      { key: 'osk', label: 'Show on-screen keyboard', type: 'check', value: s.osk, wide: true },
    ];
  };

  // --- admin editors ---
  function editItem(id) {
    const s = st();
    const it = id ? byId(s.items, id) : null;
    if (!s.drawers.length || !s.categories.length) return toast('Add a drawer and a category first', 'err');
    formModal({
      title: it ? 'Edit item' : 'Add item',
      fields: [
        { key: 'name', label: 'Item name', value: it?.name || '', wide: true },
        { key: 'categoryId', label: 'Category', type: 'select', value: it?.categoryId || s.categories[0].id,
          options: s.categories.map((c) => ({ value: c.id, label: c.name })) },
        { key: 'drawerId', label: 'Drawer', type: 'select', value: it?.drawerId || s.drawers[0].id,
          options: [...s.drawers].sort((a, b) => a.number - b.number).map((d) => ({ value: d.id, label: `${d.number}: ${d.name}` })) },
        { key: 'qty', label: 'Quantity in drawer', type: 'num', value: it ? it.qty : 0, max: 4 },
        { key: 'par', label: 'Low-stock alert at', type: 'num', value: it ? it.par : 1, max: 4 },
        { key: 'unit', label: 'Unit (each, pair, box…)', value: it?.unit || 'each', max: 12 },
      ],
      onSave(v) {
        if (!v.name) return 'Enter an item name.';
        if (Number.isNaN(v.qty) || Number.isNaN(v.par)) return 'Quantity and low-stock level must be whole numbers.';
        if (s.items.some((x) => x !== it && x.name.toLowerCase() === v.name.toLowerCase())) return 'An item with that name already exists.';
        const data = { name: v.name, categoryId: v.categoryId, drawerId: v.drawerId, par: v.par, unit: v.unit || 'each' };
        if (it) {
          const old = it.qty;
          Object.assign(it, data, { qty: v.qty });
          if (old !== v.qty) Store.adjust(it, old, v.qty);
        } else {
          const n = { id: Store.uid('itm'), ...data, qty: v.qty };
          s.items.push(n);
          if (v.qty) Store.adjust(n, 0, v.qty);
        }
        Store.save();
        renderAdmin(true);
        toast(it ? 'Item updated' : 'Item added', 'ok');
      },
      onDelete: it && (async () => {
        if (!(await confirmBox(`Delete "${it.name}"? Its history stays in the activity log.`, { ok: 'Delete', danger: true }))) return;
        s.items = s.items.filter((x) => x !== it);
        Store.save();
        renderAdmin(true);
        toast('Item deleted');
      }),
    });
  }

  function editDrawer(id) {
    const s = st();
    const d = id ? byId(s.drawers, id) : null;
    const nextNum = s.drawers.reduce((m, x) => Math.max(m, x.number), 0) + 1;
    formModal({
      title: d ? `Edit drawer ${d.number}` : 'Add drawer',
      fields: [
        { key: 'number', label: 'Drawer number', type: 'num', value: d ? d.number : nextNum, max: 2 },
        { key: 'name', label: 'Label', value: d?.name || '', placeholder: 'e.g. Hand Tools' },
      ],
      onSave(v) {
        if (Number.isNaN(v.number) || v.number < 1) return 'Drawer number must be 1 or more.';
        if (s.drawers.some((x) => x !== d && x.number === v.number)) return `Drawer ${v.number} already exists.`;
        if (!v.name) return 'Enter a label for the drawer.';
        if (d) Object.assign(d, v);
        else s.drawers.push({ id: Store.uid('drw'), ...v });
        Store.save();
        renderAdmin(true);
        toast(d ? 'Drawer updated' : `Drawer ${v.number} added`, 'ok');
      },
      onDelete: d && (async () => {
        const n = s.items.filter((it) => it.drawerId === d.id).length;
        if (n) { closeModal(); return toast(`Move or delete the ${plural(n, 'item')} in drawer ${d.number} first`, 'err'); }
        if (!(await confirmBox(`Delete drawer ${d.number} (${d.name})?`, { ok: 'Delete', danger: true }))) return;
        s.drawers = s.drawers.filter((x) => x !== d);
        Store.save();
        renderAdmin(true);
        toast('Drawer deleted');
      }),
    });
  }

  function editCategory(id) {
    const s = st();
    const c = id ? byId(s.categories, id) : null;
    formModal({
      title: c ? 'Edit category' : 'Add category',
      fields: [
        { key: 'name', label: 'Category name', value: c?.name || '', wide: true, max: 40 },
        { key: 'color', label: 'Color', type: 'color', value: c?.color || COLORS[s.categories.length % COLORS.length], wide: true },
      ],
      onSave(v) {
        if (!v.name) return 'Enter a category name.';
        if (s.categories.some((x) => x !== c && x.name.toLowerCase() === v.name.toLowerCase())) return 'That category already exists.';
        if (c) Object.assign(c, v);
        else s.categories.push({ id: Store.uid('cat'), ...v });
        Store.save();
        renderAdmin(true);
        toast(c ? 'Category updated' : 'Category added', 'ok');
      },
      onDelete: c && (async () => {
        const n = s.items.filter((it) => it.categoryId === c.id).length;
        if (n) { closeModal(); return toast(`${plural(n, 'item')} still use "${c.name}". Change them first.`, 'err'); }
        if (!(await confirmBox(`Delete category "${c.name}"?`, { ok: 'Delete', danger: true }))) return;
        s.categories = s.categories.filter((x) => x !== c);
        Store.save();
        renderAdmin(true);
        toast('Category deleted');
      }),
    });
  }

  function editMember(id) {
    const s = st();
    const m = id ? byId(s.members, id) : null;
    formModal({
      title: m ? 'Edit member' : 'Add member',
      fields: [
        { key: 'name', label: 'Full name', value: m?.name || '', wide: true, max: 40 },
        { key: 'pin', label: 'PIN (4–6 digits)', type: 'pin', value: m?.pin || '' },
        { key: 'active', label: 'Active: can log in', type: 'check', value: m ? m.active : true },
      ],
      onSave(v) {
        if (!v.name) return 'Enter a name.';
        if (!/^\d{4,6}$/.test(v.pin)) return 'PIN must be 4 to 6 digits.';
        if (v.pin === s.settings.adminPin) return 'That PIN is the admin PIN. Choose another.';
        if (s.members.some((x) => x !== m && x.pin === v.pin)) return 'Another member already uses that PIN.';
        if (m) Object.assign(m, v);
        else s.members.push({ id: Store.uid('mbr'), ...v });
        Store.save();
        renderAdmin(true);
        toast(m ? 'Member updated' : 'Member added', 'ok');
      },
      onDelete: m && (async () => {
        if (!(await confirmBox(`Remove ${m.name}? Their history stays in the activity log.`, { ok: 'Remove', danger: true }))) return;
        s.members = s.members.filter((x) => x !== m);
        Store.save();
        renderAdmin(true);
        toast('Member removed');
      }),
    });
  }

  function saveSettings() {
    const s = st();
    const fields = SETTINGS_FIELDS();
    const v = readFields($('#settings-form'), fields);
    let err = '';
    if (!/^\d{4,6}$/.test(v.adminPin)) err = 'Admin PIN must be 4 to 6 digits.';
    else if (s.members.some((m) => m.pin === v.adminPin)) err = 'A member already uses that PIN.';
    else if (Number.isNaN(v.autoLogoutSec) || v.autoLogoutSec < 15 || v.autoLogoutSec > 600) err = 'Auto-logout must be 15 to 600 seconds.';
    else if (v.sheetsUrl && !/^https:\/\//.test(v.sheetsUrl)) err = 'The web app URL must start with https://';
    else if (v.lockUrl && !/^https?:\/\//.test(v.lockUrl)) err = 'The lock controller URL must start with http://';
    if (err) return toast(err, 'err');
    Object.assign(s.settings, v, {
      stationName: v.stationName || DEFAULT_SETTINGS.stationName,
      orgName: v.orgName || DEFAULT_SETTINGS.orgName,
    });
    Store.save();
    syncPreviewBar();
    renderAdmin(true);
    toast('Settings saved', 'ok');
    if (Sync.configured()) Sync.soon();
  }

  function exportCsv() {
    const cols = [['ts', 'Timestamp'], ['station', 'Locker'], ['memberName', 'Member'], ['action', 'Action'], ['itemName', 'Item'],
      ['category', 'Category'], ['drawer', 'Drawer #'], ['drawerName', 'Drawer'], ['qty', 'Qty'], ['qtyAfter', 'Qty after'],
      ['reason', 'Reason'], ['id', 'Transaction ID']];
    const cell = (v) => { const t = String(v ?? ''); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const csv = [cols.map((c) => c[1]).join(',')].concat(st().log.map((e) => cols.map(([k]) => cell(e[k])).join(','))).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `locker-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('CSV exported', 'ok');
  }

  // ---------- actions (event delegation) ----------
  const ACTIONS = {
    'pin-key': (d) => { if (pinBuf.length < 6) { pinBuf += d.k; $('#pin-msg').textContent = ''; updateDots(); } },
    'pin-back': () => { pinBuf = pinBuf.slice(0, -1); updateDots(); },
    'pin-clear': () => { pinBuf = ''; updateDots(); $('#pin-msg').textContent = ''; },
    'pin-enter': pinEnter,
    'pin-mode': () => { pinMode = pinMode === 'admin' ? 'member' : 'admin'; pinBuf = ''; renderPinpad(); },
    logout: () => logout(),
    menu: () => renderMenu(),
    mode: (d) => renderSelect(d.mode),
    cat: (d) => { session.cat = d.id; session.search = ''; $('#search').value = ''; renderItemList(); },
    'add-item': (d) => addToCart(d.id, 1),
    'cart-inc': (d) => addToCart(d.id, 1),
    'cart-dec': (d) => addToCart(d.id, -1),
    reason: (d) => { session.reason = session.reason === d.r ? null : d.r; renderCart(); },
    'start-unlock': startUnlock,
    'drawer-done': (d, el) => { el.disabled = true; finishDrawer(false); },
    'drawer-skip': async () => {
      const g = unlock.groups[unlock.idx];
      if (await confirmBox(`Skip drawer ${g.drawer?.number ?? ''}? Nothing from this drawer will be recorded.`, { ok: 'Skip drawer' })) finishDrawer(true);
    },
    'admin-tab': (d) => { adminTab = d.tab; renderAdmin(); },
    'admin-exit': () => logout('Admin mode closed'),
    'item-edit': (d) => editItem(d.id),
    'drawer-edit': (d) => editDrawer(d.id),
    'cat-edit': (d) => editCategory(d.id),
    'member-edit': (d) => editMember(d.id),
    'drawer-test': async (d) => {
      const dr = byId(st().drawers, d.id);
      const r = await Hardware.unlockDrawer(dr.number);
      toast(r.ok ? `Drawer ${dr.number} unlocked${r.simulated ? ' (demo, no lock connected)' : ''}` : r.message, r.ok ? 'ok' : 'err');
    },
    swatch: (d, el) => {
      const f = el.closest('.field');
      f.querySelector('input').value = d.color;
      f.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('on', s === el));
    },
    'sync-now': async () => { toast('Syncing…'); const r = await Sync.flush(); toast(r.state === 'ok' ? 'Synced to Google Sheets' : `Sync failed: ${r.error}`, r.state === 'ok' ? 'ok' : 'err'); },
    'export-csv': exportCsv,
    'settings-save': saveSettings,
    'clear-log': async () => {
      if (!(await confirmBox('Clear the whole activity log on this locker? Rows already sent to Google Sheets stay there.', { ok: 'Clear log', danger: true }))) return;
      st().log = [];
      Store.save();
      renderAdmin();
      toast('Activity log cleared');
    },
    'reset-demo': async () => {
      if (!(await confirmBox('Reset everything to the demo data? Your drawers, items, members and log will be replaced.', { ok: 'Reset', danger: true }))) return;
      Store.reset();
      syncPreviewBar();
      logout('Demo data restored');
    },
    'modal-close': () => { const h = modal; closeModal(); h?.cancel?.(); },
    'modal-ok': () => modal?.ok?.(),
    'modal-save': () => modal?.save?.(),
    'modal-delete': () => modal?.del?.(),
  };

  device.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled || !device.contains(el)) return;
    const fn = ACTIONS[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
  });
  device.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'mform') modal?.save?.();
    if (e.target.id === 'settings-form') saveSettings();
  });

  // Physical keyboard (handy on a Mac; harmless on the Pi).
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal) { ACTIONS['modal-close'](); return; }
    if (screen !== 'home' || modal) return;
    if (/^\d$/.test(e.key)) ACTIONS['pin-key']({ k: e.key });
    else if (e.key === 'Backspace') ACTIONS['pin-back']();
    else if (e.key === 'Enter') pinEnter();
  });

  // ---------- timers ----------
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, () => { idle = 0; }, true));

  function tick() {
    const c = $('#clock');
    if (c) { c.textContent = clockText(); $('#date').textContent = dateText(); }
    if (!session && !admin) return;
    if (screen === 'unlock') idle = 0; else idle += 1;
    const left = st().settings.autoLogoutSec - idle;
    const t = $('#idle');
    if (t) {
      t.innerHTML = screen === 'unlock' ? '' : `${icon('clock', 15)} ${left}s`;
      t.classList.toggle('warn', left <= 10);
    }
    if (left <= 0) logout('Logged out after inactivity');
  }

  document.addEventListener('sync-change', () => {
    const el = $('#sync-status');
    if (el) el.textContent = Sync.statusText();
    if (screen === 'admin' && adminTab === 'activity' && !modal) renderAdmin(true);
  });

  // ---------- preview chrome (Mac) & scaling ----------
  function syncPreviewBar() {
    const b = $('#pb-osk');
    if (b) b.textContent = `On-screen keyboard: ${st().settings.osk ? 'on' : 'off'}`;
  }

  function fit() {
    const kiosk = document.body.classList.contains('kiosk');
    const bar = kiosk ? 0 : ($('#preview-bar')?.offsetHeight || 0);
    const pad = kiosk ? 0 : 56;
    let s = Math.min((innerWidth - pad) / 800, (innerHeight - bar - pad) / 480);
    if (!kiosk) s = Math.min(s, 1);
    s = Math.max(s, 0.3);
    device.style.transform = `scale(${s})`;
    window.__deviceScale = s;
  }

  const params = new URLSearchParams(location.search);
  if (params.has('kiosk')) document.body.classList.add('kiosk');
  if (params.has('hidecursor')) document.body.classList.add('nocursor');

  Store.load();
  $('#pb-osk')?.addEventListener('click', () => { st().settings.osk = !st().settings.osk; Store.save(); syncPreviewBar(); Keyboard.hide(); });
  $('#pb-reset')?.addEventListener('click', () => ACTIONS['reset-demo']());
  syncPreviewBar();
  fit();
  addEventListener('resize', fit);
  renderHome();
  const probe = new Image();
  probe.onload = () => { logoOk = true; if (screen === 'home') renderHome(); };
  probe.src = 'img/logo.png';
  setInterval(tick, 1000);
  if (Sync.pending().length) Sync.soon();
})();
