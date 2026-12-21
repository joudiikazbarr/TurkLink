#!/usr/bin/env python3
"""TurkLink PR #82: production checks for preview-only chat attachments.

Runs PROD-01, PROD-03 (API part), PROD-04, PROD-05, PROD-06 and PROD-08, and
the public-API part of PROD-02, against the deployed backend with DEDICATED
TEST ACCOUNTS. Python 3 standard library only. Nothing here has been run
against production.

Safety:
  * The password is read with getpass. It is never printed or saved, and it
    is only sent over HTTPS (plain http is refused except for localhost).
  * Signed URLs are bearer links. They are printed with the token REDACTED.
    The full URLs are saved only to a local file (prod82-urls.json, created
    with mode 600) for the expiry check; delete that file afterwards.
  * Production writes, and only these:
      - 'pre' and 'main' upload test files (1 in 'pre', 2 in 'main'): each
        leaves one small preview row and one file (there is no delete
        endpoint). No message is ever created or sent.
      - '--product' starts the test importer's conversation for that product
        if it does not exist yet (the same as clicking 'Chat with Exporter').
  * 'messages' and 'expiry' only read.
  * Optional: if the environment variable PROD82_PUBLISHABLE_KEY holds the
    project's publishable (anon) key, the checks also try the table and the
    bucket as the public would. The key is read from the environment only
    and never printed. Without it those checks are NOT TESTED.

Usage:
  python3 prod_attachment_checks.py pre      --product ID --email IMPORTER_EMAIL   # PROD-08, before setup
  python3 prod_attachment_checks.py main     --product ID --email IMPORTER_EMAIL   # PROD-01/02(API)/03/04/05
  python3 prod_attachment_checks.py messages --conversation ID --email EXPORTER_EMAIL --role exporter  # PROD-03, other side
  python3 prod_attachment_checks.py expiry                                         # PROD-06, more than 61 min after 'main'
  (--conversation ID can replace --product in 'pre' and 'main'; --role defaults to importer)
Optional: --base https://turklink-backend.onrender.com (default), or the
Vercel site https://turk-link-xi.vercel.app, which forwards /api/ to it.
"""
import argparse, getpass, http.cookiejar, io, json, os, re, struct, sys, time, uuid, zlib
import urllib.error, urllib.parse, urllib.request

URLS_FILE = "prod82-urls.json"
KEY_ENV = "PROD82_PUBLISHABLE_KEY"
TEST_NAMES = ("prod01-test.pdf", "prod01-test.png", "prod08-pre-setup.pdf")
PDF = b"%PDF-1.4\n% TurkLink PROD-82 test file\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"

def tiny_png():
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    raw = b"".join(b"\x00" + b"\xc6\x28\x3d" * 4 for _ in range(4))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 4, 4, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
PNG = tiny_png()

SECRETS = []  # tokens and keys seen in this run: removed from anything printed

def redact(text):
    if text is None:
        return None
    text = re.sub(r"(token=)[^&\s\"']+", r"\1<REDACTED>", str(text))
    for s in SECRETS:
        if s:
            text = text.replace(s, "<REDACTED>")
    return text

def safe_body(b):
    return json.loads(redact(json.dumps(b))) if isinstance(b, (dict, list)) else redact(b)

def refused(status):
    """A refusal counts only as an HTTP 4xx. A 200, a 5xx or a network error is not a PASS."""
    return status is not None and 400 <= status < 500

def check_base(base):
    u = urllib.parse.urlparse(base)
    if u.scheme != "https" and u.hostname not in ("127.0.0.1", "localhost"):
        sys.exit("Refusing to send a password over plain http. Use an https:// --base.")

class Api:
    def __init__(self, base):
        self.base = base.rstrip("/")
        self.jar = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
    def csrf(self):
        return next((c.value for c in self.jar if c.name == "csrftoken"), None)
    def call(self, method, path, body=None, files=None):
        h = {"Accept": "application/json", "Origin": self.base, "Referer": self.base + "/"}
        data = None
        if body is not None:
            data = json.dumps(body).encode(); h["Content-Type"] = "application/json"
        if files is not None:
            b = "----prod82" + uuid.uuid4().hex; buf = io.BytesIO()
            for name, content, ctype in files:
                buf.write(f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="{name}"\r\nContent-Type: {ctype}\r\n\r\n'.encode())
                buf.write(content + b"\r\n")
            buf.write(f"--{b}--\r\n".encode()); data = buf.getvalue()
            h["Content-Type"] = f"multipart/form-data; boundary={b}"
        if self.csrf():
            h["X-CSRFToken"] = self.csrf()
        req = urllib.request.Request(self.base + path, data=data, method=method, headers=h)
        try:
            r = self.op.open(req, timeout=90); status, raw = r.status, r.read()
        except urllib.error.HTTPError as e:
            status, raw = e.code, e.read()
        except (urllib.error.URLError, OSError) as e:
            sys.exit(f"Network error calling {method} {path}: {getattr(e, 'reason', e)}. Stopping.")
        try:
            return status, json.loads(raw)
        except Exception:
            return status, raw.decode(errors="replace")[:200]
    def login(self, email, role):
        pw = getpass.getpass(f"Password for test account {email} (not shown, not saved): ")
        s, b = self.call("POST", "/api/v1/auth/login/", {"email": email, "password": pw, "role": role})
        del pw
        if s != 200:
            sys.exit(f"Login failed: HTTP {s}. Stopping.")
        self.call("GET", "/api/v1/auth/session/")
        if not self.csrf():
            sys.exit("Signed in, but no CSRF cookie was set. Stopping.")
        print(f"Signed in as the test account ({role}).")

def fetch(url, headers=None, method="GET", data=None):
    """(status, content type, body); status None on a network error."""
    h = {"User-Agent": "turklink-prod82-check"}
    h.update(headers or {})
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=h, method=method, data=data), timeout=60)
        return r.status, r.headers.get("Content-Type"), r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type"), e.read()
    except (urllib.error.URLError, OSError) as e:
        return None, None, f"network error: {getattr(e, 'reason', e)}".encode()

def reason(body):
    """Short, redacted reason from an error body (Supabase returns JSON with no secrets)."""
    try:
        j = json.loads(body)
        if isinstance(j, dict):
            return redact(" / ".join(str(j[k]) for k in ("error", "message", "code") if k in j))[:120]
    except Exception:
        pass
    return redact(body[:80].decode(errors="replace")) if isinstance(body, bytes) else ""

results = []
def rec(case, outcome, evidence):
    results.append({"case": case, "outcome": outcome, "evidence": evidence})
    print(f"{outcome:12} {case}: {evidence}")

def rec_refusal(case, status, body, original=None):
    got_file = status == 200 and (original is None or body == original)
    outcome = "PASS" if refused(status) else ("FAIL" if status == 200 else "CHECK")
    why = reason(body) if status != 200 else ""
    rec(case, outcome, f"HTTP {status} {why} (file returned: {got_file})".replace("  ", " "))

def upload(api, conv, name, content, ctype):
    return api.call("POST", f"/api/v1/conversations/{conv}/attachments/", files=[(name, content, ctype)])

def message_snapshot(api, conv):
    s, b = api.call("GET", f"/api/v1/conversations/{conv}/messages/")
    return s, (b if isinstance(b, list) else [])

def supabase_parts(url):
    """https://<ref>.supabase.co/storage/v1/object/sign/<bucket>/<path>?token=... -> (origin, bucket, path, token)"""
    u = urllib.parse.urlparse(url)
    m = re.match(r"^/storage/v1/object/sign/([^/]+)/(.+)$", u.path)
    token = urllib.parse.parse_qs(u.query).get("token", [None])[0]
    return (f"{u.scheme}://{u.netloc}", m.group(1), m.group(2), token) if m and token else None

def public_api_checks(origin, bucket, path1):
    key = os.environ.get(KEY_ENV)
    if not key:
        rec("PROD-02 (Data API, public key)", "NOT TESTED", f"{KEY_ENV} not set")
        rec("PROD-04 (list/download, public key)", "NOT TESTED", f"{KEY_ENV} not set")
        return
    SECRETS.append(key)
    h = {"apikey": key, "Authorization": f"Bearer {key}"}
    s, _, body = fetch(f"{origin}/rest/v1/conversation_attachment_previews?select=id,file_name&limit=5", h)
    rows = None
    try:
        rows = json.loads(body) if s == 200 else None
    except Exception:
        pass
    ok = refused(s) or (s == 200 and rows == [])
    rec("PROD-02 (Data API, public key)", "PASS" if ok else ("FAIL" if s == 200 else "CHECK"),
        f"GET /rest/v1/conversation_attachment_previews -> HTTP {s} {reason(body) if s != 200 else ('rows: ' + str(len(rows)) if isinstance(rows, list) else '')}")
    s, _, body = fetch(f"{origin}/storage/v1/object/list/{bucket}", dict(h, **{"Content-Type": "application/json"}),
                       method="POST", data=json.dumps({"prefix": "", "limit": 100}).encode())
    items = None
    try:
        items = json.loads(body) if s == 200 else None
    except Exception:
        pass
    ok = refused(s) or (s == 200 and items == [])
    rec("PROD-04 (list bucket, public key)", "PASS" if ok else ("FAIL" if s == 200 else "CHECK"),
        f"HTTP {s} {reason(body) if s != 200 else ('entries: ' + str(len(items)) if isinstance(items, list) else '')}")
    s, _, body = fetch(f"{origin}/storage/v1/object/authenticated/{bucket}/{path1}", h)
    rec_refusal("PROD-04 (download, public key)", s, body)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("phase", choices=["pre", "main", "messages", "expiry"])
    ap.add_argument("--base", default="https://turklink-backend.onrender.com")
    ap.add_argument("--conversation", type=int)
    ap.add_argument("--product", type=int, help="test product ID: gets the conversation ID the way 'Chat with Exporter' does")
    ap.add_argument("--email")
    ap.add_argument("--role", default="importer", choices=["importer", "exporter"])
    a = ap.parse_args()
    print(f"TurkLink PR #82 production check, phase {a.phase}, {time.strftime('%Y-%m-%d %H:%M:%S %Z')}, backend {a.base}")

    if a.phase == "expiry":
        if not os.path.exists(URLS_FILE):
            sys.exit(f"{URLS_FILE} not found: run the 'main' phase first, in this folder.")
        with open(URLS_FILE) as f:
            saved = json.load(f)
        age = time.time() - saved["created"]
        if age < 3700:
            sys.exit(f"Only {int(age // 60)} minutes since the upload. Run again after more than 61 minutes.")
        for item in saved["urls"]:
            parts = supabase_parts(item["url"])
            if parts:
                SECRETS.append(parts[3])
            s, ct, body = fetch(item["url"])
            outcome = "PASS" if refused(s) else ("FAIL" if s == 200 else "CHECK")
            rec("PROD-06", outcome, f"{item['file_name']}: signed URL after {int(age // 60)} min -> HTTP {s} {reason(body) if s != 200 else ''}")
        print("\nYou can now delete", URLS_FILE)
    else:
        if not a.email or not (a.conversation or a.product):
            sys.exit("--email and one of --conversation or --product are required.")
        if a.phase == "messages" and not a.conversation:
            sys.exit("The 'messages' phase only reads: give --conversation ID (printed by the 'main' phase).")
        check_base(a.base)
        api = Api(a.base); api.login(a.email, a.role)
        if not a.conversation:
            s, b = api.call("POST", "/api/v1/conversations/", {"product_id": a.product})
            if s not in (200, 201) or not isinstance(b, dict) or "id" not in b:
                sys.exit(f"Could not open the conversation for product {a.product}: HTTP {s} {safe_body(b)}")
            a.conversation = b["id"]
            print(f"Conversation {a.conversation} ({'existing' if s == 200 else 'started'}) for product {a.product}.")
        ms, before = message_snapshot(api, a.conversation)
        if ms != 200:
            sys.exit(f"Cannot read conversation {a.conversation}: HTTP {ms}. Is the test account a participant?")

        if a.phase == "messages":
            found = [n for n in TEST_NAMES if n in json.dumps(before)]
            keys = sorted(set().union(*[set(m) for m in before])) if before else []
            rec(f"PROD-03 (other participant, {a.role})", "PASS" if not found and "attachments" not in keys else "FAIL",
                f"conversation {a.conversation}: {len(before)} messages readable; test file names present: {found or 'none'}; message fields: {keys}")
        elif a.phase == "pre":
            s, b = upload(api, a.conversation, "prod08-pre-setup.pdf", PDF, "application/pdf")
            _, after = message_snapshot(api, a.conversation)
            rec("PROD-08", "OBSERVED", f"upload before setup -> HTTP {s} {json.dumps(safe_body(b))}; messages {len(before)} -> {len(after)}")
        else:
            s1, b1 = upload(api, a.conversation, "prod01-test.pdf", PDF, "application/pdf")
            s2, b2 = upload(api, a.conversation, "prod01-test.png", PNG, "image/png")
            fields = {"id", "conversation_id", "file_name", "file_type", "file_size", "created_at", "url"}
            for b in (b1, b2):
                p = supabase_parts(b.get("url")) if isinstance(b, dict) and b.get("url") else None
                if p:
                    SECRETS.append(p[3])
            ok = bool(s1 == 201 and s2 == 201 and isinstance(b1, dict) and isinstance(b2, dict)
                      and set(b1) == fields and set(b2) == fields and b1.get("url") and b2.get("url")
                      and "storage_path" not in json.dumps([b1, b2]))
            rec("PROD-01 (upload)", "PASS" if ok else "FAIL",
                f"PDF -> {s1}, PNG -> {s2}; fields {sorted(b1) if isinstance(b1, dict) else safe_body(b1)}; url (PDF) {redact(b1.get('url') if isinstance(b1, dict) else None)}")
            if not ok:
                print(json.dumps({"pdf": safe_body(b1), "png": safe_body(b2)}, indent=1))
                print("\n--- Copy everything below this line back to Claude (no secrets are included) ---")
                print(json.dumps(results, indent=1))
                sys.exit("Upload did not succeed; stopping before the storage checks.")
            fd = os.open(URLS_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
            with os.fdopen(fd, "w") as f:
                json.dump({"created": time.time(), "urls": [{"file_name": b["file_name"], "url": b["url"]} for b in (b1, b2)]}, f)

            _, after = message_snapshot(api, a.conversation)
            no_trace = len(after) == len(before) and not any(n in json.dumps(after) for n in TEST_NAMES)
            rec("PROD-03 (API, uploader)", "PASS" if no_trace else "FAIL",
                f"conversation {a.conversation}: messages {len(before)} -> {len(after)}; file names in messages: {not no_trace}")
            st, _ = api.call("GET", f"/api/v1/conversations/{a.conversation}/attachments/")
            rec("PROD-03 (no read endpoint)", "PASS" if st == 405 else "FAIL", f"GET attachments -> {st}")

            for b, original, ctype in ((b1, PDF, "application/pdf"), (b2, PNG, "image/png")):
                s, ct, body = fetch(b["url"])
                rec("PROD-01 (open signed URL)", "PASS" if s == 200 and body == original and (ct or "").startswith(ctype) else "FAIL",
                    f"{b['file_name']}: HTTP {s}, {ct}, identical bytes {body == original}")

            p1, p2 = supabase_parts(b1["url"]), supabase_parts(b2["url"])
            if not (p1 and p2):
                rec("PROD-04/05", "NOT TESTED", "URLs are not Supabase signed URLs; storage checks skipped")
            else:
                origin, bucket, path1, tok1 = p1; _, _, path2, tok2 = p2
                rec("PROD-04 (bucket name)", "PASS" if bucket == "chat-attachments" else "FAIL", f"bucket in signed URL: {bucket}")
                for label, url in (("public URL", f"{origin}/storage/v1/object/public/{bucket}/{path1}"),
                                   ("no token", f"{origin}/storage/v1/object/sign/{bucket}/{path1}"),
                                   ("plain object path", f"{origin}/storage/v1/object/{bucket}/{path1}")):
                    s, _, body = fetch(url)
                    rec_refusal(f"PROD-04 ({label})", s, body, PDF)
                changed = tok1[:-4] + ("AAAA" if not tok1.endswith("AAAA") else "BBBB")
                for label, url in (("other file's token", f"{origin}/storage/v1/object/sign/{bucket}/{path1}?token={tok2}"),
                                   ("changed token", f"{origin}/storage/v1/object/sign/{bucket}/{path1}?token={changed}")):
                    s, _, body = fetch(url)
                    rec_refusal(f"PROD-05 ({label})", s, body, PDF)
                public_api_checks(origin, bucket, path1)
            print(f"\nFull signed URLs saved to {URLS_FILE} (bearer links, mode 600). Run the 'expiry' phase after more than 61 minutes, then delete the file.")

    print("\n--- Copy everything below this line back to Claude (no secrets are included) ---")
    print(json.dumps(results, indent=1))

if __name__ == "__main__":
    main()
