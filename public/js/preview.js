/* Used on GitHub Pages, where there is no server. City pages come from the files, with the same rules as the server.
   Forms are emailed to the team and nothing is kept. There is no team login here. */
import { handle } from '../shared/core.js';
import { seed } from '../shared/seed.js';
import { TEAM_INBOX, mailTeam } from '../shared/mail.js';

const data = { reports: [], ...Object.fromEntries(Object.keys(seed).map(t => [t, seed[t].map((r, i) => ({ id: i + 1, live: 1, ...r }))])) };
let row; // core.js checks the form; "insert" only hands us the clean row
const db = {
  all: async (t, where = {}) => data[t].filter(r => Object.entries(where).every(([k, v]) => r[k] === v)),
  get: async (t, id) => data[t].find(r => String(r.id) === String(id)),
  insert: async (t, clean) => { row = clean; }
};
export async function answer(method, path, body = {}) {
  if (path.startsWith('/admin')) throw Object.assign(new Error('Team login needs the server, so it is not on this address.'), { status: 503 });
  const r = await handle(db, { method, path, body, admin: false });
  if (r.status >= 400) throw Object.assign(new Error(r.body.error), { status: r.status, errors: r.body.errors });
  if (method === 'POST') try { await mailTeam(TEAM_INBOX, path.slice(1), row); }
  catch { throw Object.assign(new Error('We could not send this. Your details are still here, so please try again in a minute.'), { status: 502 }); }
  return structuredClone(r.body);
}
