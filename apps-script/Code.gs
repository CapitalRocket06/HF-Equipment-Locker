/**
 * HF Equipment Locker → Google Sheets receiver.
 *
 * Paste this into Extensions → Apps Script of the Google Sheet the ETCO will use,
 * then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone).
 * Put the /exec URL into the locker under Admin → Settings → Apps Script web app URL.
 *
 * Optional: set a Script Property SYNC_TOKEN (Project Settings → Script properties)
 * and the same value in the locker's "Sync token" field; requests without it are refused.
 *
 * The locker POSTs { token, station, transactions: [...], inventory: [...] }.
 * - Transactions are appended to the "Transactions" tab. Rows whose Transaction ID is
 *   already there are skipped, so retries never duplicate.
 * - The "Inventory" tab is replaced with the locker's current stock levels.
 */

const TX_SHEET = 'Transactions';
const INV_SHEET = 'Inventory';

const TX_COLUMNS = [
  ['ts', 'Timestamp'], ['station', 'Locker'], ['memberName', 'Member'], ['action', 'Action'],
  ['itemName', 'Item'], ['category', 'Category'], ['drawer', 'Drawer #'], ['drawerName', 'Drawer'],
  ['qty', 'Qty'], ['qtyAfter', 'Qty after'], ['reason', 'Reason'], ['id', 'Transaction ID'],
];

const INV_COLUMNS = [
  ['drawer', 'Drawer #'], ['drawerName', 'Drawer'], ['itemName', 'Item'], ['category', 'Category'],
  ['qty', 'On hand'], ['par', 'Low-stock level'], ['unit', 'Unit'], ['status', 'Status'],
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const data = JSON.parse(e.postData.contents);
    const token = PropertiesService.getScriptProperties().getProperty('SYNC_TOKEN');
    if (token && data.token !== token) return json_({ ok: false, error: 'bad sync token' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let added = 0;

    if (Array.isArray(data.transactions) && data.transactions.length) {
      const sh = sheet_(ss, TX_SHEET, TX_COLUMNS);
      const idCol = TX_COLUMNS.length;
      const last = sh.getLastRow();
      const seen = new Set(last > 1 ? sh.getRange(2, idCol, last - 1, 1).getValues().map((r) => String(r[0])) : []);
      const rows = data.transactions
        .filter((t) => t && t.id && !seen.has(String(t.id)))
        .map((t) => TX_COLUMNS.map(([k]) => (k === 'ts' ? new Date(t.ts) : (t[k] ?? ''))));
      if (rows.length) sh.getRange(last + 1, 1, rows.length, TX_COLUMNS.length).setValues(rows);
      added = rows.length;
    }

    if (Array.isArray(data.inventory)) {
      const sh = sheet_(ss, INV_SHEET, INV_COLUMNS);
      const last = sh.getLastRow();
      if (last > 1) sh.getRange(2, 1, last - 1, INV_COLUMNS.length).clearContent().setBackground(null);
      const rows = data.inventory.map((r) => INV_COLUMNS.map(([k]) => r[k] ?? ''));
      if (rows.length) {
        sh.getRange(2, 1, rows.length, INV_COLUMNS.length).setValues(rows);
        rows.forEach((r, i) => {
          if (r[INV_COLUMNS.length - 1] === 'LOW') sh.getRange(i + 2, 1, 1, INV_COLUMNS.length).setBackground('#fde2e1');
        });
      }
      sh.getRange(1, INV_COLUMNS.length + 2).setValue('Updated ' + new Date().toLocaleString() + ' from ' + (data.station || 'locker'));
    }

    return json_({ ok: true, added: added });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** Visiting the URL in a browser just confirms the deployment works. */
function doGet() {
  return json_({ ok: true, service: 'HF Equipment Locker sync' });
}

function sheet_(ss, name, cols) {
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, cols.length).setValues([cols.map((c) => c[1])]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
