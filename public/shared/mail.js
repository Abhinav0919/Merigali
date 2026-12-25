/* Emails a shop request or fare report to the team through formsubmit.co, a free service that needs no password.
   The visitor's browser sends it, because FormSubmit refuses requests that come from a server.
   TEAM_INBOX may be an email address, or the random code FormSubmit sends after the address is confirmed. */
export const TEAM_INBOX = 'abhinavpandey19september@gmail.com';

export async function mailTeam(to, table, row) {
  const shop = table === 'requests';
  const body = shop
    ? { _subject: `MeriGali: new ${row.kind === 'stay' ? 'hotel' : 'shop'} request, ${row.name}`, Name: row.name, City: row.city, Mobile: row.phone, Address: row.area, About: row.what }
    : { _subject: `MeriGali: fare report, ${row.start} to ${row.finish}`, City: row.city, From: row.start, To: row.finish, Paid: `₹${row.paid}`, For: row.mode === 'seat' ? 'One seat' : 'Whole auto' };
  const r = await fetch('https://formsubmit.co/ajax/' + to, { method: 'POST', signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...body, _template: 'table' }) });
  const answer = await r.json().catch(() => ({}));
  if (!r.ok || String(answer.success) !== 'true') throw new Error(answer.message || 'The email was not sent.');
}
