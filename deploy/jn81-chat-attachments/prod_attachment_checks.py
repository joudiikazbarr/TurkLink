#!/usr/bin/env python3
"""TurkLink: production checks for preview-only chat attachments (JN-81).

Runs the report cases PROD-01, PROD-03 (API part), PROD-04, PROD-05, PROD-06
and PROD-08, and the public-API part of PROD-02, against the deployed backend
with DEDICATED TEST ACCOUNTS. Python 3 standard library only.

Safety:
  * Every production write needs a typed confirmation that shows the target
    host, the account, the product and conversation, and the number of files.
    Nothing is written before it. Anything other than the exact answer stops
    the run.
      - Starting (or reusing) a conversation with --product also needs the
        flag --allow-start-conversation, and its own confirmation.
      - 'pre' uploads 1 file and 'main' uploads 2. Each leaves one small
        preview row and one file (there is no delete endpoint). No message
        is ever created or sent.
      - 'messages' and 'expiry' only read.
  * Guards against using a real account or conversation by mistake (each can
    be lifted only with its own flag):
      - the account e-mail must contain "test" (--allow-non-test-email);
      - the host must be the TurkLink backend or site (--allow-other-host);
      - a conversation that already has more than 20 messages is refused
        (--allow-busy-conversation);
      - the signed-in session must belong to the e-mail and role given.
  * The password is read with getpass. It is never printed or saved, and it
    is only sent over HTTPS (plain http is refused except for localhost).
  * Signed URLs are bearer links. They are printed with the token REDACTED.
    The full URLs are saved only to a local file (prod82-urls.json, created
    with mode 600) for the expiry check; delete that file afterwards.
  * Optional: if the environment variable PROD82_PUBLISHABLE_KEY holds the
    project's publishable (anon) key, the checks also try the table and the
    bucket as the public would. The key is read from the environment only,
    never printed, and only sent over HTTPS. Without it those checks are
    NOT TESTED.

Outcomes:
  * PASS: run, and the evidence matched.
  * FAIL: run, and the evidence did not match.
  * CHECK: an unexpected answer (5xx, network error). Not a pass.
  * NOT TESTED: not run, with the reason.
  * OBSERVED: PROD-08 only; recorded, not judged.
  Exit code: 0 with no FAIL or CHECK, 1 if any FAIL or CHECK, 2 if the run
  was stopped or refused before its checks finished.

Usage (run from an empty folder; see README.md for the full checklist):
  python3 prod_attachment_checks.py pre      --conversation ID --email TEST_IMPORTER_EMAIL     # PROD-08, before setup
  python3 prod_attachment_checks.py main     --conversation ID --email TEST_IMPORTER_EMAIL     # PROD-01/02(API)/03/04/05
  python3 prod_attachment_checks.py main     --product ID --allow-start-conversation --email TEST_IMPORTER_EMAIL
  python3 prod_attachment_checks.py messages --conversation ID --email TEST_EXPORTER_EMAIL --role exporter  # PROD-03, other side
  python3 prod_attachment_checks.py expiry                                                     # PROD-06, more than 61 min after 'main'
Optional: --base https://turklink-backend.onrender.com (default), or the
Vercel site https://turk-link-xi.vercel.app, which forwards /api/ to it.
"""
import argparse, getpass, http.cookiejar, io, json, os, re, struct, sys, time, uuid, zlib
import urllib.error, urllib.parse, urllib.request

URLS_FILE = "prod82-urls.json"
KEY_ENV = "PROD82_PUBLISHABLE_KEY"
KNOWN_HOSTS = ("turklink-backend.onrender.com", "turk-link-xi.vercel.app")
LOCAL_HOSTS = ("127.0.0.1", "localhost")
MAX_EXISTING_MESSAGES = 20
TEST_NAMES = ("prod01-test.pdf", "prod01-test.png", "prod08-pre-setup.pdf")
PDF = b"%PDF-1.4\n% TurkLink PROD-82 test file\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"

# Every case each phase reports. A case that is not reached is listed as NOT TESTED.
EXPECTED = {
    "pre": ["PROD-08"],
    "main": ["PROD-01 (upload)", "PROD-03 (API, uploader)", "PROD-03 (no read endpoint)",
             "PROD-01 (open signed URL, PDF)", "PROD-01 (open signed URL, PNG)",
             "PROD-04 (bucket name)", "PROD-04 (public URL)", "PROD-04 (no token)", "PROD-04 (plain object path)",
             "PROD-05 (other file's token)", "PROD-05 (changed token)",
             "PROD-02 (Data API, public key)", "PROD-04 (list bucket, public key)", "PROD-04 (download, public key)"],
    "messages": ["PROD-03 (other participant)"],
    "expiry": ["PROD-06 (PDF)", "PROD-06 (PNG)"],
}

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

def is_local(host):
    return host in LOCAL_HOSTS

# ---------------------------------------------------------------- results

PHASE = None
STOPPED = None
results = []

def rec(case, outcome, evidence):
    results.append({"case": case, "outcome": outcome, "evidence": evidence})
    print(f"{outcome:12} {case}: {evidence}")

def finish(code=None, skipped_reason="not reached"):
    """List every expected case that was not reached as NOT TESTED, print the
    results and exit: 1 if any FAIL or CHECK, else `code` (2 when stopped)."""
    seen = {r["case"] for r in results}
    for case in EXPECTED.get(PHASE, []):
        if case not in seen:
            rec(case, "NOT TESTED", skipped_reason)
    print("\n--- Copy everything below this line back to the reviewer (no secrets are included) ---")
    print(json.dumps({"phase": PHASE, "stopped": STOPPED, "results": results}, indent=1))
    if any(r["outcome"] in ("FAIL", "CHECK") for r in results):
        sys.exit(1)
    sys.exit(code or 0)

def stop(message, reason=None):
    """Stop the run before its checks finished: exit code 2 (or 1 if a FAIL/CHECK was already recorded)."""
    global STOPPED
    STOPPED = message
    print(f"\nSTOPPED: {message}", file=sys.stderr)
    finish(2, reason or "not run: the run stopped before this check (see \"stopped\")")

# ---------------------------------------------------------------- HTTP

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
            stop(f"network error calling {method} {path}: {getattr(e, 'reason', e)}")
        try:
            return status, json.loads(raw)
        except Exception:
            return status, raw.decode(errors="replace")[:200]
    def login(self, email, role):
        pw = getpass.getpass(f"Password for test account {email} (not shown, not saved): ")
        s, b = self.call("POST", "/api/v1/auth/login/", {"email": email, "password": pw, "role": role})
        del pw
        if s != 200:
            stop(f"login failed: HTTP {s}")
        s, session = self.call("GET", "/api/v1/auth/session/")
        if not self.csrf():
            stop("signed in, but no CSRF cookie was set")
        if not isinstance(session, dict) or str(session.get("email", "")).lower() != email.lower() or session.get("role") != role:
            stop("the signed-in session does not match the e-mail and role given")
        print(f"Signed in as {email} ({role}, name on the account: {session.get('full_name') or '-'}).")
        return session

def fetch(url, headers=None, method="GET", data=None):
    """(status, content type, body); status None on a network error."""
    h = {"User-Agent": "turklink-prod82-check"}
    h.update(headers or {})
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=h, method=method, data=data), timeout=60)
        return r.status, r.headers.get("Content-Type"), r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type"), e.read()
    except (urllib.error.URLError, OSError, ValueError) as e:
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
    u = urllib.parse.urlparse(url or "")
    m = re.match(r"^/storage/v1/object/sign/([^/]+)/(.+)$", u.path)
    token = urllib.parse.parse_qs(u.query).get("token", [None])[0]
    return (f"{u.scheme}://{u.netloc}", m.group(1), m.group(2), token) if m and token else None

# ---------------------------------------------------------------- confirmation

def confirm(title, lines, answer, what):
    """Show what is about to be written and continue only if the exact answer is typed."""
    print("\n" + "=" * 72)
    print(f"PRODUCTION WRITE: {title}")
    for k, v in lines:
        print(f"  {k:<14}{v}")
    print("=" * 72)
    try:
        typed = input(f"To go ahead, type the {what} ({answer}). Anything else stops: ").strip()
    except EOFError:
        typed = ""
    if typed != str(answer):
        stop(f"{title}: not confirmed", "not run: the production write was not confirmed")
    print("Confirmed.\n")

def conversation_lines(conv, msgs):
    senders = sorted({f"{m.get('sender_name')} ({m.get('sender_role')})" for m in msgs if isinstance(m, dict)})
    return [("Conversation", f"{conv}: {len(msgs)} messages so far"),
            ("Senders", ", ".join(senders) if senders else "none yet")]

def guard_conversation(conv, msgs, allow_busy):
    if len(msgs) > MAX_EXISTING_MESSAGES and not allow_busy:
        stop(f"conversation {conv} already has {len(msgs)} messages; a dedicated test conversation should not. "
             "Use the test conversation, or add --allow-busy-conversation if it really is one")

# ---------------------------------------------------------------- phases

def public_api_checks(origin, bucket, path1):
    key = os.environ.get(KEY_ENV)
    if not key:
        return  # the two cases are listed as NOT TESTED by finish()
    host = urllib.parse.urlparse(origin).hostname
    if not origin.startswith("https://") and not is_local(host):
        rec("PROD-02 (Data API, public key)", "NOT TESTED", "storage origin is not https; the key was not sent")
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

def run_expiry():
    if not os.path.exists(URLS_FILE):
        stop(f"{URLS_FILE} not found: run the 'main' phase first, in this folder")
    with open(URLS_FILE) as f:
        saved = json.load(f)
    age = time.time() - saved["created"]
    if age < 3700:
        stop(f"only {int(age // 60)} minutes since the upload; run again after more than 61 minutes",
             "not run: too early (signed URLs work for 1 hour)")
    for case, item in zip(EXPECTED["expiry"], saved["urls"]):
        parts = supabase_parts(item["url"])
        if parts:
            SECRETS.append(parts[3])
        s, ct, body = fetch(item["url"])
        outcome = "PASS" if refused(s) else ("FAIL" if s == 200 else "CHECK")
        rec(case, outcome, f"{item['file_name']}: signed URL after {int(age // 60)} min -> HTTP {s} {reason(body) if s != 200 else ''}")
    print("\nYou can now delete", URLS_FILE)
    finish()

def run_messages(api, a, before, host):
    """Read-only. Meaningful only after a successful 'main' run on the same conversation and host."""
    saved = None
    if os.path.exists(URLS_FILE):
        with open(URLS_FILE) as f:
            saved = json.load(f)
    if not saved or saved.get("conversation") != a.conversation or saved.get("host") != host:
        rec("PROD-03 (other participant)", "NOT TESTED",
            f"no successful 'main' upload recorded for conversation {a.conversation} on {host} in {URLS_FILE} (run this phase in the same folder, after 'main')")
        finish()
    found = [n for n in TEST_NAMES if n in json.dumps(before)]
    keys = sorted(set().union(*[set(m) for m in before])) if before else []
    rec("PROD-03 (other participant)", "PASS" if not found and "attachments" not in keys else "FAIL",
        f"{a.role}, conversation {a.conversation}, after 'main' uploaded {len(saved['urls'])} files: "
        f"{len(before)} messages readable; test file names present: {found or 'none'}; message fields: {keys}")
    finish()

def run_uploads(api, a, before, host, account_line, product_line):
    files = [("prod08-pre-setup.pdf", PDF, "application/pdf")] if a.phase == "pre" else \
            [("prod01-test.pdf", PDF, "application/pdf"), ("prod01-test.png", PNG, "image/png")]
    lines = [("Target host", host), ("Account", account_line)]
    if product_line:
        lines.append(("Product", product_line))
    lines += conversation_lines(a.conversation, before)
    lines += [("Files", f"{len(files)} upload(s): " + ", ".join(f"{n} ({len(c)} bytes)" for n, c, _ in files)),
              ("Leaves", f"{len(files)} preview row(s) and file(s) in production; there is no delete endpoint")]
    confirm(f"upload {len(files)} test file(s)", lines, a.conversation, "conversation ID")

    if a.phase == "pre":
        s, b = upload(api, a.conversation, *files[0])
        _, after = message_snapshot(api, a.conversation)
        rec("PROD-08", "OBSERVED", f"upload before setup -> HTTP {s} {json.dumps(safe_body(b))}; messages {len(before)} -> {len(after)}")
        finish()

    (s1, b1), (s2, b2) = (upload(api, a.conversation, *f) for f in files)
    fields = {"id", "conversation_id", "file_name", "file_type", "file_size", "created_at", "url"}
    for b in (b1, b2):
        p = supabase_parts(b.get("url")) if isinstance(b, dict) else None
        if p:
            SECRETS.append(p[3])
    ok = bool(s1 == 201 and s2 == 201 and isinstance(b1, dict) and isinstance(b2, dict)
              and set(b1) == fields and set(b2) == fields and b1.get("url") and b2.get("url")
              and "storage_path" not in json.dumps([b1, b2]))
    rec("PROD-01 (upload)", "PASS" if ok else "FAIL",
        f"PDF -> {s1}, PNG -> {s2}; fields {sorted(b1) if isinstance(b1, dict) else safe_body(b1)}; url (PDF) {redact(b1.get('url') if isinstance(b1, dict) else None)}")
    if not ok:
        print(json.dumps({"pdf": safe_body(b1), "png": safe_body(b2)}, indent=1))
        finish(skipped_reason="not run: the uploads did not succeed (PROD-01 FAIL)")
    fd = os.open(URLS_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump({"created": time.time(), "host": host, "conversation": a.conversation,
                   "urls": [{"file_name": b["file_name"], "url": b["url"]} for b in (b1, b2)]}, f)

    _, after = message_snapshot(api, a.conversation)
    no_trace = len(after) == len(before) and not any(n in json.dumps(after) for n in TEST_NAMES)
    rec("PROD-03 (API, uploader)", "PASS" if no_trace else "FAIL",
        f"conversation {a.conversation}: messages {len(before)} -> {len(after)}; file names in messages: {not no_trace}")
    st, _ = api.call("GET", f"/api/v1/conversations/{a.conversation}/attachments/")
    rec("PROD-03 (no read endpoint)", "PASS" if st == 405 else "FAIL", f"GET attachments -> {st}")

    for case, b, original, ctype in (("PROD-01 (open signed URL, PDF)", b1, PDF, "application/pdf"),
                                     ("PROD-01 (open signed URL, PNG)", b2, PNG, "image/png")):
        s, ct, body = fetch(b["url"])
        rec(case, "PASS" if s == 200 and body == original and (ct or "").startswith(ctype) else ("FAIL" if s is not None else "CHECK"),
            f"{b['file_name']}: HTTP {s}, {ct}, identical bytes {body == original}")

    p1, p2 = supabase_parts(b1["url"]), supabase_parts(b2["url"])
    if p1 and p2:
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
        key_note = "" if os.environ.get(KEY_ENV) else f"; {KEY_ENV} not set"
    else:
        key_note = "; the signed URLs are not Supabase signed URLs"
    print(f"\nFull signed URLs saved to {URLS_FILE} (bearer links, mode 600). Run the 'expiry' phase after more than 61 minutes, then delete the file.")
    finish(skipped_reason="not run" + key_note)

def main():
    global PHASE
    ap = argparse.ArgumentParser(description="TurkLink JN-81 production attachment checks (dedicated test accounts only).")
    ap.add_argument("phase", choices=["pre", "main", "messages", "expiry"])
    ap.add_argument("--base", default="https://turklink-backend.onrender.com")
    ap.add_argument("--conversation", type=int, help="ID of the dedicated test conversation")
    ap.add_argument("--product", type=int, help="test product ID: starts or reuses the conversation, as 'Chat with Exporter' does")
    ap.add_argument("--allow-start-conversation", action="store_true", help="required with --product: allows starting a conversation in production")
    ap.add_argument("--email", help="e-mail of the dedicated test account")
    ap.add_argument("--role", default="importer", choices=["importer", "exporter"])
    ap.add_argument("--allow-non-test-email", action="store_true", help="allow an account e-mail without 'test' in it")
    ap.add_argument("--allow-other-host", action="store_true", help="allow a --base host other than the TurkLink backend or site")
    ap.add_argument("--allow-busy-conversation", action="store_true", help=f"allow a conversation with more than {MAX_EXISTING_MESSAGES} messages")
    a = ap.parse_args()
    PHASE = a.phase
    print(f"TurkLink JN-81 production check, phase {a.phase}, {time.strftime('%Y-%m-%d %H:%M:%S %Z')}, backend {a.base}")

    if a.phase == "expiry":
        run_expiry()

    # ---- checks before signing in (nothing is sent yet)
    u = urllib.parse.urlparse(a.base)
    host = u.hostname or ""
    if u.scheme != "https" and not is_local(host):
        stop("refusing to send a password over plain http; use an https:// --base")
    if host not in KNOWN_HOSTS and not is_local(host) and not a.allow_other_host:
        stop(f"{host} is not the TurkLink backend or site ({', '.join(KNOWN_HOSTS)}); add --allow-other-host if intended")
    if not a.email or not (a.conversation or a.product):
        stop("--email and one of --conversation or --product are required")
    if a.conversation and a.product:
        stop("give either --conversation or --product, not both")
    if "test" not in a.email.split("@")[0].lower() and not a.allow_non_test_email:
        stop(f"{a.email} does not look like a dedicated test account (no 'test' in the name); "
             "use the test account, or add --allow-non-test-email if it really is one")
    if a.phase == "messages" and not a.conversation:
        stop("the 'messages' phase only reads: give --conversation ID (printed by the 'main' phase)")
    if a.product and not a.allow_start_conversation:
        stop("--product starts a conversation in production if none exists. Use --conversation with the test "
             "conversation's ID, or add --allow-start-conversation to allow it (you will be asked to confirm)")

    api = Api(a.base)
    session = api.login(a.email, a.role)
    account_line = f"{a.email} ({a.role}, name: {session.get('full_name') or '-'})"
    product_line = None

    if a.product:
        s, p = api.call("GET", f"/api/v1/products/{a.product}/")  # read-only
        if s != 200 or not isinstance(p, dict):
            stop(f"cannot read product {a.product}: HTTP {s}")
        product_line = f"{a.product}: \"{p.get('name')}\" by {p.get('exporterName')}"
        confirm("start or reuse a conversation",
                [("Target host", host), ("Account", account_line), ("Product", product_line),
                 ("Conversation", "the existing one for this exporter is reused; otherwise a new one is created"),
                 ("Files", "none in this step")],
                a.product, "product ID")
        s, b = api.call("POST", "/api/v1/conversations/", {"product_id": a.product})
        if s not in (200, 201) or not isinstance(b, dict) or "id" not in b:
            stop(f"could not open the conversation for product {a.product}: HTTP {s} {safe_body(b)}")
        a.conversation = b["id"]
        print(f"Conversation {a.conversation} ({'existing' if s == 200 else 'started'}) for product {a.product}.")

    ms, before = message_snapshot(api, a.conversation)
    if ms != 200:
        stop(f"cannot read conversation {a.conversation}: HTTP {ms}. Is this account a participant?")

    if a.phase == "messages":
        run_messages(api, a, before, host)
    guard_conversation(a.conversation, before, a.allow_busy_conversation)
    run_uploads(api, a, before, host, account_line, product_line)

if __name__ == "__main__":
    main()
