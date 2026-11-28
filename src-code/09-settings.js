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
