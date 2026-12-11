#!/usr/bin/env python3
"""
Drawer lock controller for the HF Equipment Locker (starting point, not yet tested on hardware).

Runs on the Pi next to the kiosk browser and pulses one relay channel per drawer.
The UI calls:
    POST http://127.0.0.1:8765/unlock/<drawer>   energize that drawer's lock for UNLOCK_SECONDS
    POST http://127.0.0.1:8765/lock/<drawer>     release it early

Typical wiring: a 12 V solenoid or electromagnetic cabinet lock per drawer, switched by
a relay board whose inputs are driven from the GPIO pins below. Without gpiozero
(for example on a Mac) it runs in simulation mode and only prints what it would do.

Run:  python3 pi/lock_server.py
Then set Admin → Settings → Lock controller URL to http://127.0.0.1:8765
"""
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

try:
    from gpiozero import OutputDevice
except ImportError:  # not on a Pi
    OutputDevice = None

HOST, PORT = "127.0.0.1", 8765

# Drawer number -> BCM GPIO pin of that drawer's relay channel. Edit to match your wiring.
# Set up for the 5-drawer Kobalt cabinet; add a line per extra drawer.
DRAWER_PINS = {1: 17, 2: 27, 3: 22, 4: 23, 5: 24}
UNLOCK_SECONDS = 5      # solenoids should not stay energized for long
RELAY_ACTIVE_HIGH = False  # many relay boards switch on when the input is pulled LOW

relays = {}
if OutputDevice:
    for n, pin in DRAWER_PINS.items():
        relays[n] = OutputDevice(pin, active_high=RELAY_ACTIVE_HIGH, initial_value=False)

timers = {}
timers_lock = threading.Lock()


def release(n):
    with timers_lock:
        t = timers.pop(n, None)
    if t:
        t.cancel()
    if n in relays:
        relays[n].off()
    print(f"drawer {n}: locked")


def unlock(n):
    if n in relays:
        relays[n].on()
    print(f"drawer {n}: unlocked for {UNLOCK_SECONDS}s{'' if relays else ' (simulated)'}")
    t = threading.Timer(UNLOCK_SECONDS, release, args=(n,))
    with timers_lock:
        old = timers.pop(n, None)
        timers[n] = t
    if old:
        old.cancel()
    t.start()


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self._send(200, {})

    def do_POST(self):
        parts = self.path.strip("/").split("/")
        if len(parts) == 2 and parts[0] in ("unlock", "lock") and parts[1].isdigit():
            n = int(parts[1])
            if n not in DRAWER_PINS:
                return self._send(404, {"ok": False, "error": f"No lock wired for drawer {n}"})
            (unlock if parts[0] == "unlock" else release)(n)
            return self._send(200, {"ok": True, "drawer": n, "action": parts[0], "simulated": not relays})
        self._send(404, {"ok": False, "error": "Unknown endpoint"})

    def log_message(self, fmt, *args):
        pass  # keep the console to lock events only


if __name__ == "__main__":
    mode = "GPIO" if relays else "simulation (gpiozero not found)"
    print(f"Lock controller on http://{HOST}:{PORT} in {mode} mode")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
