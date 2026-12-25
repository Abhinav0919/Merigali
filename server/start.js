/* Starts MeriGali on your computer. The first run makes a .env file with a team password. */
import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import dotenv from 'dotenv';
import { openDb } from './db.js';
import { makeApp } from './app.js';

if (!existsSync('.env') && !process.env.ADMIN_PASSWORD) {
  const password = randomBytes(6).toString('hex');
  writeFileSync('.env', `ADMIN_PASSWORD=${password}\nSESSION_SECRET=${randomBytes(32).toString('hex')}\nPORT=3000\n`, { mode: 0o600 }); // only you can read it
  console.log(`\nMade a .env file. Your team password is: ${password}\nYou can change it in .env.\n`);
}
dotenv.config({ quiet: true });
const db = await openDb();
const port = process.env.PORT || 3000;
makeApp(() => db, { password: process.env.ADMIN_PASSWORD, secret: process.env.SESSION_SECRET })
  .listen(port, () => console.log(`MeriGali is running at http://localhost:${port}\nTeam panel: http://localhost:${port}/admin`));
