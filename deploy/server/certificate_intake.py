"""Separate consent-gated certificate intake; run behind the vneshuma HTTPS proxy."""
import json
import os
import re
import sqlite3
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

ROUTE = "/api/certificate-requests"
ORIGINS = {"https://vneshuma.ru", "https://www.vneshuma.ru"}
TOKEN = os.getenv("CERTIFICATE_BOT_TOKEN", "")
OWNER = os.getenv("CERTIFICATE_OWNER_CHAT_ID", "")
DB = os.getenv("CERTIFICATE_DB", "/var/lib/vneshuma-certificates/leads.sqlite3")
CONTACTS_TO_BOT = os.getenv("CERTIFICATE_CONTACTS_TO_BOT") == "1"
CONSENT = os.getenv("CERTIFICATE_CONSENT_VERSION", "")
TOKEN_VALID = re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", TOKEN) is not None
READY = os.getenv("CERTIFICATE_ACCEPTING") == "1" and bool(CONSENT) and TOKEN_VALID and OWNER.isdigit()
TTL = 30 * 24 * 3600


def notify(request_id, name, phone):
    text = f"Новая заявка «Вне шума» №{request_id}."
    if CONTACTS_TO_BOT:
        text += f"\nИмя: {name}\nТелефон: +{phone}"
    request = urllib.request.Request(
        f"https://api.telegram.org/bot{TOKEN}/sendMessage",
        data=json.dumps({"chat_id": OWNER, "text": text}).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as reply:
            return json.load(reply).get("ok") is True
    except (OSError, ValueError):
        return False


def normalize(data):
    if not isinstance(data, dict) or set(data) != {"name", "phone"}:
        raise ValueError()
    if not all(isinstance(value, str) for value in data.values()):
        raise ValueError()
    name = " ".join(data["name"].split())
    raw = data["phone"].strip()
    if not (2 <= len(name) <= 60) or not re.fullmatch(r"\+?[0-9 ()-]{10,24}", raw):
        raise ValueError()
    phone = re.sub(r"[^0-9]", "", raw)
    if len(phone) == 10:
        phone = "7" + phone
    elif len(phone) == 11 and phone.startswith("8") and not raw.startswith("+"):
        phone = "7" + phone[1:]
    if not 10 <= len(phone) <= 15:
        raise ValueError()
    return name, phone


def db_connect():
    return sqlite3.connect(DB, timeout=4)


def initialize():
    with db_connect() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS leads (
            id INTEGER PRIMARY KEY, created_at INTEGER NOT NULL,
            name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,
            consent TEXT NOT NULL, notified INTEGER NOT NULL DEFAULT 0
        )""")


class Intake(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass  # Never include contact data in application logs.

    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path != ROUTE:
            return self.reply(404, {"ok": False})
        self.reply(200, {"accepting": READY})

    def do_POST(self):
        if self.path != ROUTE:
            return self.reply(404, {"ok": False})
        if not READY:
            return self.reply(503, {"ok": False})
        if self.headers.get("Origin") not in ORIGINS:
            return self.reply(403, {"ok": False})
        if self.headers.get_content_type() != "application/json":
            return self.reply(415, {"ok": False})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 1 <= length <= 2048:
                raise ValueError()
            name, phone = normalize(json.loads(self.rfile.read(length)))
        except (ValueError, OSError):
            return self.reply(400, {"ok": False})
        try:
            with db_connect() as db:
                db.execute("DELETE FROM leads WHERE created_at < ?", (int(time.time()) - TTL,))
                db.execute(
                    "INSERT OR IGNORE INTO leads(created_at,name,phone,consent) VALUES (?,?,?,?)",
                    (int(time.time()), name, phone, CONSENT),
                )
                request_id, stored_name, sent = db.execute(
                    "SELECT id,name,notified FROM leads WHERE phone=?", (phone,)
                ).fetchone()
            if sent:
                return self.reply(200, {"ok": True})
            if not notify(request_id, stored_name, phone):
                return self.reply(503, {"ok": False})
            with db_connect() as db:
                db.execute("UPDATE leads SET notified=1 WHERE id=?", (request_id,))
        except sqlite3.Error:
            return self.reply(503, {"ok": False})
        self.reply(200, {"ok": True})


if __name__ == "__main__":
    os.umask(0o077)
    Path(DB).parent.mkdir(parents=True, exist_ok=True)
    initialize()
    HTTPServer(("127.0.0.1", int(os.getenv("CERTIFICATE_PORT", "8736"))), Intake).serve_forever()
