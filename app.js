'use strict';
/* ========== أدوات عامة ========== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- التواريخ ---------- */
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => ymd(new Date());
const parseD = s => { if (!s) return null; const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const addMonths = (s, n) => { const d = parseD(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return ymd(d); };
const diffDays = (a, b) => Math.round((parseD(a) - parseD(b)) / 864e5);
const nowISO = () => new Date().toISOString();
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
function fmtDate(s, withYear) {
  if (!s) return '';
  const d = parseD(s), t = today();
  const dd = diffDays(s, t);
  if (dd === 0) return 'اليوم'; if (dd === 1) return 'غداً'; if (dd === -1) return 'أمس';
  const y = d.getFullYear() !== new Date().getFullYear() || withYear ? ' ' + d.getFullYear() : '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${y}`;
}
function relDays(s) {
  const n = diffDays(s, today());
  if (n === 0) return 'اليوم'; if (n === 1) return 'غداً'; if (n === -1) return 'أمس';
  if (n > 1) return n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يوماً`;
  return -n <= 10 ? `قبل ${-n} أيام` : `قبل ${-n} يوماً`;
}
function fmtTime(iso) { const d = new Date(iso); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function fmtStamp(iso) { if (!iso) return ''; const d = new Date(iso); return `${fmtDate(ymd(d))} · ${fmtTime(iso)}`; }

/* ---------- العملات ---------- */
const CURRENCIES = { SAR: 'ر.س', USD: '$', EUR: '€', AED: 'د.إ', KWD: 'د.ك', BHD: 'د.ب', QAR: 'ر.ق', OMR: 'ر.ع', JOD: 'د.أ', EGP: 'ج.م', GBP: '£', TRY: '₺' };
const DEFAULT_RATES = { SAR: 1, USD: 3.75, EUR: 4.05, AED: 1.02, KWD: 12.2, BHD: 9.95, QAR: 1.03, OMR: 9.74, JOD: 5.29, EGP: 0.077, GBP: 4.75, TRY: 0.11 };
function toSAR(amount, cur) { const r = (App.rates || DEFAULT_RATES)[cur || 'SAR'] ?? 1; return (+amount || 0) * r; }
function money(v, cur = 'SAR', opts = {}) {
  const n = +v || 0;
  const digits = opts.dec ?? (Math.abs(n) >= 1000 || Number.isInteger(n) ? 0 : 2);
  const s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `<span class="num">${n < 0 ? '-' : ''}${s}</span> <small>${esc(CURRENCIES[cur] || cur)}</small>`;
}
const moneyTxt = (v, cur = 'SAR') => `${(+v || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${CURRENCIES[cur] || cur}`;

/* ---------- الأيقونات ---------- */
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M16 15h2"/><path d="M6 6V5a2 2 0 0 1 2-2h9"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  tasks: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/>',
  spark: '<path d="M12 3c.5 4.5 2.5 6.5 7 7-4.5.5-6.5 2.5-7 7-.5-4.5-2.5-6.5-7-7 4.5-.5 6.5-2.5 7-7z"/><path d="M19 3v4M17 5h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  back: '<path d="m9 5 7 7-7 7"/>',
  chev: '<path d="m15 5-7 7 7 7"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10h14V9"/><path d="M10 13h4"/>',
  clip: '<path d="m20 11.5-8.2 8.2a5 5 0 0 1-7-7L13 4.5a3.4 3.4 0 0 1 4.8 4.8l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1"/><path d="M9.5 15.5a3.5 3.5 0 0 0 5 0"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  down: '<path d="M12 4v11M7 10.5l5 5 5-5"/><path d="M5 20h14"/>',
  up: '<path d="M12 16V5M7 9.5l5-5 5 5"/><path d="M5 20h14"/>',
  repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  img: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="9.5" r="1.6"/><path d="m4 17 5-5 4 4 2.5-2.5L20 18"/>',
  note: '<path d="M5 4h14v16H5z"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
  wrench: '<path d="M14.5 5.5a4 4 0 0 0 4.8 5.2L12 18a2.1 2.1 0 0 1-3-3l7.3-7.3a4 4 0 0 1-1.8-2.2z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  send: '<path d="M20 4 3 11l7 2.5L12.5 21z"/><path d="m20 4-10 9.5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  in: '<path d="M12 4v13M6.5 11.5 12 17l5.5-5.5"/>',
  out: '<path d="M12 20V7M6.5 12.5 12 7l5.5 5.5"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8" cy="8" r="1.4"/>',
  cart: '<path d="M3 4h2.5l2 11h10.5l2-8H6.5"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  food: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2 1.5-3 4-3 7v4h3"/>',
  car: '<path d="M5 16.5V12l2-5h10l2 5v4.5"/><path d="M3.5 12h17v4.5h-17z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  game: '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="17.5" cy="13.5" r=".9"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  house: '<path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 9.5h5v5h-5zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  plane: '<path d="M21 15.5 13.5 11V5a1.5 1.5 0 0 0-3 0v6L3 15.5V17l7.5-2.5V19L8 20.5V22l4-1 4 1v-1.5L13.5 19v-4.5L21 17z"/>',
  dots: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v5M17.5 9.5v5"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
  github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  server: '<rect x="3.5" y="4" width="17" height="7" rx="2"/><rect x="3.5" y="13" width="17" height="7" rx="2"/><path d="M7.5 7.5h.01M7.5 16.5h.01"/>',
  db: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
  pen: '<path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 1.8"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.dots}</svg>`;

/* ---------- واجهة: توست، حوار، أوراق ---------- */
let toastT;
function toast(msg) {
  $('.toast')?.remove(); clearTimeout(toastT);
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  toastT = setTimeout(() => t.remove(), 2400);
}
function confirmDlg(title, text, okLabel = 'حذف', danger = true) {
  return new Promise(res => {
    const s = document.createElement('div'); s.className = 'scrim'; s.style.alignItems = 'center';
    s.innerHTML = `<div class="dlg" role="alertdialog"><h4>${esc(title)}</h4><p>${esc(text)}</p><div class="acts"><button class="btn sec" data-r="0">إلغاء</button><button class="btn ${danger ? 'dng' : ''}" data-r="1">${esc(okLabel)}</button></div></div>`;
    s.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === s) { s.remove(); res(b?.dataset.r === '1'); } });
    $('#layer').appendChild(s);
  });
}
function promptDlg(title, text, { type = 'text', placeholder = '', value = '' } = {}) {
  return new Promise(res => {
    const s = document.createElement('div'); s.className = 'scrim'; s.style.alignItems = 'center';
    s.innerHTML = `<form class="dlg"><h4>${esc(title)}</h4><p>${esc(text)}</p><div class="fg" style="background:var(--card2)"><div class="f"><input type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}" autocomplete="off"></div></div><div class="acts"><button type="button" class="btn sec" data-r="0">إلغاء</button><button class="btn">متابعة</button></div></form>`;
    const f = s.querySelector('form'), inp = s.querySelector('input');
    f.addEventListener('submit', e => { e.preventDefault(); s.remove(); res(inp.value); });
    s.querySelector('[data-r]').onclick = () => { s.remove(); res(null); };
    $('#layer').appendChild(s); setTimeout(() => inp.focus(), 50);
  });
}

/* ورقة منبثقة عامة */
const Sheets = [];
function openSheet({ title, left = 'إلغاء', right = null, onRight, body, full = false, onMount, onClose }) {
  const s = document.createElement('div'); s.className = 'scrim';
  s.innerHTML = `<div class="sheet ${full ? 'full' : ''}" role="dialog" aria-label="${esc(title)}"><header><button data-x>${esc(left)}</button><h3>${esc(title)}</h3><button data-ok ${right ? '' : 'style="visibility:hidden"'}>${esc(right || '')}</button></header><div class="body"></div></div>`;
  const api = {
    el: s, body: s.querySelector('.body'),
    close() { s.remove(); const i = Sheets.indexOf(api); if (i >= 0) Sheets.splice(i, 1); onClose?.(); },
    set(html) { api.body.innerHTML = html; },
  };
  if (typeof body === 'string') api.body.innerHTML = body;
  s.querySelector('[data-x]').onclick = () => api.close();
  s.querySelector('[data-ok]').onclick = () => onRight?.(api);
  s.addEventListener('click', e => { if (e.target === s) api.close(); });
  $('#layer').appendChild(s); Sheets.push(api);
  onMount?.(api);
  return api;
}
function closeAllSheets() { while (Sheets.length) Sheets[Sheets.length - 1].close(); }

/* ---------- نماذج عامة ---------- */
/* field: {k,label,type:text|textarea|number|money|date|time|datetime|select|opts|toggle|tags,options:[[v,l]],ph,req,col,hint,show(vals)} */
function fieldHTML(f, v) {
  const id = 'f_' + f.k;
  const val = v ?? f.def ?? '';
  const ph = esc(f.ph || '');
  switch (f.type) {
    case 'textarea': return `<div class="f col"><label for="${id}">${esc(f.label)}</label><textarea id="${id}" name="${f.k}" placeholder="${ph}" ${f.mono ? 'dir="ltr" style="font-family:ui-monospace,Menlo,monospace;font-size:14px;text-align:left"' : ''}>${esc(val)}</textarea></div>`;
    case 'select': return `<div class="f"><label for="${id}">${esc(f.label)}</label><select id="${id}" name="${f.k}">${f.options.map(([o, l]) => `<option value="${esc(o)}" ${String(o) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${ic('chev', 's')}</div>`;
    case 'opts': return `<div class="f col"><label>${esc(f.label)}</label><div class="opts" data-opts="${f.k}">${f.options.map(([o, l]) => `<button type="button" data-v="${esc(o)}" class="${String(o) === String(val) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div><input type="hidden" name="${f.k}" value="${esc(val)}"></div>`;
    case 'toggle': return `<div class="f"><label style="width:auto;flex:1;color:var(--ink)" for="${id}">${esc(f.label)}</label><span class="tg"><input type="checkbox" id="${id}" name="${f.k}" ${val ? 'checked' : ''}><span></span></span></div>`;
    case 'money': {
      const cur = f.curVal || 'SAR';
      return `<div class="f"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.k}" type="text" inputmode="decimal" placeholder="0.00" value="${esc(val)}" style="font-size:20px;font-weight:600" dir="ltr"><select class="cur" name="${f.curKey || 'currency'}">${Object.keys(CURRENCIES).map(c => `<option ${c === cur ? 'selected' : ''}>${c}</option>`).join('')}</select></div>`;
    }
    case 'number': return `<div class="f"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.k}" type="text" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="${ph}" value="${esc(val)}"></div>`;
    case 'date': return `<div class="f"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.k}" type="date" value="${esc(val)}"></div>`;
    case 'time': return `<div class="f"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.k}" type="time" value="${esc(val)}"></div>`;
    case 'datetime': return `<div class="f"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.k}" type="datetime-local" value="${esc(val)}"></div>`;
    case 'info': return `<div class="f"><label>${esc(f.label)}</label><span style="flex:1">${f.html}</span></div>`;
    default: return `<div class="f"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.k}" type="${f.type === 'url' ? 'url' : 'text'}" placeholder="${ph}" value="${esc(val)}" autocomplete="off" ${f.type === 'url' ? 'dir="ltr" style="text-align:right"' : ''}></div>`;
  }
}
/* groups: array of arrays of fields */
function openForm({ title, groups, values = {}, onSave, onDelete, deleteLabel = 'حذف', extra = '', saveLabel = 'حفظ' }) {
  const curOf = f => values[f.curKey || 'currency'] || f.curDef || App.settings.currency || 'SAR';
  const html = () => `<form autocomplete="off">${groups.map(g => {
    if (g.hint) return `<p class="hint">${esc(g.hint)}</p>`;
    return `<div class="fg">${g.map(f => fieldHTML(f.type === 'money' ? { ...f, curVal: curOf(f) } : f, values[f.k])).join('')}</div>`;
  }).join('')}${extra}${onDelete ? `<button type="button" class="btn dng w" data-del style="margin-top:14px">${ic('trash', 's')} ${esc(deleteLabel)}</button>` : ''}</form>`;
  const sh = openSheet({
    title, right: saveLabel, body: html(),
    onRight: async api => {
      const form = api.body.querySelector('form');
      const fd = new FormData(form); const out = {};
      for (const g of groups) if (Array.isArray(g)) for (const f of g) {
        if (f.type === 'info') continue;
        if (f.type === 'toggle') out[f.k] = form.querySelector(`[name="${f.k}"]`)?.checked ? 1 : 0;
        else out[f.k] = (fd.get(f.k) ?? '').toString().trim();
        if (f.type === 'money') { out[f.curKey || 'currency'] = fd.get(f.curKey || 'currency'); }
        if (f.type === 'money' || f.type === 'number') { out[f.k] = out[f.k] === '' ? '' : normNum(out[f.k]); }
        if (f.req && (out[f.k] === '' || out[f.k] == null || Number.isNaN(out[f.k]))) { toast(`أدخل ${f.label}`); form.querySelector(`[name="${f.k}"]`)?.focus(); return; }
      }
      try { const r = await onSave(out, api); if (r !== false) api.close(); } catch (e) { console.error(e); toast('تعذّر الحفظ: ' + e.message); }
    },
  });
  sh.body.addEventListener('click', async e => {
    const ob = e.target.closest('[data-opts] button');
    if (ob) { const w = ob.parentElement; $$('button', w).forEach(b => b.classList.toggle('on', b === ob)); w.nextElementSibling.value = ob.dataset.v; }
    if (e.target.closest('[data-del]')) { if (await confirmDlg('تأكيد الحذف', 'لا يمكن التراجع عن هذه العملية.')) { await onDelete(); sh.close(); } }
  });
  return sh;
}
/* تحويل الأرقام العربية/الهندية إلى لاتينية */
function normDigits(s) { return String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); }
function normNum(s) { const t = normDigits(s).replace(/[٬,\s]/g, '').replace('٫', '.'); const n = parseFloat(t); return Number.isFinite(n) ? n : NaN; }

/* أدوات ملفات */
function b64FromBytes(u8) { let s = ''; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
function bytesFromB64(b) { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function pickFile(accept = '*/*', multiple = false) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple;
    i.style.display = 'none'; document.body.appendChild(i);
    i.onchange = () => { res([...i.files]); i.remove(); };
    i.click();
  });
}
async function saveFile(filename, data, mime = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  try {
    const dl = window.claude ? await Promise.race([window.claude.use('downloads'), sleep(1500).then(() => null)]) : null;
    if (dl) { await dl.save({ filename, data: blob }); return true; }
  } catch (e) { if (e?.code === 'declined' || /declin|cancel/i.test(e?.message || '')) return false; }
  // iOS: مشاركة الملف عبر ورقة المشاركة إن أمكن
  try {
    const file = new File([blob], filename, { type: mime });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: filename }); return true; }
  } catch (e) { if (e.name === 'AbortError') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return true;
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('تم النسخ'); } catch { toast('تعذّر النسخ'); } }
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
/* ========== مصروفي: الأدوات ========== */
const CAT_COLORS = ['#E4572E', '#F3A712', '#29335C', '#669BBC', '#A8C686', '#D1495B', '#7B5EA7', '#00A6A6', '#EDAE49', '#3D5A80', '#8D6A9F', '#8B8C89'];
let _cats = null;
function cats() { return (_cats ||= q('SELECT * FROM categories ORDER BY sort,id')); }
const invalidateCats = () => { _cats = null; };
function cat(id) { return cats().find(c => c.id === id) || null; }
function catColor(id) { const i = cats().findIndex(c => c.id === id); return CAT_COLORS[(i < 0 ? 11 : i) % CAT_COLORS.length]; }
function catIdByName(n) { return cats().find(c => c.name === n)?.id || cats().find(c => c.name === 'أخرى')?.id; }

function periodRange(kind, off = 0) {
  const d = new Date();
  if (kind === 'week') {
    const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay() + off * 7);
    const e = new Date(s); e.setDate(s.getDate() + 6);
    return { from: ymd(s), to: ymd(e), label: `${s.getDate()} ${MONTHS[s.getMonth()]} – ${e.getDate()} ${MONTHS[e.getMonth()]}`, kind };
  }
  if (kind === 'year') { const y = d.getFullYear() + off; return { from: `${y}-01-01`, to: `${y}-12-31`, label: String(y), kind }; }
  const s = new Date(d.getFullYear(), d.getMonth() + off, 1), e = new Date(s.getFullYear(), s.getMonth() + 1, 0);
  return { from: ymd(s), to: ymd(e), label: `${MONTHS[s.getMonth()]} ${s.getFullYear()}`, kind: 'month' };
}
function txBetween(from, to, type) { return q(`SELECT * FROM transactions WHERE date BETWEEN ? AND ? ${type ? 'AND type=?' : ''} ORDER BY date DESC, id DESC`, type ? [from, to, type] : [from, to]); }
const sumSAR = rows => rows.reduce((a, r) => a + toSAR(r.amount, r.currency), 0);
function monthTotals(off = 0) { const p = periodRange('month', off); const r = txBetween(p.from, p.to); return { inc: sumSAR(r.filter(x => x.type === 'income')), exp: sumSAR(r.filter(x => x.type === 'expense')), rows: r, p }; }

/* الاشتراكات */
function cycleDays(s) { return { weekly: 7, monthly: 30.44, quarterly: 91.31, semiannual: 182.62, yearly: 365.25, custom: +s.custom_days || 30 }[s.cycle] || 30.44; }
function monthlyCost(s) { const a = toSAR(s.amount, s.currency); return { weekly: a * 52 / 12, monthly: a, quarterly: a / 3, semiannual: a / 6, yearly: a / 12 }[s.cycle] ?? a * 30.44 / (+s.custom_days || 30); }
function nextAfter(date, s) {
  switch (s.cycle) {
    case 'weekly': return addDays(date, 7); case 'monthly': return addMonths(date, 1); case 'quarterly': return addMonths(date, 3);
    case 'semiannual': return addMonths(date, 6); case 'yearly': return addMonths(date, 12); default: return addDays(date, Math.max(1, +s.custom_days || 30));
  }
}
const liveSubs = () => q("SELECT * FROM subscriptions WHERE status IN ('active','trial') ORDER BY next_date");
function subsMonthly() { return liveSubs().filter(s => s.status === 'active' || (s.trial_end && s.trial_end <= addDays(today(), 30))).reduce((a, s) => a + monthlyCost(s), 0); }
/* تسجيل الدفعات المستحقة تلقائياً وتقديم الموعد التالي */
function processSubscriptions() {
  const t = today(); let n = 0;
  for (const s of liveSubs()) {
    if (s.status === 'trial') { if (s.trial_end && s.trial_end < t) { update('subscriptions', s.id, { status: 'active' }); s.status = 'active'; if (!s.next_date || s.next_date < s.trial_end) s.next_date = s.trial_end; } else continue; }
    let next = s.next_date, guard = 0;
    while (next && next <= t && guard++ < 60) { recordSubPayment(s, next); next = nextAfter(next, s); n++; }
    if (next !== s.next_date) update('subscriptions', s.id, { next_date: next });
  }
  return n;
}
function recordSubPayment(s, date) {
  let txId = null;
  if (s.auto_tx) txId = insert('transactions', { type: 'expense', amount: s.amount, currency: s.currency, category_id: s.category_id || catIdByName('التقنية'), merchant: s.name, date, method: s.method, note: 'دفعة اشتراك', source: 'subscription', sub_id: s.id, created_at: nowISO() });
  insert('sub_payments', { sub_id: s.id, amount: s.amount, currency: s.currency, date, tx_id: txId });
}

/* تخمين التصنيف */
const CAT_RULES = [
  ['المطاعم', /مطعم|كافي|كوفي|café|cafe|coffee|starbucks|ستاربكس|mcdonald|ماكدونالد|kfc|البيك|albaik|hunger|هنقر|jahez|جاهز|مرسول|marsool|keeta|كيتا|توصيل|burger|برجر|pizza|بيتزا|shawarma|شاورما|dunkin|tim hortons|barns|بارنز|كودو|kudu|restaurant/i],
  ['المقاضي', /بنده|panda|الدانوب|danube|تميمي|tamimi|كارفور|carrefour|lulu|لولو|othaim|العثيم|نينجا|ninja|سوبرماركت|supermarket|ماركت|market|hyper|هايبر|nana|نعناع|بقالة|grocery/i],
  ['المواصلات', /uber|أوبر|اوبر|careem|كريم|بنزين|محطة|petrol|fuel|aldrees|الدريس|ساسكو|sasco|نفط|parking|موقف|بولت|bolt|jeeny|جيني|رحلة|قطار|سار|metro|مترو/i],
  ['التسوق', /amazon|أمازون|امازون|noon|نون|shein|شي ان|ikea|ايكيا|extra|اكسترا|jarir|جرير|mall|مول|namshi|نمشي|centrepoint|سنتربوينت|zara|زارا|h&m|ملابس/i],
  ['الترفيه', /netflix|نتفلكس|شاهد|shahid|spotify|سبوتيفاي|anghami|أنغامي|cinema|سينما|vox|muvi|موفي|playstation|بلايستيشن|steam|xbox|nintendo|osn|disney|youtube premium|ترفيه/i],
  ['الصحة', /صيدلي|pharmacy|النهدي|nahdi|الدواء|aldawaa|مستشفى|hospital|clinic|عيادة|مستوصف|طبي|dental|أسنان|gym|نادي|fitness/i],
  ['التعليم', /udemy|coursera|جامعة|university|مدرسة|school|course|دورة|كتاب|book|kindle|duolingo|تعليم/i],
  ['الفواتير', /\bstc\b|اس تي سي|موبايلي|mobily|زين|\bzain\b|كهرباء|electric|مياه|water|سداد|sadad|فاتورة|bill|انترنت|internet|ابشر|absher|رسوم/i],
  ['السكن', /إيجار|ايجار|rent|عقار|سكن|ejar|ايجار|شقة|صيانة منزل/i],
  ['التقنية', /apple\.com|itunes|app store|icloud|google|microsoft|aws|amazon web|github|openai|chatgpt|anthropic|claude|digitalocean|adobe|figma|notion|vercel|netlify|cloudflare|godaddy|namecheap|jetbrains|cursor|canva/i],
  ['السفر', /فندق|hotel|booking|airbnb|طيران|airline|saudia|السعودية للطيران|flynas|ناس|flyadeal|أديل|expedia|agoda|marriott|hilton|almosafer|المسافر|تأشيرة|visa fee/i],
];
function guessCategory(text) { for (const [n, re] of CAT_RULES) if (re.test(text || '')) return catIdByName(n); return catIdByName('أخرى'); }

/* ========== تحليل رسائل البنوك ========== */
const BANKS = [['الراجحي', /راجحي|rajhi/i], ['البنك الأهلي', /الأهلي|الاهلي|snb|alahli|ncb/i], ['بنك الرياض', /بنك الرياض|riyad ?bank/i], ['الإنماء', /الإنماء|الانماء|alinma/i], ['البلاد', /البلاد|albilad/i], ['ساب', /\bساب\b|\bsabb?\b/i], ['الجزيرة', /الجزيرة|aljazira|\bbaj\b/i], ['العربي الوطني', /العربي الوطني|\banb\b/i], ['الفرنسي', /الفرنسي|\bbsf\b|fransi/i], ['STC Bank', /stc ?bank|stc ?pay|اس تي سي باي/i], ['D360', /d360|دال/i], ['urpay', /urpay|يور ?باي/i], ['tiqmo', /tiqmo|تيقمو/i], ['البنك العربي', /arab bank|البنك العربي/i], ['بنك الإسكان', /الإسكان|الاسكان|housing bank/i]];
const CUR_RE = '(SAR|USD|EUR|AED|KWD|BHD|QAR|OMR|JOD|EGP|GBP|TRY|SR|ر\\.?\\s?س|ريال|رس|دولار|يورو|درهم|دينار|\\$|€|£)';
function normCur(c) {
  if (!c) return null; c = c.trim();
  if (/^(SAR|SR|ر\.?\s?س|ريال|رس)$/i.test(c)) return 'SAR';
  if (/^(USD|\$|دولار)$/i.test(c)) return 'USD'; if (/^(EUR|€|يورو)$/i.test(c)) return 'EUR'; if (/^(GBP|£)$/i.test(c)) return 'GBP';
  if (/^(AED|درهم)$/i.test(c)) return 'AED'; if (/^دينار$/.test(c)) return 'JOD';
  return CURRENCIES[c.toUpperCase()] ? c.toUpperCase() : null;
}
/* تاريخ مرن: يختار التفسير الأقرب لليوم */
function parseFlexDate(s) {
  if (!s) return null; s = normDigits(String(s)).trim();
  let m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) {
    const [a, b, c] = [+m[1], +m[2], +m[3]];
    const cands = [];
    if (m[3].length === 4) { cands.push(valid(c, b, a), valid(c, a, b)); }
    else { cands.push(valid(2000 + c, b, a), valid(2000 + a, b, c), valid(2000 + c, a, b)); }
    const t = new Date(); const ok = cands.filter(Boolean).filter(x => parseD(x) <= new Date(t.getTime() + 2 * 864e5));
    ok.sort((x, y) => Math.abs(parseD(x) - t) - Math.abs(parseD(y) - t));
    return ok[0] || cands.find(Boolean) || null;
  }
  const mn = s.match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{2,4})?/i);
  if (mn) { const mi = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(mn[2].toLowerCase()) / 3 + 1; const y = mn[3] ? (+mn[3] < 100 ? 2000 + +mn[3] : +mn[3]) : new Date().getFullYear(); return valid(y, mi, +mn[1]); }
  return null;
  function valid(y, mo, d) { if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null; const dt = new Date(y, mo - 1, d); return dt.getMonth() === mo - 1 ? ymd(dt) : null; }
}
function smsHash(raw) { const t = normDigits(raw).replace(/\s+/g, ' ').trim(); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return 'sms:' + (h >>> 0).toString(36) + ':' + t.length; }
function parseBankSMS(raw) {
  const text = normDigits(raw).replace(/‏|‎/g, '');
  const lines = text.split(/\r?\n|;(?=\s*\S)/).map(l => l.trim()).filter(Boolean);
  const r = { amount: null, currency: 'SAR', merchant: '', date: null, type: 'expense', bank: '', method: '', card: '', confidence: 0 };
  for (const [n, re] of BANKS) if (re.test(text)) { r.bank = n; break; }
  const incRe = /(إيداع|ايداع|حوالة واردة|واردة|راتب|استرداد|استرجاع|مرتجع|إضافة|credited|deposit|received|refund|incoming|salary)/i;
  const expRe = /(شراء|خصم|سحب|مدفوعات|سداد|دفع|حوالة صادرة|صادرة|purchase|debited|withdraw|payment|spent|\bpos\b|online|اونلاين|إنترنت)/i;
  const iI = text.search(incRe), iE = text.search(expRe);
  if (iI >= 0 && (iE < 0 || iI < iE)) r.type = 'income';
  // المبلغ — نتجاهل أسطر الرصيد
  const usable = lines.filter(l => !/(رصيد|balance|المتاح|available|avl|bal)/i.test(l)).join('\n');
  const tries = [
    new RegExp(`(?:المبلغ|مبلغ|بمبلغ|بقيمة|قيمة|amount|amt)\\s*[:：]?\\s*${CUR_RE}?\\s*([\\d,]+(?:\\.\\d+)?)\\s*${CUR_RE}?`, 'i'),
    new RegExp(`${CUR_RE}\\s*([\\d,]+(?:\\.\\d+)?)`, 'i'),
    new RegExp(`([\\d,]+(?:\\.\\d+)?)\\s*${CUR_RE}`, 'i'),
  ];
  for (const [i, re] of tries.entries()) {
    const m = usable.match(re) || (i === 2 ? text.match(re) : null);
    if (!m) continue;
    let num, cur;
    if (i === 0) { num = m[2]; cur = m[1] || m[3]; } else if (i === 1) { cur = m[1]; num = m[2]; } else { num = m[1]; cur = m[2]; }
    const v = parseFloat(num.replace(/,/g, ''));
    if (v > 0) { r.amount = v; r.currency = normCur(cur) || 'SAR'; r.confidence += 40; break; }
  }
  // الجهة
  const mKeys = r.type === 'income' ? /^(?:من|المرسل|from|sender)\s*[:：]?\s*(.+)/i : /^(?:لدى|عند|من متجر|المتجر|التاجر|إلى|الى|المستفيد|at|merchant|to|beneficiary)\s*[:：]?\s*(.+)/i;
  for (const l of lines) { const m = l.match(mKeys); if (m && !/^\d/.test(m[1]) && !/بطاقة|حساب|card|account/i.test(m[1])) { r.merchant = m[1]; break; } }
  if (!r.merchant) {
    const keys = r.type === 'income' ? '(?:من|from|المرسل)' : '(?:لدى|عند|من|at|to|إلى|الى|المستفيد)';
    const re = new RegExp(`(?:^|[\\s:،,])${keys}\\s*[:：]?\\s+([^\\n]{2,60}?)(?=\\s+(?:بتاريخ|في|on|via|using|with|بواسطة|عبر|بطاقة|card|رصيد|balance|ref)(?=[\\s:：]|$)|\\s+\\d{1,4}[-/]|[.،,;\\n]|$)`, 'i');
    const cands = []; let m; const g = new RegExp(re.source, 'gi');
    while ((m = g.exec(text))) cands.push(m[1].trim());
    r.merchant = cands.find(c => !/^(بطاقة|حساب|card|account|رصيد|\d)/i.test(c) && !/^(SAR|USD|ريال|ر\.س)\b/i.test(c)) || '';
  }
  r.merchant = r.merchant.replace(/\s+(في|on|بتاريخ)\s*[:：]?\s*\d.*$/i, '').replace(/[\s:،,.-]+$/, '').slice(0, 60).trim();
  if (r.merchant) r.confidence += 25;
  // التاريخ
  r.date = parseFlexDate(text); if (r.date) r.confidence += 20; else r.date = today();
  // وسيلة الدفع والبطاقة
  if (/apple ?pay|أبل ?باي|ابل ?باي/i.test(text)) r.method = 'Apple Pay';
  else if (/مدى|mada/i.test(text)) r.method = 'مدى';
  else if (/ائتمان|credit|visa|فيزا|ماستر|master/i.test(text)) r.method = 'بطاقة ائتمانية';
  else if (/حوال|تحويل|transfer/i.test(text)) r.method = 'تحويل بنكي';
  else if (/سحب|atm|صراف/i.test(text)) r.method = 'نقداً';
  else if (/stc ?pay/i.test(text)) r.method = 'STC Pay';
  const c = text.match(/(?:بطاقة|البطاقة|card|حساب|الحساب|account|acc)[^\d\n]{0,14}[*xX•]*\s*(\d{4})\b/i); if (c) r.card = c[1];
  r.typeLabel = /حوال|تحويل|transfer/i.test(text) ? (r.type === 'income' ? 'حوالة واردة' : 'حوالة صادرة') : /سحب|withdraw|atm/i.test(text) ? 'سحب نقدي' : /سداد|bill|فاتور/i.test(text) ? 'سداد فاتورة' : r.type === 'income' ? 'إيداع' : 'شراء';
  if (r.type === 'expense') { const other = catIdByName('أخرى'); r.category_id = guessCategory(r.merchant); if (r.category_id === other) r.category_id = guessCategory(text); }
  r.confidence += r.bank ? 15 : 0;
  r.hash = smsHash(raw);
  if (/(رمز|كلمة المرور|كلمة السر|التحقق|لا تشارك|OTP|one.?time|verification|passcode|\bcode\b)/i.test(text)) r.skip = 'رمز تحقق';
  else if (/(مرفوض|رُفض|رفض|لم تتم|فشل|declined|rejected|failed|insufficient|غير كاف)/i.test(text)) r.skip = 'عملية مرفوضة';
  return r;
}
function splitMessages(text) {
  const t = text.replace(/\r/g, '').trim();
  let parts = t.split(/\n\s*(?:-{3,}|—{2,}|_{3,}|={3,}|\*{3,})\s*\n/).map(x => x.trim()).filter(Boolean);
  if (parts.length < 2) { const p2 = t.split(/\n\s*\n+/).map(x => x.trim()).filter(Boolean); if (p2.length > 1 && p2.every(x => parseBankSMS(x).amount)) parts = p2; }
  return parts;
}
function openSmsParser(prefill = '') {
  const sh = openSheet({
    title: 'رسائل البنك', right: 'تحليل', full: true,
    body: `<button class="btn w" data-clip>${ic('copy', 's')} لصق من الحافظة</button>
    <p class="hint" style="margin-top:10px">أو الصق يدوياً. يمكنك لصق عدة رسائل مرة واحدة، مفصولة بسطر «---». التحليل يتم على جهازك.</p>
    <div class="fg"><div class="f col"><textarea id="smsIn" style="min-height:170px" placeholder="شراء عبر نقاط البيع\nبطاقة: 4417 ;مدى-أبل باي\nمبلغ: SAR 45.50\nلدى: STARBUCKS\nفي: 2026-11-27 14:22">${esc(prefill)}</textarea></div></div>
    <button class="btn sec w" data-tip>${ic('repeat', 's')} طريقة الأتمتة عبر الاختصارات</button>`,
    onRight: s => analyze(s.body.querySelector('#smsIn').value),
  });
  function analyze(t) {
    t = (t || '').trim(); if (!t) return toast('الصق الرسالة أولاً');
    const parts = splitMessages(t);
    const all = parts.map(x => ({ raw: x, r: parseBankSMS(x) })).filter(x => x.r.amount);
    const parsed = all.filter(x => !x.r.skip);
    if (!all.length) return toast('لم أجد مبلغاً في النص، تأكد من لصق الرسالة كاملة');
    if (!parsed.length) return toast('الرسائل رموز تحقق أو عمليات مرفوضة — لا شيء للتسجيل');
    sh.close();
    if (parsed.length === 1 && !one('SELECT id FROM transactions WHERE hash=?', [parsed[0].r.hash])) { const r = parsed[0].r; return openTxForm(null, { ...r, source: 'sms', note: r.card ? `بطاقة ${r.card}` : '' }, `${r.bank || 'بنك غير معروف'} · ${r.typeLabel} — راجع البيانات قبل الحفظ`); }
    openSmsBatch(parsed.map(x => x.r));
  }
  sh.body.querySelector('[data-tip]').onclick = () => openShortcutGuide();
  sh.body.querySelector('[data-clip]').onclick = async () => {
    try { const t = await navigator.clipboard.readText(); if (!t?.trim()) return toast('الحافظة فارغة'); sh.body.querySelector('#smsIn').value = t; analyze(t); }
    catch { toast('لم يُسمح بقراءة الحافظة — الصق يدوياً بالضغط المطوّل'); sh.body.querySelector('#smsIn').focus(); }
  };
  if (prefill) setTimeout(() => analyze(prefill), 50);
}
async function importFromClipboard() {
  let t; try { t = await navigator.clipboard.readText(); } catch { return openSmsParser(); }
  if (!t?.trim()) return toast('الحافظة فارغة');
  openSmsParser(t);
}
A.clipImport = () => importFromClipboard();
function openSmsBatch(list) {
  const hashOf = r => r.hash;
  const seen = new Set();
  list = list.filter(r => !seen.has(r.hash) && seen.add(r.hash));
  list.forEach(r => { r.dup = !!one('SELECT id FROM transactions WHERE hash=?', [r.hash]); r.on = !r.dup; });
  const fresh = list.filter(r => !r.dup);
  if (!fresh.length) return toast('كل الرسائل مسجّلة سابقاً — لا جديد');
  list = [...fresh, ...list.filter(r => r.dup)];
  const draw = () => `<p class="hint">${list.filter(r => !r.dup).length} عملية جديدة${list.some(r => r.dup) ? ` و${list.filter(r => r.dup).length} مسجّلة سابقاً (غير محددة)` : ''}. اضغط أي عملية لتعديلها منفردة.</p>
   <div class="list">${list.map((r, i) => `<div class="row"><button class="check ${r.on ? 'on' : ''}" data-tg="${i}" aria-label="تحديد">${r.on ? ic('check', 's') : ''}</button>
   <button class="t" style="text-align:start" data-ed="${i}"><b>${esc(r.merchant || r.typeLabel)}</b><small>${esc([r.typeLabel, fmtDate(r.date), r.type === 'expense' ? cat(r.category_id)?.name : '', r.bank, r.dup ? 'مسجّلة سابقاً' : ''].filter(Boolean).join(' · '))}</small></button>
   <span class="amt ${r.type === 'income' ? 'in' : ''}">${r.type === 'income' ? '+' : ''}${money(r.amount, r.currency)}</span></div>`).join('')}</div>`;
  const sh = openSheet({ title: 'مراجعة العمليات', right: 'حفظ', full: true, body: draw(),
    onRight: s => {
      const sel = list.filter(r => r.on); if (!sel.length) return toast('لم تحدد أي عملية');
      sel.forEach(r => insert('transactions', { type: r.type, amount: r.amount, currency: r.currency, category_id: r.type === 'expense' ? r.category_id : null, merchant: r.merchant, date: r.date, method: r.method, bank: r.bank, note: r.card ? `بطاقة ${r.card}` : '', source: 'sms', hash: hashOf(r), created_at: nowISO() }));
      s.close(); toast(`حُفظت ${sel.length} عملية`); refresh();
    } });
  sh.body.addEventListener('click', e => {
    const tg = e.target.closest('[data-tg]'); if (tg) { const r = list[+tg.dataset.tg]; r.on = !r.on; sh.set(draw()); }
    const ed = e.target.closest('[data-ed]'); if (ed) { const i = +ed.dataset.ed; const r = list.splice(i, 1)[0]; sh.set(draw()); openTxForm(null, { ...r, source: 'sms', note: r.card ? `بطاقة ${r.card}` : '' }, `${r.bank || ''} · ${r.typeLabel}`); if (!list.length) sh.close(); }
  });
}
function openShortcutGuide() {
  const host = location.host + location.pathname.replace(/index\.html$/, '');
  openSheet({ title: 'أتمتة رسائل البنوك', full: true, body: `<div class="card prose" style="font-size:15px"><b>الفكرة:</b> كل رسالة بنك تصل تُضاف تلقائياً إلى ملاحظة «رسائل البنك» وتُنسخ كاملة للحافظة. تفتح مساحتي متى ما شئت وتضغط «استيراد رسائل البنك» مرة واحدة؛ التطبيق يسجّل الجديد فقط ويتجاهل المكرر ورموز التحقق والعمليات المرفوضة.</div>
<div class="h2">مرة واحدة: أنشئ الملاحظة</div>
<div class="card prose" style="font-size:15px">في تطبيق الملاحظات أنشئ ملاحظة عنوانها: <b>رسائل البنك</b></div>
<div class="h2">الأتمتة</div>
<div class="card prose" style="font-size:15px"><b>1.</b> الاختصارات ← الأتمتة ← + ← <b>الرسالة</b>
<b>2.</b> «الرسالة تحتوي على»: <b>مبلغ</b> ← <b>تشغيل فوراً</b> ← التالي ← أتمتة فارغة جديدة
<b>3.</b> إجراء <b>«نص»</b> واكتب فيه:
<pre class="code">---
</pre>ثم سطر جديد وأدرج متغير <b>«محتوى الرسالة»</b>
<b>4.</b> إجراء <b>«إلحاق بالملاحظة»</b> ← النص ← ملاحظة «رسائل البنك»
<b>5.</b> إجراء <b>«البحث عن الملاحظات»</b> حيث الاسم «رسائل البنك»
<b>6.</b> إجراء <b>«نسخ إلى الحافظة»</b> ← الملاحظات
<b>7.</b> (اختياري) إجراء <b>«عرض الإشعار»</b>: عملية بنكية جديدة</div>
<div class="h2">لكل البنوك</div>
<div class="card prose" style="font-size:15px">كلمة «مبلغ» تلتقط أغلب البنوك السعودية (الراجحي، الأهلي، الرياض، الإنماء، البلاد، ساب، الجزيرة، STC Bank…) لأنها تظهر حتى داخل «بمبلغ».
لبنك يرسل بالإنجليزية كرّر الأتمتة نفسها بكلمة <b>SAR</b>. لو وصلت رسالة للأتمتتين معاً، التطبيق يحذف التكرار.
لو بنك ما التُقط، أرسل لي نص رسالة منه (احذف أرقام الحساب) وأضيفه.</div>
<div class="h2">الاستخدام</div>
<div class="card prose" style="font-size:15px">افتح مساحتي ← الرئيسية ← <b>استيراد رسائل البنك</b> ← «لصق» ← راجع ← حفظ.
إذا نسخت شيئاً آخر بعد الرسالة، افتح الملاحظة وانسخها كاملة يدوياً.
امسح محتوى الملاحظة كل شهر أو شهرين بعد الاستيراد؛ القديم لن يُسجّل مرتين أصلاً.</div>
<p class="hint">لتفتح الأتمتة التطبيق مباشرة بعد كل رسالة أضف إجراء «فتح عناوين URL» بالرابط: <span dir="ltr">webapp://${esc(host)}</span> — قد لا يعمل على كل إصدارات iOS.</p>` });
}
A.copyUrl = d => copyText(d.u);

/* ========== استيراد CSV ========== */
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [',', ';', '\t', '|'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], f = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else inQ = false; } else f += c; }
    else if (c === '"') inQ = true;
    else if (c === delim) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
async function importCSV() {
  const [file] = await pickFile('.csv,text/csv,text/plain'); if (!file) return;
  let text = await file.text();
  if (/�/.test(text)) { try { text = new TextDecoder('windows-1256').decode(await file.arrayBuffer()); } catch { } }
  const rows = parseCSV(text); if (rows.length < 2) return toast('الملف لا يحتوي على بيانات');
  const head = rows[0].map(h => h.trim());
  const find = re => head.findIndex(h => re.test(h));
  const map = { date: find(/date|تاريخ/i), desc: find(/desc|details|narr|merchant|وصف|البيان|تفاصيل|الجهة|التاجر/i), amount: find(/^amount$|amount|المبلغ|مبلغ/i), debit: find(/debit|withdraw|مدين|سحب|خصم/i), credit: find(/credit|deposit|دائن|إيداع|ايداع/i), cur: find(/curr|عملة/i) };
  if (map.amount === map.debit || map.amount === map.credit) map.amount = -1;
  if (map.amount < 0 && map.debit < 0) map.amount = find(/amount|مبلغ|قيمة/i);
  const sel = (k, label) => `<div class="f"><label>${label}</label><select data-m="${k}"><option value="-1">—</option>${head.map((h, i) => `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${esc(h || 'عمود ' + (i + 1))}</option>`).join('')}</select></div>`;
  const sh = openSheet({
    title: 'استيراد CSV', right: 'استيراد', full: true,
    body: `<p class="hint">${rows.length - 1} صف في «${esc(file.name)}». حدّد الأعمدة:</p>
    <div class="fg">${sel('date', 'التاريخ')}${sel('desc', 'الوصف')}${sel('amount', 'المبلغ')}${sel('debit', 'مدين (خصم)')}${sel('credit', 'دائن (إيداع)')}${sel('cur', 'العملة')}</div>
    <div class="fg"><div class="f"><label>المبلغ الموجب</label><select data-m="sign"><option value="exp">مصروف</option><option value="inc" selected>دخل (السالب مصروف)</option></select></div></div>
    <div class="h2">معاينة</div><div class="list" id="csvPrev"></div>`,
    onRight: s => {
      const items = build(); if (!items.length) return toast('لا توجد صفوف صالحة');
      let added = 0, dup = 0;
      for (const it of items) { if (one('SELECT id FROM transactions WHERE hash=?', [it.hash])) { dup++; continue; } insert('transactions', it); added++; }
      s.close(); toast(`تم استيراد ${added} عملية${dup ? ` (تجاهل ${dup} مكررة)` : ''}`); refresh();
      if (detectSubscriptions().length) setTimeout(() => { toast('اكتشفت اشتراكات محتملة — راجعها في الاشتراكات'); }, 2600);
    },
  });
  const m = () => Object.fromEntries($$('[data-m]', sh.body).map(s => [s.dataset.m, s.dataset.m === 'sign' ? s.value : +s.value]));
  function build() {
    const mm = m(), out = [];
    for (const r of rows.slice(1)) {
      const date = parseFlexDate(r[mm.date]); if (!date) continue;
      let amt = 0, type = 'expense';
      const n = x => normNum(String(x ?? '').replace(/[^\d.,\-٠-٩٫]/g, ''));
      if (mm.debit >= 0 || mm.credit >= 0) {
        const d = Math.abs(n(r[mm.debit]) || 0), c = Math.abs(n(r[mm.credit]) || 0);
        if (c > 0) { amt = c; type = 'income'; } else { amt = d; type = 'expense'; }
      }
      if (!amt && mm.amount >= 0) { const v = n(r[mm.amount]); if (!v) continue; amt = Math.abs(v); type = (v > 0) === (mm.sign === 'inc') ? 'income' : 'expense'; }
      if (!amt) continue;
      const desc = (r[mm.desc] || '').trim().slice(0, 80);
      const cur = normCur(r[mm.cur]) || 'SAR';
      out.push({ type, amount: amt, currency: cur, category_id: type === 'expense' ? guessCategory(desc) : null, merchant: desc, date, source: 'csv', hash: `${date}|${amt}|${desc}`, created_at: nowISO() });
    }
    return out;
  }
  const prev = () => { const it = build(); $('#csvPrev', sh.body).innerHTML = it.slice(0, 8).map(txRow).join('') || '<div class="empty">لا توجد صفوف مطابقة</div>'; };
  sh.body.addEventListener('change', prev); prev();
}

/* ========== اكتشاف الاشتراكات المحتملة ========== */
function normMerchant(s) { return String(s || '').toLowerCase().replace(/[\d*#]+/g, '').replace(/\b(pos|purchase|online|www|com|sa|ksa|inc|llc)\b/g, '').replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 24); }
function detectSubscriptions() {
  const rows = q("SELECT * FROM transactions WHERE type='expense' AND sub_id IS NULL AND date >= ? ORDER BY date", [addDays(today(), -400)]);
  const groups = {};
  for (const r of rows) { const k = normMerchant(r.merchant); if (k.length < 2) continue; (groups[k] ||= []).push(r); }
  const existing = q('SELECT name FROM subscriptions').map(s => normMerchant(s.name));
  const dismissed = new Set(q('SELECT key FROM dismissed').map(r => r.key));
  const out = [];
  for (const [k, g] of Object.entries(groups)) {
    if (g.length < 2 || dismissed.has('sub:' + k) || existing.some(e => e && (k.includes(e) || e.includes(k)))) continue;
    const amts = g.map(x => toSAR(x.amount, x.currency)); const avg = amts.reduce((a, b) => a + b, 0) / amts.length;
    if (amts.some(a => Math.abs(a - avg) > avg * 0.12 + 1)) continue;
    const gaps = g.slice(1).map((x, i) => diffDays(x.date, g[i].date)).filter(x => x > 0);
    if (!gaps.length) continue;
    const med = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
    const cyc = med >= 6 && med <= 8 ? 'weekly' : med >= 26 && med <= 34 ? 'monthly' : med >= 84 && med <= 97 ? 'quarterly' : med >= 172 && med <= 192 ? 'semiannual' : med >= 350 && med <= 380 ? 'yearly' : null;
    if (!cyc) continue;
    const last = g[g.length - 1];
    out.push({ key: k, name: last.merchant, amount: last.amount, currency: last.currency, cycle: cyc, count: g.length, last: last.date, next_date: nextAfter(last.date, { cycle: cyc }), method: last.method, category_id: last.category_id, txIds: g.map(x => x.id) });
  }
  return out;
}

/* ========== التقويم (ICS) ========== */
function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n'); }
function makeICS(evts) {
  const st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MySpace//AR', 'CALSCALE:GREGORIAN'];
  for (const e of evts) {
    L.push('BEGIN:VEVENT', `UID:${e.uid}@myspace`, `DTSTAMP:${st}`, `SUMMARY:${icsEscape(e.title)}`);
    if (e.time) { const d = e.date.replace(/-/g, '') + 'T' + e.time.replace(':', '') + '00'; L.push(`DTSTART:${d}`, `DURATION:PT30M`); }
    else { L.push(`DTSTART;VALUE=DATE:${e.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, '')}`); }
    if (e.rrule) L.push(`RRULE:${e.rrule}`);
    if (e.desc) L.push(`DESCRIPTION:${icsEscape(e.desc)}`);
    for (const a of e.alarms || []) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(e.title)}`, `TRIGGER:${a}`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.join('\r\n');
}
function subICS(s) {
  const rr = { weekly: 'FREQ=WEEKLY', monthly: 'FREQ=MONTHLY', quarterly: 'FREQ=MONTHLY;INTERVAL=3', semiannual: 'FREQ=MONTHLY;INTERVAL=6', yearly: 'FREQ=YEARLY', custom: `FREQ=DAILY;INTERVAL=${+s.custom_days || 30}` }[s.cycle];
  const rd = +s.remind_days || 1;
  return { uid: 'sub' + s.id, title: `تجديد ${s.name} — ${moneyTxt(s.amount, s.currency)}`, date: s.status === 'trial' && s.trial_end ? s.trial_end : s.next_date, rrule: s.status === 'trial' ? null : rr, alarms: [`-PT${rd * 24 - 9}H`], desc: 'من تطبيق مساحتي' };
}
/* ========== مصروفي: الشاشات ========== */
function txRow(t) {
  const c = cat(t.category_id); const inc = t.type === 'income';
  return `<button class="row" data-a="editTx" data-id="${t.id ?? ''}"><span class="dot ${inc ? 'g' : 'n'}" style="${!inc && c ? `color:${catColor(c.id)}` : ''}">${ic(inc ? 'in' : (c?.icon || 'dots'))}</span>
  <div class="t"><b>${esc(t.merchant || (inc ? 'دخل' : c?.name || 'مصروف'))}</b><small>${esc([inc ? 'دخل' : c?.name, fmtDate(t.date), t.method].filter(Boolean).join(' · '))}</small></div>
  <span class="amt ${inc ? 'in' : 'out'}">${inc ? '+' : ''}${money(t.amount, t.currency)}</span></button>`;
}
const MTABS = [['overview', 'نظرة عامة'], ['tx', 'العمليات'], ['subs', 'الاشتراكات'], ['reports', 'التقارير'], ['budget', 'الميزانية']];
V.money = () => `<div class="head"><div><div class="sub">${esc(periodRange('month').label)}</div><div class="big">مصروفي</div></div><div class="acts"><button class="iconbtn" data-a="smsParse" aria-label="لصق رسالة بنك">${ic('msg')}</button><button class="iconbtn" data-a="csvImport" aria-label="استيراد CSV">${ic('up')}</button></div></div>
  <div class="seg" style="margin:0 0 12px">${MTABS.map(([k, l]) => `<button data-a="mtab" data-k="${k}" class="${UI.moneyTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${({ overview: moneyOverview, tx: moneyTx, subs: moneySubs, reports: moneyReports, budget: moneyBudget })[UI.moneyTab]()}`;
A.mtab = d => { UI.moneyTab = d.k; render(); };
A.smsParse = () => openSmsParser();
A.csvImport = () => importCSV();

function budgetStatus() {
  const p = periodRange('month'); const out = [];
  for (const c of cats()) {
    if (!(c.budget > 0)) continue;
    const spent = sumSAR(q("SELECT amount,currency FROM transactions WHERE type='expense' AND category_id=? AND date BETWEEN ? AND ?", [c.id, p.from, p.to]));
    out.push({ c, spent, pct: spent / c.budget * 100 });
  }
  return out;
}
function moneyOverview() {
  const m = monthTotals(0), prev = monthTotals(-1);
  const net = m.inc - m.exp;
  const dayOfMonth = new Date().getDate(), daysIn = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const totBudget = cats().reduce((a, c) => a + (+c.budget || 0), 0);
  const warn = budgetStatus().filter(b => b.pct >= 80);
  const recent = q('SELECT * FROM transactions ORDER BY date DESC, id DESC LIMIT 6');
  const sugg = detectSubscriptions().length;
  const ch = prev.exp ? (m.exp - prev.exp) / prev.exp * 100 : null;
  return `<div class="hero"><div class="k">مصروفات ${esc(m.p.label)}</div><div class="v">${money(m.exp)}</div>
  ${totBudget ? `<div class="bar"><i style="width:${clamp(m.exp / totBudget * 100, 0, 100)}%"></i></div>` : ''}
  <div class="meta"><span>${totBudget ? `من ميزانية ${moneyTxt(totBudget)}` : `يوم ${dayOfMonth} من ${daysIn}`}</span><span>${ch == null ? '' : `${ch > 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(0)}% عن الشهر الماضي`}</span></div></div>
  <div class="grid2" style="margin-top:10px">
   <div class="stat"><span class="k">${ic('in', 's')} الدخل</span><span class="v" style="color:var(--grn)">${money(m.inc)}</span></div>
   <div class="stat"><span class="k">${ic('wallet', 's')} صافي الرصيد</span><span class="v" style="color:${net < 0 ? 'var(--red)' : 'var(--ink)'}">${money(net)}</span></div>
  </div>
  ${warn.map(b => `<button class="alert ${b.pct >= 100 ? 'r' : ''}" style="margin-top:10px" data-a="mtab" data-k="budget">${ic('bell', 's')}<div><b>${esc(b.c.name)}: ${b.pct.toFixed(0)}% من الميزانية</b>صرفت ${moneyTxt(b.spent)} من ${moneyTxt(b.c.budget)}</div></button>`).join('')}
  ${sugg ? `<button class="alert" style="margin-top:10px;background:var(--accbg);color:var(--acc)" data-a="mtab" data-k="subs">${ic('repeat', 's')}<div><b>${sugg} اشتراك محتمل في عملياتك</b>راجعها وسجّلها إن أردت</div></button>` : ''}
  <div class="quick" style="grid-template-columns:repeat(3,minmax(0,1fr))">
   <button data-a="newTx"><span class="dot r">${ic('out')}</span>مصروف</button>
   <button data-a="newIncome"><span class="dot g">${ic('in')}</span>دخل</button>
   <button data-a="smsParse"><span class="dot">${ic('msg')}</span>رسالة بنك</button>
  </div>
  <div class="h2">آخر العمليات <button data-a="mtab" data-k="tx">عرض الكل</button></div>
  ${recent.length ? `<div class="list">${recent.map(txRow).join('')}</div>` : emptyState('wallet', 'لا توجد عمليات بعد', 'newTx', 'أضف أول مصروف')}`;
}
function emptyState(icon, text, act, label) { return `<div class="empty">${ic(icon)}<div>${esc(text)}</div>${act ? `<button class="btn sec" data-a="${act}">${esc(label)}</button>` : ''}</div>`; }

UI.txQ = ''; UI.txType = 'all'; UI.txLimit = 60;
function moneyTx() {
  const w = [], p = [];
  if (UI.txType !== 'all') { w.push('type=?'); p.push(UI.txType); }
  if (UI.txQ) { w.push('(merchant LIKE ? OR note LIKE ? OR bank LIKE ?)'); p.push(`%${UI.txQ}%`, `%${UI.txQ}%`, `%${UI.txQ}%`); }
  const rows = q(`SELECT * FROM transactions ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY date DESC,id DESC LIMIT ?`, [...p, UI.txLimit]);
  const groups = {}; rows.forEach(r => (groups[r.date] ||= []).push(r));
  return `<div class="search">${ic('search', 's')}<input placeholder="بحث في العمليات" value="${esc(UI.txQ)}" data-in="txSearch"></div>
  <div class="chips">${[['all', 'الكل'], ['expense', 'مصروفات'], ['income', 'دخل']].map(([k, l]) => `<button class="chip ${UI.txType === k ? 'on' : ''}" data-a="txType" data-k="${k}">${l}</button>`).join('')}</div>
  <div id="txList">${Object.entries(groups).map(([d, g]) => `<div class="h2" style="margin-top:14px"><span>${esc(fmtDate(d))}</span><span class="sub">${money(sumSAR(g.filter(x => x.type === 'expense')))}</span></div><div class="list">${g.map(txRow).join('')}</div>`).join('') || emptyState('search', UI.txQ ? 'لا نتائج' : 'لا توجد عمليات', 'newTx', 'إضافة عملية')}
  ${rows.length >= UI.txLimit ? `<button class="btn sec w" style="margin-top:12px" data-a="txMore">عرض المزيد</button>` : ''}</div>`;
}
let txSearchT; A.txSearch = v => { UI.txQ = v; clearTimeout(txSearchT); txSearchT = setTimeout(() => { const pos = $('[data-in=txSearch]').selectionStart; render(); const i = $('[data-in=txSearch]'); i.focus(); i.setSelectionRange(pos, pos); }, 250); };
A.txType = d => { UI.txType = d.k; render(); };
A.txMore = () => { UI.txLimit += 100; render(); };

/* نموذج العملية */
function openTxForm(id, pre = {}, hint) {
  const t = id ? one('SELECT * FROM transactions WHERE id=?', [id]) : { type: 'expense', date: today(), currency: App.settings.currency, method: App.settings.lastMethod || 'مدى', ...pre };
  if (!t) return;
  const catOpts = [['', '— بدون —'], ...cats().map(c => [c.id, c.name])];
  openForm({
    title: id ? 'تعديل العملية' : (t.type === 'income' ? 'دخل جديد' : 'مصروف جديد'), values: t,
    groups: [
      ...(hint ? [{ hint }] : []),
      [{ k: 'type', label: 'النوع', type: 'opts', options: [['expense', 'مصروف'], ['income', 'دخل']] }],
      [{ k: 'amount', label: 'المبلغ', type: 'money', req: true }, { k: 'category_id', label: 'التصنيف', type: 'select', options: catOpts }, { k: 'merchant', label: 'الجهة', ph: 'المتجر أو المستفيد أو مصدر الدخل' }],
      [{ k: 'date', label: 'التاريخ', type: 'date', req: true }, { k: 'method', label: 'وسيلة الدفع', type: 'select', options: [['', '—'], ...METHODS.map(m => [m, m])] }, { k: 'bank', label: 'البنك', ph: 'اختياري' }],
      [{ k: 'note', label: 'ملاحظة', type: 'textarea' }],
    ],
    onSave: v => {
      if (!(v.amount > 0)) { toast('أدخل مبلغاً صحيحاً'); return false; }
      const row = { type: v.type, amount: v.amount, currency: v.currency, category_id: v.category_id ? +v.category_id : (v.type === 'expense' ? guessCategory(v.merchant + ' ' + v.note) : null), merchant: v.merchant, date: v.date, method: v.method, bank: v.bank, note: v.note };
      if (id) update('transactions', id, row);
      else { insert('transactions', { ...row, source: t.source || 'manual', hash: t.source === 'sms' ? (t.hash || `${v.date}|${v.amount}|${v.merchant}`) : null, created_at: nowISO() }); if (v.method) setSetting('lastMethod', v.method); }
      toast('تم الحفظ'); refresh();
    },
    onDelete: id ? () => { run('DELETE FROM transactions WHERE id=?', [id]); run('UPDATE sub_payments SET tx_id=NULL WHERE tx_id=?', [id]); toast('تم الحذف'); refresh(); } : null,
  });
}
A.newTx = () => openTxForm(null);
A.newIncome = () => openTxForm(null, { type: 'income' });
A.editTx = d => d.id && openTxForm(+d.id);

/* ---------- الاشتراكات ---------- */
UI.subFilter = 'live';
function subRow(s) {
  const due = s.status === 'trial' && s.trial_end ? s.trial_end : s.next_date;
  const n = due ? diffDays(due, today()) : null;
  return `<button class="row" data-a="subDetail" data-id="${s.id}"><span class="dot ${n != null && n <= (s.remind_days || 3) && n >= 0 ? 'a' : ''}">${ic('repeat')}</span>
  <div class="t"><b>${esc(s.name)}</b><small>${esc(SUB_CYCLES[s.cycle])}${due && s.status !== 'cancelled' && s.status !== 'paused' ? ' · ' + (s.status === 'trial' ? 'تنتهي التجربة ' : 'التجديد ') + relDays(due) : ''}</small></div>
  <div class="e"><div class="amt">${money(s.amount, s.currency)}</div>${s.status !== 'active' ? pill(SUB_STATUS, SUB_CLS, s.status) : ''}</div></button>`;
}
function moneySubs() {
  const all = q('SELECT * FROM subscriptions ORDER BY CASE status WHEN \'active\' THEN 0 WHEN \'trial\' THEN 1 WHEN \'paused\' THEN 2 ELSE 3 END, next_date');
  const live = all.filter(s => s.status === 'active' || s.status === 'trial');
  const mon = subsMonthly();
  const upcoming = live.filter(s => (s.status === 'trial' ? s.trial_end : s.next_date) <= addDays(today(), 14));
  const shown = UI.subFilter === 'live' ? live : UI.subFilter === 'all' ? all : all.filter(s => s.status === UI.subFilter);
  const sugg = detectSubscriptions();
  const payments = q('SELECT p.*, s.name FROM sub_payments p JOIN subscriptions s ON s.id=p.sub_id ORDER BY p.date DESC LIMIT 8');
  return `<div class="hero"><div class="k">التزامات الاشتراكات الشهرية</div><div class="v">${money(mon)}</div>
  <div class="meta"><span>سنوياً ${moneyTxt(mon * 12)}</span><span>${live.length} اشتراك نشط</span></div></div>
  ${upcoming.length ? `<div class="h2">خلال 14 يوماً</div><div class="list">${upcoming.map(subRow).join('')}</div>` : ''}
  ${sugg.length ? `<div class="h2">اشتراكات محتملة من عملياتك</div><div class="list">${sugg.map((g, i) => `<div class="row"><span class="dot a">${ic('spark')}</span><div class="t"><b>${esc(g.name)}</b><small>${g.count} عمليات · ${esc(SUB_CYCLES[g.cycle])} · آخرها ${esc(fmtDate(g.last))}</small></div><button class="pill acc" style="min-height:32px;padding:4px 12px" data-a="acceptSugg" data-i="${i}">تسجيل</button><button class="iconbtn" style="width:36px;height:36px;color:var(--ink3)" data-a="dismissSugg" data-k="${esc(g.key)}" aria-label="تجاهل">${ic('x', 's')}</button></div>`).join('')}</div><p class="hint">لن يُحفظ أي اقتراح حتى تؤكده.</p>` : ''}
  <div class="h2">اشتراكاتي <button data-a="newSub">${ic('plus', 's')} إضافة</button></div>
  <div class="chips">${[['live', 'النشطة'], ['paused', 'المتوقفة'], ['cancelled', 'الملغاة'], ['all', 'الكل']].map(([k, l]) => `<button class="chip ${UI.subFilter === k ? 'on' : ''}" data-a="subFilter" data-k="${k}">${l}</button>`).join('')}</div>
  ${shown.length ? `<div class="list">${shown.map(subRow).join('')}</div>` : emptyState('repeat', 'لا توجد اشتراكات هنا', 'newSub', 'إضافة اشتراك')}
  ${payments.length ? `<div class="h2">سجل الدفعات</div><div class="list">${payments.map(p => `<div class="row"><span class="dot g">${ic('check')}</span><div class="t"><b>${esc(p.name)}</b><small>${esc(fmtDate(p.date))}</small></div><span class="amt">${money(p.amount, p.currency)}</span></div>`).join('')}</div>` : ''}`;
}
A.subFilter = d => { UI.subFilter = d.k; render(); };
A.newSub = () => openSubForm();
A.acceptSugg = d => { const g = detectSubscriptions()[+d.i]; if (g) openSubForm(null, { ...g, start_date: g.last, _link: g.txIds }); };
A.dismissSugg = d => { run('INSERT OR IGNORE INTO dismissed(key) VALUES(?)', ['sub:' + d.k]); render(); };
function openSubForm(id, pre = {}) {
  const s = id ? one('SELECT * FROM subscriptions WHERE id=?', [id]) : { cycle: 'monthly', status: 'active', currency: App.settings.currency, start_date: today(), remind_days: 3, auto_tx: 1, category_id: catIdByName('التقنية'), ...pre };
  openForm({
    title: id ? 'تعديل الاشتراك' : 'اشتراك جديد', values: s,
    groups: [
      [{ k: 'name', label: 'الاسم', req: true, ph: 'Netflix، iCloud…' }, { k: 'amount', label: 'المبلغ', type: 'money', req: true }],
      [{ k: 'cycle', label: 'دورة الدفع', type: 'select', options: opt(SUB_CYCLES) }, { k: 'custom_days', label: 'كل (أيام)', type: 'number', ph: 'للفترة المخصصة' }, { k: 'status', label: 'الحالة', type: 'select', options: opt(SUB_STATUS) }],
      [{ k: 'start_date', label: 'تاريخ البداية', type: 'date' }, { k: 'next_date', label: 'الدفع القادم', type: 'date' }, { k: 'trial_end', label: 'نهاية التجربة', type: 'date' }],
      [{ k: 'method', label: 'وسيلة الدفع', type: 'select', options: [['', '—'], ...METHODS.map(m => [m, m])] }, { k: 'category_id', label: 'التصنيف', type: 'select', options: cats().map(c => [c.id, c.name]) }, { k: 'remind_days', label: 'التنبيه قبل', type: 'select', options: [[1, 'يوم واحد'], [3, '3 أيام'], [7, '7 أيام'], [0, 'بدون تنبيه']] }],
      [{ k: 'auto_tx', label: 'سجّل الدفعة كمصروف تلقائياً عند موعدها', type: 'toggle' }],
      [{ k: 'notes', label: 'ملاحظات', type: 'textarea' }],
    ],
    onSave: v => {
      if (!(v.amount > 0)) { toast('أدخل مبلغاً صحيحاً'); return false; }
      if (v.cycle === 'custom' && !(v.custom_days > 0)) { toast('حدد عدد أيام الفترة المخصصة'); return false; }
      const row = { ...v, custom_days: v.custom_days || null, category_id: +v.category_id || null, remind_days: +v.remind_days };
      if (!row.next_date) { let n = row.start_date || today(); const tmp = { cycle: row.cycle, custom_days: row.custom_days }; let g = 0; while (n < today() && g++ < 500) n = nextAfter(n, tmp); row.next_date = n; }
      if (row.status === 'trial' && !row.trial_end) { toast('حدد تاريخ نهاية الفترة التجريبية'); return false; }
      let sid = id;
      if (id) update('subscriptions', id, row); else { sid = insert('subscriptions', { ...row, created_at: nowISO() }); }
      if (pre._link) for (const tid of pre._link) { run('UPDATE transactions SET sub_id=? WHERE id=?', [sid, tid]); const t = one('SELECT * FROM transactions WHERE id=?', [tid]); insert('sub_payments', { sub_id: sid, amount: t.amount, currency: t.currency, date: t.date, tx_id: tid }); }
      processSubscriptions(); toast('تم الحفظ'); refresh();
    },
    onDelete: id ? () => { run('DELETE FROM subscriptions WHERE id=?', [id]); run('DELETE FROM sub_payments WHERE sub_id=?', [id]); run('UPDATE transactions SET sub_id=NULL WHERE sub_id=?', [id]); toast('تم حذف الاشتراك'); refresh(); } : null,
  });
}
A.subDetail = d => {
  const s = one('SELECT * FROM subscriptions WHERE id=?', [+d.id]); if (!s) return;
  const pays = q('SELECT * FROM sub_payments WHERE sub_id=? ORDER BY date DESC', [s.id]);
  const total = sumSAR(pays);
  const sh = openSheet({
    title: s.name, right: 'تعديل', onRight: x => { x.close(); openSubForm(s.id); },
    body: `<div class="card"><div style="font-size:32px;font-weight:700">${money(s.amount, s.currency)}</div><div class="sub">${esc(SUB_CYCLES[s.cycle])}${s.cycle === 'custom' ? ` (كل ${s.custom_days} يوم)` : ''} · ${pill(SUB_STATUS, SUB_CLS, s.status)}</div>
    <dl class="kv" style="margin-top:12px"><dt>الدفع القادم</dt><dd>${esc(fmtDate(s.next_date, true))} (${relDays(s.next_date)})</dd>${s.trial_end ? `<dt>نهاية التجربة</dt><dd>${esc(fmtDate(s.trial_end, true))}</dd>` : ''}<dt>التكلفة الشهرية</dt><dd>${moneyTxt(monthlyCost(s))}</dd><dt>التكلفة السنوية</dt><dd>${moneyTxt(monthlyCost(s) * 12)}</dd>${s.method ? `<dt>وسيلة الدفع</dt><dd>${esc(s.method)}</dd>` : ''}<dt>البداية</dt><dd>${esc(fmtDate(s.start_date, true))}</dd><dt>إجمالي ما دُفع</dt><dd>${moneyTxt(total)}</dd></dl>
    ${s.notes ? `<p class="prose sub">${esc(s.notes)}</p>` : ''}</div>
    <div class="grid2" style="margin-top:10px"><button class="btn sec" data-pay>${ic('check', 's')} تسجيل دفعة</button><button class="btn sec" data-ics>${ic('cal', 's')} أضف للتقويم</button></div>
    <div class="grid2" style="margin-top:8px">${s.status === 'active' || s.status === 'trial' ? `<button class="btn sec" data-st="paused">إيقاف مؤقت</button><button class="btn dng" data-st="cancelled">إلغاء الاشتراك</button>` : `<button class="btn sec" data-st="active" style="grid-column:span 2">إعادة التفعيل</button>`}</div>
    <div class="h2">سجل الدفعات</div>${pays.length ? `<div class="list">${pays.map(p => `<div class="row"><span class="dot g">${ic('check')}</span><div class="t"><b>${esc(fmtDate(p.date, true))}</b></div><span class="amt">${money(p.amount, p.currency)}</span></div>`).join('')}</div>` : '<div class="empty">لا توجد دفعات مسجلة</div>'}`,
  });
  sh.body.addEventListener('click', async e => {
    if (e.target.closest('[data-pay]')) { recordSubPayment(s, today()); toast('سُجّلت الدفعة'); sh.close(); refresh(); }
    if (e.target.closest('[data-ics]')) { await saveFile(`${s.name}.ics`, makeICS([subICS(s)]), 'text/calendar'); }
    const st = e.target.closest('[data-st]')?.dataset.st;
    if (st) {
      if (st === 'cancelled' && !await confirmDlg('إلغاء الاشتراك', 'سيتوقف حساب دفعاته. يبقى في السجل.', 'إلغاء الاشتراك')) return;
      const upd = { status: st }; if (st === 'active') { let n = s.next_date || today(); let g = 0; while (n < today() && g++ < 500) n = nextAfter(n, s); upd.next_date = n; }
      update('subscriptions', s.id, upd); sh.close(); refresh(); toast('تم التحديث');
    }
  });
};

/* ---------- التقارير ---------- */
function moneyReports() {
  const p = periodRange(UI.period, UI.periodOff), pp = periodRange(UI.period, UI.periodOff - 1);
  const rows = txBetween(p.from, p.to), prevRows = txBetween(pp.from, pp.to);
  const exp = rows.filter(r => r.type === 'expense'), inc = rows.filter(r => r.type === 'income');
  const E = sumSAR(exp), I = sumSAR(inc), PE = sumSAR(prevRows.filter(r => r.type === 'expense'));
  const byCat = {}; exp.forEach(r => { const k = r.category_id || 0; byCat[k] = (byCat[k] || 0) + toSAR(r.amount, r.currency); });
  const catList = Object.entries(byCat).map(([k, v]) => ({ id: +k, v, name: cat(+k)?.name || 'غير مصنّف' })).sort((a, b) => b.v - a.v);
  // الاتجاه
  let buckets = [];
  if (UI.period === 'week') for (let i = 0; i < 7; i++) { const d = addDays(p.from, i); buckets.push({ l: DAYS[parseD(d).getDay()].replace('ال', '').slice(0, 3), from: d, to: d }); }
  else if (UI.period === 'month') { let s = p.from; let w = 1; while (s <= p.to) { const e = addDays(s, 6) > p.to ? p.to : addDays(s, 6); buckets.push({ l: 'أ' + w++, from: s, to: e }); s = addDays(e, 1); } }
  else for (let m = 0; m < 12; m++) { const s = addMonths(p.from, m); buckets.push({ l: MONTHS[m].slice(0, 3), from: s, to: addDays(addMonths(s, 1), -1) }); }
  buckets.forEach(b => b.v = sumSAR(exp.filter(r => r.date >= b.from && r.date <= b.to)));
  const maxB = Math.max(1, ...buckets.map(b => b.v));
  const merch = {}; exp.forEach(r => { const k = r.merchant || '—'; merch[k] = (merch[k] || 0) + toSAR(r.amount, r.currency); });
  const topM = Object.entries(merch).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const ch = PE ? (E - PE) / PE * 100 : null;
  return `<div class="seg">${[['week', 'أسبوعي'], ['month', 'شهري'], ['year', 'سنوي']].map(([k, l]) => `<button data-a="period" data-k="${k}" class="${UI.period === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div style="display:flex;align-items:center;justify-content:space-between;margin:10px 0"><button class="iconbtn" data-a="poff" data-d="-1" aria-label="السابق">${ic('back')}</button><b>${esc(p.label)}</b><button class="iconbtn" data-a="poff" data-d="1" ${UI.periodOff >= 0 ? 'disabled style="opacity:.3"' : ''} aria-label="التالي">${ic('chev')}</button></div>
  <div class="grid2"><div class="stat"><span class="k">المصروفات</span><span class="v">${money(E)}</span><span class="sub">${ch == null ? '—' : `${ch > 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(0)}% عن الفترة السابقة`}</span></div>
  <div class="stat"><span class="k">الدخل</span><span class="v" style="color:var(--grn)">${money(I)}</span><span class="sub">الصافي ${moneyTxt(I - E)}</span></div></div>
  <div class="card" style="margin-top:10px"><b>المصروفات حسب الوقت</b>
   <div style="display:flex;align-items:flex-end;gap:6px;height:150px;margin-top:12px;direction:rtl">${buckets.map(b => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end" title="${esc(moneyTxt(b.v))}"><div style="width:100%;max-width:28px;border-radius:7px 7px 3px 3px;background:${b.v === maxB && b.v > 0 ? 'var(--red)' : 'var(--acc)'};opacity:${b.v ? 1 : .15};height:${Math.max(3, b.v / maxB * 120)}px"></div><small style="font-size:11px;color:var(--ink3)">${esc(b.l)}</small></div>`).join('')}</div>
   <div class="sub" style="margin-top:6px">الأعلى: ${moneyTxt(maxB > 1 ? maxB : 0)}</div></div>
  <div class="card" style="margin-top:10px"><b>التحليل حسب التصنيف</b>
  ${catList.length ? `<div style="display:flex;justify-content:center;margin-top:10px">${donut(catList, E)}</div>
   <div class="legend">${catList.map(c => `<div><i style="background:${c.id ? catColor(c.id) : '#999'}"></i><span>${esc(c.name)}</span><span class="sub">${(c.v / E * 100).toFixed(0)}%</span><b class="num" style="min-width:76px;text-align:end">${(c.v).toLocaleString('en-US', { maximumFractionDigits: 0 })}</b></div>`).join('')}</div>` : '<div class="empty">لا مصروفات في هذه الفترة</div>'}</div>
  ${topM.length ? `<div class="h2">أكثر الجهات صرفاً</div><div class="list">${topM.map(([n, v]) => `<div class="row"><div class="t"><b>${esc(n)}</b><div class="prog"><i style="width:${v / topM[0][1] * 100}%"></i></div></div><span class="amt">${money(v)}</span></div>`).join('')}</div>` : ''}`;
}
function donut(list, total) {
  const R = 70, C = 2 * Math.PI * R; let off = 0;
  const segs = list.map(c => { const len = c.v / total * C; const s = `<circle r="${R}" cx="90" cy="90" fill="none" stroke="${c.id ? catColor(c.id) : '#999'}" stroke-width="26" stroke-dasharray="${Math.max(0, len - 1.5)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)"/>`; off += len; return s; }).join('');
  return `<svg viewBox="0 0 180 180" width="180" height="180" role="img" aria-label="توزيع المصروفات">${segs}<text x="90" y="86" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">الإجمالي</text><text x="90" y="106" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor">${esc(Math.round(total).toLocaleString('en-US'))}</text></svg>`;
}
A.period = d => { UI.period = d.k; UI.periodOff = 0; render(); };
A.poff = d => { UI.periodOff = Math.min(0, UI.periodOff + +d.d); render(); };

/* ---------- الميزانية والتصنيفات ---------- */
function moneyBudget() {
  const p = periodRange('month');
  const spentBy = {}; q("SELECT category_id,amount,currency FROM transactions WHERE type='expense' AND date BETWEEN ? AND ?", [p.from, p.to]).forEach(r => spentBy[r.category_id] = (spentBy[r.category_id] || 0) + toSAR(r.amount, r.currency));
  const tb = cats().reduce((a, c) => a + (+c.budget || 0), 0), ts = Object.values(spentBy).reduce((a, b) => a + b, 0);
  return `<div class="card"><div class="sub">ميزانية ${esc(p.label)}</div><div style="font-size:28px;font-weight:700">${money(ts)} <small class="sub">/ ${moneyTxt(tb)}</small></div>
  <div class="prog" style="height:8px"><i class="${tb && ts / tb >= 1 ? 'r' : tb && ts / tb >= .8 ? 'a' : ''}" style="width:${tb ? clamp(ts / tb * 100, 0, 100) : 0}%"></i></div>
  <p class="hint" style="padding:0;margin-top:8px">اضغط أي تصنيف لتحديد ميزانيته الشهرية. ستظهر تنبيهات عند 80% وعند التجاوز.</p></div>
  <div class="h2">التصنيفات <button data-a="newCat">${ic('plus', 's')} تصنيف</button></div>
  <div class="list">${cats().map(c => { const s = spentBy[c.id] || 0, pct = c.budget ? s / c.budget * 100 : 0; return `<button class="row" data-a="editCat" data-id="${c.id}"><span class="dot" style="background:${catColor(c.id)}22;color:${catColor(c.id)}">${ic(c.icon || 'dots')}</span><div class="t"><b>${esc(c.name)}</b>${c.budget ? `<div class="prog"><i class="${pct >= 100 ? 'r' : pct >= 80 ? 'a' : 'g'}" style="width:${clamp(pct, 0, 100)}%"></i></div>` : '<small>بدون ميزانية</small>'}</div><div class="e"><div class="num">${Math.round(s).toLocaleString('en-US')}${c.budget ? ' / ' + Math.round(c.budget).toLocaleString('en-US') : ''}</div></div></button>`; }).join('')}</div>`;
}
const CAT_ICONS = ['food', 'cart', 'car', 'bag', 'game', 'heart', 'book', 'bolt', 'house', 'chip', 'plane', 'dots', 'money', 'star', 'gear', 'wallet'];
function openCatForm(id) {
  const c = id ? cat(id) : { icon: 'dots', budget: '' };
  const used = id ? val('SELECT COUNT(*) FROM transactions WHERE category_id=?', [id]) : 0;
  openForm({
    title: id ? c.name : 'تصنيف جديد', values: { ...c, budget: c.budget || '' },
    groups: [[{ k: 'name', label: 'الاسم', req: true }, { k: 'budget', label: 'الميزانية الشهرية (ر.س)', type: 'number', ph: '0 = بدون' }], [{ k: 'icon', label: 'الأيقونة', type: 'opts', options: CAT_ICONS.map(i => [i, '']) }]],
    onSave: v => { const row = { name: v.name, budget: +v.budget || 0, icon: v.icon || 'dots' }; if (id) update('categories', id, row); else insert('categories', { ...row, sort: 99 }); invalidateCats(); refresh(); },
    onDelete: id && cats().length > 1 ? () => { const other = catIdByName('أخرى'); run('UPDATE transactions SET category_id=? WHERE category_id=?', [other === id ? null : other, id]); run('DELETE FROM categories WHERE id=?', [id]); invalidateCats(); refresh(); toast(used ? `نُقلت ${used} عملية إلى «أخرى»` : 'تم الحذف'); } : null,
  });
  after(() => { }); // no-op
  setTimeout(() => $$('[data-opts=icon] button').forEach(b => { b.innerHTML = ic(b.dataset.v, 's'); }), 0);
}
A.editCat = d => openCatForm(+d.id);
A.newCat = () => openCatForm(null);
/* ========== الرئيسية ========== */
function greeting() { const h = new Date().getHours(); return h < 5 ? 'ليلة هادئة' : h < 12 ? 'صباح الخير' : h < 17 ? 'مساء النور' : 'مساء الخير'; }
function collectAlerts() {
  const t = today(), out = [];
  const overdue = val("SELECT COUNT(*) FROM tasks WHERE due_date < ? AND status IN ('todo','progress')", [t]);
  if (overdue) out.push({ cls: 'r', icon: 'clock', title: `${overdue} مهمة متأخرة`, text: 'راجعها وحدّث مواعيدها', act: 'taskViewGo', k: 'overdue' });
  for (const s of liveSubs()) {
    const due = s.status === 'trial' ? s.trial_end : s.next_date; if (!due || !(s.remind_days > 0)) continue;
    const n = diffDays(due, t);
    if (n >= 0 && n <= s.remind_days) out.push({ cls: '', icon: 'repeat', title: s.status === 'trial' ? `تنتهي تجربة ${s.name} ${relDays(due)}` : `يتجدد ${s.name} ${relDays(due)}`, text: moneyTxt(s.amount, s.currency) + (s.status === 'trial' ? ' — ألغِه قبلها إن لم ترغب به' : ''), act: 'subDetail', id: s.id });
  }
  for (const b of budgetStatus()) if (b.pct >= 80) out.push({ cls: b.pct >= 100 ? 'r' : '', icon: 'wallet', title: b.pct >= 100 ? `تجاوزت ميزانية ${b.c.name}` : `اقتربت من ميزانية ${b.c.name}`, text: `${b.pct.toFixed(0)}% — ${moneyTxt(b.spent)} من ${moneyTxt(b.c.budget)}`, act: 'budgetGo' });
  const lb = App.settings.lastBackup, hasData = val('SELECT (SELECT COUNT(*) FROM transactions)+(SELECT COUNT(*) FROM projects)+(SELECT COUNT(*) FROM tasks)+(SELECT COUNT(*) FROM ideas)') > 0;
  if (hasData && (!lb || Date.now() - new Date(lb) > 7 * 864e5)) out.unshift({ cls: '', icon: 'down', title: lb ? 'مرّ أسبوع على آخر نسخة احتياطية' : 'لم تصدّر نسخة احتياطية بعد', text: 'اضغط هنا لحفظ نسخة مشفّرة في ملفات الآيفون', act: 'backupExport' });
  const now = new Date(), soon = new Date(now.getTime() + 3600e3);
  for (const k of q("SELECT * FROM tasks WHERE remind_at IS NOT NULL AND status IN ('todo','progress')")) {
    const r = new Date(k.remind_at); if (r <= soon && r >= new Date(now.getTime() - 864e5)) out.push({ cls: '', icon: 'bell', title: `تذكير: ${k.title}`, text: fmtStamp(k.remind_at), act: 'taskDetail', id: k.id });
  }
  return out;
}
A.taskViewGo = d => { UI.taskView = d.k; go('tasks'); };
A.budgetGo = () => { UI.moneyTab = 'budget'; go('money'); };
V.home = () => {
  const t = today();
  const active = val("SELECT COUNT(*) FROM projects WHERE archived=0 AND status NOT IN ('done')");
  const pend = q("SELECT c.*, p.name pname FROM project_changes c JOIN projects p ON p.id=c.project_id WHERE c.status!='done' AND p.archived=0 ORDER BY CASE c.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, c.created_at DESC");
  const todayT = q("SELECT * FROM tasks WHERE due_date=? AND status IN ('todo','progress') ORDER BY due_time IS NULL, due_time", [t]);
  const overdue = val("SELECT COUNT(*) FROM tasks WHERE due_date<? AND status IN ('todo','progress')", [t]);
  const doneToday = val("SELECT COUNT(*) FROM tasks WHERE status='done' AND substr(completed_at,1,10)=?", [t]);
  const m = monthTotals(0);
  const subsUp = liveSubs().filter(s => (s.status === 'trial' ? s.trial_end : s.next_date) <= addDays(t, 14)).slice(0, 4);
  const ideas = q('SELECT * FROM ideas ORDER BY updated_at DESC LIMIT 3');
  const alerts = collectAlerts();
  const d = new Date();
  const totalT = todayT.length + doneToday;
  return `<div style="display:flex;align-items:center;justify-content:space-between;padding-top:calc(var(--safe-t) + 12px)">
    <div><div class="sub">${DAYS[d.getDay()]}، ${d.getDate()} ${MONTHS[d.getMonth()]}</div><div class="big" style="margin:2px 0 12px">${greeting()}</div></div>
    <button class="iconbtn" data-a="push" data-view="settings" aria-label="الإعدادات" style="color:var(--ink2)">${ic('gear')}</button></div>
  ${alerts.slice(0, 4).map(a => `<button class="alert ${a.cls}" data-a="${a.act}" data-id="${a.id || ''}" data-k="${a.k || ''}">${ic(a.icon, 's')}<div><b>${esc(a.title)}</b>${esc(a.text)}</div></button>`).join('')}
  <button class="hero" style="display:block;width:100%;text-align:start" data-a="go" data-tab="tasks">
   <div class="k">مهام اليوم</div><div class="v"><span class="num">${doneToday}</span><small style="font-size:20px;opacity:.75"> / <span class="num">${totalT}</span></small></div>
   <div class="bar"><i style="width:${totalT ? doneToday / totalT * 100 : 0}%"></i></div>
   <div class="meta"><span>${todayT.length ? `${todayT.length} متبقية` : totalT ? 'أنجزت كل مهام اليوم' : 'لا مهام اليوم'}</span><span>${overdue ? `${overdue} متأخرة` : ''}</span></div></button>
  <button class="card" data-a="clipImport" style="display:flex;align-items:center;gap:12px;width:100%;text-align:start;margin-top:10px;padding:12px 14px"><span class="dot">${ic('msg')}</span><div style="flex:1"><b style="display:block">استيراد رسائل البنك</b><small class="sub">من الحافظة — الجديد فقط</small></div>${ic('chev', 's')}</button>
  <div class="quick">
   <button data-a="newProject"><span class="dot">${ic('folder')}</span>مشروع</button>
   <button data-a="newTx"><span class="dot r">${ic('wallet')}</span>مصروف</button>
   <button data-a="newTask"><span class="dot g">${ic('tasks')}</span>مهمة</button>
   <button data-a="newIdea"><span class="dot a">${ic('bulb')}</span>ملاحظة</button>
  </div>
  <div class="grid2" style="margin-top:12px">
   <button class="stat" data-a="go" data-tab="projects"><span class="k">${ic('folder', 's')} مشاريع نشطة</span><span class="v num">${active}</span><span class="sub">${pend.length} تعديل معلّق</span></button>
   <button class="stat" data-a="go" data-tab="money"><span class="k">${ic('wallet', 's')} مصروف الشهر</span><span class="v">${money(m.exp)}</span><span class="sub">صافي ${moneyTxt(m.inc - m.exp)}</span></button>
   <button class="stat" data-a="subsGo"><span class="k">${ic('repeat', 's')} الاشتراكات شهرياً</span><span class="v">${money(subsMonthly())}</span><span class="sub">${liveSubs().length} نشط</span></button>
   <button class="stat" data-a="taskViewGo" data-k="overdue"><span class="k">${ic('clock', 's')} مهام متأخرة</span><span class="v num" style="color:${overdue ? 'var(--red)' : 'inherit'}">${overdue}</span><span class="sub">${overdue ? 'تحتاج متابعة' : 'لا شيء متأخر'}</span></button>
  </div>
  ${todayT.length ? `<div class="h2">اليوم <button data-a="go" data-tab="tasks">الكل</button></div><div class="list">${todayT.slice(0, 5).map(taskRow).join('')}</div>` : ''}
  ${pend.length ? `<div class="h2">تعديلات معلّقة <button data-a="go" data-tab="projects">المشاريع</button></div><div class="list">${pend.slice(0, 4).map(c => `<button class="row" data-a="push" data-view="project" data-id="${c.project_id}"><span class="dot ${PRIO_CLS[c.priority] === 'r' ? 'r' : PRIO_CLS[c.priority] === 'a' ? 'a' : ''}">${ic('wrench')}</span><div class="t"><b>${esc(c.title)}</b><small>${esc(c.pname)} · ${esc(CHANGE_STATUS[c.status])}</small></div>${pill(PRIO, PRIO_CLS, c.priority)}</button>`).join('')}</div>` : ''}
  ${subsUp.length ? `<div class="h2">اشتراكات قادمة <button data-a="subsGo">الكل</button></div><div class="list">${subsUp.map(subRow).join('')}</div>` : ''}
  <div class="h2">آخر الأفكار <button data-a="go" data-tab="ideas">الكل</button></div>
  ${ideas.length ? `<div class="list">${ideas.map(ideaRow).join('')}</div>` : emptyState('bulb', 'لم تحفظ أي فكرة بعد', 'newIdea', 'احفظ فكرة')}`;
};
A.subsGo = () => { UI.moneyTab = 'subs'; go('money'); };

/* ========== مشاريعي ========== */
function projRow(p) {
  const pend = val("SELECT COUNT(*) FROM project_changes WHERE project_id=? AND status!='done'", [p.id]);
  const notes = val('SELECT COUNT(*) FROM project_notes WHERE project_id=?', [p.id]);
  const tasks = val("SELECT COUNT(*) FROM tasks WHERE project_id=? AND status IN ('todo','progress')", [p.id]);
  return `<button class="row" data-a="push" data-view="project" data-id="${p.id}"><span class="dot ${PROJ_CLS[p.status] === 'g' ? 'g' : PROJ_CLS[p.status] === 'r' ? 'r' : ''}">${ic('folder')}</span>
  <div class="t"><b>${esc(p.name)}</b><small>${esc([PROJ_STATUS[p.status], pend ? `${pend} تعديل معلّق` : '', notes ? `${notes} ملاحظة` : '', tasks ? `${tasks} مهمة` : ''].filter(Boolean).join(' · '))}</small></div>
  ${pill(PRIO, PRIO_CLS, p.priority)}</button>`;
}
V.projects = () => {
  const f = UI.projFilter;
  const where = f === 'archived' ? 'archived=1' : f === 'done' ? "archived=0 AND status='done'" : "archived=0 AND status!='done'";
  const rows = q(`SELECT * FROM projects WHERE ${where} ORDER BY CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, updated_at DESC`);
  const nAct = val("SELECT COUNT(*) FROM projects WHERE archived=0 AND status!='done'"), nPend = val("SELECT COUNT(*) FROM project_changes c JOIN projects p ON p.id=c.project_id WHERE c.status!='done' AND p.archived=0");
  return `<div class="head"><div><div class="sub">${nAct} نشط${nPend ? ` · ${nPend} تعديل معلّق` : ''}</div><div class="big">مشاريعي</div></div></div>
  <div class="seg" style="margin:0 0 12px">${[['active', 'النشطة'], ['done', 'المكتملة'], ['archived', 'الأرشيف']].map(([k, l]) => `<button data-a="projFilter" data-k="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${rows.length ? `<div class="list">${rows.map(projRow).join('')}</div>` : emptyState('folder', f === 'archived' ? 'الأرشيف فارغ' : 'لا توجد مشاريع هنا', f === 'active' ? 'newProject' : '', 'أنشئ مشروعاً')}`;
};
A.projFilter = d => { UI.projFilter = d.k; render(); };
function openProjectForm(id) {
  const p = id ? one('SELECT * FROM projects WHERE id=?', [id]) : { status: 'active', priority: 'medium', start_date: today() };
  openForm({
    title: id ? 'تعديل المشروع' : 'مشروع جديد', values: p,
    groups: [
      [{ k: 'name', label: 'الاسم', req: true }, { k: 'description', label: 'الوصف', type: 'textarea' }],
      [{ k: 'tech', label: 'التقنيات', ph: 'Flutter، ASP.NET، SQL…' }],
      [{ k: 'status', label: 'الحالة', type: 'select', options: opt(PROJ_STATUS) }, { k: 'priority', label: 'الأولوية', type: 'opts', options: opt(PRIO) }],
      [{ k: 'start_date', label: 'البداية', type: 'date' }, { k: 'end_date', label: 'الانتهاء المتوقع', type: 'date' }],
    ],
    onSave: v => {
      if (id) { update('projects', id, { ...v, updated_at: nowISO() }); if (v.status !== p.status) logActivity(id, 'status', `تغيّرت الحالة إلى «${PROJ_STATUS[v.status]}»`); else logActivity(id, 'edit', 'عُدّلت بيانات المشروع'); }
      else { const nid = insert('projects', { ...v, created_at: nowISO(), updated_at: nowISO() }); logActivity(nid, 'create', 'أُنشئ المشروع'); toast('تم إنشاء المشروع'); refresh(); return push('project', { id: nid }); }
      refresh();
    },
    onDelete: id ? async () => { await deleteProject(id); } : null, deleteLabel: 'حذف المشروع نهائياً',
  });
}
async function deleteProject(id) {
  for (const a of q('SELECT file_key FROM attachments WHERE project_id=?', [id])) await delFile(a.file_key);
  ['project_notes', 'project_changes', 'attachments', 'activity', 'project_links'].forEach(t => run(`DELETE FROM ${t} WHERE project_id=?`, [id]));
  run('UPDATE tasks SET project_id=NULL WHERE project_id=?', [id]);
  run('DELETE FROM projects WHERE id=?', [id]);
  Nav.stack = Nav.stack.filter(s => !(s.view === 'project' && s.id === id)); toast('تم حذف المشروع'); render();
}
A.newProject = () => openProjectForm(null);
A.editProject = d => openProjectForm(+d.id);
A.archiveProject = d => {
  const p = one('SELECT archived FROM projects WHERE id=?', [+d.id]);
  update('projects', +d.id, { archived: p.archived ? 0 : 1, updated_at: nowISO() }); logActivity(+d.id, 'archive', p.archived ? 'أُعيد من الأرشيف' : 'أُرشف المشروع');
  toast(p.archived ? 'أُعيد المشروع' : 'تمت الأرشفة'); render();
};

const PTABS = [['overview', 'نظرة عامة'], ['links', 'الروابط'], ['notes', 'الملاحظات'], ['changes', 'التعديلات'], ['files', 'المرفقات'], ['log', 'السجل']];
V.project = ({ id }) => {
  const p = one('SELECT * FROM projects WHERE id=?', [id]); if (!p) { Nav.stack.pop(); return V[Nav.tab](); }
  const tab = UI.projTab[id] || 'overview';
  return `${topbar(p.name, `<button class="iconbtn" data-a="editProject" data-id="${id}" aria-label="تعديل">${ic('edit')}</button>`)}
  <div class="seg" style="margin:6px 0 12px">${PTABS.map(([k, l]) => `<button data-a="ptab" data-id="${id}" data-k="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${({ overview: pOverview, links: pLinks, notes: pNotes, changes: pChanges, files: pFiles, log: pLog })[tab](p)}`;
};
A.ptab = d => { UI.projTab[+d.id] = d.k; render(); if (d.k === 'files') loadThumbs(+d.id); };
function pOverview(p) {
  const ch = q('SELECT status,COUNT(*) n FROM project_changes WHERE project_id=? GROUP BY status', [p.id]); const cn = Object.fromEntries(ch.map(r => [r.status, r.n]));
  const total = ch.reduce((a, r) => a + r.n, 0);
  const tasks = q("SELECT * FROM tasks WHERE project_id=? AND status IN ('todo','progress') ORDER BY due_date IS NULL, due_date", [p.id]);
  const left = p.end_date ? diffDays(p.end_date, today()) : null;
  return `<div class="card">
   <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${pill(PROJ_STATUS, PROJ_CLS, p.status)} ${pill(PRIO, PRIO_CLS, p.priority)} ${p.archived ? '<span class="pill">مؤرشف</span>' : ''}</div>
   ${p.description ? `<p class="prose" style="margin:0 0 10px">${esc(p.description)}</p>` : '<p class="sub" style="margin:0 0 10px">لا يوجد وصف.</p>'}
   <dl class="kv">${p.tech ? `<dt>التقنيات</dt><dd>${p.tech.split(/[,،]/).map(t => t.trim()).filter(Boolean).map(t => `<span class="pill" style="margin:0 0 4px 4px">${esc(t)}</span>`).join('')}</dd>` : ''}
   ${p.start_date ? `<dt>البداية</dt><dd>${esc(fmtDate(p.start_date, true))}</dd>` : ''}${p.end_date ? `<dt>الانتهاء المتوقع</dt><dd>${esc(fmtDate(p.end_date, true))} <span class="sub">(${left >= 0 ? `متبقي ${left} يوم` : `متأخر ${-left} يوم`})</span></dd>` : ''}</dl></div>
  <div class="grid2" style="margin-top:10px">
   <button class="stat" data-a="ptab" data-id="${p.id}" data-k="changes"><span class="k">التعديلات</span><span class="v num">${(cn.done || 0)}/${total}</span><div class="prog"><i class="g" style="width:${total ? (cn.done || 0) / total * 100 : 0}%"></i></div><span class="sub">${cn.pending || 0} معلّق · ${cn.progress || 0} قيد التنفيذ</span></button>
   <button class="stat" data-a="ptab" data-id="${p.id}" data-k="notes"><span class="k">الملاحظات</span><span class="v num">${val('SELECT COUNT(*) FROM project_notes WHERE project_id=?', [p.id])}</span><span class="sub">${val('SELECT COUNT(*) FROM attachments WHERE project_id=?', [p.id])} مرفق</span></button>
  </div>
  ${(() => { const ls = q('SELECT * FROM project_links WHERE project_id=? ORDER BY sort, id LIMIT 4', [p.id]); return ls.length ? `<div class="h2">الروابط <button data-a="ptab" data-id="${p.id}" data-k="links">الكل</button></div><div class="list">${ls.map(linkRow).join('')}</div>` : ''; })()}
  <div class="h2">مهام المشروع <button data-a="newTask" data-pid="${p.id}">${ic('plus', 's')} مهمة</button></div>
  ${tasks.length ? `<div class="list">${tasks.map(taskRow).join('')}</div>` : '<div class="empty" style="padding:16px">لا مهام مفتوحة مرتبطة</div>'}
  <div class="grid2" style="margin-top:16px"><button class="btn sec" data-a="archiveProject" data-id="${p.id}">${ic('archive', 's')} ${p.archived ? 'إلغاء الأرشفة' : 'أرشفة'}</button><button class="btn sec" data-a="editProject" data-id="${p.id}">${ic('edit', 's')} تعديل</button></div>`;
}
/* الملاحظات */
function pNotes(p) {
  const qq = UI.notesQ[p.id] || '', cf = UI.notesQ['c' + p.id] || 'all';
  const w = ['project_id=?'], pr = [p.id];
  if (qq) { w.push('(title LIKE ? OR body LIKE ?)'); pr.push(`%${qq}%`, `%${qq}%`); }
  if (cf !== 'all') { w.push('category=?'); pr.push(cf); }
  const notes = q(`SELECT * FROM project_notes WHERE ${w.join(' AND ')} ORDER BY updated_at DESC`, pr);
  return `<div class="search">${ic('search', 's')}<input placeholder="ابحث في الملاحظات" value="${esc(qq)}" data-in="noteSearch" data-id="${p.id}"></div>
  <div class="chips">${[['all', 'الكل'], ...opt(NOTE_CATS)].map(([k, l]) => `<button class="chip ${cf === k ? 'on' : ''}" data-a="noteCat" data-id="${p.id}" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="h2">الملاحظات <button data-a="newNote" data-pid="${p.id}">${ic('plus', 's')} ملاحظة</button></div>
  ${notes.length ? `<div class="list">${notes.map(n => `<button class="row" data-a="editNote" data-id="${n.id}"><span class="dot n">${ic('note')}</span><div class="t"><b>${esc(n.title || (n.body || '').slice(0, 40) || 'بدون عنوان')}</b><small>${esc(NOTE_CATS[n.category] || '')} · ${esc(fmtStamp(n.updated_at))} · ${esc((n.body || '').replace(/\s+/g, ' ').slice(0, 60))}</small></div></button>`).join('')}</div>` : emptyState('note', qq ? 'لا نتائج' : 'لا ملاحظات بعد')}`;
}
let noteT; A.noteSearch = (v, el) => { UI.notesQ[+el.dataset.id] = v; clearTimeout(noteT); noteT = setTimeout(() => { render(); const i = $('[data-in=noteSearch]'); i.focus(); i.setSelectionRange(v.length, v.length); }, 250); };
A.noteCat = d => { UI.notesQ['c' + d.id] = d.k; render(); };
function openNoteForm(id, pid) {
  const n = id ? one('SELECT * FROM project_notes WHERE id=?', [id]) : { project_id: pid, category: 'general' };
  openForm({
    title: id ? 'تعديل الملاحظة' : 'ملاحظة جديدة', values: n,
    groups: [[{ k: 'title', label: 'العنوان' }, { k: 'category', label: 'التصنيف', type: 'select', options: opt(NOTE_CATS) }], [{ k: 'body', label: 'المحتوى', type: 'textarea' }]],
    extra: id ? `<button type="button" class="btn sec w" style="margin-top:6px" data-a="noteToChange" data-id="${id}">${ic('wrench', 's')} إنشاء تعديل من هذه الملاحظة</button>` : '',
    onSave: v => {
      if (!v.title && !v.body) { toast('اكتب شيئاً'); return false; }
      if (id) { update('project_notes', id, { ...v, updated_at: nowISO() }); logActivity(n.project_id, 'note', `عُدّلت ملاحظة «${v.title || 'بدون عنوان'}»`); }
      else { insert('project_notes', { ...v, project_id: pid, created_at: nowISO(), updated_at: nowISO() }); logActivity(pid, 'note', `أُضيفت ملاحظة «${v.title || 'بدون عنوان'}»`); }
      touchProject(n.project_id || pid); refresh();
    },
    onDelete: id ? () => { run('DELETE FROM project_notes WHERE id=?', [id]); run('UPDATE project_changes SET note_id=NULL WHERE note_id=?', [id]); logActivity(n.project_id, 'note', `حُذفت ملاحظة «${n.title || ''}»`); refresh(); } : null,
  });
}
const touchProject = id => id && run('UPDATE projects SET updated_at=? WHERE id=?', [nowISO(), id]);
A.newNote = d => openNoteForm(null, +d.pid);
A.editNote = d => openNoteForm(+d.id);
A.noteToChange = d => { const n = one('SELECT * FROM project_notes WHERE id=?', [+d.id]); closeAllSheets(); openChangeForm(null, n.project_id, { title: n.title, details: n.body, note_id: n.id }); };
/* التعديلات */
UI.chF = {};
function pChanges(p) {
  const f = UI.chF[p.id] || 'open';
  const rows = q(`SELECT c.*, n.title ntitle FROM project_changes c LEFT JOIN project_notes n ON n.id=c.note_id WHERE c.project_id=? ${f === 'open' ? "AND c.status!='done'" : f === 'done' ? "AND c.status='done'" : ''} ORDER BY CASE c.status WHEN 'progress' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, CASE c.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, c.created_at DESC`, [p.id]);
  return `<div class="chips">${[['open', 'المفتوحة'], ['done', 'المكتملة'], ['all', 'الكل']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-a="chF" data-id="${p.id}" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="h2">التعديلات والتحسينات <button data-a="newChange" data-pid="${p.id}">${ic('plus', 's')} تعديل</button></div>
  ${rows.length ? `<div class="list">${rows.map(c => `<div class="row"><button class="check ${c.status === 'done' ? 'on' : ''}" data-a="cycleChange" data-id="${c.id}" aria-label="تغيير الحالة" style="${c.status === 'progress' ? 'border-color:var(--acc);background:var(--accbg)' : ''}">${c.status === 'done' ? ic('check', 's') : c.status === 'progress' ? '<i style="width:10px;height:10px;border-radius:50%;background:var(--acc)"></i>' : ''}</button>
   <button class="t" style="text-align:start" data-a="editChange" data-id="${c.id}"><b style="${c.status === 'done' ? 'text-decoration:line-through;color:var(--ink3)' : ''}">${esc(c.title)}</b><small>${esc(CHANGE_STATUS[c.status])}${c.ntitle ? ' · مرتبط بـ «' + esc(c.ntitle) + '»' : ''}${c.details ? ' · ' + esc(c.details.replace(/\s+/g, ' ').slice(0, 50)) : ''}</small></button>${pill(PRIO, PRIO_CLS, c.priority)}</div>`).join('')}</div><p class="hint">اضغط الدائرة للتنقل بين: معلّق ← قيد التنفيذ ← مكتمل.</p>` : emptyState('wrench', 'لا تعديلات هنا')}`;
}
A.chF = d => { UI.chF[+d.id] = d.k; render(); };
A.cycleChange = d => {
  const c = one('SELECT * FROM project_changes WHERE id=?', [+d.id]); const nx = { pending: 'progress', progress: 'done', done: 'pending' }[c.status];
  update('project_changes', c.id, { status: nx, updated_at: nowISO(), done_at: nx === 'done' ? nowISO() : null });
  logActivity(c.project_id, 'change', `«${c.title}» ← ${CHANGE_STATUS[nx]}`); touchProject(c.project_id); render();
};
function openChangeForm(id, pid, pre = {}) {
  const c = id ? one('SELECT * FROM project_changes WHERE id=?', [id]) : { project_id: pid, priority: 'medium', status: 'pending', ...pre };
  const P = c.project_id;
  const notes = q('SELECT id,title,body FROM project_notes WHERE project_id=? ORDER BY updated_at DESC', [P]);
  openForm({
    title: id ? 'تعديل' : 'تعديل جديد', values: c,
    groups: [[{ k: 'title', label: 'العنوان', req: true, ph: 'ماذا تريد أن تغيّر؟' }], [{ k: 'details', label: 'الوصف التفصيلي', type: 'textarea' }],
      [{ k: 'priority', label: 'الأولوية', type: 'opts', options: opt(PRIO) }, { k: 'status', label: 'الحالة', type: 'opts', options: opt(CHANGE_STATUS) }],
      [{ k: 'note_id', label: 'ربط بملاحظة', type: 'select', options: [['', '— بدون —'], ...notes.map(n => [n.id, n.title || (n.body || '').slice(0, 30) || 'ملاحظة #' + n.id])] }]],
    onSave: v => {
      const row = { ...v, note_id: v.note_id ? +v.note_id : null, updated_at: nowISO(), done_at: v.status === 'done' ? (c.done_at || nowISO()) : null };
      if (id) { update('project_changes', id, row); logActivity(P, 'change', `عُدّل «${v.title}» (${CHANGE_STATUS[v.status]})`); }
      else { insert('project_changes', { ...row, project_id: P, created_at: nowISO() }); logActivity(P, 'change', `سُجّل تعديل «${v.title}»`); }
      touchProject(P); refresh();
    },
    onDelete: id ? () => { run('DELETE FROM project_changes WHERE id=?', [id]); logActivity(P, 'change', `حُذف تعديل «${c.title}»`); refresh(); } : null,
  });
}
A.newChange = d => openChangeForm(null, +d.pid);
A.editChange = d => openChangeForm(+d.id);
/* المرفقات */
const thumbCache = new Map();
function pFiles(p) {
  const files = q('SELECT * FROM attachments WHERE project_id=? ORDER BY created_at DESC', [p.id]);
  after(() => loadThumbs(p.id));
  const sz = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  return `<div class="h2">المرفقات <button data-a="addFiles" data-pid="${p.id}">${ic('plus', 's')} إرفاق</button></div>
  ${files.length ? `<div class="thumbs">${files.map(f => `<button data-a="openFile" data-id="${f.id}" data-th="${f.mime?.startsWith('image/') ? f.id : ''}">${thumbCache.has(f.id) ? `<img src="${thumbCache.get(f.id)}" alt="">` : ''}${ic(f.mime?.startsWith('image/') ? 'img' : 'file')}<span style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</span><span>${sz(f.size)}</span></button>`).join('')}</div>
  <p class="hint">الملفات مشفّرة ومحفوظة على هذا الجهاز فقط.</p>` : emptyState('clip', 'لا مرفقات', 'addFiles" data-pid="' + p.id, 'إرفاق صور أو ملفات')}`;
}
async function loadThumbs(pid) {
  for (const el of $$('[data-th]')) {
    const id = +el.dataset.th; if (!id || thumbCache.has(id)) continue;
    const f = one('SELECT * FROM attachments WHERE id=?', [id]); const b = f && await getFile(f.file_key); if (!b) continue;
    const url = URL.createObjectURL(new Blob([b], { type: f.mime })); thumbCache.set(id, url);
    if (!el.querySelector('img')) el.insertAdjacentHTML('afterbegin', `<img src="${url}" alt="">`);
  }
}
A.addFiles = async d => {
  const pid = +d.pid; const files = await pickFile('image/*,application/pdf,*/*', true); if (!files.length) return;
  let n = 0;
  for (const f of files) {
    if (f.size > 25 * 1048576) { toast(`${f.name} أكبر من 25MB`); continue; }
    const key = await putFile(new Uint8Array(await f.arrayBuffer()));
    insert('attachments', { project_id: pid, name: f.name, mime: f.type || 'application/octet-stream', size: f.size, file_key: key, created_at: nowISO() }); n++;
  }
  if (n) { logActivity(pid, 'file', `أُرفق ${n} ملف`); touchProject(pid); await persist(); toast(`تم إرفاق ${n} ملف`); render(); }
};
A.openFile = async d => {
  const f = one('SELECT * FROM attachments WHERE id=?', [+d.id]); const b = await getFile(f.file_key); if (!b) return toast('الملف غير موجود');
  const blob = new Blob([b], { type: f.mime }); const url = URL.createObjectURL(blob);
  const V = document.createElement('div'); V.className = 'viewer';
  const isImg = f.mime.startsWith('image/');
  V.innerHTML = `<div class="bar"><button data-c>إغلاق</button><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</span><span><button data-s>${ic('down')}</button><button data-d>${ic('trash')}</button></span></div>${isImg ? `<img src="${url}" alt="${esc(f.name)}">` : `<div style="flex:1;display:grid;place-items:center;color:#fff;text-align:center">${ic('file')}<p>${esc(f.name)}<br><small>اضغط زر الحفظ لفتح الملف أو مشاركته</small></p></div>`}`;
  V.onclick = async e => {
    if (e.target.closest('[data-c]')) { V.remove(); URL.revokeObjectURL(url); }
    if (e.target.closest('[data-s]')) saveFile(f.name, blob, f.mime);
    if (e.target.closest('[data-d]') && await confirmDlg('حذف المرفق', f.name)) { await delFile(f.file_key); run('DELETE FROM attachments WHERE id=?', [f.id]); logActivity(f.project_id, 'file', `حُذف المرفق «${f.name}»`); thumbCache.delete(f.id); V.remove(); render(); }
  };
  document.body.appendChild(V);
};
/* الروابط */
const LINK_KINDS = {
  github: ['GitHub', 'github', 'github.com/user/repo'],
  live: ['الموقع المباشر', 'globe', 'example.com'],
  railway: ['Railway', 'server', 'railway.app/project/…'],
  staging: ['نسخة تجريبية', 'globe', 'staging.example.com'],
  design: ['التصميم', 'pen', 'figma.com/…'],
  docs: ['التوثيق', 'book', 'docs.example.com'],
  api: ['API', 'code', 'api.example.com'],
  db: ['قاعدة البيانات', 'db', 'supabase.com/dashboard/…'],
  other: ['رابط آخر', 'link', 'https://'],
};
const PRESET_LINKS = ['github', 'live', 'railway'];
const linkHost = u => { try { return new URL(u).host.replace(/^www\./, '') + new URL(u).pathname.replace(/\/$/, ''); } catch { return u; } };
function guessLinkKind(u) { const h = String(u).toLowerCase(); return /github\.com/.test(h) ? 'github' : /railway\.(app|com)/.test(h) ? 'railway' : /figma\.com/.test(h) ? 'design' : /supabase|firebase|mongodb|neon\.tech|planetscale/.test(h) ? 'db' : null; }
function linkRow(l) {
  const k = LINK_KINDS[l.kind] || LINK_KINDS.other;
  const safe = /^https?:\/\//i.test(l.url);
  return `<div class="row"><a class="dot ${l.kind === 'live' ? 'g' : l.kind === 'railway' ? 'a' : ''}" ${safe ? `href="${esc(l.url)}" target="_blank" rel="noopener"` : ''} aria-label="فتح">${ic(k[1])}</a>
  <a class="t" style="text-decoration:none;color:inherit" ${safe ? `href="${esc(l.url)}" target="_blank" rel="noopener"` : ''}><b>${esc(l.title || k[0])}</b><small dir="ltr" style="text-align:right">${esc(linkHost(l.url))}</small>${l.note ? `<small>${esc(l.note)}</small>` : ''}</a>
  <button class="iconbtn" style="width:38px;height:38px;color:var(--ink3)" data-a="copyLink" data-id="${l.id}" aria-label="نسخ">${ic('copy', 's')}</button>
  <button class="iconbtn" style="width:38px;height:38px;color:var(--ink3)" data-a="editLink" data-id="${l.id}" aria-label="تعديل">${ic('edit', 's')}</button></div>`;
}
function pLinks(p) {
  const links = q('SELECT * FROM project_links WHERE project_id=? ORDER BY sort, id', [p.id]);
  const have = new Set(links.map(l => l.kind));
  const missing = PRESET_LINKS.filter(k => !have.has(k));
  return `<div class="h2">روابط المشروع <button data-a="newLink" data-pid="${p.id}">${ic('plus', 's')} رابط</button></div>
  ${links.length ? `<div class="list">${links.map(linkRow).join('')}</div>` : `<div class="empty" style="padding:20px">${ic('link')}<div>احفظ هنا روابط المستودع والاستضافة والموقع</div></div>`}
  ${missing.length ? `<div class="chips" style="margin-top:10px">${missing.map(k => `<button class="chip" data-a="newLink" data-pid="${p.id}" data-kind="${k}">${ic('plus', 's')} ${esc(LINK_KINDS[k][0])}</button>`).join('')}</div>` : ''}`;
}
function openLinkForm(id, pid, kind) {
  const l = id ? one('SELECT * FROM project_links WHERE id=?', [id]) : { project_id: pid, kind: kind || 'other', url: '' };
  const P = l.project_id;
  openForm({
    title: id ? 'تعديل الرابط' : (kind && kind !== 'other' ? LINK_KINDS[kind][0] : 'رابط جديد'), values: l,
    groups: [[{ k: 'kind', label: 'النوع', type: 'select', options: Object.entries(LINK_KINDS).map(([k, v]) => [k, v[0]]) }, { k: 'url', label: 'الرابط', type: 'url', req: true, ph: (LINK_KINDS[l.kind] || LINK_KINDS.other)[2] }, { k: 'title', label: 'الاسم', ph: 'اختياري — يُستخدم اسم النوع' }], [{ k: 'note', label: 'ملاحظة', ph: 'مثلاً: الفرع main، حساب العمل' }]],
    onSave: v => {
      let url = v.url.trim(); if (!/^[a-z]+:\/\//i.test(url)) url = 'https://' + url;
      try { new URL(url); } catch { toast('الرابط غير صحيح'); return false; }
      const kd = v.kind === 'other' ? (guessLinkKind(url) || 'other') : v.kind;
      const row = { kind: kd, url, title: v.title, note: v.note };
      if (id) update('project_links', id, row);
      else { insert('project_links', { ...row, project_id: P, sort: (val('SELECT MAX(sort) FROM project_links WHERE project_id=?', [P]) || 0) + 1, created_at: nowISO() }); logActivity(P, 'link', `أُضيف رابط «${v.title || LINK_KINDS[kd][0]}»`); }
      touchProject(P); refresh();
    },
    onDelete: id ? () => { run('DELETE FROM project_links WHERE id=?', [id]); logActivity(P, 'link', `حُذف رابط «${l.title || LINK_KINDS[l.kind]?.[0] || ''}»`); refresh(); } : null,
  });
}
A.newLink = d => openLinkForm(null, +d.pid, d.kind);
A.editLink = d => openLinkForm(+d.id);
A.copyLink = d => { const l = one('SELECT url FROM project_links WHERE id=?', [+d.id]); if (l) copyText(l.url); };

function pLog(p) {
  const rows = q('SELECT * FROM activity WHERE project_id=? ORDER BY created_at DESC LIMIT 100', [p.id]);
  return rows.length ? `<div class="card"><div class="tl">${rows.map(r => `<div>${esc(r.text)}<small>${esc(fmtStamp(r.created_at))}</small></div>`).join('')}</div></div>` : emptyState('history', 'لا نشاط بعد');
}
/* ========== مهامي ========== */
function taskRow(t) {
  const done = t.status === 'done', canc = t.status === 'cancelled';
  const late = !done && !canc && t.due_date && t.due_date < today();
  const proj = t.project_id ? one('SELECT name FROM projects WHERE id=?', [t.project_id])?.name : '';
  const meta = [t.due_date ? (late ? `متأخرة · ${fmtDate(t.due_date)}` : fmtDate(t.due_date)) + (t.due_time ? ' ' + t.due_time : '') : '', t.status === 'progress' ? 'قيد التنفيذ' : canc ? 'ملغاة' : '', proj, t.remind_at && !done ? 'تذكير ' + fmtTime(t.remind_at) : ''].filter(Boolean).join(' · ');
  return `<div class="row"><button class="check ${done ? 'on' : ''}" data-a="toggleTask" data-id="${t.id}" aria-label="${done ? 'إلغاء الإكمال' : 'إكمال'}" style="${t.priority === 'urgent' && !done ? 'border-color:var(--red)' : t.priority === 'high' && !done ? 'border-color:var(--amb)' : ''}">${done ? ic('check', 's') : ''}</button>
  <button class="t" style="text-align:start" data-a="taskDetail" data-id="${t.id}"><b style="${done || canc ? 'text-decoration:line-through;color:var(--ink3)' : ''}">${esc(t.title)}</b>${meta ? `<small style="${late ? 'color:var(--red)' : ''}">${esc(meta)}</small>` : ''}</button>
  ${t.priority !== 'medium' && !done ? pill(PRIO, PRIO_CLS, t.priority) : ''}</div>`;
}
const TVIEWS = [['today', 'اليوم'], ['upcoming', 'القادمة'], ['overdue', 'المتأخرة'], ['done', 'المكتملة'], ['all', 'الكل']];
V.tasks = () => {
  const t = today(), v = UI.taskView;
  const open = "status IN ('todo','progress')";
  const sql = {
    today: [`${open} AND due_date=?`, [t]],
    upcoming: [`${open} AND due_date>?`, [t]],
    overdue: [`${open} AND due_date<?`, [t]],
    done: [`status IN ('done','cancelled')`, []],
    all: [`1=1`, []],
  }[v];
  const order = v === 'done' ? 'completed_at DESC' : `CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, due_date IS NULL, due_date, due_time`;
  const rows = q(`SELECT * FROM tasks WHERE ${sql[0]} ORDER BY ${v === 'upcoming' ? 'due_date, due_time' : order} LIMIT 300`, sql[1]);
  const nodate = v === 'today' ? q(`SELECT * FROM tasks WHERE ${open} AND due_date IS NULL ORDER BY created_at DESC`) : [];
  const counts = { today: val(`SELECT COUNT(*) FROM tasks WHERE ${open} AND due_date=?`, [t]), overdue: val(`SELECT COUNT(*) FROM tasks WHERE ${open} AND due_date<?`, [t]), upcoming: val(`SELECT COUNT(*) FROM tasks WHERE ${open} AND due_date>?`, [t]) };
  let body;
  if (v === 'upcoming') { const g = {}; rows.forEach(r => (g[r.due_date] ||= []).push(r)); body = Object.entries(g).map(([d, l]) => `<div class="h2" style="margin-top:14px">${esc(fmtDate(d))} <span class="sub">${DAYS[parseD(d).getDay()]}</span></div><div class="list">${l.map(taskRow).join('')}</div>`).join(''); }
  else body = rows.length ? `<div class="list">${rows.map(taskRow).join('')}</div>` : '';
  if (!body && !nodate.length) body = emptyState(v === 'overdue' ? 'check' : 'tasks', { today: 'لا مهام لليوم', upcoming: 'لا مهام قادمة', overdue: 'لا شيء متأخر', done: 'لم تكمل مهام بعد', all: 'لا مهام' }[v], v === 'done' || v === 'overdue' ? '' : 'newTask', 'أضف مهمة');
  const nOpen = val(`SELECT COUNT(*) FROM tasks WHERE ${open}`);
  return `<div class="head"><div><div class="sub">${nOpen ? `${nOpen} مفتوحة` : 'لا مهام مفتوحة'}${counts.overdue ? ` · <span style="color:var(--red)">${counts.overdue} متأخرة</span>` : ''}</div><div class="big">مهامي</div></div><div class="acts"><button class="iconbtn" data-a="notifSetup" aria-label="التذكيرات">${ic('bell')}</button></div></div>
  <div class="seg" style="margin:0 0 12px">${TVIEWS.map(([k, l]) => `<button data-a="tview" data-k="${k}" class="${v === k ? 'on' : ''}">${l}${counts[k] ? ` <span class="num" style="color:${k === 'overdue' ? 'var(--red)' : 'var(--ink3)'}">${counts[k]}</span>` : ''}</button>`).join('')}</div>
  <form data-quick style="display:flex;gap:8px;margin-bottom:12px"><div class="search" style="flex:1;margin:0">${ic('plus', 's')}<input name="t" placeholder="${v === 'today' ? 'مهمة سريعة لليوم' : 'مهمة سريعة'}" autocomplete="off" enterkeyhint="done"></div></form>
  ${body}
  ${nodate.length ? `<div class="h2">بدون موعد</div><div class="list">${nodate.map(taskRow).join('')}</div>` : ''}`;
};
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-quick]'); if (!f) return; e.preventDefault();
  const t = f.t.value.trim(); if (!t) return;
  insert('tasks', { title: t, priority: 'medium', status: 'todo', due_date: UI.taskView === 'today' || UI.taskView === 'overdue' ? today() : UI.taskView === 'upcoming' ? addDays(today(), 1) : null, created_at: nowISO() });
  render(); $('[data-quick] input')?.focus();
});
A.tview = d => { UI.taskView = d.k; render(); };
A.toggleTask = d => {
  const t = one('SELECT * FROM tasks WHERE id=?', [+d.id]); const done = t.status !== 'done';
  update('tasks', t.id, { status: done ? 'done' : 'todo', completed_at: done ? nowISO() : null });
  if (t.project_id) logActivity(t.project_id, 'task', `${done ? 'اكتملت' : 'أُعيد فتح'} مهمة «${t.title}»`);
  if (done) toast('أحسنت! اكتملت المهمة'); render();
};
function openTaskForm(id, pre = {}) {
  const t = id ? one('SELECT * FROM tasks WHERE id=?', [id]) : { priority: 'medium', status: 'todo', due_date: UI.taskView === 'upcoming' ? addDays(today(), 1) : today(), ...pre };
  const projs = q('SELECT id,name FROM projects WHERE archived=0 ORDER BY name');
  const v = { ...t, remind_at: t.remind_at ? t.remind_at.slice(0, 16) : '' };
  openForm({
    title: id ? 'تعديل المهمة' : 'مهمة جديدة', values: v,
    groups: [[{ k: 'title', label: 'المهمة', req: true }, { k: 'description', label: 'الوصف', type: 'textarea' }],
      [{ k: 'priority', label: 'الأولوية', type: 'opts', options: opt(PRIO) }, { k: 'status', label: 'الحالة', type: 'select', options: opt(TASK_STATUS) }],
      [{ k: 'due_date', label: 'موعد التنفيذ', type: 'date' }, { k: 'due_time', label: 'الوقت', type: 'time' }, { k: 'remind_at', label: 'تذكير', type: 'datetime' }],
      [{ k: 'project_id', label: 'المشروع', type: 'select', options: [['', '— بدون —'], ...projs.map(p => [p.id, p.name])] }]],
    onSave: val => {
      const row = { ...val, project_id: val.project_id ? +val.project_id : null, remind_at: val.remind_at ? new Date(val.remind_at).toISOString() : null };
      if (row.status === 'done' && t.status !== 'done') row.completed_at = nowISO(); if (row.status !== 'done') row.completed_at = null;
      if (id) update('tasks', id, row); else { insert('tasks', { ...row, created_at: nowISO() }); if (row.project_id) logActivity(row.project_id, 'task', `أُضيفت مهمة «${row.title}»`); }
      scheduleInAppReminders(); toast('تم الحفظ'); refresh();
    },
    onDelete: id ? () => { run('DELETE FROM tasks WHERE id=?', [id]); toast('تم حذف المهمة'); refresh(); } : null,
  });
}
A.newTask = d => openTaskForm(null, d.pid ? { project_id: +d.pid } : {});
A.taskDetail = d => {
  const t = one('SELECT * FROM tasks WHERE id=?', [+d.id]); if (!t) return;
  const proj = t.project_id ? one('SELECT * FROM projects WHERE id=?', [t.project_id]) : null;
  const sh = openSheet({
    title: 'المهمة', right: 'تعديل', onRight: s => { s.close(); openTaskForm(t.id); },
    body: `<div class="card"><h3 style="margin:0 0 6px;font-size:20px">${esc(t.title)}</h3><div style="display:flex;gap:6px;flex-wrap:wrap">${pill(TASK_STATUS, TASK_CLS, t.status)} ${pill(PRIO, PRIO_CLS, t.priority)}</div>
    ${t.description ? `<p class="prose">${esc(t.description)}</p>` : ''}
    <dl class="kv" style="margin-top:12px">${t.due_date ? `<dt>الموعد</dt><dd>${esc(fmtDate(t.due_date, true))} ${esc(t.due_time || '')}</dd>` : ''}${t.remind_at ? `<dt>التذكير</dt><dd>${esc(fmtStamp(t.remind_at))}</dd>` : ''}${proj ? `<dt>المشروع</dt><dd>${esc(proj.name)}</dd>` : ''}<dt>أُنشئت</dt><dd>${esc(fmtStamp(t.created_at))}</dd>${t.completed_at ? `<dt>اكتملت</dt><dd>${esc(fmtStamp(t.completed_at))}</dd>` : ''}</dl></div>
    <div class="opts" style="padding:12px 0 4px">${opt(TASK_STATUS).map(([k, l]) => `<button data-st="${k}" class="${t.status === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="grid2" style="margin-top:6px"><button class="btn sec" data-ics ${t.due_date ? '' : 'disabled'}>${ic('cal', 's')} أضف للتقويم</button>${proj ? `<button class="btn sec" data-proj>${ic('folder', 's')} المشروع</button>` : `<button class="btn sec" data-tom>${ic('clock', 's')} أجّل ليوم</button>`}</div>
    <p class="hint">«أضف للتقويم» يضيف المهمة مع تنبيه إلى تقويم الآيفون، فيصلك الإشعار حتى والتطبيق مغلق.</p>`,
  });
  sh.body.addEventListener('click', async e => {
    const st = e.target.closest('[data-st]')?.dataset.st;
    if (st) { update('tasks', t.id, { status: st, completed_at: st === 'done' ? nowISO() : null }); sh.close(); refresh(); }
    if (e.target.closest('[data-ics]')) { const alarms = t.remind_at ? [`-PT${Math.max(0, Math.round((new Date(t.due_date + 'T' + (t.due_time || '09:00')) - new Date(t.remind_at)) / 60000))}M`] : ['-PT15M']; await saveFile(`مهمة.ics`, makeICS([{ uid: 'task' + t.id, title: t.title, date: t.due_date, time: t.due_time || '09:00', desc: t.description, alarms }]), 'text/calendar'); }
    if (e.target.closest('[data-tom]')) { update('tasks', t.id, { due_date: addDays(t.due_date && t.due_date > today() ? t.due_date : today(), 1) }); sh.close(); toast('أُجّلت إلى الغد'); refresh(); }
    if (e.target.closest('[data-proj]')) { sh.close(); push('project', { id: proj.id }); }
  });
};

/* التذكيرات داخل التطبيق */
const reminderTimers = [];
function scheduleInAppReminders() {
  reminderTimers.splice(0).forEach(clearTimeout);
  if (!App.db) return;
  const now = Date.now();
  for (const t of q("SELECT * FROM tasks WHERE remind_at IS NOT NULL AND status IN ('todo','progress')")) {
    const ms = new Date(t.remind_at).getTime() - now;
    if (ms > 0 && ms < 864e5) reminderTimers.push(setTimeout(() => fireReminder(t), ms));
  }
}
async function fireReminder(t) {
  toast('تذكير: ' + t.title);
  try {
    if (Notification?.permission === 'granted') {
      const reg = await navigator.serviceWorker?.getRegistration?.();
      if (reg) reg.showNotification('مساحتي — تذكير', { body: t.title, tag: 'task' + t.id, lang: 'ar', dir: 'rtl', icon: 'icon-192.png' });
      else new Notification('مساحتي — تذكير', { body: t.title, dir: 'rtl' });
    }
  } catch { }
  if (Nav.tab === 'home' && !Nav.stack.length) refresh();
}
A.notifSetup = async () => {
  const can = 'Notification' in window;
  const sh = openSheet({ title: 'التذكيرات', body: `<div class="card prose" style="font-size:15px">iOS لا يسمح لتطبيقات الويب بجدولة إشعارات محلية تعمل والتطبيق مغلق دون خادم إشعارات، وهذا يتعارض مع مبدأ «بدون سحابة». لذلك يعمل التذكير بثلاث طبقات:

• <b>تقويم الآيفون (الأدق):</b> من تفاصيل أي مهمة أو اشتراك اضغط «أضف للتقويم»، فيضيفه iOS مع تنبيه أصلي يصلك دائماً.
• <b>تنبيهات داخل التطبيق:</b> تظهر في الرئيسية للمتأخر والقريب وتجديد الاشتراكات وتجاوز الميزانية.
• <b>إشعار أثناء الاستخدام:</b> إن كان التطبيق مفتوحاً وقت التذكير.</div>
  <button class="btn w" style="margin-top:12px" data-perm ${can ? '' : 'disabled'}>${ic('bell', 's')} ${can ? (Notification.permission === 'granted' ? 'الإشعارات مفعّلة' : 'السماح بالإشعارات') : 'الإشعارات غير متاحة هنا'}</button>
  <button class="btn sec w" style="margin-top:8px" data-all>${ic('cal', 's')} تصدير كل التذكيرات القادمة للتقويم</button>` });
  sh.body.onclick = async e => {
    if (e.target.closest('[data-perm]')) { try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'تم التفعيل' : 'لم يُسمح بالإشعارات'); } catch { toast('غير مدعوم — ثبّت التطبيق على الشاشة الرئيسية أولاً'); } }
    if (e.target.closest('[data-all]')) {
      const ev = q("SELECT * FROM tasks WHERE due_date>=? AND status IN ('todo','progress')", [today()]).map(t => ({ uid: 'task' + t.id, title: t.title, date: t.due_date, time: t.due_time || '09:00', alarms: [t.remind_at ? `-PT${Math.max(0, Math.round((new Date(t.due_date + 'T' + (t.due_time || '09:00')) - new Date(t.remind_at)) / 60000))}M` : '-PT15M'] }));
      liveSubs().filter(s => s.remind_days > 0).forEach(s => ev.push(subICS(s)));
      if (!ev.length) return toast('لا توجد تذكيرات قادمة');
      await saveFile('myspace-reminders.ics', makeICS(ev), 'text/calendar');
    }
  };
};

/* ========== أفكاري ========== */
function ideaRow(i) {
  const tags = (i.tags || '').split(',').map(t => t.trim()).filter(Boolean);
  return `<button class="row" data-a="ideaDetail" data-id="${i.id}"><span class="dot ${i.favorite ? 'a' : 'n'}">${ic(i.favorite ? 'star' : IDEA_IC[i.kind] || 'note')}</span><div class="t"><b>${esc(i.title)}</b><small>${esc([IDEA_KINDS[i.kind], ...tags.map(t => '#' + t)].join(' · '))}</small></div></button>`;
}
V.ideas = () => {
  const w = [], p = [];
  if (UI.ideaKind === 'fav') w.push('favorite=1'); else if (UI.ideaKind !== 'all') { w.push('kind=?'); p.push(UI.ideaKind); }
  if (UI.ideaQ) { const s = UI.ideaQ.replace(/^#/, ''); w.push('(title LIKE ? OR body LIKE ? OR tags LIKE ? OR url LIKE ?)'); p.push(...Array(4).fill(`%${s}%`)); }
  const rows = q(`SELECT * FROM ideas ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY favorite DESC, updated_at DESC`, p);
  const tagCounts = {}; q('SELECT tags FROM ideas').forEach(r => (r.tags || '').split(',').map(t => t.trim()).filter(Boolean).forEach(t => tagCounts[t] = (tagCounts[t] || 0) + 1));
  const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const nAll = val('SELECT COUNT(*) FROM ideas'), nFav = val('SELECT COUNT(*) FROM ideas WHERE favorite=1');
  return `<div class="head"><div><div class="sub">${nAll ? `${nAll} محفوظ${nFav ? ` · ${nFav} في المفضلة` : ''}` : 'أفكارك وملاحظاتك وروابطك'}</div><div class="big">أفكاري</div></div></div>
  <div class="search">${ic('search', 's')}<input placeholder="ابحث في الأفكار والوسوم والروابط" value="${esc(UI.ideaQ)}" data-in="ideaSearch"></div>
  <div class="chips">${[['all', 'الكل'], ['fav', 'المفضلة'], ...opt(IDEA_KINDS)].map(([k, l]) => `<button class="chip ${UI.ideaKind === k ? 'on' : ''}" data-a="ideaKind" data-k="${k}">${l}</button>`).join('')}</div>
  ${topTags.length ? `<div class="chips" style="margin-top:-2px">${topTags.map(([t, n]) => `<button class="chip" style="font-size:13px;box-shadow:none;background:var(--card2)" data-a="ideaTag" data-t="${esc(t)}">#${esc(t)} <span class="num" style="opacity:.6">${n}</span></button>`).join('')}</div>` : ''}
  ${rows.length ? `<div class="list" style="margin-top:6px">${rows.map(ideaRow).join('')}</div>` : emptyState('bulb', UI.ideaQ ? 'لا نتائج' : 'لا شيء هنا بعد', 'newIdea', 'احفظ فكرة')}`;
};
let ideaT; A.ideaSearch = v => { UI.ideaQ = v; clearTimeout(ideaT); ideaT = setTimeout(() => { render(); const i = $('[data-in=ideaSearch]'); i.focus(); i.setSelectionRange(v.length, v.length); }, 250); };
A.ideaKind = d => { UI.ideaKind = d.k; render(); };
A.ideaTag = d => { UI.ideaQ = d.t; UI.ideaKind = 'all'; render(); };
function openIdeaForm(id, pre = {}) {
  const i = id ? one('SELECT * FROM ideas WHERE id=?', [id]) : { kind: Nav.tab === 'ideas' && IDEA_KINDS[UI.ideaKind] ? UI.ideaKind : 'general', favorite: 0, ...pre };
  openForm({
    title: id ? 'تعديل' : 'حفظ جديد', values: i,
    groups: [[{ k: 'kind', label: 'النوع', type: 'opts', options: opt(IDEA_KINDS) }], [{ k: 'title', label: 'العنوان', req: true }, { k: 'url', label: 'الرابط', type: 'url', ph: 'https://' }],
      [{ k: 'body', label: 'المحتوى أو الكود', type: 'textarea' }], [{ k: 'tags', label: 'الوسوم', ph: 'مفصولة بفواصل: flutter, تسويق' }, { k: 'favorite', label: 'في المفضلة', type: 'toggle' }]],
    onSave: v => {
      const row = { ...v, tags: v.tags.split(/[,،]/).map(t => t.trim().replace(/^#/, '')).filter(Boolean).join(','), updated_at: nowISO() };
      if (row.url && !/^https?:\/\//i.test(row.url)) row.url = 'https://' + row.url;
      if (id) update('ideas', id, row); else insert('ideas', { ...row, created_at: nowISO() });
      toast('تم الحفظ'); refresh();
    },
    onDelete: id ? () => { run('DELETE FROM ideas WHERE id=?', [id]); toast('تم الحذف'); refresh(); } : null,
  });
}
A.newIdea = () => openIdeaForm(null);
A.ideaDetail = d => {
  const i = one('SELECT * FROM ideas WHERE id=?', [+d.id]); if (!i) return;
  const tags = (i.tags || '').split(',').filter(Boolean);
  const isCode = i.kind === 'code' || /^(\s{2,}|\t)|[{};]\s*$/m.test(i.body || '') && i.kind === 'tech';
  const sh = openSheet({
    title: IDEA_KINDS[i.kind], right: 'تعديل', full: true, onRight: s => { s.close(); openIdeaForm(i.id); },
    body: `<h2 style="margin:6px 0 6px;font-size:24px;line-height:1.3">${esc(i.title)}</h2>
    <div class="sub" style="margin-bottom:10px">${esc(fmtStamp(i.updated_at))}</div>
    ${tags.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${tags.map(t => `<span class="pill acc">#${esc(t)}</span>`).join('')}</div>` : ''}
    ${i.url && /^https?:\/\//i.test(i.url) ? `<a class="card" style="display:flex;gap:10px;align-items:center;color:var(--acc);text-decoration:none;margin-bottom:10px" href="${esc(i.url)}" target="_blank" rel="noopener">${ic('link', 's')}<span style="overflow-wrap:anywhere;direction:ltr;text-align:right;flex:1">${esc(i.url)}</span></a>` : ''}
    ${i.body ? (isCode ? `<pre class="code">${esc(i.body)}</pre>` : `<div class="card prose">${esc(i.body)}</div>`) : ''}
    <div class="grid2" style="margin-top:12px"><button class="btn sec" data-fav>${ic('star', 's')} ${i.favorite ? 'إزالة من المفضلة' : 'إلى المفضلة'}</button><button class="btn sec" data-copy>${ic('copy', 's')} نسخ</button></div>
    ${i.kind === 'project' ? `<button class="btn sec w" style="margin-top:8px" data-toproj>${ic('folder', 's')} تحويلها إلى مشروع</button>` : ''}`,
  });
  sh.body.addEventListener('click', e => {
    if (e.target.closest('[data-fav]')) { update('ideas', i.id, { favorite: i.favorite ? 0 : 1 }); sh.close(); refresh(); }
    if (e.target.closest('[data-copy]')) copyText([i.title, i.url, i.body].filter(Boolean).join('\n\n'));
    if (e.target.closest('[data-toproj]')) { const pid = insert('projects', { name: i.title, description: i.body, status: 'planning', priority: 'medium', start_date: today(), created_at: nowISO(), updated_at: nowISO() }); logActivity(pid, 'create', 'أُنشئ من فكرة محفوظة'); sh.close(); go('projects'); push('project', { id: pid }); toast('أُنشئ المشروع'); }
  });
};
/* ========== المساعد الذكي ========== */
const SCOPES = { projects: 'المشاريع والملاحظات والتعديلات', money: 'المصروفات والدخل والميزانيات', subs: 'الاشتراكات', tasks: 'المهام', ideas: 'الأفكار والملاحظات' };
const AI = { view: [], api: [], plain: [], scopes: null, consented: false, busy: false, sample: undefined, pending: {}, notes: [], abort: null };

async function aiProvider() {
  if (AI.sample === undefined) {
    AI.sample = null;
    try { if (window.claude?.use) AI.sample = await Promise.race([window.claude.use('sample'), sleep(4000).then(() => null)]); } catch { AI.sample = null; }
  }
  if (AI.sample) return 'sample';
  if (App.settings.ai_key) return 'api';
  return null;
}
function sysPrompt() {
  const d = new Date();
  return `أنت «مساعد مساحتي»، مساعد شخصي داخل تطبيق لإدارة المشاريع والمصروفات والمهام والأفكار، يعمل لمستخدم واحد هو صاحب الجهاز.
التاريخ اليوم: ${today()} (${DAYS[d.getDay()]})، العملة الأساسية: الريال السعودي (SAR).
القواعد:
- أجب بالعربية بإيجاز ووضوح، واستخدم قوائم قصيرة عند الحاجة. لا تستخدم Markdown الثقيل؛ النص يُعرض كما هو.
- اعتمد فقط على البيانات التي تُرجعها الأدوات. لا تخترع أرقاماً أو عناصر. إذا لم تكن هناك بيانات قل ذلك.
- إذا رفضت أداة لأن المستخدم لم يسمح بالوصول لقسم ما، أخبره بأدب أنه يستطيع تفعيل الإذن من زر الأذونات.
- لا تستطيع تعديل أي شيء مباشرة. لأي إضافة أو تعديل أو حذف استخدم أداة propose_action، ثم أخبر المستخدم أن الاقتراح بانتظار موافقته. لا تقل إنه تم التنفيذ.
- المبالغ محولة إلى الريال في الإجماليات، والمبلغ الأصلي مع عملته في التفاصيل.`;
}
/* ---------- الأدوات ---------- */
const T = (name, scope, description, props, required, fn) => ({ name, scope, description, schema: { type: 'object', properties: props, required: required || [] }, fn });
const S = (type, description, extra = {}) => ({ type, description, ...extra });
const TOOLS = [
  T('overview', null, 'ملخص عام: عدد المشاريع النشطة، التعديلات المعلقة، مهام اليوم والمتأخرة، مصروف الشهر، الاشتراكات. يُرجع فقط الأقسام المسموح بها.', {}, [], () => {
    const o = {}; const s = AI.scopes; const t = today();
    if (s.projects) { o.active_projects = val("SELECT COUNT(*) FROM projects WHERE archived=0 AND status!='done'"); o.pending_changes = val("SELECT COUNT(*) FROM project_changes WHERE status!='done'"); }
    if (s.tasks) { o.tasks_today_open = val("SELECT COUNT(*) FROM tasks WHERE due_date=? AND status IN ('todo','progress')", [t]); o.tasks_overdue = val("SELECT COUNT(*) FROM tasks WHERE due_date<? AND status IN ('todo','progress')", [t]); }
    if (s.money) { const m = monthTotals(0); o.month = m.p.label; o.month_expenses_SAR = +m.exp.toFixed(2); o.month_income_SAR = +m.inc.toFixed(2); }
    if (s.subs) { o.subscriptions_monthly_SAR = +subsMonthly().toFixed(2); o.active_subscriptions = liveSubs().length; }
    if (s.ideas) o.saved_ideas = val('SELECT COUNT(*) FROM ideas');
    return o;
  }),
  T('list_projects', 'projects', 'قائمة المشاريع مع الحالة والأولوية والوصف والتقنيات وعدد التعديلات المعلقة.', { include_archived: S('boolean', 'تضمين المؤرشفة') }, [], ({ include_archived }) =>
    q(`SELECT id,name,description,tech,status,priority,start_date,end_date,archived FROM projects ${include_archived ? '' : 'WHERE archived=0'} ORDER BY updated_at DESC`).map(p => ({ ...p, status: PROJ_STATUS[p.status], priority: PRIO[p.priority], pending_changes: val("SELECT COUNT(*) FROM project_changes WHERE project_id=? AND status!='done'", [p.id]), open_tasks: val("SELECT COUNT(*) FROM tasks WHERE project_id=? AND status IN ('todo','progress')", [p.id]) }))),
  T('get_project', 'projects', 'تفاصيل مشروع: ملاحظاته وتعديلاته وآخر نشاطاته.', { id: S('integer', 'رقم المشروع') }, ['id'], ({ id }) => {
    const p = one('SELECT * FROM projects WHERE id=?', [id]); if (!p) return { error: 'غير موجود' };
    return { project: p, notes: q('SELECT id,title,category,substr(body,1,600) body,updated_at FROM project_notes WHERE project_id=? ORDER BY updated_at DESC LIMIT 30', [id]), changes: q('SELECT id,title,details,priority,status,note_id FROM project_changes WHERE project_id=? ORDER BY created_at DESC LIMIT 50', [id]), links: q('SELECT id,kind,title,url,note FROM project_links WHERE project_id=?', [id]), recent_activity: q('SELECT text,created_at FROM activity WHERE project_id=? ORDER BY created_at DESC LIMIT 15', [id]) };
  }),
  T('pending_changes', 'projects', 'كل التعديلات غير المكتملة في جميع المشاريع غير المؤرشفة.', {}, [], () =>
    q("SELECT c.id,c.title,c.details,c.priority,c.status,p.name project,p.id project_id FROM project_changes c JOIN projects p ON p.id=c.project_id WHERE c.status!='done' AND p.archived=0 ORDER BY CASE c.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END").map(c => ({ ...c, priority: PRIO[c.priority], status: CHANGE_STATUS[c.status] }))),
  T('spending_summary', 'money', 'ملخص المصروفات والدخل لفترة: الإجماليات بالريال، التوزيع حسب التصنيف، أعلى الجهات، والميزانيات.', { from: S('string', 'YYYY-MM-DD'), to: S('string', 'YYYY-MM-DD') }, ['from', 'to'], ({ from, to }) => {
    const r = txBetween(from, to); const ex = r.filter(x => x.type === 'expense');
    const byCat = {}; ex.forEach(x => { const n = cat(x.category_id)?.name || 'غير مصنّف'; byCat[n] = +((byCat[n] || 0) + toSAR(x.amount, x.currency)).toFixed(2); });
    const mer = {}; ex.forEach(x => { mer[x.merchant || '—'] = (mer[x.merchant || '—'] || 0) + toSAR(x.amount, x.currency); });
    return { from, to, expenses_SAR: +sumSAR(ex).toFixed(2), income_SAR: +sumSAR(r.filter(x => x.type === 'income')).toFixed(2), count: r.length, by_category: byCat, top_merchants: Object.entries(mer).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ merchant: k, SAR: +v.toFixed(2) })), monthly_budgets: cats().filter(c => c.budget > 0).map(c => ({ category: c.name, budget_SAR: c.budget })) };
  }),
  T('list_transactions', 'money', 'قائمة العمليات في فترة مع إمكانية البحث بالنص.', { from: S('string', 'YYYY-MM-DD'), to: S('string', 'YYYY-MM-DD'), query: S('string', 'نص بحث اختياري'), limit: S('integer', 'الحد الأقصى، افتراضياً 40') }, ['from', 'to'], ({ from, to, query, limit = 40 }) =>
    txBetween(from, to).filter(x => !query || `${x.merchant} ${x.note} ${x.bank}`.includes(query)).slice(0, Math.min(200, limit)).map(x => ({ id: x.id, type: x.type === 'income' ? 'دخل' : 'مصروف', amount: x.amount, currency: x.currency, category: cat(x.category_id)?.name, merchant: x.merchant, date: x.date, method: x.method }))),
  T('subscriptions', 'subs', 'الاشتراكات مع المبالغ ودورات الدفع ومواعيد الدفع القادمة. days_ahead يحدد القادمة خلال عدد أيام.', { days_ahead: S('integer', 'اختياري') }, [], ({ days_ahead }) => {
    let l = q('SELECT id,name,amount,currency,cycle,next_date,trial_end,status,method FROM subscriptions ORDER BY next_date');
    if (days_ahead) l = l.filter(s => (s.status === 'active' || s.status === 'trial') && (s.status === 'trial' ? s.trial_end : s.next_date) <= addDays(today(), days_ahead));
    return { monthly_total_SAR: +subsMonthly().toFixed(2), yearly_total_SAR: +(subsMonthly() * 12).toFixed(2), items: l.map(s => ({ ...s, cycle: SUB_CYCLES[s.cycle], status: SUB_STATUS[s.status] })) };
  }),
  T('list_tasks', 'tasks', 'المهام حسب العرض: today, upcoming, overdue, done, all, nodate.', { view: S('string', 'today|upcoming|overdue|done|all|nodate') }, ['view'], ({ view }) => {
    const t = today(), o = "status IN ('todo','progress')";
    const w = { today: [`${o} AND due_date=?`, [t]], upcoming: [`${o} AND due_date>?`, [t]], overdue: [`${o} AND due_date<?`, [t]], done: ["status='done'", []], nodate: [`${o} AND due_date IS NULL`, []], all: ['1=1', []] }[view] || ['1=1', []];
    return q(`SELECT t.id,t.title,t.description,t.priority,t.status,t.due_date,t.due_time,p.name project FROM tasks t LEFT JOIN projects p ON p.id=t.project_id WHERE ${w[0].replace(/status|due_date/g, m => 't.' + m)} ORDER BY t.due_date LIMIT 100`, w[1]).map(x => ({ ...x, priority: PRIO[x.priority], status: TASK_STATUS[x.status] }));
  }),
  T('search_ideas', 'ideas', 'البحث في الأفكار والملاحظات المحفوظة بالعنوان والمحتوى والوسوم.', { query: S('string', 'نص البحث، فارغ لأحدث العناصر') }, [], ({ query = '' }) =>
    q('SELECT id,kind,title,substr(body,1,500) body,url,tags,favorite,updated_at FROM ideas WHERE title LIKE ? OR body LIKE ? OR tags LIKE ? ORDER BY updated_at DESC LIMIT 25', [`%${query}%`, `%${query}%`, `%${query}%`]).map(i => ({ ...i, kind: IDEA_KINDS[i.kind] }))),
  T('propose_action', null, `اقترح إضافة أو تعديل أو حذف. لا يُنفّذ إلا بعد موافقة المستخدم.
action أحد: create_project_link, create_task, update_task, delete_task, create_transaction, delete_transaction, create_idea, create_project, create_project_note, create_project_change, update_change_status, create_subscription.
data حسب النوع:
create_task/update_task: {title, description?, priority: low|medium|high|urgent, due_date?: YYYY-MM-DD, due_time?: HH:MM, project_id?, status?: todo|progress|done|cancelled}
create_transaction: {type: expense|income, amount, currency?: SAR, category?: اسم التصنيف, merchant?, date?: YYYY-MM-DD, method?}
create_idea: {kind: project|business|tech|link|code|general|ref, title, body?, url?, tags?: "a,b"}
create_project: {name, description?, tech?, priority?, status?: idea|planning|active|paused|done, start_date?, end_date?, notes?: [{title, body, category?}], changes?: [{title, details?, priority?}], tasks?: [{title, description?, priority?, due_date?}], links?: [{kind: github|live|railway|staging|design|docs|api|db|other, url, title?}]} — أنشئ المشروع بكل ملاحظاته وتعديلاته ومهامه في اقتراح واحد
create_project_note: {project_id, title, body, category?: general|tech|design|bug|idea|meeting}
create_project_change: {project_id, title, details?, priority?}
create_project_link: {project_id, kind: github|live|railway|staging|design|docs|api|db|other, url, title?}
update_change_status: {status: pending|progress|done}
create_subscription: {name, amount, currency?, cycle: weekly|monthly|quarterly|semiannual|yearly, next_date: YYYY-MM-DD, method?}
id مطلوب للتعديل والحذف.`, { action: S('string', 'نوع العملية'), id: S('integer', 'رقم العنصر عند التعديل أو الحذف'), data: S('object', 'البيانات'), summary: S('string', 'وصف قصير بالعربية لما سيحدث') }, ['action', 'summary'], input => {
    const k = 'p' + Date.now() + Math.random().toString(36).slice(2, 5);
    AI.pending[k] = input; AI.view.push({ kind: 'prop', key: k, input }); drawChat();
    return { status: 'awaiting_user_approval', note: 'عُرض الاقتراح على المستخدم. لم يُنفّذ بعد.' };
  }),
];
const SCOPE_LABEL = { overview: 'ملخص عام', list_projects: 'المشاريع', get_project: 'تفاصيل مشروع', pending_changes: 'التعديلات المعلقة', spending_summary: 'ملخص المصروفات', list_transactions: 'العمليات', subscriptions: 'الاشتراكات', list_tasks: 'المهام', search_ideas: 'الأفكار' };
function runTool(name, input) {
  const t = TOOLS.find(x => x.name === name); if (!t) return { error: 'أداة غير معروفة' };
  if (t.scope && !AI.scopes[t.scope]) { AI.view.push({ kind: 'sys', text: `طلب المساعد «${SCOPE_LABEL[name]}» ورُفض لأنك لم تسمح بقسم ${SCOPES[t.scope]}` }); drawChat(); return { error: `المستخدم لم يسمح بالوصول إلى: ${SCOPES[t.scope]}` }; }
  if (name !== 'propose_action') { AI.view.push({ kind: 'sys', text: `اطّلع المساعد على: ${SCOPE_LABEL[name]}` }); drawChat(); }
  try { return t.fn(input || {}); } catch (e) { return { error: e.message }; }
}

/* ---------- تنفيذ الاقتراحات بعد الموافقة ---------- */
function executeAction({ action, id, data = {} }) {
  const d = data, n = nowISO();
  const P = x => ({ low: 1, medium: 1, high: 1, urgent: 1 }[x] ? x : 'medium');
  switch (action) {
    case 'create_task': return insert('tasks', { title: d.title, description: d.description, priority: P(d.priority), due_date: d.due_date, due_time: d.due_time, project_id: d.project_id || null, status: d.status || 'todo', created_at: n });
    case 'update_task': { const t = one('SELECT * FROM tasks WHERE id=?', [id]); if (!t) throw new Error('المهمة غير موجودة'); const u = {}; ['title', 'description', 'due_date', 'due_time', 'project_id', 'status'].forEach(k => { if (d[k] !== undefined) u[k] = d[k]; }); if (d.priority) u.priority = P(d.priority); if (u.status) u.completed_at = u.status === 'done' ? n : null; return update('tasks', id, u); }
    case 'delete_task': return run('DELETE FROM tasks WHERE id=?', [id]);
    case 'create_transaction': { if (!(+d.amount > 0)) throw new Error('مبلغ غير صالح'); return insert('transactions', { type: d.type === 'income' ? 'income' : 'expense', amount: +d.amount, currency: CURRENCIES[d.currency] ? d.currency : 'SAR', category_id: d.type === 'income' ? null : (cats().find(c => c.name === d.category)?.id || guessCategory(d.merchant)), merchant: d.merchant, date: d.date || today(), method: d.method, source: 'assistant', created_at: n }); }
    case 'delete_transaction': return run('DELETE FROM transactions WHERE id=?', [id]);
    case 'create_idea': return insert('ideas', { kind: IDEA_KINDS[d.kind] ? d.kind : 'general', title: d.title, body: d.body, url: d.url, tags: d.tags, favorite: 0, created_at: n, updated_at: n });
    case 'create_project': {
      if (!d.name) throw new Error('اسم المشروع مطلوب');
      const pid = insert('projects', { name: d.name, description: d.description, tech: Array.isArray(d.tech) ? d.tech.join('، ') : d.tech, priority: P(d.priority), status: PROJ_STATUS[d.status] ? d.status : 'active', start_date: d.start_date || today(), end_date: d.end_date, created_at: n, updated_at: n });
      logActivity(pid, 'create', 'أُنشئ عبر المساعد');
      (d.notes || []).forEach(x => x?.title || x?.body ? insert('project_notes', { project_id: pid, title: x.title, body: x.body, category: NOTE_CATS[x.category] ? x.category : 'general', created_at: n, updated_at: n }) : 0);
      (d.changes || []).forEach(x => x?.title ? insert('project_changes', { project_id: pid, title: x.title, details: x.details, priority: P(x.priority), status: 'pending', created_at: n, updated_at: n }) : 0);
      (d.tasks || []).forEach(x => x?.title ? insert('tasks', { title: x.title, description: x.description, priority: P(x.priority), due_date: x.due_date, project_id: pid, status: 'todo', created_at: n }) : 0);
      (d.links || []).forEach((x, i) => { if (!x?.url) return; let u = String(x.url).trim(); if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u; insert('project_links', { project_id: pid, kind: LINK_KINDS[x.kind] ? x.kind : (guessLinkKind(u) || 'other'), title: x.title, url: u, sort: i + 1, created_at: n }); });
      const extra = [d.notes?.length && `${d.notes.length} ملاحظة`, d.changes?.length && `${d.changes.length} تعديل`, d.tasks?.length && `${d.tasks.length} مهمة`].filter(Boolean);
      if (extra.length) logActivity(pid, 'create', 'أُضيف: ' + extra.join('، '));
      return pid;
    }
    case 'create_project_note': { if (!one('SELECT id FROM projects WHERE id=?', [d.project_id])) throw new Error('المشروع غير موجود'); insert('project_notes', { project_id: d.project_id, title: d.title, body: d.body, category: NOTE_CATS[d.category] ? d.category : 'general', created_at: n, updated_at: n }); return logActivity(d.project_id, 'note', `أضاف المساعد ملاحظة «${d.title}»`); }
    case 'create_project_change': { if (!one('SELECT id FROM projects WHERE id=?', [d.project_id])) throw new Error('المشروع غير موجود'); insert('project_changes', { project_id: d.project_id, title: d.title, details: d.details, priority: P(d.priority), status: 'pending', created_at: n, updated_at: n }); return logActivity(d.project_id, 'change', `سجّل المساعد تعديل «${d.title}»`); }
    case 'create_project_link': { if (!one('SELECT id FROM projects WHERE id=?', [d.project_id])) throw new Error('المشروع غير موجود'); let u = String(d.url || '').trim(); if (!u) throw new Error('الرابط مطلوب'); if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u; insert('project_links', { project_id: d.project_id, kind: LINK_KINDS[d.kind] ? d.kind : (guessLinkKind(u) || 'other'), title: d.title, url: u, created_at: n }); return logActivity(d.project_id, 'link', `أضاف المساعد رابط «${d.title || u}»`); }
    case 'update_change_status': { const c = one('SELECT * FROM project_changes WHERE id=?', [id]); if (!c) throw new Error('التعديل غير موجود'); update('project_changes', id, { status: CHANGE_STATUS[d.status] ? d.status : c.status, updated_at: n, done_at: d.status === 'done' ? n : null }); return logActivity(c.project_id, 'change', `«${c.title}» ← ${CHANGE_STATUS[d.status]}`); }
    case 'create_subscription': { if (!(+d.amount > 0) || !d.next_date) throw new Error('بيانات ناقصة'); return insert('subscriptions', { name: d.name, amount: +d.amount, currency: CURRENCIES[d.currency] ? d.currency : 'SAR', cycle: SUB_CYCLES[d.cycle] ? d.cycle : 'monthly', next_date: d.next_date, start_date: today(), method: d.method, status: 'active', remind_days: 3, auto_tx: 1, category_id: catIdByName('التقنية'), created_at: n }); }
    default: throw new Error('عملية غير مدعومة: ' + action);
  }
}

/* ---------- الاتصال بـ Claude ---------- */
async function callAPI() {
  const tools = TOOLS.map(t => ({ name: t.name, description: t.description, input_schema: t.schema }));
  for (let step = 0; step < 8; step++) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: AI.abort.signal,
      headers: { 'content-type': 'application/json', 'x-api-key': App.settings.ai_key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: App.settings.ai_model || 'claude-sonnet-5-5', max_tokens: 1500, system: sysPrompt(), tools, messages: AI.api }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j?.error?.message || `خطأ ${res.status}`);
    AI.api.push({ role: 'assistant', content: j.content });
    const txt = j.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    if (txt) { AI.view.push({ kind: 'a', text: txt }); drawChat(); }
    if (j.stop_reason !== 'tool_use') return;
    const results = j.content.filter(b => b.type === 'tool_use').map(b => ({ type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(runTool(b.name, b.input)) }));
    AI.api.push({ role: 'user', content: results });
  }
}
async function callSample() {
  const tools = TOOLS.map(t => ({ name: t.name, description: t.description, inputSchema: t.schema, execute: inp => runTool(t.name, inp) }));
  const msgs = AI.plain.map((m, i) => ({ role: m.role, content: i === 0 ? sysPrompt() + '\n\n---\n\n' + m.content : m.content }));
  const live = { kind: 'a', text: '…' }; AI.view.push(live); drawChat();
  const r = await AI.sample(msgs, { tools, cache: false, signal: AI.abort.signal, onText: ({ text }) => { live.text = text; drawChat(true); } });
  live.text = (r.text || '').trim() || 'لم أتلقَّ رداً.'; AI.plain.push({ role: 'assistant', content: live.text }); drawChat();
}
async function aiSend(text) {
  text = text.trim(); if (!text || AI.busy) return;
  const prov = await aiProvider();
  if (!prov) return aiSetupNeeded();
  if (!AI.consented) { const ok = await aiConsent(); if (!ok) return; }
  const pre = AI.notes.length ? `(ملاحظة للنظام: نفّذ المستخدم ما يلي بعد موافقته: ${AI.notes.splice(0).join('؛ ')})\n` : '';
  AI.view.push({ kind: 'u', text }); AI.api.push({ role: 'user', content: pre + text }); AI.plain.push({ role: 'user', content: pre + text });
  AI.busy = true; AI.abort = new AbortController(); drawChat();
  try { if (prov === 'api') await callAPI(); else await callSample(); }
  catch (e) {
    if (e.name !== 'AbortError') AI.view.push({ kind: 'sys', text: e.code === 'not_granted' ? 'لم يُسمح بطلب Claude من هذه الصفحة.' : e.code === 'rate_limited' ? 'تم بلوغ حد الاستخدام مؤقتاً، حاول لاحقاً.' : /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? 'تعذّر الاتصال. المساعد يحتاج إلى الإنترنت.' : 'خطأ: ' + e.message });
    // إبقاء السجل متسقاً
    while (AI.api.length && AI.api[AI.api.length - 1].role === 'user' && Array.isArray(AI.api[AI.api.length - 1].content)) AI.api.pop();
    if (AI.api.length && AI.api[AI.api.length - 1].role === 'user') AI.api.pop();
    if (AI.plain.length && AI.plain[AI.plain.length - 1].role === 'user') AI.plain.pop();
  }
  AI.busy = false; drawChat();
}
function aiConsent() {
  return new Promise(res => {
    const sc = { ...(App.settings.ai_scopes || { projects: 1, money: 1, subs: 1, tasks: 1, ideas: 1 }) };
    const sh = openSheet({
      title: 'إذن الوصول للبيانات', right: 'موافقة',
      body: `<p class="hint" style="font-size:14px">سيُرسل إلى Claude: رسالتك، ونتائج البحث في الأقسام التي تسمح بها أدناه فقط، وفقط عندما يطلبها المساعد. ستظهر كل عملية اطّلاع في المحادثة. أي إضافة أو تعديل أو حذف يحتاج موافقتك.</p>
      <div class="fg">${Object.entries(SCOPES).map(([k, l]) => `<div class="f"><label style="width:auto;flex:1;color:var(--ink)">${l}</label><span class="tg"><input type="checkbox" data-sc="${k}" ${sc[k] ? 'checked' : ''}><span></span></span></div>`).join('')}</div>
      <div class="fg"><div class="f"><label style="width:auto;flex:1;color:var(--ink)">تذكّر هذه الأذونات</label><span class="tg"><input type="checkbox" data-rem ${App.settings.ai_remember ? 'checked' : ''}><span></span></span></div></div>
      <p class="hint">${App.settings.ai_key && !AI.sample ? 'الاتصال مباشر من جهازك إلى Anthropic بمفتاحك.' : 'يتم الطلب عبر حسابك في Claude.'}</p>`,
      onRight: s => {
        $$('[data-sc]', s.body).forEach(i => sc[i.dataset.sc] = i.checked ? 1 : 0);
        AI.scopes = sc; AI.consented = true;
        const rem = $('[data-rem]', s.body).checked; setSetting('ai_remember', rem ? 1 : 0); setSetting('ai_scopes', rem ? sc : null);
        s.close(); res(true);
      }, onClose: () => res(AI.consented),
    });
  });
}
function aiSetupNeeded() {
  openSheet({ title: 'إعداد المساعد', body: `<div class="card prose" style="font-size:15px">لتشغيل المساعد خارج Claude أضف مفتاح Anthropic API من الإعدادات ← المساعد الذكي. يُحفظ المفتاح داخل قاعدة البيانات المشفّرة، والاتصال مباشر من جهازك دون أي خادم وسيط.

تحصل على المفتاح من console.anthropic.com.</div><button class="btn w" style="margin-top:12px" data-a="openSettingsAI">فتح الإعدادات</button>` });
}
A.openSettingsAI = () => { closeAllSheets(); push('settings'); };

/* ---------- واجهة المحادثة ---------- */
let chatSheet = null;
A.assistant = async () => {
  if (App.settings.ai_remember && App.settings.ai_scopes && !AI.consented) { AI.scopes = App.settings.ai_scopes; AI.consented = true; }
  chatSheet = openSheet({ title: 'المساعد الذكي', left: 'إغلاق', right: 'الأذونات', full: true, onRight: () => { AI.consented = false; aiConsent().then(drawChat); }, onClose: () => { chatSheet = null; AI.abort?.abort(); }, body: '' });
  const sheet = chatSheet.el.querySelector('.sheet');
  sheet.insertAdjacentHTML('beforeend', `<form class="composer"><textarea rows="1" placeholder="اسأل عن مشاريعك أو مصروفك…" enterkeyhint="send"></textarea><button aria-label="إرسال">${ic('send')}</button></form>`);
  const f = sheet.querySelector('.composer'), ta = f.querySelector('textarea');
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } });
  f.addEventListener('submit', e => { e.preventDefault(); const v = ta.value; ta.value = ''; ta.style.height = ''; aiSend(v); });
  chatSheet.body.addEventListener('click', e => {
    const sg = e.target.closest('[data-sg]'); if (sg) return aiSend(sg.dataset.sg);
    const ok = e.target.closest('[data-approve]'), no = e.target.closest('[data-reject]');
    if (ok || no) {
      const k = (ok || no).dataset[ok ? 'approve' : 'reject']; const p = AI.pending[k]; if (!p) return;
      delete AI.pending[k]; const item = AI.view.find(v => v.key === k);
      if (ok) { try { const rid = executeAction(p); item.done = 'ok'; item.pid = p.action === 'create_project' ? rid : null; AI.notes.push(p.summary + (p.action.startsWith('create') && rid ? ` (الرقم ${rid})` : '')); toast('تم التنفيذ'); refresh(); } catch (er) { item.done = 'err'; item.err = er.message; } }
      else { item.done = 'no'; AI.notes.push('رفض: ' + p.summary); }
      drawChat();
    }
    if (e.target.closest('[data-stop]')) AI.abort?.abort();
    const op = e.target.closest('[data-openp]'); if (op) { chatSheet.close(); go('projects'); push('project', { id: +op.dataset.openp }); }
  });
  drawChat();
  const prov = await aiProvider(); if (chatSheet && !prov && !AI.view.length) drawChat();
};
function propPreview(p) {
  const d = p.data || {};
  if (p.action === 'create_project') {
    const li = (arr, f) => (arr || []).map(x => `<li>${esc(f(x))}</li>`).join('');
    return `<div class="card" style="margin:8px 0 10px;box-shadow:none;background:var(--card2);font-size:14px"><b style="font-size:16px">${esc(d.name)}</b>${d.description ? `<p style="margin:4px 0" class="sub">${esc(d.description)}</p>` : ''}
    <div class="sub">${esc([PROJ_STATUS[d.status] || PROJ_STATUS.active, PRIO[d.priority] || PRIO.medium, d.tech && (Array.isArray(d.tech) ? d.tech.join('، ') : d.tech), d.end_date && 'حتى ' + d.end_date].filter(Boolean).join(' · '))}</div>
    ${d.notes?.length ? `<b>الملاحظات</b><ul style="margin:2px 0;padding-inline-start:18px">${li(d.notes, x => x.title || x.body)}</ul>` : ''}
    ${d.changes?.length ? `<b>التعديلات</b><ul style="margin:2px 0;padding-inline-start:18px">${li(d.changes, x => x.title)}</ul>` : ''}
    ${d.tasks?.length ? `<b>المهام</b><ul style="margin:2px 0;padding-inline-start:18px">${li(d.tasks, x => x.title + (x.due_date ? ' — ' + x.due_date : ''))}</ul>` : ''}</div>`;
  }
  return `<pre>${esc(JSON.stringify({ action: p.action, id: p.id, ...d }, null, 1))}</pre>`;
}
function drawChat(streaming) {
  if (!chatSheet) return;
  const b = chatSheet.body;
  const atBottom = b.scrollHeight - b.scrollTop - b.clientHeight < 80;
  const sugg = ['لخص لي جميع مشاريعي', 'ما هي التعديلات المعلقة في مشاريعي؟', 'كم صرفت هذا الشهر؟', 'ما الاشتراكات التي ستُخصم قريباً؟', 'ما أهم المهام التي يجب أن أنجزها اليوم؟', 'ابحث لي عن فكرة حفظتها سابقاً عن'];
  const items = AI.view.map(v => {
    if (v.kind === 'u') return `<div class="msg u">${esc(v.text)}</div>`;
    if (v.kind === 'a') return `<div class="msg a">${esc(v.text)}</div>`;
    if (v.kind === 'sys') return `<div class="msg sys">${esc(v.text)}</div>`;
    const p = v.input;
    return `<div class="prop"><b>${ic('shield', 's')} اقتراح يحتاج موافقتك</b>${esc(p.summary)}${propPreview(p)}
    ${v.done ? `<div class="pill ${v.done === 'ok' ? 'g' : v.done === 'no' ? '' : 'r'}">${v.done === 'ok' ? 'نُفّذ' : v.done === 'no' ? 'رُفض' : 'فشل: ' + esc(v.err)}</div>${v.pid ? ` <button class="pill acc" style="min-height:30px" data-openp="${v.pid}">فتح المشروع</button>` : ''}` : `<div class="acts"><button class="btn sec" data-reject="${v.key}">رفض</button><button class="btn" data-approve="${v.key}">موافقة وتنفيذ</button></div>`}</div>`;
  }).join('');
  b.innerHTML = `<div class="msgs">${AI.view.length ? items : `<div style="text-align:center;padding:20px 10px 4px"><div class="lock" style="position:static;padding:0;background:none"><div class="logo">${ic('spark')}</div></div><b style="font-size:18px">كيف أساعدك؟</b><p class="sub">أعتمد على بياناتك الفعلية بعد إذنك، ولا أعدّل شيئاً دون موافقتك.</p></div>
  <div class="sugg">${sugg.map(s => `<button data-sg="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}
  ${AI.busy && !streaming ? `<div class="msg sys">يفكّر… <button data-stop style="color:var(--acc);min-height:32px">إيقاف</button></div>` : ''}</div>`;
  if (atBottom || !streaming) b.scrollTop = b.scrollHeight;
}
/* ========== الإعدادات ========== */
V.settings = () => {
  const s = App.settings;
  const counts = { p: val('SELECT COUNT(*) FROM projects'), t: val('SELECT COUNT(*) FROM transactions'), k: val('SELECT COUNT(*) FROM tasks'), i: val('SELECT COUNT(*) FROM ideas'), f: val('SELECT COUNT(*) FROM attachments') };
  after(async () => {
    const el = $('#storeInfo'); if (!el) return;
    try { const e = await navigator.storage?.estimate?.(); const p = await navigator.storage?.persisted?.(); el.textContent = `${e ? (e.usage / 1048576).toFixed(1) + ' MB مستخدمة' : ''}${p ? ' · تخزين دائم' : ' · قد يمسح Safari البيانات إن لم يُثبَّت التطبيق على الشاشة الرئيسية'}`; } catch { }
    const fe = $('#faceRow'); const m = await vaultMeta(); const av = await FaceID.available();
    if (fe) fe.innerHTML = `<span class="dot">${ic('face')}</span><div class="t"><b>Face ID</b><small>${m?.face ? (m.face.mode === 'device' ? 'مفعّل (مفتاح الجهاز)' : 'مفعّل — يفك تشفير بياناتك') : inFrame ? 'يعمل فقط في النسخة المثبتة على الشاشة الرئيسية' : av ? 'غير مفعّل' : 'غير متاح في هذا المتصفح'}</small></div><span class="tg"><input type="checkbox" data-face ${m?.face ? 'checked' : ''} ${av || m?.face ? '' : 'disabled'}><span></span></span>`;
    const ai = $('#aiProv'); if (ai) { const pr = await aiProvider(); ai.textContent = pr === 'sample' ? 'متصل عبر حسابك في Claude' : pr === 'api' ? 'متصل بمفتاح API' : 'غير مُعدّ'; }
  });
  return `${topbar('الإعدادات')}
  <div class="h2">المظهر والعملة</div>
  <div class="list">
   <div class="row"><span class="dot n">${ic('spark')}</span><div class="t"><b>المظهر</b></div><select data-set="theme" style="border:0;background:none;font-size:16px;color:var(--acc)">${[['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']].map(([k, l]) => `<option value="${k}" ${s.theme === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   <div class="row"><span class="dot n">${ic('money')}</span><div class="t"><b>العملة الافتراضية</b></div><select data-set="currency" style="border:0;background:none;font-size:16px;color:var(--acc)">${Object.keys(CURRENCIES).map(c => `<option ${s.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
   <button class="row" data-a="ratesEdit"><span class="dot n">${ic('repeat')}</span><div class="t"><b>أسعار الصرف</b><small>لتحويل العملات الأخرى إلى الريال في الإجماليات</small></div>${ic('chev', 's')}</button>
  </div>
  <div class="h2">الأمان</div>
  <div class="list">
   <div class="row" id="faceRow"><span class="dot">${ic('face')}</span><div class="t"><b>Face ID</b><small>…</small></div></div>
   <button class="row" data-a="changePin"><span class="dot">${ic('lock')}</span><div class="t"><b>تغيير رمز المرور</b></div>${ic('chev', 's')}</button>
   <div class="row"><span class="dot">${ic('clock')}</span><div class="t"><b>القفل التلقائي</b></div><select data-set="autolock" style="border:0;background:none;font-size:16px;color:var(--acc)">${[[0, 'فوراً'], [1, 'بعد دقيقة'], [5, 'بعد 5 دقائق'], [15, 'بعد 15 دقيقة'], [-1, 'أبداً']].map(([k, l]) => `<option value="${k}" ${+s.autolock === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   <button class="row" data-a="lockNow"><span class="dot">${ic('shield')}</span><div class="t"><b>قفل الآن</b></div></button>
  </div>
  <p class="hint">قاعدة البيانات مشفّرة بـ AES-256-GCM بمفتاح مشتق من رمز المرور (PBKDF2، ${PBKDF2_ITER.toLocaleString('en-US')} دورة).</p>
  <div class="h2">المساعد الذكي</div>
  <div class="list">
   <div class="row"><span class="dot a">${ic('spark')}</span><div class="t"><b>الحالة</b><small id="aiProv">…</small></div></div>
   <button class="row" data-a="aiKey"><span class="dot a">${ic('lock')}</span><div class="t"><b>مفتاح Anthropic API</b><small>${s.ai_key ? 'محفوظ مشفّراً · ' + esc(s.ai_key.slice(0, 7)) + '…' + esc(s.ai_key.slice(-4)) : 'للتشغيل خارج Claude'}</small></div>${ic('chev', 's')}</button>
   <button class="row" data-a="aiModel"><span class="dot a">${ic('chip')}</span><div class="t"><b>النموذج</b><small dir="ltr" style="text-align:right">${esc(s.ai_model)}</small></div>${ic('chev', 's')}</button>
   <button class="row" data-a="aiForget"><span class="dot a">${ic('x')}</span><div class="t"><b>مسح المحادثة والأذونات</b></div></button>
  </div>
  <div class="h2">البيانات</div>
  <div class="list">
   <button class="row" data-a="backupExport"><span class="dot g">${ic('down')}</span><div class="t"><b>تصدير نسخة احتياطية مشفّرة</b><small>كل البيانات والمرفقات في ملف واحد</small></div></button>
   <button class="row" data-a="backupImport"><span class="dot g">${ic('up')}</span><div class="t"><b>استعادة نسخة احتياطية</b><small>تستبدل البيانات الحالية</small></div></button>
   <button class="row" data-a="csvExport"><span class="dot g">${ic('file')}</span><div class="t"><b>تصدير العمليات CSV</b></div></button>
   <button class="row" data-a="wipe"><span class="dot r">${ic('trash')}</span><div class="t"><b style="color:var(--red)">حذف جميع البيانات</b></div></button>
  </div>
  <p class="hint" id="storeInfo">${counts.p} مشروع · ${counts.t} عملية · ${counts.k} مهمة · ${counts.i} فكرة · ${counts.f} مرفق</p>
  <div class="h2">التثبيت على الآيفون</div>
  <div class="card prose" style="font-size:14.5px">افتح التطبيق من رابطه في Safari ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية». سيعمل بملء الشاشة ودون إنترنت، ويحمي iOS بياناته من المسح التلقائي.</div>
  <p class="hint" style="text-align:center;margin-top:16px">مساحتي 1.0 · بياناتك على هذا الجهاز فقط</p>`;
};
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.set) {
    const k = el.dataset.set, v = k === 'autolock' ? +el.value : el.value;
    setSetting(k, v); if (k === 'theme') applyTheme(); toast('تم الحفظ'); return;
  }
  if (el.matches('[data-face]')) {
    try {
      if (el.checked) {
        const r = await FaceID.enable();
        if (r === 'confirm') {
          const ok = await confirmDlg('خطوة أخيرة', 'اضغط «تأكيد» ثم انظر إلى الهاتف ليتحقق Face ID ويحفظ مفتاح الفتح.', 'تأكيد', false);
          if (!ok) throw Object.assign(new Error('أُلغيت العملية'), { name: 'NotAllowedError' });
          await FaceID.confirm();
        }
        const m = await vaultMeta();
        toast(m.face.mode === 'prf' ? 'تم تفعيل Face ID' : 'تم تفعيل Face ID (وضع مفتاح الجهاز)');
      } else { await FaceID.disable(); toast('أُلغي Face ID'); }
    } catch (er) { console.warn(er); el.checked = !el.checked; toast(er.name === 'NotAllowedError' ? 'أُلغيت العملية أو رُفض Face ID' : er.name === 'InvalidStateError' ? 'يوجد مفتاح سابق؛ احذفه من الإعدادات ← كلمات السر ثم أعد المحاولة' : er.message); }
    render();
  }
});
A.lockNow = () => persist().then(lockNow);
A.changePin = async () => {
  const o = await promptDlg('رمز المرور الحالي', 'أدخل الرمز الحالي', { type: 'password' }); if (!o) return;
  const n = await promptDlg('الرمز الجديد', '6 أرقام', { type: 'password' }); if (!n) return;
  if (!/^\d{6}$/.test(normDigits(n))) return toast('يجب أن يكون 6 أرقام');
  const c = await promptDlg('تأكيد الرمز الجديد', 'أعد إدخال الرمز', { type: 'password' }); if (c !== n) return toast('غير متطابق');
  toast(await changePin(normDigits(o), normDigits(n)) ? 'تم تغيير الرمز' : 'الرمز الحالي غير صحيح');
};
A.ratesEdit = () => {
  const groups = [[...Object.keys(CURRENCIES).filter(c => c !== 'SAR').map(c => ({ k: c, label: `1 ${c} =`, type: 'number' }))]];
  openForm({ title: 'أسعار الصرف (بالريال)', values: App.rates, groups: [{ hint: 'عدّلها عند تغيّر الأسعار؛ تُستخدم للإجماليات فقط، وتبقى المبالغ الأصلية محفوظة بعملتها.' }, ...groups],
    onSave: v => { const r = {}; for (const [k, x] of Object.entries(v)) if (x > 0) r[k] = x; setSetting('rates', r); App.rates = { ...DEFAULT_RATES, ...r }; refresh(); } });
};
A.aiKey = async () => {
  const k = await promptDlg('مفتاح Anthropic API', 'يُحفظ داخل قاعدة البيانات المشفّرة. اتركه فارغاً للحذف.', { type: 'password', placeholder: 'sk-ant-…' });
  if (k === null) return; setSetting('ai_key', k.trim() || null); AI.sample = undefined; render(); toast(k.trim() ? 'تم حفظ المفتاح' : 'حُذف المفتاح');
};
A.aiModel = async () => { const m = await promptDlg('النموذج', 'معرّف نموذج Claude المستخدم مع مفتاح API', { value: App.settings.ai_model }); if (m) { setSetting('ai_model', m.trim()); render(); } };
A.aiForget = () => { Object.assign(AI, { view: [], api: [], plain: [], consented: false, scopes: null, pending: {}, notes: [] }); setSetting('ai_scopes', null); setSetting('ai_remember', 0); toast('تم المسح'); };
A.backupExport = async () => {
  const p = await promptDlg('كلمة مرور النسخة', 'ستحتاجها للاستعادة. 8 أحرف على الأقل.', { type: 'password' }); if (!p) return;
  if (p.length < 8) return toast('8 أحرف على الأقل');
  const c = await promptDlg('تأكيد كلمة المرور', '', { type: 'password' }); if (c !== p) return toast('غير متطابقة');
  toast('جارٍ التشفير…'); if (await exportBackup(p)) { setSetting('lastBackup', nowISO()); toast('تم تصدير النسخة'); }
};
A.backupImport = async () => {
  const [f] = await pickFile('.myspace,application/json,application/octet-stream,*/*'); if (!f) return;
  const p = await promptDlg('كلمة مرور النسخة', f.name, { type: 'password' }); if (!p) return;
  if (!await confirmDlg('استبدال البيانات؟', 'ستحل النسخة محل كل البيانات الحالية على هذا الجهاز.', 'استعادة')) return;
  try { toast('جارٍ الاستعادة…'); await importBackup(f, p); invalidateCats(); thumbCache.clear(); applyTheme(); go('home'); toast('تمت الاستعادة'); } catch (e) { toast(e.message); }
};
A.csvExport = () => {
  const rows = q('SELECT * FROM transactions ORDER BY date');
  const e = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + ['date,type,amount,currency,category,merchant,method,bank,note', ...rows.map(r => [r.date, r.type, r.amount, r.currency, cat(r.category_id)?.name, r.merchant, r.method, r.bank, r.note].map(e).join(','))].join('\n');
  saveFile(`myspace-transactions-${today()}.csv`, csv, 'text/csv');
};
A.wipe = async () => {
  if (!await confirmDlg('حذف جميع البيانات', 'سيُمسح كل شيء من هذا الجهاز نهائياً: المشاريع والعمليات والمهام والأفكار والمرفقات.', 'متابعة')) return;
  const t = await promptDlg('تأكيد نهائي', 'اكتب «حذف» للتأكيد'); if (t?.trim() !== 'حذف') return toast('أُلغي');
  wipeAll();
};

boot();
