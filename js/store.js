/* Local data store. Everything lives in localStorage on the Pi; Sync pushes it to Google Sheets. */
const Store = (() => {
  const KEY = 'hf-equipment-locker/v1';
  const MAX_LOG = 5000;

  const api = {
    state: null,

    load() {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
      api.state = saved && saved.version === 1 ? saved : DemoData.create();
      api.state.settings = { ...DEFAULT_SETTINGS, ...api.state.settings };
      api.save();
    },

    save() {
      try { localStorage.setItem(KEY, JSON.stringify(api.state)); }
      catch (e) { /* storage unavailable (e.g. sandboxed preview): keep working in memory */ }
    },

    reset() {
      api.state = DemoData.create();
      api.save();
    },

    uid(prefix) {
      return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    },

    /** Append one row to the transaction log. */
    record({ member, action, item, qty, qtyAfter, reason }) {
      const s = api.state;
      const d = s.drawers.find((x) => x.id === item.drawerId);
      const c = s.categories.find((x) => x.id === item.categoryId);
      const entry = {
        id: api.uid('tx'),
        ts: new Date().toISOString(),
        station: s.settings.stationName,
        memberId: member ? member.id : 'admin',
        memberName: member ? member.name : 'Admin',
        action,
        itemId: item.id,
        itemName: item.name,
        category: c ? c.name : '',
        drawer: d ? d.number : '',
        drawerName: d ? d.name : '',
        qty,
        qtyAfter,
        reason: reason || '',
        synced: false,
      };
      s.log.push(entry);
      if (s.log.length > MAX_LOG) {
        // Drop the oldest rows that already reached the spreadsheet.
        let extra = s.log.length - MAX_LOG;
        s.log = s.log.filter((e) => !(extra > 0 && e.synced && extra--));
      }
      api.save();
      if (typeof Sync !== 'undefined') Sync.soon();
      return entry;
    },

    /** A member removes, returns or restocks an item. Updates the count and logs it. */
    transact(member, action, item, qty, reason) {
      if (action === 'REMOVE') qty = Math.min(qty, item.qty);
      item.qty = Math.max(0, item.qty + (action === 'REMOVE' ? -qty : qty));
      return api.record({ member, action, item, qty, qtyAfter: item.qty, reason });
    },

    /** Admin changed an item's count by hand. */
    adjust(item, oldQty, newQty) {
      return api.record({ member: null, action: 'ADJUST', item, qty: newQty - oldQty, qtyAfter: newQty, reason: 'Admin count' });
    },
  };
  return api;
})();
