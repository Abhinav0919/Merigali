/* The city page: asks the API for one city and draws each section. */
import { start, calm } from './scene.js';
import { api, safe, sendForm } from './api.js';
import { makePlan, slotAt, shutOn, clock } from '../shared/plan.js';

const $ = id => document.getElementById(id);
const mode = document.documentElement.dataset.preview; // unset with a server, 'pages' on GitHub Pages, '' in the private preview
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SECTIONS = { plan: 'Plan my time', fares: 'Auto fares', food: 'Eat now', shops: 'Famous shops', places: 'Places to see', stay: 'Where to stay', bazaars: 'Bazaar days', calendar: 'Calendar', help: 'Emergency' };
let page; // everything about the city on screen

const map = (...words) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([...words.filter(Boolean), page.city.name].join(', '));
const mapLink = (text, name, area) => `<a href="${map(name, area)}" target="_blank" rel="noopener" aria-label="${safe(text)}: ${safe(name)}">${safe(text)}</a>`;
const tel = phone => 'tel:' + String(phone).replace(/[^\d+]/g, '');
const callLink = phone => phone ? `<a href="${tel(phone)}">Call ${safe(phone)}</a>` : '';
const each = (list, draw) => list.map(draw).join('');
const photoUrl = (name, size) => /^https:\/\//.test(name) ? name : `photos/${encodeURIComponent(name)}${size}.jpg`;
/* The time in India, wherever the phone is */
const india = () => { const d = new Date(Date.now() + 330 * 6e4); return { day: d.getUTCDay(), month: d.getUTCMonth(), minute: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
const jump = id => $(id).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });

async function showCity(id) {
  try { page = await api('GET', '/city/' + id); }
  catch (err) { $('say2').textContent = 'We could not load this city. ' + err.message; return; }
  $('city').hidden = false;
  $('intro').textContent = page.city.intro;
  $('sCity').value = id;
  $('search').value = ''; $('found').hidden = true;
  drawPlan(); drawFares(); drawFood(); drawShops(); drawPlaces(); drawStays('All'); drawWeek(); drawYear(); drawHelp();
}

/* ---------- Plan ---------- */
function drawPlan() {
  const hours = Number($('planForm').elements.hours.value), from = Number($('startAt').value), plan = makePlan(page, hours, from, india().day), box = $('ticket');
  if (!plan) { box.innerHTML = '<div class=\"day\"><h3>Too late for today</h3><p>Most places are closing by then. Choose an earlier start or more hours.</p></div>'; return; }
  box.innerHTML = `<ol class="day">${each(plan.stops, s => `<li class="${s.type}"><time>${clock(s.arrive)}</time><div><h3>${safe(s.type === 'food' ? 'Eat: ' + s.name : s.name)}</h3>${s.detail ? `<p>${safe(s.detail)}</p>` : ''}</div>${s.ride ? `<p class="ride">Auto, ${s.ride} min for ${s.km} km, roughly ₹${s.fare[0]}–${s.fare[1]}</p>` : ''}</li>`)}</ol>
    <div class="sum"><p><b>Autos for the whole trip: ₹${plan.total[0]}–${plan.total[1]}</b>Worked out from distance. Check opening hours before you go.</p><button class="plain" type="button" id="copyPlan">Copy this plan</button></div>`;
  $('copyPlan').onclick = e => navigator.clipboard.writeText(`${page.city.name}, ${hours} hours\n` + plan.stops.map(s => `${clock(s.arrive)}  ${s.type === 'food' ? 'Eat: ' : ''}${s.name}`).join('\n'))
    .then(() => { e.target.textContent = 'Copied'; }, () => { e.target.textContent = 'Could not copy'; });
}
for (let m = 6 * 60; m <= 20 * 60; m += 30) $('startAt').add(new Option(clock(m), m));
{ const now = Math.ceil(india().minute / 30) * 30; $('startAt').value = now >= 360 && now <= 960 ? now : 540; }
$('planForm').addEventListener('change', drawPlan);
$('planForm').addEventListener('submit', e => e.preventDefault());

/* ---------- Auto fares ---------- */
function drawFares() {
  $('fareTitle').textContent = page.city.fare_title;
  $('routes').innerHTML = '<legend class="visually-hidden">Pick a route</legend>' + each(page.fares, (f, i) => `<label><input type="radio" name="route" value="${page.fares.indexOf(f)}"${f === page.fares[0] ? ' checked' : ''}><span>${safe(f.start)} to ${safe(f.finish)}</span><strong>${safe(price(f)[1])}</strong></label>`);
  if (page.fares.length) drawFare(0);
}
function price(f) { // which fare to show large: the whole auto if we know it
  const kind = f.full_fare ? 'full' : f.seat_fare ? 'seat' : f.riders.full ? 'full' : 'seat';
  return [kind, f[kind + '_fare'] || '₹' + f.riders[kind].paid];
}
function drawFare(i) {
  const f = page.fares[i], said = { full: 'for the whole auto', seat: 'for one seat' }, [first, amount] = price(f);
  $('fareInfo').textContent = [`${amount} ${said[first]}`, first === 'full' && f.seat_fare && `${f.seat_fare} per seat when shared`, f.km && `about ${f.km} km`].filter(Boolean).join(', ');
  $('riders').textContent = Object.entries(f.riders).map(([mode, r]) => `Riders paid ₹${r.paid} ${said[mode]} (${r.count} ${r.count === 1 ? 'report' : 'reports'})`).join('. ');
  $('fareNote').textContent = ['Approximate.', page.city.fare_note, f.source && `Source: ${f.source}.`].filter(Boolean).join(' ');
  $('from').textContent = $('pFrom').value = f.start; $('to').textContent = $('pTo').value = f.finish;
  const w = document.querySelector('.road').clientWidth, a = $('auto'), end = w - 160;
  a.getAnimations({ subtree: true }).forEach(x => x.cancel()); a.style.transform = `translateX(${end}px)`;
  if (calm.matches) return;
  const how = { duration: 1500 + w * .9, easing: 'cubic-bezier(.3,.1,.3,1)' };
  a.animate([{ transform: 'translateX(-140px)' }, { transform: `translateX(${end}px)` }], how);
  a.querySelectorAll('.w').forEach(g => { g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center'; g.animate([{ rotate: '0deg' }, { rotate: '1440deg' }], how); });
}
$('routes').addEventListener('change', e => drawFare(+e.target.value));
sendForm($('paidForm'), '/reports', { extra: () => ({ city: page.city.id }), done: () => mode === 'pages' ? 'Thank you. It was emailed to the team, who check it before changing a fare.' : 'Thank you. The team checks it, then it joins the fare above.' });

/* ---------- Food by time ---------- */
const SLOTS = { morning: ['Morning', '5 to 11 am'], afternoon: ['Afternoon', '11 am to 4 pm'], evening: ['Evening', '4 to 8 pm'], night: ['Night', 'after 8 pm'] };
function drawFood() {
  const { minute } = india(), asleep = minute >= 30 && minute < 300, now = slotAt(minute); // nobody serves kebabs at 3 am
  $('foodTitle').textContent = asleep ? `Most kitchens are shut at ${clock(minute)}` : `What to eat in ${page.city.name} at ${clock(minute)}`;
  $('dish').innerHTML = each(Object.entries(SLOTS), ([slot, [name, hours]]) => `<article class="${slot}${slot === now && !asleep ? ' now' : ''}"><p class="when">${slot === now && !asleep ? 'Now, ' : ''}${name}<br>${hours}</p>${each(page.foods.filter(f => f.slot === slot), f => `<h3>${safe(f.name)}</h3><p>${safe([f.shop, f.area].filter(Boolean).join(', '))}</p><p>${safe(f.note)}</p><p>${mapLink('Map', f.shop || f.name, f.area)}</p>`)}</article>`);
}

/* ---------- Shops, places, stays ---------- */
function drawShops() {
  $('shopTitle').textContent = page.city.shop_title;
  $('bazaar').innerHTML = each(page.shops, s => `<article class="shop"><div class="name">${s.hindi ? `<b lang="hi">${safe(s.hindi)}</b>` : ''}<h3>${safe(s.name)}</h3></div><p>${safe(s.what)}</p><p class="where">${safe(s.area)}${s.since ? `<br>Since ${safe(s.since)}` : ''}</p><div class="links">${mapLink('Find it on the map', s.name, s.area)}${callLink(s.phone)}</div></article>`);
}
const hour = h => clock(h * 60).replace(':00', '');
function drawPlaces() {
  const all = page.places.length > 0 && page.places.every(p => p.photo); // photos for every place, or for none
  const lead = all && page.places[0], from = 6, day = 16; // the bars run from 6 am to 10 pm
  $('placeTitle').textContent = `Places to see in ${page.city.name}`;
  $('lead').innerHTML = lead ? `<figure class="lead"><img src="${safe(photoUrl(lead.photo, ''))}" alt="${safe(lead.name)}, ${safe(page.city.name)}" width="1280" height="800"></figure>` : '';
  const at = h => Math.min(1, Math.max(0, (h - from) / day)), { day: weekday, minute } = india(), now = minute / 60;
  $('placeList').innerHTML = each(page.places, p => {
    const always = p.closes - p.opens >= 24, closed = shutOn(p, weekday), open = !closed && (always || (now >= p.opens && now < p.closes));
    return `<li class="dial"><div>${all && p !== lead ? `<img src="${safe(photoUrl(p.photo, '-small'))}" alt="" width="480" height="300" loading="lazy">` : ''}<h3>${safe(p.name)}</h3><p>${safe(p.about)}</p></div>
      <div class="open">${p.closes ? `<div class="bar" aria-hidden="true">${closed ? '' : `<i style="transform:translateX(${at(p.opens) * 100}%) scaleX(${at(p.closes) - at(p.opens)})"></i>`}${now >= from && now <= from + day ? `<i class="tick" style="left:${at(now) * 100}%"></i>` : ''}</div><p>${closed ? `Shut on ${LONG[weekday]}s` : open ? 'Open now' : 'Shut now'}. ${always ? 'Open all day' : `Usually ${hour(p.opens)} to ${hour(p.closes)}`}${p.minutes ? `, takes about ${p.minutes} minutes` : ''}</p>` : ''}</div><div class="go-map">${mapLink('Map', p.name)}</div></li>`; });
  const shown = all ? page.places.filter(p => p.photo_by) : [];
  $('creditBox').hidden = !shown.length;
  $('credits').innerHTML = each(shown, p => `<li>${safe(p.name)}: ${safe(p.photo_by)}, ${safe(p.photo_licence)}${/^https:\/\//.test(p.photo_link ?? '') ? `, <a href="${safe(p.photo_link)}" target="_blank" rel="noopener">original photo</a>` : ''} (resized)</li>`);
}
function drawStays(kind) {
  const kinds = ['All', ...new Set(page.stays.map(s => s.kind))];
  $('stayTitle').textContent = `Hotels and guest houses in ${page.city.name}`;
  $('kinds').innerHTML = each(kinds, k => `<button type="button" aria-pressed="${k === kind}" data-kind="${safe(k)}">${safe(k)}</button>`);
  $('keys').innerHTML = each(page.stays.filter(s => kind === 'All' || s.kind === kind), s => `<li><h3>${safe(s.name)}</h3><p>${safe(s.kind)}, ${safe(s.area)}</p><p>${safe(s.note)}</p><div>${mapLink('Map', s.name, s.area)}${callLink(s.phone)}</div></li>`);
}
$('kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { drawStays(b.dataset.kind); $('kinds').querySelector('[aria-pressed=true]').focus(); } });

/* ---------- Bazaar week, calendar ---------- */
function drawWeek() {
  const { day } = india(), shutToday = page.markets.filter(m => m.closed?.split(',').includes(String(day)) && m.sure);
  $('weekTitle').textContent = shutToday.length ? `Shutters are down today at ${shutToday.map(m => m.name).join(' and ')}` : 'No main bazaar is closed today';
  const order = [1, 2, 3, 4, 5, 6, 0];
  $('weekTable').innerHTML = `<thead><tr><th>Bazaar</th>${each(order, d => `<th${d === day ? ' class="today"' : ''}>${DAYS[d]}</th>`)}</tr></thead><tbody>${each(page.markets, m => {
    const shut = (m.closed ?? '').split(',');
    return `<tr><th><b>${safe(m.name)}</b>${safe(m.known_for)}${m.note ? `<small>${safe(m.note)}</small>` : ''}</th>${each(order, d => { const s = shut.includes(String(d)); return `<td class="${s ? 'shut' : ''}${d === day ? ' today' : ''}">${s ? `<span>${m.sure ? 'Shut' : 'Maybe'}</span>` : 'Open'}</td>`; })}</tr>`; })}</tbody>`;
}
function drawYear() {
  const { month } = india(), away = e => (e.month - 1 - month + 12) % 12; // months from now
  $('yearTitle').textContent = `Fairs and festivals in ${page.city.name}`;
  $('months').innerHTML = each([...page.events].sort((x, y) => away(x) - away(y)), e => `<li><b>${MONTHS[e.month - 1]}</b><h3>${safe(e.name)}</h3><p>${safe(e.about)}</p><p class="when">${safe(e.when_text)}</p></li>`);
}

/* ---------- Emergency ---------- */
function drawHelp() {
  const [first, ...rest] = page.contacts, row = c => c.phone ? `<li><a href="${tel(c.phone)}"><span>${safe(c.name)}<small>${safe(c.note)}</small></span><b>${safe(c.phone)}</b></a></li>`
    : `<li><span><span>${safe(c.name)}<small>${safe(c.note)}</small></span>${mapLink('Map', c.name)}</span></li>`;
  $('bigCall').href = tel(first.phone); $('bigCall').innerHTML = `<b>${safe(first.phone)}</b>${safe(first.name)}. ${safe(first.note)}`;
  $('numbers').innerHTML = each(rest, row);
  $('hospitals').innerHTML = `<h3>Hospitals in ${safe(page.city.name)}</h3><ul>${each(page.hospitals, row)}<li><span><span>Medical shop open at night</span>${mapLink('Map', '24 hour medical store')}</span></li></ul>`;
}

/* ---------- Search ---------- */
$('search').addEventListener('input', e => {
  const words = e.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean), box = $('found');
  if (!words.length) { box.hidden = true; return; }
  const all = [...page.shops.map(s => [s.name, `${s.what} ${s.area}`, 'shops']), ...page.places.map(p => [p.name, p.about, 'places', 'place fort temple']), ...page.stays.map(s => [s.name, `${s.kind}, ${s.area}`, 'stay', 'hotel room']),
    ...page.foods.map(f => [f.name, [f.shop, f.area].filter(Boolean).join(', '), 'food']), ...page.markets.map(m => [m.name, m.known_for, 'bazaars', 'market']), ...page.events.map(v => [v.name, v.when_text, 'calendar']), ...page.fares.map(f => [`${f.start} to ${f.finish}`, 'Auto fare', 'fares'])];
  const hits = all.filter(x => words.every(w => x.join(' ').toLowerCase().includes(w))).slice(0, 8);
  box.innerHTML = each(hits, ([name, detail, section]) => `<li><button type="button" data-go="${section}">${safe(name)}<small>${safe(detail)}</small></button></li>`) || '<li><p>Nothing by that name yet. Know the place? Add it at the bottom of this page.</p></li>';
  box.hidden = false;
});
$('search').addEventListener('keydown', e => { if (e.key === 'Escape') $('found').hidden = true; });
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]')?.dataset.go, to = e.target.closest('[data-jump]');
  if (!e.target.closest('.find') || go) $('found').hidden = true;
  if (go) jump(go);
  if (to) { e.preventDefault(); jump(to.dataset.jump); }
});

/* ---------- Section links, shop form, start ---------- */
$('jumps').innerHTML = each(Object.entries(SECTIONS), ([id, name]) => `<a href="#${id}" data-jump="${id}">${name}</a>`);
const seen = new IntersectionObserver(list => list.forEach(x => {
  if (!x.isIntersecting) return;
  $('jumps').querySelectorAll('a').forEach(a => {
    const on = a.dataset.jump === x.target.id; a.classList.toggle('on', on);
    if (on) $('jumps').scrollTo({ left: a.offsetLeft - 40, behavior: calm.matches ? 'auto' : 'smooth' });
  });
}), { rootMargin: '-30% 0px -65%' });
Object.keys(SECTIONS).forEach(id => seen.observe($(id)));
/* The board beside the form shows what the shopkeeper types */
$('shopForm').addEventListener('input', () => {
  const f = $('shopForm').elements;
  $('myName').textContent = f.name.value || 'Your name here'; $('myWhat').textContent = f.what.value || 'What you sell'; $('myArea').textContent = f.area.value || 'Your address';
});
sendForm($('shopForm'), '/requests', { done: () => mode === '' ? 'Saved only on this device, because this is a private preview. Open Team login at the bottom to approve it.' : 'We have your details. The team will check and call you.' });

if (mode !== '' && !['localhost', '127.0.0.1'].includes(location.hostname)) $('sentBy').hidden = false;
$('team').hidden = mode !== ''; // the team opens /admin directly, visitors do not need the link
if (mode === '') $('team').addEventListener('click', e => { // the preview opens the team panel on top of this page
  e.preventDefault();
  const box = document.createElement('dialog'); box.id = 'teamBox';
  box.innerHTML = '<button type="button">Close and go back to the site</button><iframe src="admin.html" title="Team panel"></iframe>';
  box.firstChild.onclick = () => box.close();
  box.onclose = () => { box.remove(); if (page) showCity(page.city.id); };
  document.body.append(box); box.showModal();
});
start(showCity);
