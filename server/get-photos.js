/* Downloads the missing place photos from Wikimedia Commons: npm run photos
   It follows their rules: says who is asking, asks for one photo at a time, and stops when told to. */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import dotenv from 'dotenv';
import { openDb } from './db.js';
import { photos } from '../public/shared/photos.js';
import { credit, photoOf } from '../public/shared/seed.js';

dotenv.config({ quiet: true });
const HOST = process.env.PHOTO_HOST || 'https://upload.wikimedia.org';
const PAUSE = Number(process.env.PHOTO_PAUSE ?? 5000);
const folder = new URL('../public/', import.meta.url);
/* Commons keeps each file in a folder named after the start of its MD5 code */
function address(file) {
  const name = file.replaceAll(' ', '_'), code = createHash('md5').update(name).digest('hex'), path = `${code[0]}/${code.slice(0, 2)}/${encodeURIComponent(name)}`;
  return file === photos['st-johns'].file ? `${HOST}/wikipedia/commons/${path}` // this one is smaller than 960 pixels
    : `${HOST}/wikipedia/commons/thumb/${path}/960px-${encodeURIComponent(name)}`;
}

const missing = Object.entries(photos).filter(([, p]) => !p.ready);
let done = 0;
for (const [id, p] of missing) {
  const get = () => fetch(address(p.file), { headers: { 'User-Agent': 'MeriGali/2.0 (https://github.com/Abhinav0919/Merigali) node' } });
  let r = await get();
  if (r.status === 429) { await wait(Math.max(PAUSE, 1000 * (Number(r.headers.get('retry-after')) || 10))); r = await get(); }
  if (r.status === 429) { console.log('Wikimedia asked us to slow down. Run this again in an hour.'); break; }
  if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) { console.log(`Could not get ${id} (${r.status}).`); continue; }
  const image = Buffer.from(await r.arrayBuffer());
  for (const size of ['', '-small']) writeFileSync(new URL(`photos/${id}${size}.jpg`, folder), image);
  p.ready = true; done++;
  console.log(`Got ${id}, by ${p.by}`);
  await wait(PAUSE);
}
writeFileSync(new URL('shared/photos.js', folder), `/* Photos of the places, all from Wikimedia Commons. ready: true means the file is in public/photos.\n   Run "npm run photos" to download the others. */\nexport const photos = ${JSON.stringify(photos, null, 2)};\n`);

/* Tell the database too. A photo your team chose is left alone. */
const db = await openDb();
const byName = Object.fromEntries((await db.all('places')).map(p => [p.city + p.name, p]));
for (const [name, id] of Object.entries(photoOf)) {
  const row = byName[name];
  if (row && !row.photo && photos[id]?.ready) await db.update('places', row.id, { photo: id, ...credit(photos[id]) });
}
db.close();
console.log(`${done} new. ${Object.values(photos).filter(p => !p.ready).length} still missing.`);
