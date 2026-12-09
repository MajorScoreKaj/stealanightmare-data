"""Patreon -> supporters.txt (runs in a GitHub Action every hour).

Reads the creator's Patreon members and rewrites supporters.txt for the
STEAL A NIGHTMARE supporters wall.  Standard library only, except PyNaCl,
which is needed only when it saves renewed Patreon tokens back to GitHub.

Secrets (GitHub repo -> Settings -> Secrets and variables -> Actions):
  PATREON_ACCESS_TOKEN   creator's access token        (required)
  PATREON_REFRESH_TOKEN  creator's refresh token       (for auto-renew)
  PATREON_CLIENT_ID      client id                     (for auto-renew)
  PATREON_CLIENT_SECRET  client secret                 (for auto-renew)
  GH_SECRETS_TOKEN       GitHub token, "Secrets: read and write" on this repo
                         (lets the job save the renewed Patreon tokens)

Per-supporter control, from the creator's private note on a member in Patreon:
  hide            -> not shown on the wall
  name: SomeName  -> show this name instead (for example their VRChat name)
Default name = the first word of their Patreon name (no surnames on the wall).

Tiers: a tier whose title contains "patron" / "backer" / "supporter" maps to
P / B / S.  Other paid tiers by price: the most expensive = P, the next = B,
the rest = S.  Free members are never shown.

Hand-added names (gifts, friends): supporters-manual.txt, same format.

On any error the file is left unchanged and the job fails (GitHub emails you).
"""
import base64
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

API = "https://www.patreon.com/api/oauth2/v2"
UA = "SupportersSync/1.0"
OUT = "supporters.txt"
MANUAL = "supporters-manual.txt"
MAX_NAMES = 200      # the wall shows at most 200
MAX_LEN = 20         # the wall cuts names at 20 letters

HEADER = """# STEAL A NIGHTMARE - supporters wall
# This file is updated automatically from Patreon every hour.
# Do not edit by hand: add extra names to supporters-manual.txt instead.
# P:Name = World Patron, B:Name = World Backer, S:Name = World Supporter
# Hide someone or change their name: write a note on them in Patreon
#   ("hide"  or  "name: TheirVRChatName").
"""


class AuthError(Exception):
    pass


def http(url, token=None, data=None, method=None, headers=None):
    h = {"User-Agent": UA, "Accept": "application/json"}
    if token:
        h["Authorization"] = "Bearer " + token
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read()
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        if e.code == 401:
            raise AuthError(url)
        raise RuntimeError("HTTP %d for %s: %s" % (e.code, url.split("?")[0], e.read()[:300]))


def q(params):
    return urllib.parse.urlencode(params, safe=",")


def clean(name):
    name = re.sub(r"[\x00-\x1f\x7f<>#]", "", name or "").strip()
    name = re.sub(r"\s+", " ", name)
    return name[:MAX_LEN].strip()


def fetch(token):
    camp = http(API + "/campaigns?" + q({
        "include": "tiers",
        "fields[tier]": "title,amount_cents",
    }), token)
    if not camp.get("data"):
        raise RuntimeError("no Patreon campaign found for this token")
    cid = camp["data"][0]["id"]
    tiers = {t["id"]: t["attributes"] for t in camp.get("included", []) if t.get("type") == "tier"}

    members, url = [], API + "/campaigns/%s/members?" % cid + q({
        "include": "currently_entitled_tiers",
        "fields[member]": "full_name,patron_status,lifetime_support_cents,note",
        "fields[tier]": "title,amount_cents",
        "page[count]": "500",
    })
    while url:
        page = http(url, token)
        for t in page.get("included", []):
            if t.get("type") == "tier":
                tiers.setdefault(t["id"], t["attributes"])
        members.extend(page.get("data", []))
        url = (page.get("links") or {}).get("next")
    return tiers, members


def tier_letters(tiers):
    letters, paid = {}, []
    for tid, a in tiers.items():
        title = (a.get("title") or "").lower()
        cents = a.get("amount_cents") or 0
        if cents <= 0:
            continue
        if "patron" in title:
            letters[tid] = "P"
        elif "backer" in title:
            letters[tid] = "B"
        elif "supporter" in title:
            letters[tid] = "S"
        else:
            paid.append((cents, tid))
    paid.sort(reverse=True)
    for i, (_, tid) in enumerate(paid):
        letters[tid] = "P" if i == 0 else "B" if i == 1 else "S"
    return letters


def build(tiers, members):
    letters = tier_letters(tiers)
    rank = {"P": 0, "B": 1, "S": 2}
    rows = []
    for m in members:
        a = m.get("attributes") or {}
        if a.get("patron_status") != "active_patron":
            continue
        ids = [t["id"] for t in ((m.get("relationships") or {}).get("currently_entitled_tiers") or {}).get("data", [])]
        got = [letters[i] for i in ids if i in letters]
        if not got:
            continue
        letter = min(got, key=lambda L: rank[L])
        note = (a.get("note") or "").strip()
        if re.search(r"(?im)^\s*hide\s*$", note):
            continue
        mo = re.search(r"(?im)^\s*(?:name|vrc|vrchat)\s*:\s*(.+)$", note)
        name = clean(mo.group(1)) if mo else clean((a.get("full_name") or "").split(" ")[0])
        if not name:
            continue
        rows.append((rank[letter], -(a.get("lifetime_support_cents") or 0), name.lower(), letter, name))
    rows.sort()
    return [(r[3], r[4]) for r in rows]


def manual_rows():
    out = []
    if not os.path.exists(MANUAL):
        return out
    for line in open(MANUAL, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        letter = "S"
        if len(line) > 2 and line[1] == ":" and line[0].upper() in "PBS":
            letter, line = line[0].upper(), line[2:]
        name = clean(line)
        if name:
            out.append((letter, name))
    return out


def refresh(cid, secret, rtoken):
    data = urllib.parse.urlencode({
        "grant_type": "refresh_token", "refresh_token": rtoken,
        "client_id": cid, "client_secret": secret,
    }).encode()
    r = http("https://www.patreon.com/api/oauth2/token", data=data, method="POST",
             headers={"Content-Type": "application/x-www-form-urlencoded"})
    return r["access_token"], r.get("refresh_token") or rtoken


def save_secret(gh_token, name, value):
    from nacl import encoding, public  # PyNaCl, installed by the workflow
    repo = os.environ["GITHUB_REPOSITORY"]
    gh = {"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}
    key = http("https://api.github.com/repos/%s/actions/secrets/public-key" % repo, gh_token, headers=gh)
    box = public.SealedBox(public.PublicKey(key["key"].encode(), encoding.Base64Encoder()))
    enc = base64.b64encode(box.encrypt(value.encode())).decode()
    body = json.dumps({"encrypted_value": enc, "key_id": key["key_id"]}).encode()
    http("https://api.github.com/repos/%s/actions/secrets/%s" % (repo, name), gh_token, data=body,
         method="PUT", headers=dict(gh, **{"Content-Type": "application/json"}))


def main():
    env = os.environ
    token = env.get("PATREON_ACCESS_TOKEN", "").strip()
    if not token:
        sys.exit("PATREON_ACCESS_TOKEN secret is missing - see the setup steps.")
    try:
        tiers, members = fetch(token)
    except AuthError:
        cid, sec, rt = (env.get(k, "").strip() for k in ("PATREON_CLIENT_ID", "PATREON_CLIENT_SECRET", "PATREON_REFRESH_TOKEN"))
        if not (cid and sec and rt):
            sys.exit("Patreon token expired and the refresh secrets are missing.")
        print("Patreon token expired - renewing it")
        token, rt2 = refresh(cid, sec, rt)
        gh = env.get("GH_SECRETS_TOKEN", "").strip()
        if gh:
            save_secret(gh, "PATREON_ACCESS_TOKEN", token)
            save_secret(gh, "PATREON_REFRESH_TOKEN", rt2)
            print("Saved the renewed tokens to GitHub secrets")
        else:
            print("WARNING: GH_SECRETS_TOKEN missing, renewed token not saved")
        tiers, members = fetch(token)

    rows = build(tiers, members)
    seen = {n.lower() for _, n in rows}
    for letter, name in manual_rows():
        if name.lower() not in seen:
            rows.append((letter, name))
            seen.add(name.lower())
    rank = {"P": 0, "B": 1, "S": 2}
    rows.sort(key=lambda r: rank[r[0]])  # stable: keeps order inside a tier
    rows = rows[:MAX_NAMES]

    text = HEADER + "".join("%s:%s\n" % r for r in rows)
    old = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
    if text != old:
        with open(OUT, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
    counts = {L: sum(1 for r in rows if r[0] == L) for L in "PBS"}
    print("supporters: %d patron, %d backer, %d supporter (%s)" % (
        counts["P"], counts["B"], counts["S"], "changed" if text != old else "no change"))


if __name__ == "__main__":
    main()
