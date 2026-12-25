import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { openDb } from '../server/db.js';
import { makeApp } from '../server/app.js';
import { makePlan } from '../public/shared/plan.js';
import { CITIES } from '../public/shared/tables.js';

let server, base, db;
before(async () => {
  db = await openDb(':memory:');
  server = makeApp(() => db, { password: 'test-password', secret: 'test-secret' }).listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://localhost:${server.address().port}`;
});
after(() => { server.close(); db.close(); });

async function call(method, path, body, cookie) {
  const r = await fetch(base + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] };
}
const shop = { kind: 'shop', city: 'meerut', name: "Gupta's <b>Store</b>", phone: '98765 43210', area: 'L Block', what: 'Groceries' };

test('a city page has every section', async () => {
  for (const id of Object.keys(CITIES)) {
    const { body } = await call('GET', '/city/' + id);
    for (const part of ['fares', 'shops', 'places', 'stays', 'foods', 'markets', 'events', 'contacts', 'hospitals']) assert.ok(body[part].length, `${id} ${part}`);
  }
  assert.equal((await call('GET', '/city/agra')).status, 404);
});
test('no section shows the same lines in two cities', async () => {
  const pages = await Promise.all(Object.keys(CITIES).map(async id => (await call('GET', '/city/' + id)).body));
  const text = { fares: f => f.start + f.finish, shops: s => s.name, places: p => p.name, stays: s => s.name, foods: f => f.name, markets: m => m.name, events: e => e.name, hospitals: h => h.name };
  for (const part in text) { const all = pages.flatMap(p => p[part].map(text[part])); assert.equal(new Set(all).size, all.length, part); }
  assert.ok(!JSON.stringify(pages.filter(p => p.city.id !== 'meerut')).match(/Tejgarhi|Meerut/), 'Meerut text in another city');
});
test('the team panel is closed without a login', async () => {
  for (const [m, p] of [['GET', '/admin/summary'], ['GET', '/admin/requests'], ['POST', '/admin/shops'], ['PUT', '/admin/shops/1'], ['DELETE', '/admin/shops/1'], ['POST', '/admin/requests/1/approve']])
    assert.equal((await call(m, p, m === 'GET' ? undefined : {})).status, 401, p);
  assert.equal((await call('GET', '/admin/summary', undefined, 'merigali_team=9999999999999.fake')).status, 401);
  assert.equal((await call('POST', '/admin/login', { password: 'wrong' })).status, 401);
});
test('shop request: checked, waits, approved, appears', async () => {
  const bad = await call('POST', '/requests', { ...shop, phone: '123' });
  assert.equal(bad.status, 422); assert.ok(bad.body.errors.phone);
  assert.equal((await call('POST', '/requests', { ...shop, status: 'approved' })).status, 201);
  const names = async () => (await call('GET', '/city/meerut')).body.shops.map(s => s.name);
  assert.ok(!(await names()).includes(shop.name), 'must not show before approval');
  const { cookie } = await call('POST', '/admin/login', { password: 'test-password' });
  const [request] = (await call('GET', '/admin/requests', undefined, cookie)).body;
  assert.equal(request.status, 'new', 'a visitor cannot approve themselves');
  assert.equal((await call('POST', `/admin/requests/${request.id}/approve`, {}, cookie)).status, 200);
  assert.equal((await call('POST', `/admin/requests/${request.id}/approve`, {}, cookie)).status, 409);
  assert.ok((await names()).includes(shop.name));
});
test('fare reports change the fare only after approval, using the middle value', async () => {
  const { cookie } = await call('POST', '/admin/login', { password: 'test-password' });
  for (const paid of [50, 60, 400]) assert.equal((await call('POST', '/reports', { city: 'meerut', start: 'begumpul', finish: 'Tejgarhi', paid, mode: 'full' })).status, 201);
  const fare = async () => (await call('GET', '/city/meerut')).body.fares.find(f => f.start === 'Begumpul').riders.full;
  assert.equal(await fare(), undefined);
  for (const r of (await call('GET', '/admin/reports', undefined, cookie)).body) await call('POST', `/admin/reports/${r.id}/approve`, {}, cookie);
  assert.deepEqual(await fare(), { paid: 60, count: 3 });
});
test('the team can add, edit, hide and delete', async () => {
  const { cookie } = await call('POST', '/admin/login', { password: 'test-password' });
  const { body: { id } } = await call('POST', '/admin/stays', { city: 'jaipur', name: 'Test', kind: 'Hotel', area: 'X' }, cookie);
  const shown = async () => (await call('GET', '/city/jaipur')).body.stays.some(s => s.id === id);
  assert.ok(await shown());
  assert.equal((await call('PUT', `/admin/stays/${id}`, { city: 'jaipur', name: 'Test', kind: 'Hotel', area: 'X', live: false }, cookie)).status, 200);
  assert.ok(!await shown());
  assert.equal((await call('DELETE', `/admin/stays/${id}`, {}, cookie)).status, 200);
  assert.equal((await call('POST', '/admin/tries', {}, cookie)).status, 404);
  assert.equal((await call('DELETE', '/admin/cities/meerut', {}, cookie)).status, 405);
});
test('plans fit the time and opening hours', async () => {
  for (const id of Object.keys(CITIES)) for (const hours of [3, 5, 8]) for (const start of [9 * 60, 13 * 60]) {
    const city = (await call('GET', '/city/' + id)).body, plan = makePlan(city, hours, start);
    assert.ok(plan, `${id} ${hours}h`);
    assert.ok(plan.stops.at(-1).arrive <= start + hours * 60);
    for (const s of plan.stops.filter(s => s.type === 'place')) { const p = city.places.find(p => p.name === s.name); assert.ok(s.arrive >= p.opens * 60 && s.leave <= p.closes * 60); }
  }
});
test('a place that is shut today is left out of the plan', async () => {
  const delhi = (await call('GET', '/city/delhi')).body, names = day => makePlan(delhi, 9, 9 * 60, day).stops.map(s => s.name);
  const lotus = { ...delhi, places: delhi.places.filter(p => p.name === 'Lotus Temple') };
  assert.ok(makePlan(lotus, 9, 9 * 60, 2)); assert.equal(makePlan(lotus, 9, 9 * 60, 1), null); assert.ok(!names(1).includes('Lotus Temple'));
});
test('an older database gets the new cities and keeps what the team changed', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'merigali-')), 'old.db'), old = await openDb('file:' + file);
  for (const t of ['fares', 'shops', 'places']) for (const r of await old.all(t, { city: 'varanasi' })) await old.remove(t, r.id);
  await old.remove('cities', 'varanasi'); await old.update('cities', 'meerut', { intro: 'Edited' }); old.close();
  const now = await openDb('file:' + file);
  assert.ok((await now.all('places', { city: 'varanasi' })).length);
  assert.equal((await now.get('cities', 'meerut')).intro, 'Edited');
  assert.equal((await now.all('places', { city: 'delhi' })).length, 6);
  now.close();
});
test('the Vercel entry works with only a password set, and keeps its cookie secret', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'merigali-')), 'v.db');
  const [one, two] = await Promise.all([openDb('file:' + file), openDb('file:' + file).catch(() => null)]);
  assert.equal((await one.all('cities')).length, 5); assert.equal(await one.secret(), await one.secret());
  one.close(); two?.close();
  Object.assign(process.env, { DATABASE_URL: 'file:' + file, ADMIN_PASSWORD: 'vercel-password' }); delete process.env.SESSION_SECRET;
  const { default: handler } = await import('../api/index.js'), site = createServer(handler).listen(0);
  await new Promise(r => site.once('listening', r));
  const url = `http://localhost:${site.address().port}/api`;
  assert.equal((await (await fetch(url + '/city/varanasi')).json()).city.name, 'Varanasi');
  const login = password => fetch(url + '/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
  assert.equal((await login('wrong-password')).status, 401);
  const good = await login('vercel-password'); assert.equal(good.status, 200); assert.match(good.headers.get('set-cookie'), /HttpOnly.*Secure/);
  site.close();
});
test('changing the password logs everyone out, and a weak password keeps login off', async () => {
  const { cookie } = await call('POST', '/admin/login', { password: 'test-password' });
  assert.equal((await call('GET', '/admin/summary', undefined, cookie)).status, 200);
  for (const [password, status] of [['another-password', 401], ['short', 503]]) {
    const other = makeApp(() => db, { password, secret: 'test-secret' }).listen(0);
    await new Promise(r => other.once('listening', r));
    const at = `http://localhost:${other.address().port}/api/admin`;
    assert.equal((await fetch(at + '/summary', { headers: { cookie } })).status, 401);
    const r = await fetch(at + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"test-password"}' });
    assert.equal(r.status, status);
    other.close();
  }
});
test('logging out also ends a copy of the cookie', async () => {
  const { cookie } = await call('POST', '/admin/login', { password: 'test-password' });
  assert.equal((await call('GET', '/admin/summary', undefined, cookie)).status, 200);
  await call('POST', '/admin/logout', {}, cookie);
  assert.equal((await call('GET', '/admin/summary', undefined, cookie)).status, 401);
});
test('many logins at the same moment still get only five tries', async () => {
  const many = await Promise.all(Array.from({ length: 30 }, () => call('POST', '/admin/login', { password: 'no' })));
  assert.equal(many.filter(r => r.status === 401).length, 5);
});
test('login locks after five wrong tries', async () => {
  let last; for (let i = 0; i < 7; i++) last = await call('POST', '/admin/login', { password: 'no' });
  assert.equal(last.status, 429);
});
test('one visitor cannot flood the database with reads, and safety headers are set', async () => {
  const app = makeApp(() => db, { password: 'test-password', secret: 'test-secret' }).listen(0);
  await new Promise(r => app.once('listening', r));
  const url = `http://localhost:${app.address().port}/api/city/delhi`, all = [];
  for (let i = 0; i < 260; i++) all.push((await fetch(url)).status);
  assert.equal(all[0], 200); assert.ok(all.includes(429));
  const h = (await fetch(url, { headers: { origin: 'https://other.example' } })).headers;
  assert.equal(h.get('access-control-allow-origin'), null, 'other sites cannot read the API');
  for (const part of ["object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"]) assert.ok(h.get('content-security-policy').includes(part));
  app.close();
});
