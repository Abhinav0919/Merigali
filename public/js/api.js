/* Talks to the server. In the online preview there is no server,
   so the same rules (shared/core.js) run in the browser instead. */
import { TEAM_INBOX, mailTeam } from '../shared/mail.js';

const preview = document.documentElement.hasAttribute('data-preview');
const online = !['localhost', '127.0.0.1'].includes(location.hostname); // no emails while testing on a computer
let local;

export async function api(method, path, body) {
  if (preview) {
    local ??= import('./preview.js');
    return (await local).answer(method, path, body);
  }
  const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await r.json().catch(() => ({ error: 'The server gave an answer we could not read.' }));
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong.'), { status: r.status, errors: data.errors });
  // The request is safe in the database now. The email is only a nudge, so if it fails nothing is lost.
  if (r.status === 201 && online && !path.startsWith('/admin')) mailTeam(TEAM_INBOX, path.slice(1), body).catch(err => console.warn('Email to the team failed:', err.message));
  return data;
}

export const safe = s => String(s ?? '').replace(/[&<>"']/g, m => `&#${m.charCodeAt()};`);

/* Sends a form: blocks double taps, marks wrong boxes, keeps what was typed if it fails */
export function sendForm(form, path, { extra = () => ({}), done }) {
  const button = form.querySelector('[type=submit]'), label = button.textContent, note = form.querySelector('[role=status]');
  form.noValidate = true;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (button.disabled) return;
    form.querySelectorAll('.bad').forEach(x => x.remove());
    form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    button.disabled = true; button.textContent = 'Sending…'; note.textContent = '';
    try {
      await api('POST', path, { ...Object.fromEntries(new FormData(form)), ...extra() });
      form.reset(); note.textContent = done();
    } catch (err) {
      note.textContent = err.status ? err.message : 'No connection. Your details are still here, so try again.';
      for (const [name, text] of Object.entries(err.errors ?? {})) {
        const box = form.elements[name]; if (!box?.after) continue;
        box.setAttribute('aria-invalid', 'true'); box.insertAdjacentHTML('afterend', `<em class="bad">${safe(text)}</em>`);
      }
      form.querySelector('[aria-invalid]')?.focus();
    }
    button.disabled = false; button.textContent = label;
  });
}
