# HF Equipment Locker

A touchscreen UI for a Raspberry Pi with a 7″ display, mounted on a toolbox. It works like a hospital Pyxis cabinet: members log in with a PIN, choose what they are taking out or restocking, and the screen tells them which drawer to open. Every transaction is logged, and the log can sync to a Google Sheet that the ETCO checks online.

Right now this is a **working demo**. It runs in any browser with sample fire/EMS gear. The drawer locks are simulated until the hardware is wired.

## Preview it on a Mac

1. Download this branch as a ZIP from GitHub (**Code → Download ZIP**) and unzip it.
2. Double-click `index.html`. It opens in Safari or Chrome. Nothing needs to be installed.

The page shows the 800 × 480 screen inside a bezel. At 100% zoom on a MacBook it is close to the real physical size of the 7″ display.

| Who | PIN |
|---|---|
| Members | `1234` (Alex), `2468` (Jordan), `1357` (Sam), `1111` (Casey) |
| Admin | `9999` (tap **Admin access** under the keypad first) |

You can type PINs on the Mac keyboard. **Reset demo** in the top bar restores the sample data. The demo saves its data in the browser, so changes survive a reload.

## What it does

**Members**
- Log in with a 4–6 digit PIN. They are logged out automatically after 60 seconds idle (adjustable).
- **Remove** or **Restock** items. Members filter by category or search, and set quantities with +/−.
- An optional quick reason: Training, Call / Incident, Maintenance, and so on.
- A Pyxis-style unlock step for each drawer: *"Drawer 3 is unlocked. Take 2 × N95 Respirators, then close it."* When several drawers are involved, the screen goes through them one at a time.
- The menu shows the member's recent activity.

**Admin** (separate PIN)
- **Inventory**: add and edit items with name, category, drawer, quantity, low-stock level and unit. Hand count changes are logged as `ADJUST`.
- **Drawers**: add, rename and renumber drawers, and send a **Test** unlock to each one.
- **Categories**: add item categories with a color.
- **Members**: add members, set PINs, and mark them active or inactive.
- **Activity**: the full transaction log with sync status, plus **Export CSV**.
- **Settings**: locker name, admin PIN, auto-logout, Google Sheets URL, lock controller URL, on-screen keyboard.

The Pi's browser has no touch keyboard, so the app includes its own on-screen keyboard for text fields.

## Look and branding

The UI follows the Harpur's Ferry website: white pages, navy text, steel-blue buttons, underlined tabs, and the ambulance's light-blue band and yellow heartbeat line as accents. Headlines use **Anton** and body text uses **Inter**. Both fonts are bundled in `fonts/` (SIL Open Font License), so they work on the Pi without internet.

- **Logo:** the header shows a stand-in Star of Life badge. To use the real logo, save it as `img/logo.png` next to `index.html`. A square PNG with a transparent background works best.
- **Names:** the organization name, tagline and locker name can be changed under **Admin → Settings**.

## Project layout

```
index.html            page shell (open this)
css/style.css         all styling, sized for 800×480
fonts/                Anton + Inter web fonts (OFL)
js/demo-data.js       default settings + sample drawers, items, members
js/store.js           local data store (localStorage) and transaction log
js/sync.js            Google Sheets sync with offline queue and retry
js/hardware.js        drawer lock calls (simulated unless a lock controller is set)
js/keyboard.js        on-screen keyboard
js/app.js             screens and interactions
apps-script/Code.gs   Google Apps Script that receives the data into a Sheet
pi/lock_server.py     small GPIO relay server for drawer locks (starting point)
```

## Connecting Google Sheets (for the ETCO)

1. Create a Google Sheet, for example "Equipment Locker Log", and share it with the ETCO.
2. In the Sheet, open **Extensions → Apps Script**. Replace the code with `apps-script/Code.gs` and save.
3. Optional: under **Project Settings → Script properties**, add `SYNC_TOKEN` with a secret value.
4. Click **Deploy → New deployment → Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then deploy and approve the permissions.
5. Copy the web app URL. It ends in `/exec`.
6. On the locker, go to **Admin → Settings**. Paste the URL, plus the token if you set one, and save. **Activity → Sync now** sends any waiting rows right away.

The Sheet gets two tabs:
- **Transactions**: one row per removal, restock or admin adjustment, with time, member, item, drawer, quantity, quantity after, and reason.
- **Inventory**: current stock for every item, replaced on each sync. Items below their low-stock level are highlighted.

Every transaction is saved on the Pi first. If the network is down, rows wait and are retried every minute. Each row carries an ID, so a retry never creates a duplicate.

> The sync code was tested against a local mock endpoint, not yet against a live Google account. Check that the first sync shows up in the Sheet.

## Running it on the Raspberry Pi

1. Copy this folder to the Pi, for example `/home/pi/HF-Equipment-Locker`.
2. Start Chromium full screen in kiosk mode. Use `chromium` or `chromium-browser`, depending on your OS version:

   ```bash
   chromium --kiosk --noerrdialogs --disable-infobars --overscroll-history-navigation=0 "file:///home/pi/HF-Equipment-Locker/index.html?kiosk&hidecursor"
   ```

   `?kiosk` hides the preview bar and scales the UI to fill the screen, so it also works on the 720 × 1280 Touch Display 2 rotated to landscape. `hidecursor` hides the mouse pointer.
3. To start the locker on boot, add that command to the desktop autostart. On Raspberry Pi OS Bookworm (labwc), add it to `~/.config/labwc/autostart`.

### Drawer locks

See [docs/shopping-list.md](docs/shopping-list.md) for the parts to buy, and [docs/build-guide.html](docs/build-guide.html) (open it in a browser) for step-by-step build drawings: lock mounting, wiring, software setup and a test checklist.

`pi/lock_server.py` is a small local server that pulses one relay channel per drawer. A common setup is a 12 V solenoid or cabinet lock per drawer on a relay board.

```bash
python3 pi/lock_server.py
```

Set the GPIO pin for each drawer in `DRAWER_PINS` near the top of the file. Then set **Admin → Settings → Lock controller URL** to `http://127.0.0.1:8765`. Use **Drawers → Test** to check each lock. Leave the URL blank to keep the simulated demo behavior.

> The lock server has been run in simulation mode but not on real relays yet. Check the relay board's active-high/active-low setting and the lock's power supply before connecting it.

## Possible next steps

- Drawer-closed sensors (reed switches), so the "Done" step advances automatically.
- Badge (RFID) login alongside PINs.
- Count-back verification on removal, like Pyxis "verify count".
- Email or text alerts to the ETCO for low stock.
