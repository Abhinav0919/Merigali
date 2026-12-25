<div align="center">

# MeriGali

**A city guide you ride through. Pick a station, and the train takes you to that city.**

Jaipur, Delhi, Meerut, Lucknow, Varanasi

### [Open the live site](https://merigali.vercel.app)

[![Live site](https://img.shields.io/badge/Live_site-Open_MeriGali-F7C600?style=for-the-badge&labelColor=161616)](https://merigali.vercel.app)

![JavaScript](https://img.shields.io/badge/JavaScript-161616?style=flat&logo=javascript&logoColor=F7DF1E)
![Node.js](https://img.shields.io/badge/Node.js-161616?style=flat&logo=nodedotjs&logoColor=5FA04E)
![Express](https://img.shields.io/badge/Express_5-161616?style=flat&logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-161616?style=flat&logo=sqlite&logoColor=4BA3D9)

<img src="screenshots/ride.gif" width="800" alt="The Meri Gali Express runs past sugarcane fields, over the Ganga and through Lucknow to the ghats of Varanasi">

</div>

## What it is

You reach a new city and need four things quickly: what the auto should cost, where to eat, what is open, and how much fits in the time you have. MeriGali answers these for five cities on one railway line.

The live site has the server, the database and the team login. A [copy on GitHub Pages](https://abhinav0919.github.io/Merigali/) has no server, so nobody can log in there. On both, shop requests and fare reports are emailed to the team through [FormSubmit](https://formsubmit.co).

## Screenshots

**The stations.** Each city has its own scene. It follows the real time in India, so after dark the train windows light up and Varanasi gets lamps on its steps.

| Delhi, by day | Varanasi, by night |
|---|---|
| <img src="screenshots/delhi.png" alt="New Delhi station with the Red Fort and Jama Masjid"> | <img src="screenshots/varanasi-night.png" alt="Varanasi Junction at night with lamps on the ghats and boats on the Ganga"> |

**Plan and fares.** Say how long you have. The planner picks places that are open, adds food, and works out the autos.

| How long have you got? | Auto fares |
|---|---|
| <img src="screenshots/planner.png" alt="A half-day plan in Delhi with times and auto fares"> | <img src="screenshots/fares.png" alt="Delhi auto fares from New Delhi Station"> |

**Food, shops and bazaars.**

| What to eat now | Famous shops |
|---|---|
| <img src="screenshots/food.png" alt="Four dishes from morning to night"> | <img src="screenshots/shops.png" alt="Old Delhi food shops drawn as a row of shop fronts"> |

| Which bazaar is shut today |
|---|
| <img src="screenshots/bazaar-days.png" width="50%" alt="A week of bazaar days, with shutters down on closed days"> |

**The team side.** Shop requests wait here until someone on the team approves them.

| Team login | Team panel |
|---|---|
| <img src="screenshots/team-login.png" alt="The team login, drawn as a station board standing beside the track"> | <img src="screenshots/team-panel.png" alt="The team panel with one sample shop request waiting"> |

**On a phone.**

<p>
<img src="screenshots/phone-varanasi.png" width="24%" alt="Varanasi station on a phone">
<img src="screenshots/phone-fares.png" width="24%" alt="Varanasi auto fares on a phone">
<img src="screenshots/phone-shops.png" width="24%" alt="Banaras food shops on a phone">
<img src="screenshots/phone-places.png" width="24%" alt="Places to see in Varanasi on a phone">
</p>

## What it does

**For visitors**
- Animated railway to choose a city. On a long ride the train runs through the stations in between and crosses the Yamuna and the Ganga
- A route planner for 3 hours, half a day or a full day. It leaves out places that are shut that day
- Auto fares, with a form to report what you really paid
- What to eat at this time of day
- Famous shops, places to see with opening hours, places to stay
- Which bazaar is shut on which day, fairs and festivals, emergency numbers
- Search, and a form to add a shop or hotel

**For the team** (`/admin`)
- Approve or reject shop requests and fare reports
- Add, edit, hide or delete everything on the site

## How it is made

| Part | Made with |
|---|---|
| Pages | HTML, CSS and JavaScript, with no framework and no build step |
| Train and scenery | Canvas API, drawn in code. No images or animation library |
| Server | Node.js and Express 5 |
| Database | SQLite on a computer, Turso online |
| Fonts | Khand for station boards, Mukta for reading. Both have Hindi letters |
| Tests | Node's own test runner, 15 tests |

The design comes from an Indian railway station: yellow boards with black letters, the red engine, blue coaches. The track from the first screen turns and runs down the whole page, and every section is a stop on it.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/Abhinav0919/Merigali.git
cd Merigali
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

1. Import this repository at [vercel.com/new](https://vercel.com/new).
2. In the project's Storage tab, add a **Turso** database. It sets its own address and token.
3. In Settings, Environment Variables, add `ADMIN_PASSWORD`: your team password, 10 letters or more. Shop requests are emailed to the address in `public/shared/mail.js`.
4. Deploy again. The first visit creates the tables and fills in the starting data. The team panel is at `/admin`.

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
  js/demo.js       notices when the site is on GitHub Pages
  js/preview.js    answers from the files when there is no server
  shared/          used by both the browser and the server
    tables.js      describes every table, once
    core.js        the rules: what a visitor or the team may do
    plan.js        the route planner
    seed.js        the first data
    mail.js        emails requests to the team
server/
  app.js           web server, login, limits
  db.js            the database
  start.js         starts everything on your computer
api/index.js       starts everything on Vercel
test/api.test.js   automatic tests
index.html         sends GitHub Pages visitors to public/
screenshots/       pictures for this README
```

## Questions someone may ask

**How is the train drawn?** With the Canvas API, in `public/js/scene.js`. Hills, buildings and track are layers that move at different speeds, which gives depth. No images or animation libraries are used.

**How does the planner work?** It is a greedy algorithm. From where you are, it looks at every place that is open and that you can finish in time, and goes to the one that costs the least time. Then it repeats. Distance comes from latitude and longitude with the haversine formula, plus 35% because roads are not straight.

**Why the middle value for fares?** If two riders paid ₹50 and ₹60 and one typed ₹400, the average would be ₹170. The median is ₹60.

**How is it kept safe?**
- SQL values are always sent separately from the query, so typed text can never become SQL.
- Text from visitors is escaped before it is shown, so it can never run as code.
- The password is compared as a slow, salted scrypt hash.
- The login cookie is signed, cannot be read by scripts, and ends after 8 hours. Logging out also ends any copy of it.
- One visitor can ask for at most 120 pages a minute, so nobody can use up the free database.
- The password never reaches the browser's code. It stays in `.env`, or in Vercel's settings when online.
- Changing the password logs everyone out. Login stays off if the password is shorter than 10 letters.
- Five wrong passwords lock the login for 15 minutes. Forms are limited per visitor.
- A visitor cannot approve their own request. The tests check this.

**How do I add a new field or table?** Add it in `public/shared/tables.js`. The admin form and the checks appear by themselves. New tables and columns are added to the database at the next start.

## Data to check

Meerut and Varanasi fares, Delhi distances, bazaar days marked "Maybe", opening hours and hotels came from articles and an early list. Check them before you share the site widely. Each photo's photographer and licence is listed at the bottom of the site.

## Made by

Abhinav Pandey, [github.com/Abhinav0919](https://github.com/Abhinav0919)

MIT licence for the code. Photos keep their own licences.
