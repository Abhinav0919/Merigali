/* The team panel. Every list and form is drawn from shared/tables.js. */
import { api, safe } from './api.js';
import { tables, CITIES } from '../shared/tables.js';

const $ = id => document.getElementById(id);
const mode = document.documentElement.dataset.preview; // see site.js
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const CITY = { ...CITIES, all: 'Everywhere' };
let current = 'requests', rows = [], filter = { city: '', words: '' };

let hide;
function toast(text) {
  $('toast').textContent = text; $('toast').classList.add('on');
  clearTimeout(hide); hide = setTimeout(() => $('toast').classList.remove('on'), 3500);
}
/* Runs one action: blocks double clicks, and goes back to login if the login ran out */
async function act(button, work) {
  if (button) button.disabled = true;
  try { await work(); }
  catch (err) {
    if (err.status === 401) return showLogin('Your login ran out. Please log in again.');
    if (err.errors) throw err;
    toast(err.status ? err.message : 'No connection. Nothing was changed.');
  } finally { if (button?.isConnected) button.disabled = false; }
}

/* ---------- Login ---------- */
function showLogin(note = '') {
  $('editor').close(); $('panel').hidden = true; $('login').hidden = false;
  $('loginNote').textContent = note; $('password').focus();
}
$('login').addEventListener('submit', async e => {
  e.preventDefault();
  const b = e.submitter; b.disabled = true;
  try { await api('POST', '/admin/login', { password: $('password').value }); $('password').value = ''; $('see').checked = false; $('password').type = 'password'; await open(); }
  catch (err) { $('loginNote').textContent = err.status ? err.message : 'No connection. Try again.'; }
  b.disabled = false;
});
$('see').onchange = e => { $('password').type = e.target.checked ? 'text' : 'password'; };
$('logout').onclick = () => act($('logout'), async () => { await api('POST', '/admin/logout', {}); showLogin(); });

/* ---------- Menu and lists ---------- */
async function open(name = current) {
  const [counts, list] = await Promise.all([api('GET', '/admin/summary'), api('GET', '/admin/' + name)]);
  current = name; rows = list;
  $('login').hidden = true; $('panel').hidden = false;
  const item = n => `<button type="button" data-open="${n}"${n === current ? ' aria-current="page"' : ''}>${safe(tables[n].title)}<span${tables[n].inbox && counts[n] ? ' class="due"' : ''}>${counts[n]}</span></button>`;
  const names = Object.keys(tables);
  $('menu').innerHTML = names.filter(n => tables[n].inbox).map(item).join('') + '<hr>' + names.filter(n => !tables[n].inbox).map(item).join('');
  draw();
}
$('menu').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) act(b, async () => { filter.words = ''; await open(b.dataset.open); $('main').focus({ preventScroll: true }); });
});

const hasCity = () => tables[current].fields.some(f => f[0] === 'city');
function draw() {
  const t = tables[current], cities = Object.entries(CITY).filter(([k]) => k !== 'all');
  $('main').innerHTML = `<div class="bar"><h2>${safe(t.title)}</h2>
    ${hasCity() ? `<label>City <select id="byCity"><option value="">All</option>${cities.map(([k, v]) => `<option value="${k}"${filter.city === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
    <label>Find <input id="byWords" type="search" value="${safe(filter.words)}"></label>
    ${t.inbox || t.fixed ? '' : `<button type="button" class="go" data-new>Add a ${safe(t.one)}</button>`}</div><div id="list"></div>`;
  $('byCity')?.addEventListener('change', e => { filter.city = e.target.value; list(); });
  $('byWords').addEventListener('input', e => { filter.words = e.target.value; list(); });
  list();
}
const value = (t, column, v) => t.fields.find(f => f[0] === column)[2] === 'days'
  ? (v ? v.split(',').map(d => DAYS[d]).join(', ') : 'Open all week') : v ?? '';
function list() {
  const t = tables[current], words = filter.words.toLowerCase();
  const shown = rows.filter(r => (!filter.city || !hasCity() || r.city === filter.city) && (!words || Object.values(r).join(' ').toLowerCase().includes(words)));
  if (t.inbox) { $('list').innerHTML = slips(shown); return; }
  if (!shown.length) { $('list').innerHTML = `<p class="none">Nothing here${words || filter.city ? ' for this search' : ' yet'}.</p>`; return; }
  const heads = t.show.map(c => `<th>${safe(t.fields.find(f => f[0] === c)[1])}</th>`).join('');
  $('list').innerHTML = `<table><thead><tr>${heads}${hasCity() ? '<th class="city">City</th>' : ''}<th></th></tr></thead><tbody>${shown.map(r =>
    `<tr class="${r.live ? '' : 'off'}">${t.show.map((c, i) => `<td>${i ? safe(value(t, c, r[c])) : `<b>${safe(value(t, c, r[c]))}</b>`}</td>`).join('')}${hasCity() ? `<td class="city">${safe(CITY[r.city])}</td>` : ''}<td><button type="button" data-edit="${safe(r.id)}" aria-label="Edit ${safe(r[t.show[0]])}">Edit</button></td></tr>`).join('')}</tbody></table>`;
}
function slips(shown) {
  const shops = current === 'requests';
  if (!shown.length) return `<p class="none">${shops ? 'No shop requests yet. When someone fills the form on the site, it waits here for you.' : 'No fare reports yet. When a rider tells us what they paid, it waits here for you.'}</p>`;
  return [...shown].sort((a, b) => (b.status === 'new') - (a.status === 'new') || b.id - a.id).map(r => {
    const facts = shops ? { Type: r.kind === 'stay' ? 'Hotel or stay' : 'Shop', City: CITY[r.city], Address: r.area, About: r.what, Mobile: r.phone }
      : { City: CITY[r.city], For: r.mode === 'seat' ? 'One seat' : 'The whole auto' };
    facts.Received = new Date(r.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    return `<article class="slip ${safe(r.status)}"><div><h3>${safe(shops ? r.name : `${r.start} to ${r.finish}: ₹${r.paid}`)}</h3>
      <dl>${Object.entries(facts).map(([k, v]) => `<dt>${k}</dt><dd>${k === 'Mobile' ? `<a href="tel:${safe(v.replace(/[^\d+]/g, ''))}">${safe(v)}</a>` : safe(v)}</dd>`).join('')}</dl></div>
      <div>${r.status === 'new' ? `<button type="button" class="yes" data-decide="approve" data-id="${r.id}">Approve</button><button type="button" class="no" data-decide="reject" data-id="${r.id}">Reject</button>`
        : `<b>${r.status === 'approved' ? 'Approved' : 'Rejected'}</b><button type="button" data-remove="${r.id}">Delete</button>`}</div></article>`;
  }).join('');
}
$('main').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { decide, id, remove, edit } = b.dataset;
  if ('new' in b.dataset) form({ city: filter.city || 'meerut', live: 1 });
  if (edit) form(rows.find(r => String(r.id) === edit));
  if (remove) act(b, async () => { await api('DELETE', `/admin/${current}/${remove}`, {}); await open(); toast('Deleted.'); });
  if (decide) act(b, async () => {
    await api('POST', `/admin/${current}/${id}/${decide}`, {}); await open();
    toast(decide === 'reject' ? 'Rejected.' : current === 'requests' ? 'Approved. It is on the site now.' : 'Approved. It counts in the fare now.');
  });
});

/* ---------- Add and edit ---------- */
function field([name, label, type, opt = {}], v) {
  const id = 'e-' + name, text = safe(label + (opt.required ? '' : ' (optional)'));
  if (type === 'choice') return `<label for="${id}">${safe(label)}<select id="${id}" name="${name}">${opt.choices.map(c => `<option value="${safe(c)}"${c === v ? ' selected' : ''}>${safe(name === 'city' ? CITY[c] : c)}</option>`).join('')}</select></label>`;
  if (type === 'yesno') return `<label class="tick wide"><input type="checkbox" name="${name}"${v ? ' checked' : ''}>${safe(label)}</label>`;
  if (type === 'days') return `<fieldset class="wide"><legend>${safe(label)}</legend>${DAYS.map((d, i) => `<label><input type="checkbox" name="${name}" value="${i}"${String(v).split(',').includes(String(i)) ? ' checked' : ''}>${d}</label>`).join('')}</fieldset>`;
  if (type === 'long') return `<label class="wide" for="${id}">${text}<textarea id="${id}" name="${name}" rows="3">${safe(v)}</textarea></label>`;
  return `<label for="${id}">${text}<input id="${id}" name="${name}" value="${safe(v)}"${type === 'int' || type === 'number' ? ' inputmode="decimal"' : ''}></label>`;
}
function form(row) {
  const t = tables[current], f = $('editForm');
  f.innerHTML = `<h2>${row.id ? 'Edit' : 'Add'} ${safe(t.one)}</h2>${t.fields.map(x => field(x, row[x[0]] ?? '')).join('')}
    ${t.fixed ? '' : `<label class="tick wide"><input type="checkbox" name="live"${row.live ? ' checked' : ''}>Show on the site</label>`}
    <div class="actions"><button class="go" type="submit">Save</button><button type="button" data-close>Cancel</button>${row.id && !t.fixed ? '<button type="button" class="no" data-delete>Delete</button>' : ''}</div>`;
  f.onsubmit = async e => {
    e.preventDefault();
    const data = {}, all = new FormData(f);
    for (const [name, , type] of t.fields) data[name] = type === 'days' ? all.getAll(name).join(',') : type === 'yesno' ? all.has(name) : all.get(name);
    data.live = t.fixed ? 1 : all.has('live');
    f.querySelectorAll('.bad').forEach(x => x.remove());
    try {
      await act(f.querySelector('.go'), async () => {
        await api(row.id ? 'PUT' : 'POST', `/admin/${current}${row.id ? '/' + row.id : ''}`, data);
        $('editor').close(); await open(); toast('Saved. The site shows it now.');
      });
    } catch (err) {
      for (const [name, text] of Object.entries(err.errors)) f.elements[name]?.after?.(Object.assign(document.createElement('em'), { className: 'bad', textContent: text }));
      f.querySelector('.bad')?.previousElementSibling.focus();
    }
  };
  let sure = false;
  f.onclick = e => {
    if (e.target.matches('[data-close]')) $('editor').close();
    if (!e.target.matches('[data-delete]')) return;
    if (!sure) { sure = true; e.target.textContent = 'Tap again to delete for good'; return; }
    act(e.target, async () => { await api('DELETE', `/admin/${current}/${row.id}`, {}); $('editor').close(); await open(); toast('Deleted.'); });
  };
  $('editor').showModal();
}

if (mode === 'pages') { // no server here, so no login: say so instead of showing a box that cannot work
  $('login').querySelector('.inside').innerHTML = '<p>The team logs in on the full site.</p><a href="https://merigali.vercel.app/admin">Open merigali.vercel.app</a><a href="./">Back to the site</a>';
  $('login').hidden = false;
} else open().catch(err => showLogin(err.status === 401 ? '' : err.message));
if (mode === '') {
  $('view').hidden = $('login').querySelector('a').hidden = true;
  $('login').querySelector('.inside').insertAdjacentHTML('beforeend', '<p>Private preview. The password here is: platform9</p>');
}
