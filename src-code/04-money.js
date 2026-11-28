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
