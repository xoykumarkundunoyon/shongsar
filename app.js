const URL_ = 'https://wxksegisxdhynenzqonw.supabase.co';
// Publishable key: safe to be public. Data is protected by row level security.
const KEY = 'sb_publishable_DqM0rO_q8ZwLuVLuWhvG6w_0booaY-k';
const db = supabase.createClient(URL_, KEY);
const CATS = {
  expense: ['বাজার','বাসা ভাড়া','বিদ্যুৎ/গ্যাস/পানি','মোবাইল/ইন্টারনেট','যাতায়াত','চিকিৎসা','পড়াশোনা','পোশাক','ঋণ/কিস্তি','সঞ্চয়','উৎসব/উপহার','বিনোদন','অন্যান্য'],
  income: ['বেতন','ব্যবসা','ভাড়া আয়','বোনাস','উপহার','অন্যান্য']
};
const $ = s => document.querySelector(s);
const app = $('#app'), nav = $('#nav');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tk = n => '৳' + Number(n).toLocaleString('bn-BD', {maximumFractionDigits: 2});
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
let user, members = {}, month = ymd(new Date()).slice(0,7), tab = 'home', editing = null, filter = {who:'', type:'', q:''}, seq = 0;

function toast(t) { const m = $('#msg'); m.textContent = t; m.hidden = false; clearTimeout(m.t); m.t = setTimeout(() => m.hidden = true, 3500); }
function must({data, error}) { if (error) { toast('সমস্যা হয়েছে: ' + error.message); throw error; } return data; }
const monthStart = (m, shift = 0) => { const [y, mo] = m.split('-').map(Number); return ymd(new Date(y, mo - 1 + shift, 1)); };
const total = (rows, type, who) => rows.filter(r => r.type === type && (!who || r.user_id === who)).reduce((a, r) => a + Math.round(r.amount * 100), 0) / 100;

async function fetchEntries() {
  return must(await db.from('entries').select('*').eq('deleted', false)
    .gte('date', monthStart(month)).lt('date', monthStart(month, 1))
    .order('date', {ascending:false}).order('created_at', {ascending:false}));
}
const monthPicker = () => `<input type="month" id="month" value="${month}" aria-label="মাস">`;
function bindMonth() { $('#month').onchange = e => { if (e.target.value) { month = e.target.value; render(); } }; }

function itemHTML(r) {
  const mine = r.user_id === user.id;
  return `<div class="item"><div><b>${esc(r.category)}</b><div class="mut">${esc(r.date)} · ${esc(members[r.user_id])}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
  <div class="right"><b class="${r.type === 'income' ? 'in' : 'out'}">${r.type === 'income' ? '+' : '−'}${tk(r.amount)}</b>
  ${mine ? `<div class="row"><button class="sm" data-edit="${r.id}">এডিট</button><button class="sm" data-del="${r.id}">ডিলিট</button></div>` : ''}</div></div>`;
}

const views = {
  async home(put) {
    const [rows, budgets] = await Promise.all([fetchEntries(), db.from('budgets').select('*').then(must)]);
    const inc = total(rows, 'income'), exp = total(rows, 'expense');
    const cats = {}; rows.filter(r => r.type === 'expense').forEach(r => cats[r.category] = (cats[r.category] || 0) + Number(r.amount));
    const limit = Object.fromEntries(budgets.map(b => [b.category, Number(b.amount)]));
    const names = [...new Set([...Object.keys(cats), ...Object.keys(limit)])].sort((a,b) => (cats[b]||0) - (cats[a]||0));
    const max = Math.max(1, ...Object.values(cats));
    if (!put(`<h1>সংসারের হিসাব</h1>${monthPicker()}
    <div class="card row sum"><div>মোট আয়<b class="in">${tk(inc)}</b></div><div>মোট খরচ<b class="out">${tk(exp)}</b></div><div>বাকি<b class="${inc-exp<0?'out':'in'}">${tk(inc-exp)}</b></div></div>
    <div class="card"><h2>কে কত</h2>${Object.entries(members).map(([id,n]) => `<div class="item"><b>${esc(n)}</b><div class="right"><span class="in">আয় ${tk(total(rows,'income',id))}</span><br><span class="out">খরচ ${tk(total(rows,'expense',id))}</span></div></div>`).join('')}
    ${Object.keys(members).length < 2 ? '<p class="mut">সঙ্গী এখনো অ্যাকাউন্ট খোলেননি।</p>' : ''}</div>
    <div class="card"><h2>খাত অনুযায়ী খরচ</h2>${names.map(c => { const v = cats[c]||0, l = limit[c]; return `<div class="row"><span>${esc(c)}</span><span class="right ${l && v>l ? 'out' : ''}">${tk(v)}${l ? ' / ' + tk(l) : ''}</span></div><div class="bar"><i class="${l && v>l ? 'over' : ''}" style="width:${Math.min(100, v / (l || max) * 100)}%"></i></div>`; }).join('') || '<p class="mut">এই মাসে কোনো খরচ নেই।</p>'}</div>`)) return;
    bindMonth();
  },

  async add(put) {
    const e = editing || {type:'expense', amount:'', category:'', note:'', date: ymd(new Date())};
    if (!put(`<h1>${editing ? 'এন্ট্রি পরিবর্তন' : 'নতুন এন্ট্রি'}</h1><form class="card" id="f">
    <select name="type" aria-label="ধরন"><option value="expense">খরচ</option><option value="income">আয়</option></select>
    <input name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="টাকার পরিমাণ" required value="${esc(e.amount)}">
    <select name="category" aria-label="খাত"></select>
    <input name="date" type="date" required value="${esc(e.date)}">
    <input name="note" maxlength="200" placeholder="নোট (ঐচ্ছিক)" value="${esc(e.note)}">
    <button class="pri">সেভ করুন</button>${editing ? '<button type="button" id="cancel">বাতিল</button>' : ''}</form>`)) return;
    const f = $('#f');
    const fill = () => f.category.innerHTML = CATS[f.type.value].map(c => `<option>${esc(c)}</option>`).join('');
    f.type.value = e.type; fill(); if (e.category) f.category.value = e.category; f.type.onchange = fill;
    if (editing) $('#cancel').onclick = () => go('list');
    f.onsubmit = async ev => {
      ev.preventDefault(); const btn = f.querySelector('.pri'); btn.disabled = true;
      const row = {type:f.type.value, amount:Number(f.amount.value), category:f.category.value, date:f.date.value, note:f.note.value.trim()};
      const res = editing ? await db.from('entries').update(row).eq('id', editing.id) : await db.from('entries').insert(row);
      btn.disabled = false; must(res); toast('সেভ হয়েছে'); month = row.date.slice(0,7); go(editing ? 'list' : 'home');
    };
  },

  async list(put) {
    const rows = await fetchEntries();
    if (!put(`<h1>এন্ট্রি তালিকা</h1>${monthPicker()}
    <div class="row"><select id="who" aria-label="কার"><option value="">দুজনের</option>${Object.entries(members).map(([id,n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select>
    <select id="type" aria-label="ধরন"><option value="">আয় ও খরচ</option><option value="expense">শুধু খরচ</option><option value="income">শুধু আয়</option></select></div>
    <input id="q" type="search" placeholder="খাত বা নোট দিয়ে খুঁজুন" value="${esc(filter.q)}"><div class="card" id="items"></div>`)) return;
    bindMonth();
    const draw = () => {
      filter = {who:$('#who').value, type:$('#type').value, q:$('#q').value};
      const shown = rows.filter(r => (!filter.who || r.user_id === filter.who) && (!filter.type || r.type === filter.type) && (r.category + ' ' + r.note).toLowerCase().includes(filter.q.toLowerCase()));
      $('#items').innerHTML = shown.map(itemHTML).join('') || '<p class="mut">কোনো এন্ট্রি নেই।</p>';
      $('#items').querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { editing = rows.find(r => r.id === b.dataset.edit); go('add', true); });
      $('#items').querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        if (!confirm('এন্ট্রিটি ডিলিট করবেন?')) return;
        must(await db.from('entries').update({deleted:true}).eq('id', b.dataset.del)); render();
      });
    };
    $('#who').value = filter.who; $('#type').value = filter.type;
    $('#who').onchange = $('#type').onchange = $('#q').oninput = draw; draw();
  },

  async history(put) {
    const rows = must(await db.from('history').select('*').order('id', {ascending:false}).limit(100));
    put(`<h1>হিস্টোরি</h1><p class="mut">সর্বশেষ ১০০টি কাজ</p><div class="card">${rows.map(h => `<div class="item"><div><b>${esc(members[h.actor])}</b> ${esc(h.action)}<div>${esc(h.detail)}</div><div class="mut">${new Date(h.at).toLocaleString('bn-BD')}</div></div></div>`).join('') || '<p class="mut">এখনো কিছু নেই।</p>'}</div>`);
  },

  async more(put) {
    const budgets = must(await db.from('budgets').select('*').order('category'));
    if (!put(`<h1>আরও</h1>
    <form class="card" id="bf"><h2>মাসিক বাজেট</h2><select name="category" aria-label="খাত">${CATS.expense.map(c => `<option>${esc(c)}</option>`).join('')}</select>
    <input name="amount" type="number" min="0" step="1" placeholder="সীমা (০ দিলে মুছে যাবে)" required><button class="pri">বাজেট সেভ</button>
    ${budgets.map(b => `<div class="item"><span>${esc(b.category)}</span><b>${tk(b.amount)}</b></div>`).join('')}</form>
    <div class="card"><h2>রিপোর্ট ও নোটিফিকেশন</h2>${monthPicker()}<button id="csv">এই মাসের হিসাব ডাউনলোড (Excel/CSV)</button><p></p><button id="push">সঙ্গীর এন্ট্রির নোটিফিকেশন চালু করুন</button></div>
    <div class="card"><p>লগইন: <b>${esc(members[user.id])}</b> <span class="mut">${esc(user.email)}</span></p><button id="out">লগআউট</button></div>`)) return;
    bindMonth();
    $('#bf').onsubmit = async e => {
      e.preventDefault(); const f = e.target, amount = Number(f.amount.value), category = f.category.value;
      must(amount > 0 ? await db.from('budgets').upsert({category, amount}) : await db.from('budgets').delete().eq('category', category));
      toast('বাজেট সেভ হয়েছে'); render();
    };
    $('#csv').onclick = async () => {
      const rows = await fetchEntries();
      const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
      const lines = [['তারিখ','নাম','ধরন','খাত','টাকা','নোট'], ...rows.map(r => [r.date, members[r.user_id], r.type === 'income' ? 'আয়' : 'খরচ', r.category, r.amount, r.note])];
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.map(l => l.map(cell).join(',')).join('\r\n')], {type:'text/csv'}));
      a.download = `hisab-${month}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('#push').onclick = enablePush;
    $('#out').onclick = async () => {
      try { const s = await (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription();
        if (s) { await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); } } catch (e) {}
      await db.auth.signOut();
    };
  }
};

async function enablePush() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast('এই ব্রাউজারে হবে না। আইফোনে আগে "Add to Home Screen" করুন।');
    if (await Notification.requestPermission() !== 'granted') return toast('অনুমতি দেওয়া হয়নি');
    const reg = await navigator.serviceWorker.ready;
    const {publicKey} = await (await fetch(URL_ + '/functions/v1/notify')).json();
    const b = atob(publicKey.replace(/-/g,'+').replace(/_/g,'/'));
    const sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:Uint8Array.from(b, c => c.charCodeAt(0))});
    must(await db.rpc('save_subscription', {p_sub: sub.toJSON()}));
    toast('নোটিফিকেশন চালু হয়েছে');
  } catch (e) { toast('চালু করা গেল না: ' + e.message); }
}

function go(t, keepEdit) { tab = t; if (!keepEdit) editing = null; render(); scrollTo(0,0); }
async function render() {
  if (!user) return;
  const mine = ++seq;
  nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  // put() drops the result of an older, slower request
  await views[tab](html => mine === seq && (app.innerHTML = html, true));
}

function authView(signup) {
  nav.hidden = true;
  app.innerHTML = `<h1>সংসারের হিসাব</h1><form class="card" id="a"><h2>${signup ? 'নতুন অ্যাকাউন্ট' : 'লগইন'}</h2>
  ${signup ? '<input name="nm" placeholder="আপনার নাম" required maxlength="40">' : ''}
  <input name="email" type="email" placeholder="ইমেইল" autocomplete="username" required>
  <input name="password" type="password" placeholder="পাসওয়ার্ড${signup ? ' (কমপক্ষে ৮ অক্ষর)' : ''}" autocomplete="${signup ? 'new' : 'current'}-password" required ${signup ? 'minlength="8"' : ''}>
  ${signup ? '<input name="code" placeholder="আমন্ত্রণ কোড" required>' : ''}
  <button class="pri">${signup ? 'অ্যাকাউন্ট খুলুন' : 'লগইন'}</button></form>
  <button id="sw">${signup ? 'আগে থেকে অ্যাকাউন্ট আছে? লগইন' : 'প্রথমবার? অ্যাকাউন্ট খুলুন'}</button>`;
  $('#sw').onclick = () => authView(!signup);
  $('#a').onsubmit = async e => {
    e.preventDefault(); const f = e.target, btn = f.querySelector('.pri'); btn.disabled = true;
    const email = f.email.value.trim(), password = f.password.value;
    try {
      if (signup) {
        const res = await fetch(URL_ + '/functions/v1/register', {method:'POST', headers:{'Content-Type':'application/json', apikey:KEY}, body:JSON.stringify({name:f.nm.value, email, password, code:f.code.value})});
        const out = await res.json(); if (!res.ok) return toast(out.error || 'সমস্যা হয়েছে');
      }
      const {error} = await db.auth.signInWithPassword({email, password});
      if (error) toast('ইমেইল বা পাসওয়ার্ড ভুল, অথবা সংযোগে সমস্যা');
    } catch (err) { toast('ইন্টারনেট সংযোগ দেখুন'); }
    finally { btn.disabled = false; }
  };
}

async function start(session) {
  if (!session) { user = null; seq++; return authView(false); }
  if (user?.id === session.user.id) return;
  user = session.user;
  const list = must(await db.from('members').select('*'));
  members = Object.fromEntries(list.map(m => [m.user_id, m.name]));
  if (!members[user.id]) { toast('এই অ্যাকাউন্টের অনুমতি নেই'); return db.auth.signOut(); }
  nav.hidden = false; tab = 'home'; render();
}
nav.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
// setTimeout: calling supabase inside this callback directly can deadlock
db.auth.onAuthStateChange((_, session) => setTimeout(() => start(session), 0));
// pick up the partner's new entries when the app is reopened
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !user || tab === 'add' || tab === 'more') return;
  const list = must(await db.from('members').select('*'));
  members = Object.fromEntries(list.map(m => [m.user_id, m.name])); render();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
