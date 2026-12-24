/* The rules of MeriGali. This file does not know where data is kept:
   it is given a "db" with all, get, insert, update and remove.
   The server passes a real SQL database; the preview passes the browser's storage. */
import { tables, check } from './tables.js';

const ok = (body, status = 200) => ({ status, body });
const no = (status, error, errors) => ({ status, body: { error, errors } });
const middle = list => { const s = [...list].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : Math.round((s[i - 1] + s[i]) / 2); };
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const PHONE = /^(\+?91|0)?[6-9]\d{9}$/;

/* Adds what riders really paid to the fare list */
function withReports(fares, reports) {
  const list = fares.map(f => ({ ...f, riders: {} }));
  for (const r of reports) {
    let f = list.find(x => same(x.start, r.start) && same(x.finish, r.finish));
    if (!f) list.push(f = { start: r.start, finish: r.finish, riders: {}, source: 'Reported by riders' });
    (f.riders[r.mode] ??= []).push(r.paid);
  }
  for (const f of list) for (const mode in f.riders) f.riders[mode] = { paid: middle(f.riders[mode]), count: f.riders[mode].length };
  return list;
}

async function cityPage(db, id) {
  const city = await db.get('cities', id);
  if (!city) return no(404, 'We do not cover this city yet.');
  const names = ['fares', 'shops', 'places', 'stays', 'foods', 'markets', 'events'];
  const lists = await Promise.all(names.map(n => db.all(n, { city: id, live: 1 })));
  const page = { city, ...Object.fromEntries(names.map((n, i) => [n, lists[i]])) };
  const [everywhere, local, reports] = await Promise.all([
    db.all('contacts', { city: 'all', live: 1 }), db.all('contacts', { city: id, live: 1 }),
    db.all('reports', { city: id, status: 'approved' })]);
  page.fares = withReports(page.fares, reports);
  return ok({ ...page, contacts: everywhere, hospitals: local });
}

async function visitorSends(db, table, body) {
  const { row, errors } = check(table, { ...body, status: 'new', created_at: new Date().toISOString() });
  if (table === 'requests' && row.phone && !PHONE.test(row.phone.replace(/[\s-]/g, ''))) errors.phone = 'Enter a 10-digit mobile number.';
  if (table === 'reports' && row.paid !== null && !(row.paid >= 5 && row.paid <= 2000)) errors.paid = 'Enter an amount between ₹5 and ₹2000.';
  if (Object.keys(errors).length) return no(422, 'Please check the marked boxes.', errors);
  await db.insert(table, { ...row, live: 1 });
  return ok({ saved: true }, 201);
}

async function decide(db, table, id, action) {
  const item = await db.get(table, id);
  if (!item) return no(404, 'This was already removed.');
  if (item.status !== 'new') return no(409, `This was already ${item.status}.`);
  const status = action === 'approve' ? 'approved' : 'rejected';
  if (status === 'approved' && table === 'requests') { // an approved request becomes a real listing
    const { city, name, area, what, phone } = item;
    await (item.kind === 'stay'
      ? db.insert('stays', { city, name, area, note: what, phone, kind: 'Hotel', live: 1 })
      : db.insert('shops', { city, name, area, what, phone, live: 1 }));
  }
  await db.update(table, id, { status });
  return ok({ status });
}

export async function handle(db, { method, path, body, admin }) {
  const [first, a, b, c] = path.split('/').filter(Boolean);
  if (method === 'GET' && first === 'city') return cityPage(db, a);
  if (method === 'POST' && (first === 'requests' || first === 'reports')) return visitorSends(db, first, body);
  if (first !== 'admin') return no(404, 'Not found.');

  if (!admin) return no(401, 'Please log in.');
  if (method === 'GET' && a === 'summary') {
    const counts = {};
    for (const name in tables) counts[name] = (await db.all(name, tables[name].inbox ? { status: 'new' } : {})).length;
    return ok(counts);
  }
  if (!Object.hasOwn(tables, a ?? '')) return no(404, 'Not found.');
  const table = tables[a];
  if (method === 'GET' && !b) return ok(await db.all(a));
  if (method === 'POST' && table.inbox && (c === 'approve' || c === 'reject')) return decide(db, a, b, c);
  if (method === 'DELETE' && b && !table.fixed) { await db.remove(a, b); return ok({ removed: true }); }
  if (((method === 'POST' && !b && !table.fixed) || (method === 'PUT' && b)) && !table.inbox) {
    const { row, errors } = check(a, body);
    if (Object.keys(errors).length) return no(422, 'Please check the marked boxes.', errors);
    row.live = body.live === undefined || body.live ? 1 : 0;
    if (method === 'POST') return ok({ id: await db.insert(a, row) }, 201);
    if (!await db.get(a, b)) return no(404, 'This was already removed.');
    await db.update(a, b, row);
    return ok({ id: b });
  }
  return no(405, 'Not allowed.');
}
