const URL_ = 'https://wxksegisxdhynenzqonw.supabase.co';
// Publishable key: safe to be public. Data is protected by row level security.
const KEY = 'sb_publishable_DqM0rO_q8ZwLuVLuWhvG6w_0booaY-k';
// লগইন থাকে শুধু খোলা ট্যাব/অ্যাপে: বন্ধ করলে আবার পাসওয়ার্ড লাগবে
const db = supabase.createClient(URL_, KEY, {auth: {storage: window.sessionStorage}});
// আগে সেভ হয়ে থাকা লগইন মুছে ফেলা
try { Object.keys(localStorage).filter(k => k.startsWith('sb-') && k.includes('-auth-token')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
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
let user, members = {}, profiles = {}, month = ymd(new Date()).slice(0,7), tab = 'home', editing = null, filter = {who:'', type:'', q:''}, seq = 0;

const bn = n => Number(n).toLocaleString('bn-BD', {useGrouping: false});
const initial = id => esc([...(members[id] || '?')][0]);
const avatar = (id, cls = '') => profiles[id]?.avatar
  ? `<img class="av ${cls}" src="${esc(profiles[id].avatar)}" alt="${esc(members[id])}">`
  : `<span class="av ${cls}">${initial(id)}</span>`;
async function loadMembers() {
  const list = must(await db.from('members').select('*'));
  members = Object.fromEntries(list.map(m => [m.user_id, m.name]));
  profiles = Object.fromEntries(list.map(m => [m.user_id, m]));
}
// বাংলাদেশের সংশোধিত বাংলা পঞ্জিকা: ১ বৈশাখ = ১৪ এপ্রিল
function bangaDate(d) {
  const day = x => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  let y = d.getFullYear(); if (day(d) < Date.UTC(y, 3, 14)) y--;
  let left = Math.round((day(d) - Date.UTC(y, 3, 14)) / 864e5);
  const leap = new Date(y + 1, 1, 29).getMonth() === 1;
  const len = [31,31,31,31,31,31,30,30,30,30,leap ? 30 : 29,30];
  const names = ['বৈশাখ','জ্যৈষ্ঠ','আষাঢ়','শ্রাবণ','ভাদ্র','আশ্বিন','কার্তিক','অগ্রহায়ণ','পৌষ','মাঘ','ফাল্গুন','চৈত্র'];
  let m = 0; while (left >= len[m]) left -= len[m++];
  return `${bn(left + 1)} ${names[m]} ${bn(y - 593)}`;
}
const partOfDay = h => h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 16 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
function ago(ts) {
  const s = Math.max(0, (Date.now() - new Date(ts)) / 1000);
  if (s < 60) return 'এইমাত্র';
  if (s < 3600) return `${bn(Math.floor(s / 60))} মিনিট আগে`;
  if (s < 86400) return `${bn(Math.floor(s / 3600))} ঘণ্টা আগে`;
  if (s < 7 * 86400) return `${bn(Math.floor(s / 86400))} দিন আগে`;
  return new Date(ts).toLocaleDateString('bn-BD', {day:'numeric', month:'short'});
}
const stamp = ts => `<time datetime="${esc(ts)}" data-ago title="${esc(new Date(ts).toLocaleString('bn-BD'))}">${ago(ts)}</time>`;

let lastMinute = 0;
function tick() {
  if (!user) return;
  const d = new Date(), pod = partOfDay(d.getHours());
  $('#clock').textContent = d.toLocaleTimeString('bn-BD', {hour:'numeric', minute:'2-digit', second:'2-digit'}).replace(/\s?[AP]M/i, '');
  $('#pod').textContent = pod;
  const minute = Math.floor(d / 60000);
  if (minute === lastMinute) return;
  lastMinute = minute;
  $('#date').textContent = d.toLocaleDateString('bn-BD', {weekday:'long', day:'numeric', month:'long', year:'numeric'}) + ' · ' + bangaDate(d);
  $('#greet').textContent = ({'রাত':'শুভ রাত্রি','ভোর':'শুভ ভোর','সকাল':'শুভ সকাল','দুপুর':'শুভ দুপুর','বিকেল':'শুভ বিকেল','সন্ধ্যা':'শুভ সন্ধ্যা'})[pod] + ', ' + members[user.id];
  const [a, b] = window.quoteAt(d.getTime()), q = $('#quote');
  q.classList.remove('fade'); void q.offsetWidth; q.classList.add('fade');
  $('#qa').textContent = a; $('#qb').textContent = b;
  document.querySelectorAll('time[data-ago]').forEach(t => t.textContent = ago(t.dateTime));
}
setInterval(tick, 1000);

function chrome() {
  $('#me').innerHTML = avatar(user.id);
  const ids = Object.keys(members).sort(), [a, b] = [ids[0], ids[1]];
  $('#panA').innerHTML = avatar(a); $('#panB').innerHTML = b ? avatar(b) : '<span class="av">?</span>';
  $('#couple').textContent = ids.map(id => members[id]).join(' ♥ ');
  const since = ids.map(id => profiles[id].anniversary).find(Boolean);
  const days = since ? Math.floor((Date.now() - new Date(since + 'T00:00')) / 864e5) : -1;
  $('#together').textContent = days >= 0 ? `একসাথে পথচলার ${bn(days)} দিন` : 'প্রোফাইলে বিবাহবার্ষিকী দিন, একসাথে কাটানো দিন গোনা হবে';
  lastMinute = 0; tick();
}
function showShell(on) { nav.hidden = !on; $('#top').hidden = !on; $('#foot').hidden = !on; }

// ছবি মাঝ থেকে বর্গ করে কেটে ছোট করা হয়
function shrink(file) {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'), side = Math.min(img.width, img.height);
      c.width = c.height = 320;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320);
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('ছবিটি খোলা যায়নি')); };
    img.src = url;
  });
}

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
  return `<div class="item">${avatar(r.user_id, 'sm-av')}<div class="grow"><b>${esc(r.category)}</b><div class="mut">${esc(r.date)} · ${stamp(r.created_at)} · ${esc(members[r.user_id])}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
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
    if (!put(`<h1>সারাংশ</h1>${monthPicker()}
    <div class="card row sum"><div>মোট আয়<b class="in">${tk(inc)}</b></div><div>মোট খরচ<b class="out">${tk(exp)}</b></div><div>বাকি<b class="${inc-exp<0?'out':'in'}">${tk(inc-exp)}</b></div></div>
    <div class="card"><h2>কে কত</h2>${Object.entries(members).map(([id,n]) => `<div class="item">${avatar(id, 'sm-av')}<b class="grow">${esc(n)}</b><div class="right"><span class="in">আয় ${tk(total(rows,'income',id))}</span><br><span class="out">খরচ ${tk(total(rows,'expense',id))}</span></div></div>`).join('')}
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
    put(`<h1>হিস্টোরি</h1><p class="mut">সর্বশেষ ১০০টি কাজ</p><div class="card">${rows.map(h => `<div class="item"><div><b>${esc(members[h.actor])}</b> ${esc(h.action)}<div>${esc(h.detail)}</div><div class="mut">${new Date(h.at).toLocaleString('bn-BD')} · ${stamp(h.at)}</div></div></div>`).join('') || '<p class="mut">এখনো কিছু নেই।</p>'}</div>`);
  },

  async profile(put) {
    await loadMembers();
    const p = profiles[user.id], other = Object.keys(members).find(id => id !== user.id), o = other && profiles[other];
    const groups = ['','A+','A-','B+','B-','AB+','AB-','O+','O-'];
    const field = (label, html) => `<label>${label}${html}</label>`;
    const info = [['মোবাইল', o?.phone], ['জন্মদিন', o?.birthday], ['বিবাহবার্ষিকী', o?.anniversary], ['পেশা', o?.job], ['রক্তের গ্রুপ', o?.blood], ['নিজের কথা', o?.bio]];
    if (!put(`<h1>প্রোফাইল</h1>
    <form class="card" id="pf"><div class="photo">${avatar(user.id, 'big')}
      <label class="btn">ছবি আপলোড / বদল<input type="file" id="photo" accept="image/*" hidden></label>
      <button type="button" class="sm" id="nophoto"${p.avatar ? '' : ' hidden'}>ছবি মুছুন</button></div>
    ${field('নাম', `<input name="name" required maxlength="40" value="${esc(p.name)}">`)}
    ${field('মোবাইল', `<input name="phone" type="tel" maxlength="20" value="${esc(p.phone)}">`)}
    ${field('জন্মদিন', `<input name="birthday" type="date" value="${esc(p.birthday)}">`)}
    ${field('বিবাহবার্ষিকী', `<input name="anniversary" type="date" value="${esc(p.anniversary)}">`)}
    ${field('পেশা', `<input name="job" maxlength="60" value="${esc(p.job)}">`)}
    ${field('রক্তের গ্রুপ', `<select name="blood">${groups.map(g => `<option value="${g}"${g === (p.blood || '') ? ' selected' : ''}>${g || 'বেছে নিন'}</option>`).join('')}</select>`)}
    ${field('নিজের কথা', `<textarea name="bio" rows="3" maxlength="200">${esc(p.bio)}</textarea>`)}
    <button class="pri">প্রোফাইল সেভ করুন</button></form>
    <form class="card" id="pwf"><h2>পাসওয়ার্ড বদলান</h2>
    <input name="p1" type="password" minlength="8" required autocomplete="new-password" placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)">
    <input name="p2" type="password" minlength="8" required autocomplete="new-password" placeholder="আবার লিখুন">
    <button class="pri">পাসওয়ার্ড বদলান</button></form>
    ${o ? `<div class="card"><div class="photo">${avatar(other, 'big')}<h2>${esc(o.name)}</h2></div>${info.filter(i => i[1]).map(([k, v]) => `<div class="item"><span class="mut">${k}</span><b class="grow right">${esc(v)}</b></div>`).join('') || '<p class="mut">এখনো কোনো তথ্য দেননি।</p>'}</div>` : ''}`)) return;
    const savePhoto = async avatarData => {
      must(await db.from('members').update({avatar: avatarData}).eq('user_id', user.id));
      // ফর্মে লেখা অন্য তথ্য যেন না হারায়, পুরো পেজ আবার আঁকা হয় না
      profiles[user.id].avatar = avatarData; chrome();
      $('#pf .av').outerHTML = avatar(user.id, 'big'); $('#nophoto').hidden = !avatarData;
      toast(avatarData ? 'ছবি সেভ হয়েছে' : 'ছবি মুছে গেছে');
    };
    $('#photo').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      try { await savePhoto(await shrink(file)); } catch (err) { toast(err.message); }
      e.target.value = '';
    };
    $('#nophoto').onclick = () => savePhoto(null);
    $('#pwf').onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      if (f.p1.value !== f.p2.value) return toast('দুটো পাসওয়ার্ড মেলেনি');
      const {error} = await db.auth.updateUser({password: f.p1.value});
      if (error) return toast('বদলানো যায়নি: ' + error.message);
      f.reset(); toast('পাসওয়ার্ড বদলানো হয়েছে');
    };
    $('#pf').onsubmit = async e => {
      e.preventDefault(); const f = e.target, row = {};
      for (const k of ['name','phone','birthday','anniversary','job','blood','bio']) row[k] = f.elements[k].value.trim() || null;
      if (!row.name) return toast('নাম দিন');
      must(await db.from('members').update(row).eq('user_id', user.id));
      await loadMembers(); chrome(); toast('প্রোফাইল সেভ হয়েছে');
    };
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
    $('#out').onclick = logout;
  }
};

// সার্ভারের সেশন বাতিল হয়ে থাকলেও এই ডিভাইস থেকে লগআউট হতেই হবে
async function logout() {
  const cleanup = (async () => {
    const s = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
    if (s) { await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); }
  })().catch(() => {});
  await Promise.race([cleanup, new Promise(ok => setTimeout(ok, 3000))]);
  let failed = true;
  try { failed = !!(await db.auth.signOut({scope: 'local'})).error; } catch (e) {}
  if (failed) {
    Object.keys(localStorage).filter(k => k.startsWith('sb-wxksegisxdhynenzqonw-auth-token')).forEach(k => localStorage.removeItem(k));
    location.reload();
  }
}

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

// প্রতি লগইনে একটি উক্তি; লগইন আর নতুন অ্যাকাউন্টের মধ্যে যাওয়া-আসায় বদলায় না
let epistle = null;
function authView(signup) {
  epistle ||= loginQuote.next();
  showShell(false);
  document.body.classList.add('login'); fx.start();
  app.innerHTML = `<div class="lp"><div class="shell">
    <section class="login-card">
      <div class="login-grid">
        <div>
          <div class="badge">❦ সংসারের হিসাব • Classic Ledger</div>
          <h1>দুজনের সংসার, <br/>একটি বিশ্বস্ত খাতা।</h1>
          <p class="lead">
            মাসিক বাজার, বাড়ি ভাড়া, বিল ও সঞ্চয়ের হিসাব—সব কিছু একসাথে রাখুন। নিচে ফ্রোজেন স্নোফ্লেক ও ম্যাপেল লিফ অ্যানিমেশন টগল করা যাবে।
          </p>
        </div>

        <form class="form-box" id="a">
          <h2>${signup ? 'নতুন অ্যাকাউন্ট' : 'লগইন'}</h2>
          <p style="font-size:13.5px;color:var(--ink-muted);margin-bottom:16px;">${signup ? 'আমন্ত্রণ কোড দিয়ে অ্যাকাউন্ট খুলুন' : 'আপনার সংসার অ্যাকাউন্টে প্রবেশ করুন'}</p>
          ${signup ? '<div class="field"><div class="label-row"><label for="nm">আপনার নাম</label></div><input id="nm" name="nm" required maxlength="40"></div>' : ''}
          <div class="field">
            <div class="label-row"><label for="loginEmail">ইমেইল</label></div>
            <div class="pass-wrap">
              <input id="loginEmail" name="email" type="email" autocomplete="username" required>
            </div>
          </div>
          <div class="field">
            <div class="label-row">
              <label for="loginPass">পাসওয়ার্ড</label>
              ${signup ? '' : '<a href="#forgot-password" class="forgot-link" id="forgot">ফরগেট পাসওয়ার্ড?</a>'}
            </div>
            <div class="pass-wrap">
              <input id="loginPass" name="password" type="password" required autocomplete="${signup ? 'new' : 'current'}-password" ${signup ? 'minlength="8" placeholder="কমপক্ষে ৮ অক্ষর"' : ''}>
              <button type="button" class="toggle-eye" id="eye">Show</button>
            </div>
            <div class="reset-box" id="resetBox">ইমেইলে রিসেট এখনো চালু হয়নি। পাসওয়ার্ড ভুলে গেলে যিনি অ্যাপটি চালান, তাঁকে রিসেট করে দিতে বলুন।</div>
          </div>
          ${signup ? '<div class="field"><div class="label-row"><label for="code">আমন্ত্রণ কোড</label></div><input id="code" name="code" required></div>' : ''}
          <button class="btn pri" type="submit">${signup ? 'অ্যাকাউন্ট খুলুন' : 'প্রবেশ করুন'}</button>
          <button type="button" class="switch" id="sw">${signup ? 'আগে থেকে অ্যাকাউন্ট আছে? লগইন' : 'প্রথমবার? অ্যাকাউন্ট খুলুন'}</button>
        </form>
      </div>
    </section>

    <footer class="classic-footer">
      <svg class="botanical-bg" viewBox="0 0 980 280" preserveAspectRatio="none" aria-hidden="true">
        <g id="vineLayer" fill="none" stroke="#3c2a1e" stroke-width="1.5" stroke-linecap="round">
          <path d="M18,255 C95,210 140,145 225,125 C280,112 325,148 370,122" />
          <path d="M962,255 C885,210 840,145 755,125 C700,112 655,148 610,122" />
          <ellipse cx="118" cy="188" rx="12" ry="5" transform="rotate(-28 118 188)" fill="#5c4632" opacity="0.35"/>
          <ellipse cx="862" cy="188" rx="12" ry="5" transform="rotate(28 862 188)" fill="#5c4632" opacity="0.35"/>
        </g>
        <g id="featherLayer" fill="#3c2a1e" opacity="0.45">
          <path d="M845,252 C870,210 905,175 942,152 C924,188 900,224 862,258 Z" />
          <path d="M842,255 L936,158" stroke="#261812" stroke-width="1.4" fill="none"/>
        </g>
      </svg>

      <div class="footer-content">
        <div class="footer-top">
          <div class="brand-seal">
            <div class="wax-medallion">♥</div>
            <div>
              <div style="font-family:var(--font-heading);font-weight:600;font-size:16px;">সংসারের হিসাব • Classic Epistle Footer</div>
              <div style="font-size:12.5px;color:var(--ink-muted);">Frozen Snowflakes &amp; Maple Leaves Mode</div>
            </div>
          </div>

          <div class="controls-bar">
            <button type="button" class="chip-btn active" data-fx="snow">❄ ফ্রোজেন স্নোফ্লেক</button>
            <button type="button" class="chip-btn" data-fx="maple">🍁 ম্যাপেল লিফ</button>
            <button type="button" class="chip-btn" data-fx="both">❄+🍁 দুটোই</button>
            <button type="button" class="chip-btn" data-fx="off">বন্ধ</button>
          </div>
        </div>

        <p class="epistle-quote">
          “${epistle}”
        </p>

        <div class="footer-columns">
          <div>
            <strong>দুজনের হিসাব</strong>
            <p>স্বামী-স্ত্রীর যৌথ বাজেট ও মাসিক রিপোর্ট এক জায়গায়।</p>
          </div>
          <div>
            <strong>কুইক লিংক</strong>
            <button type="button" class="linkish" data-note="invite">পার্টনার ইনভাইট</button>
            <button type="button" class="linkish" data-note="লগইনের পর প্রোফাইল থেকে পাসওয়ার্ড বদলাতে পারবেন">পাসওয়ার্ড ও সিকিউরিটি</button>
            <button type="button" class="linkish" data-note="লগইনের পর আরও মেনু থেকে CSV ডাউনলোড করুন">এক্সপোর্ট (CSV)</button>
          </div>
          <div>
            <strong>ক্লাসিক নোট</strong>
            <p>Encrypted household ledger with optional seasonal motion.</p>
          </div>
        </div>

        <div class="copyright-block">
          <div class="copyright-line">কপিরাইটেড জয় ২০২৬-২৭</div>
          <div class="badges"><span>🔒 HTTPS সুরক্ষিত সংযোগ</span><span>♥ শুধু দুজনের হিসাব</span></div>
        </div>
      </div>
    </footer>
  </div></div>`;
  $('#sw').onclick = () => authView(!signup);
  $('#eye').onclick = e => { const i = $('#loginPass'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; e.target.textContent = show ? 'Hide' : 'Show'; };
  if (!signup) $('#forgot').onclick = e => { e.preventDefault(); $('#resetBox').classList.toggle('open'); };
  app.querySelectorAll('[data-fx]').forEach(x => x.onclick = () => fx.set(x.dataset.fx)); fx.set(fx.mode);
  app.querySelectorAll('[data-note]').forEach(b => b.onclick = () => b.dataset.note === 'invite' ? (authView(true), scrollTo(0, 0)) : toast(b.dataset.note));
  // পাসওয়ার্ড ম্যানেজার নিজে সাবমিট বা Enter পাঠালেও লগইন হবে না; বাটনে চাপ দিতে হবে
  let meant = 0;
  const submitBtn = $('#a .pri');
  submitBtn.addEventListener('pointerdown', e => { if (e.isTrusted) meant = Date.now(); });
  submitBtn.addEventListener('keydown', e => { if (e.isTrusted && (e.key === 'Enter' || e.key === ' ')) meant = Date.now(); });
  $('#a').onsubmit = async e => {
    e.preventDefault(); const f = e.target, btn = submitBtn;
    if (Date.now() - meant > 5000) return toast('লগইন করতে "' + btn.textContent + '" বাটনে চাপুন');
    meant = 0; btn.disabled = true; loader.show();
    const email = f.email.value.trim(), password = f.password.value;
    try {
      if (signup) {
        const res = await fetch(URL_ + '/functions/v1/register', {method:'POST', headers:{'Content-Type':'application/json', apikey:KEY}, body:JSON.stringify({name:f.nm.value, email, password, code:f.code.value})});
        const out = await res.json(); if (!res.ok) { loader.hide(true); return toast(out.error || 'সমস্যা হয়েছে'); }
      }
      const {error} = await db.auth.signInWithPassword({email, password});
      if (error) { loader.hide(true); toast('ইমেইল বা পাসওয়ার্ড ভুল, অথবা সংযোগে সমস্যা'); }
    } catch (err) { loader.hide(true); toast('ইন্টারনেট সংযোগ দেখুন'); }
    finally { btn.disabled = false; }
  };
}

// "খাতা খোলা হচ্ছে" অ্যানিমেশন; অন্তত ১০ সেকেন্ড দেখা যায়
const loader = {
  since: 0, timer: 0,
  show() { clearTimeout(this.timer); this.since = Date.now(); $('#loader').hidden = false; },
  hide(now) { clearTimeout(this.timer); this.timer = setTimeout(() => $('#loader').hidden = true, now ? 0 : Math.max(0, 10000 - (Date.now() - this.since))); }
};

async function start(session) {
  if (!session) { user = null; seq++; return authView(false); }
  if (user?.id === session.user.id) return;
  user = session.user;
  try {
  await loadMembers();
  if (!members[user.id]) { toast('এই অ্যাকাউন্টের অনুমতি নেই'); return logout(); }
  document.body.classList.remove('login'); epistle = null; showShell(true); chrome(); fx.start(); document.querySelectorAll('#foot [data-fx]').forEach(x => x.onclick = () => fx.set(x.dataset.fx)); fx.set(fx.mode); tab = 'home'; await render();
  } finally { loader.hide(); }
}
nav.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
$('#me').onclick = () => go('profile');
// setTimeout: calling supabase inside this callback directly can deadlock
db.auth.onAuthStateChange((_, session) => setTimeout(() => start(session), 0));
// অন্য ট্যাবে বা অ্যাপে গেলে লগআউট। রিফ্রেশ আর ছবি বাছাইয়ে হবে না; নোটিফিকেশন চালুই থাকে।
let pickedAt = 0, left = false, unloading = false;
document.addEventListener('click', e => { if (e.target.id === 'photo') pickedAt = Date.now(); }, true);
addEventListener('pagehide', () => unloading = true);
addEventListener('pageshow', e => { unloading = false; if (e.persisted && left) location.reload(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { if (left) location.reload(); return; }
  if (!user || unloading || Date.now() - pickedAt < 3000) return;
  left = true; db.auth.stopAutoRefresh?.(); app.style.visibility = 'hidden';
  try { Object.keys(sessionStorage).filter(k => k.includes('-auth-token')).forEach(k => sessionStorage.removeItem(k)); } catch (e) {}
});

// pick up the partner's new entries when the app is reopened
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || left || !user || tab === 'add' || tab === 'more' || tab === 'profile') return;
  await loadMembers(); chrome(); render();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
