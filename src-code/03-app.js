/* ========== الثوابت ========== */
const PRIO = { low: 'منخفضة', medium: 'متوسطة', high: 'عالية', urgent: 'عاجلة' };
const PRIO_CLS = { low: '', medium: 'acc', high: 'a', urgent: 'r' };
const PRIO_RANK = { urgent: 0, high: 1, medium: 2, low: 3 };
const PROJ_STATUS = { idea: 'فكرة', planning: 'تخطيط', active: 'قيد التنفيذ', paused: 'متوقف', done: 'مكتمل' };
const PROJ_CLS = { idea: '', planning: 'a', active: 'acc', paused: 'r', done: 'g' };
const CHANGE_STATUS = { pending: 'معلّق', progress: 'قيد التنفيذ', done: 'مكتمل' };
const CHANGE_CLS = { pending: 'a', progress: 'acc', done: 'g' };
const TASK_STATUS = { todo: 'لم تبدأ', progress: 'قيد التنفيذ', done: 'مكتملة', cancelled: 'ملغاة' };
const TASK_CLS = { todo: '', progress: 'acc', done: 'g', cancelled: 'r' };
const NOTE_CATS = { general: 'عامة', tech: 'تقنية', design: 'تصميم', bug: 'مشكلة', idea: 'فكرة', meeting: 'اجتماع' };
const SUB_CYCLES = { weekly: 'أسبوعي', monthly: 'شهري', quarterly: 'كل ثلاثة أشهر', semiannual: 'نصف سنوي', yearly: 'سنوي', custom: 'فترة مخصصة' };
const SUB_STATUS = { active: 'نشط', paused: 'متوقف مؤقتاً', cancelled: 'ملغي', trial: 'فترة تجريبية' };
const SUB_CLS = { active: 'g', paused: 'a', cancelled: 'r', trial: 'acc' };
const METHODS = ['مدى', 'بطاقة ائتمانية', 'Apple Pay', 'نقداً', 'تحويل بنكي', 'STC Pay', 'أخرى'];
const IDEA_KINDS = { project: 'فكرة مشروع', business: 'فكرة تجارية', tech: 'ملاحظة تقنية', link: 'رابط مفيد', code: 'كود برمجي', general: 'ملاحظة عامة', ref: 'مرجع' };
const IDEA_IC = { project: 'folder', business: 'money', tech: 'wrench', link: 'link', code: 'code', general: 'note', ref: 'book' };
const opt = o => Object.entries(o);
const pill = (map, cls, k) => `<span class="pill ${cls[k] || ''}">${esc(map[k] || k)}</span>`;

/* ========== التنقل ========== */
const Nav = { tab: 'home', stack: [] };
const TABS = [['home', 'الرئيسية', 'home'], ['projects', 'مشاريعي', 'folder'], ['money', 'مصروفي', 'wallet'], ['tasks', 'مهامي', 'tasks'], ['ideas', 'أفكاري', 'bulb']];
const V = {};   // الشاشات: V.name(params) => html
const A = {};   // الإجراءات: A.name(dataset, el, event)
const UI = { projFilter: 'active', taskView: 'today', ideaKind: 'all', ideaQ: '', moneyTab: 'overview', period: 'month', periodOff: 0, notesQ: {}, projTab: {} };

function go(tab) { Nav.tab = tab; Nav.stack = []; render(); scrollTo(0, 0); }
function push(view, params = {}) { Nav.stack.push({ view, ...params }); render(true); scrollTo(0, 0); }
function back() { Nav.stack.pop(); render(); }
A.go = d => go(d.tab); A.back = () => back(); A.push = d => push(d.view, { id: +d.id || d.id });

function render(pushed) {
  if (!App.db) return;
  const top = Nav.stack[Nav.stack.length - 1];
  let html;
  try { html = top ? V[top.view](top) : V[Nav.tab](); }
  catch (e) { console.error(e); html = `<div class="empty">حدث خطأ أثناء عرض الصفحة: ${esc(e.message)}<br><button class="btn sec" data-a="go" data-tab="home">العودة للرئيسية</button></div>`; }
  $('#app').innerHTML = `<main class="screen ${pushed ? 'push' : ''}">${html}</main>
  <button class="fab" data-a="assistant" aria-label="المساعد الذكي">${ic('spark')}</button>
  ${top ? '' : addBtn()}
  <div class="tabbar"><nav>${TABS.map(([k, l, i]) => `<button data-a="go" data-tab="${k}" class="${Nav.tab === k ? 'on' : ''}" aria-label="${l}">${ic(i)}<span>${l}</span></button>`).join('')}</nav></div>`;
  afterRender();
  setTimeout(healViewport, 0);
}
function addBtn() {
  const m = { projects: 'newProject', money: 'newTx', tasks: 'newTask', ideas: 'newIdea' };
  return m[Nav.tab] ? `<button class="add" data-a="${m[Nav.tab]}" aria-label="إضافة">${ic('plus')}</button>` : '';
}
let afterHooks = [];
function afterRender() { const h = afterHooks; afterHooks = []; h.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
const after = f => afterHooks.push(f);
function refresh() { if (App.db) render(); }
const topbar = (title, right = '') => `<div class="top"><button class="iconbtn" data-a="back" aria-label="رجوع">${ic('back')}</button><h1>${esc(title)}</h1>${right}</div>`;

/* تفويض الأحداث */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || !A[el.dataset.a]) return;
  e.preventDefault();
  Promise.resolve(A[el.dataset.a](el.dataset, el, e)).catch(err => { console.error(err); toast(err.message || 'حدث خطأ'); });
});
document.addEventListener('input', e => {
  const el = e.target.closest('[data-in]');
  if (el && A[el.dataset.in]) A[el.dataset.in](el.value, el);
});

/* ========== شاشة القفل ========== */
let pinBuf = '', pinStage = null, pinFirst = '', fails = 0, lockUntil = 0;
async function showLock() {
  const meta = await vaultMeta().catch(() => null);
  pinStage = meta ? 'unlock' : 'new'; pinBuf = ''; pinFirst = '';
  const faceOK = !!meta?.face;
  const L = document.createElement('div'); L.className = 'lock'; L.id = 'lock';
  $('#lock')?.remove(); document.body.appendChild(L);
  drawLock(faceOK);
  if (faceOK) setTimeout(() => tryFace(), 350);
}
function drawLock(faceOK) {
  const L = $('#lock'); if (!L) return;
  const t = { new: ['أهلاً بك في مساحتي', 'أنشئ رمز مرور من 6 أرقام. هو مفتاح تشفير بياناتك، ولا يمكن استرجاعه إن نسيته.'], confirm: ['أكّد رمز المرور', 'أدخل الرمز مرة أخرى'], unlock: ['مساحتي', 'أدخل رمز المرور'] }[pinStage];
  L.innerHTML = `<div class="logo">${ic('spark')}</div><h2>${t[0]}</h2><p>${t[1]}</p>
  <div class="pinbox">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i < pinBuf.length ? 'on' : ''}"></i>`).join('')}</div>
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}
  ${pinStage === 'unlock' && faceOK ? `<button class="ghost" data-face aria-label="Face ID">${ic('face')}</button>` : '<span></span>'}<button data-k="0">0</button><button class="ghost" data-k="del">حذف</button></div>
  ${pinStage === 'unlock' && faceOK ? `<button class="btn" data-face style="margin-top:22px">${ic('face', 's')} افتح بـ Face ID</button>` : ''}
  ${pinStage === 'unlock' ? '<button class="ghost" data-forgot style="margin-top:22px;color:var(--ink2);font-size:14px;min-height:44px">نسيت الرمز؟</button>' : ''}`;
  L.onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (e.target.closest('[data-face]')) return tryFace(true);
    if (e.target.closest('[data-forgot]')) return forgot();
    if (k == null) return;
    if (k === 'del') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 6) pinBuf += k;
    drawLock(faceOK);
    if (pinBuf.length === 6) setTimeout(() => pinDone(faceOK), 120);
  };
}
async function pinDone(faceOK) {
  const L = $('#lock');
  if (pinStage === 'new') { pinFirst = pinBuf; pinBuf = ''; pinStage = 'confirm'; return drawLock(); }
  if (pinStage === 'confirm') {
    if (pinBuf !== pinFirst) { pinBuf = ''; pinStage = 'new'; drawLock(); shake(); return toast('الرمزان غير متطابقين'); }
    L.querySelector('p').textContent = 'جارٍ تجهيز قاعدة البيانات المشفّرة…';
    await createVault(pinBuf); pinBuf = ''; return unlocked(true);
  }
  if (Date.now() < lockUntil) { pinBuf = ''; drawLock(faceOK); return toast(`انتظر ${Math.ceil((lockUntil - Date.now()) / 1000)} ثانية`); }
  L.querySelector('p').textContent = 'جارٍ فك التشفير…';
  const ok = await unlockPin(pinBuf); pinBuf = '';
  if (ok) { fails = 0; return unlocked(); }
  fails++; if (fails >= 5) lockUntil = Date.now() + Math.min(300, 15 * 2 ** (fails - 5)) * 1000;
  drawLock(faceOK); shake(); toast('رمز غير صحيح');
}
function shake() { const b = $('#lock .pinbox'); b?.classList.add('err'); setTimeout(() => b?.classList.remove('err'), 400); }
async function tryFace(fromTap) {
  try { if (await FaceID.unlock()) unlocked(); }
  catch (e) { console.warn(e); if (fromTap && e.name !== 'NotAllowedError') toast(e.message); }
}
async function forgot() {
  if (await confirmDlg('نسيت رمز المرور؟', 'لا يمكن فك تشفير البيانات دون الرمز. يمكنك حذف كل البيانات والبدء من جديد، ثم استعادة نسخة احتياطية إن كانت لديك.', 'حذف كل شيء')) {
    if (await confirmDlg('تأكيد نهائي', 'سيتم مسح كل البيانات على هذا الجهاز.', 'مسح')) wipeAll();
  }
}
async function unlocked(first) {
  $('#lock')?.remove();
  try { await navigator.storage?.persist?.(); } catch { }
  applyTheme();
  processSubscriptions();
  render();
  handleIncoming();
  scheduleInAppReminders();
  if (first) setTimeout(() => welcome(), 300);
}
function welcome() {
  openSheet({ title: 'جاهز', right: 'ابدأ', onRight: s => s.close(), body: `<div style="padding:8px 4px 10px">
  <p class="prose" style="margin-top:0">بياناتك الآن في قاعدة SQLite مشفّرة على هذا الجهاز فقط. لا حسابات ولا سحابة.</p>
  <div class="list">
   <div class="row">${'<span class="dot">' + ic('face') + '</span>'}<div class="t"><b>فعّل Face ID</b><small>من الإعدادات ← الأمان</small></div></div>
   <div class="row"><span class="dot g">${ic('down')}</span><div class="t"><b>صدّر نسخة احتياطية دورياً</b><small>ملف مشفّر بكلمة مرور تختارها</small></div></div>
   <div class="row"><span class="dot a">${ic('spark')}</span><div class="t"><b>المساعد الذكي</b><small>زر النجمة؛ لا يُرسل شيئاً قبل موافقتك</small></div></div>
  </div></div>` });
}

/* القفل التلقائي */
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (App.db && hiddenAt) {
    const m = +App.settings.autolock; if (m >= 0 && Date.now() - hiddenAt > m * 60000) { persist().then(lockNow); }
    else { processSubscriptions(); refresh(); }
  }
});

function applyTheme() {
  const t = App.settings.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
}

/* بيانات واردة عبر الرابط (اختصارات iOS) */
function handleIncoming() {
  let text = null;
  try {
    const u = new URL(location.href);
    text = u.searchParams.get('sms');
    if (!text && location.hash.startsWith('#sms=')) text = decodeURIComponent(location.hash.slice(5));
    if (text) history.replaceState(null, '', location.pathname);
  } catch { }
  if (text) { Nav.tab = 'money'; render(); openSmsParser(text); }
}

/* ========== إصلاح انكماش الشاشة بعد الكيبورد في iOS (وضع التطبيق المثبّت) ========== */
let maxVH = window.innerHeight;
addEventListener('resize', () => { maxVH = Math.max(maxVH, window.innerHeight); });
function healViewport() {
  if (maxVH - window.innerHeight <= 4) return;
  const y = window.scrollY, app = $('#app'), layer = $('#layer');
  [app, layer].forEach(el => { if (el) el.style.display = 'none'; });
  void document.body.offsetHeight;
  [app, layer].forEach(el => { if (el) el.style.display = ''; });
  window.scrollTo(0, y);
}
document.addEventListener('focusout', e => { if (e.target.matches?.('input,textarea,select')) { setTimeout(healViewport, 140); setTimeout(healViewport, 600); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(healViewport, 300); });

/* ========== الإقلاع ========== */
async function boot() {
  if (location.protocol.startsWith('http') && 'serviceWorker' in navigator && !window.claude) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
  try { await IDB.open(); }
  catch (e) { $('#app').innerHTML = `<div class="empty" style="padding-top:30vh">لا يمكن الوصول للتخزين المحلي في هذا المتصفح.<br>${esc(e.message)}</div>`; return; }
  showLock();
}
