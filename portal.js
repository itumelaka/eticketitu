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
  SLA_TRIAGE:'Tetapkan prioriti dan klasifikasi alat ganti sebelum menyelesaikan tiket.',
  SLA_CONFIG:'Tetapan SLA tidak sah. Hubungi PIC ICT.',
  HOLIDAY_DATE:'Pilih tarikh cuti yang sah.',
  HOLIDAY_LIMIT:'Senarai cuti telah mencapai 500 tarikh.',
  ASSIGNEE:'Hanya juruteknik yang ditugaskan boleh menutup tiket ini.',
  PROOF:'Gambar pembaikan JPEG atau PNG yang sah diperlukan (maksimum 1 MB).',
  ASSIGN_RATE:'Tunggu 20 saat sebelum menukar juruteknik bagi tiket ini.',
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
  if (!response.ok || typeof reply?.ok !== 'boolean') throw Error('Respons pelayan tidak sah.');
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
  el('holidaySettings').hidden = true;
  el('holidaySettings').open = false;
  el('holidayForm').reset();
  el('holidayYear').replaceChildren();
  el('holidayList').replaceChildren();
  el('summary').replaceChildren();
  el('reportsLink').hidden = el('laporan').hidden = true;
  el('fromDay').value = el('toDay').value = '';
  el('report').hidden = el('queue').hidden = false;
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
  if (window.top !== window.self) { document.body.replaceChildren(); return; }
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
  const choices = view.assets.filter(r => !r[2] || r[2] === el('location').value);
  options('asset','Tiada aset dipilih',choices);
  el('assetField').hidden = !choices.length;
}
async function refresh(statusOnly = false) {
  const current = token;
  const data = await call('dashboard');
  tick();
  if (!current || current !== token) return;
  if (view && view.admin !== data.admin) statusOnly = false;
  view = data;
  renderHolidays();
  el('profile').textContent = data.name + (data.admin ? ' · Pentadbir ICT' : '');
  el('jump').textContent = el('title').textContent = data.admin ? 'Dashboard Admin ICT' : 'Tiket saya';
  el('filters').hidden = !data.admin;
  if (!statusOnly) {
    options('location','Pilih lokasi',data.locations.map(v => [v,v]));
    options('category','Pilih kategori',data.categories);
    assets();
  }
  el('lastSync').textContent = 'Status dikemas kini pada ' + new Date().toLocaleTimeString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'}) + ' MYT';
  el('counts').replaceChildren();
  if (data.admin) {
    for (const state of ['BAHARU','DALAM TINDAKAN','SELESAI']) {
      add(el('counts'),'span',state + ' · ' + data.tickets.filter(t => t.status === state).length);
    }
  }
  render();
  el('desk').hidden = el('logout').hidden = false;
  route();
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
  const tickets = view.admin ? [...view.tickets].sort((a,b) =>
    pendingDeadline(a)-pendingDeadline(b)) : view.tickets;
  for (const t of tickets) {
    if (view.admin && filter && filter !== t.status) continue;
    if (view.admin && ![t.id,t.reporter,t.email,t.location,t.category,t.detail,t.asset,t.assigned].join(' ').toLowerCase().includes(query)) continue;
    const card = add(list,'article','');
    card.dataset.status = t.status;
    add(card,'strong',t.status + ' · ' + t.location);
    add(card,'small',[t.reporter,t.category,t.asset].filter(Boolean).join(' · '));
    add(card,'p',t.detail);
    add(card,'small',t.id + ' · ' + t.date);
    if (t.slaDueAt) {
      const badge = add(card,'small','');
      badge.className = 'sla';
      badge.dataset.ticket = t.id;
      updateSlaBadge(badge,t);
    }
    if (Number.isFinite(t.kpkmResolutionDueAt) && t.kpkmResolutionDueAt > 0) {
      const state = SlaPolicy.outcome(t,'kpkmResolutionDueAt','resolvedAt',Date.now());
      const status = {met:'Selesai dalam sasaran',late:'Penyelesaian lewat',pending:'Menunggu penyelesaian',unknown:'Tidak dapat dinilai',excluded:'Dikecualikan'}[state];
      add(card,'small','SLA penyelesaian KPKM · '+status+' · Tarikh akhir '+new Date(t.kpkmResolutionDueAt).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})+' MYT');
    }
    if (t.priority) add(card,'small','Prioriti ITU · '+t.priority+' · '+({WITH_PARTS:'Dengan alat ganti',WITHOUT_PARTS:'Tanpa alat ganti',UNCLASSIFIED:'Belum diklasifikasikan'}[t.partsClass]||'Belum diklasifikasikan'));
    if (Number.isFinite(t.priorityResponseDueAt)&&t.priorityResponseDueAt>0) {
      const status=SlaPolicy.outcome(t,'priorityResponseDueAt','firstResponseAt',Date.now());
      add(card,'small','Respons ITU · '+({met:'Dalam sasaran',late:'Lewat',pending:'Menunggu',unknown:'N/A',excluded:'Dikecualikan'}[status]));
    }
    if (Number.isFinite(t.priorityResolutionDueAt)&&t.priorityResolutionDueAt>0) {
      const status=SlaPolicy.outcome(t,'priorityResolutionDueAt','resolvedAt',Date.now());
      add(card,'small','Penyelesaian ITU · '+({met:'Dalam sasaran',late:'Lewat',pending:'Menunggu',unknown:'N/A',excluded:'Dikecualikan'}[status])+' · Tarikh akhir '+new Date(t.priorityResolutionDueAt).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})+' MYT');
    }
    if (t.firstResponseNote) add(card,'p','Respons pertama — ' + t.firstResponseNote);
    if (t.resolution) add(card,'p','Penyelesaian — ' + t.resolution);
    if (!view.admin) continue;
    add(card,'small','Pelapor · ' + t.email);
    add(card,'small','Juruteknik · ' + techName(t.assigned));
    const log = add(card,'details','');
    add(log,'summary','Sejarah tindakan');
    for (const entry of t.history) add(log,'p',[entry.date,entry.status,entry.actor,entry.note].filter(Boolean).join(' · '));
    if (t.hasRepairProof) {
      const download = add(card,'button','Muat turun gambar pembaikan');
      download.onclick = () => run(download,'Memuat turun gambar…',async () => {
        const proof = await call('proof',{id:t.id});
        const bytes = Uint8Array.from(atob(proof.base64),letter => letter.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes],{type:proof.mime}));
        const link = document.createElement('a');
        link.href = url;
        link.download = t.id + (proof.mime === 'image/png' ? '.png' : '.jpg');
        link.click();
        setTimeout(() => URL.revokeObjectURL(url),60000);
        dialog.close();
      });
    }
    const next = {BAHARU:'DALAM TINDAKAN','DALAM TINDAKAN':'SELESAI'}[t.status];
    if (!next) continue;
    assignment(card,t);
    if (Number.isInteger(t.slaRevision)) triage(card,t);
    const done = next === 'SELESAI';
    if (done && !t.canClose) {
      add(card,'small',t.assigned ? 'Hanya juruteknik yang ditugaskan boleh menutup tiket.' : 'Tugaskan juruteknik sebelum menutup tiket.');
      continue;
    }
    if (done && Number.isInteger(t.slaRevision) && (!t.priority || !['WITH_PARTS','WITHOUT_PARTS'].includes(t.partsClass))) {
      add(card,'small','Tetapkan prioriti dan klasifikasi alat ganti dahulu sebelum menyelesaikan tiket.');
      continue;
    }
    let picture;
    if (done) {
      picture = add(add(card,'label','Gambar bukti pembaikan (wajib)'),'input','');
      picture.type = 'file';
      picture.accept = 'image/jpeg,image/png';
    }
    const label = add(card,'label',(done ? 'Catatan penyelesaian' : 'Catatan tindakan') + ' (dihantar kepada pelapor)');
    const note = add(label,'textarea','');
    note.maxLength = 800;
    const button = add(card,'button',done ? 'Selesaikan tiket' : 'Ambil tindakan');
    button.onclick = () => run(button,'Mengemas kini tiket…',async () => {
      if (note.value.trim().length < 5) throw Error('Masukkan catatan sekurang-kurangnya 5 aksara.');
      const proof = done ? await prepareProof(picture.files[0]) : undefined;
      await call('update',{id:t.id,expected:t.status,next,note:note.value,proof});
      await afterSave('Status dikemas kini.');
    });
  }
  if (!list.childElementCount) add(list,'p','Tiada tiket untuk dipaparkan.');
}
async function afterSave(title, body = '', mode = 'success') {
  show('busy',title,body + '\nMemuatkan senarai tiket…');
  try { if (token) await refresh(); }
  catch { if (token) body += '\nMuat semula senarai untuk semak rekod.'; }
  if (!token) body += '\nSesi tamat. Log masuk semula.';
  show(mode,title,body);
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
el('refresh').onclick = () => run(el('refresh'),'Memuatkan tiket…',async () => {await refresh(true); if (token) dialog.close();});
el('ticket').onsubmit = event => {
  event.preventDefault();
  run(event.submitter || el('ticket').querySelector('button'),'Menghantar tiket…',async () => {
    const data = Object.fromEntries(['location','category','asset','detail'].map(id => [id,el(id).value]));
    const id = await call('create',data);
    el('ticket').reset();
    await afterSave('Tiket berjaya dihantar','Nombor rujukan\n' + id);
  });
};
function techName(email) {
  return (view.technicians || []).find(t => t.email === email)?.name || email || 'Belum ditugaskan';
}
function triage(card,t) {
  const details=add(card,'details','');
  add(details,'summary','Tetapan SLA / triage');
  const priority=add(add(details,'label','Prioriti ITU'),'select','');
  for(const [label,value] of [['Pilih prioriti',''],['P1 — Kritikal','P1'],['P2 — Tinggi','P2'],['P3 — Normal','P3'],['P4 — Rendah','P4']]) priority.add(new Option(label,value));
  priority.value=t.priority||'';
  const parts=add(add(details,'label','Klasifikasi KPKM'),'select','');
  for(const [label,value] of [['Belum diklasifikasikan','UNCLASSIFIED'],['Tanpa alat ganti — 7 hari bekerja','WITHOUT_PARTS'],['Dengan alat ganti — 30 hari bekerja','WITH_PARTS']]) parts.add(new Option(label,value));
  parts.value=t.partsClass||'UNCLASSIFIED';
  const reason=add(add(details,'label','Alasan triage / perubahan'),'textarea','');reason.maxLength=500;
  const save=add(details,'button','Simpan triage SLA');
  save.onclick=()=>run(save,'Menyimpan triage…',async()=>{
    if(!priority.value||reason.value.trim().length<5)throw Error('Pilih prioriti dan isi alasan sekurang-kurangnya 5 aksara.');
    await call('slaTriage',{id:t.id,expected:t.status,revision:t.slaRevision,priority:priority.value,partsClass:parts.value,reason:reason.value});
    await afterSave('Triage SLA disimpan');
  });
}
function assignment(card,t) {
  if (!view.admin || !view.technicians?.length) return;
  const box = add(card,'div','');
  box.className = 'assign';
  const label = add(box,'label','Pilih ICT Technician');
  const select = add(label,'select','');
  select.add(new Option('Pilih juruteknik',''));
  for (const tech of view.technicians) {
    if (tech.email !== t.assigned) select.add(new Option(tech.name,tech.id));
  }
  const button = add(box,'button',t.assigned ? 'Tukar juruteknik' : 'Assign tugas');
  button.disabled = true;
  select.onchange = () => { button.disabled = !select.value; };
  button.onclick = () => {
    const tech = view.technicians.find(person => person.id === select.value);
    if (!tech || !confirm('Tugaskan tiket ' + t.id + ' kepada ' + tech.name + '?\\nE-mel dan makluman kumpulan Telegram akan dihantar.')) return;
    run(button,'Menetapkan juruteknik…',async () => {
      const result = await call('assign',{id:t.id,tech:tech.id,expected:t.status,previous:t.assigned || ''});
      const state = ok => ok ? 'dihantar' : 'gagal dihantar';
      await afterSave('Tugasan disimpan',tech.name + '\\nE-mel ' + state(result.email) + '\\nTelegram ' + state(result.telegram),result.email && result.telegram ? 'success' : 'error');
    });
  };
}
function route() {
  const admin = Boolean(view?.admin);
  const page = admin && location.hash === '#laporan' ? 'laporan' :
    location.hash === '#queue' ? 'queue' : 'report';
  el('reportsLink').hidden = !admin;
  el('laporan').hidden = page !== 'laporan';
  el('report').hidden = admin && page !== 'report';
  el('queue').hidden = admin && page !== 'queue';
  for (const link of el('tabs').querySelectorAll('a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'laporan') drawReport();
  else el('summary').replaceChildren();
}
window.addEventListener('hashchange',() => {
  route();
  if (view?.admin) el('tabs').scrollIntoView({block:'start'});
});
el('tabs').onclick = event => {
  if (!view?.admin) return;
  const link = event.target.closest('a');
  if (!link) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null,'',link.hash);
  route();
  el('tabs').scrollIntoView({block:'nearest'});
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

function dayLabel(iso) { return iso ? iso.split('-').reverse().join('/') : 'Tiada tarikh'; }
function tally(rows, key) {
  const counts = new Map();
  for (const row of rows) {
    const label = key(row) || 'Tiada maklumat';
    counts.set(label,(counts.get(label) || 0)+1);
  }
  return [...counts].sort((a,b) => b[1]-a[1]);
}
function chart(parent,title,counts) {
  const box = add(parent,'div','');
  box.className = 'plot';
  add(box,'h3',title);
  const max = Math.max(1,...counts.map(pair => pair[1]));
  for (const [name,n] of counts) {
    const line = add(box,'div','');
    add(line,'span',name);
    const bar = add(line,'progress','');
    bar.max = max;
    bar.value = n;
    bar.setAttribute('aria-label',name);
    add(line,'b',n);
  }
  if (!counts.length) add(box,'p','Tiada tiket.');
}
function drawReport() {
  const page = el('summary');
  page.replaceChildren();
  el('pdf').disabled = true;
  if (!view?.admin) return;
  const from = el('fromDay').value, to = el('toDay').value;
  if (from && to && from > to) {
    add(page,'p','Tarikh mula mesti sama atau lebih awal daripada tarikh akhir.');
    return;
  }
  const rows = view.tickets.filter(t => (!from && !to) || (t.day && (!from || t.day >= from) && (!to || t.day <= to)));
  const stats = ['BAHARU','DALAM TINDAKAN','SELESAI'].map(status => rows.filter(t => t.status === status).length);
  const percent = rows.length ? Math.round(100 * stats[2]/rows.length) : 0;
  const hero = add(page,'div','');
  hero.className = 'infoHero';
  const intro = add(hero,'div','');
  add(intro,'strong','eICT  /  INSTITUT TEKNOLOGI UNGGAS');
  add(intro,'h2','Laporan Tiket ICT');
  add(intro,'span',!from && !to ? 'Semua tarikh' : (from ? dayLabel(from) : 'Rekod terawal') + ' – ' + (to ? dayLabel(to) : 'Rekod terkini'));
  const ring = add(hero,'div','');
  ring.className = 'ring';
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('aria-hidden','true');
  let offset = 0;
  [100,...stats.map(n => rows.length ? n*100/rows.length : 0)].forEach((value,i) => {
    const circle = document.createElementNS(svg.namespaceURI,'circle');
    for (const [attr,val] of Object.entries({cx:50,cy:50,r:43,pathLength:100,fill:'none',stroke:['#315573','#ffca58','#65c9ff','#42e4bd'][i],'stroke-width':10,'stroke-dasharray':value+' 100','stroke-dashoffset':-offset})) circle.setAttribute(attr,val);
    svg.append(circle);
    if (i) offset += value;
  });
  ring.append(svg);
  add(ring,'b',rows.length ? percent+'%' : '–');
  add(ring,'span','Selesai');
  const totals = add(hero,'div','');
  totals.className = 'totals';
  ['Jumlah tiket','Baharu','Dalam tindakan','Selesai'].forEach((name,i) => {
    const cell = add(totals,'div','');
    add(cell,'b',[rows.length,...stats][i]);
    add(cell,'span',name);
  });
  const stamp = new Date().toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'});
  add(page,'small','Mengikut tarikh aduan  ·  Dijana ' + stamp + ' MYT');
  if ((from || to) && view.tickets.some(t=>!t.day)) add(page,'p','Rekod tanpa tarikh sah dikecualikan.');
  add(page,'h3','Pematuhan SLA KPKM / ITU');
  const now = Date.now();
  const sla = SlaPolicy.summary(view.tickets,{from,to,now});
  const rate = s => s.percent === null ? 'N/A' : s.percent.toFixed(2)+'% ('+s.met+'/'+s.eligible+')';
  add(page,'p','Respons pertama (2 jam operasi) · '+rate(sla));
  add(page,'small','Kohort tarikh akhir (MYT), termasuk tiket masih terbuka yang lewat; belum sampai deadline: '+sla.pending+' · Tidak dapat dinilai: '+sla.unknown+' · Dikecualikan: '+sla.excluded+' · Belum dijawab dan lewat: '+sla.openOverdue);
  if (view.tickets.some(t => Number.isFinite(t.kpkmResolutionDueAt) && t.kpkmResolutionDueAt>0)) {
    const resolution = SlaPolicy.summary(view.tickets,{dueKey:'kpkmResolutionDueAt',completedKey:'resolvedAt',from,to,now});
    add(page,'p','Penyelesaian KPKM (7 / 30 hari bekerja) · '+rate(resolution));
    add(page,'small','Belum sampai deadline: '+resolution.pending+' · Tidak dapat dinilai: '+resolution.unknown+' · Dikecualikan: '+resolution.excluded+' · Terbuka dan lewat: '+resolution.openOverdue);
  } else {
    add(page,'p','Penyelesaian KPKM (7 / 30 hari bekerja) · N/A — backend belum membekalkan deadline penyelesaian.');
  }
  for (const [label,dueKey,completedKey] of [['Respons prioriti ITU','priorityResponseDueAt','firstResponseAt'],['Penyelesaian prioriti ITU','priorityResolutionDueAt','resolvedAt']]) {
    const result=SlaPolicy.summary(view.tickets,{dueKey,completedKey,from,to,now});
    add(page,'p',label+' · '+rate(result)+' · Pending '+result.pending+' · N/A '+result.unknown+' · Terbuka lewat '+result.openOverdue);
  }
  const closed = rows.filter(t=>t.status==='SELESAI');
  const proofCount = closed.filter(t=>t.hasRepairProof===true).length;
  add(page,'p','Bukti gambar direkod (tiket selesai dalam senarai tarikh aduan) · '+(closed.length ? (100*proofCount/closed.length).toFixed(2)+'% ('+proofCount+'/'+closed.length+')' : 'N/A'));
  const plots = add(page,'div','');
  plots.className = 'plots';
  chart(plots,'Tiket mengikut kategori',tally(rows,t=>t.category));
  chart(plots,'Tiket belum selesai mengikut juruteknik',tally(rows.filter(t=>t.status!=='SELESAI'),t=>techName(t.assigned)));
  add(page,'h3','Senarai tiket');
  const table = add(page,'table','');
  const header = add(add(table,'thead',''),'tr','');
  for (const title of ['Tarikh / Tiket / Pelapor','Lokasi / Kategori','Juruteknik','Status']) add(header,'th',title);
  const body = add(table,'tbody','');
  for (const t of rows) {
    const line = add(body,'tr','');
    const first = add(line,'td',dayLabel(t.day));
    add(first,'small',t.id);
    add(first,'strong',t.reporter || 'Nama tidak direkodkan');
    const place = add(line,'td',t.location);
    add(place,'small',t.category);
    add(line,'td',techName(t.assigned));
    const status = add(line,'td',t.status);
    if (t.slaDueAt) add(status,'small',slaStatus(t)[1]);
  }
  if (!rows.length) add(page,'p','Tiada tiket bagi tempoh ini.');
  el('pdf').disabled = false;
}
el('fromDay').onchange = el('toDay').onchange = drawReport;
el('resetDates').onclick = () => { el('fromDay').value = el('toDay').value = ''; drawReport(); };
el('reloadReport').onclick = () => run(el('reloadReport'),'Memuatkan laporan…',async () => {
  await refresh(true);
  if (token) dialog.close();
});
el('pdf').onclick = () => { if (view?.admin && Date.now() < expiresAt) window.print(); };

function pendingDeadline(t) {
  return !t.firstResponseAt && t.status !== 'SELESAI' && t.slaDueAt ? t.slaDueAt : Infinity;
}
function slaStatus(t, now = Date.now()) {
  if (t.firstResponseAt) return t.firstResponseAt <= t.slaDueAt
    ? ['met','Respons dalam SLA'] : ['late','Respons lewat'];
  if (t.status === 'SELESAI') return ['unknown','Respons pertama tiada dalam rekod'];
  if (now > t.slaDueAt) return ['late','Belum dijawab · lewat'];
  if (t.slaDueAt - now <= 30*60*1000) return ['soon','Hampir tamat SLA'];
  return ['pending','Menunggu respons'];
}
function updateSlaBadge(badge,t) {
  const [state,label] = slaStatus(t);
  const stamp = new Date(t.firstResponseAt || t.slaDueAt).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'});
  badge.dataset.sla = state;
  badge.textContent = label + (state === 'unknown' ? '' :
    ' · ' + (t.firstResponseAt ? 'Dijawab ' : 'Tarikh akhir ') + stamp + ' MYT');
}
setInterval(() => {
  if (!view) return;
  const byId = new Map(view.tickets.map(ticket => [ticket.id,ticket]));
  for (const badge of el('tickets').querySelectorAll('[data-ticket]')) {
    const ticket = byId.get(badge.dataset.ticket);
    if (ticket) updateSlaBadge(badge,ticket);
  }
},30000);
async function prepareProof(file) {
  if (!file || !['image/jpeg','image/png'].includes(file.type)) throw Error(errors.PROOF);
  let image = file;
  if (file.size > 1048576) {
    const bitmap = await createImageBitmap(file).catch(() => { throw Error(errors.PROOF); });
    const canvas = document.createElement('canvas');
    const scale = Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    const ctx = canvas.getContext('2d',{alpha:false});
    try {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    } finally { bitmap.close(); }
    image = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',0.76));
  }
  if (!image || image.size > 1048576) throw Error(errors.PROOF);
  const base64 = await new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(Error('Gambar tidak dapat dibaca.'));
    reader.readAsDataURL(image);
  });
  return {mime:image.type,base64};
}

function renderHolidays() {
  const enabled = Boolean(view?.admin && Array.isArray(view.holidays));
  el('holidaySettings').hidden = !enabled;
  if (!enabled) {
    el('holidaySettings').open = false;
    el('holidayYear').replaceChildren();
    el('holidayList').replaceChildren();
    return;
  }
  const currentYear = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',year:'numeric'}).format(new Date());
  const years = [...new Set([currentYear,...view.holidays.map(date => date.slice(0,4))])].sort().reverse();
  const selected = el('holidayYear').value || currentYear;
  el('holidayYear').replaceChildren(...years.map(year => new Option(year,year)));
  el('holidayYear').value = years.includes(selected) ? selected : currentYear;
  renderHolidayDates();
}
function renderHolidayDates() {
  const list = el('holidayList');
  list.replaceChildren();
  if (!view?.admin || !Array.isArray(view.holidays)) return;
  const dates = view.holidays.filter(date => date.slice(0,4) === el('holidayYear').value);
  if (!dates.length) add(list,'li','Tiada tarikh cuti bagi tahun ini.');
  for (const date of dates) {
    const row = add(list,'li','');
    add(row,'span',dayLabel(date));
    const button = add(row,'button','Buang');
    button.type = 'button';
    button.setAttribute('aria-label','Buang cuti ' + dayLabel(date));
    button.onclick = () => {
      if (confirm('Buang ' + dayLabel(date) + ' daripada senarai cuti SLA?')) saveHoliday(button,'remove',date);
    };
  }
}
function saveHoliday(button,operation,date) {
  if (!view?.admin) return;
  run(button,'Menyimpan tetapan cuti…',async () => {
    const dates = await call('holiday',{operation,date});
    view.holidays = dates;
    renderHolidays();
    if (operation === 'add') {
      el('holidayDate').value = '';
      el('holidayYear').value = date.slice(0,4);
      renderHolidayDates();
    }
    let body = dayLabel(date);
    try { await refresh(true); }
    catch { body += '\nMuat semula status untuk menyemak kiraan SLA terkini.'; }
    if (token) show('success','Tetapan cuti disimpan',body);
  });
}
el('holidayYear').onchange = renderHolidayDates;
el('holidayForm').onsubmit = event => {
  event.preventDefault();
  const date = el('holidayDate').value;
  if (view?.holidays?.includes(date)) {
    show('error','Tarikh sudah disenaraikan',dayLabel(date));
    return;
  }
  saveHoliday(el('addHoliday'),'add',date);
};
