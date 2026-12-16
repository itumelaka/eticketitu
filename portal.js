'use strict';
const api = 'https://script.google.com/macros/s/AKfycbxmNNUlJJtndTvL-bAQba1FHL-ZWbNURbChG9CvNH79NIh6IYnTbXagTN3yxG-ek9gQ/exec';
const home = 'https://itumelaka.github.io/eticketitu/';
const clientId = '930552380448-5j2h8r3obotjvg8iboh72i8e141v9eu3.apps.googleusercontent.com';
const el = id => document.getElementById(id);
const dialog = el('feedback');
function show(mode, title, body = '') {
  dialog.dataset.mode = mode;
  el('feedbackTitle').textContent = title;
  el('feedbackBody').textContent = body;
  el('symbol').textContent = mode === 'error' ? '!' : '✓';
  el('dismiss').hidden = mode === 'busy';
  if (!dialog.open) dialog.showModal();
  if (mode !== 'busy') el('dismiss').focus({preventScroll:true});
}
const busy = title => show('busy',title,'Sila tunggu sebentar.');
dialog.oncancel = event => {
  if (dialog.dataset.mode === 'busy') event.preventDefault();
};
el('dismiss').onclick = () => dialog.close();
const params = new URLSearchParams(location.search);
if (location.search) history.replaceState(null, '', location.pathname);
let token = '';
let sessionTimer, expiresAt = 0;
const sessionKey = 'eict.itu.session';
const lifetime = 30 * 60 * 1000;
function tick() {
  if (!token) return;
  const seconds = Math.ceil((expiresAt - Date.now()) / 1000);
  if (seconds <= 0) {
    reset();
    show('error','Sesi tamat','Log masuk semula.');
    return;
  }
  const clock = el('remaining');
  clock.textContent = 'Baki sesi ' + [Math.floor(seconds / 60), seconds % 60]
    .map(value => String(value).padStart(2,'0')).join(':');
  clock.classList.toggle('soon',seconds <= 120);
  clock.hidden = false;
}
function remember() {
  try { sessionStorage.setItem(sessionKey,JSON.stringify({token,expiresAt})); }
  catch { /* Keep the in-memory session if browser storage is unavailable. */ }
}
function readSession() {
  try { return JSON.parse(sessionStorage.getItem(sessionKey)); }
  catch { return null; }
}
document.addEventListener('visibilitychange',tick);
window.addEventListener('focus',tick);
let view;
const errors = {
  ACCOUNT:'Akaun ini tiada dalam senarai staf ITU. Pilih akaun berdaftar.',
  SESSION:'Sesi tamat. Log masuk semula.',
  FORBIDDEN:'Akses pentadbir diperlukan.',
  INPUT:'Semak maklumat dan panjang catatan.',
  RATE:'Tunggu 20 saat sebelum membuat aduan seterusnya.',
  CONFLICT:'Status tiket sudah berubah. Muat semula senarai.',
  CODE:'Pengesahan Google tamat tempoh. Log masuk semula.',
  CLAIMS:'Identiti Google gagal disahkan.'
};
async function call(action, data) {
  if (action !== 'login' && action !== 'logout' && (!token || Date.now() >= expiresAt)) {
    reset();
    throw Error(errors.SESSION);
  }
  const response = await fetch(api, {
    signal:AbortSignal.timeout?.(60000), method:'POST', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
    headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:JSON.stringify({action,token,data})
  });
  const reply = await response.json();
  if (!reply.ok) {
    if (reply.error === 'SESSION') reset();
    throw new Error(errors[reply.error] || 'Permintaan gagal. Cuba semula.');
  }
  return reply.result;
}
function reset(clear = true) {
  clearInterval(sessionTimer);
  expiresAt = 0;
  el('remaining').hidden = true;
  if (clear) {
    try { sessionStorage.removeItem(sessionKey); } catch {}
  }
  token = '';
  view = null;
  el('desk').hidden = el('logout').hidden = true;
  el('login').hidden = false;
  el('profile').textContent = 'Institut Teknologi Unggas';
  el('ticket').reset();
  for (const id of ['tickets','counts','asset','category','location']) el(id).replaceChildren();
  el('search').value = el('status').value = '';
}
function random() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('');
}
async function login() {
  const verifier = random(), state = random(), nonce = random();
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  sessionStorage.setItem('eict.pending',JSON.stringify({verifier,state,nonce,time:Date.now()}));
  const query = new URLSearchParams({
    client_id:clientId,redirect_uri:home,response_type:'code',scope:'openid email',
    prompt:'select_account',state,nonce,code_challenge:challenge,code_challenge_method:'S256'
  });
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + query);
}
async function start() {
  if (window.top !== window.self) return;
  reset(false);
  if (!params.has('code') && !params.has('error')) {
    const saved = readSession();
    if (!saved) return;
    const left = saved.expiresAt - Date.now();
    if (!Number.isFinite(saved.expiresAt) || left <= 0 || left > lifetime ||
        typeof saved.token !== 'string' || !saved.token) {
      reset();
      show('error','Sesi tamat','Log masuk semula.');
      return;
    }
    token = saved.token;
    expiresAt = saved.expiresAt;
    el('login').hidden = true;
    return openDesk('Menyambung sesi…');
  }
  reset();
  const pending = JSON.parse(sessionStorage.getItem('eict.pending') || 'null');
  sessionStorage.removeItem('eict.pending');
  if (params.has('error') || !pending || pending.state !== params.get('state') || Date.now()-pending.time > 600000) {
    show('error','Log masuk dibatalkan atau tamat tempoh','Sila cuba semula.');
    return;
  }
  el('login').hidden = true;
  busy('Mengesahkan akaun Google…');
  token = await call('login',{code:params.get('code'),nonce:pending.nonce,verifier:pending.verifier});
  params.delete('code');
  expiresAt = Date.now() + lifetime;
  remember();
  await openDesk('Memuatkan dashboard…');
}
async function openDesk(title) {
  sessionTimer = setInterval(tick,1000);
  tick();
  if (!token) return;
  busy(title);
  await refresh();
  if (token) dialog.close();
}
function options(id, prompt, rows) {
  const input = el(id), old = input.value;
  input.replaceChildren(new Option(prompt,''));
  for (const [value,label] of rows) input.add(new Option(label,value));
  if (rows.some(row => row[0] === old)) input.value = old;
}
function assets() {
  options('asset','Tiada aset dipilih',view.assets.filter(r => !r[2] || r[2] === el('location').value));
}
async function refresh() {
  const current = token;
  const data = await call('dashboard');
  tick();
  if (!current || current !== token) return;
  view = data;
  el('profile').textContent = data.name + (data.admin ? ' · Pentadbir ICT' : '');
  el('jump').textContent = el('title').textContent = data.admin ? 'Dashboard Admin ICT' : 'Tiket saya';
  el('filters').hidden = !data.admin;
  options('location','Pilih lokasi',data.locations.map(v => [v,v]));
  options('category','Pilih kategori',data.categories);
  assets();
  el('counts').replaceChildren();
  if (data.admin) {
    for (const state of ['BAHARU','DALAM TINDAKAN','SELESAI']) {
      add(el('counts'),'span',state + ' · ' + data.tickets.filter(t => t.status === state).length);
    }
  }
  render();
  el('desk').hidden = el('logout').hidden = false;
}
function add(parent,tag,text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function render() {
  const list = el('tickets');
  list.replaceChildren();
  const filter = el('status').value, query = el('search').value.trim().toLowerCase();
  for (const t of view.tickets) {
    if (view.admin && filter && filter !== t.status) continue;
    if (view.admin && ![t.id,t.reporter,t.email,t.location,t.category,t.detail,t.asset,t.assigned].join(' ').toLowerCase().includes(query)) continue;
    const card = add(list,'article','');
    card.dataset.status = t.status;
    add(card,'strong',t.status + ' · ' + t.location);
    add(card,'small',[t.reporter,t.category,t.asset].filter(Boolean).join(' · '));
    add(card,'p',t.detail);
    add(card,'small',t.id + ' · ' + t.date);
    if (t.resolution) add(card,'p','Penyelesaian — ' + t.resolution);
    if (!view.admin) continue;
    add(card,'small','Pelapor · ' + t.email);
    add(card,'small','Pegawai · ' + (t.assigned || 'Belum ditugaskan'));
    const log = add(card,'details','');
    add(log,'summary','Sejarah tindakan');
    for (const entry of t.history) add(log,'p',[entry.date,entry.status,entry.actor,entry.note].filter(Boolean).join(' · '));
    const next = {BAHARU:'DALAM TINDAKAN','DALAM TINDAKAN':'SELESAI'}[t.status];
    if (!next) continue;
    const done = next === 'SELESAI';
    const label = add(card,'label',(done ? 'Catatan penyelesaian' : 'Catatan tindakan') + ' (dihantar kepada pelapor)');
    const note = add(label,'textarea','');
    note.maxLength = 800;
    const button = add(card,'button',done ? 'Selesaikan tiket' : 'Ambil tindakan');
    button.onclick = () => run(button,'Mengemas kini tiket…',async () => {
      if (done && note.value.trim().length < 5) throw Error('Masukkan catatan penyelesaian sekurang-kurangnya 5 aksara.');
      await call('update',{id:t.id,expected:t.status,next,note:note.value});
      await afterSave('Status dikemas kini.');
    });
  }
  if (!list.childElementCount) add(list,'p','Tiada tiket untuk dipaparkan.');
}
async function afterSave(title, body = '') {
  show('busy',title,body + '\nMemuatkan senarai tiket…');
  try { if (token) await refresh(); }
  catch { if (token) body += '\nMuat semula senarai untuk semak rekod.'; }
  if (!token) body += '\nSesi tamat. Log masuk semula.';
  show('success',title,body);
}
function fail(error) {
  const network = error instanceof TypeError || error instanceof SyntaxError || error.name === 'TimeoutError';
  show('error','Permintaan tidak selesai',network
    ? 'Semak sambungan internet. Jika anda baru menghantar tiket, semak senarai tiket sebelum cuba lagi.'
    : error.message);
}
async function run(button,title,task) {
  if (dialog.open || button.disabled) return;
  button.disabled = true;
  busy(title);
  try { await task(); } catch(error) { fail(error); }
  finally { button.disabled = false; }
}
el('google').onclick = () => run(el('google'),'Membuka Google…',login);
el('logout').onclick = () => {
  call('logout').catch(() => {});
  reset();
  show('success','Anda telah log keluar.');
};
el('location').onchange = assets;
el('search').oninput = el('status').onchange = render;
el('refresh').onclick = () => run(el('refresh'),'Memuatkan tiket…',async () => {await refresh(); if (token) dialog.close();});
el('ticket').onsubmit = event => {
  event.preventDefault();
  run(event.submitter || el('ticket').querySelector('button'),'Menghantar tiket…',async () => {
    const data = Object.fromEntries(['location','category','asset','detail'].map(id => [id,el(id).value]));
    const id = await call('create',data);
    el('ticket').reset();
    await afterSave('Tiket berjaya dihantar','Nombor rujukan\n' + id);
  });
};
function boot() {
  start().catch(error => {
    const offline = error instanceof TypeError || error.name === 'TimeoutError';
    reset(!offline);
    if (offline) show('error','Sambungan gagal','Semak internet dan muat semula halaman.');
    else fail(error);
  });
}
window.addEventListener('pageshow',event => {
  if (event.persisted) {
    dialog.close();
    params.delete('code');
    params.delete('error');
    boot();
  }
});
boot();
