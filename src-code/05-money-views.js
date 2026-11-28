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
