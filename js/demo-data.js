/* Default settings and the fire/EMS sample data the demo starts with. */
const DEFAULT_SETTINGS = {
  stationName: 'HF Equipment Locker',
  adminPin: '9999',
  autoLogoutSec: 60,
  sheetsUrl: '',   // Google Apps Script web app URL (see apps-script/Code.gs)
  syncToken: '',   // optional shared secret checked by the Apps Script
  lockUrl: '',     // drawer lock controller on the Pi, e.g. http://127.0.0.1:8765 (blank = simulated)
  osk: true,       // show the on-screen keyboard for text fields
};

const DemoData = {
  create() {
    const categories = [
      ['cat_hand', 'Hand Tools', '#a78bfa'],
      ['cat_batt', 'Batteries & Power', '#22c55e'],
      ['cat_ppe', 'PPE', '#ef4444'],
      ['cat_light', 'Lighting', '#facc15'],
      ['cat_radio', 'Radios & Comms', '#3b82f6'],
      ['cat_rescue', 'Rescue & Forcible Entry', '#f97316'],
    ].map(([id, name, color]) => ({ id, name, color }));

    const drawers = [
      ['drw_1', 1, 'Hand Tools'],
      ['drw_2', 2, 'Batteries & Chargers'],
      ['drw_3', 3, 'PPE'],
      ['drw_4', 4, 'Lighting'],
      ['drw_5', 5, 'Radios & Comms'],
      ['drw_6', 6, 'Rescue & Forcible Entry'],
    ].map(([id, number, name]) => ({ id, number, name }));

    // [id, name, category, drawer, qty, par, unit, returnable]
    const items = [
      ['itm_wrench', 'Adjustable Wrench 10"', 'cat_hand', 'drw_1', 4, 2, 'each', true],
      ['itm_screw', 'Screwdriver Set', 'cat_hand', 'drw_1', 3, 1, 'set', true],
      ['itm_knife', 'Utility Knife', 'cat_hand', 'drw_1', 6, 2, 'each', true],
      ['itm_hydrant', 'Hydrant Wrench', 'cat_hand', 'drw_1', 5, 2, 'each', true],
      ['itm_pliers', 'Lineman Pliers', 'cat_hand', 'drw_1', 4, 2, 'each', true],
      ['itm_aa', 'AA Batteries', 'cat_batt', 'drw_2', 44, 24, 'each', false],
      ['itm_aaa', 'AAA Batteries', 'cat_batt', 'drw_2', 8, 12, 'each', false],
      ['itm_9v', '9V Batteries', 'cat_batt', 'drw_2', 10, 4, 'each', false],
      ['itm_radbatt', 'Radio Battery Pack', 'cat_batt', 'drw_2', 8, 4, 'each', true],
      ['itm_charger', 'Flashlight Charger', 'cat_batt', 'drw_2', 3, 1, 'each', true],
      ['itm_nitrile', 'Nitrile Gloves (L)', 'cat_ppe', 'drw_3', 6, 3, 'box', false],
      ['itm_extgloves', 'Extrication Gloves', 'cat_ppe', 'drw_3', 8, 4, 'pair', false],
      ['itm_glasses', 'Safety Glasses', 'cat_ppe', 'drw_3', 12, 6, 'each', false],
      ['itm_n95', 'N95 Respirators', 'cat_ppe', 'drw_3', 30, 10, 'each', false],
      ['itm_ear', 'Ear Plugs', 'cat_ppe', 'drw_3', 30, 10, 'pair', false],
      ['itm_flash', 'Handheld Flashlight', 'cat_light', 'drw_4', 5, 3, 'each', true],
      ['itm_helmet', 'Helmet Light', 'cat_light', 'drw_4', 1, 2, 'each', true],
      ['itm_headlamp', 'Headlamp', 'cat_light', 'drw_4', 4, 2, 'each', true],
      ['itm_glow', 'Light Sticks', 'cat_light', 'drw_4', 24, 10, 'each', false],
      ['itm_radio', 'Portable Radio', 'cat_radio', 'drw_5', 3, 2, 'each', true],
      ['itm_mic', 'Lapel Speaker Mic', 'cat_radio', 'drw_5', 5, 2, 'each', true],
      ['itm_holster', 'Radio Holster', 'cat_radio', 'drw_5', 6, 2, 'each', true],
      ['itm_chock', 'Door Chocks', 'cat_rescue', 'drw_6', 12, 6, 'each', true],
      ['itm_webbing', 'Tubular Webbing 20 ft', 'cat_rescue', 'drw_6', 6, 3, 'each', true],
      ['itm_carabiner', 'Carabiners', 'cat_rescue', 'drw_6', 10, 6, 'each', true],
      ['itm_punch', 'Window Punch', 'cat_rescue', 'drw_6', 4, 2, 'each', true],
      ['itm_prybar', 'Pry Bar', 'cat_rescue', 'drw_6', 2, 1, 'each', true],
    ].map(([id, name, categoryId, drawerId, qty, par, unit, returnable]) =>
      ({ id, name, categoryId, drawerId, qty, par, unit, returnable }));

    const members = [
      ['mbr_1', 'Alex Rivera', '1234', true],
      ['mbr_2', 'Jordan Lee', '2468', true],
      ['mbr_3', 'Sam Patel', '1357', true],
      ['mbr_4', 'Casey Morgan', '1111', true],
      ['mbr_5', 'Taylor Brooks', '4321', false],
    ].map(([id, name, pin, active]) => ({ id, name, pin, active }));

    // A few past transactions so the activity log and "You have out" are not empty.
    // Marked as already synced so they never get sent to a real spreadsheet.
    const hour = 3600 * 1000, now = Date.now();
    const past = [
      [now - 50 * hour, 'mbr_2', 'REMOVE', 'itm_radio', 1, 3, 'Training'],
      [now - 26 * hour, 'mbr_3', 'RESTOCK', 'itm_n95', 10, 30, 'New delivery'],
      [now - 20 * hour, 'mbr_1', 'REMOVE', 'itm_flash', 1, 5, 'Call / Incident'],
      [now - 20 * hour, 'mbr_1', 'REMOVE', 'itm_aa', 4, 44, 'Call / Incident'],
      [now - 3 * hour, 'mbr_4', 'REMOVE', 'itm_webbing', 1, 6, 'Training'],
      [now - 1 * hour, 'mbr_4', 'RETURN', 'itm_webbing', 1, 6, 'Unused'],
    ];
    const log = past.map(([ts, memberId, action, itemId, qty, qtyAfter, reason], i) => {
      const m = members.find((x) => x.id === memberId);
      const it = items.find((x) => x.id === itemId);
      const d = drawers.find((x) => x.id === it.drawerId);
      const c = categories.find((x) => x.id === it.categoryId);
      return {
        id: 'tx_demo' + i, ts: new Date(ts).toISOString(), station: DEFAULT_SETTINGS.stationName,
        memberId, memberName: m.name, action, itemId, itemName: it.name, category: c.name,
        drawer: d.number, drawerName: d.name, qty, qtyAfter, reason, synced: true, demo: true,
      };
    });

    return { version: 1, settings: { ...DEFAULT_SETTINGS }, categories, drawers, items, members, log };
  },
};
