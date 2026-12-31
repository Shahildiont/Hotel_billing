# Local print bridge (optional)

`bridge.py` forwards receipt bytes to one network receipt printer. It listens on `127.0.0.1` only and starts only when you run it.

The web page does not call the bridge yet. It is a small piece for a later one-click setup. For one-click printing today, use `start-print.bat` or `start-print.sh`.

## Run it

You need Python 3 and a network printer that accepts raw text on a TCP port (usually 9100).

```bash
python3 print/bridge.py --printer 192.168.1.50:9100
```

Use your printer's real address. Pick another local port with `--port`.

## Check it

```bash
curl http://127.0.0.1:9180/health
```

Send a short test. The printer receives the bytes as they are.

```bash
printf 'Hotel Billing test\n\n' | curl --data-binary @- http://127.0.0.1:9180/print
```

## Safety

- The bridge binds to `127.0.0.1`, so other machines cannot reach it.
- It accepts browser requests only from `http://localhost:3000` and `http://127.0.0.1:3000`.
- It rejects a receipt larger than 64 KB and stops waiting for the printer after 5 seconds.
- Keep the printer address out of Git. Pass it on the command line only.
