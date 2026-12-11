# Shopping list: HF Equipment Locker

For the station's **Kobalt 5-drawer rolling tool cabinet** (stainless front, keyed central lock, on casters). For a different drawer count, change the quantities marked *per drawer*.

Step-by-step drawings for putting it all together are in [build-guide.html](build-guide.html).

Prices are rough US estimates to help with budgeting. Check current prices before buying.

## 1. Computer and screen

| Item | Qty | Approx. | Notes |
|---|---|---|---|
| Raspberry Pi 5, 4 GB | 1 | $60 | A Pi 4 (4 GB) also works. |
| Official Raspberry Pi 27 W USB-C power supply | 1 | $12 | Use the official one. Weak supplies cause random crashes. |
| Raspberry Pi Active Cooler (for Pi 5) | 1 | $5 | Keeps it from slowing down inside a closed case. |
| Raspberry Pi Touch Display 2, 7″ | 1 | $60 | Official touchscreen. Connects with the included ribbon cable. |
| Case or stand that holds the Touch Display 2 and the Pi | 1 | $20–35 | Confirm it says it fits **Touch Display 2**, not only the older 7″ display. |
| High-endurance microSD card, 32–64 GB | 1 | $12–18 | Buy an "Endurance" model, such as SanDisk High Endurance or Samsung PRO Endurance. These handle constant writes. |

## 2. Drawer locks

| Item | Qty | Approx. | Notes |
|---|---|---|---|
| 12 V DC electric cabinet / drawer lock, **fail-secure** | 5 *(per drawer)* | $10–20 each | "Fail-secure" means it stays **locked** without power, so a power cut keeps drawers shut. Pick one rated for short pulses. A **manual key override** is strongly recommended. |
| 8-channel relay module, opto-isolated, low-level trigger | 1 | $10–15 | 5 channels used, 3 spare. A 4-channel board is too small. Check that it works with **3.3 V** logic, which is what the Pi's pins output. |
| 1N4007 diodes (pack) | 1 pack | $5 | One across each lock to protect the relays from voltage spikes when a lock switches off. |
| 12 V DC power supply, 3–5 A | 1 | $15 | Powers the locks only, never the Pi. Only one lock opens at a time, so 3–5 A is plenty. |
| DC barrel-jack to screw-terminal adapter | 1 | $5 | Connects the 12 V supply to your wiring. |
| Inline fuse holder + 3 A fuse | 1 | $8 | On the 12 V line, for safety. |

## 3. Wiring and mounting

| Item | Qty | Approx. | Notes |
|---|---|---|---|
| Female-to-female jumper wires (pack) | 1 | $6 | Pi pins to relay module. |
| 18–22 AWG two-conductor wire, about 25 ft | 1 | $12 | Relay to each lock. Get more for a large toolbox. |
| Lever connectors (e.g. Wago 221) or terminal blocks | 1 pack | $10 | Tool-free, secure splices. |
| Small project box / enclosure | 1 | $15 | Houses the relay module and 12 V wiring, away from the tools. |
| Cable clips, zip ties, heat-shrink | 1 set | $10 | Keeps wiring clear of drawer slides. |
| Small steel L-brackets (strike/catch plates) | 5 *(per drawer)* | $8 per pack | Bolted to the back of each drawer for its lock's bolt to catch. |
| Stainless self-drilling sheet-metal screws or rivet nuts | 1 pack | $8–15 | For fixing locks and brackets to the cabinet's thin sheet steel. |
| Step drill bit (for sheet metal) | 1 | $15 | Clean holes in the cabinet for screws and cable pass-through. |
| Rubber grommets (assorted) | 1 pack | $6 | Line every hole a cable passes through, so sharp steel can't cut the wire. |
| Screen mount for the cabinet top or side | 1 | $15–30 | A magnetic mount needs no drilling, but **test the cabinet with a fridge magnet first**: many stainless fronts aren't magnetic, though the steel body often is. |
| Outdoor-rated extension cord / power strip with switch | 1 | $15 | The cabinet rolls, so give it slack and keep the cord out of the casters' path. |

## 4. Recommended extras

| Item | Qty | Approx. | Why |
|---|---|---|---|
| UPS / battery backup board for Pi 5 | 1 | $30–50 | Rides out power blips so the Pi doesn't shut off mid-transaction or corrupt its SD card. |
| NVMe HAT + small SSD (Pi 5) | 1 | $40–60 | More reliable than an SD card for a device that's always on. Replaces the microSD card. |
| Magnetic reed switches (drawer sensors) | 5 *(per drawer)* | $10–15 per pack | Lets a future version detect when a drawer is closed, so "Done" happens automatically. |
| Ethernet cable | 1 | $5 | More reliable than Wi-Fi for the Sheets sync, if there's a network jack nearby. |

## 5. Tools for setup (borrow if you can)

- USB keyboard and mouse (first-time setup only)
- microSD card reader for your Mac
- Multimeter (to check wiring and lock voltage)
- Wire strippers, small screwdrivers
- Drill and bits (to mount the locks in the drawers)

## Rough total

| Build | Approx. total |
|---|---|
| Core (sections 1–3, 5 drawers) | **$270–340** |
| Core + UPS + SSD | **$340–450** |
| Each extra drawer | about $12–22 (lock, wire, diode) |

## Before you buy

1. **Measure the gap behind the drawers.** The ball-bearing slides leave almost no room at the sides, so the locks will most likely mount on the **inside back wall**, catching a bracket on the back of each drawer. Pull a drawer all the way out (most Kobalt slides have a release lever) and measure the space between the drawer's back and the cabinet's back wall. Choose locks that fit.
2. **Plan the override.** The cabinet's existing key lock adds a lock, but it can't *open* the electronic ones. Leave it unlocked day to day. If the Pi or the power fails, the fail-secure locks stay shut, so buy locks with their **own key override** and give the ETCO the keys.
3. **Check the locks' current draw.** Each lock lists amps at 12 V. The relay module's contact rating (usually 10 A) must exceed it, and so must the power supply.
4. **Keep 12 V and the Pi separate.** The Pi gets its own USB-C supply. The locks get the 12 V supply. Only the relay module connects the two sides.
