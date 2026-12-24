/* Only for the online preview: keeps data in this browser, with the same rules as the server. */
import { handle } from '../shared/core.js';
import { seed } from '../shared/seed.js';

const KEY = 'merigali-preview-4';
let data, team = false; // the real password check is in server/app.js
const fresh = t => seed[t].map((r, i) => ({ id: i + 1, live: 1, ...r }));
const load = () => { try { const saved = localStorage.getItem(KEY); if (saved) return JSON.parse(saved); } catch { /* storage may be blocked */ }
  return data ?? { next: 1000, ...Object.fromEntries(Object.keys(seed).map(t => [t, fresh(t)])), requests: [], reports: [] }; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* kept in memory only */ } };
const db = {
  all: async (t, where = {}) => data[t].filter(r => Object.entries(where).every(([k, v]) => r[k] === v)),
  get: async (t, id) => data[t].find(r => String(r.id) === String(id)),
  insert: async (t, row) => { const id = data.next++; data[t].push({ id, ...row }); save(); return id; },
  update: async (t, id, row) => { Object.assign(data[t].find(r => String(r.id) === String(id)), row); save(); },
  remove: async (t, id) => { data[t] = data[t].filter(r => String(r.id) !== String(id)); save(); }
};
export async function answer(method, path, body = {}) {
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
