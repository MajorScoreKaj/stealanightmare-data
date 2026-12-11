// Saving the event file.
// REAL mode: GitHub contents API with the owner's fine-grained token (kept ONLY in this browser's localStorage).
// PRACTICE mode: the same calls, but the file lives in localStorage (nothing leaves the browser).
"use strict";

const Cfg = {
  KEY: "sn_admin_cfg", TOKEN: "sn_admin_token", MOCK: "sn_admin_mockfile",
  defaults: { owner: "MajorScoreKaj", repo: "stealanightmare-data", branch: "main", path: "events.json" },
  get() { try { return Object.assign({}, this.defaults, JSON.parse(localStorage.getItem(this.KEY) || "{}")); } catch (e) { return Object.assign({}, this.defaults); } },
  set(c) { localStorage.setItem(this.KEY, JSON.stringify({ owner: c.owner, repo: c.repo, branch: c.branch, path: c.path })); },
  token() { return localStorage.getItem(this.TOKEN) || ""; },
  setToken(t) { if (t) localStorage.setItem(this.TOKEN, t.trim()); else localStorage.removeItem(this.TOKEN); },
  forcedMock() { return /[?&]mock=1/.test(location.search) || /[?&]demo=1/.test(location.search); },
  isMock() { return this.forcedMock() || !this.token(); },
  worldUrl() { const c = this.get(); return `https://${c.owner.toLowerCase()}.github.io/${c.repo}/${c.path}`; },
};

function emptyFile() { return { v: 1, updated: 0, admin_open_until: 0, panel_text: "", events: [], gifts: [], wipes: [] }; }

// UTF-8 safe base64
function b64enc(str) { const bytes = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
function b64dec(b64) { const bin = atob(b64.replace(/\s/g, "")); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); }

function normalize(d) {
  d = d && typeof d === "object" ? d : emptyFile();
  if (!Array.isArray(d.events)) d.events = [];
  if (!Array.isArray(d.gifts)) d.gifts = [];
  if (!Array.isArray(d.wipes)) d.wipes = [];   // wipe12: { wipe: "<VRChat name>", id: n, at: unix } - the game resets that save once per id
  if (typeof d.admin_open_until !== "number") d.admin_open_until = 0;
  if (d.panel_text === undefined) d.panel_text = "";
  d.v = 1;
  return d;
}

const Store = {
  // ---- low level
  async _getReal() {
    const c = Cfg.get();
    const url = `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path}?ref=${encodeURIComponent(c.branch)}&t=${Date.now()}`;
    const r = await fetch(url, { headers: { Authorization: "Bearer " + Cfg.token(), Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, cache: "no-store" });
    if (r.status === 404) return { data: emptyFile(), sha: null };
    if (!r.ok) throw new Error(await Store._why(r));
    const j = await r.json();
    let data;
    try { data = JSON.parse(b64dec(j.content || "")); } catch (e) { data = emptyFile(); }
    return { data: normalize(data), sha: j.sha };
  },
  async _putReal(data, sha, message) {
    const c = Cfg.get();
    const url = `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path}`;
    const body = { message, content: b64enc(JSON.stringify(data, null, 2) + "\n"), branch: c.branch };
    if (sha) body.sha = sha;
    const r = await fetch(url, { method: "PUT", headers: { Authorization: "Bearer " + Cfg.token(), Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) { const e = new Error("conflict"); e.conflict = true; throw e; }
    if (!r.ok) throw new Error(await Store._why(r));
    const j = await r.json();
    return j.content ? j.content.sha : null;
  },
  async _why(r) {
    let m = ""; try { m = (await r.json()).message || ""; } catch (e) { }
    if (r.status === 401) return "TOKEN NOT OK (401). Make a new token.";
    if (r.status === 403) return "NO PERMISSION (403). Token needs Contents: Read and write.";
    if (r.status === 404) return "REPO NOT FOUND (404). Check the name in Setup.";
    return `GitHub error ${r.status} ${m}`;
  },
  _getMock() {
    let d; try { d = JSON.parse(localStorage.getItem(Cfg.MOCK) || "null"); } catch (e) { d = null; }
    return { data: normalize(d || emptyFile()), sha: "mock" };
  },
  _putMock(data) { localStorage.setItem(Cfg.MOCK, JSON.stringify(data)); return "mock"; },

  // ---- public
  async load() { return Cfg.isMock() ? this._getMock() : this._getReal(); },
  /** Loads the newest file, runs mutate(data), saves. Returns {before, after}. Retries once on a conflict. */
  async change(mutate, message) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const { data, sha } = await this.load();
      const before = JSON.parse(JSON.stringify(data));
      mutate(data);
      data.updated = Math.floor(Date.now() / 1000);
      try {
        if (Cfg.isMock()) this._putMock(data); else await this._putReal(data, sha, message);
        return { before, after: data };
      } catch (e) { if (!e.conflict || attempt === 1) throw e; }
    }
  },
  /** Undo = write the old file back (keeps the newest sha). */
  async restore(before, message) { return this.change(d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, JSON.parse(JSON.stringify(before))); }, message); },
  /** Setup TEST: can we read the repo, and may we write? */
  async test() {
    const c = Cfg.get();
    const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`, { headers: { Authorization: "Bearer " + Cfg.token(), Accept: "application/vnd.github+json" }, cache: "no-store" });
    if (!r.ok) throw new Error(await this._why(r));
    const j = await r.json();
    if (j.permissions && !j.permissions.push) throw new Error("TOKEN CAN ONLY READ. Give it Contents: Read and write.");
    await this._getReal();
    return true;
  },
};
