/* ========== التخزين المشفّر: SQLite (sql.js) + AES-GCM + IndexedDB ========== */
const App = { db: null, key: null, settings: {}, rates: DEFAULT_RATES, dirty: false };
const enc = new TextEncoder(), dec = new TextDecoder();
const PBKDF2_ITER = 310000;

/* ---------- IndexedDB بسيط ---------- */
const IDB = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('myspace', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('files'); };
      r.onsuccess = () => { this._db = r.result; res(r.result); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(store, mode, fn) {
    const d = await this.open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); const s = t.objectStore(store); let out;
      const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  get(store, k) { return this.tx(store, 'readonly', s => s.get(k)); },
  put(store, k, v) { return this.tx(store, 'readwrite', s => s.put(v, k)); },
  del(store, k) { return this.tx(store, 'readwrite', s => s.delete(k)); },
  keys(store) { return this.tx(store, 'readonly', s => s.getAllKeys()); },
  clear(store) { return this.tx(store, 'readwrite', s => s.clear()); },
};

/* ---------- التشفير ---------- */
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
async function pinKey(pin, salt, iter = PBKDF2_ITER) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function aesEnc(key, data) { const iv = rnd(12); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)); return { iv, ct }; }
async function aesDec(key, { iv, ct }) { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct)); }
async function rawToKey(raw) { return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']); }
async function prfKey(prfBytes) {
  const base = await crypto.subtle.importKey('raw', prfBytes, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('myspace-faceid'), info: enc.encode('dk-wrap') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/* ---------- تحميل SQLite ---------- */
let SQL = null;
async function loadSQL() {
  if (SQL) return SQL;
  try {
    SQL = await initSqlJs({ locateFile: f => f });
  } catch (e) {
    console.warn('WASM unavailable, falling back to asm.js', e);
    await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'sql-asm.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    SQL = await initSqlJs();
  }
  return SQL;
}

/* ---------- المخطط ---------- */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT, tech TEXT, status TEXT DEFAULT 'active', priority TEXT DEFAULT 'medium', start_date TEXT, end_date TEXT, archived INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS project_notes(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, title TEXT, body TEXT, category TEXT DEFAULT 'general', created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS project_changes(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, title TEXT NOT NULL, details TEXT, priority TEXT DEFAULT 'medium', status TEXT DEFAULT 'pending', note_id INTEGER, created_at TEXT, updated_at TEXT, done_at TEXT);
CREATE TABLE IF NOT EXISTS attachments(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, name TEXT, mime TEXT, size INTEGER, file_key TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY, project_id INTEGER, kind TEXT, text TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, name TEXT NOT NULL, icon TEXT, budget REAL DEFAULT 0, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS transactions(id INTEGER PRIMARY KEY, type TEXT NOT NULL, amount REAL NOT NULL, currency TEXT DEFAULT 'SAR', category_id INTEGER, merchant TEXT, date TEXT, method TEXT, bank TEXT, note TEXT, source TEXT DEFAULT 'manual', hash TEXT, sub_id INTEGER, created_at TEXT);
CREATE TABLE IF NOT EXISTS subscriptions(id INTEGER PRIMARY KEY, name TEXT NOT NULL, amount REAL NOT NULL, currency TEXT DEFAULT 'SAR', cycle TEXT DEFAULT 'monthly', custom_days INTEGER, start_date TEXT, next_date TEXT, method TEXT, trial_end TEXT, status TEXT DEFAULT 'active', remind_days INTEGER DEFAULT 3, category_id INTEGER, auto_tx INTEGER DEFAULT 1, notes TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS sub_payments(id INTEGER PRIMARY KEY, sub_id INTEGER NOT NULL, amount REAL, currency TEXT, date TEXT, tx_id INTEGER);
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, title TEXT NOT NULL, description TEXT, priority TEXT DEFAULT 'medium', due_date TEXT, due_time TEXT, remind_at TEXT, project_id INTEGER, status TEXT DEFAULT 'todo', created_at TEXT, completed_at TEXT);
CREATE TABLE IF NOT EXISTS ideas(id INTEGER PRIMARY KEY, kind TEXT DEFAULT 'general', title TEXT NOT NULL, body TEXT, url TEXT, tags TEXT, favorite INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS dismissed(key TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS project_links(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL, kind TEXT DEFAULT 'other', title TEXT, url TEXT NOT NULL, note TEXT, sort INTEGER DEFAULT 0, created_at TEXT);
CREATE INDEX IF NOT EXISTS ix_tx_date ON transactions(date);
CREATE INDEX IF NOT EXISTS ix_task_due ON tasks(due_date);
`;
const DEFAULT_CATS = [['المطاعم', 'food'], ['المقاضي', 'cart'], ['المواصلات', 'car'], ['التسوق', 'bag'], ['الترفيه', 'game'], ['الصحة', 'heart'], ['التعليم', 'book'], ['الفواتير', 'bolt'], ['السكن', 'house'], ['التقنية', 'chip'], ['السفر', 'plane'], ['أخرى', 'dots']];

function initSchema(db) {
  db.exec(SCHEMA);
  const n = db.exec('SELECT COUNT(*) FROM categories')[0].values[0][0];
  if (!n) { const st = db.prepare('INSERT INTO categories(name,icon,sort) VALUES(?,?,?)'); DEFAULT_CATS.forEach(([a, b], i) => st.run([a, b, i])); st.free(); }
}

/* ---------- واجهة الاستعلام ---------- */
function q(sql, p = []) {
  const st = App.db.prepare(sql); const out = [];
  try { st.bind(p.map(v => v === undefined ? null : v)); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); }
  return out;
}
const one = (sql, p) => q(sql, p)[0] || null;
const val = (sql, p) => { const r = one(sql, p); return r ? Object.values(r)[0] : null; };
function run(sql, p = []) { App.db.run(sql, p.map(v => v === undefined || v === '' ? null : v)); persistSoon(); return App.db.exec('SELECT last_insert_rowid()')[0].values[0][0]; }
function insert(table, obj) { const k = Object.keys(obj); return run(`INSERT INTO ${table}(${k.join(',')}) VALUES(${k.map(() => '?').join(',')})`, k.map(x => obj[x])); }
function update(table, id, obj) { const k = Object.keys(obj); run(`UPDATE ${table} SET ${k.map(x => x + '=?').join(',')} WHERE id=?`, [...k.map(x => obj[x]), id]); }
function getSetting(k, d = null) { const r = one('SELECT value FROM settings WHERE key=?', [k]); if (!r) return d; try { return JSON.parse(r.value); } catch { return r.value; } }
function setSetting(k, v) { run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [k, JSON.stringify(v)]); App.settings[k] = v; }
function loadSettings() {
  App.settings = { currency: 'SAR', autolock: 1, theme: 'auto', ai_model: 'claude-sonnet-5-5' };
  for (const r of q('SELECT key,value FROM settings')) { try { App.settings[r.key] = JSON.parse(r.value); } catch { App.settings[r.key] = r.value; } }
  App.rates = { ...DEFAULT_RATES, ...(App.settings.rates || {}) };
}

/* ---------- الحفظ ---------- */
let persistT = null;
function persistSoon() { App.dirty = true; clearTimeout(persistT); persistT = setTimeout(persist, 350); }
async function persist() {
  clearTimeout(persistT);
  if (!App.db || !App.key || !App.dirty) return;
  App.dirty = false;
  const bytes = App.db.export();
  const blob = await aesEnc(App.key, bytes);
  await IDB.put('kv', 'db', blob);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
window.addEventListener('pagehide', () => persist());

/* ملفات المرفقات (مشفّرة) */
async function putFile(bytes) { const k = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await IDB.put('files', k, await aesEnc(App.key, bytes)); return k; }
async function getFile(k) { const b = await IDB.get('files', k); return b ? aesDec(App.key, b) : null; }
const delFile = k => IDB.del('files', k);

/* ---------- الإعداد والقفل ---------- */
async function vaultMeta() { return IDB.get('kv', 'meta'); }
async function createVault(pin) {
  const dk = rnd(32), salt = rnd(16);
  const pk = await pinKey(pin, salt);
  const meta = { v: 1, salt, iter: PBKDF2_ITER, wrapPin: await aesEnc(pk, dk), created: nowISO() };
  await IDB.put('kv', 'meta', meta);
  App.key = await rawToKey(dk); App._dk = dk;
  await loadSQL(); App.db = new SQL.Database(); initSchema(App.db); App.dirty = true; await persist();
  loadSettings();
}
async function openWithDK(dk) {
  App.key = await rawToKey(dk);
  await loadSQL();
  const blob = await IDB.get('kv', 'db');
  App.db = blob ? new SQL.Database(await aesDec(App.key, blob)) : new SQL.Database();
  initSchema(App.db); loadSettings();
}
async function unlockPin(pin) {
  const m = await vaultMeta();
  const pk = await pinKey(pin, m.salt, m.iter);
  let dk; try { dk = await aesDec(pk, m.wrapPin); } catch { return false; }
  await openWithDK(dk); App._dk = dk; return true;
}
function lockNow() { App.db?.close?.(); App.db = null; App.key = null; App._dk = null; closeAllSheets(); showLock(); }

/* Face ID عبر WebAuthn.
   الوضع "prf" (iOS 18+): مفتاح من Face ID نفسه يفك تشفير البيانات.
   الوضع "device" (احتياطي): مفتاح جهاز غير قابل للاستخراج محفوظ محلياً، ولا يُستخدم إلا بعد نجاح Face ID. */
const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
const FaceID = {
  async available() {
    if (inFrame) return false;
    try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; }
  },
  async create(prfSalt) {
    return navigator.credentials.create({ publicKey: {
      challenge: rnd(32), rp: { name: 'مساحتي', id: location.hostname }, user: { id: rnd(16), name: 'مساحتي', displayName: 'مساحتي' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      extensions: { prf: { eval: { first: prfSalt } } }, timeout: 60000,
    } });
  },
  /* الخطوة 1 (من ضغطة المستخدم): إنشاء المفتاح. تُرجع 'done' أو 'confirm' إن احتاج iOS ضغطة ثانية */
  async enable() {
    if (inFrame) throw new Error('Face ID لا يعمل داخل معاينة Claude. ثبّت التطبيق على الشاشة الرئيسية من رابطك الخاص.');
    if (!App._dk) throw new Error('افتح التطبيق برمز المرور ثم حاول');
    const prfSalt = rnd(32);
    const cred = await this.create(prfSalt);
    const ext = cred.getClientExtensionResults?.() || {};
    const credId = new Uint8Array(cred.rawId);
    if (ext.prf?.results?.first) { await this._savePrf(credId, prfSalt, ext.prf.results.first); return 'done'; }
    this._staged = { credId, prfSalt, prf: ext.prf?.enabled === true };
    return 'confirm';
  },
  /* الخطوة 2 (ضغطة ثانية): تأكيد بـ Face ID ثم حفظ المفتاح */
  async confirm() {
    const st = this._staged; if (!st) throw new Error('ابدأ التفعيل من جديد');
    const a = await this._get(st.credId, st.prfSalt);
    const first = a.getClientExtensionResults?.()?.prf?.results?.first;
    if (first) await this._savePrf(st.credId, st.prfSalt, first);
    else await this._saveDevice(st.credId);
    this._staged = null; return true;
  },
  async _savePrf(credId, prfSalt, first) {
    const m = await vaultMeta();
    m.face = { mode: 'prf', credId, prfSalt, wrap: await aesEnc(await prfKey(new Uint8Array(first)), App._dk) };
    await IDB.put('kv', 'meta', m);
  },
  async _saveDevice(credId) {
    const dev = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await IDB.put('kv', 'devkey', dev);
    const m = await vaultMeta();
    m.face = { mode: 'device', credId, wrap: await aesEnc(dev, App._dk) };
    await IDB.put('kv', 'meta', m);
  },
  _get(credId, prfSalt) {
    return navigator.credentials.get({ publicKey: { challenge: rnd(32), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: credId, transports: ['internal', 'hybrid'] }], userVerification: 'required', ...(prfSalt ? { extensions: { prf: { eval: { first: prfSalt } } } } : {}), timeout: 60000 } });
  },
  async unlock() {
    const m = await vaultMeta(); if (!m?.face) return false;
    const a = await this._get(m.face.credId, m.face.mode === 'prf' ? m.face.prfSalt : null);
    let dk;
    if (m.face.mode === 'device') { const dev = await IDB.get('kv', 'devkey'); if (!dev) throw new Error('مفتاح الجهاز مفقود'); dk = await aesDec(dev, m.face.wrap); }
    else { const first = a.getClientExtensionResults?.()?.prf?.results?.first; if (!first) throw new Error('لم يُرجع Face ID مفتاحاً'); dk = await aesDec(await prfKey(new Uint8Array(first)), m.face.wrap); }
    await openWithDK(dk); App._dk = dk; return true;
  },
  async disable() { const m = await vaultMeta(); delete m.face; await IDB.put('kv', 'meta', m); await IDB.del('kv', 'devkey'); },
};

async function changePin(oldPin, newPin) {
  const m = await vaultMeta();
  let dk; try { dk = await aesDec(await pinKey(oldPin, m.salt, m.iter), m.wrapPin); } catch { return false; }
  m.salt = rnd(16); m.iter = PBKDF2_ITER; m.wrapPin = await aesEnc(await pinKey(newPin, m.salt), dk);
  await IDB.put('kv', 'meta', m); return true;
}

/* ---------- النسخ الاحتياطي المشفّر ---------- */
async function exportBackup(password) {
  await persist();
  const files = [];
  for (const k of await IDB.keys('files')) { const b = await getFile(k); if (b) files.push([k, b64FromBytes(b)]); }
  const payload = enc.encode(JSON.stringify({ app: 'myspace', v: 1, at: nowISO(), db: b64FromBytes(App.db.export()), files }));
  const salt = rnd(16); const key = await pinKey(password, salt);
  const { iv, ct } = await aesEnc(key, payload);
  const out = JSON.stringify({ format: 'myspace-backup', v: 1, kdf: 'PBKDF2-SHA256', iter: PBKDF2_ITER, salt: b64FromBytes(salt), iv: b64FromBytes(iv), data: b64FromBytes(ct) });
  return saveFile(`myspace-backup-${today()}.myspace`, out, 'application/octet-stream');
}
async function importBackup(file, password) {
  const j = JSON.parse(await file.text());
  if (j.format !== 'myspace-backup') throw new Error('هذا الملف ليس نسخة احتياطية لمساحتي');
  const key = await pinKey(password, bytesFromB64(j.salt), j.iter);
  let plain; try { plain = await aesDec(key, { iv: bytesFromB64(j.iv), ct: bytesFromB64(j.data) }); } catch { throw new Error('كلمة مرور النسخة غير صحيحة'); }
  const p = JSON.parse(dec.decode(plain));
  const newDb = new SQL.Database(bytesFromB64(p.db)); initSchema(newDb);
  await IDB.clear('files');
  for (const [k, b] of p.files) await IDB.put('files', k, await aesEnc(App.key, bytesFromB64(b)));
  App.db.close(); App.db = newDb; App.dirty = true; await persist(); loadSettings();
}
async function wipeAll() {
  App.db?.close?.(); App.db = null; App.key = null;
  await IDB.clear('kv'); await IDB.clear('files');
  try { localStorage.clear(); } catch { }
  location.reload();
}

/* سجل نشاط المشروع */
function logActivity(pid, kind, text) { if (pid) insert('activity', { project_id: pid, kind, text, created_at: nowISO() }); }
