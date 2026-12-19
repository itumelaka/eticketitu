const DB = '__STAGING_SHEET_ID__';
const STATES = ['BAHARU', 'DALAM TINDAKAN', 'SELESAI'];
const CLIENT_ID = '__STAGING_CLIENT_ID__';
const CALLBACK = 'https://itumelaka.github.io/eticketitu/';
function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return json_({service:'eICT ITU',version:'6.7.0'});
}
function doPost(e) {
  try {
    if (!e.postData || e.postData.length > 1450000 || !/^text\/plain(?:;|$)/i.test(e.postData.type)) throw Error('REQUEST');
    const request = JSON.parse(e.postData.contents);
    if (!request || typeof request !== 'object' || Array.isArray(request) || typeof request.action !== 'string') throw Error('REQUEST');
    const {action, token, data} = request;
    if (e.postData.length > 16000 && !(action === 'update' && data?.next === STATES[2])) throw Error('REQUEST');
    let result;
    if (action === 'login') {
      result = completeGoogle_(data);
    } else {
      if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw Error('SESSION');
      switch (action) {
        case 'holiday': result = changeHoliday_(token,data); break;
        case 'dashboard': result = dashboard(token); break;
        case 'slaTriage': result = slaTriage_(token,data); break;
        case 'assign': result = assignTicket_(token, data); break;
        case 'create': result = createTicket(token, data); break;
        case 'update': updateTicket(token, data.id, data.expected, data.next, data.note, data.proof); break;
        case 'proof': result = repairProof_(token, data?.id); break;
        case 'logout': signOut(token); break;
        default: throw Error('REQUEST');
      }
    }
    return json_({ok:true,result});
  } catch (error) {
    const allowed = ['SLA_TRIAGE','SLA_CONFIG','HOLIDAY_DATE','HOLIDAY_LIMIT','PROOF','ASSIGNEE','ASSIGN_RATE','REQUEST','ACCOUNT','SESSION','CLAIMS','CODE','RATE','CONFLICT','INPUT','FORBIDDEN'];
    return json_({ok:false,error:allowed.includes(error.message) ? error.message : 'SERVER'});
  }
}
function completeGoogle_(params) {
  if (!params || typeof params.verifier !== 'string' || typeof params.nonce !== 'string' || typeof params.code !== 'string' || !params.code || params.code.length > 2048 ||
      !/^[a-f0-9]{64}$/.test(params.verifier) || !/^[a-f0-9]{64}$/.test(params.nonce)) throw Error('REQUEST');
  const cache = CacheService.getScriptCache();
  const attempt = 'login:' + hash_(params.code);
  locked_(() => {
    if (cache.get(attempt)) throw Error('CODE');
    cache.put(attempt, '1', 600);
  });
  const secret = value_(PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_SECRET'));
  if (!secret) throw Error('CONFIG');
  const response = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post', followRedirects: false, muteHttpExceptions: true,
    payload: { code: params.code, client_id: CLIENT_ID, client_secret: secret, redirect_uri: CALLBACK, code_verifier: params.verifier, grant_type: 'authorization_code' }
  });
  const result = JSON.parse(response.getContentText());
  if (result.error === 'invalid_client') throw Error('CLIENT');
  if (result.error === 'invalid_grant') throw Error('CODE');
  if (response.getResponseCode() !== 200 || !result.id_token) throw Error('EXCHANGE');
  // Only decode a token obtained directly over HTTPS from the Google token endpoint.
  const data = result.id_token.split('.')[1];
  const padded = data + '='.repeat((4 - data.length % 4) % 4);
  const claims = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(padded)).getDataAsString());
  if (!['https://accounts.google.com','accounts.google.com'].includes(claims.iss) || claims.aud !== CLIENT_ID ||
      !claims.sub || claims.nonce !== params.nonce || !(claims.exp > Date.now()/1000) || claims.email_verified !== true) throw Error('CLAIMS');
  const email = value_(claims.email).toLowerCase();
  if (!(email.endsWith('@gmail.com') || (email.endsWith('@dvs.gov.my') && claims.hd === 'dvs.gov.my')) || !identity_(email)) throw Error('ACCOUNT');
  const token = random_();
  cache.put('eict-v6:' + hash_(token), email, 1800);
  return token;
}
function sheet_(name) { return SpreadsheetApp.openById(DB).getSheetByName(name); }
function rows_(name) {
  const sheet = sheet_(name);
  const count = sheet.getLastRow() - 1;
  return count > 0 ? sheet.getRange(2, 1, count, sheet.getLastColumn()).getDisplayValues() : [];
}
function value_(value) { return String(value || '').trim(); }
function enabled_(value) { return /^(true|ya|yes|1|aktif)$/i.test(value_(value)); }
function hash_(value) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value));
}
function random_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function locked_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return callback(); } finally { lock.releaseLock(); }
}
function gmailKey_(address) {
  const email = value_(address).toLowerCase();
  // Dots are interchangeable only on consumer Gmail accounts.
  return /^[a-z0-9]+(?:\.[a-z0-9]+)*@gmail\.com$/.test(email)
    ? email.split('@')[0].replace(/\./g, '') + '@gmail.com' : email;
}
function resolveIdentity_(email, staffRows, adminRows) {
  if (!email) return null;
  const staff = staffRows.filter(row => value_(row[1]) && value_(row[5]).toLowerCase() === email);
  if (staff.length > 1) return null;
  const key = gmailKey_(email);
  const admins = adminRows.filter(row => value_(row[1]) && gmailKey_(row[3]) === key);
  const record = admins.length === 1 && enabled_(admins[0][5]) ? admins[0] : null;
  const role = record ? value_(record[4]).toUpperCase() : '';
  const superAdmin = role === 'SUPERADMIN';
  if (!staff.length && !superAdmin) return null;
  const person = staff[0] || record;
  const admin = superAdmin || (role === 'ADMIN' && value_(record[3]).toLowerCase() === email);
  return {email, id:person[1], name:person[2], admin};
}
function identity_(email) {
  return resolveIdentity_(email, rows_('STAFF'), rows_('ADMIN'));
}
function session_(token) {
  const email = /^[a-f0-9]{64}$/.test(value_(token)) && CacheService.getScriptCache().get('eict-v6:' + hash_(token));
  const user = email && identity_(email);
  if (!user) throw Error('SESSION');
  return user;
}
function signOut(token) {
  if (/^[a-f0-9]{64}$/.test(value_(token))) CacheService.getScriptCache().remove('eict-v6:' + hash_(token));
}
function options_() {
  const locations = rows_('LOKASI').map(row => row[1]).filter(Boolean);
  const categories = rows_('KATEGORI').filter(row => row[1] && row[2] && enabled_(row[3])).map(row => [row[1], row[2]]);
  const assets = rows_('ASET').filter(row => row[1] && row[2]).map(row => [row[1], row[2], row[8]]);
  return { locations, categories, assets };
}
function dashboard(token) {
  const user = session_(token);
  const technicians = user.admin ? technicians_() : [];
  const history = new Map();
  const responses = new Map();
  const log = sheet_('SEJARAH_TIKET');
  const logged = log.getLastRow()-1;
  if (logged > 0) {
    for (const [id, date, action, previous, next,, note] of log.getRange(2,3,logged,7).getValues()) {
      if (action !== 'STATUS' || previous !== STATES[0] || next !== STATES[1] ||
          !(date instanceof Date) || !Number.isFinite(date.getTime()) || value_(note).length < 5) continue;
      const current = responses.get(id);
      if (!current || date.getTime() < current.at) responses.set(id,{at:date.getTime(),note:value_(note)});
    }
  }
  const holidays = new Set(holidayDates_(PropertiesService.getScriptProperties()));
  for (const row of rows_('SEJARAH_TIKET')) {
    if (!history.has(row[2])) history.set(row[2], []);
    history.get(row[2]).push({ date: row[3], status: row[6], note: row[8], actor: row[7] });
  }
  const options = options_();
  const labels = new Map(options.categories);
  const sheet = sheet_('TIKET');
  const count = sheet.getLastRow()-1;
  const dates = new Map(), resolvedDates = new Map(), slaMeta = slaRows_();
  if (count > 0) {
    for (const r of sheet.getRange(2,1,count,18).getValues()) {
      const id=r[1],date=r[3];
      if (date instanceof Date && Number.isFinite(date.getTime())) dates.set(id,date);
      if (r[17] instanceof Date && Number.isFinite(r[17].getTime())) resolvedDates.set(id,r[17]);
    }
  }
  const tickets = rows_('TIKET').filter(row => row[1] && (user.admin || value_(row[7]).toLowerCase() === user.email)).reverse()
    .map(row => {
      const created = dates.get(row[1]);
      const candidate = responses.get(row[1]);
      const first = created && candidate && candidate.at >= created.getTime() ? candidate : null;
      return {...slaView_(created,resolvedDates.get(row[1]),row[13],slaMeta.get(row[1]),[...holidays]),
        canClose:user.admin && Boolean(row[15]) && gmailKey_(row[15]) === gmailKey_(user.email),
        hasRepairProof:user.admin && row[13] === STATES[2] && row[14] === 'PROOF:' + row[1],
        firstResponseAt:first ? first.at : null, firstResponseNote:first ? first.note : '', id: row[1], location: row[8], detail: row[11], status: row[13], date: row[3], day: user.admin && created ? Utilities.formatDate(created,'Asia/Kuala_Lumpur','yyyy-MM-dd') : '', reporter: user.admin ? row[5] : '', category: labels.get(row[10]) || row[10], asset: row[9],
      email: user.admin ? row[7] : '', assigned: user.admin ? row[15] : '',
      history: user.admin ? history.get(row[1]) || [] : [],
      resolution: (history.get(row[1]) || []).filter(item => item.status === STATES[2]).map(item => item.note).join(' ') };
    });
  return { ...options, ...(user.admin ? {holidays:[...holidays]} : {}), tickets, technicians, name: user.name, admin: user.admin };
}
function literal_(text) { return /^[=+@-]/.test(text) ? "'" + text : text; }
function ticketMail_(id, status, location, note, when) {
  const titles = {
    'BAHARU': 'Aduan anda telah diterima',
    'DALAM TINDAKAN': 'Pasukan ICT sedang mengurus aduan anda',
    'SELESAI': 'Aduan anda telah selesai'
  };
  const time = Utilities.formatDate(when, 'Asia/Kuala_Lumpur', 'dd/MM/yyyy HH:mm');
  const lines = [
    'Salam sejahtera,', '', titles[status] + '.', '',
    'Nombor tiket: ' + id, 'Status: ' + status,
    'Lokasi: ' + location, 'Dikemas kini: ' + time + ' MYT'
  ];
  if (note) lines.push('', status === 'SELESAI' ? 'Penyelesaian' : 'Makluman daripada pentadbir ICT', note);
  lines.push('', 'Semak tiket dengan akaun Google yang digunakan semasa membuat aduan.',
    'https://itumelaka.github.io/eticketitu/', '', 'Meja Bantuan ICT', 'Institut Teknologi Unggas');
  return { name: 'eICT ITU Helpdesk', subject: '[eICT ITU] ' + titles[status] + ' — ' + id, body: lines.join('\n') };
}
function notifyReporter_(email, id, status, location, note, when) {
  try {
    const to = value_(email).toLowerCase();
    if (!/^[a-z0-9._%+\-]+@(gmail\.com|dvs\.gov\.my)$/.test(to)) throw Error('Invalid recipient');
    MailApp.sendEmail({to, ...ticketMail_(id, status, location, note, when)});
    console.info('Email sent ' + id + ' ' + status);
  } catch (error) {
    console.warn('Email delivery failed ' + id + ' ' + status);
  }
}
function telegram_(method, payload) {
  const token = value_(PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN'));
  if (!token) throw Error('TG_MISSING');
  try {
    const response = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
      method: 'post', contentType: 'application/json', payload: JSON.stringify(payload),
      muteHttpExceptions: true, followRedirects: false
    });
    const data = JSON.parse(response.getContentText());
    if (data.ok) return data.result;
  } catch (error) { /* Avoid logging URLs containing credentials. */ }
  throw Error('TG_REQUEST_FAILED');
}
function notifyGroup_(id, status, location, category) {
  try {
    const chatId = PropertiesService.getScriptProperties().getProperty('TELEGRAM_CHAT_ID');
    if (!/^-[0-9]+$/.test(chatId)) throw Error('TG_GROUP_MISSING');
    const lines = ['eICT ITU Helpdesk · ' + status, id, location, category,
      Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'dd/MM/yyyy HH:mm') + ' MYT'];
    telegram_('sendMessage', {chat_id: chatId, text: lines.filter(Boolean).join('\n'), protect_content: true,
      reply_markup: {inline_keyboard: [[{text:'Buka portal eICT ITU', url:'https://itumelaka.github.io/eticketitu/'}]]}});
  } catch (error) {
    console.warn('Telegram delivery failed for ' + id + ' ' + status);
    return false;
  }
  return true;
}
function createTicket(token, payload) {
  const user = session_(token);
  if (!payload || !['detail','location','category','asset'].every(k => typeof payload[k] === 'string')) throw Error('INPUT');
  const location = value_(payload.location), category = value_(payload.category), asset = value_(payload.asset), detail = value_(payload.detail);
  const options = options_();
  if (!options.locations.includes(location) || !options.categories.some(row => row[0] === category) ||
      (asset && !options.assets.some(row => row[0] === asset && (!row[2] || row[2] === location))) || detail.length < 8 || detail.length > 1500) {
    throw Error('INPUT');
  }
  const created = locked_(() => {
    const cache = CacheService.getScriptCache(), limit = 'ticket:' + hash_(user.email);
    if (cache.get(limit)) throw Error('RATE');
    const sheet = sheet_('TIKET'), number = sheet.getLastRow(), id = nextTicketId_(sheet), now = new Date();
    sheet.appendRow([number, id, '', now, literal_(user.id), literal_(user.name), '', literal_(user.email), literal_(location), literal_(asset), literal_(category), literal_(detail), '', STATES[0], '', '', now, '']);
    history_(id, 'CIPTA', '', STATES[0], user.email, '');
    cache.put(limit, '1', 20);
    SpreadsheetApp.flush();
    return { id, now };
  });
  const ticketId = created.id;
  notifyReporter_(user.email, ticketId, STATES[0], location, '', created.now);
  notifyGroup_(ticketId, STATES[0], location, new Map(options.categories).get(category));
  return ticketId;
}
function history_(id, action, previous, next, email, note) {
  const sheet = sheet_('SEJARAH_TIKET');
  sheet.appendRow([sheet.getLastRow(), Utilities.getUuid(), literal_(id), new Date(), action, literal_(previous), next, literal_(email), literal_(note)]);
}
function updateTicket(token, id, expected, next, input, proof) {
  const user = session_(token);
  if (!user.admin) throw Error('FORBIDDEN');
  if (typeof input !== 'string' || typeof id !== 'string' || !id) throw Error('INPUT');
  const note = value_(input);
  if (note.length > 800 || note.length < 5) throw Error('INPUT');
  const change = locked_(() => {
    const tickets = rows_('TIKET');
    const index = tickets.findIndex(row => row[1] === id);
    if (index < 0 || tickets.filter(r => r[1] === id).length !== 1) throw Error('INPUT');
    const sheet = sheet_('TIKET'), row = index + 2;
    const existing = sheet.getRange(row, 14, 1, 5).getValues()[0];
    if (!STATES.includes(next) || existing[0] !== expected || !STATES.includes(expected) || STATES[STATES.indexOf(expected) + 1] !== next) throw Error('CONFLICT');
    const closing = next === STATES[2];
    if (closing) {
      if (!existing[2] || gmailKey_(existing[2]) !== gmailKey_(user.email)) throw Error('ASSIGNEE');
      validateProof_(proof);
      const triage=slaRows_().get(id);
      if(!triage||!SlaPolicy.targetFor(triage.values[1])||!SlaPolicy.kpkmResolutionMinutes(triage.values[2])) throw Error('SLA_TRIAGE');
      saveProof_(id,proof);
      slaFreeze_(id,sheet.getRange(row,4).getValue(),new Date());
    }
    const now = new Date();
    sheet.getRange(row, 14, 1, 5).setValues([[next, closing ? 'PROOF:' + id : existing[1], existing[2] || literal_(user.email), now, next === STATES[2] ? now : '']]);
    history_(id, 'STATUS', expected, next, user.email, note);
    SpreadsheetApp.flush();
    return { email: tickets[index][7], location: tickets[index][8], now };
  });
  notifyReporter_(change.email, id, next, change.location, note, change.now);
  notifyGroup_(id, next, change.location);
}

// Only these approved, active Super Admin records can receive assignments.
function technicians_() {
  const rows = rows_('ADMIN');
  return rows.filter(row => {
    const id = value_(row[1]), address = value_(row[3]).toLowerCase();
    return ['ADM-001','ADM-002','ADM-003'].includes(id) && enabled_(row[5]) &&
      value_(row[4]).toUpperCase() === 'SUPERADMIN' && value_(row[2]) &&
      /^[a-z0-9._%+\-]+@(gmail\.com|dvs\.gov\.my)$/.test(address) &&
      rows.filter(r => value_(r[1]) === id).length === 1 &&
      rows.filter(r => gmailKey_(r[3]) === gmailKey_(address)).length === 1;
  }).map(row => ({id:value_(row[1]),name:value_(row[2]),email:value_(row[3]).toLowerCase()}));
}
function assignTicket_(token, data) {
  if (!data || !['id','tech','expected','previous'].every(k => typeof data[k] === 'string' && data[k].length <= 160)) throw Error('INPUT');
  const change = locked_(() => {
    const user = session_(token);
    if (!user.admin) throw Error('FORBIDDEN');
    const tech = technicians_().find(t => t.id === data.tech);
    if (!tech) throw Error('INPUT');
    const tickets = rows_('TIKET');
    const index = tickets.findIndex(r => r[1] === data.id);
    if (index < 0 || tickets.filter(r => r[1] === data.id).length !== 1) throw Error('INPUT');
    const row = tickets[index];
    if (![STATES[0],STATES[1]].includes(row[13]) || row[13] !== data.expected ||
        value_(row[15]) !== data.previous || (data.previous && gmailKey_(data.previous) === gmailKey_(tech.email))) throw Error('CONFLICT');
    const cache = CacheService.getScriptCache(), key = 'assign:' + hash_(data.id);
    if (cache.get(key)) throw Error('ASSIGN_RATE');
    sheet_('TIKET').getRange(index+2,16,1,2).setValues([[literal_(tech.email),new Date()]]);
    history_(data.id,'ASSIGN',row[13],row[13],user.email,'Ditugaskan kepada ' + tech.name);
    SpreadsheetApp.flush();
    cache.put(key,'1',20);
    return {tech,location:row[8],category:row[10]};
  });
  const {tech,location,category} = change;
  let email = false;
  try {
    MailApp.sendEmail({to:tech.email,subject:'[eICT ITU] Tugasan tiket ' + data.id,
      body:['Salam ' + tech.name + ',', '', 'Tiket ini telah ditugaskan kepada anda.', data.id,
        'Lokasi: ' + location, 'Kategori: ' + category, '', 'Log masuk untuk semak butiran dan ambil tindakan.', CALLBACK].join('\n')});
    email = true;
  } catch (error) { console.warn('Assignment email failed for ' + data.id); }
  const telegram = notifyGroup_(data.id,'TUGASAN ICT',location,'Juruteknik: ' + tech.name);
  return {email,telegram};
}

// Called while createTicket holds the script lock.
function nextTicketId_(sheet) {
  const props = PropertiesService.getScriptProperties();
  const key = 'EICT_TROUBLE_SEQUENCE';
  let high = Number(props.getProperty(key) || 0);
  if (!Number.isSafeInteger(high) || high < 0) throw Error('CONFIG');
  const count = sheet.getLastRow()-1;
  if (count > 0) {
    for (const [raw] of sheet.getRange(2,2,count,1).getDisplayValues()) {
      const match = /^ICT-TROUBLE-(\d+)$/.exec(value_(raw));
      if (match) high = Math.max(high,Number(match[1]));
    }
  }
  if (!Number.isSafeInteger(high+1)) throw Error('CONFIG');
  props.setProperty(key,String(high+1));
  return 'ICT-TROUBLE-' + String(high+1).padStart(4,'0');
}

// SLA uses Malaysia time (UTC+8). Optional SLA_HOLIDAYS contains comma-separated YYYY-MM-DD dates.
function responseDeadline_(createdAt, holidays) {
  const minute = 60000;
  const day = 1440 * minute;
  const offset = 480 * minute;
  let local = createdAt + offset;
  let remaining = 120 * minute;
  while (remaining > 0) {
    const midnight = Math.floor(local / day) * day;
    const date = new Date(midnight);
    const weekday = date.getUTCDay();
    if (weekday >= 1 && weekday <= 5 && !holidays.has(date.toISOString().slice(0,10))) {
      const start = Math.max(local, midnight + 480 * minute);
      const end = midnight + 1020 * minute;
      if (start < end) {
        if (remaining <= end - start) return start + remaining - offset;
        remaining -= end - start;
      }
    }
    local = midnight + day;
  }
}

function validateProof_(proof) {
  if (!proof || !['image/jpeg','image/png'].includes(proof.mime) || typeof proof.base64 !== 'string' ||
      proof.base64.length > 1398104 || !/^[A-Za-z0-9+/]+={0,2}$/.test(proof.base64) || proof.base64.length % 4) throw Error('PROOF');
  const bytes = Utilities.base64Decode(proof.base64.slice(0,12)).map(n => n & 255);
  const signature = proof.mime === 'image/jpeg' ? [255,216,255] : [137,80,78,71,13,10,26,10];
  if (!signature.every((n,i) => n === bytes[i]) || proof.base64.length * 3 / 4 - (proof.base64.match(/=+$/)?.[0].length || 0) > 1048576) throw Error('PROOF');
}
function saveProof_(id, proof) {
  const db = SpreadsheetApp.openById(DB);
  const name = 'BUKTI_PEMBAIKAN';
  let sheet = db.getSheetByName(name);
  if (!sheet) {
    sheet = db.insertSheet(name);
    sheet.appendRow(['TICKET_ID','MIME','BAHAGIAN BASE64']);
  }
  const parts = proof.base64.match(/.{1,45000}/g).map(literal_);
  const data = [literal_(id),proof.mime,...parts];
  if (data.length > sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(),data.length-sheet.getMaxColumns());
  const existing = sheet.getRange('A:A').createTextFinder(id).matchEntireCell(true).findNext();
  const row = existing ? existing.getRow() : sheet.getLastRow()+1;
  if (existing) sheet.getRange(row,1,1,sheet.getLastColumn()).clearContent();
  sheet.getRange(row,1,1,data.length).setValues([data]);
  SpreadsheetApp.flush();
}
function repairProof_(token, id) {
  if (!session_(token).admin) throw Error('FORBIDDEN');
  if (typeof id !== 'string' || !id || id.length > 160) throw Error('INPUT');
  const ticket = rows_('TIKET').find(row => row[1] === id && row[13] === STATES[2] && row[14] === 'PROOF:' + id);
  if (!ticket) throw Error('PROOF');
  const sheet = sheet_('BUKTI_PEMBAIKAN');
  const match = sheet && sheet.getRange('A:A').createTextFinder(id).matchEntireCell(true).findNext();
  if (!match) throw Error('PROOF');
  const [,mime,...parts] = sheet.getRange(match.getRow(),1,1,sheet.getLastColumn()).getDisplayValues()[0];
  return {mime,base64:parts.join('')};
}

function holidayDates_(properties) {
  return [...new Set(value_(properties.getProperty('SLA_HOLIDAYS')).split(',')
    .map(date => date.trim()).filter(validHolidayDate_))].sort();
}
function validHolidayDate_(date) {
  if (typeof date !== 'string' || !/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(date)) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === date;
}
function changeHoliday_(token, data) {
  return locked_(() => {
    const user = session_(token);
    if (!user.admin) throw Error('FORBIDDEN');
    if (!data || !['add','remove'].includes(data.operation) || !validHolidayDate_(data.date)) throw Error('HOLIDAY_DATE');
    const properties = PropertiesService.getScriptProperties();
    const dates = new Set(holidayDates_(properties));
    const had = dates.has(data.date);
    if (data.operation === 'add') dates.add(data.date);
    else dates.delete(data.date);
    const result = [...dates].sort();
    if (result.length > 500) throw Error('HOLIDAY_LIMIT');
    if (had !== dates.has(data.date)) {
      properties.setProperty('SLA_HOLIDAYS',result.join(','));
      console.info(JSON.stringify({action:'SLA_HOLIDAY',date:data.date,operation:data.operation,actor:user.email}));
    }
    return result;
  });
}

/* eTicket ICT — pure, dependency-free KPKM/ITU SLA rules. No access or mutation. */
'use strict';
var SlaPolicy = (() => {
  const MIN = 60000, DAY = 86400000, MYT = 8 * 60 * MIN;
  const RESPONSE_BASELINE = 120;
  const TARGETS = Object.freeze({P1: Object.freeze([30,240]), P2: Object.freeze([60,540]), P3: Object.freeze([120,1620]), P4: Object.freeze([120,2700])});
  const finite = n => typeof n === 'number' && Number.isFinite(n) && n > 0;
  function dayKey(ms) { return new Date(ms + MYT).toISOString().slice(0,10); }
  function dayStart(ms) { return Math.floor((ms + MYT) / DAY) * DAY - MYT; }
  function validDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const n = Date.parse(s+'T00:00:00Z');
    return Number.isFinite(n) && new Date(n).toISOString().slice(0,10) === s;
  }
  function calendar(holidays) {
    if (!Array.isArray(holidays) || !holidays.every(validDate)) throw new TypeError('Invalid holiday calendar');
    return new Set(holidays);
  }
  function slot(day, holidays) {
    const weekday = new Date(day + MYT).getUTCDay();
    return weekday > 0 && weekday < 6 && !holidays.has(dayKey(day)) ? [day+8*60*MIN, day+17*60*MIN] : null;
  }
  function checkRange(start,end) {
    if (!finite(start) || !finite(end) || end < start || end-start > DAY*3660) throw new RangeError('Invalid SLA time range');
  }
  function businessMinutes(start,end,days) {
    checkRange(start,end);
    const holidays = calendar(days);
    let elapsed = 0;
    for (let day=dayStart(start); day <= end; day+=DAY) {
      const s=slot(day,holidays);
      if (s) elapsed+=Math.max(0,Math.min(end,s[1])-Math.max(start,s[0]));
    }
    return elapsed/MIN;
  }
  function deadline(start,minutes,days) {
    if (!finite(start) || !Number.isFinite(minutes) || minutes<0 || minutes>540*3660) throw new RangeError('Invalid SLA target');
    const holidays=calendar(days);
    if (minutes===0) return start;
    let remaining=minutes*MIN;
    for (let day=dayStart(start),i=0; i<3660; day+=DAY,i++) {
      const s=slot(day,holidays);
      if (!s) continue;
      const begin=Math.max(start,s[0]), available=Math.max(0,s[1]-begin);
      if (available===0) continue;
      if (remaining<=available) return begin+remaining;
      remaining-=available;
    }
    throw new RangeError('SLA target outside supported calendar');
  }
  // Resolution needs explicit server-authorised classification, not inference from category or free text.
  function kpkmResolutionMinutes(parts) {
    if (parts === 'WITHOUT_PARTS') return 7*540;
    if (parts === 'WITH_PARTS') return 30*540;
    return null;
  }
  function targetFor(priority) { return Object.prototype.hasOwnProperty.call(TARGETS,priority) ? TARGETS[priority] : null; }
  function outcome(ticket, dueKey, completedKey, now) {
    const due=ticket[dueKey], completed=ticket[completedKey];
    if (!finite(due)) return 'unknown';
    if (['DIBATALKAN','DUPLICATE'].includes(ticket.status)) return 'excluded';
    if (completed != null && completed !== '' && completed !== 0) {
      if (!finite(completed) || completed > now) return 'unknown';
      return completed<=due ? 'met':'late';
    }
    if (['SELESAI','DITUTUP'].includes(ticket.status)) return 'unknown';
    return now>due ? 'late':'pending';
  }
  // Cohort: server-supplied deadline in MYT, not ticket creation date.
  function summary(rows,{dueKey='slaDueAt',completedKey='firstResponseAt',from='',to='',now=Date.now()}={}) {
    if (!finite(now) || (from&&!validDate(from)) || (to&&!validDate(to)) || (from&&to&&from>to)) throw new RangeError('Invalid report date');
    const result={met:0,late:0,pending:0,unknown:0,excluded:0,notInPeriod:0,openOverdue:0};
    for (const t of rows) {
      const due=t[dueKey];
      if (finite(due) && ((from&&dayKey(due)<from)||(to&&dayKey(due)>to))) {result.notInPeriod++;continue;}
      const state=outcome(t,dueKey,completedKey,now);
      result[state]++;
      if(state==='late' && !t[completedKey]) result.openOverdue++;
    }
    result.eligible=result.met+result.late;
    result.percent=result.eligible?100*result.met/result.eligible:null;
    return result;
  }
  function escalation(elapsed,target,complete=false) {
    if (complete) return null;
    if (!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(target)||target<=0) throw new RangeError('Invalid escalation input');
    return elapsed>target?'BREACH':elapsed>=target*.8?'WARNING_80':elapsed>=target*.5?'REMINDER_50':null;
  }
  return Object.freeze({RESPONSE_BASELINE,TARGETS,dayKey,validDate,businessMinutes,deadline,kpkmResolutionMinutes,targetFor,outcome,summary,escalation});
})();



/* SLA v6.7 integration, backed by SLA_TIKET metadata and SLA_ALERT_LOG. */
const SLA_HEADERS_ = ['TICKET_ID','PRIORITY','PARTS_CLASS','TRIAGE_AT','TRIAGE_BY','REVISION','RESPONSE_DUE','PRIORITY_RESPONSE_DUE','KPKM_RESOLUTION_DUE','PRIORITY_RESOLUTION_DUE','CALENDAR_VERSION','FROZEN_AT'];
function slaSheet_(name, headers, create) {
  const db=SpreadsheetApp.openById(DB);
  let s=db.getSheetByName(name);
  if (!s && create) { s=db.insertSheet(name); s.getRange(1,1,1,headers.length).setValues([headers]); }
  if (!s) return null;
  const h=s.getRange(1,1,1,headers.length).getDisplayValues()[0];
  if (headers.some((v,i)=>h[i]!==v)) throw Error('SLA_CONFIG');
  return s;
}
function slaRows_() {
  const sheet=slaSheet_('SLA_TIKET',SLA_HEADERS_,false);
  const result=new Map();
  if (!sheet || sheet.getLastRow()<2) return result;
  const rows=sheet.getRange(2,1,sheet.getLastRow()-1,SLA_HEADERS_.length).getValues();
  rows.forEach((row,i)=>{
    if (!row[0]) return;
    if (result.has(String(row[0]))) throw Error('SLA_CONFIG');
    result.set(String(row[0]),{row:i+2,values:row});
  });
  return result;
}
function slaTime_(v) { return v instanceof Date ? v.getTime() : typeof v==='number'&&Number.isFinite(v)&&v>0?v:null; }
function slaCalendarVersion_(holidays) { return hash_([...holidays].sort().join(',')); }
function slaDeadlines_(created, priority, parts, holidays) {
  const c=slaTime_(created), targets=SlaPolicy.targetFor(priority), partsTarget=SlaPolicy.kpkmResolutionMinutes(parts);
  if(!c) return [null,null,null,null];
  return [SlaPolicy.deadline(c,120,[...holidays]),targets?SlaPolicy.deadline(c,targets[0],[...holidays]):null,
    partsTarget===null?null:SlaPolicy.deadline(c,partsTarget,[...holidays]),targets?SlaPolicy.deadline(c,targets[1],[...holidays]):null];
}
function slaView_(created, resolved, state, meta, holidays) {
  const v=meta?.values||[];
  const closed=state===STATES[2];
  const frozen=closed&&slaTime_(v[11]);
  const deadlines=frozen?v.slice(6,10).map(slaTime_):slaDeadlines_(created,v[1],v[2],holidays);
  return {priority:v[1]||'',partsClass:v[2]||'',slaRevision:Number(v[5])||0,
    slaDueAt:deadlines[0],priorityResponseDueAt:deadlines[1],kpkmResolutionDueAt:deadlines[2],
    priorityResolutionDueAt:deadlines[3],resolvedAt:closed?slaTime_(resolved):null,slaFrozen:Boolean(frozen)};
}
function slaTriage_(token,data) {
  const user=session_(token);
  if (!user.admin) throw Error('FORBIDDEN');
  if (!data||typeof data.id!=='string'||data.id.length>160||!SlaPolicy.targetFor(data.priority)||
      !['WITHOUT_PARTS','WITH_PARTS','UNCLASSIFIED'].includes(data.partsClass)||
      !Number.isInteger(data.revision)||data.revision<0||
      typeof data.reason!=='string'||value_(data.reason).length<5||value_(data.reason).length>500) throw Error('INPUT');
  return locked_(()=>{
    const rows=rows_('TIKET'), ix=rows.findIndex(r=>r[1]===data.id);
    if(ix<0||rows.filter(r=>r[1]===data.id).length!==1) throw Error('INPUT');
    const ticket=rows[ix], sheet=sheet_('TIKET');
    if(ticket[13]===STATES[2]||ticket[13]!==data.expected) throw Error('CONFLICT');
    const created=sheet.getRange(ix+2,4).getValue();
    if(!slaTime_(created)) throw Error('INPUT');
    const old=slaRows_().get(data.id), rev=Number(old?.values[5])||0;
    if (rev!==data.revision) throw Error('CONFLICT');
    const holidays=holidayDates_(PropertiesService.getScriptProperties());
    const dates=slaDeadlines_(created,data.priority,data.partsClass,holidays);
    const m=slaSheet_('SLA_TIKET',SLA_HEADERS_,true);
    const values=[literal_(data.id),data.priority,data.partsClass,new Date(),literal_(user.email),rev+1,...dates.map(v=>v??''),slaCalendarVersion_(holidays),''];
    m.getRange(old?old.row:m.getLastRow()+1,1,1,SLA_HEADERS_.length).setValues([values]);
    history_(data.id,'SLA_TRIAGE',ticket[13],ticket[13],user.email,'Prioriti '+(old?.values[1]||'-')+' → '+data.priority+'; alat ganti '+(old?.values[2]||'-')+' → '+data.partsClass+'; '+value_(data.reason));
    SpreadsheetApp.flush();
    return {priority:data.priority,partsClass:data.partsClass,revision:rev+1};
  });
}
function slaFreeze_(id, created, now) {
  const meta=slaRows_().get(id);
  if(!meta||!SlaPolicy.targetFor(meta.values[1])||!SlaPolicy.kpkmResolutionMinutes(meta.values[2])) throw Error('SLA_TRIAGE');
  const holidays=holidayDates_(PropertiesService.getScriptProperties());
  const values=meta.values.slice();
  values.splice(6,6,...slaDeadlines_(created,values[1],values[2],holidays),slaCalendarVersion_(holidays),now);
  slaSheet_('SLA_TIKET',SLA_HEADERS_,false).getRange(meta.row,1,1,SLA_HEADERS_.length).setValues([values]);
}
const SLA_ALERT_HEADERS_=['KEY','TICKET_ID','METRIC','STAGE','CHANNEL','STATE','ATTEMPT_AT','ATTEMPTS'];
function slaAlertStage_(now,due,created,target,holidays) {
  if (!due||!created||!target) return null;
  if(now>due) return 'BREACH';
  const elapsed=SlaPolicy.businessMinutes(created,Math.max(now,created),holidays);
  return SlaPolicy.escalation(elapsed,target);
}
// Install once via authorised editor. Does not reset other project triggers.
function installSlaTrigger() {
  if (!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='slaEscalationTick')) {
    ScriptApp.newTrigger('slaEscalationTick').timeBased().everyMinutes(5).create();
  }
}
function slaEscalationTick() {
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(1000)) return;
  try {
    const now=Date.now(), holidays=holidayDates_(PropertiesService.getScriptProperties()), meta=slaRows_();
    const tickets=rows_('TIKET'), sheet=sheet_('TIKET'), logSheet=sheet_('SEJARAH_TIKET');
    if(!tickets.length) return;
    const values=sheet.getRange(2,1,tickets.length,18).getValues();
    const responded=new Set();
    if(logSheet.getLastRow()>1) {
      for (const [id,date,action,prev,next,,note] of logSheet.getRange(2,3,logSheet.getLastRow()-1,7).getValues()) {
        if(action==='STATUS'&&prev===STATES[0]&&next===STATES[1]&&slaTime_(date)&&value_(note).length>=5) responded.add(String(id));
      }
    }
    const a=slaSheet_('SLA_ALERT_LOG',SLA_ALERT_HEADERS_,true);
    const cache=new Map();
    if(a.getLastRow()>1) a.getRange(2,1,a.getLastRow()-1,SLA_ALERT_HEADERS_.length).getValues().forEach((v,i)=>cache.set(v[0],{row:i+2,v}));
    const technicians=technicians_();
    let sent=0;
    for(let i=0;i<tickets.length&&sent<8;i++){
      const ticket=tickets[i], id=ticket[1], created=slaTime_(values[i][3]);
      if(!id||!created||ticket[13]===STATES[2]||![STATES[0],STATES[1]].includes(ticket[13])) continue;
      const v=slaView_(created,null,ticket[13],meta.get(id),holidays);
      const pt=SlaPolicy.targetFor(v.priority);
      const metrics=[];
      if(!responded.has(id)){
        metrics.push(['KPKM_RESPONS',v.slaDueAt,120]);
        if(pt)metrics.push(['ITU_RESPONS',v.priorityResponseDueAt,pt[0]]);
      }
      if(v.kpkmResolutionDueAt) metrics.push(['KPKM_RESOLUSI',v.kpkmResolutionDueAt,SlaPolicy.kpkmResolutionMinutes(v.partsClass)]);
      if(pt)metrics.push(['ITU_RESOLUSI',v.priorityResolutionDueAt,pt[1]]);
      for(const [metric,due,target] of metrics){
        const stage=slaAlertStage_(now,due,created,target,holidays);
        if(!stage) continue;
        // Group receives minimal information; assignee gets a direct notice.
        const tech=technicians.find(t=>gmailKey_(t.email)===gmailKey_(ticket[15]));
        const channels=tech?['telegram','email']:['telegram'];
        for(const channel of channels){
          if(sent>=8) break;
          const key=[id,metric,stage,channel].join('|'), old=cache.get(key);
          if(old?.v[5]==='SENT'||(old&&now-(slaTime_(old.v[6])||0)<5*60000)) continue;
          const row=old?old.row:a.getLastRow()+1, attempt=(Number(old?.v[7])||0)+1;
          const record=[key,id,metric,stage,channel,'PENDING',new Date(now),attempt];
          a.getRange(row,1,1,SLA_ALERT_HEADERS_.length).setValues([record]);SpreadsheetApp.flush();
          let ok=false;
          try{
            if(channel==='telegram')ok=notifyGroup_(id,'SLA '+metric+' '+stage,'','');
            else {MailApp.sendEmail({to:tech.email,subject:'[eICT ITU] '+id+' SLA '+stage,body:metric+' · '+stage+'\n'+CALLBACK});ok=true;}
          }catch(err){}
          record[5]=ok?'SENT':'FAILED';
          a.getRange(row,1,1,SLA_ALERT_HEADERS_.length).setValues([record]);SpreadsheetApp.flush();
          cache.set(key,{row,v:record});sent++;
        }
      }
    }
  }finally{lock.releaseLock();}
}
