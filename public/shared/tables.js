/* Every table in the database is described here, once.
   The server builds the SQL tables from it, checks incoming data with it,
   and the admin panel draws its forms from it.
   Field: [column, label, type, options]
   Types: text, long, int, number, yesno, choice, days */

/* The five cities, in the order of the railway line */
export const CITIES = { jaipur: 'Jaipur', delhi: 'Delhi', meerut: 'Meerut', lucknow: 'Lucknow', varanasi: 'Varanasi' };
const city = ['city', 'City', 'choice', { choices: Object.keys(CITIES), required: true }];
const need = { required: true };

export const tables = {
  fares: { title: 'Auto fares', one: 'fare', show: ['start', 'finish', 'full_fare'], fields: [
    city, ['start', 'From', 'text', need], ['finish', 'To', 'text', need], ['km', 'Distance in km', 'number'],
    ['full_fare', 'Whole auto, e.g. ₹60–70', 'text'], ['seat_fare', 'Per seat, e.g. ₹10', 'text'],
    ['source', 'Where the fare comes from', 'text']] },
  shops: { title: 'Famous shops', one: 'shop', show: ['name', 'area'], fields: [
    city, ['name', 'Shop name', 'text', need], ['hindi', 'Name in Hindi, as on the board', 'text'], ['since', 'Started in (year)', 'int'], ['what', 'What it is known for', 'long', need], ['area', 'Area', 'text', need],
    ['phone', 'Phone', 'text']] },
  places: { title: 'Places to see', one: 'place', show: ['name', 'minutes'], fields: [
    city, ['name', 'Name', 'text', need], ['about', 'About', 'long', need],
    ['lat', 'Latitude', 'number'], ['lng', 'Longitude', 'number'], ['minutes', 'Minutes to spend there', 'int'],
    ['opens', 'Opens at hour (0–23)', 'number'], ['closes', 'Closes at hour (0–24)', 'number'], ['shut', 'Shut every week on', 'days'],
    ['photo', 'Photo file or link', 'text'], ['photo_by', 'Photographer', 'text'], ['photo_licence', 'Photo licence', 'text'], ['photo_link', 'Photo page', 'text']] },
  stays: { title: 'Places to stay', one: 'stay', show: ['name', 'area'], fields: [
    city, ['name', 'Name', 'text', need], ['kind', 'Type', 'choice', { choices: ['Hotel', 'Budget', 'Heritage', 'Resort', 'Hostel', 'Dharamshala'], required: true }],
    ['area', 'Area', 'text', need], ['note', 'Good to know', 'long'], ['phone', 'Phone', 'text']] },
  foods: { title: 'Food by time', one: 'dish', show: ['name', 'slot'], fields: [
    city, ['name', 'Dish', 'text', need], ['slot', 'Time of day', 'choice', { choices: ['morning', 'afternoon', 'evening', 'night'], required: true }],
    ['shop', 'Shop or stall', 'text'], ['area', 'Area', 'text', need], ['note', 'Tip', 'long']] },
  markets: { title: 'Bazaar days', one: 'bazaar', show: ['name', 'closed'], fields: [
    city, ['name', 'Bazaar', 'text', need], ['known_for', 'Known for', 'text', need],
    ['closed', 'Closed on', 'days'], ['sure', 'Closing day is confirmed', 'yesno'], ['note', 'Note', 'text']] },
  events: { title: 'City calendar', one: 'event', show: ['name', 'when_text'], fields: [
    city, ['name', 'Event', 'text', need], ['month', 'Month (1–12)', 'int', need], ['when_text', 'When', 'text', need], ['about', 'About', 'long']] },
  contacts: { title: 'Emergency', one: 'contact', show: ['name', 'phone'], fields: [
    ['city', 'City', 'choice', { choices: ['all', ...Object.keys(CITIES)], required: true }],
    ['name', 'Name', 'text', need], ['phone', 'Number', 'text'], ['note', 'Note', 'text']] },
  cities: { title: 'City details', one: 'city', fixed: true, show: ['name'], fields: [
    ['name', 'Name', 'text', need], ['intro', 'Introduction', 'long', need], ['fare_title', 'Fares heading', 'text', need], ['fare_note', 'Note under fares', 'long'],
    ['shop_title', 'Shops heading', 'text', need], ['lat', 'Station latitude', 'number', need], ['lng', 'Station longitude', 'number', need],
    ['rate_low', 'Rough auto rate per km, low', 'number', need], ['rate_high', 'Rough auto rate per km, high', 'number', need]] },
  /* The two tables below are filled by visitors, then checked by the team */
  requests: { title: 'Shop requests', one: 'request', inbox: true, show: ['name', 'area'], fields: [
    city, ['kind', 'Type', 'choice', { choices: ['shop', 'stay'], required: true }], ['name', 'Name', 'text', need], ['phone', 'Mobile number', 'text', need],
    ['area', 'Address or landmark', 'text', need], ['what', 'What they offer', 'long', need],
    ['status', 'Status', 'choice', { choices: ['new', 'approved', 'rejected'], required: true }], ['created_at', 'Received', 'text']] },
  reports: { title: 'Fare reports', one: 'report', inbox: true, show: ['start', 'finish', 'paid'], fields: [
    city, ['start', 'From', 'text', need], ['finish', 'To', 'text', need], ['paid', 'Paid in rupees', 'int', need],
    ['mode', 'For', 'choice', { choices: ['full', 'seat'], required: true }],
    ['status', 'Status', 'choice', { choices: ['new', 'approved', 'rejected'], required: true }], ['created_at', 'Received', 'text']] }
};

/* Checks one row. Returns { row, errors }, where row holds only known columns. */
export function check(tableName, input = {}) {
  const row = {}, errors = {};
  for (const [name, label, type, opt = {}] of tables[tableName].fields) {
    let v = input[name];
    if (typeof v === 'string') v = v.trim();
    if (v === undefined || v === null || v === '') {
      if (opt.required) errors[name] = `${label} is needed.`;
      row[name] = type === 'yesno' ? 0 : null;
      continue;
    }
    if (type === 'int' || type === 'number') {
      v = Number(v);
      if (!Number.isFinite(v) || (type === 'int' && !Number.isInteger(v))) errors[name] = `${label} must be a number.`;
    } else if (type === 'yesno') v = v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0;
    else if (type === 'choice') { if (!opt.choices.includes(v)) errors[name] = `Choose one of: ${opt.choices.join(', ')}.`; }
    else if (type === 'days') { v = String(v); if (!/^[0-6](,[0-6])*$/.test(v)) errors[name] = 'Choose days of the week.'; }
    else { v = String(v); if (v.length > (type === 'long' ? 600 : 160)) errors[name] = `${label} is too long.`; }
    row[name] = v;
  }
  return { row, errors };
}
