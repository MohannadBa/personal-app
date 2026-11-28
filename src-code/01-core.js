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
