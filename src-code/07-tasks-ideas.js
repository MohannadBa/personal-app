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
