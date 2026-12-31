# Printing plan — one Print button, any printer

The counter prints with the browser's own print command (`window.print()`). That works on any PC or phone today and needs no setup. This file explains how it works, what it cannot do, and the plan to make it stronger for an open-source project.

## What works today

- Press **Bill & print**, check the receipt, then press **Print bill**. The browser print dialog opens.
- Only the receipt prints. A print-only style hides the rest of the page.
- Receipt paper: **80 mm thermal**, **58 mm thermal**, or **A4**. Pick it in **Customise → Hotel & bill**. The page sets the right `@page` size for the printer.
- In the dialog, pick any printer the device knows: USB, Wi-Fi, Bluetooth, network, or **Save as PDF**. The operating system driver does the printer language work (ESC/POS, StarPRN, PCL, and so on).
- PC: Chrome, Edge, Firefox, Safari. Phone: Safari uses AirPrint; Android uses its print service (Mopria).
- One limit: from a normal web page, the user must pick the printer in the dialog. A web page cannot print silently to any printer by itself.

## Plan

### Tier 1 — Browser print (done; keep as the default)
No install, works offline after first load, works on PC and phone. Later additions, in order:
- A second copy for the kitchen (KOT), on the same paper.
- A hotel logo and optional extra bill lines (phone, address, GST number).
- A "Print again" button on the last bill, for reprints.

### Tier 2 — One-click print on a PC (no dialog)

**A. Browser kiosk-printing flag (done; two small launchers)**
- Chrome and Edge have `--kiosk-printing`. With this flag, the dialog is skipped and the job goes to the default printer.
- `start-print.bat` (Windows) and `start-print.sh` (Linux/macOS) are in the repo root. Each one starts the local server and opens the page in Chrome or Edge with the flag, in its own browser profile.
- On Windows, close the browser window and the small "Hotel Billing server" window when the shift ends. On Linux and macOS, close the browser window to stop the server.
- Limits: the printer must be set as the PC's default printer, and the flag applies to that browser window. The launcher profile keeps its own saved menu and hotel details.

**B. QZ Tray helper (raw printer commands, any printer type)**
- QZ Tray is a free helper program that runs on the counter PC. The page talks to it over a local connection and sends raw ESC/POS bytes to USB, network, or serial printers.
- Works from Chrome, Edge, and Firefox. Needs one install on each counter PC, plus a certificate for production use.

**C. Local print bridge (first version done; best fit for a fully open-source stack)**
- A small Python service (`print/bridge.py`) listens only on `127.0.0.1`. It forwards the bytes it gets to one network printer at port 9100.
- It is off by default. Start it with `python3 print/bridge.py --printer 192.168.1.50:9100`. Read [print/README.md](print/README.md).
- Still to do: the page does not send receipts to the bridge yet, and the bridge does not send jobs to an operating system print queue yet.

**D. WebUSB / Web Serial (direct USB, Chrome/Edge desktop only)**
- The page talks to a USB thermal printer after the user picks it once. No install, but only ESC/POS models and only Chromium browsers on HTTPS or `localhost`. Good as an experiment, not as the only answer.

**E. Desktop wrapper (Tauri or Electron)**
- Native printing, auto-start, system tray. Heavy for this project. Use it only if the counter app needs to be a real desktop program.

### Phone
Silent printing is not possible from a plain web page. Keep the print dialog. AirPrint and Mopria cover most modern printers. A companion native app is the only way to print without a dialog on a phone.

## Recommended order
1. Keep Tier 1 as the default. Add the kitchen copy and logo in a later release.
2. Kiosk-printing launchers (Tier 2A): done. See `start-print.bat` and `start-print.sh`.
3. Local print bridge (Tier 2C): first version done in `print/bridge.py`. Next: connect the page to it and add a printer setting in a small config file.
4. Keep Tier 1 and 2A free of extra installs.

## Open-source notes
- Keep printer addresses and any certificates out of the repo. The bridge must bind to `127.0.0.1` only.
- Test list before each release: Chrome, Edge, Firefox, Safari on desktop; Chrome on Android and Safari on iOS; 58 mm, 80 mm and A4; very long dish names; a bill with 20+ lines; the hotel name and note changed.
- Print quality tip: set the browser print margins to "Default" (do not add headers and footers) so the receipt stays clean.
