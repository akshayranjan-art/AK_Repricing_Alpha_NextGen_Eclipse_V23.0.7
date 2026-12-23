/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM
   UOM SUMMARY RP: ACCESS + LOGS live here (server), not in the OneDrive folder.
   - Users + Security are stored exactly like the tool stores them: encrypted .rpx text (AES-GCM, same key as the tool).
   - Logs are stored as normal Control Room events (cr_ev) so LOGS / Excel / Backup panels work; the tool still sees them as Log_<date>.rpx.
   - Data / Backups / Sessions / Config stay in the OneDrive server folder (not touched).
   repApi()  = what the UOM Summary RP tool calls   (api/rpx.js, tool key + origin check)
   repCall() = what the Control Room panels call (api/x.js -> call, Control Room login) */
import { q, kget, kset, kdel, E } from './_lib.js';
const b64e = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
const b64d = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

export const LOG_DAYS = 5475; /* 15 years */
export const RP_RE = /REPRICING|UOM\s*SUMMARY\s*RP/i;
export const isRep = (t) => RP_RE.test(String((t && t.log) || '') + ' ' + String((t && t.name) || ''));

/* ---------- same crypto as the tool (index.html: key / enc / dec) ---------- */
const KP = ['AnE#Rp23', '0rb!t-Saffr0n', '2rjj~eclipse', 'V23.0.7'].join('|');
let KEY = null;
async function key() {
  if (KEY) return KEY;
  const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(KP), 'PBKDF2', false, ['deriveKey']);
  KEY = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('AlphaNextGenEclipse.' + ['Rep', 'ricing'].join('')), iterations: 60000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return KEY;
}
export async function enc(o) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), new TextEncoder().encode(JSON.stringify(o))));
  const a = new Uint8Array(12 + ct.length); a.set(iv); a.set(ct, 12); return 'RPX1:' + b64e(a);
}
export async function dec(t) {
  t = String(t || '').trim(); if (!t.startsWith('RPX1:')) throw new Error('Not an .rpx file');
  const a = b64d(t.slice(5).trim());
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, await key(), a.slice(12))));
}

/* ---------- paths the tool may use on the server ---------- */
const OLDN = ['Rep', 'ricing'].join('');
const NAMES = { 'UOM_RP_Users.rpx': 'users', 'UOM_RP_Security.rpx': 'sec', 'UOM_RP_Config.rpx': 'cfg', [OLDN + '_Users.rpx']: 'users', [OLDN + '_Security.rpx']: 'sec', [OLDN + '_Config.rpx']: 'cfg' };
const LOGP = /^Logs\/Log_(\d{4}-\d{2}-\d{2})\.rpx$/, DATAP = /^Data\/(\d{4}-\d{2}-\d{2})\.rpx$/, SESP = /^Sessions\/([a-z0-9._@-]{1,40})\.rpx$/i;
function route(path) {
  path = String(path || '');
  if (NAMES[path]) return { k: NAMES[path] };
  let m = path.match(LOGP); if (m) return { k: 'log', d: m[1] };
  if ((m = path.match(DATAP))) return { k: 'data', d: m[1] };
  if ((m = path.match(SESP))) return { k: 'ses', d: m[1].toLowerCase() };
  if (/^Backups\//.test(path)) return { k: 'bk' }; /* tool backups are not kept on the server; Control Room backs up to your folder */
  throw E('This file is not stored on the Control Room server.');
}
const subKey = (R) => R.k === 'data' ? 'data:' + R.d : R.k === 'ses' ? 'ses:' + R.d : R.k;
const sk = (t, k) => 'rpx:' + t.id + ':' + k;
const S = (v, n) => String(v == null ? '' : v).slice(0, n);
const IST = "(at AT TIME ZONE 'Asia/Kolkata')";
const istParts = (at) => { const s = new Date(+new Date(at) + 330 * 60000).toISOString(); return [s.slice(0, 10), s.slice(11, 19)]; };

async function ins(t, at, who, act, res, pc) {
  await q('INSERT INTO cr_ev (at, tool, who, act, res, pc) SELECT $1::timestamptz, $2, $3, $4, $5, $6 WHERE NOT EXISTS (SELECT 1 FROM cr_ev WHERE tool = $2 AND at = $1::timestamptz AND who = $3 AND act = $4 AND res = $5)',
    [at, t.id, S(who, 80).toLowerCase(), S(act, 40).toUpperCase(), S(res, 1000), S(pc, 60)]);
}
async function dayBlob(t, d) {
  const r = await q('SELECT at, who, act, res, pc FROM cr_ev WHERE tool = $1 AND ' + IST + '::date = $2::date ORDER BY id', [t.id, d]);
  if (!r.length) return null;
  return await enc(r.map(x => { const [dd, tt] = istParts(x.at); return { d: dd, t: tt, msid: x.who, pc: x.pc || '', action: x.act, detail: x.res || '' }; }));
}
async function importLogs(t, arr) {
  let n = 0;
  for (const e of (Array.isArray(arr) ? arr : [])) {
    if (!e || !e.action) continue;
    let at = new Date((e.d || '') + 'T' + (e.t || '00:00:00') + '+05:30'); if (isNaN(at)) at = new Date();
    await ins(t, at.toISOString(), e.msid || '-', e.action, e.detail, e.pc); n++;
  }
  return n;
}

/* ---------- UOM Summary RP tool -> server ----------
   Login, passwords, quick login, forgot password and access requests are decided HERE, never in the browser.
   The browser never receives a password hash. Users / Security / Config files can be changed only by an Admin session. */
const ADMIN_PW0 = '00dcb9f336caaa235697f9b0242da315b6d74753897d1f563244858e59b3db14';
const SESS_SEC = 16 * 3600;
const hexs = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rp23|' + s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
const lc = (v) => String(v == null ? '' : v).trim().toLowerCase();
const z0 = (v) => String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+/, '');
const isAdmPc = (pc) => lc(pc).endsWith('2rjj');
async function lopt(t) { return Object.assign({ cname: 'Akshay', cmail: 'akshay.ranjan@uhc.com', join: true, selfreset: true, quick: 30 }, (await kget(sk(t, 'lopt'))) || {}); }
const CONT = (o) => ({ n: o.cname || 'Akshay', m: o.cmail == null ? 'akshay.ranjan@uhc.com' : o.cmail });
async function loadUsers(t) { const u = await getF(t, 'users', []); return Array.isArray(u) ? u : []; }
async function loadSec(t) { const s = await getF(t, 'sec', null) || {}; s.fails = s.fails || {}; s.locked = s.locked || {}; s.alerts = Array.isArray(s.alerts) ? s.alerts : []; return s; }
async function loadCfg(t) { const c = await getF(t, 'cfg', null) || {}; c.sec = Object.assign({ maxFails: 5, oneSession: true }, c.sec || {}); return c; }
const findU = (us, id) => { const k = lc(id); let u = us.find((x) => lc(x.msid) === k); if (!u && /^\d+$/.test(k)) u = us.find((x) => x.empId && z0(x.empId) === z0(k)); return u; };
const safeU = (u) => { const o = Object.assign({}, u); o.pw = u.pw ? '*' : ''; delete o.dev; delete o.qh; return o; };
function addAlert(sec, type, msid, pc, msg) { sec.alerts.unshift({ t: new Date(Date.now() + 330 * 60000).toISOString().replace('T', ' ').slice(0, 19), type, msid, pc: S(pc, 60), msg: S(msg, 300), read: false }); sec.alerts = sec.alerts.slice(0, 300); }
async function session(t, b) {
  const tok = String(b.s || ''); if (!/^rs:[0-9a-f]{48}$/.test(tok)) return null;
  const v = await kget(sk(t, tok)); if (!v) return null; return { tok, m: v.m, adm: !!v.adm, dev: v.dev || '' };
}
async function newSession(t, u, dev) { const tok = 'rs:' + hexs(24); await kset(sk(t, tok), { m: lc(u.msid), adm: lc(u.msid) === ADMIN, dev: S(dev, 60), at: Date.now() }, SESS_SEC); return tok; }
async function issueQk(t, u, dev, o) {
  const days = +o.quick || 0; if (!(days > 0) || !dev) return '';
  const qk = 'pq:' + hexs(20); await kset(sk(t, qk), { m: lc(u.msid), dev: S(dev, 60), h: String(u.pw || '').slice(0, 16) }, days * 86400); return qk;
}
async function oneSessionBlock(t, cfg, k, dev, pc) {
  if (!cfg.sec.oneSession) return false;
  const v = await kget(sk(t, 'ses:' + k)); if (!v) return false; let s; try { s = await dec(v.t); } catch (e) { return false; }
  if (!s || Date.now() - (+s.at || 0) > 3 * 60000) return false;
  if (s.dev && dev) return s.dev !== dev; return lc(s.pc) !== lc(pc);
}
async function finishLogin(t, us, u, b, o, sec, how) {
  const k = lc(u.msid), dev = S(b.dev, 60), pc = S(b.pc, 60);
  if (k !== ADMIN && u.dev && dev && u.dev !== dev) { addAlert(sec, 'NEW PC', u.msid, pc, 'Signed in from a new PC (' + (pc || dev) + ')'); await audit(t, 'NEW PC', u.msid + ' · ' + (pc || '-')); }
  if (dev) u.dev = dev; if (k !== ADMIN && pc && pc !== '-' && !u.pc) u.pc = pc;
  u.lastLogin = new Date().toISOString(); sec.fails[k] = 0; delete sec.locked[k];
  await putF(t, 'users', us); await putF(t, 'sec', sec);
  const s = await newSession(t, u, dev); const qk = b.rem === false ? '' : await issueQk(t, u, dev, o);
  await ins(t, new Date().toISOString(), k, k === ADMIN ? 'ADMIN LOGIN' : (how || 'LOGIN'), pc || '-', pc);
  return { s, qk, msid: u.msid, name: u.name, adm: k === ADMIN };
}
async function failLogin(t, sec, cfg, k, msid, pc, why) {
  sec.fails[k] = (sec.fails[k] || 0) + 1; const n = sec.fails[k], max = +cfg.sec.maxFails || 5;
  await ins(t, new Date().toISOString(), k || '-', 'LOGIN FAILED', why, pc);
  if (n >= max) { sec.locked[k] = { at: Date.now(), pc: S(pc, 60) }; sec.fails[k] = 0; addAlert(sec, 'LOCKED', msid, pc, n + ' failed attempts — account locked'); await putF(t, 'sec', sec); return { locked: 1 }; }
  await putF(t, 'sec', sec); throw E(why + ' (' + (max - n) + ' attempts left)');
}

export async function repApi(t, b) {
  const op = String(b.op || '');
  if (op === 'ping') return { ok: 1 };
  if (op === 'boot') { const o = await lopt(t); return { contact: CONT(o), join: o.join !== false, selfreset: o.selfreset !== false, quick: +o.quick || 0 }; }
  if (op === 'ann') { const v = await kget(sk(t, 'ann')); return v && v.on ? { on: true, text: v.text || '' } : { on: false, text: '' }; }

  /* ---- sign in ---- */
  if (op === 'login' || op === 'setpw') {
    const us = await loadUsers(t), sec = await loadSec(t), cfg = await loadCfg(t), o = await lopt(t);
    const msid = S(b.msid, 40).trim(), pc = S(b.pc, 60).trim(); if (!msid) throw E('Enter your MSID.');
    let u = findU(us, msid); if (!u && lc(msid) === ADMIN) { u = { msid: ADMIN, empId: '001328467', name: 'Akshay Ranjan', role: 'Admin', pw: ADMIN_PW0, active: true, perms: allPerms(true), validTill: '2027-12-31', created: new Date().toISOString() }; us.unshift(u); }
    const k = u ? lc(u.msid) : lc(msid), adm = k === ADMIN;
    const L = sec.locked[k];
    if (L) { if (adm && Date.now() - (+L.at || 0) > 15 * 60000) { delete sec.locked[k]; sec.fails[k] = 0; } else return { locked: 1 }; }
    if (!u) return failLogin(t, sec, cfg, k, msid, pc, 'Access denied — this MSID is not in the access list.');
    const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    if (adm) {
      if (op === 'setpw') throw E('Not allowed.');
      if (!isAdmPc(pc)) return failLogin(t, sec, cfg, k, msid, pc, 'Admin can sign in only from the admin PC.');
      if ((await sha(String(b.pw || ''))) !== (u.pw || ADMIN_PW0)) return failLogin(t, sec, cfg, k, msid, pc, 'Incorrect master password.');
      return finishLogin(t, us, u, b, o, sec);
    }
    if (cfg.expiry && today > cfg.expiry) throw E('Tool validity expired. Please contact Admin.');
    if (!u.active) throw E('Your access is disabled. Please contact Admin.');
    if (u.validTill && today > u.validTill) throw E('Access expired on ' + u.validTill + '.');
    if (await oneSessionBlock(t, cfg, k, S(b.dev, 60), pc)) throw E('This ID is active on another PC. One ID, one user.');
    if (!u.pw) {
      if (op === 'login') return { setpw: 1, emp: !!u.empId, name: u.name };
      if (u.empId && z0(b.emp) !== z0(u.empId)) return failLogin(t, sec, cfg, k, msid, pc, 'EMP ID does not match.');
      const np = String(b.npw || ''); if (np.length < 6) throw E('Password must have at least 6 characters.');
      u.pw = await sha(np); u.dev = S(b.dev, 60); u.pwAt = new Date().toISOString();
      return finishLogin(t, us, u, b, o, sec, 'FIRST LOGIN');
    }
    if (op === 'setpw') throw E('Password is already set. Sign in with it.');
    if ((await sha(String(b.pw || ''))) !== u.pw) return failLogin(t, sec, cfg, k, msid, pc, 'Incorrect password.');
    return finishLogin(t, us, u, b, o, sec);
  }
  if (op === 'quick') {
    const qk = String(b.qk || ''); if (!/^pq:[0-9a-f]{40}$/.test(qk)) throw E('Quick login expired. Sign in with your password.');
    const v = await kget(sk(t, qk)); const dev = S(b.dev, 60);
    const us = await loadUsers(t), u = v && findU(us, v.m), o = await lopt(t), sec = await loadSec(t), cfg = await loadCfg(t);
    if (!v || !u || !dev || v.dev !== dev || String(u.pw || (lc(u.msid) === ADMIN ? ADMIN_PW0 : '')).slice(0, 16) !== v.h || !(+o.quick > 0)) { if (v) await kdel(sk(t, qk)); throw E('Quick login expired. Sign in with your password.'); }
    const k = lc(u.msid); if (sec.locked[k]) return { locked: 1 };
    if (k !== ADMIN) { if (!u.active) throw E('Your access is disabled. Please contact Admin.'); if (await oneSessionBlock(t, cfg, k, dev, b.pc)) throw E('This ID is active on another PC. One ID, one user.'); }
    else if (!isAdmPc(b.pc)) throw E('Admin can sign in only from the admin PC.');
    const r = await finishLogin(t, us, u, Object.assign({}, b, { rem: false }), o, sec, 'QUICK LOGIN'); r.qk = qk; return r;
  }
  if (op === 'forget') { const qk = String(b.qk || ''); if (/^pq:[0-9a-f]{40}$/.test(qk)) await kdel(sk(t, qk)); return {}; }
  if (op === 'selfReset') {
    const o = await lopt(t); if (o.selfreset === false) throw E('Self reset is switched off. Ask ' + CONT(o).n + '.');
    const us = await loadUsers(t), sec = await loadSec(t); const u = findU(us, b.msid), dev = S(b.dev, 60);
    if (!u || lc(u.msid) === ADMIN || !u.empId || z0(b.emp) !== z0(u.empId)) { await ins(t, new Date().toISOString(), lc(b.msid) || '-', 'RESET FAILED', 'MSID / EMP ID did not match', S(b.pc, 60)); throw E('MSID and EMP ID do not match.'); }
    if (!u.dev || u.dev !== dev) throw E('Use your own PC (the one linked to your ID), or ask ' + CONT(o).n + ' to reset your password.');
    const np = String(b.npw || ''); if (np.length < 6) throw E('Password must have at least 6 characters.');
    u.pw = await sha(np); u.pwAt = new Date().toISOString(); delete sec.locked[lc(u.msid)]; sec.fails[lc(u.msid)] = 0;
    await putF(t, 'users', us); await putF(t, 'sec', sec); await ins(t, new Date().toISOString(), lc(u.msid), 'PASSWORD RESET', 'self reset (MSID + EMP ID)', S(b.pc, 60)); return { ok: 1 };
  }
  if (op === 'join') {
    const o = await lopt(t); if (o.join === false) throw E('Requests are switched off. Ask ' + CONT(o).n + '.');
    const x = b.u || {}; const r = { k: lc(S(x.msid, 40)), n: S(x.name, 80).trim().toUpperCase(), i: S(x.id, 20).replace(/\D/g, ''), mc: S(x.mc, 40).trim().toUpperCase(), op: S(x.op, 20).trim().toUpperCase(), pr: S(x.pr, 200).trim(), ml: S(x.ml, 120).trim(), at: new Date().toISOString(), pc: S(b.dev, 60) };
    if (r.n.length < 2) throw E('Enter your full name.');
    if (!/^[a-z0-9._-]{2,40}$/.test(r.k) || /^\d+$/.test(r.k)) throw E('Enter your MSID.');
    if (r.ml && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.ml)) throw E('Outlook mail looks wrong.');
    if (r.k === ADMIN || (await loadUsers(t)).some((u) => lc(u.msid) === r.k)) throw E('You are already on the list. Sign in with your MSID.');
    let rq = (await kget(sk(t, 'reqs'))) || []; rq = rq.filter((q) => q.k !== r.k);
    if (r.pc && rq.filter((q) => q.pc === r.pc).length >= 5) throw E('Too many requests from this PC. Ask ' + CONT(o).n + '.');
    rq.push(r); await kset(sk(t, 'reqs'), rq.slice(-200));
    await ins(t, new Date().toISOString(), r.k, 'ACCESS REQUEST', r.n + (r.i ? ' · ' + r.i : '') + (r.pr ? ' · ' + r.pr : ''), r.mc || ''); return { ok: 1 };
  }

  /* ---- everything below needs a signed-in session ---- */
  const ss = await session(t, b);
  if (op === 'log') {
    const e = b.entry || {}; if (!e.action) return {};
    if (!ss) return {}; /* sign-in events are written by the server itself */
    await ins(t, new Date().toISOString(), ss.m, e.action, typeof e.detail === 'string' ? e.detail : JSON.stringify(e.detail || ''), e.pc);
    return {};
  }
  if (op === 'logout') { if (ss) await kdel(sk(t, ss.tok)); return {}; }
  if (!ss) {
    if (op === 'get') { const R = route(b.path); if (R.k === 'cfg') { const v = await kget(sk(t, 'cfg')); return { text: v ? v.t : null }; } return { text: null }; }
    if (op === 'ls') return { names: [] };
    if (op === 'put' || op === 'rm') return { skipped: 1 };
    throw E('Session expired. Please sign in again.');
  }
  if (op === 'alert') { const sec = await loadSec(t); addAlert(sec, S(b.type, 20).toUpperCase(), S(b.msid || ss.m, 40), S(b.pc, 60), S(b.msg, 300)); await putF(t, 'sec', sec); return {}; }
  if (op === 'chk') { const u = findU(await loadUsers(t), ss.m); const ok = !!u && (await sha(String(b.pw || ''))) === (u.pw || (ss.adm ? ADMIN_PW0 : '')); if (!ok) await ins(t, new Date().toISOString(), ss.m, 'PASSWORD CHECK FAILED', S(b.why, 80), ''); return { ok }; }
  if (op === 'mpw') {
    const us = await loadUsers(t); const u = findU(us, ss.m); if (!u) throw E('User not found.');
    if ((await sha(String(b.op0 || ''))) !== (u.pw || (ss.adm ? ADMIN_PW0 : ''))) throw E('Current password is incorrect');
    const np = String(b.np || ''); if (np.length < 6) throw E('New password must have at least 6 characters');
    u.pw = await sha(np); u.pwAt = new Date().toISOString(); await putF(t, 'users', us); await ins(t, new Date().toISOString(), ss.m, ss.adm ? 'ADMIN PASSWORD CHANGED' : 'PASSWORD CHANGED', '', ''); return { ok: 1 };
  }
  if (op === 'ls') {
    const dir = String(b.dir || 'Logs');
    if (dir === 'Data' || dir === 'Sessions') {
      const pre = 'rpx:' + t.id + ':' + (dir === 'Data' ? 'data:' : 'ses:');
      const r = await q("SELECT k FROM cr_kv WHERE k LIKE $1 AND (exp IS NULL OR exp > now()) ORDER BY k", [pre + '%']);
      return { names: r.map(x => String(x.k).slice(pre.length) + '.rpx') };
    }
    if (dir !== 'Logs' || !ss.adm) return { names: [] };
    const r = await q('SELECT DISTINCT to_char(' + IST + ", 'YYYY-MM-DD') AS d FROM cr_ev WHERE tool = $1 ORDER BY 1", [t.id]);
    return { names: r.map(x => 'Log_' + x.d + '.rpx') };
  }
  const R = route(b.path);
  if (op === 'get') {
    if (R.k === 'log') return { text: ss.adm ? await dayBlob(t, R.d) : null };
    if (R.k === 'bk') return { text: null };
    if (R.k === 'sec' && !ss.adm) return { text: null };
    if (R.k === 'users') { const v = await kget(sk(t, 'users')); if (!v) return { text: null }; let us; try { us = await dec(v.t); } catch (e) { return { text: v.t }; } return { text: await enc((Array.isArray(us) ? us : []).map(safeU)) }; }
    const v = await kget(sk(t, subKey(R))); return { text: v ? v.t : null };
  }
  if (op === 'put') {
    const text = String(b.text || '');
    let o; try { o = await dec(text); } catch (e) { throw E('Rejected: file is not a valid .rpx'); }
    if (R.k === 'log' || R.k === 'bk') return {};
    if ((R.k === 'users' || R.k === 'sec' || R.k === 'cfg') && !ss.adm) return { skipped: 1 };
    if (R.k === 'ses') { if (R.d !== ss.m && !ss.adm) return { skipped: 1 }; if (R.d === ss.m) await kset(sk(t, ss.tok), { m: ss.m, adm: ss.adm, dev: ss.dev, at: Date.now() }, SESS_SEC); }
    if (R.k === 'users') {
      if (!Array.isArray(o)) throw E('Rejected: not a users file');
      const old = await loadUsers(t); const byM = new Map(old.map((u) => [lc(u.msid), u]));
      o = o.filter((u) => u && u.msid).map((u) => {
        const s = byM.get(lc(u.msid)); const n = Object.assign({}, u);
        if (lc(u.msid) === ADMIN) { n.pw = s && s.pw ? s.pw : ADMIN_PW0; n.role = 'Admin'; n.active = true; n.dev = s ? s.dev : ''; return n; }
        if (u.pw === '!reset' || !s) { n.pw = ''; n.dev = ''; } else { n.pw = s.pw || ''; n.dev = s.dev || ''; if (!u.pc && s.pc) n.dev = ''; /* Release PC */ }
        if (n.role === 'Admin') n.role = 'Lead'; return n;
      });
      if (!o.some((u) => lc(u.msid) === ADMIN) && byM.get(ADMIN)) o.unshift(byM.get(ADMIN));
      await putF(t, 'users', o); return {};
    }
    await kset(sk(t, subKey(R)), { t: text, at: new Date().toISOString() }, R.k === 'ses' ? 3600 : 0); return {};
  }
  if (op === 'rm') {
    if (R.k === 'log') { if (ss.adm) await q('DELETE FROM cr_ev WHERE tool = $1 AND ' + IST + '::date = $2::date', [t.id, R.d]); }
    else if (R.k === 'ses') { if (R.d === ss.m || ss.adm) await kdel(sk(t, subKey(R))); }
    else if (R.k === 'data') await kdel(sk(t, subKey(R)));
    return {};
  }
  throw E('Unknown op');
}

/* ---------- Control Room panels ---------- */
const ROLES = ['Employee', 'Lead', 'SME', 'Manager', 'Admin'];
const ADMIN = 'aranja14';
const allPerms = (v) => Object.fromEntries(['paste', 'headers', 'save', 'reports', 'mail', 'export', 'comments', 'tabUom', 'tabWk', 'dump', 'addrows', 'resethead', 'ppl', 'srv', 'del', 'edit', 'noidle'].map(k => [k, v]));
const newPerms = () => Object.assign(allPerms(false), { paste: true, save: true, reports: true, mail: true, export: true, tabUom: true, tabWk: true, dump: true, addrows: true, ppl: true, srv: true });
async function getF(t, k, def) { const v = await kget(sk(t, k)); if (!v) return def; try { return await dec(v.t); } catch (e) { return def; } }
async function putF(t, k, o) { await kset(sk(t, k), { t: await enc(o), at: new Date().toISOString() }); }
const pubUser = (u) => ({ msid: u.msid, name: u.name, id: u.empId || '', role: u.role, sheets: [], active: !!u.active, pwSet: !!u.pw, pc: u.dev || u.pc ? 1 : '', pcn: u.pc || '', email: u.email || '', mc: u.pc || '', op: u.opid || '', pr: u.team || '', ml: u.email || '' });
async function audit(t, act, res) { await q("INSERT INTO cr_ev (tool, who, act, res) VALUES ($1,'hub',$2,$3)", [t.id, S(act, 40).toUpperCase(), S(res, 300)]); }

export async function repCall(t, a, p) {
  switch (a) {
    case 'info': {
      const us = await getF(t, 'users', []); const an = (await kget(sk(t, 'ann'))) || { on: false, text: '' };
      return { title: t.name, ver: { main: t.ver }, hosted: 1, sheets: {}, roles: ROLES, heads: {}, ann: an, users: Array.isArray(us) ? us.length : 0, keepDays: 0, logDays: LOG_DAYS,
        features: ['users', 'loudspeaker', 'logs', 'rpx'], noBackup: 1, pcn: 1, idLabel: 'EMP ID', firstPw: 'created by the user at first sign-in (EMP ID check)',
        joinReq: 1, toolOpts: true, ufields: [{ k: 'op', n: 'OPID' }, { k: 'pr', n: 'PROCESS / TEAM' }, { k: 'ml', n: 'OUTLOOK MAIL' }], reqs: ((await kget(sk(t, 'reqs'))) || []).length, contact: CONT(await lopt(t)), join: (await lopt(t)).join !== false,
        userNote: 'Users, access and logs of this tool are kept on this server. Passwords are checked only here. Reset password = user creates a new one at next sign-in (EMP ID check). Admin (aranja14) cannot be changed here.' };
    }
    case 'users': { const us = await getF(t, 'users', []); return (Array.isArray(us) ? us : []).map(pubUser); }
    case 'saveUser': {
      const x = p.user || {}; const msid = S(x.msid, 40).trim(), name = S(x.name, 80).trim(); if (!msid) throw E('MSID is needed.'); if (!name) throw E('Name is needed.');
      const us = await getF(t, 'users', []); const lc = msid.toLowerCase();
      const old = p.old ? us.find(u => String(u.msid).toLowerCase() === String(p.old).toLowerCase()) : null;
      const dup = us.find(u => String(u.msid).toLowerCase() === lc);
      if (p.isNew && dup) throw E('This MSID is already in the list.');
      if (!p.isNew && !old) throw E('User not found.');
      if (lc === ADMIN) throw E('Admin (aranja14) is managed inside the tool only.');
      const role = ROLES.includes(x.role) && x.role !== 'Admin' ? x.role : (old ? old.role : 'Employee');
      const mcv = x.mc !== undefined ? x.mc : x.pcn;
      if (old) { Object.assign(old, { name, empId: S(x.id, 20), role, active: x.active === undefined ? old.active : !!x.active, pc: mcv === undefined ? old.pc : S(mcv, 40).trim().toUpperCase() });
        if (x.op !== undefined) old.opid = S(x.op, 20).trim().toUpperCase(); if (x.pr !== undefined) old.team = S(x.pr, 200).trim(); if (x.ml !== undefined) old.email = S(x.ml, 120).trim();
        if (p.old && lc(p.old) !== lc(msid)) { if (dup && dup !== old) throw E('This MSID is already in the list.'); old.msid = msid; } }
      else us.push({ msid, empId: S(x.id, 20), name, email: S(x.ml, 120).trim(), team: S(x.pr, 200).trim(), pc: S(mcv, 40).trim().toUpperCase(), opid: S(x.op, 20).trim().toUpperCase(), role, pw: '', validTill: '2027-12-31', active: x.active === undefined ? true : !!x.active, perms: newPerms(), created: new Date().toISOString() });
      await putF(t, 'users', us); await audit(t, 'HUB USER SAVE', msid + ' · ' + role); return {};
    }
    case 'removeUser': {
      if (String(p.msid).toLowerCase() === ADMIN) throw E('Admin cannot be removed.');
      const us = (await getF(t, 'users', [])).filter(u => String(u.msid).toLowerCase() !== String(p.msid).toLowerCase());
      await putF(t, 'users', us); await audit(t, 'HUB USER REMOVE', p.msid); return {};
    }
    case 'resetPw': case 'resetPc': {
      const us = await getF(t, 'users', []); const u = us.find(x => String(x.msid).toLowerCase() === String(p.msid).toLowerCase()); if (!u) throw E('User not found.');
      if (String(u.msid).toLowerCase() === ADMIN) throw E('Admin is managed inside the tool only.');
      if (a === 'resetPw') { u.pw = ''; u.dev = ''; } else { u.pc = ''; u.dev = ''; }
      await putF(t, 'users', us); await audit(t, a === 'resetPw' ? 'HUB PW RESET' : 'HUB PC RESET', u.msid); return {};
    }
    // ============================================
    // LOUDSPEAKER - ON / OFF / CLEAR OLD MESSAGE
    // ============================================

    case 'setAnn': {

      const enabled = !!p.on;

      const announcement = {
        on: enabled,
        text: enabled ? S(p.text, 2000) : '',
        at: new Date().toISOString()
      };

      // Save announcement state
      await kset(sk(t, 'ann'), announcement);

      // Audit announcement changes
      await audit(
        t,
        'HUB LOUDSPEAKER',
        enabled
          ? 'ON · ' + S(p.text, 120)
          : 'OFF · Announcement cleared'
      );

      return {
        ok: true,
        on: announcement.on,
        text: announcement.text
      };

    }

    // ============================================
    // LOGS - EXISTING LOGIC UNCHANGED
    // ============================================

    case 'reqs': return (await kget(sk(t, 'reqs'))) || [];
    case 'reqDel': { const k = lc(p.e || p.k || p.msid); await kset(sk(t, 'reqs'), ((await kget(sk(t, 'reqs'))) || []).filter((q) => q.k !== k)); return {}; }
    case 'setOpts': { const o = await lopt(t); if (p.cname !== undefined) o.cname = S(p.cname, 80); if (p.cmail !== undefined) o.cmail = S(p.cmail, 120); if (p.join !== undefined) o.join = !!p.join; await kset(sk(t, 'lopt'), o); await audit(t, 'HUB SETTINGS', 'contact / requests'); return {}; }
    case 'toolGet': { const o = await lopt(t); return { vals: { selfreset: o.selfreset !== false, quick: +o.quick || 0, join: o.join !== false }, fields: [
      { k: 'selfreset', n: 'FORGOT PASSWORD (SELF RESET)', t: 'bool', note: 'User resets with MSID + EMP ID, only from his own linked PC' },
      { k: 'quick', n: 'QUICK LOGIN (DAYS, 0 = OFF)', t: 'number', min: 0, max: 90, w: 5, note: 'One-click login on the same PC, no password typing (a random key, never the password)' },
      { k: 'join', n: 'REQUEST ACCESS BUTTON ON LOGIN PAGE', t: 'bool' }] }; }
    case 'toolSet': { const o = await lopt(t), v = p.vals || {}; if (v.selfreset != null) o.selfreset = !!v.selfreset; if (v.join != null) o.join = !!v.join;
      if (v.quick != null) { const x = Math.round(+v.quick); if (!(x >= 0 && x <= 90)) throw E('Quick login: 0 to 90 days'); o.quick = x; } await kset(sk(t, 'lopt'), o); await audit(t, 'HUB TOOL OPTIONS', JSON.stringify(v).slice(0, 200)); return {}; }
    case 'logs': {

      const r = await q(
        'SELECT at, who, act, res FROM cr_ev WHERE tool = $1 ORDER BY id DESC LIMIT 5000',
        [t.id]
      );

      return r.map(x => ({
        at: x.at,
        u: x.who,
        a: x.act,
        d: x.res
      }));

    }
  
    case 'rpxInfo': {
      const us = await getF(t, 'users', []), sec = await getF(t, 'sec', {});
      const r = await q('SELECT count(*)::int AS n, min(at) AS a, max(at) AS b, count(DISTINCT ' + IST + '::date)::int AS d FROM cr_ev WHERE tool = $1', [t.id]);
      const dd = await q("SELECT count(*)::int AS n, min(k) AS a, max(k) AS b FROM cr_kv WHERE k LIKE $1", ['rpx:' + t.id + ':data:%']);
      return { dataDays: dd[0].n, dataFrom: dd[0].a ? String(dd[0].a).slice(('rpx:' + t.id + ':data:').length) : '', dataTo: dd[0].b ? String(dd[0].b).slice(('rpx:' + t.id + ':data:').length) : '', users: Array.isArray(us) ? us.length : 0, alerts: (sec.alerts || []).length, locked: Object.keys(sec.locked || {}).length, events: r[0].n, days: r[0].d, first: r[0].a, last: r[0].b, keepDays: LOG_DAYS };
    }
    case 'rpxGet': { const k = p.w === 'sec' ? 'sec' : 'users'; const v = await kget(sk(t, k)); return { text: v ? v.t : null, name: k === 'sec' ? 'UOM_RP_Security.rpx' : 'UOM_RP_Users.rpx' }; }
    case 'rpxDrop': { /* drag & drop: kind is found from the file content, not the file name */
      let o; try { o = await dec(p.text); } catch (e) { return { kind: 'bad', msg: 'Not a valid UOM Summary RP .rpx (or edited / corrupted)' }; }
      const over = !!p.overwrite;
      if (Array.isArray(o) && o.length && o[0] && o[0].action !== undefined) { const n = await importLogs(t, o); await audit(t, 'HUB RPX LOGS', n + ' log line(s)'); return { kind: 'logs', msg: n + ' log line(s) added (' + S(o[0].d, 10) + ')' }; }
      if (Array.isArray(o) && o.length && o[0] && o[0].msid !== undefined) {
        const us = await getF(t, 'users', []); const list = Array.isArray(us) ? us : []; let add = 0, upd = 0;
        for (const u of o) { const i = list.findIndex(x => String(x.msid).toLowerCase() === String(u.msid).toLowerCase()); if (i < 0) { list.push(u); add++; } else if (over) { if (String(u.msid).toLowerCase() === ADMIN) { if (u.pw) { list[i].pw = u.pw; upd++; } } else { list[i] = u; upd++; } } }
        await putF(t, 'users', list); await audit(t, 'HUB RPX USERS', add + ' added · ' + upd + ' replaced'); return { kind: 'users', msg: add + ' user(s) added' + (over ? ' · ' + upd + ' replaced' : ' · existing kept') };
      }
      if (o && !Array.isArray(o) && o.date && (Array.isArray(o.rep) || Array.isArray(o.uom))) {
        const d = S(o.date, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { kind: 'bad', msg: 'Data file has no valid date' };
        const cur = await getF(t, 'data:' + d, null);
        if (cur && !over && String(cur.savedAt || '') > String(o.savedAt || '')) return { kind: 'data', msg: d + ' · server copy is newer, kept (tick overwrite to replace)' };
        await putF(t, 'data:' + d, o); return { kind: 'data', msg: d + ' saved on server' };
      }
      if (o && !Array.isArray(o) && !o.rep && !o.uom && (o.locked || o.fails || o.alerts)) {
        const cur = await getF(t, 'sec', { fails: {}, locked: {}, alerts: [] }); cur.alerts = Array.isArray(cur.alerts) ? cur.alerts : [];
        const seen = new Set(cur.alerts.map(x => x.t + '|' + x.type + '|' + x.msid + '|' + x.msg)); let add = 0;
        for (const x of (Array.isArray(o.alerts) ? o.alerts : [])) { const k = x.t + '|' + x.type + '|' + x.msid + '|' + x.msg; if (!seen.has(k)) { cur.alerts.push(x); seen.add(k); add++; } }
        cur.alerts = cur.alerts.slice(0, 300); cur.locked = Object.assign({}, o.locked || {}, cur.locked || {}); cur.fails = Object.assign({}, o.fails || {}, cur.fails || {});
        await putF(t, 'sec', cur); await audit(t, 'HUB RPX SECURITY', add + ' alert(s) added'); return { kind: 'security', msg: add + ' alert(s) added · locks merged' };
      }
      if (o && !Array.isArray(o) && o.th && o.mail) { await putF(t, 'cfg', o); await audit(t, 'HUB RPX CONFIG', 'settings replaced'); return { kind: 'config', msg: 'Settings replaced' }; }
      if (o && o.snaps) return { kind: 'skip', msg: 'Old tool backup: not needed on server (Control Room backs up to your folder)' };
      return { kind: 'skip', msg: 'Not a Users / Security / Log / Data / Settings file' };
    }
    case 'exportAll': { /* for folder backup: every stored file as .rpx text */
      const files = []; for (const [k, n] of [['users', 'UOM_RP_Users.rpx'], ['sec', 'UOM_RP_Security.rpx'], ['cfg', 'UOM_RP_Config.rpx']]) { const v = await kget(sk(t, k)); if (v) files.push({ path: n, text: v.t }); }
      const pre = 'rpx:' + t.id + ':data:'; const r = await q('SELECT k FROM cr_kv WHERE k LIKE $1 ORDER BY k', [pre + '%']);
      const from = /^\d{4}-\d{2}-\d{2}$/.test(p.from || '') ? p.from : '0000-00-00';
      for (const x of r) { const d = String(x.k).slice(pre.length); if (d < from) continue; const v = await kget(x.k); if (v) files.push({ path: 'Data/' + d + '.rpx', text: v.t, d }); }
      return { files };
    }
    case 'delData': { /* only after backup: server Data files up to a date */
      const upto = /^\d{4}-\d{2}-\d{2}$/.test(p.upto || '') ? p.upto : ''; if (!upto) throw E('Choose a date.');
      const pre = 'rpx:' + t.id + ':data:'; const r = await q('SELECT k FROM cr_kv WHERE k LIKE $1', [pre + '%']); let n = 0;
      for (const x of r) { if (String(x.k).slice(pre.length) <= upto) { await kdel(x.k); n++; } }
      await audit(t, 'HUB DATA DELETED', 'up to ' + upto + ' · ' + n + ' day file(s) (after backup)'); return { n };
    }
    case 'delLogs': { /* only after backup: removes server log events up to a date (IST) */
      const upto = /^\d{4}-\d{2}-\d{2}$/.test(p.upto || '') ? p.upto : ''; if (!upto) throw E('Choose a date.');
      const r = await q('WITH d AS (DELETE FROM cr_ev WHERE tool = $1 AND ' + IST + '::date <= $2::date RETURNING 1) SELECT count(*)::int AS n FROM d', [t.id, upto]);
      await audit(t, 'HUB LOGS DELETED', 'up to ' + upto + ' · ' + r[0].n + ' line(s) (after backup)'); return { n: r[0].n };
    }
    case 'server': { const z = await q("SELECT coalesce(sum(octet_length(v)),0)::bigint AS b FROM cr_kv WHERE k LIKE $1", ['rpx:' + t.id + ':%']); return { idx: {}, bk: {}, rs: {}, keepDays: 0, cfgBytes: +z[0].b }; }
    case 'stats': return { d: p.d || '', users: 0, sheets: {}, month: {} };
    case 'range': return { days: [], heads: [], expected: [] };
    case 'day': return { ent: {}, leave: {}, expected: [] };
    default: return {};
  }
}
