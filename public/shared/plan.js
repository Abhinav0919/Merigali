/* Makes a route for "I have 3 hours".
   It starts at the station, and each time goes to the place that costs the least time,
   as long as that place is open and there is time to come back. */

const rad = d => d * Math.PI / 180;
export function roadKm(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h)) * 1.35; // roads are about a third longer than a straight line
}
const rideMinutes = km => Math.round(km / 18 * 60) + 5; // 18 km an hour in traffic, 5 minutes to find an auto
const ten = n => Math.round(n / 10) * 10;
export const roughFare = (km, city) => {
  const low = Math.max(20, ten(km * city.rate_low));
  return [low, Math.max(low + 10, ten(km * city.rate_high))];
};
export const slotAt = minute => { const h = Math.floor(minute / 60) % 24; return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 16 ? 'afternoon' : h >= 16 && h < 20 ? 'evening' : 'night'; };

export const shutOn = (place, day) => (place.shut ?? '').split(',').includes(String(day));

export function makePlan({ city, places, foods }, hours, startMinute, day) {
  const end = startMinute + hours * 60, stops = [];
  let left = places.filter(p => p.lat && p.lng && p.minutes && !shutOn(p, day)), here = city, now = startMinute, ate = false;
  for (;;) {
    if (!ate && now - startMinute >= hours * 60 * 0.6) { // stop for food once, after the middle
      const dish = foods.find(f => f.slot === slotAt(now + 10));
      ate = true;
      if (dish && now + 30 + rideMinutes(roadKm(here, city)) <= end) {
        stops.push({ type: 'food', name: dish.name, detail: [dish.shop, dish.area].filter(Boolean).join(', '), arrive: now + 10, leave: now + 30 });
        now += 30;
      }
    }
    let best = null;
    left.forEach((p, order) => {
      const km = roadKm(here, p), ride = rideMinutes(km);
      const arrive = Math.max(now + ride, (p.opens ?? 0) * 60), leave = arrive + p.minutes;
      if (leave > (p.closes ?? 24) * 60 || leave + rideMinutes(roadKm(p, city)) > end) return;
      const cost = arrive - now + order * 5; // places listed first are the ones not to miss
      if (!best || cost < best.cost) best = { cost, p, km, ride, arrive, leave };
    });
    if (!best) break;
    const { p, km, ride, arrive, leave } = best;
    stops.push({ type: 'place', name: p.name, detail: p.about, km: +km.toFixed(1), ride, fare: roughFare(km, city), arrive, leave });
    here = p; now = leave; left = left.filter(x => x !== p);
  }
  if (!stops.some(s => s.type === 'place')) return null;
  const km = roadKm(here, city), ride = rideMinutes(km);
  stops.push({ type: 'back', name: 'Back at the station', km: +km.toFixed(1), ride, fare: roughFare(km, city), arrive: now + ride });
  const total = stops.reduce((t, s) => s.fare ? [t[0] + s.fare[0], t[1] + s.fare[1]] : t, [0, 0]);
  return { stops, total };
}
export const clock = m => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(Math.round(m % 60)).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
