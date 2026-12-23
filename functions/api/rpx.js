/* UOM Summary RP · own server (Cloudflare Pages Functions)  POST /api/rpx
   Same login / users / data code as the Control Room (_rep.js), same Neon database (DATABASE_URL = alpha-control-room).
   The tool's CONTROL KEY must match the key saved in Control Room > TOOLS & LINKS, and the page must be the saved link. */
import { init, tools, send, body, E, pages } from './_lib.js';
import { repApi, isRep } from './_rep.js';

const OLD = ['https://akrepricingalphanextgeneclipsev2307.vercel.app', 'https://akshayranjan-art.github.io'];
function originOk(t, origin, host) {
  try {
    const saved = t.url ? new URL(t.url) : null;
    if (origin) return (saved && saved.origin.toLowerCase() === String(origin).toLowerCase()) || OLD.includes(String(origin).toLowerCase());
    return !!saved && String(host || '').toLowerCase() === saved.host.toLowerCase(); /* same-site call without an Origin header */
  } catch (e) { return false; }
}
async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'POST') return send(res, { ok: 1, r: { ok: 1, own: 1 } });
    await init(); const b = body(req);
    const key = String(b.key || '');
    const t = (await tools()).find((x) => isRep(x) && x.key && x.key === key);
    if (!t) throw E('bad key (set the CONTROL KEY of UOM SUMMARY RP in Control Room > TOOLS & LINKS)', 403);
    if (!originOk(t, origin, req.headers.host)) throw E('This page is not the saved link of ' + t.name + '.', 403);
    send(res, { ok: 1, r: await repApi(t, b) });
  } catch (e) { send(res, { ok: 0, err: e.message || 'Error', code: e.code || 400 }); }
}
export const onRequest = pages(handler);
