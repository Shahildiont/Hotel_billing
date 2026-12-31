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

**A. Browser kiosk-printing flag (simplest, no code change)**
- Chrome and Edge have `--kiosk-printing`. With this flag, the dialog is skipped and the job goes to the default printer.
- Ship two small launchers: `start-print.bat` (Windows) and `start-print.sh` (Linux/macOS). They start the local server and open the page in Chrome with the flag.
- Limits: the printer must be set as the PC's default printer, and the flag applies to that browser window.

**B. QZ Tray helper (raw printer commands, any printer type)**
- QZ Tray is a free helper program that runs on the counter PC. The page talks to it over a local connection and sends raw ESC/POS bytes to USB, network, or serial printers.
- Works from Chrome, Edge, and Firefox. Needs one install on each counter PC, plus a certificate for production use.

**C. Local print bridge (best fit for a fully open-source stack)**
- A small Node or Python service that listens only on `127.0.0.1`. The page sends the receipt to it; it forwards the bytes to a network printer at port 9100, or sends the job to the operating system print queue.
- No browser limits, no dialog, one printer per counter can be set in a small config file.
- Can be added as an optional folder in this repo, off by default.

**D. WebUSB / Web Serial (direct USB, Chrome/Edge desktop only)**
- The page talks to a USB thermal printer after the user picks it once. No install, but only ESC/POS models and only Chromium browsers on HTTPS or `localhost`. Good as an experiment, not as the only answer.

**E. Desktop wrapper (Tauri or Electron)**
- Native printing, auto-start, system tray. Heavy for this project. Use it only if the counter app needs to be a real desktop program.

### Phone
Silent printing is not possible from a plain web page. Keep the print dialog. AirPrint and Mopria cover most modern printers. A companion native app is the only way to print without a dialog on a phone.

## Recommended order
1. Keep Tier 1 as the default. Add the kitchen copy and logo in a later release.
2. Add the kiosk-printing launchers (Tier 2A). It is two short files and gives one-click printing on a PC with no new dependency.
3. If a counter wants one-click printing without changing the OS default printer, add the local print bridge (Tier 2C) as an optional module.
4. Write the setup steps for each tier here and keep Tier 1 and 2A free of extra installs.

## Open-source notes
- Keep printer addresses and any certificates out of the repo. The bridge must bind to `127.0.0.1` only.
- Test list before each release: Chrome, Edge, Firefox, Safari on desktop; Chrome on Android and Safari on iOS; 58 mm, 80 mm and A4; very long dish names; a bill with 20+ lines; the hotel name and note changed.
- Print quality tip: set the browser print margins to "Default" (do not add headers and footers) so the receipt stays clean.
