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
