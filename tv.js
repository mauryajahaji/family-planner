/* Family Planner TV app. Reads the family's data live and shows it as colourful tiles. */
(function () {
'use strict';
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FS = FP.S, D = FP.d;
const C = (w) => FP.color(w);
const dark = (w) => (w === 'Babu' ? '#9a4a00' : C(w));

/* ---------- Privacy ---------- */
let GUEST_LOCAL = null, UNLOCK = 0, PINFOR = null, PINBUF = '', PINFOC = 0, PINMSG = '';
const settings = () => (FS.family && FS.family.settings) || {};
const GUEST = () => (GUEST_LOCAL != null ? GUEST_LOCAL : !!settings().guest);
const LOCKED = () => new Set(settings().locked || ['month', 'home', 'renew', 'health', 'meds', 'kids', 'family']);
const unlocked = () => Date.now() < UNLOCK;
const isLocked = (k) => LOCKED().has(k) && !unlocked();
const vis = (it) => !it.private || unlocked();
const L = (mod) => FP.list(mod).filter(vis);
const ALL = () => FP.all().filter(vis);
const occ = (a, b) => D.between(ALL(), a, b);
const SKIP = ['milk', 'maid', 'meter', 'body', 'screen', 'star', 'dose', 'hisab', 'memory', 'kudos', 'marks'];

/* ---------- Weather (live, no key) ---------- */
const PL = [['Kolkata', 22.5726, 88.3639], ['Haldia', 22.0667, 88.0698], ['Diamond Harbour', 22.1911, 88.1904], ['Sagar', 21.6528, 88.0753]];
let W = null, AQI = null, WAVE = null;
const WC = (c) => c == null ? '' : c === 0 ? 'clear' : c <= 2 ? 'partly cloudy' : c === 3 ? 'cloudy' : c <= 48 ? 'foggy' : c <= 57 ? 'drizzle' : c <= 67 ? 'rain' : c <= 77 ? 'snow' : c <= 82 ? 'showers' : 'thunderstorm';
async function loadWeather() {
  const q = 'latitude=' + PL.map((p) => p[1]).join(',') + '&longitude=' + PL.map((p) => p[2]).join(',') + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation&hourly=precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=5';
  try { const r = await fetch('https://api.open-meteo.com/v1/forecast?' + q); const j = await r.json(); W = Array.isArray(j) ? j : [j]; } catch (e) { }
  try { const r = await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=22.5726&longitude=88.3639&current=us_aqi'); AQI = (await r.json()).current.us_aqi; } catch (e) { }
  try { const r = await fetch('https://marine-api.open-meteo.com/v1/marine?latitude=21.45&longitude=88.15&current=wave_height'); WAVE = (await r.json()).current.wave_height; } catch (e) { }
  draw();
}
function wx(i) {
  if (!W || !W[i]) return { t: '--', f: '--', c: 'weather loading', wind: '-', rain: 0, max: '-', min: '-', days: [], live: false };
  const x = W[i], h = new Date().getHours(), hp = x.hourly && x.hourly.precipitation_probability;
  return { t: Math.round(x.current.temperature_2m), f: Math.round(x.current.apparent_temperature), c: WC(x.current.weather_code), wind: Math.round(x.current.wind_speed_10m),
    rain: hp && hp[h] != null ? hp[h] : x.daily.precipitation_probability_max[0], max: Math.round(x.daily.temperature_2m_max[0]), min: Math.round(x.daily.temperature_2m_min[0]),
    days: x.daily.time.slice(1, 5).map((d, k) => [Math.round(x.daily.temperature_2m_max[k + 1]), Math.round(x.daily.temperature_2m_min[k + 1]), x.daily.weather_code[k + 1], d]), live: true };
}
function advice(k) {
  if (!k.live) return 'Weather will appear when the TV is online.';
  const a = []; if (k.rain >= 50) a.push('Take an umbrella'); if (k.t <= 17) a.push('Jacket for school'); else if (k.max >= 34) a.push('Carry water, it\'s hot');
  if (AQI != null && AQI > 150) a.push('Mask outdoors: air is poor (' + AQI + ')'); else if (AQI != null) a.push('Air quality ' + AQI);
  if (!a.length) a.push('Nice day outside'); return a.join('. ') + '.';
}
// Bay of Bengal cyclone status. Real feed (IMD / NDMA) is read by the server job and saved in family settings.
function cyclone() { const c = settings().cyclone; return c && c.active ? c : null; }

/* ---------- Small helpers ---------- */
const now = () => new Date();
const hm = (d) => { const h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ':' + String(m).padStart(2, '0'); };
const dayname = (d) => D.DOW[d.getDay()].replace('Sun', 'Sunday').replace('Mon', 'Monday').replace('Tue', 'Tuesday').replace('Wed', 'Wednesday').replace('Thu', 'Thursday').replace('Fri', 'Friday').replace('Sat', 'Saturday');
const datestr = (d) => d.getDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()];
const t12 = (t) => t ? D.time12(t) : 'All day';
const P = (w) => w ? '<span class="pill" style="background:' + C(w) + '">' + esc(w) + '</span>' : '';
const EV = (o) => '<div class="ev" style="border-color:' + C(o.it.person) + '"><small>' + t12(o.it.time) + '</small><b>' + esc(o.it.title) + '</b>' + P(o.it.person) + '</div>';
const CK = (x, on, w) => '<div class="ck"><span class="box ' + (on ? 'on' : '') + '">' + (on ? '✓' : '') + '</span><span>' + esc(x) + '</span>' + (w ? P(w) : '') + '</div>';
const EMPTY = (what) => '<div class="empty">Add from the phone: ' + esc(what) + '</div>';
const tile = (cls, area, title, body, style) => '<div class="t ' + cls + '" style="grid-area:' + area + ';' + (style || '') + '"><h3>' + title + '</h3>' + body + '</div>';
const left = (s) => D.daysBetween(D.today(), s);
const dleft = (n) => n < 0 ? (-n) + ' days late' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days';
const dcol = (n) => n < 0 ? '#d7261e' : n <= 30 ? '#ff6b5e' : n <= 90 ? '#ff8a00' : '#16a36b';
const rupee = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const sun = '<svg class="sun" viewBox="0 0 100 100"><circle cx="50" cy="50" r="22" fill="#ffd54a"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => '<rect x="48" y="6" width="4" height="16" rx="2" fill="#ffd54a" transform="rotate(' + i * 45 + ' 50 50)"/>').join('') + '</svg>';
const cloud = '<svg class="sun" viewBox="0 0 100 100"><circle cx="38" cy="58" r="20" fill="#fff"/><circle cx="60" cy="50" r="24" fill="#fff"/><rect x="20" y="58" width="64" height="20" rx="10" fill="#fff"/></svg>';
const icon = (k) => !k.live ? '' : (k.c === 'clear' || k.c === 'partly cloudy') ? sun : cloud;
const people = () => FP.people().slice(0, 6);
const kids = () => { const k = settings().kids; if (k && k.length) return k; return people().filter((p) => ['Lado', 'Babu'].indexOf(p) >= 0); };
const safe = (f, d) => { try { return f(); } catch (e) { console.warn(e); return d === undefined ? '' : d; } };
function places() { return PL.map((p, i) => { const k = wx(i); return '<div class="row"><b>' + (p[0] === 'Diamond Harbour' ? 'D. Harbour' : p[0]) + '</b><span>' + k.t + '° · rain ' + k.rain + '% · ' + k.wind + ' km/h' + (i === 3 && WAVE != null ? ' · waves ' + WAVE.toFixed(1) + ' m' : '') + '</span></div>'; }).join(''); }
const todayOcc = () => occ(D.today(), D.today()).filter((o) => SKIP.indexOf(o.it.module) < 0);
function nextUp() {
  const n = now(), m = n.getHours() * 60 + n.getMinutes();
  const e = todayOcc().filter((o) => o.it.time).map((o) => [o.it.time.split(':').reduce((a, b, i) => i ? a + +b : +b * 60, 0), o]).find((x) => x[0] > m);
  if (!e) return null;
  const d = e[0] - m; return [e[1].it.title, d >= 60 ? Math.floor(d / 60) + '<span style="font-size:48px"> h </span>' + (d % 60) + '<span style="font-size:48px"> min</span>' : d + '<span style="font-size:48px"> min</span>', (e[1].it.person ? e[1].it.person + ': ' : '') + 'be ready by ' + t12(e[1].it.time), d];
}
function countdown(n) { return D.between(ALL().filter((i) => ['event', 'birthday', 'trip', 'school', 'puja', 'guest', 'ticket'].indexOf(i.module) >= 0), D.addDays(D.today(), 1), D.addDays(D.today(), 120)).slice(0, n || 5); }
function onThisDay() { const md = D.today().slice(5); return L('memory').filter((i) => i.date && i.date.slice(5) === md && i.date < D.today()); }
function photo(it, style) { const p = (it.data && it.data.photos) || []; return p.length ? '<img data-photo="' + esc(p[0]) + '" style="' + (style || '') + '">' : ''; }
async function fillPhotos() { const imgs = document.querySelectorAll('#root img[data-photo]'); for (let i = 0; i < imgs.length; i++) { const u = await FP.photoUrl(imgs[i].dataset.photo); if (u) imgs[i].src = u; } }

/* ---------- Screens ---------- */
const S = {};
const NAMES = { master: 'Main', morning: 'Today', evening: 'Tonight', month: 'Month', week: 'Week', home: 'Home', renew: 'Renewals', health: 'Health', meds: 'First aid', kids: 'Kids', family: 'Family', trips: 'Trips', ward: 'Wardrobe', night: 'Memories', alerts: 'Alerts' };
const TABS = [['morning', '#2f8cff'], ['evening', '#1d2533'], ['month', '#ff6b5e'], ['week', '#2f8cff'], ['home', '#16a36b'], ['renew', '#6b4fd8'], ['health', '#2fcf8f'], ['meds', '#d7261e'], ['kids', '#ff8a00'], ['family', '#e0458b'], ['trips', '#5cc8f0'], ['ward', '#8f6bff'], ['night', '#5b3fa8'], ['alerts', '#ff6b5e']];
const ORDER = TABS.map((t) => t[0]);

function urgent() {
  const out = [], add = (score, tab, txt, col) => out.push([score, tab, txt, col]);
  safe(() => { const c = cyclone(); if (c) add(100, 'alerts', c.title || 'Cyclone warning for the Bay of Bengal', '#d7261e'); });
  safe(() => { const u = nextUp(); if (u && u[3] <= 180) add(90, 'morning', u[0] + ' in ' + u[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), '#2f8cff'); });
  safe(() => FP.list('med').filter((i) => i.date && left(i.date) < 0).forEach((i) => add(85, 'meds', i.title + ' expired, replace', '#d7261e')));
  safe(() => FP.list('med').filter((i) => ['low', 'out'].indexOf((i.data || {}).stock) >= 0).slice(0, 2).forEach((i) => add(60, 'meds', i.title + ' is ' + i.data.stock + ', buy more', '#ff6b5e')));
  safe(() => FP.upcoming(14).forEach((o) => {
    const it = o.it, m = FP.MOD[it.module]; if (['meal', 'routine', 'chore', 'leave', 'annual'].indexOf(it.module) >= 0) return; if (['event', 'task'].indexOf(it.module) >= 0 && o.left > 1) return;
    if (it.module === 'event' && o.left === 0 && it.time) return;
    const tab = m.tab === 'night' ? 'master' : m.tab, amt = it.data && it.data.amount ? ' ' + rupee(it.data.amount) : '';
    const sc = o.left < 0 ? 88 : o.left === 0 ? 82 : 80 - Math.min(o.left, 14);
    add(sc, tab, it.title + amt + (it.person && it.person !== 'All' ? ' (' + it.person + ')' : '') + ' · ' + (o.left < 0 ? 'overdue' : dleft(o.left)), it.private ? '#9aa5b1' : dcol(o.left));
  }));
  safe(() => { const k = wx(0); if (k.live && (k.rain >= 50 || k.t <= 16 || k.max >= 34 || (AQI != null && AQI > 150))) add(65, 'morning', advice(k), '#5cc8f0'); });
  const priv = FP.upcoming(14).filter((o) => o.it.private && !unlocked()).length;
  const open = out.filter((p) => !isLocked(p[1]) || p[1] === 'master');
  const hid = out.length - open.length + priv;
  const res = open.filter((p) => p[3] !== '#9aa5b1').sort((a, b) => b[0] - a[0]);
  if (hid) res.push([1, 'master', hid + ' private reminder' + (hid > 1 ? 's' : '') + ' hidden · open a locked tab with the PIN to see', '#9aa5b1']);
  return res;
}
function badge(k) {
  return safe(() => ({
    morning: () => { const n = todayOcc().length; return n ? n + ' today' : 'Free day'; },
    evening: () => { const c = L('chore').filter((i) => !i.done).length; return c ? c + ' chores left' : 'All done'; },
    month: () => { const b = FP.upcoming(31).filter((o) => o.it.module === 'bill').length; return b ? b + ' bills due' : 'No bills due'; },
    week: () => { const n = occ(D.today(), D.addDays(D.today(), 6)).length; return n + ' this week'; },
    home: () => { const g = L('grocery').filter((i) => ['low', 'out'].indexOf((i.data || {}).level) >= 0).length; return g ? g + ' items low' : 'All stocked'; },
    renew: () => { const c = L('renewal').filter((i) => i.date && left(D.nextDate(i)) <= 30).length; return c ? c + ' due in 30 days' : 'All fine'; },
    health: () => { const c = FP.upcoming(30).filter((o) => FP.MOD[o.it.module].tab === 'health').length; return c ? c + ' due soon' : 'Up to date'; },
    meds: () => { const c = L('med').filter((i) => (i.date && left(i.date) <= 30) || ['low', 'out'].indexOf((i.data || {}).stock) >= 0).length; return c ? c + ' need action' : L('med').length ? 'Kit OK' : 'Not set up'; },
    kids: () => kids().map((w) => '★ ' + stars(w)).join(' · '),
    family: () => { const b = L('budget'); if (!b.length) return L('contact').length + ' contacts'; const s = b.reduce((a, i) => a + Number(i.data.spent || 0), 0), l = b.reduce((a, i) => a + Number(i.data.limit || 0), 0); return l ? Math.round(s / l * 100) + '% budget used' : ''; },
    trips: () => { const t = L('trip').filter((i) => i.date && i.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date))[0]; return t ? t.title + ' ' + D.rel(t.date) : 'Plan an outing'; },
    ward: () => { const n = L('cloth').filter((i) => (i.data || {}).state === 'To iron').length; return n ? n + ' to iron' : L('cloth').length + ' items'; },
    night: () => onThisDay().length ? 'On this day' : L('memory').length + ' memories',
    alerts: () => cyclone() ? 'WARNING' : 'No warning'
  }[k] || (() => ''))(), '');
}
function stars(w) { return L('star').filter((i) => i.person === w).reduce((a, i) => a + Number((i.data || {}).stars || 0), 0); }

let FOC = 0;
S.master = function () {
  const n = now(), k = wx(0), h = n.getHours(), greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const pr = urgent(), td = todayOcc(), cd = countdown(3), mem = onThisDay()[0] || L('memory').sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const puja = L('puja').map((i) => [D.nextDate(i), i]).filter((x) => x[0] && left(x[0]) >= 0 && left(x[0]) <= 7).sort()[0];
  const cy = cyclone();
  return '<div class="g" style="grid-template-columns:1fr 1fr 1.9fr;grid-template-rows:.95fr .62fr auto;grid-template-areas:\'clk wx now\' \'ppl ppl now\' \'tabs tabs tabs\'">' +
    '<div class="t w" style="grid-area:clk"><h3>' + greet + ', ' + esc(FS.family.name) + '</h3><div class="xl">' + hm(n) + '</div><div class="m" style="margin-top:6px">' + dayname(n) + ', ' + datestr(n) + '</div>' + (puja ? '<div class="s" style="margin-top:6px">' + esc(D.rel(puja[0]) + ': ' + puja[1].title) + '</div>' : '') + '</div>' +
    '<div class="t blue" style="grid-area:wx">' + icon(k) + '<h3>Kolkata</h3><div class="xl">' + k.t + '°</div><div class="s" style="font-weight:800;margin-top:6px">' + esc(k.c) + (k.live ? ', ' + k.min + '° to ' + k.max + '°' : '') + '</div><div class="s" style="margin-top:8px">' + PL.slice(1).map((p, i) => (p[0] === 'Diamond Harbour' ? 'D. Harbour' : p[0]) + ' ' + wx(i + 1).t + '°').join(' · ') + '</div><div style="margin-top:10px;background:' + (cy ? '#d7261e' : 'rgba(255,255,255,.2)') + ';border-radius:12px;padding:6px 12px;font-size:20px;font-weight:800">Bay of Bengal: ' + (cy ? esc(cy.title) : 'no cyclone warning') + '</div></div>' +
    '<div class="t w" style="grid-area:now;display:flex;flex-direction:column"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3>Needs attention now</h3><span class="s" style="opacity:.6">sorted by urgency, from every tab</span></div>' +
    (pr.length ? pr.slice(0, 7).map((p, i) => '<div style="display:flex;gap:14px;align-items:center;padding:10px 14px;margin:8px 0;border-radius:16px;background:' + (i === 0 ? p[3] : '#f1f4f8') + ';color:' + (i === 0 ? '#fff' : '#14202b') + '"><span style="font-size:' + (i === 0 ? 32 : 25) + 'px;font-weight:' + (i === 0 ? 900 : 700) + ';flex:1">' + esc(p[2]) + '</span><span class="pill" style="background:' + (i === 0 ? 'rgba(255,255,255,.25)' : p[3]) + '">' + esc(NAMES[p[1]] || p[1]) + '</span></div>').join('') : '<div style="background:#2fcf8f;color:#063;border-radius:16px;padding:22px;font-size:34px;font-weight:900">All clear. Nothing urgent right now.</div>') +
    '<div style="margin-top:auto;display:grid;grid-template-columns:1.3fr 1fr;gap:14px"><div style="background:#f1f4f8;border-radius:16px;padding:12px 16px"><div class="s" style="font-weight:900;opacity:.7">Coming up</div><div style="font-size:22px">' + (cd.length ? cd.map((o) => esc(o.it.title) + ' <b>' + left(o.on) + 'd</b>').join(' · ') : 'Nothing planned yet') + '</div></div>' +
    '<div style="background:#2b2440;color:#fff;border-radius:16px;padding:12px 16px;display:flex;gap:12px;align-items:center">' + (mem ? photo(mem, 'width:64px;height:64px;border-radius:10px;object-fit:cover') + '<div><div class="s" style="font-weight:900;opacity:.75">' + (onThisDay().length ? 'On this day, ' + mem.date.slice(0, 4) : 'Memory · ' + D.nice(mem.date, true)) + '</div><div style="font-size:22px;font-weight:800">' + esc(mem.title) + '</div></div>' : '<div class="s">Add family memories from the phone</div>') + '</div></div></div>' +
    '<div class="t lav" style="grid-area:ppl;display:grid;grid-template-columns:repeat(' + Math.min(people().length, 4) + ',1fr);gap:16px;padding:18px 22px">' + people().slice(0, 4).map((w) => {
      const nx = td.filter((o) => o.it.person === w || o.it.person === 'All')[0], ch = L('chore').filter((i) => i.person === w), dn = ch.filter((i) => i.done).length;
      return '<div><b style="font-size:28px;color:' + dark(w) + '">' + esc(w) + '</b><div class="s" style="font-weight:800">' + (nx ? esc(t12(nx.it.time) + ' ' + nx.it.title) : 'Free day') + '</div>' + (ch.length ? '<div class="bar" style="margin-top:8px"><i style="width:' + dn / ch.length * 100 + '%;background:' + C(w) + '"></i></div><div style="font-size:18px">' + dn + ' of ' + ch.length + ' chores</div>' : '') + '</div>';
    }).join('') + '</div>' +
    '<div style="grid-area:tabs;display:grid;grid-template-columns:repeat(7,1fr);gap:12px">' + TABS.map((t, i) => '<div data-tab="' + t[0] + '" style="cursor:pointer;background:' + t[1] + ';color:#fff;border-radius:20px;padding:12px 16px;outline:' + (i === FOC ? '6px solid #14202b' : 'none') + ';outline-offset:3px;' + (GUEST() && LOCKED().has(t[0]) ? 'opacity:.35' : '') + '"><div style="font-size:25px;font-weight:900">' + esc(NAMES[t[0]]) + (LOCKED().has(t[0]) && !unlocked() ? ' 🔒' : '') + '</div><div style="font-size:18px;font-weight:700;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (isLocked(t[0]) ? 'PIN needed' : esc(badge(t[0]))) + '</div></div>').join('') + '</div></div>';
};

S.morning = function () {
  const k = wx(0), n = now(), u = nextUp(), td = todayOcc(), r = L('routine'), rem = L('task').filter((i) => !i.done && !i.date);
  const ex = L('exercise');
  const byP = {}; r.forEach((i) => { (byP[i.person || 'All'] = byP[i.person || 'All'] || []).push(i); });
  return '<div class="g" style="grid-template-columns:1fr 1fr 1.35fr 1fr;grid-template-rows:1fr 1.1fr .95fr;grid-template-areas:\'clk wx plan go\' \'line line line kids\' \'coast coast meds kids\'">' +
    tile('w', 'clk', dayname(n), '<div class="xl">' + hm(n) + '</div><div class="m" style="margin-top:8px">' + datestr(n) + '</div>') +
    '<div class="t blue" style="grid-area:wx">' + icon(k) + '<h3>Kolkata now</h3><div class="xl">' + k.t + '°</div><div class="m" style="font-size:28px;margin-top:6px">' + esc(k.c) + (k.live ? ', ' + k.min + '° to ' + k.max + '°' : '') + '</div><div style="margin-top:12px;background:rgba(255,255,255,.2);border-radius:14px;padding:10px 14px;font-weight:800;font-size:23px">' + esc(advice(k)) + '</div></div>' +
    tile('w', 'plan', 'Today', td.length ? td.slice(0, 6).map(EV).join('') + (td.length > 6 ? '<div class="s">+' + (td.length - 6) + ' more</div>' : '') : EMPTY('Calendar → Events, To-dos')) +
    (u ? tile('coral', 'go', esc(u[0]) + ' in', '<div class="xl">' + u[1] + '</div><div class="m" style="font-size:28px;margin-top:10px">' + esc(u[2]) + '</div>') : tile('coral', 'go', 'Next up', '<div class="l">Nothing timed</div><div class="m" style="font-size:28px;margin-top:10px">' + (td.length ? 'Rest of the day is free' : 'A free day') + '</div>')) +
    tile('w', 'line', 'Who is where today', timeline(td)) +
    tile('amber', 'kids', 'Morning checklist', Object.keys(byP).length ? Object.keys(byP).map((w) => '<div class="m" style="font-size:28px;color:' + dark(w) + ';margin:8px 0 4px">' + esc(w) + '</div>' + byP[w].map((i) => CK(i.title, i.done)).join('')).join('') : EMPTY('Everyday → Morning checklist')) +
    tile('sky', 'coast', 'Weather around', places()) +
    tile('lav', 'meds', 'Reminders', (ex.length ? '<div class="s" style="font-weight:800;margin-bottom:4px">Exercise: ' + ex.map((i) => esc(i.person + ' ' + i.title + (i.time ? ' ' + D.time12(i.time) : ''))).join(' · ') + '</div>' : '') + (rem.length ? rem.slice(0, 5).map((i) => CK(i.title, i.done, i.person)).join('') : EMPTY('To-dos without a date'))) + '</div>';
};
function timeline(td) {
  const ps = people().slice(0, 4), H = [6, 8, 10, 12, 14, 16, 18, 20, 22], x = (h) => ((h - 6) / 16 * 100) + '%', n = now(), nh = n.getHours() + n.getMinutes() / 60;
  const blocks = td.filter((o) => o.it.time);
  if (!blocks.length) return EMPTY('add a time to events to see them here');
  return '<div class="tl">' + ps.map((w, i) => '<div class="who" style="top:' + (i * 72 + 10) + 'px;color:' + dark(w) + '">' + esc(w) + '</div>').join('') + '<div class="ln">' +
    blocks.map((o) => { const [hh, mm] = o.it.time.split(':').map(Number), s = Math.max(6, hh + mm / 60), dur = Number((o.it.data || {}).hours || 1); const rows = o.it.person === 'All' || !o.it.person ? ps.map((_, i) => i) : [ps.indexOf(o.it.person)].filter((i) => i >= 0);
      return rows.map((i) => '<div class="blk" style="top:' + i * 72 + 'px;left:' + x(s) + ';width:calc(' + Math.min(dur, 22 - s) / 16 * 100 + '% - 6px);background:' + C(o.it.person) + '">' + esc(o.it.title) + '</div>').join(''); }).join('') +
    H.map((h) => '<div class="hr" style="left:' + x(h) + '">' + (h > 12 ? h - 12 : h) + (h >= 12 ? ' pm' : ' am') + '</div>').join('') + (nh >= 6 && nh <= 22 ? '<div class="now" style="left:' + x(nh) + '"></div>' : '') + '</div></div>';
}

S.evening = function () {
  const k = wx(0), n = now(), d = k.days[0], tm = D.addDays(D.today(), 1), tmr = occ(tm, tm).filter((o) => SKIP.indexOf(o.it.module) < 0), cd = countdown(5);
  const ch = L('chore'), ps = [...new Set(ch.map((i) => i.person).filter(Boolean))];
  const meal = (s) => L('meal').find((i) => i.date === s);
  const turn = ch.filter((i) => (i.data || {}).repeat === 'daily' && !i.done).slice(0, 2);
  return '<div class="g" style="grid-template-columns:1fr 1.1fr 1.2fr 1fr;grid-template-rows:1fr 1.15fr 1fr;grid-template-areas:\'clk wx tmr count\' \'chores chores tmr turn\' \'food shop notes stars\'">' +
    tile('w', 'clk', dayname(n) + ' evening', '<div class="xl">' + hm(n) + '</div><div class="m" style="margin-top:8px">' + datestr(n) + '</div>') +
    tile('dark', 'wx', 'Kolkata tonight', '<div class="xl">' + k.t + '°</div><div class="m" style="font-size:28px;margin-top:6px">' + esc(k.c) + (k.live ? ', low ' + k.min + '°' : '') + '</div>' + (d ? '<div style="margin-top:12px;font-size:23px;font-weight:800">Tomorrow ' + d[0] + '° / ' + d[1] + '° · ' + WC(d[2]) + '</div>' : '')) +
    tile('w', 'tmr', 'Get ready for tomorrow', tmr.length ? tmr.slice(0, 7).map(EV).join('') : EMPTY('Events for tomorrow')) +
    tile('lav', 'count', 'Coming up', cd.length ? cd.map((o) => '<div class="row"><span>' + esc(o.it.title) + '</span><b>' + left(o.on) + ' days</b></div>').join('') : EMPTY('Events, birthdays, trips')) +
    tile('amber', 'chores', 'Chores today', ps.length ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 36px">' + ps.slice(0, 4).map((w) => { const l = ch.filter((i) => i.person === w), dn = l.filter((i) => i.done).length, nx = l.filter((i) => !i.done).map((i) => i.title); return '<div><div style="display:flex;justify-content:space-between;font-weight:900;font-size:30px"><span>' + esc(w) + '</span><span>' + dn + ' of ' + l.length + '</span></div><div class="bar"><i style="width:' + dn / l.length * 100 + '%;background:' + C(w) + '"></i></div><div class="s">' + esc(nx.length ? nx.slice(0, 2).join(' · ') : 'All done') + '</div></div>'; }).join('') + '</div>' : EMPTY('Everyday → Chores')) +
    tile('coral', 'turn', 'Still to do tonight', turn.length ? turn.map((i, j) => '<div class="' + (j ? 'm' : 'l') + '" style="' + (j ? 'margin-top:16px' : '') + '">' + esc(i.person || '') + '</div><div style="font-size:26px;font-weight:800">' + esc(i.title) + '</div>').join('') : '<div class="l">All done</div>') +
    tile('green', 'food', 'Dinner', meal(D.today()) ? '<div class="m">' + esc(meal(D.today()).title) + '</div>' + (meal(tm) ? '<div class="s" style="margin-top:10px">Tomorrow: ' + esc(meal(tm).title) + '</div>' : '') : EMPTY('Everyday → Meal plan')) +
    tile('w', 'shop', 'Shopping list', L('shopping').filter((i) => !i.done).slice(0, 7).map((i) => CK(i.title + ((i.data || {}).qty ? ' · ' + i.data.qty : ''), false)).join('') || '<div class="m">List is empty</div>') +
    tile('lav', 'notes', 'Family notes', L('note').slice(-4).reverse().map((i) => '<div class="note">' + P(i.person) + ' ' + esc(i.title) + '</div>').join('') || EMPTY('Everyday → Notes board')) +
    tile('yellow', 'stars', 'Stars', kids().length ? kids().map((w) => '<div class="row"><b style="color:' + dark(w) + '">' + esc(w) + '</b><b>★ ' + stars(w) + '</b></div>').join('') : EMPTY('Kids → Stars')) + '</div>';
};

S.month = function () {
  const n = now(), mon = D.today().slice(0, 7), mn = datestr(n).split(' ')[1], rate = Number(settings().milkRate || 0);
  const milk = L('milk').filter((i) => i.date && i.date.slice(0, 7) === mon), lit = milk.reduce((a, i) => a + Number(i.data.litres || 0), 0);
  const dim = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
  const end = D.iso(new Date(n.getFullYear(), n.getMonth() + 1, 0)), start = mon + '-01';
  const bills = D.between(L('bill'), start, end), jobs = L('job'), jp = [...new Set(jobs.map((i) => i.person || 'All'))];
  const sch = D.between(L('school').concat(L('leave')), D.today(), D.addDays(D.today(), 45)).slice(0, 7);
  const yr = L('annual').sort((a, b) => D.MON.indexOf(a.data.month) - D.MON.indexOf(b.data.month));
  return '<div class="g" style="grid-template-columns:1.1fr 1fr 1fr;grid-template-rows:auto 1fr 1fr;grid-template-areas:\'head head head\' \'jobs bills milk\' \'jobs school year\'">' +
    '<div class="t blue" style="grid-area:head;display:flex;justify-content:space-between;align-items:center"><div><h3>This month</h3><div class="l" style="font-size:56px">' + mn + ' plan and accounts</div></div><div style="text-align:right"><div class="m">' + hm(n) + '</div><div class="s">' + dayname(n) + ', ' + datestr(n) + '</div></div></div>' +
    tile('w', 'jobs', 'Jobs this month, by person', jp.length ? jp.slice(0, 4).map((w) => '<div style="margin:10px 0 14px"><div class="m" style="font-size:28px;color:' + dark(w) + '">' + esc(w) + '</div>' + jobs.filter((i) => (i.person || 'All') === w).slice(0, 4).map((i) => CK(i.title, i.done)).join('') + '</div>').join('') : EMPTY('Calendar → Monthly jobs')) +
    tile('coral', 'bills', 'Bills', bills.length ? bills.slice(0, 6).map((o) => { const paid = o.it.done && o.on === o.it.date; return '<div class="row" style="border-color:rgba(255,255,255,.25);' + (paid ? 'opacity:.6' : '') + '"><span><b>' + esc(o.it.title) + '</b><br><span style="font-size:20px">' + (paid ? 'Paid' : 'Due ' + D.nice(o.on)) + '</span></span><b>' + (o.it.data.amount ? rupee(o.it.data.amount) : '') + (paid ? ' ✓' : '') + '</b></div>'; }).join('') : EMPTY('Money → Bills')) +
    tile('green', 'milk', 'Milkman hisab · ' + mn, milk.length ? '<div class="l">' + lit + ' L</div><div class="m" style="font-size:30px;margin-top:6px">' + (rate ? '× ₹' + rate + ' = ' + rupee(lit * rate) : 'Set the rate on the phone') + '</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:14px">' + Array.from({ length: Math.min(dim, n.getDate()) }, (_, i) => { const it = milk.find((m) => Number(m.date.slice(8)) === i + 1), v = it ? Number(it.data.litres) : 0; return '<span style="width:46px;height:46px;border-radius:10px;background:' + (v ? '#fff' : 'rgba(0,0,0,.15)') + ';display:grid;place-items:center;font-size:17px;font-weight:900">' + (v || '–') + '</span>'; }).join('') + '</div>' : EMPTY('Money → Milkman hisab')) +
    tile('lav', 'school', 'School and leave', sch.length ? sch.map((o) => '<div class="row"><span><b>' + D.niceDay(o.on) + '</b> · ' + esc(o.it.module === 'leave' ? (o.it.title || 'Away') + ' until ' + D.nice(o.it.end_date || o.it.date) : o.it.title) + '</span>' + P(o.it.person) + '</div>').join('') : EMPTY('Calendar → School, Leave')) +
    tile('yellow', 'year', 'Year plan', yr.length ? yr.slice(0, 6).map((i) => '<div class="row"><b style="width:70px">' + esc(i.data.month || '') + '</b><span style="flex:1">' + esc(i.title) + '</span></div>').join('') : EMPTY('Calendar → Annual plan')) + '</div>';
};

S.week = function () {
  const n = now(), st = new Date(n); st.setDate(n.getDate() - n.getDay());
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(st); d.setDate(st.getDate() + i); return D.iso(d); });
  const o = occ(days[0], days[6]).filter((x) => SKIP.indexOf(x.it.module) < 0 && x.it.module !== 'meal'), ps = people().slice(0, 4);
  const meals = L('meal').filter((i) => i.date >= days[0] && i.date <= days[6]).sort((a, b) => a.date.localeCompare(b.date));
  const rota = L('chore').filter((i) => (i.data || {}).repeat === 'weekly');
  return '<div class="g" style="grid-template-columns:1.6fr 1fr;grid-template-rows:auto 1fr .8fr;grid-template-areas:\'head head\' \'week meals\' \'week rota\'">' +
    '<div class="t blue" style="grid-area:head;display:flex;justify-content:space-between;align-items:center"><div><h3>Family week</h3><div class="l" style="font-size:56px">' + D.nice(days[0]) + ' to ' + D.nice(days[6]) + '</div></div><div style="text-align:right"><div class="m">' + hm(n) + '</div><div class="s">' + o.length + ' plans this week</div></div></div>' +
    tile('w', 'week', 'Who is doing what', '<div class="wk"><div></div>' + days.map((d) => '<div class="h" style="' + (d === D.today() ? 'background:#14202b;color:#fff' : '') + '">' + D.niceDay(d).replace(/ \w+$/, '') + '</div>').join('') +
      ps.map((w) => '<div class="h" style="color:' + dark(w) + ';text-align:left">' + esc(w) + '</div>' + days.map((d) => '<div class="c">' + o.filter((x) => x.on === d && (x.it.person === w || x.it.person === 'All' || !x.it.person)).slice(0, 4).map((x) => '<div style="background:' + C(x.it.person) + '">' + esc(x.it.title) + '</div>').join('') + '</div>').join('')).join('') + '</div>') +
    tile('green', 'meals', 'Meal plan', meals.length ? meals.map((i) => '<div class="row" style="padding:5px 0"><b>' + D.DOW[D.parse(i.date).getDay()] + '</b><span>' + esc(i.title) + '</span></div>').join('') : EMPTY('Everyday → Meal plan')) +
    tile('amber', 'rota', 'Weekly chores', rota.length ? rota.slice(0, 5).map((i) => '<div class="row"><b>' + esc(i.title) + '</b><span>' + esc(i.person || '') + '</span></div>').join('') : EMPTY('Chores set to weekly')) + '</div>';
};

S.home = function () {
  const n = now(), mon = D.today().slice(0, 7);
  const his = {}; L('hisab').filter((i) => i.date && i.date.slice(0, 7) === mon).forEach((i) => { const k = i.data.kind || i.title || 'Other'; his[k] = his[k] || [0, 0]; his[k][0] += Number(i.data.qty || 0); his[k][1] += Number(i.data.amount || 0); });
  const maid = L('maid').filter((i) => i.date && i.date.slice(0, 7) === mon), pres = maid.filter((i) => i.data.present === 'yes').length, half = maid.filter((i) => i.data.present === 'half day').length, abs = maid.filter((i) => i.data.present === 'no').length;
  const meters = L('meter').filter((i) => i.data.reading).sort((a, b) => b.date.localeCompare(a.date));
  const m0 = meters[0], m1 = m0 && meters.find((i) => i !== m0 && i.data.kind === m0.data.kind);
  const groc = L('grocery').filter((i) => ['low', 'out'].indexOf(i.data.level) >= 0);
  const svc = L('service').map((i) => [D.nextDate(i), i]).sort((a, b) => (a[0] || '9').localeCompare(b[0] || '9'));
  const trav = D.between(L('ticket').concat(L('guest')), D.today(), D.addDays(D.today(), 60)).slice(0, 3);
  const marks = L('marks').sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
  const bday = D.between(L('birthday'), D.today(), D.addDays(D.today(), 30)).slice(0, 3);
  const puja = D.between(L('puja'), D.today(), D.addDays(D.today(), 30)).slice(0, 3);
  return '<div class="g" style="grid-template-columns:repeat(4,1fr);grid-template-rows:auto 1fr 1fr;grid-template-areas:\'head head head head\' \'hisab maid health docs\' \'hisab grocery service net\'">' +
    '<div class="t blue" style="grid-area:head;display:flex;justify-content:space-between;align-items:center;gap:30px"><div><h3>Home and household</h3><div class="l" style="font-size:52px">' + dayname(n) + ', ' + datestr(n) + '</div><div class="s" style="margin-top:6px">' + (puja.length ? puja.map((o) => esc(D.rel(o.on) + ' ' + o.it.title)).join(' · ') : 'No puja or fast days in the next month') + '</div></div><div style="text-align:right"><div class="m">' + hm(n) + '</div></div></div>' +
    tile('green', 'hisab', 'Monthly hisab', (Object.keys(his).length ? Object.keys(his).map((k) => '<div class="row"><span><b>' + esc(k) + '</b>' + (his[k][0] ? '<br><span style="font-size:20px">' + his[k][0] + '</span>' : '') + '</span><b>' + rupee(his[k][1]) + '</b></div>').join('') : EMPTY('Money → Other hisab')) +
      (m0 ? '<div class="m" style="font-size:28px;margin-top:12px">' + esc(m0.data.kind || 'Meter') + ': ' + m0.data.reading + '</div><div class="s">' + (m1 ? '+' + (m0.data.reading - m1.data.reading) + ' since ' + D.nice(m1.date) : 'Read on ' + D.nice(m0.date)) + '</div>' : '') +
      (trav.length ? '<div style="margin-top:14px"><h3>Travel and guests</h3>' + trav.map((o) => '<div class="s" style="margin:4px 0"><b>' + D.nice(o.on) + '</b> · ' + esc(o.it.title) + (o.it.data.status ? ' · ' + esc(o.it.data.status) : '') + '</div>').join('') + '</div>' : '')) +
    tile('amber', 'maid', 'Maid this month', maid.length ? '<div class="l">' + pres + (half ? ' + ' + half + ' half' : '') + '</div><div class="m" style="font-size:28px">days came · ' + abs + ' off</div>' + (settings().maidSalary ? '<div class="s" style="margin-top:8px">Salary ' + rupee(settings().maidSalary) + '</div>' : '') : EMPTY('Money → Maid attendance')) +
    tile('lav', 'health', 'Birthdays and marks', (bday.length ? bday.map((o) => '<div class="row"><span>🎂 ' + esc(o.it.title) + '</span><b>' + esc(D.rel(o.on)) + '</b></div>').join('') : '') + (marks.length ? marks.map((i) => '<div class="s" style="margin:6px 0"><b style="color:' + dark(i.person) + '">' + esc(i.person) + '</b> · ' + esc(i.title) + ': ' + esc(i.data.scores || '') + '</div>').join('') : '') || EMPTY('Birthdays, Exam marks')) +
    tile('w', 'docs', 'Kitchen stock', L('grocery').length ? L('grocery').slice(0, 7).map((i) => '<div class="row"><span>' + esc(i.title) + '</span><b style="color:' + ({ out: '#d7261e', low: '#ff6b5e', half: '#ff8a00' }[i.data.level] || '#16a36b') + '">' + esc(i.data.level || '') + '</b></div>').join('') : EMPTY('Everyday → Kitchen stock')) +
    tile('coral', 'grocery', 'Buy soon', groc.length || L('shopping').some((i) => !i.done) ? groc.slice(0, 4).map((i) => CK(i.title, false)).join('') + L('shopping').filter((i) => !i.done).slice(0, 4).map((i) => CK(i.title, false)).join('') : '<div class="m">Nothing to buy</div>') +
    tile('sky', 'service', 'Service dates', svc.length ? svc.slice(0, 5).map((x) => '<div class="row"><span>' + esc(x[1].title) + '</span><b>' + (x[0] ? D.nice(x[0]) : '') + '</b></div>').join('') : EMPTY('Renewals and home → Service dates')) +
    tile('dark', 'net', 'Home devices', (settings().devices || []).length ? settings().devices.map((d) => '<div class="row" style="border-color:rgba(255,255,255,.2)"><span>' + esc(d.name) + '</span><b style="color:' + (d.ok ? '#2fcf8f' : '#ff6b5e') + '">' + esc(d.status || '') + '</b></div>').join('') : '<div class="s" style="opacity:.75">No cameras or sensors connected. This tile stays quiet until you add one.</div>') + '</div>';
};

let RT = 0;
S.renew = function () {
  const items = L('renewal'), groups = [...new Set(items.map((i) => i.data.group || 'Other'))];
  if (!groups.length) return '<div class="g" style="grid-template-columns:1fr"><div class="t w"><h3>Renewals and certificates</h3><div class="l">Nothing added yet</div><div class="m" style="margin-top:20px">On the phone: Tabs → Renewals and certificates → Add. Car licence, bike insurance, certificates, courses: each date sends reminders 30, 7 and 1 day before.</div></div></div>';
  RT = RT % groups.length; const g = groups[RT];
  const soon = items.map((i) => [D.nextDate(i), i]).filter((x) => x[0]).sort((a, b) => a[0].localeCompare(b[0]));
  return '<div class="g" style="grid-template-columns:1.5fr 1fr;grid-template-rows:auto 1fr;grid-template-areas:\'head head\' \'list soon\'">' +
    '<div class="t blue" style="grid-area:head;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><h3 style="margin:0 20px 0 0">Renewals · ▲▼ to switch</h3>' + groups.map((x, i) => '<span class="pill" style="font-size:24px;padding:6px 18px;background:' + (i === RT ? '#14202b' : 'rgba(255,255,255,.25)') + '">' + esc(x) + '</span>').join('') + '</div>' +
    tile('w', 'list', esc(g), items.filter((i) => (i.data.group || 'Other') === g).map((i) => { const d = D.nextDate(i), n = d ? left(d) : null; return '<div class="row" style="padding:12px 0"><span><b style="font-size:30px">' + esc(i.title) + '</b><br><span class="s">' + esc([i.person, i.data.note].filter(Boolean).join(' · ')) + '</span></span><span style="text-align:right"><b>' + (d ? D.nice(d, true) : 'No date') + '</b><br>' + (n != null ? '<span class="days" style="background:' + dcol(n) + ';color:#fff">' + dleft(n) + '</span>' : '') + '</span></div>'; }).join('')) +
    tile('lav', 'soon', 'Next 5 across all tabs', soon.slice(0, 5).map((x) => '<div class="row"><span><b>' + esc(x[1].title) + '</b><br><span class="s">' + esc(x[1].data.group || '') + '</span></span><span class="days" style="background:' + dcol(left(x[0])) + ';color:#fff">' + dleft(left(x[0])) + '</span></div>').join('') + '<div class="s" style="margin-top:14px">Edit on the phone. Reminders go to the person named, 30, 7 and 1 day before.</div>') + '</div>';
};

S.health = function () {
  const tests = L('healthtest').concat(L('doctor')).map((i) => [D.nextDate(i), i]).filter((x) => x[0] && left(x[0]) >= -30).sort((a, b) => a[0].localeCompare(b[0]));
  const vac = L('vaccine').sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const ex = L('exercise'), body = L('body');
  const ps = [...new Set(body.map((i) => i.person))].slice(0, 4);
  return '<div class="g" style="grid-template-columns:1.2fr 1fr 1fr;grid-template-rows:1fr 1fr;grid-template-areas:\'tests vac ex\' \'body body ex\'">' +
    tile('w', 'tests', 'Tests and doctor visits', tests.length ? tests.slice(0, 6).map((x) => '<div class="row"><span><b style="color:' + dark(x[1].person) + '">' + esc(x[1].person || '') + '</b> · ' + esc(x[1].title) + '</span><span class="days" style="background:' + dcol(left(x[0])) + ';color:#fff">' + dleft(left(x[0])) + '</span></div>').join('') : EMPTY('Health → Tests, Doctor visits')) +
    tile('lav', 'vac', 'Vaccinations', vac.length ? vac.slice(0, 6).map((i) => '<div class="row"><span><b>' + esc(i.person || '') + '</b> · ' + esc(i.title) + '</span><b>' + (i.done ? 'Given ✓' : i.date ? D.nice(i.date) : '') + '</b></div>').join('') + '<div class="s" style="margin-top:8px">From the doctor\'s card</div>' : EMPTY('Health → Vaccinations, from the doctor\'s card')) +
    tile('green', 'ex', 'Exercise', ex.length ? ex.map((i) => '<div style="margin:8px 0 14px"><div class="m" style="font-size:28px">' + esc(i.person || '') + '</div><div class="s">' + esc(i.title) + (i.time ? ' · ' + D.time12(i.time) : '') + (i.data.target ? ' · ' + i.data.target + ' days a week' : '') + '</div></div>').join('') : EMPTY('Health → Exercise')) +
    tile('w', 'body', 'Weight and height', ps.length ? '<div style="display:grid;grid-template-columns:repeat(' + ps.length + ',1fr);gap:24px">' + ps.map((w) => {
      const l = body.filter((i) => i.person === w && i.data.weight).sort((a, b) => a.date.localeCompare(b.date)).slice(-6), ws = l.map((i) => Number(i.data.weight)), mx = Math.max.apply(null, ws), mn = Math.min.apply(null, ws);
      const last = body.filter((i) => i.person === w).sort((a, b) => b.date.localeCompare(a.date))[0], h = last && last.data.height;
      return '<div><div class="m" style="font-size:28px;color:' + dark(w) + '">' + esc(w) + '</div><div class="l" style="font-size:48px">' + (ws.length ? ws[ws.length - 1] + ' kg' : '') + '</div><div class="s">' + [h ? h + ' cm' : '', ws.length > 1 ? (ws[ws.length - 1] - ws[0] > 0 ? '+' : '') + (ws[ws.length - 1] - ws[0]).toFixed(1) + ' kg since ' + D.nice(l[0].date) : ''].filter(Boolean).join(' · ') + '</div>' +
        (ws.length > 1 ? '<svg viewBox="0 0 200 60" style="width:100%;height:70px;margin-top:6px"><polyline fill="none" stroke="' + C(w) + '" stroke-width="5" stroke-linecap="round" points="' + ws.map((v, i) => (i / (ws.length - 1) * 190 + 5) + ',' + (55 - (mx === mn ? 25 : (v - mn) / (mx - mn) * 50))).join(' ') + '"/></svg>' : '') + '</div>';
    }).join('') + '</div>' : EMPTY('Health → Weight and height, once a month')) + '</div>';
};

S.meds = function () {
  const it = L('med').sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), act = it.filter((i) => (i.date && left(i.date) <= 30) || ['low', 'out'].indexOf(i.data.stock) >= 0);
  const doses = L('dose').filter((i) => i.date && left(i.date) >= -2).sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
  const cards = L('card');
  return '<div class="g" style="grid-template-columns:1.5fr 1fr 1fr;grid-template-rows:auto 1fr 1fr;grid-template-areas:\'head head head\' \'kit act log\' \'kit card card\'">' +
    '<div class="t red" style="grid-area:head;display:flex;justify-content:space-between;align-items:center"><div><h3>First aid and medicines</h3><div class="l" style="font-size:52px">' + esc(settings().kitPlace || 'Where is the first aid box? Set it on the phone') + '</div></div><div class="m">' + it.length + ' items</div></div>' +
    tile('w', 'kit', 'In the kit', it.length ? it.slice(0, 9).map((i) => { const n = i.date ? left(i.date) : null; return '<div class="row"><span><b>' + esc(i.title) + '</b><br><span class="s">' + esc([i.data.use, i.data.who, i.data.dose].filter(Boolean).join(' · ')) + '</span></span><span style="text-align:right">' + (n != null ? '<span class="days" style="background:' + dcol(n) + ';color:#fff">' + (n < 0 ? 'expired' : 'exp ' + D.nice(i.date)) + '</span>' : '') + '<br><span class="s">' + esc(i.data.stock || '') + '</span></span></div>'; }).join('') + (it.length > 9 ? '<div class="s">+' + (it.length - 9) + ' more</div>' : '') : EMPTY('First aid → add each medicine with use, dose from the label, expiry')) +
    tile('coral', 'act', 'Needs action', act.length ? act.slice(0, 6).map((i) => CK(i.title + (i.date && left(i.date) < 0 ? ': expired' : i.date && left(i.date) <= 30 ? ': expires ' + D.nice(i.date) : ': ' + i.data.stock), false)).join('') : '<div class="m">Kit is fine</div>') +
    tile('lav', 'log', 'Medicine given (2 days)', doses.length ? doses.slice(0, 5).map((i) => '<div class="row"><span><b>' + esc(i.person || '') + '</b> · ' + esc(i.title) + '</span><span class="s">' + D.rel(i.date) + (i.time ? ' ' + D.time12(i.time) : '') + '</span></div>').join('') + '<div class="s" style="margin-top:8px">Check here before giving another dose</div>' : '<div class="s">Log each dose on the phone so nobody gives a double dose.</div>') +
    tile('yellow', 'card', 'Emergency health card', cards.length ? '<div style="display:grid;grid-template-columns:repeat(' + Math.min(cards.length, 4) + ',1fr);gap:18px">' + cards.slice(0, 4).map((i) => '<div><div class="m" style="font-size:28px;color:' + dark(i.person) + '">' + esc(i.person) + '</div><div class="s">Blood: ' + esc(i.data.blood || 'add') + '</div><div class="s">Allergies: ' + esc(i.data.allergy || 'add') + '</div><div class="s">' + esc(i.data.regular || '') + '</div></div>').join('') + '</div>' : EMPTY('First aid → Emergency health card for each person')) + '</div>';
};

S.trips = function () {
  const K = [['Weekly outing', '#2f8cff'], ['Monthly outing', '#16a36b'], ['Every 3 months', '#ff8a00'], ['Every 6 months', '#e0458b']];
  const T = L('trip'), I = L('idea');
  return '<div class="g" style="grid-template-columns:repeat(4,1fr);grid-template-rows:1fr">' + K.map((k) => {
    const plan = T.filter((i) => i.data.kind === k[0] && i.data.status !== 'Done' && (!i.date || i.date >= D.today())).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))[0];
    const last = T.filter((i) => i.data.kind === k[0] && (i.data.status === 'Done' || (i.date && i.date < D.today()))).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
    const ideas = I.filter((i) => i.data.kind === k[0]).sort((a, b) => (b.data.likes || []).length - (a.data.likes || []).length);
    return '<div class="t w" style="border-top:14px solid ' + k[1] + '"><h3 style="color:' + k[1] + ';opacity:1">' + k[0] + '</h3>' +
      (plan ? '<div class="m">' + esc(plan.title) + '</div><div class="s" style="margin:6px 0">' + (plan.date ? D.niceDay(plan.date) : 'Date not set') + ' · <span class="pill" style="background:' + k[1] + '">' + esc(plan.data.status || 'Idea') + '</span></div>' + (plan.data.budget ? '<div class="s">Budget ' + rupee(plan.data.budget) + (plan.data.saved ? ' · saved ' + rupee(plan.data.saved) + '</div><div class="bar"><i style="width:' + Math.min(100, plan.data.saved / plan.data.budget * 100) + '%;background:' + k[1] + '"></i></div>' : '</div>') : '') : '<div class="m" style="opacity:.6">No plan yet</div>') +
      '<h3 style="margin-top:22px">Ideas · most liked first</h3>' + (ideas.length ? ideas.slice(0, 5).map((i) => '<div class="row"><span>' + esc(i.title) + '</span><span class="s">' + (i.data.likes || []).map((w) => '<b style="color:' + dark(w) + '">' + esc(w[0]) + '</b>').join(' ') + ' ♥' + (i.data.likes || []).length + '</span></div>').join('') : '<div class="s" style="opacity:.6">Add ideas on the phone and tap who likes each</div>') +
      (last ? '<h3 style="margin-top:22px">Last time</h3><div class="s">' + esc(last.title) + (last.date ? ' · ' + D.nice(last.date, true) : '') + '</div>' : '') + '</div>';
  }).join('') + '</div>';
};

S.kids = function () {
  const ks = kids(), rw = L('reward').sort((a, b) => (a.data.cost || 0) - (b.data.cost || 0)), st = L('study').sort((a, b) => a.done - b.done), sc = L('screen').filter((i) => i.date === D.today());
  const exam = D.between(L('school').filter((i) => i.data.kind === 'Exam'), D.today(), D.addDays(D.today(), 90))[0];
  return '<div class="g" style="grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr;grid-template-areas:\'stars shop study\' \'screen exam study\'">' +
    tile('amber', 'stars', 'Stars earned', ks.length ? ks.map((w) => '<div class="row"><b style="font-size:34px">' + esc(w) + '</b><b style="font-size:44px">★ ' + stars(w) + '</b></div>').join('') + '<div class="s" style="margin-top:8px">Ticking a chore on the phone adds its stars</div>' : EMPTY('Kids → Stars')) +
    tile('lav', 'shop', 'Reward shop', rw.length ? rw.slice(0, 6).map((i) => '<div class="row"><span>' + esc(i.title) + '</span><b>' + (i.data.cost || 0) + ' ★</b></div>').join('') : EMPTY('Kids → Reward shop')) +
    tile('w', 'study', 'Study planner', st.length ? st.slice(0, 8).map((i) => CK(i.title + (i.date ? ' · ' + D.rel(i.date) : ''), i.done, i.person)).join('') : EMPTY('Kids → Study planner')) +
    tile('sky', 'screen', 'Screen time today', sc.length ? sc.map((i) => { const lim = Number(i.data.limit || 90), m = Number(i.data.minutes || 0); return '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-weight:900;font-size:28px"><span>' + esc(i.person) + '</span><span>' + m + ' of ' + lim + ' min</span></div><div class="bar"><i style="width:' + Math.min(100, m / lim * 100) + '%;background:' + (m > lim ? '#d7261e' : C(i.person)) + '"></i></div></div>'; }).join('') : EMPTY('Kids → Screen time')) +
    tile('coral', 'exam', 'Next exam', exam ? '<div class="l">' + left(exam.on) + ' days</div><div class="m" style="margin-top:8px">' + esc(exam.it.title) + '</div><div class="s">' + D.niceDay(exam.on) + (exam.it.person ? ' · ' + esc(exam.it.person) : '') + '</div>' : '<div class="m">No exams in the next 3 months</div>') + '</div>';
};

S.family = function () {
  const b = L('budget'), tot = b.reduce((a, i) => a + Number(i.data.spent || 0), 0), lim = b.reduce((a, i) => a + Number(i.data.limit || 0), 0);
  return '<div class="g" style="grid-template-columns:1.1fr 1fr 1fr;grid-template-rows:1fr 1fr;grid-template-areas:\'budget dir where\' \'budget care kudos\'">' +
    tile('w', 'budget', 'Family budget' + (lim ? ' · ' + rupee(tot) + ' of ' + rupee(lim) : ''), b.length ? b.map((i) => { const s = Number(i.data.spent || 0), l = Number(i.data.limit || 0); return '<div style="margin:8px 0 12px"><div style="display:flex;justify-content:space-between;font-weight:800"><span>' + esc(i.title) + '</span><span>' + rupee(s) + (l ? ' / ' + rupee(l) : '') + '</span></div>' + (l ? '<div class="bar"><i style="width:' + Math.min(100, s / l * 100) + '%;background:' + (s > l ? '#d7261e' : '#2fcf8f') + '"></i></div>' : '') + '</div>'; }).join('') : EMPTY('Money → Family budget')) +
    tile('lav', 'dir', 'Home directory', L('contact').length ? L('contact').slice(0, 6).map((i) => '<div class="row"><span><b>' + esc(i.data.role || '') + '</b> · ' + esc(i.title) + '</span><span class="s">' + esc(i.data.phone || '') + '</span></div>').join('') : EMPTY('Family → Home directory')) +
    tile('yellow', 'where', 'Where is it kept', L('whereis').length ? L('whereis').slice(0, 6).map((i) => '<div class="row"><b>' + esc(i.title) + '</b><span class="s">' + esc(i.data.place || '') + '</span></div>').join('') : EMPTY('Family → Where is it kept')) +
    tile('green', 'care', 'Plants, pets and recipes', (L('care').map((i) => '<div class="row"><span>' + esc(i.title) + '</span><span class="s">' + esc((i.person || '') + ' · ' + (i.data.when || '')) + '</span></div>').join('') + (L('recipe').length ? '<div class="s" style="margin-top:10px"><b>Recipes:</b> ' + L('recipe').slice(0, 4).map((i) => esc(i.title)).join(' · ') + '</div>' : '')) || EMPTY('Family → Plants and pets, Recipe book')) +
    tile('coral', 'kudos', 'Kudos wall', L('kudos').length ? L('kudos').sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3).map((i) => '<div class="note" style="color:#14202b">' + P(i.person) + ' ' + esc(i.title) + '</div>').join('') : EMPTY('Family → Kudos wall')) + '</div>';
};

S.ward = function () {
  const cl = L('cloth'), ps = [...new Set(cl.map((i) => i.person))].slice(0, 4), st = (s) => cl.filter((i) => i.data.state === s).length;
  const k = wx(0), pk = L('pack'), trips = [...new Set(pk.map((i) => i.data.trip || 'Trip'))];
  const old = cl.filter((i) => i.data.state === 'Outgrown' || i.data.state === 'Donate' || (i.data.date && left(i.data.date) < -180));
  const sugg = (w) => { const mine = cl.filter((i) => i.person === w && (i.data.state || 'Ready') === 'Ready'); const cold = k.live && k.max <= 22, rain = k.live && k.rain >= 50; const pick = mine.filter((i) => cold ? i.data.season === 'Winter' || i.data.type === 'Winter' : i.data.season !== 'Winter'); return (pick.length ? pick : mine).slice(0, 2).map((i) => i.title).join(' + ') + (rain ? ' · umbrella' : ''); };
  return '<div class="g" style="grid-template-columns:repeat(4,1fr);grid-template-rows:1.2fr 1fr;grid-template-areas:\'p0 p1 p2 p3\' \'laundry pack pack old\'">' +
    (ps.length ? ps.map((w, i) => { const mine = cl.filter((x) => x.person === w), types = {}; mine.forEach((x) => { types[x.data.type || 'Other'] = (types[x.data.type || 'Other'] || 0) + 1; }); const withPic = mine.filter((x) => (x.data.photos || []).length).slice(0, 3);
      return tile('w', 'p' + i, esc(w) + ' · ' + mine.length + ' items', '<div style="display:flex;gap:8px;margin-bottom:8px">' + withPic.map((x) => photo(x, 'width:31%;height:110px;object-fit:cover;border-radius:12px')).join('') + '</div>' + Object.keys(types).slice(0, 5).map((t) => '<div class="row" style="padding:3px 0"><span>' + esc(t) + '</span><b>' + types[t] + '</b></div>').join('') + '<div class="s" style="margin-top:6px;font-weight:800;color:' + dark(w) + '">Today: ' + esc(sugg(w) || 'add clothes to get ideas') + '</div>', 'border-top:12px solid ' + C(w)); }).join('') : '<div class="t w" style="grid-column:1/-1"><h3>Wardrobe</h3><div class="l">Nothing added yet</div><div class="m" style="margin-top:20px">On the phone: Tabs → Wardrobe → Add, with a photo of each item. Outfit ideas use the weather; packing lists use your trips.</div></div>') +
    (ps.length ? tile('sky', 'laundry', 'Laundry', ['In wash', 'To iron', 'Ready'].map((s) => '<div class="row"><b>' + s + '</b><b style="font-size:36px">' + st(s) + '</b></div>').join('')) +
      tile('amber', 'pack', 'Packing lists', trips.length ? trips.slice(0, 2).map((t) => { const l = pk.filter((i) => (i.data.trip || 'Trip') === t), d = l.filter((i) => i.done).length; return '<div style="margin-bottom:10px"><div class="m" style="font-size:28px">' + esc(t) + ' · ' + d + ' of ' + l.length + ' packed</div><div class="bar"><i style="width:' + d / l.length * 100 + '%;background:#14202b"></i></div>' + l.filter((i) => !i.done).slice(0, 4).map((i) => CK(i.title, false, i.person)).join('') + '</div>'; }).join('') : EMPTY('Wardrobe → Packing lists')) +
      tile('lav', 'old', 'Outgrown or not worn', old.length ? old.slice(0, 5).map((i) => '<div class="s" style="margin:4px 0"><b>' + esc(i.person) + '</b> · ' + esc(i.title) + '</div>').join('') : '<div class="s">Nothing to give away</div>') : '') + '</div>';
};

let MI = 0;
S.night = function () {
  const n = now(), mem = L('memory').filter((i) => (i.data.photos || []).length || i.title), otd = onThisDay();
  const list = otd.length ? otd : mem; const m = list.length ? list[MI % list.length] : null;
  return '<div style="position:absolute;inset:0;background:#0f0c1d;color:#fff">' + (m ? photo(m, 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55') : '') +
    '<div style="position:absolute;left:70px;top:60px"><div style="font-size:150px;font-weight:900;line-height:1">' + hm(n) + '</div><div class="m">' + dayname(n) + ', ' + datestr(n) + ' · ' + wx(0).t + '°</div></div>' +
    (m ? '<div style="position:absolute;left:70px;right:70px;bottom:80px;background:rgba(0,0,0,.45);border-radius:30px;padding:28px 36px"><div class="s" style="font-weight:900;opacity:.8">' + (otd.length ? 'On this day, ' + m.date.slice(0, 4) : 'Family memory · ' + D.nice(m.date, true)) + (m.person ? ' · added by ' + esc(m.person) : '') + '</div><div class="l" style="margin-top:6px">' + esc(m.title) + '</div>' + (m.data.story ? '<div class="m" style="font-weight:700;margin-top:10px;font-size:28px">' + esc(m.data.story) + '</div>' : '') + '</div>' : '<div style="position:absolute;left:70px;bottom:90px" class="m">Add memories with photos from the phone. They will play here at night.</div>') + '</div>';
};

S.alerts = function () {
  const c = cyclone(), n = now();
  return '<div class="g" style="grid-template-columns:1.4fr 1fr;grid-template-rows:auto 1fr;grid-template-areas:\'ban clk\' \'coast info\'">' +
    (c ? '<div class="t red" style="grid-area:ban"><h3>Bay of Bengal warning' + (c.source ? ' · ' + esc(c.source) : '') + '</h3><div class="l" style="font-size:64px">' + esc(c.title) + '</div><div class="m" style="font-size:28px;margin-top:10px">' + esc(c.text || '') + '</div></div>' :
      '<div class="t ok" style="grid-area:ban"><h3>Bay of Bengal</h3><div class="l">No cyclone warning</div><div class="m" style="font-size:28px;margin-top:10px">This screen turns red and takes over the TV when IMD issues a warning.</div></div>') +
    tile('w', 'clk', dayname(n), '<div class="xl">' + hm(n) + '</div><div class="m">' + datestr(n) + '</div>') +
    tile('sky', 'coast', 'Your places, live', places()) +
    tile('amber', 'info', 'Cyclone checklist', ['Charge phones and power bank', 'Fill drinking water', 'Torch, candles, matches', 'Medicines for 3 days', 'Cash in hand', 'Plants and clothes inside'].map((x) => CK(x, false)).join('')) + '</div>';
};

/* ---------- Guest, PIN, pairing ---------- */
function guestScreen() {
  const n = now(), k = wx(0);
  return '<div style="position:absolute;inset:0;background:radial-gradient(circle at 70% 35%,#ffb88a 0,#e0645c 28%,#5b3fa8 62%,#1b1636 100%)"></div><svg viewBox="0 0 1920 1080" style="position:absolute;inset:0"><circle cx="1350" cy="360" r="120" fill="#ffe2a8" opacity=".9"/><path d="M0 760 Q480 690 960 740 T1920 720 L1920 1080 L0 1080Z" fill="#2a2150"/><path d="M0 820 Q520 770 1000 810 T1920 800 L1920 1080 L0 1080Z" fill="#1b1636"/></svg>' +
    '<div style="position:absolute;left:70px;top:60px;color:#fff"><div style="font-size:170px;font-weight:900;line-height:1">' + hm(n) + '</div><div class="m" style="font-weight:800">' + dayname(n) + ', ' + datestr(n) + '</div><div class="m" style="font-weight:700;margin-top:14px">Kolkata ' + k.t + '° · ' + esc(k.c) + '</div></div>' +
    '<div style="position:absolute;left:70px;bottom:90px;color:#fff;font-size:40px;font-weight:900">Welcome to our home</div><div style="position:absolute;right:60px;bottom:90px;background:rgba(255,255,255,.14);color:#fff;border-radius:22px;padding:14px 22px;font-size:22px">Guest mode · personal tabs hidden</div>';
}
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✕'];
function pinPad() {
  return '<div style="position:absolute;inset:0;background:rgba(10,15,25,.78);display:grid;place-items:center"><div style="background:#fff;border-radius:30px;padding:36px 60px;text-align:center;width:700px"><div class="m">' + esc(NAMES[PINFOR] || '') + ' is locked</div><div class="s" style="margin:8px 0 18px">' + (settings().pinHash ? 'Enter the family PIN: number keys, or arrows and OK' : 'No PIN set yet. On the phone: Settings → Set TV PIN') + '</div>' +
    '<div style="display:flex;gap:18px;justify-content:center;margin-bottom:18px">' + [0, 1, 2, 3].map((i) => '<span style="width:64px;height:74px;border-radius:16px;background:#f1f4f8;display:grid;place-items:center;font-size:50px;font-weight:900">' + (PINBUF.length > i ? '•' : '') + '</span>').join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;width:420px;margin:0 auto">' + KEYS.map((k, i) => '<div data-pk="' + i + '" style="padding:14px;border-radius:16px;font-size:34px;font-weight:900;background:' + (i === PINFOC ? '#2f8cff' : '#e8edf2') + ';color:' + (i === PINFOC ? '#fff' : '#14202b') + ';cursor:pointer">' + k + '</div>').join('') + '</div>' +
    (PINMSG ? '<div class="s" style="margin-top:14px;color:#d7261e;font-weight:800">' + esc(PINMSG) + '</div>' : '') + '</div></div>';
}
async function pinKey(k) {
  if (k === '✕') { PINFOR = null; PINBUF = ''; PINMSG = ''; draw(); return; }
  if (k === '⌫') { PINBUF = PINBUF.slice(0, -1); draw(); return; }
  PINBUF += k; PINMSG = '';
  if (PINBUF.length >= 4) {
    const ok = settings().pinHash && (await FP.sha('fp:' + FS.family.id + ':' + PINBUF)) === settings().pinHash;
    if (ok) { UNLOCK = Date.now() + 10 * 60e3; const t = PINFOR; PINFOR = null; PINBUF = ''; go(t); return; }
    PINBUF = ''; PINMSG = 'Wrong PIN';
  }
  draw();
}
function msgScreen(title, body, extra) { return '<div style="position:absolute;inset:0;background:linear-gradient(135deg,#6b4fd8,#e0458b);color:#fff;display:grid;place-items:center;text-align:center"><div><div class="l">' + title + '</div><div class="m" style="margin-top:24px;font-weight:700">' + body + '</div>' + (extra || '') + '</div></div>'; }
let PAIR = null, pairTimer = null;
async function pairing() {
  if (!PAIR) { const r = await FP.sb.rpc('tv_code'); if (r.error) throw r.error; PAIR = r.data; }
  $('root').innerHTML = msgScreen('Link this TV to your family', 'On a family phone: Settings → Link a TV → type this code', '<div style="font-size:160px;font-weight:900;letter-spacing:.15em;margin-top:30px">' + PAIR + '</div><div class="s" style="opacity:.8">Code works for 1 hour. This screen updates by itself.</div>');
  clearInterval(pairTimer);
  pairTimer = setInterval(async () => { try { await FP.loadAll(); if (FS.me) { clearInterval(pairTimer); FP.live(); draw(); } } catch (e) { } }, 5000);
}

/* ---------- Drawing and remote control ---------- */
let cur = null, manual = 0, ready = false;
function autoScreen() { const h = now().getHours(); if (cyclone()) return 'alerts'; if (h >= 22 || h < 5) return 'night'; return 'master'; }
function draw() {
  if (!ready) return;
  if (!FS.me || !FS.family) return;
  let s = cur || autoScreen();
  const guest = GUEST();
  if (guest && LOCKED().has(s)) s = 'master';
  if (isLocked(s) && s !== PINFOR) { cur = null; s = autoScreen(); }
  let html;
  try { html = (guest && s === 'master') ? guestScreen() : S[s](); } catch (err) { console.error(err); html = '<div class="g"><div class="t w"><h3>' + esc(NAMES[s]) + '</h3><div class="m">This screen could not load</div><div class="s">Other screens keep working.</div><div class="s" style="margin-top:20px;opacity:.6">' + esc((err && (err.message || err)) + ' ' + (err && err.stack ? String(err.stack).split('\n').slice(1, 3).join(' ') : '')) + '</div></div></div>'; }
  $('root').innerHTML = html + (PINFOR ? pinPad() : '');
  $('dots').innerHTML = (guest ? '<span class="on">Guest mode</span>' : '') + (unlocked() ? '<span>🔓 unlocked</span>' : '') + '<span class="' + (s === 'master' ? 'on' : '') + '" data-k="master">Main</span>' + (s !== 'master' ? '<span class="on">' + esc(NAMES[s]) + '</span>' : '');
  $('sync').textContent = FS.live ? '● live' : FS.synced ? '○ offline · last sync ' + new Date(FS.synced).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '';
  ticker();
  fillPhotos();
}
let TI = 0;
function ticker() {
  const al = [], k = wx(0);
  if (k.live && k.rain >= 60) al.push(['Rain likely soon, bring clothes in', '#ff8a00']);
  if (cyclone()) al.push(['Cyclone warning', '#d7261e']);
  $('alerts').innerHTML = al.map((a) => '<span style="background:' + a[1] + ';color:#fff;border-radius:99px;padding:2px 12px">' + esc(a[0]) + '</span>').join('');
  const t = (settings().ticker || []).concat(GUEST() ? [] : L('note').slice(-3).map((i) => (i.person ? i.person + ': ' : '') + i.title));
  $('tick').textContent = t.length ? t[TI++ % t.length] : '';
}
function fit() { const sc = Math.min(innerWidth / 1920, innerHeight / 1080); $('stage').style.transform = 'translate(' + (innerWidth - 1920 * sc) / 2 + 'px,' + (innerHeight - 1080 * sc) / 2 + 'px) scale(' + sc + ')'; }
addEventListener('resize', fit);
function go(k) { if (k !== 'master' && GUEST() && LOCKED().has(k)) return; if (k !== 'master' && isLocked(k)) { PINFOR = k; PINBUF = ''; PINFOC = 0; PINMSG = ''; draw(); return; } cur = k === 'master' ? null : k; manual = Date.now(); draw(); }
const BACK = [10009, 8, 27, 4, 461];
addEventListener('message', (ev) => { const d = ev.data; if (d && d.fpKey) handleKey({ keyCode: d.keyCode, key: d.key, preventDefault: function () { } }); });
addEventListener('keydown', handleKey);
function handleKey(e) {
  const kc = e.keyCode, key = e.key;
  if (PINFOR) {
    e.preventDefault();
    if (/^[0-9]$/.test(key) || (kc >= 48 && kc <= 57)) { pinKey(String(kc - 48)); return; }
    if (kc >= 96 && kc <= 105) { pinKey(String(kc - 96)); return; }
    if (kc === 37) PINFOC = (PINFOC + 11) % 12; else if (kc === 39) PINFOC = (PINFOC + 1) % 12; else if (kc === 38) PINFOC = (PINFOC + 9) % 12; else if (kc === 40) PINFOC = (PINFOC + 3) % 12;
    else if (kc === 13) { pinKey(KEYS[PINFOC]); return; } else if (BACK.indexOf(kc) >= 0) { PINFOR = null; PINBUF = ''; }
    draw(); return;
  }
  const scr = cur || autoScreen();
  if (key === 'g' || key === 'G') { GUEST_LOCAL = !GUEST(); cur = null; draw(); return; }
  if (scr === 'renew' && (kc === 38 || kc === 40)) { RT += kc === 40 ? 1 : 1000 - 1; manual = Date.now(); draw(); return; }
  if (scr === 'master') {
    const cols = 7, n = TABS.length;
    if (kc === 39) { FOC = (FOC + 1) % n; draw(); return; } if (kc === 37) { FOC = (FOC + n - 1) % n; draw(); return; }
    if (kc === 40) { FOC = Math.min(n - 1, FOC + cols); draw(); return; } if (kc === 38) { FOC = Math.max(0, FOC - cols); draw(); return; }
    if (kc === 13) { go(TABS[FOC][0]); return; }
  } else {
    if (BACK.indexOf(kc) >= 0 || kc === 13 || key === '0') { e.preventDefault(); cur = null; draw(); return; }
    const i = ORDER.indexOf(scr);
    if (kc === 39) go(ORDER[(i + 1) % ORDER.length]); else if (kc === 37) go(ORDER[(i + ORDER.length - 1) % ORDER.length]);
  }
  if (/^[1-9]$/.test(key)) go(ORDER[+key - 1]);
}
document.addEventListener('click', (e) => {
  const pk = e.target.closest('[data-pk]'); if (pk) { PINFOC = +pk.dataset.pk; pinKey(KEYS[PINFOC]); return; }
  const t = e.target.closest('[data-tab]'); if (t) { go(t.dataset.tab); return; }
  const d = e.target.closest('[data-k]'); if (d) { cur = null; draw(); }
});
// Samsung remote: ask for number keys.
try { if (window.tizen && tizen.tvinputdevice) tizen.tvinputdevice.registerKeyBatch(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']); } catch (e) { }

setInterval(() => { if (cur && Date.now() - manual > 5 * 60e3) cur = null; if (cur === null && autoScreen() === 'night') MI++; draw(); }, 30e3);
setInterval(loadWeather, 15 * 60e3);
setInterval(() => { const n = now(); if (n.getHours() === 3 && n.getMinutes() === 0) location.reload(); }, 60e3);
setInterval(() => { if (FS.me) FP.loadAll().catch(() => { }); }, 10 * 60e3); // safety net if live sync drops

async function boot() {
  fit();
  if (!FP.configured) { $('root').innerHTML = msgScreen('Almost ready', 'Add the Supabase address and key to config.js'); return; }
  FP.on((why) => { if (why === 'signout' || why === 'noconfig') return; ready = true; draw(); });
  $('root').innerHTML = msgScreen('Family Planner', 'Loading…');
  await FP.start();
  try {
    if (!FS.user) { const r = await FP.sb.auth.signInAnonymously(); if (r.error) throw r.error; FS.user = r.data.user; await FP.loadAll(); }
    ready = true;
    if (!FS.me) { await pairing(); } else { FP.live(); draw(); }
  } catch (e) {
    console.error(e);
    if (FS.me) { ready = true; draw(); } else $('root').innerHTML = msgScreen('Cannot reach the family database', esc(e.message || e) + '<br>Check the TV\'s internet. Retrying in 1 minute.');
    setTimeout(() => location.reload(), 60e3);
  }
  const h = location.hash.slice(1);
  if (h === 'guest') GUEST_LOCAL = true;
  else if (ORDER.indexOf(h) >= 0 || h === 'master') { cur = h === 'master' ? null : h; manual = Date.now() + 1e9; }
  draw(); loadWeather();
}
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'guest') { GUEST_LOCAL = true; cur = null; draw(); } else if (ORDER.indexOf(h) >= 0 || h === 'master') { GUEST_LOCAL = null; go(h); manual = Date.now() + 1e9; } });
boot();
})();
