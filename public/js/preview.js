/* Used where there is no server, with the same rules as the server.
   On GitHub Pages, forms are emailed to the team and nothing is kept. In the private preview, data stays in this browser. */
import { handle } from '../shared/core.js';
import { seed } from '../shared/seed.js';
import { TEAM_INBOX, mailTeam } from '../shared/mail.js';

const KEY = 'merigali-preview-4', pages = document.documentElement.dataset.preview === 'pages';
let data, team = false; // the real password check is in server/app.js
const fresh = t => seed[t].map((r, i) => ({ id: i + 1, live: 1, ...r }));
const load = () => { if (!pages) try { const saved = localStorage.getItem(KEY); if (saved) return JSON.parse(saved); } catch { /* storage may be blocked */ }
  return data ?? { next: 1000, ...Object.fromEntries(Object.keys(seed).map(t => [t, fresh(t)])), requests: [], reports: [] }; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* kept in memory only */ } };
const db = {
  all: async (t, where = {}) => data[t].filter(r => Object.entries(where).every(([k, v]) => r[k] === v)),
  get: async (t, id) => data[t].find(r => String(r.id) === String(id)),
  insert: async (t, row) => { const id = data.next++; data[t].push({ id, ...row }); save(); return id; },
  update: async (t, id, row) => { Object.assign(data[t].find(r => String(r.id) === String(id)), row); save(); },
  remove: async (t, id) => { data[t] = data[t].filter(r => String(r.id) !== String(id)); save(); }
};
async function email(path, body) {
  let row; // core.js checks the form; "insert" only hands us the clean row
  const r = await handle({ insert: async (t, clean) => { row = clean; } }, { method: 'POST', path, body, admin: false });
  if (r.status >= 400) throw Object.assign(new Error(r.body.error), { status: r.status, errors: r.body.errors });
  try { await mailTeam(TEAM_INBOX, path.slice(1), row); }
  catch { throw Object.assign(new Error('We could not send this. Your details are still here, so please try again in a minute.'), { status: 502 }); }
  return r.body;
}
export async function answer(method, path, body = {}) {
  if (pages && path.startsWith('/admin')) throw Object.assign(new Error('Team login needs the server, so it is not on this address.'), { status: 503 });
  if (pages && method === 'POST') return email(path, body);
  data = load(); // read again each time, because the team panel may have changed it
  if (path === '/admin/logout') { team = false; return {}; }
  if (path === '/admin/login') {
    if (body.password !== 'platform9') throw Object.assign(new Error('Wrong password.'), { status: 401 });
    team = true; return {};
  }
  const r = await handle(db, { method, path, body, admin: team });
  if (r.status >= 400) throw Object.assign(new Error(r.body.error), { status: r.status, errors: r.body.errors });
  return structuredClone(r.body);
}
