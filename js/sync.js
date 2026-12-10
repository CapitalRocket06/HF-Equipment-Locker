/*
 * Google Sheets sync.
 *
 * Every transaction is saved locally first with synced:false. When a Sheets web app URL is set
 * (Admin → Settings), unsynced rows plus a current inventory snapshot are POSTed to the
 * Apps Script in apps-script/Code.gs. Rows carry an ID, so a retry never creates duplicates.
 * If the Pi is offline, rows wait and are retried every minute.
 */
const Sync = (() => {
  const BATCH = 200;
  let busy = false;
  let timer = null;
  let last = { state: 'idle' };

  const cfg = () => Store.state.settings;
  const configured = () => !!(cfg().sheetsUrl || '').trim();
  const pending = () => Store.state.log.filter((e) => !e.synced);
  const changed = () => document.dispatchEvent(new CustomEvent('sync-change'));

  function inventory() {
    const s = Store.state;
    return s.items.map((it) => {
      const d = s.drawers.find((x) => x.id === it.drawerId);
      const c = s.categories.find((x) => x.id === it.categoryId);
      return {
        drawer: d ? d.number : '', drawerName: d ? d.name : '', itemName: it.name,
        category: c ? c.name : '', qty: it.qty, par: it.par, unit: it.unit,
        status: it.qty <= it.par ? 'LOW' : 'OK',
      };
    }).sort((a, b) => (a.drawer - b.drawer) || a.itemName.localeCompare(b.itemName));
  }

  async function flush() {
    if (!configured() || busy) return last;
    busy = true;
    const batch = pending().slice(0, BATCH).map(({ synced, demo, ...row }) => row);
    try {
      const res = await fetch(cfg().sheetsUrl.trim(), {
        method: 'POST',
        // text/plain keeps this a "simple" request, which Apps Script web apps accept without a CORS preflight.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ token: cfg().syncToken || '', station: cfg().stationName, transactions: batch, inventory: inventory() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.ok === false) throw new Error(body.error || `HTTP ${res.status}`);
      const ids = new Set(batch.map((b) => b.id));
      Store.state.log.forEach((e) => { if (ids.has(e.id)) e.synced = true; });
      Store.save();
      last = { state: 'ok', at: new Date() };
    } catch (err) {
      last = { state: 'error', at: new Date(), error: err.message === 'Failed to fetch' ? 'offline' : err.message };
    } finally {
      busy = false;
      changed();
    }
    if (last.state === 'ok' && pending().length) return flush();
    return last;
  }

  function soon() {
    clearTimeout(timer);
    timer = setTimeout(flush, 1500);
  }

  setInterval(() => { if (pending().length) flush(); }, 60 * 1000);

  function statusText() {
    if (!configured()) return 'Google Sheets not connected';
    const n = pending().length;
    if (last.state === 'error') return `Sync failed (${last.error}), ${n} waiting`;
    if (n) return `${n} waiting to sync`;
    return last.at ? `Synced ${last.at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'Up to date';
  }

  return { flush, soon, pending, inventory, configured, statusText, get last() { return last; } };
})();
