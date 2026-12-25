/* Runs the same server on Vercel. */
import { openDb } from '../server/db.js';
import { makeApp } from '../server/app.js';

let db;
const getDb = () => db ??= openDb().catch(err => { db = undefined; throw err; });
export default makeApp(getDb, { password: process.env.ADMIN_PASSWORD, secret: process.env.SESSION_SECRET, inbox: process.env.TEAM_INBOX, secure: true });
