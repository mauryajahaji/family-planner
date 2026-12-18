/* Family Planner shared core: modules, data sync, dates. Used by the phone app and the TV. */
(function () {
  'use strict';
  const P = ['Papa', 'Maa', 'Lado', 'Babu'];
  const COLORS = { Papa: '#2f8cff', Maa: '#e0458b', Lado: '#16a36b', Babu: '#ff8a00', All: '#6b4fd8' };

  /* ---------- Field helpers ---------- */
  const f = {
    title: (label) => ({ k: 'title', label: label || 'Title', type: 'text', req: true }),
    date: (label) => ({ k: 'date', label: label || 'Date', type: 'date' }),
    end: (label) => ({ k: 'end_date', label: label || 'Until', type: 'date' }),
    time: () => ({ k: 'time', label: 'Time', type: 'time' }),
    person: (label, all) => ({ k: 'person', label: label || 'Who', type: 'person', all: all !== false }),
    text: (k, label, ph) => ({ k, label, type: 'text', ph }),
    note: (k, label) => ({ k: k || 'note', label: label || 'Note', type: 'textarea' }),
    num: (k, label, ph) => ({ k, label, type: 'number', ph }),
    sel: (k, label, opts) => ({ k, label, type: 'select', opts }),
    photo: () => ({ k: 'photos', label: 'Photos', type: 'photos' }),
    repeat: (def) => ({ k: 'repeat', label: 'Repeats', type: 'select', opts: ['none', 'daily', 'weekly', 'monthly', 'every 3 months', 'every 6 months', 'yearly'], def: def || 'none' }),
    remind: (def) => ({ k: 'remind', label: 'Remind (days before)', type: 'text', ph: def, def })
  };

  /* ---------- All modules. Each is a list the family can add to from any phone. ---------- */
  // tab = which TV tab shows it. dated = shows on calendar and gets reminders.
  const MODULES = [
    // Calendar and plans
    { k: 'event', name: 'Events', icon: '📅', tab: 'month', dated: 1, remind: '1,0', fields: [f.title('What'), f.date(), f.time(), f.person(), f.text('place', 'Where'), f.repeat(), f.remind('1,0'), f.note()] },
    { k: 'task', name: 'To-dos and reminders', icon: '✅', tab: 'morning', dated: 1, check: 1, remind: '0', fields: [f.title('What to do'), f.date('By date'), f.time(), f.person(), f.repeat(), f.remind('0'), f.note()] },
    { k: 'school', name: 'School', icon: '🏫', tab: 'month', dated: 1, remind: '2,0', fields: [f.title('What'), f.sel('kind', 'Type', ['Meeting', 'Programme', 'Holiday', 'Exam', 'Fees', 'Other']), f.date(), f.end('Until (holidays)'), f.time(), f.person('Child'), f.photo(), f.note()] },
    { k: 'leave', name: 'Leave and away', icon: '🏖️', tab: 'month', dated: 1, fields: [f.person(), f.date('From'), f.end('To'), f.title('Reason')] },
    { k: 'annual', name: 'Annual plan', icon: '🗓️', tab: 'month', fields: [f.title('What'), f.sel('month', 'Month', ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']), f.person()] },
    { k: 'job', name: 'Monthly jobs', icon: '🧰', tab: 'month', check: 1, dated: 1, fields: [f.title('Job'), f.person(), f.date('By date'), f.note()] },
    { k: 'puja', name: 'Puja and fasting days', icon: '🪔', tab: 'home', dated: 1, remind: '1,0', fields: [f.title('Puja or fast'), f.date(), f.person(), f.repeat('yearly'), f.note()] },
    { k: 'birthday', name: 'Birthdays and anniversaries', icon: '🎂', tab: 'home', dated: 1, remind: '7,1,0', fields: [f.title('Whose'), f.date(), f.sel('kind', 'Type', ['Birthday', 'Anniversary', 'Other']), f.repeat('yearly'), f.note('note', 'Gift ideas')] },
    // Everyday
    { k: 'chore', name: 'Chores', icon: '🧹', tab: 'evening', check: 1, fields: [f.title('Chore'), f.person('Who', false), f.sel('repeat', 'How often', ['daily', 'weekly', 'once']), f.num('stars', 'Stars', '1')] },
    { k: 'routine', name: 'Morning checklist', icon: '🌅', tab: 'morning', check: 1, fields: [f.title('Step'), f.person('Child', false)] },
    { k: 'shopping', name: 'Shopping list', icon: '🛒', tab: 'evening', check: 1, fields: [f.title('Item'), f.text('qty', 'How much'), f.person('Added by')] },
    { k: 'meal', name: 'Meal plan', icon: '🍛', tab: 'week', dated: 1, fields: [f.date('Day'), f.title('Dinner'), f.text('lunch', 'Lunch / tiffin')] },
    { k: 'note', name: 'Notes board', icon: '📝', tab: 'evening', fields: [f.title('Note'), f.person('From')] },
    { k: 'grocery', name: 'Kitchen stock', icon: '🧂', tab: 'home', fields: [f.title('Item'), f.sel('level', 'Stock', ['full', 'half', 'low', 'out'])] },
    // Money
    { k: 'bill', name: 'Bills and payments', icon: '💡', tab: 'month', dated: 1, check: 1, remind: '3,1,0', fields: [f.title('Bill'), f.date('Due date'), f.num('amount', 'Amount ₹'), f.person('Who pays'), f.repeat('monthly'), f.remind('3,1,0'), f.note()] },
    { k: 'milk', name: 'Milkman hisab', icon: '🥛', tab: 'month', dated: 1, fields: [f.date('Day'), f.num('litres', 'Litres', '1'), { k: 'title', type: 'hidden', def: 'Milk' }] },
    { k: 'hisab', name: 'Other hisab', icon: '🧾', tab: 'home', dated: 1, fields: [f.sel('kind', 'For', ['Newspaper', 'Water cans', 'Gas cylinder', 'Ironing', 'Other']), f.date(), f.num('qty', 'Quantity'), f.num('amount', 'Amount ₹'), { k: 'title', type: 'hidden', def: '' }] },
    { k: 'maid', name: 'Maid attendance', icon: '🧺', tab: 'home', dated: 1, fields: [f.date('Day'), f.sel('present', 'Came?', ['yes', 'no', 'half day']), f.title('Name')] },
    { k: 'budget', name: 'Family budget', icon: '💰', tab: 'family', fields: [f.title('Category'), f.num('spent', 'Spent this month ₹'), f.num('limit', 'Monthly limit ₹')] },
    // Renewals
    { k: 'renewal', name: 'Renewals and certificates', icon: '📜', tab: 'renew', dated: 1, remind: '30,7,1,0', fields: [f.sel('group', 'Tab', ['Vehicles', 'Licences and IDs', 'My certificates', 'Courses', 'Home', '+ new tab']), f.title('Name'), f.person(), f.date('Expiry / due date'), f.remind('30,7,1,0'), f.note(), f.photo()] },
    { k: 'service', name: 'Service dates', icon: '🔧', tab: 'home', dated: 1, remind: '7,1', fields: [f.title('What (car, AC, purifier)'), f.date('Next service'), f.repeat('every 6 months'), f.note()] },
    { k: 'meter', name: 'Meter readings', icon: '⚡', tab: 'home', dated: 1, fields: [f.sel('kind', 'Meter', ['Electricity', 'Water', 'Gas']), f.date(), f.num('reading', 'Reading'), { k: 'title', type: 'hidden', def: '' }] },
    { k: 'ticket', name: 'Train and travel tickets', icon: '🚆', tab: 'home', dated: 1, remind: '2,0', fields: [f.title('From to'), f.date('Travel date'), f.time(), f.person('Who'), f.text('pnr', 'PNR / booking'), f.sel('status', 'Status', ['Confirmed', 'RAC', 'Waiting', 'Cancelled'])] },
    { k: 'guest', name: 'Guests', icon: '🧳', tab: 'home', dated: 1, remind: '1', fields: [f.title('Who is coming'), f.date('Arriving'), f.end('Leaving'), f.note()] },
    { k: 'marks', name: 'Exam marks', icon: '📊', tab: 'home', dated: 1, fields: [f.person('Child', false), f.title('Exam'), f.date(), f.text('scores', 'Marks (Maths 90, Science 85)')] },
    // Health
    { k: 'healthtest', name: 'Health tests', icon: '🩺', tab: 'health', dated: 1, remind: '7,1,0', fields: [f.person('Who', false), f.title('Test'), f.date('Due date'), f.repeat('yearly'), f.note()] },
    { k: 'vaccine', name: 'Vaccinations', icon: '💉', tab: 'health', dated: 1, check: 1, remind: '7,1,0', fields: [f.person('Child', false), f.title('Vaccine (from doctor\'s card)'), f.date('Due date'), f.note()] },
    { k: 'doctor', name: 'Doctor visits', icon: '👩‍⚕️', tab: 'health', dated: 1, remind: '1,0', fields: [f.person('Who', false), f.title('Doctor'), f.date(), f.time(), f.note('note', 'Notes, medicines given')] },
    { k: 'exercise', name: 'Exercise', icon: '🏃', tab: 'health', fields: [f.person('Who', false), f.title('Exercise'), f.time(), f.num('target', 'Days per week', '5')] },
    { k: 'body', name: 'Weight and height', icon: '⚖️', tab: 'health', dated: 1, fields: [f.person('Who', false), f.date(), f.num('weight', 'Weight kg'), f.num('height', 'Height cm'), { k: 'title', type: 'hidden', def: '' }] },
    // First aid
    { k: 'med', name: 'First aid and medicines', icon: '🩹', tab: 'meds', dated: 1, remind: '30,7', fields: [f.title('Medicine or item'), f.text('use', 'Used for'), f.sel('who', 'For', ['All', 'Adults', 'Kids']), f.date('Expiry date'), f.sel('stock', 'Stock', ['full', 'half', 'low', 'out']), f.text('dose', 'Dose (from label or doctor)'), f.text('owner', 'Regular medicine of (optional)')] },
    { k: 'dose', name: 'Medicine given', icon: '💊', tab: 'meds', dated: 1, fields: [f.person('To whom', false), f.title('Medicine'), f.date(), f.time(), f.note()] },
    { k: 'card', name: 'Emergency health card', icon: '🆘', tab: 'meds', fields: [f.person('Whose', false), f.text('blood', 'Blood group'), f.text('allergy', 'Allergies'), f.text('regular', 'Regular medicines'), { k: 'title', type: 'hidden', def: '' }] },
    // Trips
    { k: 'trip', name: 'Trip plans', icon: '✈️', tab: 'trips', dated: 1, remind: '7,1', fields: [f.sel('kind', 'Type', ['Weekly outing', 'Monthly outing', 'Every 3 months', 'Every 6 months']), f.title('Place'), f.date('Date'), f.end('Back on'), f.sel('status', 'Status', ['Idea', 'Shortlisted', 'Planning', 'Saving', 'Booked', 'Done']), f.num('budget', 'Budget ₹'), f.num('saved', 'Saved ₹'), f.note()] },
    { k: 'idea', name: 'Trip ideas and likes', icon: '💡', tab: 'trips', fields: [f.sel('kind', 'Type', ['Weekly outing', 'Monthly outing', 'Every 3 months', 'Every 6 months']), f.title('Place'), { k: 'likes', label: 'Who likes it', type: 'people' }] },
    // Kids
    { k: 'star', name: 'Stars and rewards', icon: '⭐', tab: 'kids', dated: 1, fields: [f.person('Child', false), f.num('stars', 'Stars (+ or -)', '1'), f.title('Why'), f.date()] },
    { k: 'reward', name: 'Reward shop', icon: '🎁', tab: 'kids', fields: [f.title('Reward'), f.num('cost', 'Stars needed')] },
    { k: 'study', name: 'Study planner', icon: '📚', tab: 'kids', check: 1, dated: 1, fields: [f.person('Child', false), f.title('What to study'), f.date('By')] },
    { k: 'screen', name: 'Screen time', icon: '📱', tab: 'kids', dated: 1, fields: [f.person('Child', false), f.date(), f.num('minutes', 'Minutes used'), f.num('limit', 'Daily limit', '90'), { k: 'title', type: 'hidden', def: '' }] },
    // Family
    { k: 'contact', name: 'Home directory', icon: '📞', tab: 'family', fields: [f.text('role', 'Role (plumber, doctor)'), f.title('Name'), f.text('phone', 'Phone')] },
    { k: 'whereis', name: 'Where is it kept', icon: '🗝️', tab: 'family', fields: [f.title('Thing'), f.text('place', 'Kept where'), f.photo()] },
    { k: 'recipe', name: 'Recipe book', icon: '🍲', tab: 'family', fields: [f.title('Dish'), f.person('Whose recipe'), f.note('steps', 'Ingredients and steps'), f.photo()] },
    { k: 'care', name: 'Plants and pets', icon: '🪴', tab: 'family', fields: [f.title('Plant or pet'), f.person('Who looks after', false), f.text('when', 'What and when (water daily)')] },
    { k: 'kudos', name: 'Kudos wall', icon: '💛', tab: 'family', dated: 1, fields: [f.person('From', false), f.title('Message'), f.date()] },
    // Wardrobe
    { k: 'cloth', name: 'Wardrobe', icon: '👕', tab: 'ward', fields: [f.person('Whose', false), f.title('Item'), f.sel('type', 'Type', ['Shirt', 'T-shirt', 'Trousers', 'Jeans', 'Saree', 'Kurta / kurti', 'Frock', 'Uniform', 'Winter', 'Shoes', 'Ethnic', 'Other']), f.sel('season', 'Season', ['All', 'Summer', 'Winter', 'Rain', 'Festive']), f.text('size', 'Size'), f.sel('state', 'Now', ['Ready', 'In wash', 'To iron', 'Outgrown', 'Donate']), f.date('Last worn'), f.photo()] },
    { k: 'pack', name: 'Packing lists', icon: '🎒', tab: 'ward', check: 1, fields: [f.text('trip', 'Trip'), f.person('Whose'), f.title('Item')] },
    // Memories
    { k: 'memory', name: 'Memories', icon: '📸', tab: 'night', dated: 1, fields: [f.title('What happened'), f.date(), f.person('Added by'), f.note('story', 'Story'), f.photo()] }
  ];
  const MOD = {}; MODULES.forEach((m) => { MOD[m.k] = m; });

  const GROUPS = [
    ['Calendar', ['event', 'task', 'school', 'leave', 'annual', 'job', 'puja', 'birthday']],
    ['Everyday', ['chore', 'routine', 'shopping', 'meal', 'note', 'grocery']],
    ['Money and hisab', ['bill', 'milk', 'hisab', 'maid', 'budget']],
    ['Renewals and home', ['renewal', 'service', 'meter', 'ticket', 'guest', 'marks']],
    ['Health', ['healthtest', 'vaccine', 'doctor', 'exercise', 'body']],
    ['First aid', ['med', 'dose', 'card']],
    ['Trips and outings', ['trip', 'idea']],
    ['Kids', ['star', 'reward', 'study', 'screen']],
    ['Family', ['contact', 'whereis', 'recipe', 'care', 'kudos']],
    ['Wardrobe', ['cloth', 'pack']],
    ['Memories', ['memory']]
  ];

  /* ---------- Dates ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const nice = (s, withYear) => { const d = parse(s); if (!d) return ''; return d.getDate() + ' ' + MON[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : ''); };
  const niceDay = (s) => { const d = parse(s); if (!d) return ''; return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
  const rel = (s) => { const n = daysBetween(today(), s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n < 0 ? (-n) + ' days ago' : n < 7 ? DOW[parse(s).getDay()] : 'in ' + n + ' days'; };
  const time12 = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? ' am' : ' pm'); };

  // Next date an item happens on or after "from", allowing for repeats.
  function nextDate(it, from) {
    from = from || today();
    if (!it.date) return null;
    const rep = (it.data && it.data.repeat) || 'none';
    if (rep === 'none' || it.date >= from) return it.date;
    let d = parse(it.date);
    const f0 = parse(from);
    const step = { daily: [0, 1], weekly: [0, 7], monthly: [1, 0], 'every 3 months': [3, 0], 'every 6 months': [6, 0], yearly: [12, 0] }[rep];
    if (!step) return it.date;
    if (step[1]) { const n = Math.ceil((f0 - d) / 864e5 / step[1]); d.setDate(d.getDate() + n * step[1]); return iso(d); }
    const day = d.getDate();
    let guard = 0;
    while (d < f0 && guard++ < 2000) { d = new Date(d.getFullYear(), d.getMonth() + step[0], 1); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
    return iso(d);
  }
  // Occurrences of dated items between two dates (for calendars and the day plan).
  function between(items, a, b) {
    const out = [];
    for (const it of items) {
      const m = MOD[it.module]; if (!m || !m.dated || !it.date) continue;
      if (it.end_date && it.date <= b && it.end_date >= a) { out.push({ it, on: it.date < a ? a : it.date }); continue; }
      let d = nextDate(it, a), g = 0;
      if (d && d < a) continue;
      while (d && d <= b && g++ < 400) { out.push({ it, on: d }); const rep = (it.data && it.data.repeat) || 'none'; if (rep === 'none') break; d = nextDate(it, addDays(d, 1)); }
    }
    return out.sort((x, y) => (x.on + (x.it.time || '99')).localeCompare(y.on + (y.it.time || '99')));
  }

  /* ---------- Data and sync ---------- */
  const cfg = window.FP_CONFIG || {};
  const configured = cfg.url && !/YOUR-PROJECT/.test(cfg.url) && cfg.key && !/YOUR-ANON/.test(cfg.key);
  const sb = configured && window.supabase ? window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'fp.auth' } }) : null;
  const S = { user: null, me: null, family: null, members: [], items: new Map(), online: navigator.onLine, synced: null };
  const listeners = new Set();
  const emit = (why) => { listeners.forEach((fn) => { try { fn(why); } catch (e) { console.error(e); } }); };
  const CACHE = 'fp.cache.v1';
  function saveCache() { try { localStorage.setItem(CACHE, JSON.stringify({ me: S.me, family: S.family, members: S.members, items: [...S.items.values()], synced: S.synced })); } catch (e) { } }
  function loadCache() { try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (!c) return false; S.me = c.me; S.family = c.family; S.members = c.members || []; S.items = new Map((c.items || []).map((i) => [i.id, i])); S.synced = c.synced; return true; } catch (e) { return false; } }

  async function session() { if (!sb) return null; const { data } = await sb.auth.getSession(); S.user = data.session ? data.session.user : null; return S.user; }
  async function loadAll() {
    if (!sb || !S.user) return;
    const me = await sb.from('members').select('*').eq('user_id', S.user.id).maybeSingle();
    if (me.error) throw me.error;
    S.me = me.data;
    if (!S.me) { S.family = null; S.members = []; S.items = new Map(); saveCache(); emit('load'); return; }
    const [fam, mem] = await Promise.all([sb.from('families').select('*').eq('id', S.me.family_id).single(), sb.from('members').select('*').eq('family_id', S.me.family_id)]);
    if (fam.error) throw fam.error;
    S.family = fam.data; S.members = mem.data || [];
    const all = []; let from = 0;
    for (;;) { const r = await sb.from('items').select('*').eq('family_id', S.me.family_id).range(from, from + 999); if (r.error) throw r.error; all.push(...r.data); if (r.data.length < 1000) break; from += 1000; }
    S.items = new Map(all.map((i) => [i.id, i]));
    S.synced = new Date().toISOString();
    saveCache(); emit('load');
  }
  let chan = null;
  function live() {
    if (!sb || !S.me) return;
    if (chan) sb.removeChannel(chan);
    const fid = S.me.family_id;
    chan = sb.channel('fam-' + fid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: 'family_id=eq.' + fid }, (p) => {
        if (p.eventType === 'DELETE') S.items.delete(p.old.id); else S.items.set(p.new.id, p.new);
        S.synced = new Date().toISOString(); saveCache(); emit('item');
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'families', filter: 'id=eq.' + fid }, (p) => { if (p.new && p.new.id) { S.family = p.new; saveCache(); emit('family'); } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: 'family_id=eq.' + fid }, () => { loadAll().catch(() => { }); })
      .subscribe((st) => { S.live = st === 'SUBSCRIBED'; emit('live'); });
  }
  async function start() {
    loadCache();
    if (S.me) emit('cache');
    if (!sb) { emit('noconfig'); return; }
    await session();
    sb.auth.onAuthStateChange((ev, s) => { S.user = s ? s.user : null; if (ev === 'SIGNED_OUT') { S.me = null; S.items = new Map(); localStorage.removeItem(CACHE); emit('signout'); } });
    if (S.user) { try { await loadAll(); live(); } catch (e) { console.warn('offline, using cache', e); emit('offline'); } }
    else emit('signedout');
    window.addEventListener('online', () => { S.online = true; loadAll().then(live).catch(() => { }); });
    window.addEventListener('offline', () => { S.online = false; emit('offline'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) loadAll().catch(() => { }); });
  }

  /* ---------- Writing ---------- */
  const CORE = ['title', 'date', 'end_date', 'time', 'person', 'done', 'private'];
  function split(mod, vals) {
    const row = { data: {} };
    for (const [k, v] of Object.entries(vals)) { if (CORE.includes(k)) row[k] = v === '' ? null : v; else row.data[k] = v; }
    if (row.title == null) row.title = '';
    return row;
  }
  async function add(mod, vals) {
    const row = split(mod, vals); row.module = mod; row.family_id = S.me.family_id;
    const r = await sb.from('items').insert(row).select().single(); if (r.error) throw r.error;
    S.items.set(r.data.id, r.data); saveCache(); emit('item'); return r.data;
  }
  async function update(id, vals) {
    const old = S.items.get(id); const row = split(old.module, vals);
    row.data = Object.assign({}, old.data, row.data);
    const r = await sb.from('items').update(row).eq('id', id).select().single(); if (r.error) throw r.error;
    S.items.set(id, r.data); saveCache(); emit('item'); return r.data;
  }
  async function remove(id) { const r = await sb.from('items').delete().eq('id', id); if (r.error) throw r.error; S.items.delete(id); saveCache(); emit('item'); }
  async function setSettings(patch) {
    const s = Object.assign({}, S.family.settings, patch);
    const r = await sb.from('families').update({ settings: s }).eq('id', S.family.id).select().single(); if (r.error) throw r.error;
    S.family = r.data; saveCache(); emit('family');
  }

  /* ---------- Photos: shrink on the phone, store privately per family ---------- */
  async function shrink(file, max) {
    max = max || 1280;
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
  }
  async function upload(file) {
    const blob = await shrink(file);
    const path = S.me.family_id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    const r = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }); if (r.error) throw r.error;
    return path;
  }
  const urlCache = {};
  async function photoUrl(path) {
    if (urlCache[path] && urlCache[path][1] > Date.now()) return urlCache[path][0];
    const r = await sb.storage.from('photos').createSignedUrl(path, 3600 * 6); if (r.error) return '';
    urlCache[path] = [r.data.signedUrl, Date.now() + 3600 * 5 * 1000]; return r.data.signedUrl;
  }

  /* ---------- Reminders: when each dated item should alert ---------- */
  function reminderDays(it) { const m = MOD[it.module]; const s = (it.data && it.data.remind) || (m && m.remind) || ''; return String(s).split(',').map((x) => parseInt(x, 10)).filter((n) => !isNaN(n)); }
  // Items needing attention in the next N days, most urgent first.
  function upcoming(days, from) {
    from = from || today(); const to = addDays(from, days); const out = [];
    for (const it of S.items.values()) {
      const m = MOD[it.module]; if (!m || !m.dated || !it.date || it.done) continue;
      if (['milk', 'maid', 'meter', 'body', 'screen', 'star', 'dose', 'memory', 'kudos', 'marks', 'hisab'].includes(it.module)) continue;
      const d = nextDate(it, addDays(from, -30));
      if (!d || d > to) continue;
      const lf = daysBetween(from, d);
      if (lf < 0 && ['task', 'bill', 'renewal', 'job', 'healthtest', 'vaccine', 'service', 'study', 'med'].indexOf(it.module) < 0) continue;
      if (it.module === 'trip' && (it.data || {}).status === 'Done') continue;
      out.push({ it, on: d, left: lf });
    }
    return out.sort((a, b) => a.left - b.left);
  }

  async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }

  window.FP = {
    P, COLORS, MODULES, MOD, GROUPS, sb, S, configured,
    on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }, emit,
    start, loadAll, live, add, update, remove, setSettings, upload, photoUrl, session,
    list: (mod) => [...S.items.values()].filter((i) => i.module === mod),
    all: () => [...S.items.values()],
    d: { iso, parse, today, addDays, daysBetween, nice, niceDay, rel, time12, MON, DOW, nextDate, between },
    reminderDays, upcoming, sha,
    color: (name) => { const m = S.members.find((x) => x.name === name); return (m && m.color) || COLORS[name] || '#6b4fd8'; },
    people: () => { const st = (S.family && S.family.settings && S.family.settings.people) || []; if (st.length) return st; const n = S.members.filter((m) => m.role !== 'tv').map((m) => m.name); return [...new Set([...P, ...n])]; }
  };
})();
