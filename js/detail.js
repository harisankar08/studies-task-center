/* Task detail, process flow, AI Copilot, workflow dialogs */
function srcList(tk) {
  if (!S.sources[tk.id]) {
    const deps = tk.deps.map(id => ({ n: id + ' — ' + TYPES[byId(id).type].short + ' (approved)', on: true, k: 'dep' }));
    const lib = LIB.filter(x => x.sector === CLIENTS[tk.client].sector).slice(0, 2).map(x => ({ n: x.type + ' — ' + x.title + ' (' + x.year + ')', on: false, k: 'lib' }));
    S.sources[tk.id] = [...tk.docs.filter(d => !d.report).map(d => ({ n: d.n, on: true, k: 'doc' })), ...deps, ...lib];
  }
  return S.sources[tk.id];
}
const JUMP = [['mc', 'Generate MC submission draft', 'إنشاء مسودة عرض اللجنة'], ['tpl', 'Create from template', 'إنشاء من قالب'], ['past', 'Use past task data', 'استخدام بيانات مهام سابقة'], ['improve', 'Improve document quality', 'تحسين جودة المستند'], ['validate', 'Validate submission completeness', 'التحقق من اكتمال المرفقات'], ['compare', 'Compare with previous submissions', 'المقارنة مع التقديمات السابقة'], ['pdf', 'Generate PDF', 'إنشاء PDF']];
function copilot(tk, ctx) {
  const src = srcList(tk), on = src.filter(s => s.on).length, msgs = S.chats[tk.id] || [];
  return `<div class="panel-b" id="cpb"><details class="cp-src"><summary>${ic('layers', 's')}${esc(t('Sources'))} <span class="tiny muted">${on}/${src.length} ${isAr() ? 'محددة' : 'selected'}</span><span class="grow"></span>${ic('down', 's')}</summary>
      <div class="lst">${src.map((s, i) => `<label><input type="checkbox" data-src="${i}" ${s.on ? 'checked' : ''}><span>${esc(s.n)}</span></label>`).join('')}</div>
      <div class="row" style="padding:0 10px 10px;gap:6px"><label class="btn sm">${ic('upload', 's')}${esc(t('Upload'))}<input type="file" data-upsrc hidden multiple></label><button class="btn sm" data-addlib>${ic('lib', 's')}${esc(t('Add from library'))}</button><button class="btn sm ghost" data-addref>${ic('link', 's')}${isAr() ? 'مرجع' : 'Reference'}</button></div></details>
    ${msgs.length ? '' : `<div class="cp-sum"><div class="eyebrow row" style="gap:6px;margin-bottom:6px">${SPARK(12)}${isAr() ? 'ملخص المهمة' : 'Task snapshot'}</div><div class="tiny" style="white-space:pre-wrap">${esc(canned(tk, 'summary'))}</div></div>`}
    <div class="tiny muted" style="margin-bottom:4px">${isAr() ? 'ابدأ بسرعة' : 'Jump starters'}</div><div class="jump">${JUMP.map(j => `<button data-jump="${j[0]}">${SPARK(12)}${esc(isAr() ? j[2] : j[1])}</button>`).join('')}</div>
    <div class="msgs">${msgs.map((m, i) => msgHtml(m, ctx, i)).join('')}</div></div>
    <div class="panel-f"><div class="cbox"><textarea id="cpq" placeholder="${esc(t('Ask AI…'))}"></textarea><button class="send" data-cpsend aria-label="${esc(t('Send'))}">${ic('send')}</button></div><div class="tiny muted" style="margin-top:6px">${isAr() ? 'الذكاء الاصطناعي يساعد فقط — القرارات والاعتمادات تبقى للمستخدمين.' : 'AI assists — decisions and approvals stay with people.'}</div></div>`;
}
const DOC_KINDS = ['draft', 'mc', 'translate', 'rewrite'];
function splitDoc(text, kind) {
  const t = String(text || ''), m = /<doc>([\s\S]*?)(<\/doc>|$)/i.exec(t);
  if (m) return { note: t.slice(0, m.index).replace(/\s+$/, '').trim() || (isAr() ? 'نص جاهز للتقرير:' : 'Ready for your report:'), doc: m[1].trim() };
  if (DOC_KINDS.includes(kind)) return { note: isAr() ? 'نص جاهز للتقرير:' : 'Here is a draft for your report:', doc: t.trim() };
  return { note: t.trim(), doc: '' };
}
const streamView = t => String(t || '').replace(/<\/?doc>/gi, '\n');
function msgHtml(m, ctx, i) {
  if (m.r === 'u') return `<div class="msg u">${esc(m.x)}</div>`;
  if (m.pdf) return `<div class="msg a">${esc(m.x)}<div class="pdfcard" style="margin-top:8px"><span class="ficon f-pdf">PDF</span><span class="grow"><b>${esc(m.pdf)}</b><div class="tiny muted">${isAr() ? 'تم إنشاؤه الآن' : 'Generated just now'}</div></span><button class="btn sm" data-pdfprev="${esc(m.pdf)}">${ic('eye', 's')}</button><button class="btn sm" data-pdfdl="${esc(m.pdf)}">${ic('dl', 's')}</button></div></div>`;
  const doc = m.doc ? `<div class="msg-doc"><div class="md-h">${ic('file', 's')}${isAr() ? 'نص التقرير' : 'Report text'}</div><div class="md-b">${m.doc.split(/\n{2,}/).map(p => `<p>${esc(p.trim())}</p>`).join('')}</div></div>` : '';
  const ins = m.doc ? (ctx === 'word' ? `<button class="btn sm ai" data-insert="${i}">${ic('plus', 's')}${isAr() ? 'إدراج في المستند' : 'Insert into document'}</button>` : `<button class="btn sm" data-openword>${ic('file', 's')}${isAr() ? 'فتح في Word' : 'Open in Word'}</button>`) : '';
  return `<div class="msg a"><div class="mtxt">${esc(m.x)}</div>${doc}<div class="mact">${ins}<button class="btn sm ghost" data-copy="${i}">${ic('layers', 's')}${isAr() ? 'نسخ' : 'Copy'}</button></div></div>`;
}
async function cpAsk(tk, prompt, kind, ctx) {
  const ch = S.chats[tk.id] = S.chats[tk.id] || [];
  ch.push({ r: 'u', x: prompt }); const m = { r: 'a', x: '' }; ch.push(m); const idx = ch.length - 1;
  const box = $('.msgs'); if (box) { box.insertAdjacentHTML('beforeend', `<div class="msg u"></div><div class="msg a"><span class="typing"><i></i><i></i><i></i></span></div>`); box.children[box.children.length - 2].textContent = prompt; box.parentElement.scrollTop = 1e6; }
  const el = box && box.lastElementChild;
  const res = await askAI(tk, kind && kind !== 'chat' ? prompt + '. ' + (kind === 'pdf' ? 'Confirm the PDF contents in 2 lines.' : '') : prompt, x => { if (el) { el.textContent = streamView(x); box.parentElement.scrollTop = 1e6; } }, kind);
  const sp = splitDoc(res, kind); m.x = sp.note; m.doc = sp.doc; if (kind === 'pdf') m.pdf = TYPES[tk.type].short + '_' + CLIENTS[tk.client].en.split(' ')[0] + '_' + (tk.version || 'v0.1') + '.pdf';
  if (el) { await typeOut(el, streamView(res)); el.outerHTML = msgHtml(m, ctx, idx); box.parentElement.scrollTop = 1e6; }
}
function bindCopilot(tk, ctx) {
  const root = ctx === 'word' ? $('.w-side') : $('.td-side'); if (!root || root._cp) return; root._cp = 1;
  root.addEventListener('click', e => {
    const j = e.target.closest('[data-jump]'); if (j) { const J = JUMP.find(x => x[0] === j.dataset.jump); cpAsk(tk, isAr() ? J[2] : J[1], J[0], ctx); return; }
    if (e.target.closest('[data-cpsend]')) { const q = $('#cpq'); if (q.value.trim()) { cpAsk(tk, q.value.trim(), 'chat', ctx); q.value = ''; } return; }
    if (e.target.closest('[data-addlib]')) { libPicker(tk); return; }
    if (e.target.closest('[data-addref]')) { refModal(tk); return; }
    if (e.target.closest('[data-openword]')) { go('word-' + tk.id); return; }
    const cp = e.target.closest('[data-copy]'); if (cp) { const mm = (S.chats[tk.id] || [])[+cp.dataset.copy] || {}; const txt = mm.doc || mm.x || cp.closest('.msg').textContent; navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast(isAr() ? 'تم النسخ' : 'Copied')).catch(() => toast(isAr() ? 'تعذّر النسخ' : 'Copy not allowed here', 'alert')); return; }
    const ins = e.target.closest('[data-insert]'); if (ins) { const mm = (S.chats[tk.id] || [])[+ins.dataset.insert]; if (mm && mm.doc) insertAI(tk, mm.doc); return; }
    const pv = e.target.closest('[data-pdfprev]'); if (pv) { reportPreview(tk, pv.dataset.pdfprev); return; }
    const pd = e.target.closest('[data-pdfdl]'); if (pd) { exportPDF(tk, pd.dataset.pdfdl); return; }
  });
  root.addEventListener('change', e => {
    if (e.target.dataset.src != null) { srcList(tk)[+e.target.dataset.src].on = e.target.checked; return; }
    if (e.target.matches('[data-upsrc]')) { [...e.target.files].forEach(f => srcList(tk).push({ n: f.name, on: true, k: 'up' })); toast((isAr() ? 'أُضيف ' : 'Added ') + e.target.files.length + (isAr() ? ' مصدر' : ' source(s)')); rerenderPanel(tk, ctx); }
  });
  root.addEventListener('keydown', e => { const q = e.target; if (q.id === 'cpq' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (q.value.trim()) { cpAsk(tk, q.value.trim(), 'chat', ctx); q.value = ''; } } });
}
function rerenderPanel(tk, ctx) { if (ctx === 'word') { const p = $('.w-side .panel'); if (p && S.wtab !== 'cmts') { p.innerHTML = panelHead(isAr() ? 'المساعد الذكي' : 'Copilot', true) + copilot(tk, 'word'); } } else render(); }
function panelHead(title, ai) { return `<div class="panel-h">${ai ? SPARK(18) : ''}<h3 class="${ai ? 'ai-text' : ''}">${esc(title)}</h3>${S.ai && ai ? '<span class="ai-tag">LIVE</span>' : ''}</div>`; }

/* ---------- detail page ---------- */
const stepWho = tk => ({ system: 'system', dm: tk.dm, tl: tk.tl || tk.tlPlanned, officer: tk.officer, director: dirOf(tk.dept) });
const roleLbl = w => ({ system: 'Tamkeen+', dm: isAr() ? 'مدير القسم' : 'Division Manager', tl: isAr() ? 'قائد الفريق' : 'Team Lead', officer: isAr() ? 'الأخصائي' : 'Officer', director: isAr() ? 'مدير الإدارة' : 'Director' }[w]);
function stepSla(tk, s) { return s.sla == null ? tk.slaDays - 4 - (tk.director ? 2 : 0) : s.sla; }
/* slim tracker under the title: where the task is, who has it, how long is left */
function stageTracker(tk) {
  const St = steps(tk).filter(s => !s.skip), appr = tk.status === 'approved', curI = St.findIndex(s => s.i === tk.stage), o = owner(tk);
  const elapsed = Math.max(0, Math.round((Math.min(Date.now(), new Date(tk.stepDates[7] || Date.now())) - new Date(tk.received)) / DAY));
  const ret = tk.comments.filter(x => x.kind === 'return').slice(-1)[0], dep = tk.deps.map(byId).filter(Boolean)[0];
  const note = appr ? `${ic('lock', 's')}${isAr() ? 'معتمد ونهائي — نُشر في تمكين+ والمكتبة.' : 'Approved and final — published to Tamkeen+ and the library.'}`
    : tk.status === 'returned' && ret ? `${ic('refresh', 's')}<span><b>${esc(nm(ret.by))}</b> ${isAr() ? 'طلب تعديلات' : 'requested changes'}: ${esc(ret.text.replace(/^Changes requested:\s*/i, ''))}</span>`
    : tk.status === 'onhold' ? `${ic('pause', 's')}<span><b>${isAr() ? 'مستوى الخدمة موقوف' : 'SLA paused'}:</b> ${esc(tk.hold)}</span>`
    : !canAct(tk) ? `${ic('eye', 's')}<span>${isAr() ? 'للعرض فقط — الخطوة التالية لدى' : 'Read-only — the next step is with'} <b>${esc(nm(o))}</b></span>`
    : dep ? `${ic('link', 's')}<span>${isAr() ? 'يعتمد على' : 'Depends on'} <button class="lnk" data-open="${dep.id}">${dep.id}</button> (${esc(stl(vst(dep)))})</span>` : '';
  const tone = appr ? 'ok' : tk.status === 'returned' ? 'err' : tk.status === 'onhold' ? 'warn' : '';
  return `<section class="trk ${tone}"><div class="trk-top">
      <div class="trk-now"><span class="trk-lbl">${appr ? (isAr() ? 'مكتملة' : 'Completed') : (isAr() ? 'الخطوة' : 'Step') + ' ' + (curI + 1) + (isAr() ? ' من ' : ' of ') + St.length}</span><b>${esc(appr ? (isAr() ? 'نُشر في تمكين+' : 'Published to Tamkeen+') : stageName(tk))}</b></div>
      ${!appr ? `<div class="trk-who">${o ? av(o, 'sm') : av('system', 'sm')}<span>${esc(o ? nm(o) : 'Tamkeen+')}</span></div>` : ''}
      <span class="grow"></span><span class="tiny muted">${isAr() ? 'اليوم' : 'Day'} ${elapsed} ${isAr() ? 'من' : 'of'} ${tk.slaDays}</span>${slaChip(tk)}
      <button class="btn sm ghost" data-tab="overview" data-goproc>${isAr() ? 'سير العمل' : 'View process'}${ic('down', 's')}</button></div>
    <div class="trk-bar">${St.map((s, i) => `<i class="${appr || i < curI ? 'd' : i === curI ? 'c' + (tk.status === 'returned' ? ' r' : tk.status === 'onhold' ? ' h' : '') : ''}" title="${esc((isAr() ? s.ar : s.en) + ' — ' + roleLbl(s.who))}"></i>`).join('')}</div>
    ${note ? `<div class="trk-note">${note}${tk.status === 'returned' && canAct(tk) ? `<button class="btn sm" data-dact="openword">${isAr() ? 'المعالجة في Word' : 'Address in Word'}</button>` : tk.status === 'onhold' && canAct(tk) ? `<button class="btn sm" data-dact="resume">${esc(t('Resume'))}</button>` : ''}</div>` : ''}</section>`;
}
/* full process — lives in Overview as a calm vertical timeline */
function processList(tk) {
  const St = steps(tk), who = stepWho(tk), appr = tk.status === 'approved';
  return `<div class="card" id="proc"><div class="card-h"><h3>${esc(t('Process'))}</h3>${tk.returned ? `<span class="loop">${ic('refresh', 's')}${isAr() ? 'أعيدت ' + tk.returned + ' مرة' : 'Returned ' + tk.returned + '×'}</span>` : ''}</div><ol class="pl">${St.map(s => {
    const done = appr || s.i < tk.stage, cur = s.i === tk.stage && !appr, pid = who[s.who], d = tk.stepDates[s.i], sla = stepSla(tk, s);
    const meta = s.skip ? (isAr() ? 'غير مطلوب لهذا النوع' : 'Not required for this type') : done && d ? fdt(d) : cur ? (tk.status === 'onhold' ? (isAr() ? 'موقوفة' : 'Paused') : tk.status === 'returned' ? (isAr() ? 'أعيدت للتعديل' : 'Returned for changes') : (isAr() ? 'قيد التنفيذ' : 'In progress') + (sla ? ' · SLA ' + sla + (isAr() ? ' يوم' : 'd') : '')) : sla ? 'SLA ' + sla + (isAr() ? ' يوم' : 'd') : '';
    return `<li class="${done ? 'd' : ''} ${cur ? 'c' : ''} ${s.skip ? 'sk' : ''}"><span class="pl-dot">${done ? ic('check', 's') : s.i + 1}</span><div class="pl-b"><b>${esc(isAr() ? s.ar : s.en)}</b><span class="pl-who">${s.skip ? '' : av(pid, 'sm') + esc(s.who === 'system' ? 'Tamkeen+' : nm(pid)) + (s.who === 'system' ? '' : ` <small>· ${esc(roleLbl(s.who))}</small>`)}</span></div><span class="pl-m ${cur ? 'cur' : ''}">${esc(meta)}</span></li>`;
  }).join('')}</ol></div>`;
}
/* properties panel (ClickUp / Linear style) */
function propsPanel(tk) {
  const c = CLIENTS[tk.client], o = owner(tk), team = [['Division Manager', tk.dm], ['Team Lead', tk.tl || tk.tlPlanned], ['Officer', tk.officer]].filter(p => p[1]);
  const P = (k, v) => `<div class="pp-r"><span class="pp-k">${esc(k)}</span><span class="pp-v">${v}</span></div>`;
  return `<aside class="pp"><div class="pp-sec"><div class="pp-h">${isAr() ? 'التفاصيل' : 'Details'}</div>
    ${P(t('Status'), pill(tk))}${P(isAr() ? 'لدى' : 'With', o ? av(o, 'sm') + `<span>${esc(nm(o))}</span>` : '—')}${P(t('Due'), `<span>${fdate(tk.due, { day: '2-digit', month: 'short', year: 'numeric' })}</span>`)}${P(t('SLA'), slaChip(tk))}${P(t('Priority'), prio(tk.priority))}${P(t('Type'), tchip(tk) + `<span class="tiny muted">${esc(tyl(tk.type))}</span>`)}${P(t('Received'), `<span>${fdate(tk.received, { day: '2-digit', month: 'short' })} · ${esc(tk.phase)}</span>`)}${tk.tags && tk.tags.length ? P(isAr() ? 'الوسوم' : 'Tags', `<span class="tagl">${tk.tags.map(g => `<i>${esc(g)}</i>`).join('')}</span>`) : ''}${P(isAr() ? 'التقرير' : 'Report', tk.version ? `<span>${esc(tk.version)}</span><span class="tiny muted">SharePoint</span>` : '<span class="muted">—</span>')}</div>
    <div class="pp-sec"><div class="pp-h">${isAr() ? 'العميل' : 'Client'}</div><div class="pp-client"><b>${esc(cn(tk))}</b><span class="tiny muted">${esc(c.sector)} · ${esc(c.city)}</span></div>
    ${P(isAr() ? 'طلب التمويل' : 'Loan application', `<span>${esc(c.la)}</span>`)}${P(isAr() ? 'التمويل' : 'Financing', `<span>${esc(sar(c.loan))}</span>`)}${P(t('Requester'), av(tk.requester, 'sm') + `<span>${esc(nm(tk.requester))}</span>`)}</div>
    <div class="pp-sec ppl"><div class="pp-h">${isAr() ? 'الفريق' : 'People'}</div>${team.map(p => `<div class="pp-person">${av(p[1], 'sm')}<span class="grow">${esc(nm(p[1]))}</span><span class="tiny muted">${esc(isAr() ? { 'Division Manager': 'مدير القسم', 'Team Lead': 'قائد الفريق', Officer: 'الأخصائي' }[p[0]] : p[0])}</span></div>`).join('')}</div></aside>`;
}
function primaryActs(tk) {
  const r = role(), mine = canAct(tk), W = l => `<button class="btn word" data-dact="openword"><b style="font-size:14px">W</b>${esc(l)}</button>`, more = items => items.length ? `<button class="btn icon" data-more aria-label="More actions" data-items='${esc(JSON.stringify(items))}'>${ic('more')}</button>` : '';
  if (tk.status === 'approved') return more(r !== 'officer' ? [['archive', 'lib', t('Archive')]] : []) + `<button class="btn" data-dact="preview">${ic('eye')}${isAr() ? 'عرض التقرير' : 'View report'}</button><button class="btn pri" data-dact="pdf">${ic('dl')}${esc(t('Download'))} PDF</button>`;
  if (!mine) return `<button class="btn" data-dact="openword">${ic('eye')}${isAr() ? 'عرض في Word' : 'View in Word'}</button>`;
  if (tk.stage === 1) return `<button class="btn pri" data-dact="assignTL">${ic('userplus')}${esc(t('Assign to Team Lead'))}</button>`;
  if (tk.stage === 2) return `<button class="btn pri" data-dact="assignOfficer">${ic('userplus')}${esc(t('Assign to Officer'))}</button>`;
  if (tk.stage === 3 && !tk.version && tk.status !== 'onhold') return more([['pause', 'pause', t('Pause SLA')]]) + `<button class="btn pri lg" data-dact="prepare">${ic('wand')}${isAr() ? 'إعداد التقرير' : 'Prepare report'}</button>`;
  if (tk.stage === 3) return more([tk.status === 'onhold' ? ['resume', 'play', t('Resume')] : ['pause', 'pause', t('Pause SLA')], ['draft', 'save', t('Save as draft')]]) + `<button class="btn" data-dact="submit">${ic('send')}${esc(t('Submit for review'))}</button>${W(t('Open in Word'))}`;
  return `<button class="btn dan" data-dact="changes">${ic('refresh')}${esc(t('Request changes'))}</button><button class="btn pri" data-dact="approve">${ic('check')}${esc(t('Approve'))}</button>${W(t('Review in Word'))}`;
}
function banner() { return ''; }
function detailPage(tk) {
  const c = CLIENTS[tk.client], tabs = [['overview', 'Overview'], ['client', 'Client & project'], ['docs', 'Documents', tk.docs.length], ['versions', 'Report versions'], ['activity', 'Activity', tk.activity.length]];
  const body = { overview: tabOverview, client: tabClient, docs: tabDocs, versions: tabVersions, activity: tabActivity }[S.tab] || tabOverview;
  const rail = [['ai', 'spark', isAr() ? 'الذكاء' : 'AI'], ['cmts', 'msg', isAr() ? 'تعليقات' : 'Comments', tk.comments.length]];
  if (S.panel === 'act') S.panel = null;
  return `<main class="main td" id="main"><div class="td-main"><div class="td-in">
    ${subbar([[t('Task Center'), 'tasks'], [tk.dept === 'PSD' ? (isAr() ? 'الدراسات الفنية' : 'Project Studies') : (isAr() ? 'الدراسات التسويقية' : 'Market Studies'), 'tasks', tk.dept], [tyl(tk.type), 'tasks', tk.dept + ':' + tk.type], [tk.id]], 'tasks', `<button class="btn sm ghost" data-copyid="${tk.id}">${ic('link', 's')}${isAr() ? 'نسخ المعرّف' : 'Copy ID'}</button>`)}
    <header class="tdh"><div class="tdh-l"><div class="td-meta">${tchip(tk)}${pill(tk)}${prio(tk.priority)}</div><h1>${esc(ttl(tk))}</h1><div class="td-sub">${esc(c.sector)} · ${esc(c.city)} · ${esc(tk.origin)}</div></div><div class="acts">${primaryActs(tk)}</div></header>
    ${stageTracker(tk)}
    <div class="td-grid"><div class="td-body"><div class="tabs">${tabs.map(x => `<button data-tab="${x[0]}" class="${S.tab === x[0] ? 'on' : ''}">${esc(t(x[1]))}${x[2] ? `<span class="n">${x[2]}</span>` : ''}</button>`).join('')}</div><div class="td-tab">${body(tk)}</div></div>${propsPanel(tk)}</div>
  </div></div>
  <aside class="td-side ${S.panel ? 'open' : ''}"><nav class="rail">${rail.map(r => `<button data-panel="${r[0]}" class="${S.panel === r[0] ? 'on' : ''}" title="${esc(r[2])}">${ic(r[1], 'l')}<span>${esc(r[2])}</span>${r[3] ? `<span class="bdg">${r[3]}</span>` : ''}</button>`).join('')}</nav>
    <div class="panel ${S.panel ? '' : 'closed'}">${S.panel === 'ai' ? panelHead(isAr() ? 'المساعد الذكي' : 'Copilot', true) + copilot(tk, 'task') : S.panel === 'cmts' ? commentsPanel(tk) : S.panel === 'act' ? panelHead(t('Activity')) + `<div class="panel-b">${timeline(tk)}</div>` : ''}</div></aside></main>`;
}
function tabOverview(tk) {
  const deps = tk.deps.map(byId).filter(Boolean), linked = TASKS.filter(x => x.client === tk.client && x.id !== tk.id && !tk.deps.includes(x.id));
  const done = tk.checklist.filter(x => x.done).length, na = nextAction(tk);
  return `<div class="ov">
    <div class="ai-card ov-ai"><div class="row between"><div class="row">${SPARK(16)}<b class="ai-text">${isAr() ? 'ملخص الذكاء الاصطناعي' : 'AI brief'}</b></div><button class="btn sm ai" data-panel="ai">${SPARK(12)}${isAr() ? 'اسأل المساعد' : 'Ask Copilot'}</button></div>
      <p>${esc(canned(tk, 'summary').split('\n').filter(l => /^(Where it stands|Key facts|الوضع الحالي|أهم الحقائق)/.test(l)).join(' ') || canned(tk, 'summary').split('\n')[0])}</p>${na ? `<div class="ov-next">${ic('zap', 's')}<span><b>${isAr() ? 'الإجراء التالي:' : 'Next best action:'}</b> ${esc(na.replace(/^./, ch => ch.toUpperCase()))}</span></div>` : ''}</div>
    <div class="card"><div class="card-h"><h3>${isAr() ? 'الطلب' : 'Request'}</h3><span class="tiny muted">${esc(tk.origin)}</span></div><div class="card-b ov-desc">${esc(tk.desc)}</div></div>
    ${processList(tk)}
    <div class="card"><div class="card-h"><h3>${isAr() ? 'قائمة التحقق' : 'Checklist'} <span class="tiny muted" style="font-weight:500">${done}/${tk.checklist.length}</span></h3><button class="btn sm ghost" data-aichk>${SPARK(12)}${isAr() ? 'اقترح بنوداً' : 'Suggest items'}</button></div><div class="card-b"><div class="bar" style="margin-bottom:6px"><i style="width:${Math.round(done / Math.max(1, tk.checklist.length) * 100)}%"></i></div><div class="chkl">${tk.checklist.map((x, i) => `<label class="${x.done ? 'done' : ''}"><input type="checkbox" data-chk="${i}" ${x.done ? 'checked' : ''} ${canAct(tk) && tk.stage === 3 ? '' : 'disabled'}><span>${esc(x.t)}</span>${x.ai ? '<span class="ai-tag">AI</span>' : ''}</label>`).join('')}</div></div></div>
    <div class="ov-2"><div class="card"><div class="card-h"><h3>${isAr() ? 'الاعتماديات والمرتبطة' : 'Dependencies & linked'}</h3></div><div class="card-b">${deps.map(d => `<div class="dep" data-id="${d.id}">${ic('link')}<span class="grow"><b>${d.id}</b><div class="tiny muted">${esc(tyl(d.type))} · ${isAr() ? 'يغذي هذا التقرير' : 'feeds this report'}</div></span>${pill(d)}</div>`).join('')}${linked.map(d => `<div class="dep" data-id="${d.id}">${ic('layers')}<span class="grow"><b>${d.id}</b><div class="tiny muted">${esc(tyl(d.type))} · ${isAr() ? 'نفس العميل' : 'same client'}</div></span>${pill(d)}</div>`).join('') || (deps.length ? '' : `<div class="tiny muted">${isAr() ? 'لا توجد' : 'None'}</div>`)}</div></div>
      <div class="card"><div class="card-h"><h3>${isAr() ? 'دراسات سابقة مشابهة' : 'Similar past studies'}</h3><span class="ai-tag">AI</span></div><div class="card-b">${LIB.filter(x => x.sector === CLIENTS[tk.client].sector).concat(LIB.slice(0, 2)).slice(0, 3).map(x => `<div class="dep" data-libp="${x.id}">${ic('lib')}<span class="grow">${esc(x.title)}<div class="tiny muted">${esc(x.type)} · ${x.year}</div></span><span class="tiny b" style="color:var(--pur700)">${x.rel}%</span></div>`).join('')}</div></div></div>
  </div>`;
}
function tabClient(tk) {
  const c = CLIENTS[tk.client], pr = PRODUCTS[c.sector] || ['Industrial products', '—'], L = c.loan;
  const capex = [['Land & site preparation', .06], ['Buildings & civil works', .22], ['Machinery & equipment', .44], ['EPC & PMC', .08], ['Industrial safety', .03], ['Transportation & installation', .05], ['IT & furniture', .02], ['Pre-operating costs', .1]];
  const tot = Math.round(L * 1.45);
  return `<div class="kv">${[['Company', c.en], ['Sector', c.sector], ['Location', c.city], ['Loan application', c.la], ['Requested financing', sar(L)], ['Total project cost', sar(tot)], ['Main product', pr[0]], ['Installed capacity', pr[1]], ['HS code', c.hs], ['Phase', tk.phase]].map(x => `<div><small>${esc(x[0])}</small><b>${esc(x[1])}</b></div>`).join('')}</div>
    <div class="grid2 sec"><div class="card"><div class="card-h"><h3>${isAr() ? 'التكاليف الرأسمالية (تقديم العميل)' : 'Capital cost — client submission'}</h3><span class="tiny muted">${isAr() ? 'مليون ريال' : 'SAR M'}</span></div><div class="card-b"><table class="t"><tbody>${capex.map(x => `<tr><td>${esc(x[0])}</td><td class="num">${(tot * x[1]).toFixed(1)}</td><td style="width:40%"><div class="bar"><i style="width:${x[1] * 200}%"></i></div></td></tr>`).join('')}<tr><td class="b">${isAr() ? 'الإجمالي' : 'Total'}</td><td class="num b">${tot.toFixed(1)}</td><td></td></tr></tbody></table></div></div>
    <div class="card"><div class="card-h"><h3>${isAr() ? 'مؤشرات مالية' : 'Financial indicators'}</h3></div><div class="card-b kv">${[['Project IRR', '17.8%'], ['Payback', '6.2 yrs'], ['Debt / equity', '1.9x'], ['DSCR (min)', '1.42'], ['Local content', '41%'], ['Saudi jobs', '186']].map(x => `<div><small>${x[0]}</small><b>${x[1]}</b></div>`).join('')}</div></div></div>
    <p class="note">${isAr() ? 'بيانات تجريبية مستمدة من تقديم العميل في تمكين+.' : 'Illustrative figures as pulled from the client submission in Tamkeen+.'}</p>`;
}
function tabDocs(tk) {
  const groups = {}; tk.docs.forEach(d => (groups[d.src] = groups[d.src] || []).push(d));
  return `<div class="row between" style="margin-bottom:8px"><span class="tiny muted">${isAr() ? 'كل مستندات المشروع في مكان واحد — الأحدث أولاً' : 'Every document for this study in one place — newest first'}</span><div class="row"><label class="btn sm">${ic('upload', 's')}${esc(t('Upload'))}<input type="file" data-updoc hidden multiple></label><button class="btn sm" data-dlall>${ic('dl', 's')}${isAr() ? 'تنزيل الكل' : 'Download all'}</button></div></div>
    ${Object.keys(groups).map(g => `<div class="card sec"><div class="card-h"><h3>${esc(g)}</h3><span class="tiny muted">${groups[g].length}</span></div><div class="card-b">${groups[g].sort((a, b) => a.date < b.date ? 1 : -1).map(d => `<div class="docrow"><span class="ficon f-${d.k}">${d.k.toUpperCase()}</span><div><b style="font-weight:600">${esc(d.n)}</b><div class="tiny muted">${esc(d.v)} · ${esc(d.s)} · ${esc(nm(d.by))} · ${fdate(d.date)}</div></div><div class="row"><button class="btn sm" data-prev="${d.id}">${ic('eye', 's')}${isAr() ? 'معاينة' : 'Preview'}</button>${d.report ? `<button class="btn sm word" data-dact="openword">W</button>` : `<button class="btn sm ghost" data-dldoc="${d.id}">${ic('dl', 's')}</button>`}</div></div>`).join('')}</div></div>`).join('')}`;
}
function tabVersions(tk) {
  const n = tk.status === 'approved' ? 5 : Math.max(0, +((/v0\.(\d+)/.exec(tk.version || '') || [0, 0])[1]));
  if (!n) return `<div class="card">${emptyState({ icon: 'file', orbit: ['wand', 'pdf', 'refresh', 'lock', 'tbl', 'eye'], title: L3('No report versions yet', 'لا توجد إصدارات للتقرير بعد'), text: L3('A version is saved each time the report is drafted, submitted or approved, so reviewers can compare what changed. The first one appears when the officer starts preparing the report.', 'يُحفظ إصدار عند كل مسودة أو إرسال أو اعتماد، ليقارن المراجعون ما تغيّر. يظهر الإصدار الأول عندما يبدأ الأخصائي إعداد التقرير.'), ctas: canAct(tk) && tk.stage === 3 ? [{ label: L3('Prepare report', 'إعداد التقرير'), icon: 'wand', kind: 'pri', attrs: 'data-dact="prepare"' }] : [{ label: L3('View process', 'سير العمل'), icon: 'act', attrs: 'data-tab="overview"' }] })}</div>`;
  const V = [...Array(n)].map((_, i) => ({ v: tk.status === 'approved' && i === n - 1 ? 'v1.0' : 'v0.' + (i + 1), d: new Date(Date.now() - (n - i) * DAY * 1.2).toISOString(), by: i === n - 1 && tk.stage >= 4 ? (tk.tl || tk.tlPlanned) : tk.officer, s: ['Template created, Tamkeen+ fields pre-filled', 'Sections B and C drafted (AI-assisted, reviewed)', 'Capex reconciled with revised quotations', 'Recommendations and conditions added', 'Final edits after review'][i % 5] })).reverse();
  return `<div class="card"><div class="card-b" style="padding-top:12px">${V.map((v, i) => `<div class="docrow"><span class="ficon f-docx">${v.v}</span><div><b style="font-weight:600">${esc(v.s)}</b><div class="tiny muted">${esc(nm(v.by))} · ${fdt(v.d)} ${i === 0 ? '· <b>' + (isAr() ? 'الحالي' : 'current') + '</b>' : ''}</div><div class="tiny" style="color:var(--pur700)">${SPARK(11)} ${isAr() ? 'ملخص التغييرات بالذكاء الاصطناعي' : 'AI change summary'}: ${i === 0 ? '+412 / −96 words, section C updated' : '+' + (200 + i * 87) + ' words'}</div></div><div class="row">${i < V.length - 1 ? `<button class="btn sm" data-diff="${tk.id}">${ic('cmp', 's')}${isAr() ? 'مقارنة' : 'Compare'}</button>` : ''}<button class="btn sm ghost" data-dact="openword">${ic('eye', 's')}</button></div></div>`).join('')}</div></div>`;
}
function timeline(tk) { return tk.activity.map(a => `<div class="tl-item">${av(a.by, 'sm')}<div><div style="font-size:13px">${esc(a.text)}</div><div class="tiny muted">${esc(nm(a.by))} · ${fdt(a.at)}</div></div></div>`).join('') || `<div class="tiny muted">—</div>`; }
function tabActivity(tk) { return `<div class="card"><div class="card-h"><h3>${isAr() ? 'سجل التدقيق' : 'Audit trail'}</h3><span class="tiny muted">${isAr() ? 'كل انتقال مسجّل: من، متى، ماذا' : 'Every transition recorded: who, when, what'}</span></div><div class="card-b">${timeline(tk)}</div></div>`; }
function commentsPanel(tk) {
  return panelHead(isAr() ? 'التعليقات' : 'Comments') + `<div class="panel-b">${tk.comments.map(c => `<div class="comment ${c.kind === 'return' ? 'ret' : c.kind === 'qa' ? 'qa' : ''}">${av(c.by, 'sm')}<div><div class="tiny"><b>${esc(nm(c.by))}</b> <span class="muted">· ${rel(c.at)}${c.kind === 'return' ? ' · ' + (isAr() ? 'طلب تعديلات' : 'changes requested') : c.kind === 'qa' ? ' · ' + (isAr() ? 'سؤال وجواب مع مقدم الطلب' : 'Q&A with requester') : ''}</span></div><div class="bx">${esc(c.text)}</div></div></div>`).join('') || emptyState({ icon: 'msg', orbit: ['users', 'check', 'file', 'flag', 'refresh', 'info'], title: L3('No comments yet', 'لا توجد تعليقات بعد'), text: L3('Comments are for the officer, Team Lead and Division Manager to discuss this task — questions, decisions and quick reviews. They never leave SIDF. To reach the client, RM or PM, use Email.', 'التعليقات للأخصائي وقائد الفريق ومدير القسم لمناقشة هذه المهمة: أسئلة وقرارات ومراجعات سريعة. لا تغادر الصندوق أبداً. للتواصل مع العميل أو مدير العلاقة أو المحفظة استخدم البريد.'), ctas: [{ label: L3('Add first comment', 'أضف أول تعليق'), icon: 'plus', kind: 'pri', attrs: 'data-es="focus-cmt"' }] })}</div>
    <div class="panel-f"><div class="cbox"><textarea id="cmq" placeholder="${isAr() ? 'اكتب تعليقاً، استخدم @ للإشارة' : 'Write a comment — @mention people'}"></textarea><button class="send" data-cmsend style="background:var(--g600)">${ic('send')}</button></div></div>`;
}

/* detail interactions */
document.addEventListener('click', e => {
  const r = route(); if (r.name !== 'task' && r.name !== 'word') return; const tk = byId(r.id); if (!tk) return;
  const b = e.target.closest('[data-dact],[data-tab],[data-panel],[data-prev],[data-dldoc],[data-dlall],[data-diff],[data-aichk],[data-cmsend],[data-ckind],[data-libp]'); if (!b) return;
  const d = b.dataset;
  if (d.tab) { S.tab = d.tab; render(); return; }
  if (d.panel && r.name === 'task') { S.panel = S.panel === d.panel && !b.closest('.ai-card') ? null : d.panel; render(); return; }
  if (d.prev) { docPreview(tk, tk.docs.find(x => x.id === d.prev)); return; }
  if (d.dldoc) { toast(isAr() ? 'مستند تجريبي — المعاينة فقط' : 'Sample document — preview only', 'info'); return; }
  if (d.dlall != null) { toast(isAr() ? 'تجهيز ملف مضغوط لكل المستندات… (تجريبي)' : 'Preparing a zip of all documents… (sample)', 'dl'); return; }
  if (d.diff) { diffModal(tk); return; }
  if (d.libp) { libPreview(d.libp); return; }
  if (d.aichk != null) { tk.checklist.push({ t: 'Confirm environmental permit (NCEC) is valid', done: false, ai: true }, { t: 'Benchmark capacity and capex against the closest past study', done: false, ai: true }); toast(isAr() ? 'أضاف الذكاء الاصطناعي بندين' : 'AI added 2 checklist items'); render(); return; }
  if (d.ckind) { $$('[data-ckind]').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (d.cmsend != null) { const v = $('#cmq').value.trim(); if (!v) return; const kind = 'comment'; tk.comments.push({ by: S.me, at: nowISO(), text: v, kind }); log(tk, kind === 'qa' ? 'Asked requester: ' + v : 'Commented'); if (kind === 'qa') toast(isAr() ? 'أُرسل السؤال إلى ' + nm(tk.requester) + ' (Teams/Outlook)' : 'Question sent to ' + nm(tk.requester) + ' (Teams / Outlook)'); render(); return; }
  if (d.dact) { if (r.name === 'word' && $('#wpage')) S.docs[tk.id] = $('#wpage').innerHTML; dact(tk, d.dact); }
});
document.addEventListener('change', e => {
  const r = route(); if (r.name !== 'task') return; const tk = byId(r.id);
  if (e.target.dataset.chk != null) { const it = tk.checklist[+e.target.dataset.chk]; it.done = e.target.checked; tk.progress = Math.round(tk.checklist.filter(x => x.done).length / tk.checklist.length * 100); render(); }
  if (e.target.matches('[data-updoc]')) { [...e.target.files].forEach(f => tk.docs.unshift({ id: tk.id + '-u' + Date.now() + f.name.length, n: f.name, k: /\.xlsx?$/i.test(f.name) ? 'xlsx' : /\.docx?$/i.test(f.name) ? 'docx' : 'pdf', s: Math.max(1, Math.round(f.size / 1024)) + ' KB', src: 'Uploaded by me', v: 'v1', date: nowISO(), by: S.me })); log(tk, 'Uploaded ' + e.target.files.length + ' document(s)'); render(); }
});
function dact(tk, a) {
  ({ assignTL: () => assignModal(tk, 'tl'), assignOfficer: () => assignModal(tk, 'officer'), openword: () => go('word-' + tk.id), draft: () => { act(tk, 'draft'); toast(isAr() ? 'حُفظت المسودة ' + tk.version : 'Draft saved as ' + tk.version); }, submit: () => submitModal(tk),
    approve: () => approveModal(tk), changes: () => changesModal(tk), pause: () => pauseModal(tk), resume: () => { act(tk, 'resume'); toast(isAr() ? 'استؤنف مستوى الخدمة' : 'SLA resumed'); }, archive: () => { act(tk, 'archive'); toast(isAr() ? 'تمت الأرشفة' : 'Archived'); go('tasks'); },
    prepare: () => prepareModal(tk), preview: () => reportPreview(tk), pdf: () => exportPDF(tk) })[a]();
}

/* ---------- dialogs ---------- */
function assignModal(tk, lvl) {
  const cands = lvl === 'tl' ? Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'tl' && PEOPLE[id].dept === tk.dept) : Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'officer' && PEOPLE[id].dept === tk.dept);
  const load = id => lvl === 'tl' ? TASKS.filter(x => (x.tl === id) && x.stage < 7).length : TASKS.filter(x => x.officer === id && x.stage === 3).length;
  const fit = id => lvl === 'tl' ? 1 : (PEOPLE[id].skills.some(s => s.toLowerCase().includes(TYPES[tk.type].short.toLowerCase().split('-').pop()) || (tk.type === 'opinion' && s === 'Opinions')) ? 1 : 0);
  const best = cands.slice().sort((a, b) => (PEOPLE[a].leave ? 9 : 0) - (PEOPLE[b].leave ? 9 : 0) + fit(b) * 3 - fit(a) * 3 + load(a) / (PEOPLE[a].cap || 9) - load(b) / (PEOPLE[b].cap || 9))[0];
  modal(`${mh(lvl === 'tl' ? t('Assign to Team Lead') : t('Assign to Officer'))}<div class="modal-b"><p class="tiny muted" style="margin:0 0 8px">${tk.id} · ${esc(ttl(tk))}</p><div class="ai-card" style="padding:10px 12px">${SPARK(16)} <span class="tiny"><b class="ai-text">${isAr() ? 'توصية' : 'Recommended'}:</b> ${esc(nm(best))} — ${isAr() ? 'أقل عبء ومهارات مطابقة' : 'lightest load with matching skills'}${PEOPLE[best].leave ? '' : (isAr() ? '، متاح' : ', available all week')}.</span></div>
    <div class="pick">${cands.map(id => { const l = load(id), cap = PEOPLE[id].cap || 8; return `<label class="${id === best ? 'sel' : ''}"><input type="radio" name="as" value="${id}" ${id === best ? 'checked' : ''}>${av(id, 'lg')}<span><b>${esc(nm(id))}</b>${id === best ? ' <span class="ai-tag">AI</span>' : ''}<div class="tiny muted">${esc(ptitle(id))}${PEOPLE[id].skills ? ' · ' + esc(PEOPLE[id].skills.join(', ')) : ''}</div>${PEOPLE[id].leave ? `<div class="tiny" style="color:var(--warn700)">${isAr() ? 'إجازة خلال فترة المهمة' : 'On leave during this task\'s SLA window'}</div>` : ''}</span><span style="width:110px"><div class="tiny row between"><span>${l}/${cap}</span><span>${Math.round(l / cap * 100)}%</span></div><div class="cap"><i style="width:${Math.min(100, l / cap * 100)}%;background:${l / cap > .8 ? 'var(--err)' : 'var(--g500)'}"></i></div></span></label>`; }).join('')}</div></div>
    <div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="okas">${esc(t('Confirm'))}</button></div>`);
  $$('.pick input').forEach(i => i.addEventListener('change', () => $$('.pick label').forEach(l => l.classList.toggle('sel', l.contains(i) && i.checked))));
  $('#okas').onclick = () => { const v = $('.pick input:checked').value; closeModal(); act(tk, lvl === 'tl' ? 'assignTL' : 'assignOfficer', { to: v }); toast((isAr() ? 'أُسندت إلى ' : 'Assigned to ') + nm(v)); };
}
function submitModal(tk) {
  const open = tk.checklist.filter(x => !x.done);
  modal(`${mh(t('Submit for review'))}<div class="modal-b"><p style="margin-top:0">${isAr() ? 'سيُرسل' : 'Sends'} <b>${tk.id}</b> ${isAr() ? 'إلى' : 'to'} <b>${esc(nm(tk.tl || tk.tlPlanned))}</b> ${isAr() ? 'للمراجعة. سيُقفل التحرير حتى تُعاد المهمة.' : 'for review. Editing locks until it comes back.'}</p>
    <div class="ai-card"><div class="row" style="margin-bottom:6px">${SPARK(16)}<b class="ai-text">${isAr() ? 'فحص ما قبل الإرسال' : 'AI pre-submission check'}</b></div><div class="tiny col" style="gap:4px">${tk.checklist.map(x => `<div>${x.done ? '✓' : '⚠'} ${esc(x.t)}</div>`).join('')}<div>${tk.docs.some(d => d.report) ? '✓' : '⚠'} ${isAr() ? 'التقرير محفوظ في SharePoint' : 'Report saved to SharePoint'}</div><div>✓ ${isAr() ? 'كل حقول تمكين+ معبأة' : 'All Tamkeen+ fields filled'}</div></div>${open.length ? `<p class="tiny" style="color:var(--warn700);margin-bottom:0">${open.length} ${isAr() ? 'بنود مفتوحة — يمكنك الإرسال، وستظهر للمراجع.' : 'items still open — you can submit; the reviewer will see them.'}</p>` : ''}</div></div>
    <div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="oksb">${ic('send')}${esc(t('Submit for review'))}</button></div>`);
  $('#oksb').onclick = () => { closeModal(); act(tk, 'submit'); toast(isAr() ? 'أُرسلت للمراجعة' : 'Submitted for review'); };
}
function approveModal(tk) {
  const next = tk.stage === 4 ? nm(tk.dm) : tk.stage === 5 && tk.director ? nm(dirOf(tk.dept)) : null;
  modal(`${mh(t('Approve'))}<div class="modal-b"><p style="margin-top:0">${next ? (isAr() ? 'ستنتقل المهمة إلى ' : 'This moves the task to ') + '<b>' + esc(next) + '</b>' + (isAr() ? ' للاعتماد التالي.' : ' for the next approval.') : (isAr() ? 'هذا هو الاعتماد الأخير: سيُقفل التقرير ويُنشر في تمكين+ ومكتبة التقارير.' : 'This is the final approval: the report locks and is published to Tamkeen+ and the reports library.')}</p><label class="lbl">${isAr() ? 'ملاحظة (اختياري)' : 'Note (optional)'}</label><textarea class="in" id="apn"></textarea></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="okap">${ic('check')}${esc(t('Approve'))}</button></div>`);
  $('#okap').onclick = () => { const n = $('#apn').value.trim(); closeModal(); if (n) tk.comments.push({ by: S.me, at: nowISO(), text: n, kind: 'comment' }); act(tk, 'approve'); toast(isAr() ? 'تم الاعتماد' : 'Approved'); };
}
function changesModal(tk) {
  modal(`${mh(t('Request changes'))}<div class="modal-b"><p style="margin-top:0">${isAr() ? 'ستعود المهمة إلى' : 'Returns the task to'} <b>${esc(nm(tk.officer))}</b> ${isAr() ? 'مع استعادة صلاحية التحرير. التعليق إلزامي.' : 'with editing restored. A comment is required.'}</p><label class="lbl req">${isAr() ? 'ما الذي يجب تعديله؟' : 'What needs to change?'}</label><textarea class="in" id="chn" autofocus></textarea><button class="btn sm ai" id="chai" style="margin-top:8px">${SPARK(12)}${isAr() ? 'صياغة من تعليقات المستند' : 'Draft from my document comments'}</button></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn dan" id="okch" disabled>${ic('refresh')}${esc(t('Request changes'))}</button></div>`);
  const ta = $('#chn'), ok = $('#okch'); ta.addEventListener('input', () => ok.disabled = !ta.value.trim());
  $('#chai').onclick = () => { ta.value = (S.wcomments[tk.id] || []).map(c => '• ' + c.text).join('\n') || 'Please reconcile the capex table (section C) with the revised machinery quotations and explain the variance in the summary. Add the NCEC environmental permit reference.'; ok.disabled = false; };
  ok.onclick = () => { const v = ta.value.trim(); if (!v) return; closeModal(); act(tk, 'changes', { text: v }); toast(isAr() ? 'أعيدت إلى الأخصائي' : 'Returned to officer with comments'); };
}
function pauseModal(tk) {
  const R = ['Awaiting client information', 'Awaiting RM / PM response', 'Awaiting dependent report', 'Awaiting site visit'];
  modal(`${mh(t('Pause SLA'))}<div class="modal-b"><p class="tiny muted" style="margin-top:0">${isAr() ? 'يتوقف عداد مستوى الخدمة فقط أثناء انتظار جهة خارج الفريق، ويُستأنف تلقائياً عند الرد.' : 'The SLA clock pauses only while you wait on someone outside the team, and resumes automatically when they answer.'}</p><label class="lbl req">${isAr() ? 'السبب' : 'Reason'}</label><select class="in" id="pr">${R.map(x => `<option>${x}</option>`).join('')}</select><label class="lbl" style="margin-top:10px">${isAr() ? 'ما المطلوب؟ (يُرسل لمقدم الطلب)' : 'What do you need? (sent to the requester)'}</label><textarea class="in" id="pn">Updated machinery quotations (current ones expired)</textarea></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="okp">${ic('pause')}${isAr() ? 'إيقاف وإرسال الطلب' : 'Pause & send request'}</button></div>`);
  $('#okp').onclick = () => { const r = $('#pr').value, n = $('#pn').value.trim(); closeModal(); act(tk, 'pause', { reason: r, note: n }); toast(isAr() ? 'أُوقف مستوى الخدمة وأُرسل الطلب' : 'SLA paused · request sent to ' + nm(tk.requester), 'pause'); };
}
function docPreview(tk, d) {
  if (d.report) { reportPreview(tk); return; }
  const c = CLIENTS[tk.client];
  modal(`${mh(d.n)}<div class="modal-b"><div class="prev"><div class="pg">${d.k === 'xlsx' ? `<table class="t"><thead><tr><th>Item</th><th>Qty</th><th>Unit price (SAR)</th><th>Total (SAR)</th></tr></thead><tbody>${['Main production line', 'Raw material handling', 'Utilities package', 'Quality lab', 'Packing & dispatch', 'Spares (2 years)'].map((x, i) => `<tr><td>${x}</td><td class="num">${i % 2 + 1}</td><td class="num">${(12 + i * 7.3).toFixed(1)}M</td><td class="num">${((12 + i * 7.3) * (i % 2 + 1)).toFixed(1)}M</td></tr>`).join('')}</tbody></table>` : `<h3 style="margin-top:0">${esc(d.n.replace(/\.(pdf|docx)$/, ''))}</h3><p><b>${esc(c.en)}</b> — ${esc(c.city)}</p><p>${esc(tk.desc)}</p><p style="color:#888">${'Lorem ipsum '.repeat(0)}${isAr() ? 'معاينة تجريبية للمستند.' : 'Sample preview of the submitted document. In production this opens the file from SharePoint Embedded with Office for the web.'}</p>`}</div></div></div><div class="modal-f"><span class="tiny muted grow">${esc(d.v)} · ${esc(d.s)} · ${esc(d.src)}</span><button class="btn" data-close>${isAr() ? 'إغلاق' : 'Close'}</button></div>`, 'wide');
}
function diffModal(tk) {
  modal(`${mh(isAr() ? 'مقارنة الإصدارات' : 'Compare versions')}<div class="modal-b"><div class="row tiny muted" style="margin-bottom:8px">${pill('draft')} ${tk.version || 'v0.2'} ${isAr() ? 'مقابل' : 'vs'} ${isAr() ? 'السابق' : 'previous'}</div><div class="prev"><div class="pg diff"><h3>C. Capital cost</h3><p>Machinery and equipment total <del>SAR 268.0M</del> <ins>SAR 280.4M</ins>, reflecting <ins>two additional grinding mills in</ins> the revised supplier list.</p><p>Pre-operating costs <del>include training and start-up</del> <ins>include training, start-up and the waste-heat recovery commissioning</ins>.</p><h3>F. Recommendations</h3><p><ins>3. Disbursement of the M&amp;E tranche is subject to the signed EPC contract.</ins></p></div></div></div><div class="modal-f"><button class="btn" data-close>${isAr() ? 'إغلاق' : 'Close'}</button></div>`, 'wide');
}
function libPicker(tk) {
  modal(`${mh(t('Add from library'))}<div class="modal-b"><div class="pick">${LIB.map((x, i) => `<label><input type="checkbox" value="${i}"><span class="ficon f-docx">${esc(x.type.slice(0, 4))}</span><span><b>${esc(x.title)}</b><div class="tiny muted">${esc(x.sector)} · ${x.year}</div></span><span class="tiny" style="color:var(--pur700)">${x.rel}%</span></label>`).join('')}</div></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="lpok">${isAr() ? 'إضافة' : 'Add sources'}</button></div>`, 'wide');
  $('#lpok').onclick = () => { $$('.pick input:checked').forEach(i => { const x = LIB[+i.value]; srcList(tk).push({ n: x.type + ' — ' + x.title + ' (' + x.year + ')', on: true, k: 'lib' }); }); closeModal(); toast(isAr() ? 'أُضيفت المصادر' : 'Sources added'); rerenderPanel(tk, route().name); };
}
function refModal(tk) {
  modal(`${mh(isAr() ? 'إضافة مرجع' : 'Add reference')}<div class="modal-b"><label class="lbl">${isAr() ? 'عنوان أو رابط' : 'Title or link'}</label><input class="in" id="rf" placeholder="e.g. SASO 2723 — Cement specification" autofocus></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="rfok">${isAr() ? 'إضافة' : 'Add'}</button></div>`);
  $('#rfok').onclick = () => { const v = $('#rf').value.trim(); if (v) srcList(tk).push({ n: v, on: true, k: 'ref' }); closeModal(); rerenderPanel(tk, route().name); };
}
function delegate() {
  const peers = Object.keys(PEOPLE).filter(id => id !== S.me && PEOPLE[id].dept === me().dept && ['tl', 'dm', 'officer'].includes(PEOPLE[id].role));
  modal(`${mh(isAr() ? 'تفويض أثناء الغياب' : 'Delegate while I\'m away')}<div class="modal-b"><label class="lbl req">${isAr() ? 'المفوَّض' : 'Delegate to'}</label><select class="in" id="dg">${peers.map(id => `<option value="${id}">${esc(nm(id))} — ${esc(ptitle(id))}</option>`).join('')}</select><div class="grid2" style="grid-template-columns:1fr 1fr;margin-top:10px"><div><label class="lbl">${isAr() ? 'من' : 'From'}</label><input class="in" type="date" id="dg1"></div><div><label class="lbl">${isAr() ? 'إلى' : 'To'}</label><input class="in" type="date" id="dg2"></div></div><div class="banner info" style="margin-top:12px">${ic('info')}<span class="t tiny">${isAr() ? 'تعود المهام تلقائياً إليك عند انتهاء التفويض، مع حفظ كل الإجراءات في السجل.' : 'When the delegation ends, open tasks return to you automatically — every action stays in the audit log.'}</span></div></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="dgok">${esc(t('Confirm'))}</button></div>`);
  $('#dgok').onclick = () => { const v = $('#dg').value; closeModal(); toast((isAr() ? 'التفويض مفعّل إلى ' : 'Delegation set to ') + nm(v)); };
}

document.addEventListener('click', e => {
  const m = e.target.closest('[data-more]');
  if (m) { e.stopPropagation(); const items = JSON.parse(m.dataset.items); pop(m, `<div class="menu" style="padding:4px 0">${items.map(i => `<button data-dact="${i[0]}">${ic(i[1])}${esc(i[2])}</button>`).join('')}</div>`, 200); return; }
  const c = e.target.closest('[data-copyid]'); if (c) { try { navigator.clipboard.writeText(c.dataset.copyid); } catch (_) {} toast((isAr() ? 'نُسخ ' : 'Copied ') + c.dataset.copyid); return; }
  if (e.target.closest('[data-goproc]')) setTimeout(() => { const el = $('#proc'); el && el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
});
