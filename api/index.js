/* Runs the same server on Vercel. The only setting it needs from a person is ADMIN_PASSWORD. */
import { openDb } from '../server/db.js';
import { makeApp } from '../server/app.js';
import { TEAM_INBOX } from '../public/shared/mail.js';

let app;
async function build() {
  const db = await openDb();
  return makeApp(() => db, { password: process.env.ADMIN_PASSWORD, secret: process.env.SESSION_SECRET || await db.secret(), inbox: process.env.TEAM_INBOX || TEAM_INBOX, secure: true });
}
export default async function handler(req, res) {
  try { app ??= build(); (await app)(req, res); }
  catch (err) {
    app = undefined; console.error(err);
    res.statusCode = 503; res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'The database is not connected yet. The README shows how.' }));
  }
}
