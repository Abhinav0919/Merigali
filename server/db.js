/* Keeps the data. On your laptop it is one file, merigali.db.
   Online it uses a free Turso database with the same code. Vercel's Turso add-on sets the TURSO_ names by itself. */
import { createClient } from '@libsql/client';
import { tables } from '../public/shared/tables.js';
import { seed } from '../public/shared/seed.js';
import { randomBytes } from 'node:crypto';

const SQL = { int: 'INTEGER', number: 'REAL', yesno: 'INTEGER' };
const named = name => { if (!Object.hasOwn(tables, name)) throw new Error(`No table called ${name}`); return name; };
const columns = name => new Set(['id', 'live', ...tables[named(name)].fields.map(f => f[0])]);

export async function openDb(url = process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || 'file:merigali.db', authToken = process.env.DATABASE_TOKEN || process.env.TURSO_AUTH_TOKEN) {
  const sql = createClient({ url, authToken });
  const run = async (text, args = []) => (await sql.execute({ sql: text, args }));
  const plain = result => result.rows.map(r => ({ ...r }));
  // Column names come only from tables.js. Values always go in as ? so they can never become SQL.
  const pick = (name, row) => Object.entries(row).filter(([k]) => columns(name).has(k));

  const db = {
    async all(name, where = {}) {
      const w = pick(name, where);
      return plain(await run(`SELECT * FROM ${named(name)}${w.length ? ' WHERE ' + w.map(([k]) => `${k} = ?`).join(' AND ') : ''} ORDER BY rowid`, w.map(([, v]) => v)));
    },
    async get(name, id) { return plain(await run(`SELECT * FROM ${named(name)} WHERE id = ?`, [id]))[0]; },
    async insert(name, row) {
      const p = pick(name, row);
      const r = await run(`INSERT INTO ${named(name)} (${p.map(([k]) => k)}) VALUES (${p.map(() => '?')})`, p.map(([, v]) => v));
      return Number(r.lastInsertRowid);
    },
    async update(name, id, row) {
      const p = pick(name, row).filter(([k]) => k !== 'id');
      await run(`UPDATE ${named(name)} SET ${p.map(([k]) => `${k} = ?`)} WHERE id = ?`, [...p.map(([, v]) => v), id]);
    },
    async remove(name, id) { await run(`DELETE FROM ${named(name)} WHERE id = ?`, [id]); },

    /* Counts tries per visitor, to stop spam and password guessing. True means "too many". */
    async tooMany(who, limit, minutes) {
      const now = Date.now();
      await run('DELETE FROM tries WHERE time < ?', [now - 864e5]);
      // Written down first and counted after, so many tries sent at the same moment cannot slip past
      const { lastInsertRowid } = await run('INSERT INTO tries (who, time) VALUES (?, ?)', [who, now]);
      const { n } = plain(await run('SELECT COUNT(*) AS n FROM tries WHERE who = ? AND time > ?', [who, now - minutes * 6e4]))[0];
      if (n > limit) await run('DELETE FROM tries WHERE rowid = ?', [lastInsertRowid]); // a refused try does not make the wait longer
      return n > limit;
    },
    /* Signs the login cookies. Made once and kept here, so nobody has to invent or type it. */
    async secret() {
      await run("INSERT OR IGNORE INTO settings (name, value) VALUES ('secret', ?)", [randomBytes(32).toString('hex')]);
      return plain(await run("SELECT value FROM settings WHERE name = 'secret'"))[0].value;
    },
    /* Logins that were ended. They are cleared after a day, and a login only lasts 8 hours. */
    async mark(who) { await run('INSERT INTO tries (who, time) VALUES (?, ?)', [who, Date.now()]); },
    async marked(who) { return !!(await run('SELECT 1 FROM tries WHERE who = ? LIMIT 1', [who])).rows.length; },
    async forget(who) { await run('DELETE FROM tries WHERE who = ?', [who]); },
    close: () => sql.close()
  };

  await sql.batch([...Object.entries(tables).map(([name, t]) => {
    const id = t.fixed ? 'id TEXT PRIMARY KEY' : 'id INTEGER PRIMARY KEY AUTOINCREMENT';
    return `CREATE TABLE IF NOT EXISTS ${name} (${[id, ...t.fields.map(([c, , type]) => `${c} ${SQL[type] ?? 'TEXT'}`), 'live INTEGER NOT NULL DEFAULT 1']})`;
  }), 'CREATE TABLE IF NOT EXISTS tries (who TEXT, time INTEGER)', 'CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT)'], 'write');
  // A field added to tables.js later is added to an older database here
  for (const [name, t] of Object.entries(tables)) {
    const have = plain(await run(`PRAGMA table_info(${name})`)).map(c => c.name);
    for (const [c, , type] of t.fields) if (!have.includes(c)) await run(`ALTER TABLE ${name} ADD COLUMN ${c} ${SQL[type] ?? 'TEXT'}`);
  }
  // Starting data. An older database also gets the cities it does not have yet; what the team edited stays as it is.
  const known = (await db.all('cities')).map(c => c.id), empty = !known.length;
  const rows = Object.keys(seed).sort((a, b) => (b === 'cities') - (a === 'cities')).flatMap(name => seed[name]
    .filter(row => { const place = name === 'cities' ? row.id : row.city; return place === 'all' ? empty : !known.includes(place); })
    .map(row => { const p = pick(name, { ...row, live: 1 }); return { sql: `INSERT INTO ${name} (${p.map(([k]) => k)}) VALUES (${p.map(() => '?')})`, args: p.map(([, v]) => v) }; }));
  // All or nothing. If two servers start together, the second one fails on the first city, and that is fine.
  if (rows.length) await sql.batch(rows, 'write').catch(async err => { if ((await db.all('cities')).length === known.length) throw err; });
  return db;
}
