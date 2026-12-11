# Shopping list: HF Equipment Locker

For a toolbox with **6 locking drawers**. For a different count, change the quantities marked *per drawer*.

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
| 12 V DC electric cabinet / drawer lock, **fail-secure** | 6 *(per drawer)* | $10–20 each | "Fail-secure" means it stays **locked** without power, so a power cut keeps drawers shut. Pick one rated for short pulses. A **manual key override** is strongly recommended. |
| 8-channel relay module, opto-isolated, low-level trigger | 1 | $10–15 | One channel per drawer, plus spares. Check that it works with **3.3 V** logic, which is what the Pi's pins output. |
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
| Mounting screws / VHB tape | — | $5 | For the screen, enclosure and locks. |

## 4. Recommended extras

| Item | Qty | Approx. | Why |
|---|---|---|---|
| UPS / battery backup board for Pi 5 | 1 | $30–50 | Rides out power blips so the Pi doesn't shut off mid-transaction or corrupt its SD card. |
| NVMe HAT + small SSD (Pi 5) | 1 | $40–60 | More reliable than an SD card for a device that's always on. Replaces the microSD card. |
| Magnetic reed switches (drawer sensors) | 6 *(per drawer)* | $10–15 per pack | Lets a future version detect when a drawer is closed, so "Done" happens automatically. |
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
| Core (sections 1–3, 6 drawers) | **$240–300** |
| Core + UPS + SSD | **$310–410** |
| Each extra drawer | about $12–22 (lock, wire, diode) |

## Before you buy

1. **Measure the drawers.** Make sure each lock fits the drawer front and frame, and that its latch lines up.
2. **Plan an override.** The ETCO needs a way in if the Pi or the power fails, such as key-override locks or a master key.
3. **Check the locks' current draw.** Each lock lists amps at 12 V. The relay module's contact rating (usually 10 A) must exceed it, and so must the power supply.
4. **Keep 12 V and the Pi separate.** The Pi gets its own USB-C supply. The locks get the 12 V supply. Only the relay module connects the two sides.
