/*
 * Drawer locks.
 *
 * With no "Lock controller URL" in Settings, unlocking is simulated (demo mode).
 * On the Pi, run pi/lock_server.py and set the URL to http://127.0.0.1:8765 —
 * the UI then calls POST /unlock/<drawer> and POST /lock/<drawer>.
 */
const Hardware = (() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function call(action, drawer) {
    const base = (Store.state.settings.lockUrl || '').trim().replace(/\/+$/, '');
    if (!base) {
      await wait(400);
      console.info(`[demo] ${action} drawer ${drawer}`);
      return { ok: true, simulated: true };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    try {
      const res = await fetch(`${base}/${action}/${encodeURIComponent(drawer)}`, { method: 'POST', signal: ctrl.signal });
      const body = await res.json().catch(() => ({}));
      return res.ok ? { ok: true, ...body } : { ok: false, message: body.error || `Lock controller error ${res.status}` };
    } catch (e) {
      return { ok: false, message: 'Lock controller not responding' };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    unlockDrawer: (n) => call('unlock', n),
    lockDrawer: (n) => call('lock', n),
  };
})();
