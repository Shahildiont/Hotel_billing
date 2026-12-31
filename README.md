# Hotel Billing

A small Python billing program for local restaurants. Enter a dish by its code and quantity, and it works out the full bill.

It runs in the terminal and needs nothing except Python 3.

## Web counter

This repo also has a browser counter for a PC at the billing desk. It works on phones too.

![Hotel Billing counter](preview.png)

- Files: `index.html`, `styles.css`, `app.js`. No build step and no server code.
- Run it: `python3 -m http.server 3000` in the repo root, then open `http://localhost:3000`.
- Tap a dish to add it. Search by name or code. Set the table number. Press **Bill & print** to see the receipt and print it.
- **Customise** (top right): add, edit, or delete dishes and their rates; change the hotel name, the small line under it, and the thank-you note; pick the receipt paper size (80 mm, 58 mm, or A4).
- Menu and hotel details are saved in the browser, so they stay after a reload. The order and order number reset on reload.
- Printing uses the browser print dialog, so any installed printer works: USB, Wi-Fi, or Save as PDF. Read [PRINTING.md](PRINTING.md) for the plan behind one-click and network printing.
- One-click print on a PC: run `start-print.bat` (Windows) or `./start-print.sh` (Linux and macOS). The receipt goes to the default printer with no dialog. Set that printer in your operating system first. Close the window when you are done.
- Shortcuts: `/` jumps to search, `C` opens Customise, `B` opens the bill preview, and `Esc` closes a dialog.
- Install it like an app: the page has a web app manifest. Use **Install** in Chrome or Edge.
- Optional print bridge (work in progress): `python3 print/bridge.py --printer 192.168.1.50:9100` listens on `127.0.0.1` only. The page does not call it yet. See [print/README.md](print/README.md).
- Licence: MIT (see [LICENSE](LICENSE)). Read [CONTRIBUTING.md](CONTRIBUTING.md) before you send a change.

The terminal version below still works the same way.

## What it does

- **Quick orders:** each dish has a short code, so there is no need to type its name.
- **Full bill:** shows every dish, its quantity and price, and the total.
- **Menu changes:** add a dish, delete one or change its price while the program is running.
- **Catches mistakes:** a wrong dish code or a letter in place of a number gets a message, and you can try again.

## Run it

```bash
git clone https://github.com/Shahildiont/Hotel_billing.git
cd Hotel_billing
python billing/billing_with_features.py
```

Type `y` to take an order, or `d` to change the menu first. Enter `0` as the item code to finish and see the bill.

## Menu codes

| Code | Main dish | Price (Rs) | | Code | Side dish | Price (Rs) |
|---|---|---|---|---|---|---|
| 100 | Idly | 5 | | 200 | Kadai | 110 |
| 101 | Dosa | 20 | | 201 | Vegkurma | 100 |
| 102 | Chappati | 20 | | 202 | Channa | 100 |
| 103 | Parota | 10 | | | | |

## Example

Two dosas (`101`) and one vegkurma (`201`):

```text
---BILL---
dosa x 2 = 40
vegkurma x 1 = 100
Total: 140
```

## Files

| File | What it is |
|---|---|
| `billing/basic_billing.py` | The first version: one main dish and one side dish per bill |
| `billing/billing_with_features.py` | The full version, with item codes, many dishes per bill and menu changes |

## Good to know

Menu changes last until the program closes. To change the menu for good, edit the `main_dish` and `side_dish` lists at the top of the file.

## What I practised

Dictionaries, functions, loops, input checks and error handling in Python.

---

Made by [Shahil Ahamed](https://shahil-ahamed.pages.dev/)
