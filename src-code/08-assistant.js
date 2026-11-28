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
