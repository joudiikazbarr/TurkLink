#!/usr/bin/env python3
"""TurkLink: production checks for preview-only chat attachments (JN-81).

Runs the report cases PROD-01, PROD-03 (API part), PROD-04, PROD-05, PROD-06
and PROD-08, and the public-API part of PROD-02, against the deployed backend
with DEDICATED TEST ACCOUNTS. Python 3 standard library only.

What this script writes in production:
  * Signing in (every phase except 'expiry') creates a server-side session
    for the test account, and Django records the account's last login time.
    The script signs out at the end of the run, which deletes that session.
  * Test data is written only after a typed confirmation:
      - starting a conversation with --product (only with
        --allow-start-conversation; if one already exists it is reused and
        nothing is created);
      - 'pre' uploads 1 file and 'main' uploads 2. Each leaves one small
        preview row and one file (there is no delete endpoint). No message
        is ever created or sent.
  * 'messages' and 'expiry' write no test data.
  * Every write and its result is listed under "writes" in the output,
    including when the run stops part-way, is interrupted with Ctrl-C, or
    stops on an unexpected error (the original error is shown first). The
    script then still signs out if it had signed in.

Confirmation:
  * The confirmation shows the target host, the account, the product and its
    exporter (with --product), the conversation, and the files. To continue,
    type the product ID or conversation ID shown there; the prompt does not
    repeat it.
  * For a production host, the answer is read from the terminal itself
    (/dev/tty), and 'pre' and 'main' refuse to start when input is piped or
    redirected. Only a local backend (127.0.0.1 or localhost) accepts answers
    from piped input, for testing.

Guards against using real accounts or conversations. These are heuristics:
they catch mistakes, and do not replace using dedicated test accounts. Each
can be lifted only with its own flag:
  * the account e-mail must contain "test" (--allow-non-test-email);
  * with --product, the exporter's e-mail must contain "test"
    (--allow-non-test-exporter);
  * the host must be the TurkLink backend or site (--allow-other-host);
  * a conversation with more than 20 messages is refused
    (--allow-busy-conversation). With --conversation, the API does not say
    which company is on the other side: only the senders of existing
    messages are shown.
  * The signed-in session must belong to the e-mail and role given (no flag).

Secrets: the password is read with getpass, never printed or saved, and only
sent over HTTPS (plain http is refused except for localhost). Signed URLs are
bearer links: they are printed with the token REDACTED, and the full URLs are
saved only to a local file (prod82-urls.json, mode 600) for the expiry check;
delete that file afterwards. The optional publishable key
(PROD82_PUBLISHABLE_KEY) is read from the environment only, never printed,
and only sent over HTTPS.

Outcomes: PASS (run, evidence matched), FAIL (run, evidence did not match),
CHECK (an unexpected answer such as a 5xx, a 408, a 429 or a network error,
a 401 or 403 on the uploader's own follow-up requests, or for PROD-06 a refusal
that does not clearly say the link expired; not a pass),
NOT TESTED (not run, with the reason), OBSERVED (PROD-08 only; recorded, not
judged).
Exit code: 1 if any FAIL or CHECK; otherwise 2 if the run stopped or a
required case was NOT TESTED; otherwise 0. The three public-key cases are
optional: NOT TESTED there does not change the exit code.

Usage (run from an empty folder; see README.md for the full checklist):
  python3 prod_attachment_checks.py pre      --conversation ID --email TEST_IMPORTER_EMAIL     # PROD-08, before setup
  python3 prod_attachment_checks.py main     --conversation ID --email TEST_IMPORTER_EMAIL     # PROD-01/02(API)/03/04/05
  python3 prod_attachment_checks.py main     --product ID --allow-start-conversation --email TEST_IMPORTER_EMAIL
  python3 prod_attachment_checks.py messages --conversation ID --email TEST_EXPORTER_EMAIL --role exporter  # PROD-03, other side
  python3 prod_attachment_checks.py expiry                                                     # PROD-06, more than 61 min after 'main'
Optional: --base https://turklink-backend.onrender.com (default), or the
Vercel site https://turk-link-xi.vercel.app, which forwards /api/ to it.
"""
import argparse, getpass, http.cookiejar, io, json, os, re, struct, sys, time, traceback, uuid, zlib
import urllib.error, urllib.parse, urllib.request

URLS_FILE = "prod82-urls.json"
KEY_ENV = "PROD82_PUBLISHABLE_KEY"
KNOWN_HOSTS = ("turklink-backend.onrender.com", "turk-link-xi.vercel.app")
LOCAL_HOSTS = ("127.0.0.1", "localhost")
MAX_EXISTING_MESSAGES = 20
TEST_NAMES = ("prod01-test.pdf", "prod01-test.png", "prod08-pre-setup.pdf")
PDF = b"%PDF-1.4\n% TurkLink PROD-82 test file\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"

PUBLIC_KEY_CASES = ["PROD-02 (Data API, public key)", "PROD-04 (list bucket, public key)", "PROD-04 (download, public key)"]
STORAGE_CASES = ["PROD-04 (bucket name)", "PROD-04 (public URL)", "PROD-04 (no token)", "PROD-04 (plain object path)",
                 "PROD-05 (other file's token)", "PROD-05 (changed token)"]
# Every case each phase reports. A case that is not reached is listed as NOT TESTED.
EXPECTED = {
    "pre": ["PROD-08"],
    "main": ["PROD-01 (upload)", "PROD-03 (API, uploader)", "PROD-03 (no read endpoint)",
             "PROD-01 (open signed URL, PDF)", "PROD-01 (open signed URL, PNG)"] + STORAGE_CASES + PUBLIC_KEY_CASES,
    "messages": ["PROD-03 (other participant)"],
    "expiry": ["PROD-06 (PDF)", "PROD-06 (PNG)"],
}
OPTIONAL = set(PUBLIC_KEY_CASES)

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

# 408 (timeout) and 429 (rate limit) say nothing about access control.
NOT_A_REFUSAL = (408, 429)

def unexpected(status):
    """No answer, a server error, a timeout or a rate limit: reported as CHECK, never as PASS or FAIL."""
    return status is None or status >= 500 or status in NOT_A_REFUSAL

def refused(status):
    """A refusal counts only as an HTTP 4xx other than 408 and 429.
    A 200, a 5xx, a 408, a 429 or a network error is not a PASS."""
    return status is not None and 400 <= status < 500 and not unexpected(status)

def judged(ok, *statuses):
    return "PASS" if ok else ("CHECK" if any(unexpected(s) for s in statuses) else "FAIL")

def judged_own(ok, *statuses):
    """For the uploader's own follow-up requests: a 401 or 403 means the session or the
    account's access changed, not that the privacy check failed. Reported as CHECK."""
    return "PASS" if ok else ("CHECK" if any(unexpected(s) or s in (401, 403) for s in statuses) else "FAIL")

# The answer Supabase Storage gives for an expired signed URL: an InvalidJWT error whose
# message says the token expired (jose: '"exp" claim timestamp check failed';
# jsonwebtoken: 'jwt expired').
EXPIRED_MESSAGE = re.compile(r'"exp" claim timestamp check failed|\bjwt expired\b|token (has )?expired', re.I)

def expiry_outcome(status, body):
    """PROD-06: PASS only for a refusal that clearly says the signed URL expired.
    A 200 is a FAIL. Any other answer (another 4xx such as not found or a bad
    signature, a 408, a 429, a 5xx, no answer) is a CHECK."""
    if status == 200:
        return "FAIL", "the signed URL still works"
    text = body.decode(errors="replace") if isinstance(body, bytes) else str(body or "")
    try:  # Supabase answers with JSON: read its fields, not the escaped text
        j = json.loads(text)
        if isinstance(j, dict):
            text = " / ".join(str(v) for v in j.values())
    except ValueError:
        pass
    if refused(status) and EXPIRED_MESSAGE.search(text):
        return "PASS", "refused as expired"
    return "CHECK", "not clearly an expiry error"

def is_local(host):
    return host in LOCAL_HOSTS

# ---------------------------------------------------------------- results and writes

PHASE = None
STOPPED = None
TARGET_LOCAL = False
API = None
results = []
WRITES = []

def rec(case, outcome, evidence):
    results.append({"case": case, "outcome": outcome, "evidence": evidence})
    print(f"{outcome:12} {case}: {evidence}")

def skip(cases, reason):
    seen = {r["case"] for r in results}
    for case in cases:
        if case not in seen:
            rec(case, "NOT TESTED", reason)

def begin_write(operation, target):
    """Record a production write before it is sent, so a lost answer is still reported."""
    w = {"operation": operation, "target": target, "http_status": None,
         "result": "no answer received: it is not known whether this was written"}
    WRITES.append(w)
    return w

def end_write(w, status, result):
    w["http_status"] = status
    w["result"] = result
    print(f"WRITE        {w['operation']} ({w['target']}): HTTP {status}, {result}")

def sign_out():
    """End the test account's session (best effort; the result is listed under writes)."""
    global API
    api, API = API, None
    if api is None:
        return
    w = begin_write("sign out", api.account)
    try:
        s, _ = api.call("POST", "/api/v1/auth/logout/", fatal=False)
    except KeyboardInterrupt:
        w["result"] = "sign-out interrupted: the session may stay valid until it expires (Django default: two weeks)"
        print("Sign-out interrupted.", file=sys.stderr)
        return
    if s is None:
        w["result"] = "no answer: the session may stay valid until it expires (Django default: two weeks)"
    else:
        end_write(w, s, "session ended" if s in (200, 204) else "not confirmed: the session may stay valid until it expires")

FINISHING = False

def finish(code=None, skipped_reason="not reached"):
    """Sign out, list every expected case that was not reached as NOT TESTED,
    print the results and the writes, and exit:
    1 if any FAIL or CHECK; else 2 if stopped or a required case is NOT TESTED; else 0."""
    global FINISHING
    FINISHING = True
    sign_out()
    skip(EXPECTED.get(PHASE, []), skipped_reason)
    made = [w for w in WRITES if w["operation"] != "sign out"]
    if made:
        print("\nThe run STOPPED after these write attempts (results as reported by the server):" if STOPPED
              else "\nWrite attempts in this run (results as reported by the server):", file=sys.stderr)
        for w in made:
            print(f"  - {w['operation']} ({w['target']}): {w['result']}", file=sys.stderr)
    print("\n--- Copy everything below this line back to the reviewer (no secrets are included) ---")
    print(json.dumps({"phase": PHASE, "stopped": STOPPED, "writes": WRITES, "results": results}, indent=1))
    if any(r["outcome"] in ("FAIL", "CHECK") for r in results):
        sys.exit(1)
    missing_required = any(r["outcome"] == "NOT TESTED" and r["case"] not in OPTIONAL for r in results)
    sys.exit(2 if (code == 2 or STOPPED or missing_required) else 0)

def stop(message, reason=None):
    """Stop the run before its checks finished."""
    global STOPPED
    STOPPED = message
    print(f"\nSTOPPED: {message}", file=sys.stderr)
    finish(2, reason or "not run: the run stopped before this check (see \"stopped\")")

def interrupted(exc):
    """Ctrl-C or an unexpected error: show the original error, then sign out (if signed in),
    list the write attempts so far and the cases not reached, and exit with 2.
    A write that was in progress stays listed as "not known whether this was written"."""
    if isinstance(exc, KeyboardInterrupt):
        what = "interrupted (Ctrl-C)"
        print(f"\n{what}", file=sys.stderr)
    else:
        what = f"unexpected error: {type(exc).__name__}: {redact(exc)}"
        print("\n" + redact(traceback.format_exc()).rstrip(), file=sys.stderr)  # the original error, tokens redacted
    stop(what, f"not run: the run was {'interrupted' if isinstance(exc, KeyboardInterrupt) else 'stopped by an unexpected error'} before this check")

# ---------------------------------------------------------------- HTTP

class Api:
    def __init__(self, base):
        self.base = base.rstrip("/")
        self.account = None
        self.jar = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
    def csrf(self):
        return next((c.value for c in self.jar if c.name == "csrftoken"), None)
    def call(self, method, path, body=None, files=None, fatal=True):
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
            if not fatal:
                return None, None
            stop(f"network error calling {method} {path}: {getattr(e, 'reason', e)}")
        try:
            return status, json.loads(raw)
        except Exception:
            return status, raw.decode(errors="replace")[:200]
    def login(self, email, role):
        global API
        pw = getpass.getpass(f"Password for test account {email} (not shown, not saved): ")
        w = begin_write("sign in", email)
        s, b = self.call("POST", "/api/v1/auth/login/", {"email": email, "password": pw, "role": role})
        del pw
        if s != 200:
            end_write(w, s, "not signed in")
            stop(f"login failed: HTTP {s}")
        self.account = email
        API = self  # from here on, finish() signs out
        end_write(w, s, "server-side session created for this account (Django also records its last login time)")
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
    w = begin_write("upload test file", f"conversation {conv}: {name}")
    s, b = api.call("POST", f"/api/v1/conversations/{conv}/attachments/", files=[(name, content, ctype)])
    if s == 201 and isinstance(b, dict):
        end_write(w, s, f"saved: preview {b.get('id')} and its file")
    elif s in NOT_A_REFUSAL:
        end_write(w, s, "timeout or rate limit: it is not known whether this was saved")
    elif refused(s):
        end_write(w, s, "refused: nothing saved")
    elif s == 503:
        end_write(w, s, "not saved: preview table missing; the backend removes the uploaded file again")
    else:
        end_write(w, s, "not saved: the backend removes anything it stored (if that removal fails, a file may remain, and the server logs it)")
    return s, b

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

def ask(prompt):
    """A production host: read the answer from the terminal itself, never from piped input.
    A local backend: read standard input, so local tests can answer."""
    if TARGET_LOCAL:
        try:
            return input(prompt).strip()
        except EOFError:
            return ""
    try:
        # Opened as getpass does: a text "r+" open of a terminal fails (it is not seekable).
        fd = os.open("/dev/tty", os.O_RDWR | os.O_NOCTTY)
        with io.TextIOWrapper(io.FileIO(fd, "w+")) as tty:
            tty.write(prompt); tty.flush()
            return tty.readline().strip()
    except OSError:
        if os.name == "nt" and sys.stdin.isatty():
            try:
                return input(prompt).strip()
            except EOFError:  # Ctrl-Z, or end of input: not confirmed
                return ""
        return ""

def confirm(title, lines, answer, what):
    """Show what is about to be written; continue only if the exact value is typed."""
    print("\n" + "=" * 72)
    print(f"PRODUCTION WRITE: {title}")
    for k, v in lines:
        print(f"  {k:<14}{v}")
    print("=" * 72)
    typed = ask(f"Check the details above. To go ahead, type the {what} shown above. Anything else stops: ")
    if typed != str(answer):
        stop(f"{title}: not confirmed", "not run: the production write was not confirmed")
    print("Confirmed.\n")

def conversation_lines(conv, msgs, exporter_line=None):
    senders = sorted({f"{m.get('sender_name')} ({m.get('sender_role')})" for m in msgs if isinstance(m, dict)})
    return [("Conversation", f"{conv}: {len(msgs)} messages so far"),
            ("Other company", exporter_line or "not shown by the API for --conversation; only the senders below are known"),
            ("Senders", ", ".join(senders) if senders else "none yet")]

def guard_conversation(conv, msgs, allow_busy):
    if len(msgs) > MAX_EXISTING_MESSAGES and not allow_busy:
        stop(f"conversation {conv} already has {len(msgs)} messages; a dedicated test conversation should not. "
             "Use the test conversation, or add --allow-busy-conversation if it really is one")

def looks_like_test_email(email):
    return bool(email) and "test" in str(email).split("@")[0].lower()

# ---------------------------------------------------------------- phases

def public_api_checks(origin, bucket, path1):
    key = os.environ.get(KEY_ENV)
    if not key:
        skip(PUBLIC_KEY_CASES, f"optional: {KEY_ENV} not set")
        return
    host = urllib.parse.urlparse(origin).hostname
    if not origin.startswith("https://") and not is_local(host):
        skip(PUBLIC_KEY_CASES, "not run: the storage address is not https, so the key was not sent")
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
        stop(f"{URLS_FILE} not found: run the 'main' phase first, in this folder",
             f"not run: {URLS_FILE} not found (no 'main' run in this folder)")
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
        outcome, why = expiry_outcome(s, body)
        rec(case, outcome, f"{item['file_name']}: signed URL after {int(age // 60)} min -> HTTP {s} {reason(body) if s != 200 else ''} ({why})")
    print("\nYou can now delete", URLS_FILE)
    finish()

def run_messages(api, a, before, host):
    """No test data is written. Meaningful only after a successful 'main' run on the same conversation and host."""
    saved = None
    if os.path.exists(URLS_FILE):
        with open(URLS_FILE) as f:
            saved = json.load(f)
    if not saved or saved.get("conversation") != a.conversation or saved.get("host") != host:
        rec("PROD-03 (other participant)", "NOT TESTED",
            f"not run: no successful 'main' upload recorded for conversation {a.conversation} on {host} in {URLS_FILE} (run this phase in the same folder, after 'main')")
        finish()
    found = [n for n in TEST_NAMES if n in json.dumps(before)]
    keys = sorted(set().union(*[set(m) for m in before])) if before else []
    rec("PROD-03 (other participant)", "PASS" if not found and "attachments" not in keys else "FAIL",
        f"{a.role}, conversation {a.conversation}, after 'main' uploaded {len(saved['urls'])} files: "
        f"{len(before)} messages readable; test file names present: {found or 'none'}; message fields: {keys}")
    finish()

def run_uploads(api, a, before, host, account_line, product_line, exporter_line):
    files = [("prod08-pre-setup.pdf", PDF, "application/pdf")] if a.phase == "pre" else \
            [("prod01-test.pdf", PDF, "application/pdf"), ("prod01-test.png", PNG, "image/png")]
    lines = [("Target host", host), ("Account", account_line)]
    if product_line:
        lines.append(("Product", product_line))
    lines += conversation_lines(a.conversation, before, exporter_line)
    lines += [("Files", f"{len(files)} upload(s): " + ", ".join(f"{n} ({len(c)} bytes)" for n, c, _ in files)),
              ("Leaves", f"{len(files)} preview row(s) and file(s) in production; there is no delete endpoint")]
    confirm(f"upload {len(files)} test file(s)", lines, a.conversation, "conversation ID")

    if a.phase == "pre":
        s, b = upload(api, a.conversation, *files[0])
        _, after = message_snapshot(api, a.conversation)
        rec("PROD-08", "OBSERVED", f"upload before setup -> HTTP {s} {json.dumps(safe_body(b))}; messages {len(before)} -> {len(after)}")
        finish()

    s1, b1 = upload(api, a.conversation, *files[0])
    if s1 == 201:
        s2, b2 = upload(api, a.conversation, *files[1])
    else:
        s2, b2 = None, "not attempted: the PDF upload did not succeed"
    fields = {"id", "conversation_id", "file_name", "file_type", "file_size", "created_at", "url"}
    for b in (b1, b2):
        p = supabase_parts(b.get("url")) if isinstance(b, dict) else None
        if p:
            SECRETS.append(p[3])
    ok = bool(s1 == 201 and s2 == 201 and isinstance(b1, dict) and isinstance(b2, dict)
              and set(b1) == fields and set(b2) == fields and b1.get("url") and b2.get("url")
              and "storage_path" not in json.dumps([b1, b2]))
    statuses = [s1] + ([s2] if s1 == 201 else [])
    rec("PROD-01 (upload)", judged(ok, *statuses),
        f"PDF -> {s1}, PNG -> {s2 if s1 == 201 else 'not attempted'}; fields {sorted(b1) if isinstance(b1, dict) else safe_body(b1)}; "
        f"url (PDF) {redact(b1.get('url') if isinstance(b1, dict) else None)}")
    if not ok:
        print(json.dumps({"pdf": safe_body(b1), "png": safe_body(b2)}, indent=1))
        finish(skipped_reason="not run: the uploads did not succeed (see PROD-01 and \"writes\")")
    fd = os.open(URLS_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump({"created": time.time(), "host": host, "conversation": a.conversation,
                   "urls": [{"file_name": b["file_name"], "url": b["url"]} for b in (b1, b2)]}, f)

    sa, after = message_snapshot(api, a.conversation)
    no_trace = sa == 200 and len(after) == len(before) and not any(n in json.dumps(after) for n in TEST_NAMES)
    rec("PROD-03 (API, uploader)", judged_own(no_trace, sa),
        f"conversation {a.conversation}: messages {len(before)} -> {len(after)} (HTTP {sa}); file names in messages: {any(n in json.dumps(after) for n in TEST_NAMES)}")
    st, _ = api.call("GET", f"/api/v1/conversations/{a.conversation}/attachments/")
    rec("PROD-03 (no read endpoint)", judged_own(st == 405, st), f"GET attachments -> {st}")

    for case, b, original, ctype in (("PROD-01 (open signed URL, PDF)", b1, PDF, "application/pdf"),
                                     ("PROD-01 (open signed URL, PNG)", b2, PNG, "image/png")):
        s, ct, body = fetch(b["url"])
        rec(case, judged(s == 200 and body == original and (ct or "").startswith(ctype), s),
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
    else:
        skip(STORAGE_CASES + PUBLIC_KEY_CASES, "not run: the signed URLs are not Supabase signed URLs")
    print(f"\nFull signed URLs saved to {URLS_FILE} (bearer links, mode 600). Run the 'expiry' phase after more than 61 minutes, then delete the file.")
    finish()

def main():
    global PHASE, TARGET_LOCAL
    ap = argparse.ArgumentParser(description="TurkLink JN-81 production attachment checks (dedicated test accounts only).")
    ap.add_argument("phase", choices=["pre", "main", "messages", "expiry"])
    ap.add_argument("--base", default="https://turklink-backend.onrender.com")
    ap.add_argument("--conversation", type=int, help="ID of the dedicated test conversation")
    ap.add_argument("--product", type=int, help="test product ID: starts or reuses the conversation, as 'Chat with Exporter' does")
    ap.add_argument("--allow-start-conversation", action="store_true", help="required with --product: allows starting a conversation in production")
    ap.add_argument("--email", help="e-mail of the dedicated test account")
    ap.add_argument("--role", default="importer", choices=["importer", "exporter"])
    ap.add_argument("--allow-non-test-email", action="store_true", help="allow an account e-mail without 'test' in it")
    ap.add_argument("--allow-non-test-exporter", action="store_true", help="with --product: allow an exporter whose e-mail has no 'test' in it")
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
    TARGET_LOCAL = is_local(host)
    if u.scheme != "https" and not TARGET_LOCAL:
        stop("refusing to send a password over plain http; use an https:// --base")
    if host not in KNOWN_HOSTS and not TARGET_LOCAL and not a.allow_other_host:
        stop(f"{host} is not the TurkLink backend or site ({', '.join(KNOWN_HOSTS)}); add --allow-other-host if intended")
    if a.phase in ("pre", "main") and not TARGET_LOCAL and not sys.stdin.isatty():
        stop("this phase writes to production and needs an interactive terminal; input is piped or redirected. "
             "Run it directly in a terminal")
    if not a.email or not (a.conversation or a.product):
        stop("--email and one of --conversation or --product are required")
    if a.conversation and a.product:
        stop("give either --conversation or --product, not both")
    if not looks_like_test_email(a.email) and not a.allow_non_test_email:
        stop(f"{a.email} does not look like a dedicated test account (no 'test' in the name); "
             "use the test account, or add --allow-non-test-email if it really is one")
    if a.phase == "messages" and not a.conversation:
        stop("the 'messages' phase writes no test data: give --conversation ID (printed by the 'main' phase)")
    if a.product and not a.allow_start_conversation:
        stop("--product starts a conversation in production if none exists. Use --conversation with the test "
             "conversation's ID, or add --allow-start-conversation to allow it (you will be asked to confirm)")

    api = Api(a.base)
    session = api.login(a.email, a.role)
    account_line = f"{a.email} ({a.role}, name: {session.get('full_name') or '-'})"
    product_line = exporter_line = None

    if a.product:
        s, p = api.call("GET", f"/api/v1/products/{a.product}/")  # read-only
        if s != 200 or not isinstance(p, dict):
            stop(f"cannot read product {a.product}: HTTP {s}")
        exporter = p.get("exporter") if isinstance(p.get("exporter"), dict) else {}
        company = exporter.get("companyName") or p.get("exporterName") or "unknown company"
        exporter_email = exporter.get("email")
        if not looks_like_test_email(exporter_email) and not a.allow_non_test_exporter:
            stop(f"product {a.product} belongs to {company}, whose e-mail "
                 f"{'is not available' if not exporter_email else 'has no test in it'}: it does not look like the dedicated "
                 "test exporter. Use the test product, or add --allow-non-test-exporter if it really is one")
        product_line = f"{a.product}: \"{p.get('name')}\""
        exporter_line = f"exporter {company} ({exporter_email or 'e-mail not available'})"
        confirm("start or reuse a conversation",
                [("Target host", host), ("Account", account_line), ("Product", product_line),
                 ("Other company", exporter_line),
                 ("Conversation", "the existing one with this exporter is reused; otherwise a new one is created"),
                 ("Files", "none in this step")],
                a.product, "product ID")
        w = begin_write("start or reuse conversation", f"product {a.product}, exporter {company}")
        s, b = api.call("POST", "/api/v1/conversations/", {"product_id": a.product})
        if s not in (200, 201) or not isinstance(b, dict) or "id" not in b:
            end_write(w, s, "no conversation opened")
            stop(f"could not open the conversation for product {a.product}: HTTP {s} {safe_body(b)}")
        a.conversation = b["id"]
        end_write(w, s, f"conversation {a.conversation} created" if s == 201
                  else f"existing conversation {a.conversation} reused; nothing created")

    ms, before = message_snapshot(api, a.conversation)
    if ms != 200:
        stop(f"cannot read conversation {a.conversation}: HTTP {ms}. Is this account a participant?")

    if a.phase == "messages":
        run_messages(api, a, before, host)
    guard_conversation(a.conversation, before, a.allow_busy_conversation)
    run_uploads(api, a, before, host, account_line, product_line, exporter_line)

def run():
    try:
        main()
    except SystemExit:
        raise
    except BaseException as exc:  # Ctrl-C, or an error this script did not expect
        if FINISHING:
            raise  # the failure happened while finishing: do not start over; Python shows it
        interrupted(exc)

if __name__ == "__main__":
    run()
