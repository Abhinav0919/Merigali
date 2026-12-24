# MeriGali

A city guide for Jaipur, Delhi, Meerut, Lucknow and Varanasi. Pick a station, and an animated train takes you there.

**[Open the live demo](https://abhinav0919.github.io/Merigali/)**

The demo runs on GitHub Pages, which has no server. Shop requests and team edits there stay in your own browser. Run it on a computer, or put it on Vercel, to get the real database and login.

## What it does

**For visitors**
- Animated railway to choose a city. It follows the real time in India: by night the train windows, station board and clock are lit
- "How long have you got?": makes a route with places, food, times and rough auto fares
- Auto fares, with a form to report what you really paid
- What to eat at this time of day
- Famous shops, places to see, places to stay
- Which bazaar is shut on which day, a city calendar, emergency numbers
- Search, and a form to add a shop or hotel

**For the team** (`/admin`)
- Approve or reject shop requests and fare reports
- Add, edit, hide or delete everything on the site

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm start
```

Open http://localhost:3000. The first run prints your team password in the terminal and saves it in `.env`.
The team panel is at http://localhost:3000/admin. The public site has no link to it.

**To choose your own password:** open `.env`, change the text after `ADMIN_PASSWORD=` (10 letters or more), save, and start again. Everyone who was logged in is logged out.

Run the tests with `npm test`.

### Photos of the places

A city shows photos only when **every** place in it has one, so the list never looks half done.

```bash
npm run photos
```

This downloads the missing ones from Wikimedia Commons, one at a time, with the photographer's credit. All of them allow reuse.
If it says it was asked to slow down, run it again later. It continues where it stopped.
To use your own photo, put it in `public/photos` and write its name in the team panel under Places to see.

## Put it online for free

GitHub Pages can only show the demo, because the full site has a server and a database. Use Vercel and Turso for that.

1. Make a database at [turso.tech](https://turso.tech). Copy its URL and make a token.
2. Push this folder to GitHub. Then import it at [vercel.com](https://vercel.com).
3. In Vercel, add these settings under Environment Variables:
   `ADMIN_PASSWORD`, `SESSION_SECRET` (long random text), `DATABASE_URL`, `DATABASE_TOKEN`
4. Deploy. The first visit creates the tables and fills in the starting data.

Never put `.env` on GitHub. `.gitignore` already leaves it out.

## How the code is arranged

```
public/            what the browser gets
  index.html       the site            css/site.css
  admin.html       the team panel      css/admin.css
  js/scene.js      draws the train and the scenery on a canvas
  js/site.js       draws each section of a city
  js/admin.js      the team panel
  js/api.js        talks to the server, sends forms
  js/demo.js       switches to demo mode on GitHub Pages
  js/preview.js    keeps the demo's data in the browser
  shared/          used by both the browser and the server
    tables.js      describes every table, once
    core.js        the rules: what a visitor or the team may do
    plan.js        the route planner
    seed.js        the first data
server/
  app.js           web server, login, limits
  db.js            the database
  start.js         starts everything on your computer
api/index.js       starts everything on Vercel
test/api.test.js   automatic tests
```

## Questions someone may ask

**How is the train drawn?** With the Canvas API, in `public/js/scene.js`. Hills, buildings and track are layers that move at different speeds, which gives depth. No images or animation libraries are used.

**How does the planner work?** It is a greedy algorithm. From where you are, it looks at every place that is open and that you can finish in time, and goes to the one that costs the least time. Then it repeats. Distance comes from latitude and longitude with the haversine formula, plus 35% because roads are not straight.

**Why the middle value for fares?** If two riders paid ₹50 and ₹60 and one typed ₹400, the average would be ₹170. The median is ₹60.

**How is it kept safe?**
- SQL values are always sent separately from the query, so typed text can never become SQL.
- Text from visitors is escaped before it is shown, so it can never run as code.
- The login cookie is signed, cannot be read by scripts, and ends after 8 hours.
- The password never reaches the browser's code. It stays in `.env`, or in Vercel's settings when online.
- Changing the password logs everyone out. Login stays off if the password is shorter than 10 letters.
- Five wrong passwords lock the login for 15 minutes. Forms are limited per visitor.
- A visitor cannot approve their own request. The tests check this.

**How do I add a new field or table?** Add it in `public/shared/tables.js`. The admin form and the checks appear by themselves. New tables and columns are added to the database at the next start.

## Data to check

Meerut and Varanasi fares, Delhi distances, bazaar days marked "Maybe", opening hours and hotels came from articles and an early list. Check them before you share the site widely. Each photo's photographer and licence is listed at the bottom of the site.

MIT licence for the code. Photos keep their own licences.
