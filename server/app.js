/* The web server: serves the site, runs the API and checks the team login. */
import express from 'express';
import { createHash, createHmac, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { handle } from '../public/shared/core.js';

const HOURS = 8, SHORTEST = 10, READS = 120, COOKIE = 'merigali_team';
const slowHash = promisify(scrypt);
const hash = text => createHash('sha256').update(String(text)).digest();
const equal = (a, b) => timingSafeEqual(hash(a), hash(b));

export function makeApp(getDb, { password, secret, secure = process.env.NODE_ENV === 'production' }) {
  const app = express();
  const ready = !!secret && !!password && password.length >= SHORTEST;
  // From here on we only use this slow, salted hash of the password. It also signs the cookies, so changing the password logs everyone out
  const key = ready && scryptSync(password, secret, 32);
  const sign = until => `${until}.${createHmac('sha256', key).update(String(until)).digest('hex')}`;
  const ticket = req => { // the login cookie, if we signed it and it has not run out
    const value = (req.headers.cookie ?? '').split('; ').find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
    const until = Number(value?.split('.')[0]);
    return ready && until > Date.now() && equal(value, sign(until)) ? 'ended ' + hash(value).toString('hex') : null;
  };
  let reads = new Map(), minute = 0;
  const tooFast = who => { // stops one visitor from using up the free database. Kept in memory, so it costs nothing
    const now = Math.floor(Date.now() / 6e4);
    if (now !== minute) { minute = now; reads = new Map(); }
    reads.set(who, (reads.get(who) ?? 0) + 1);
    return reads.get(who) > READS;
  };
  const cookie = (res, value, seconds) => res.setHeader('Set-Cookie', `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${seconds}${secure ? '; Secure' : ''}`);

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cross-Origin-Opener-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
      'Content-Security-Policy': "default-src 'self'; connect-src 'self' https://formsubmit.co; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https: data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" });
    next();
  });
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url)), { extensions: ['html'] }));
  app.use('/api', express.json({ limit: '20kb' }), async (req, res) => {
    const who = hash(req.ip + secret).toString('hex').slice(0, 24); // we keep a code, not the visitor's address
    const writes = req.method !== 'GET';
    if (writes && !req.is('json')) return res.status(415).json({ error: 'Send JSON.' }); // other sites cannot post forms here
    res.set('Cache-Control', 'no-store');
    if (tooFast(who)) return res.status(429).json({ error: 'Too many requests. Wait a minute.' });
    const db = await getDb(), mine = ticket(req);

    if (req.path === '/admin/login' && req.method === 'POST') {
      if (!ready) return res.status(503).json({ error: `Login is off. Set SESSION_SECRET and an ADMIN_PASSWORD of ${SHORTEST} letters or more. The README shows how.` });
      if (await db.tooMany('login ' + who, 5, 15)) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
      const typed = String(req.body?.password ?? '').slice(0, 200);
      if (!timingSafeEqual(await slowHash(typed, secret, 32), key)) return res.status(401).json({ error: 'Wrong password.' });
      await db.forget('login ' + who); // a correct login clears the count of tries
      cookie(res, sign(Date.now() + HOURS * 36e5), HOURS * 3600);
      return res.json({ welcome: true });
    }
    if (req.path === '/admin/logout' && req.method === 'POST') {
      if (mine) await db.mark(mine); // a copy of the cookie stops working too
      cookie(res, '', 0); return res.json({ bye: true });
    }

    const admin = !!mine && !await db.marked(mine);
    if (writes && !req.path.startsWith('/admin/') && await db.tooMany('form ' + who, 8, 60)) return res.status(429).json({ error: 'You have sent many already. Try again in an hour.' });
    const answer = await handle(db, { method: req.method, path: req.path, body: req.body ?? {}, admin });
    res.status(answer.status).json(answer.body);
  });
  app.use((req, res) => res.status(404).sendFile(fileURLToPath(new URL('../public/404.html', import.meta.url))));
  app.use((err, req, res, next) => {
    if (err.status && err.status < 500) return res.status(err.status).json({ error: 'We could not read that.' });
    console.error(err);
    res.status(500).json({ error: 'Something broke on our side. Please try again.' });
  });
  return app;
}
