#!/usr/bin/env python3
"""Local print bridge for Hotel Billing.

Listens on 127.0.0.1 only. Forward raw receipt bytes to one network
printer, usually on port 9100. It is off by default and must be started
by hand.
"""
import argparse
import json
import socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BODY = 64 * 1024
ALLOWED_ORIGINS = {"http://localhost:3000", "http://127.0.0.1:3000"}


class Handler(BaseHTTPRequestHandler):
    server_version = "HotelBillingBridge/1.0"
    printer_host = "127.0.0.1"
    printer_port = 9100
    timeout = 5.0

    def _send(self, code, payload, origin=None):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def _check_origin(self):
        origin = self.headers.get("Origin")
        if origin and origin not in ALLOWED_ORIGINS:
            self._send(403, {"ok": False, "error": "This origin is not allowed."})
            return False
        return True

    def do_GET(self):
        if not self._check_origin():
            return
        if self.path == "/health":
            origin = self.headers.get("Origin")
            self._send(200, {
                "ok": True,
                "printer": "%s:%d" % (self.printer_host, self.printer_port),
            }, origin)
            return
        self._send(404, {"ok": False, "error": "Not found. Use GET /health or POST /print."})

    def do_POST(self):
        if not self._check_origin():
            return
        origin = self.headers.get("Origin")
        if self.path != "/print":
            self._send(404, {"ok": False, "error": "Not found. Use POST /print."}, origin)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = -1
        if length <= 0:
            self._send(400, {"ok": False, "error": "Send the receipt as the request body."}, origin)
            return
        if length > MAX_BODY:
            self._send(413, {"ok": False, "error": "The receipt is larger than 64 KB."}, origin)
            return
        data = self.rfile.read(length)
        try:
            with socket.create_connection(
                (self.printer_host, self.printer_port), timeout=self.timeout
            ) as sock:
                sock.sendall(data)
        except OSError as err:
            self._send(502, {"ok": False, "error": "Could not reach the printer: %s" % err}, origin)
            return
        self._send(200, {"ok": True, "bytes": len(data)}, origin)

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.address_string(), fmt % args))


def parse_printer(value):
    host, sep, port = value.rpartition(":")
    if not sep or not host or not port.isdigit() or not (1 <= int(port) <= 65535):
        raise argparse.ArgumentTypeError("Use host:port, like 192.168.1.50:9100.")
    return host, int(port)


def main():
    parser = argparse.ArgumentParser(description="Local print bridge for Hotel Billing.")
    parser.add_argument(
        "--printer",
        required=True,
        type=parse_printer,
        help="Printer address as host:port, like 192.168.1.50:9100",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=9180,
        help="Local port on 127.0.0.1 (default: 9180)",
    )
    args = parser.parse_args()
    if not (1 <= args.port <= 65535):
        parser.error("--port must be between 1 and 65535.")
    Handler.printer_host, Handler.printer_port = args.printer
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print("Print bridge ready at http://127.0.0.1:%d -> printer %s:%d"
          % (args.port, Handler.printer_host, Handler.printer_port))
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
