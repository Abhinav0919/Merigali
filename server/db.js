/* Keeps the data. On your laptop it is one file, merigali.db.
   Online it uses a free Turso database with the same code. Vercel's Turso add-on sets the TURSO_ names by itself. */
import { createClient } from '@libsql/client';
import { tables } from '../public/shared/tables.js';
import { seed } from '../public/shared/seed.js';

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
      const { n } = plain(await run('SELECT COUNT(*) AS n FROM tries WHERE who = ? AND time > ?', [who, now - minutes * 6e4]))[0];
      if (n >= limit) return true;
      await run('INSERT INTO tries (who, time) VALUES (?, ?)', [who, now]);
      return false;
    },
    async forget(who) { await run('DELETE FROM tries WHERE who = ?', [who]); },
    close: () => sql.close()
  };

  for (const [name, t] of Object.entries(tables)) {
    const id = t.fixed ? 'id TEXT PRIMARY KEY' : 'id INTEGER PRIMARY KEY AUTOINCREMENT';
    await run(`CREATE TABLE IF NOT EXISTS ${name} (${[id, ...t.fields.map(([c, , type]) => `${c} ${SQL[type] ?? 'TEXT'}`), 'live INTEGER NOT NULL DEFAULT 1']})`);
  }
  // A field added to tables.js later is added to an older database here
  for (const [name, t] of Object.entries(tables)) {
    const have = plain(await run(`PRAGMA table_info(${name})`)).map(c => c.name);
    for (const [c, , type] of t.fields) if (!have.includes(c)) await run(`ALTER TABLE ${name} ADD COLUMN ${c} ${SQL[type] ?? 'TEXT'}`);
  }
  await run('CREATE TABLE IF NOT EXISTS tries (who TEXT, time INTEGER)');
  // Starting data. An older database also gets the cities it does not have yet; what the team edited stays as it is.
  const known = (await db.all('cities')).map(c => c.id), empty = !known.length;
  for (const name in seed) for (const row of seed[name]) {
    const place = name === 'cities' ? row.id : row.city;
    if (place === 'all' ? empty : !known.includes(place)) await db.insert(name, { ...row, live: 1 });
  }
  return db;
}
