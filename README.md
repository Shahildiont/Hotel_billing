# Hotel Billing

A small Python billing program for local restaurants. Enter a dish by its code and quantity, and it works out the full bill.

It runs in the terminal and needs nothing except Python 3.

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
