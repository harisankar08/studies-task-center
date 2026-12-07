/* ---------- Custom task types + workflow designer (set up by TL / DM / Director, no IT) ----------
   A custom type = name, code, colour, output (report or checklist), custom fields, and a workflow of blocks:
     assign  — DM assigns a Team Lead, or TL assigns an Officer
     work    — a named piece of work done by an Officer, TL or DM
     review  — TL / DM / Director checks the work; can send it back to an earlier work step
     approve — DM / Director final sign-off; can send it back
   Each step can carry an SLA (days). "SLA applies" off → no clock, the due date is a target only.
   Types are stored per browser (LS 'ctypes'), registered into TYPES and run by a generic engine on tk.wf / tk.wi.
   Edits apply to new tasks only; tasks keep the workflow they started with. */
const TT_KIND = {
  assign: { icon: 'userplus', col: '#2A6193', en: 'Assign', ar: 'إسناد', roles: ['dm', 'tl'], den: 'Hands the task to the next person', dar: 'يسلّم المهمة للشخص التالي' },
  work: { icon: 'file', col: '#6A47D6', en: 'Work step', ar: 'خطوة عمل', roles: ['officer', 'tl', 'dm'], den: 'Something someone has to do', dar: 'عمل يقوم به شخص' },
  review: { icon: 'eye', col: '#D9822B', en: 'Review', ar: 'مراجعة', roles: ['tl', 'dm', 'director'], ret: true, den: 'Checks the work, can send it back', dar: 'يراجع العمل ويمكنه إعادته' },
  approve: { icon: 'check', col: '#517632', en: 'Approval', ar: 'اعتماد', roles: ['dm', 'director'], ret: true, den: 'Final sign-off', dar: 'الاعتماد النهائي' },
};
const TT_ROLE = { dm: ['Division Manager', 'مدير القسم'], tl: ['Team Lead', 'قائد الفريق'], officer: ['Officer', 'الأخصائي'], director: ['Director', 'مدير الإدارة'] };
const ttRoleL = r => isAr() ? TT_ROLE[r][1] : TT_ROLE[r][0];
const ttAssignL = r => r === 'dm' ? L3('Division Manager assigns a Team Lead', 'مدير القسم يسند لقائد فريق') : L3('Team Lead assigns an Officer', 'قائد الفريق يسند لأخصائي');
const ttDefName = (k, r) => k === 'assign' ? (r === 'dm' ? ['Assign Team Lead', 'الإسناد لقائد الفريق'] : ['Assign Officer', 'الإسناد للأخصائي']) : k === 'work' ? ['Do the work', 'تنفيذ العمل'] : k === 'review' ? [TT_ROLE[r][0] + ' review', 'مراجعة ' + TT_ROLE[r][1]] : [TT_ROLE[r][0] + ' approval', 'اعتماد ' + TT_ROLE[r][1]];
const ttStepL = s => (isAr() ? s.ar : s.en) || s.en || s.ar || '—';
const ttUid = p => p + Math.random().toString(36).slice(2, 8);
const ttStep = (kind, role, days, extra = {}) => { const n = ttDefName(kind, role); return { id: ttUid('s'), kind, role, en: n[0], ar: n[1], days, ret: !!TT_KIND[kind].ret, back: null, ...extra }; };
const TT_FK = [['text', 'Short text', 'نص قصير'], ['long', 'Long text', 'نص طويل'], ['number', 'Number', 'رقم'], ['date', 'Date', 'تاريخ'], ['select', 'Dropdown', 'قائمة اختيار'], ['yesno', 'Yes / No', 'نعم / لا']];
const ttFkL = k => { const f = TT_FK.find(x => x[0] === k); return isAr() ? f[2] : f[1]; };
const ttSum = d => d.slaOn ? d.wf.reduce((a, s) => a + (+s.days || 0), 0) : 0;
const ttWho = (tk, r) => ({ dm: tk.dm, tl: tk.tl || tk.tlPlanned, officer: tk.officer, director: dirOf(tk.dept) })[r];
const ttStage = s => s.kind === 'assign' ? (s.role === 'dm' ? 1 : 2) : s.kind === 'work' ? 3 : { tl: 4, dm: 5, director: 6 }[s.role];

/* ---------- templates to start from ---------- */
const TT_TPL = {
  std: [ttStep('assign', 'dm', 1), ttStep('assign', 'tl', 1), ttStep('work', 'officer', 5, { en: 'Prepare report', ar: 'إعداد التقرير' }), ttStep('review', 'tl', 1), ttStep('approve', 'dm', 1)],
  simple: [ttStep('assign', 'tl', .5), ttStep('work', 'officer', 3), ttStep('review', 'tl', 1)],
  dir: [ttStep('assign', 'dm', 1), ttStep('assign', 'tl', 1), ttStep('work', 'officer', 6, { en: 'Prepare report', ar: 'إعداد التقرير' }), ttStep('review', 'tl', 2), ttStep('approve', 'dm', 2), ttStep('approve', 'director', 2)],
  blank: [],
};
const TT_TPLL = [['std', 'Standard report', 'تقرير قياسي', 'Assign → Prepare → TL review → DM approval', 'إسناد ← إعداد ← مراجعة ← اعتماد'], ['simple', 'Quick task', 'مهمة سريعة', 'TL assigns → Officer does it → TL checks', 'إسناد ← تنفيذ ← مراجعة'], ['dir', 'With Director sign-off', 'مع اعتماد مدير الإدارة', 'Standard + Director approval', 'القياسي + اعتماد مدير الإدارة'], ['blank', 'Blank', 'فارغ', 'Build from scratch', 'ابدأ من الصفر']];
const ttClone = a => a.map(s => ({ ...s, id: ttUid('s') }));

/* ---------- store + registry ---------- */
S.ctypes = LS.get('ctypes', null);
if (!S.ctypes) {
  const sv = [ttStep('assign', 'dm', 1), ttStep('assign', 'tl', .5), ttStep('work', 'officer', 2, { en: 'Conduct site visit', ar: 'تنفيذ الزيارة الميدانية' }), ttStep('work', 'officer', 1, { en: 'Write visit note', ar: 'كتابة مذكرة الزيارة' }), ttStep('review', 'tl', 1)];
  sv[4].back = sv[3].id;
  const md = [ttStep('assign', 'tl', .5), ttStep('work', 'officer', 3, { en: 'Collect & clean market data', ar: 'جمع بيانات السوق وتنقيحها' }), ttStep('review', 'tl', 1, { ret: true })];
  md[2].back = md[1].id;
  S.ctypes = [
    { key: 'c_svr', en: 'Site Visit Note', ar: 'مذكرة زيارة ميدانية', short: 'SVN', color: '#0E7A7A', dept: 'PSD', desc: 'Plant or site visit before appraisal', output: 'checklist', slaOn: true, rework: 1, checklist: ['Confirm visit date with client', 'Visit checklist completed', 'Photos uploaded', 'Visit note written'], fields: [{ id: 'f1', en: 'Site location', ar: 'موقع الزيارة', kind: 'text', req: true }, { id: 'f2', en: 'Visit date', ar: 'تاريخ الزيارة', kind: 'date', req: true }, { id: 'f3', en: 'Plant operational?', ar: 'هل المصنع يعمل؟', kind: 'yesno', req: false }], wf: sv, by: 'u-ahmed', at: new Date(Date.now() - 9 * DAY).toISOString(), ver: 1 },
    { key: 'c_mdr', en: 'Market Data Request', ar: 'طلب بيانات سوق', short: 'MDR', color: '#C2547A', dept: 'MSD', desc: 'Quick data pull for a relationship manager', output: 'checklist', slaOn: false, rework: 1, checklist: ['Clarify scope with requester', 'Pull data', 'Send summary'], fields: [{ id: 'f1', en: 'Data needed', ar: 'البيانات المطلوبة', kind: 'long', req: true }, { id: 'f2', en: 'Source', ar: 'المصدر', kind: 'select', req: false, opts: 'GASTAT, MODON, Trade Map, Internal' }], wf: md, by: 'u-huda', at: new Date(Date.now() - 4 * DAY).toISOString(), ver: 1 },
  ];
  LS.set('ctypes', S.ctypes);
}
S.ttLog = LS.get('ttlog', []);
function ttReg(c) {
  const tot = ttSum(c);
  TYPES[c.key] = { en: c.en, ar: c.ar || c.en, short: c.short, dept: c.dept, sla: c.slaOn ? Math.max(1, Math.ceil(tot)) : 10, director: c.wf.some(s => s.role === 'director'), custom: true, color: c.color, def: c, retired: !!c.retired,
    stages: { triage: 0, assign: 0, prepare: tot, tlreview: 0, dmapprove: 0, director: 0 }, rework: c.rework || 1 };
}
S.ctypes.forEach(ttReg);
const ttSave = () => LS.set('ctypes', S.ctypes);
const ttDef = k => S.ctypes.find(c => c.key === k);
const ttCanDesign = () => ['tl', 'dm', 'director'].includes(role());
const ttCanEdit = c => c.dept === me().dept && (role() !== 'tl' || c.by === S.me);

/* ---------- attach the workflow when a task of a custom type is created ---------- */
const _unshiftTT = TASKS.unshift;
TASKS.unshift = function (...a) {
  a.forEach(tk => { const T = tk && TYPES[tk.type]; if (T && T.custom && !tk.wf) ttAttach(tk, T.def); });
  return _unshiftTT.apply(this, a);
};
function ttAttach(tk, d) {
  tk.wf = JSON.parse(JSON.stringify(d.wf)); tk.wfAt = []; tk.wfVer = d.ver || 1;
  tk.noSla = !d.slaOn; tk.noReport = d.output === 'checklist'; tk.rework = d.rework || 1;
  tk.slaDays = d.slaOn ? Math.max(1, Math.ceil(ttSum(d))) : 0; tk.director = tk.wf.some(s => s.role === 'director');
  tk.checklist = (d.checklist || []).filter(Boolean).map(t0 => ({ t: t0, done: false }));
  tk.cf = {}; $$('#ntcf [data-cf]').forEach(i => { tk.cf[i.dataset.cf] = i.type === 'checkbox' ? i.checked : i.value; });
  ttEnter(tk, 0, true);
}
function ttEnter(tk, i, first) {
  const s = tk.wf[i], n = nowISO(); tk.wi = i; tk.wfAt[i] = { in: n };
  tk.stage = ttStage(s); if (tk.status !== 'returned') tk.status = s.kind === 'assign' ? (s.role === 'dm' ? 'received' : 'assigned') : s.kind === 'work' ? 'inprogress' : 'review';
  tk.progress = Math.round(i / tk.wf.length * 100); if (!first) tk.stepDates[tk.stage] = tk.stepDates[tk.stage] || n;
  if (s.kind === 'work' && !tk.noReport) tk.version = tk.version || 'v0.1';
}
function ttAdvance(tk) {
  const s = tk.wf[tk.wi], n = nowISO(); tk.wfAt[tk.wi] = { ...(tk.wfAt[tk.wi] || {}), out: n, by: S.me };
  log(tk, `${ttStepL(s)} — ${s.kind === 'review' || s.kind === 'approve' ? 'approved' : 'completed'}`);
  if (tk.status === 'returned') tk.status = 'inprogress';
  if (tk.wi + 1 >= tk.wf.length) {
    tk.status = 'approved'; tk.stage = 7; tk.progress = 100; tk.stepDates[7] = n; tk.checklist.forEach(c => c.done = true);
    if (!tk.noReport) { S.docs[tk.id] = S.docs[tk.id] || docHTML(tk); tk.version = 'v1.0'; const id = publishLib(tk); log(tk, 'Stored in the Library as ' + id, 'system'); }
    else log(tk, 'All steps complete — task closed', 'system');
    notify(tk.id + ' completed', tk.id); return;
  }
  ttEnter(tk, tk.wi + 1);
  const o = owner(tk); notify(tk.id + ' — ' + ttStepL(tk.wf[tk.wi]) + (o ? ' · ' + nm(o) : ''), tk.id);
}
const ttBackTo = (tk, s) => { const i = s.back ? tk.wf.findIndex(x => x.id === s.back) : -1; if (i >= 0 && i < tk.wi) return i; for (let j = tk.wi - 1; j >= 0; j--) if (tk.wf[j].kind === 'work') return j; return Math.max(0, tk.wi - 1); };

/* ---------- engine overrides (only for tasks with tk.wf) ---------- */
const _ownerTT = owner;
owner = function (tk) { if (!tk.wf) return _ownerTT(tk); if (tk.status === 'approved') return null; return ttWho(tk, tk.wf[tk.wi].role); };
const _slaOfTT = slaOf;
slaOf = function (tk) { if (tk.noSla && tk.status !== 'approved' && tk.status !== 'onhold') return { c: 'none', l: L3('No SLA', 'بلا مستوى خدمة'), d: 30, ico: 'clock' }; return _slaOfTT(tk); };
const _actTT = act;
act = function (tk, a, p = {}) {
  if (!tk.wf || !['assignTL', 'assignOfficer', 'submit', 'wfdone', 'approve', 'changes'].includes(a)) return _actTT(tk, a, p);
  const s = tk.wf[tk.wi], before = S.me, n = nowISO();
  if (a === 'assignTL' || a === 'assignOfficer') {
    if (a === 'assignTL') { tk.tl = p.to; tk.tlPlanned = p.to; } else tk.officer = p.to;
    if (s.kind === 'assign' && (s.role === 'dm') === (a === 'assignTL')) { log(tk, 'Assigned to ' + PEOPLE[p.to].name); ttAdvance(tk); } else log(tk, 'Reassigned to ' + PEOPLE[p.to].name);
  } else if (a === 'changes') {
    const j = ttBackTo(tk, s); tk.returned++; tk.comments.push({ by: S.me, at: n, text: p.text, kind: 'return' }); log(tk, `Sent back to “${ttStepL(tk.wf[j])}”: ` + p.text);
    tk.status = 'returned'; ttEnter(tk, j); notify(tk.id + ' returned with comments', tk.id);
  } else ttAdvance(tk);
  render();
  const next = tk.status === 'approved' ? null : owner(tk); if (next && next !== before) tk.newFor = next;
  if (typeof handoff === 'function') { handoff(tk, a === 'wfdone' ? 'submit' : a, next); const m = $('.handoff .tiny.muted'); if (m && next) m.textContent = `${tk.id} · ${ttStepL(tk.wf[tk.wi])} · ${ptitle(next)}`; }
};
const _paTT = primaryActs;
primaryActs = function (tk) {
  if (!tk.wf) return _paTT(tk);
  const more = items => items.length ? `<button class="btn icon" data-more aria-label="More actions" data-items='${esc(JSON.stringify(items))}'>${ic('more')}</button>` : '';
  const W = l => tk.noReport ? '' : `<button class="btn word" data-dact="openword"><b style="font-size:14px">W</b>${esc(l)}</button>`;
  if (tk.status === 'approved') return tk.noReport ? more(role() !== 'officer' ? [['archive', 'lib', t('Archive')]] : []) + `<span class="tt-done">${ic('ok', 's')}${esc(L3('All steps complete', 'اكتملت كل الخطوات'))}</span>` : _paTT(tk);
  if (!canAct(tk)) return tk.noReport ? '' : `<button class="btn" data-dact="openword">${ic('eye')}${isAr() ? 'عرض في Word' : 'View in Word'}</button>`;
  const s = tk.wf[tk.wi];
  if (s.kind === 'assign') return `<button class="btn pri" data-dact="${s.role === 'dm' ? 'assignTL' : 'assignOfficer'}">${ic('userplus')}${esc(s.role === 'dm' ? t('Assign to Team Lead') : t('Assign to Officer'))}</button>`;
  if (s.kind === 'work') {
    const m = more([tk.status === 'onhold' ? ['resume', 'play', t('Resume')] : tk.noSla ? null : ['pause', 'pause', t('Pause SLA')], tk.noReport ? null : ['draft', 'save', t('Save as draft')]].filter(Boolean));
    if (tk.status === 'onhold') return m + `<button class="btn pri" data-dact="resume">${ic('play')}${esc(t('Resume'))}</button>`;
    return m + `<button class="btn pri" data-dact="wfdone">${ic('check')}${esc(L3('Complete step', 'إكمال الخطوة'))}</button>${W(t('Open in Word'))}`;
  }
  return `${s.ret ? `<button class="btn dan" data-dact="changes">${ic('refresh')}${esc(L3('Send back', 'إعادة'))}</button>` : ''}<button class="btn pri" data-dact="approve">${ic('check')}${esc(s.kind === 'approve' ? t('Approve') : L3('Accept', 'قبول'))}</button>${W(t('Review in Word'))}`;
};
const _dactTT = dact;
dact = function (tk, a) {
  if (tk.wf && (a === 'submit' || a === 'wfdone' || a === 'approve')) return ttDoneModal(tk);
  if (tk.wf && a === 'changes') return ttBackModal(tk);
  return _dactTT(tk, a);
};
function ttDoneModal(tk) {
  const s = tk.wf[tk.wi], last = tk.wi + 1 >= tk.wf.length, nx = last ? null : tk.wf[tk.wi + 1], nxWho = nx && ttWho(tk, nx.role), open = s.kind === 'work' ? tk.checklist.filter(c => !c.done) : [];
  const miss = (TYPES[tk.type].def ? TYPES[tk.type].def.fields : []).filter(f => f.req && (tk.cf[f.id] == null || tk.cf[f.id] === ''));
  modal(`${mh(s.kind === 'work' ? L3('Complete step', 'إكمال الخطوة') : s.kind === 'approve' ? t('Approve') : L3('Accept', 'قبول'))}<div class="modal-b">
    <div class="tt-mstep">${ttNodeMini(s, true)}${ic(isAr() ? 'left' : 'right', 's')}${nx ? ttNodeMini(nx) : `<span class="tt-mini end">${ic('ok', 's')}${esc(tk.noReport ? L3('Completed', 'مكتملة') : L3('Published to Library', 'نُشر في المكتبة'))}</span>`}</div>
    <p style="margin:12px 0 0">${last ? esc(tk.noReport ? L3('This is the last step — the task will be closed.', 'هذه الخطوة الأخيرة — ستُغلق المهمة.') : L3('This is the last step — the report locks at v1.0 and is published to the Library.', 'هذه الخطوة الأخيرة — يُقفل التقرير على الإصدار 1.0 ويُنشر في المكتبة.')) : `${esc(L3('Next:', 'التالي:'))} <b>${esc(ttStepL(nx))}</b> ${esc(L3('with', 'لدى'))} <b>${esc(nxWho ? nm(nxWho) : ttRoleL(nx.role))}</b>${nx.days && !tk.noSla ? ` · ${esc(L3('SLA', 'مستوى الخدمة'))} ${dd(nx.days)} ${esc(L3('days', 'أيام'))}` : ''}`}</p>
    ${open.length ? `<div class="banner warn" style="margin-top:12px">${ic('alert')}<span class="t tiny">${open.length} ${esc(L3('checklist item(s) still open:', 'بنود لم تُنجز:'))} ${esc(open.map(c => c.t).join(' · '))}</span></div>` : ''}
    ${miss.length ? `<div class="banner warn" style="margin-top:8px">${ic('alert')}<span class="t tiny">${esc(L3('Required fields are empty:', 'حقول مطلوبة فارغة:'))} ${esc(miss.map(f => isAr() ? f.ar || f.en : f.en).join(', '))}</span></div>` : ''}
    <label class="lbl" style="margin-top:12px">${esc(L3('Note (optional)', 'ملاحظة (اختياري)'))}</label><textarea class="in" id="ttdn" rows="2"></textarea></div>
    <div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="ttdok">${ic('check')}${esc(s.kind === 'work' ? L3('Complete step', 'إكمال الخطوة') : s.kind === 'approve' ? t('Approve') : L3('Accept', 'قبول'))}</button></div>`);
  $('#ttdok').onclick = () => { const v = $('#ttdn').value.trim(); if (v) tk.comments.push({ by: S.me, at: nowISO(), text: v, kind: 'comment' }); closeModal(); act(tk, s.kind === 'work' ? 'wfdone' : 'approve'); toast(last ? L3('Task completed', 'اكتملت المهمة') : L3('Moved to ', 'انتقلت إلى ') + ttStepL(tk.wf[tk.wi])); };
}
function ttBackModal(tk) {
  const s = tk.wf[tk.wi], j = ttBackTo(tk, s), to = tk.wf[j], who = ttWho(tk, to.role);
  modal(`${mh(L3('Send back', 'إعادة'))}<div class="modal-b"><p style="margin-top:0">${esc(L3('Returns the task to', 'تعود المهمة إلى'))} <b>${esc(ttStepL(to))}</b> — <b>${esc(who ? nm(who) : ttRoleL(to.role))}</b>${tk.noSla ? '' : ` · ${esc(L3('rework allowance', 'مهلة التعديل'))} ${dd(tk.rework)} ${esc(L3('days', 'أيام'))}`}</p><label class="lbl req">${esc(L3('What needs to change?', 'ما الذي يجب تعديله؟'))}</label><textarea class="in" id="ttbk" autofocus></textarea></div>
    <div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn dan" id="ttbok" disabled>${ic('refresh')}${esc(L3('Send back', 'إعادة'))}</button></div>`);
  const ta = $('#ttbk'), ok = $('#ttbok'); ta.addEventListener('input', () => ok.disabled = !ta.value.trim());
  ok.onclick = () => { const v = ta.value.trim(); if (!v) return; closeModal(); act(tk, 'changes', { text: v }); toast(L3('Sent back to ', 'أعيدت إلى ') + ttStepL(to)); };
}

/* stage due for custom steps */
const _stageDueTT = stageDue;
stageDue = function (tk) {
  if (!tk.wf) return _stageDueTT(tk);
  if (tk.status === 'approved' || tk.archived || tk.noSla) return null;
  const s = tk.wf[tk.wi]; let days = +s.days || .5, start = (tk.wfAt[tk.wi] && tk.wfAt[tk.wi].in) || tk.received, rework = false;
  if (tk.status === 'returned') { const r = tk.comments.filter(c => c.kind === 'return').slice(-1)[0]; if (r) { start = r.at; days = tk.rework; rework = true; } }
  const due = new Date(new Date(start).getTime() + days * DAY);
  return { s: [s.kind, tk.stage, s.role, s.en, s.ar || s.en], days, due, d: Math.ceil((due - Date.now()) / DAY), rework };
};
/* tracker + process list */
const ttNodeMini = (s, cur) => `<span class="tt-mini ${cur ? 'cur' : ''}" style="--kc:${TT_KIND[s.kind].col}">${ic(TT_KIND[s.kind].icon, 's')}${esc(ttStepL(s))}</span>`;
const _stTT = stageTracker;
stageTracker = function (tk) {
  if (!tk.wf) return _stTT(tk);
  const appr = tk.status === 'approved', s = tk.wf[tk.wi], o = owner(tk), x = stageDue(tk), def = TYPES[tk.type].def;
  const elapsed = Math.max(0, Math.round((Math.min(Date.now(), new Date(tk.stepDates[7] || Date.now())) - new Date(tk.received)) / DAY));
  const ret = tk.comments.filter(c => c.kind === 'return').slice(-1)[0];
  const note = appr ? `${ic('lock', 's')}${esc(tk.noReport ? L3('Completed — all workflow steps are done.', 'مكتملة — أُنجزت كل خطوات سير العمل.') : L3('Approved and final — published to the Library.', 'معتمد ونهائي — نُشر في المكتبة.'))}`
    : tk.status === 'returned' && ret ? `${ic('refresh', 's')}<span><b>${esc(nm(ret.by))}</b> ${esc(L3('sent it back', 'أعادها'))}: ${esc(ret.text)}</span>`
    : tk.status === 'onhold' ? `${ic('pause', 's')}<span><b>${esc(L3('SLA paused', 'مستوى الخدمة موقوف'))}:</b> ${esc(tk.hold)}</span>`
    : !canAct(tk) ? `${ic('eye', 's')}<span>${esc(L3('Read-only — the next step is with', 'للعرض فقط — الخطوة التالية لدى'))} <b>${esc(o ? nm(o) : '—')}</b></span>` : '';
  const tone = appr ? 'ok' : tk.status === 'returned' ? 'err' : tk.status === 'onhold' ? 'warn' : '';
  const sd = x ? `<div class="trk-sd"><span class="trk-sdl">${ic('clock', 's')}${esc(canAct(tk) ? L3('Your step', 'خطوتك') : L3('Current step', 'الخطوة الحالية'))}</span><b>${esc(ttStepL(s))}</b><span class="muted">${esc(x.rework ? L3('rework allowance ', 'مهلة التعديل ') + dLab(x.days) : L3('step SLA ', 'مدة الخطوة ') + dLab(x.days))} · ${esc(L3('due', 'تستحق'))} ${fdate(x.due.toISOString())}</span>${stageChip(tk)}<span class="grow"></span><span class="tiny muted">${esc(L3('Case due', 'استحقاق الحالة'))} ${fdate(tk.due)}</span></div>`
    : !appr && tk.noSla ? `<div class="trk-sd"><span class="trk-sdl">${ic('clock', 's')}${esc(L3('No SLA', 'بلا مستوى خدمة'))}</span><span class="muted">${esc(L3('This task type has no SLA clock. Target date', 'لا يوجد عدّاد لمستوى الخدمة لهذا النوع. التاريخ المستهدف'))} ${fdate(tk.due)}</span></div>` : '';
  return `<section class="trk tt-trk ${tone}"><div class="trk-top">
      <div class="trk-now"><span class="trk-lbl">${appr ? esc(L3('Completed', 'مكتملة')) : esc(L3('Step', 'الخطوة')) + ' ' + (tk.wi + 1) + esc(L3(' of ', ' من ')) + tk.wf.length}</span><b>${esc(appr ? (tk.noReport ? L3('All steps done', 'أُنجزت كل الخطوات') : L3('Published to Library', 'نُشر في المكتبة')) : ttStepL(s))}</b></div>
      ${!appr ? `<div class="trk-who">${o ? av(o, 'sm') : ''}<span>${esc(o ? nm(o) : ttRoleL(s.role))}</span></div>` : ''}
      <span class="tt-cust" title="${esc(L3('Workflow designed by ', 'سير عمل صممه ') + (def ? nm(def.by) : ''))}">${ic('zap', 's')}${esc(L3('Custom workflow', 'سير عمل مخصص'))}</span>
      <span class="grow"></span>${tk.noSla ? '' : `<span class="tiny muted">${esc(L3('Day', 'اليوم'))} ${elapsed} ${esc(L3('of', 'من'))} ${tk.slaDays}</span>`}${slaChip(tk)}
      <button class="btn sm ghost" data-tab="overview" data-goproc>${esc(L3('View process', 'سير العمل'))}${ic('down', 's')}</button></div>
    ${sd}<div class="trk-bar">${tk.wf.map((y, i) => `<i class="${appr || i < tk.wi ? 'd' : i === tk.wi ? 'c' + (tk.status === 'returned' ? ' r' : tk.status === 'onhold' ? ' h' : '') : ''}" title="${esc(ttStepL(y) + ' — ' + ttRoleL(y.role))}"></i>`).join('')}</div>
    ${note ? `<div class="trk-note">${note}${tk.status === 'onhold' && canAct(tk) ? `<button class="btn sm" data-dact="resume">${esc(t('Resume'))}</button>` : ''}</div>` : ''}</section>`;
};
const _plTT = processList;
processList = function (tk) {
  if (!tk.wf) return _plTT(tk);
  const appr = tk.status === 'approved';
  return `<div class="card" id="proc"><div class="card-h"><h3>${esc(t('Process'))}</h3><span class="tt-cust">${ic('zap', 's')}${esc(tyl(tk.type))} · v${tk.wfVer || 1}</span>${tk.returned ? `<span class="loop">${ic('refresh', 's')}${isAr() ? 'أعيدت ' + tk.returned + ' مرة' : 'Returned ' + tk.returned + '×'}</span>` : ''}</div><ol class="pl">
    <li class="d"><span class="pl-dot">${ic('check', 's')}</span><div class="pl-b"><b>${esc(L3('Task created', 'إنشاء المهمة'))}</b><span class="pl-who">${av('system', 'sm')}Tamkeen+</span></div><span class="pl-m">${fdt(tk.received)}</span></li>
    ${tk.wf.map((s, i) => { const done = appr || i < tk.wi, cur = i === tk.wi && !appr, pid = ttWho(tk, s.role), at = tk.wfAt[i];
      const meta = done && at && at.out ? fdt(at.out) : cur ? (tk.status === 'onhold' ? L3('Paused', 'موقوفة') : tk.status === 'returned' ? L3('Sent back for changes', 'أعيدت للتعديل') : L3('In progress', 'قيد التنفيذ') + (!tk.noSla && s.days ? ' · SLA ' + dd(s.days) + L3('d', ' يوم') : '')) : !tk.noSla && s.days ? 'SLA ' + dd(s.days) + L3('d', ' يوم') : '';
      return `<li class="${done ? 'd' : ''} ${cur ? 'c' : ''}"><span class="pl-dot" style="${cur ? '' : `--kc:${TT_KIND[s.kind].col}`}">${done ? ic('check', 's') : i + 1}</span><div class="pl-b"><b>${esc(ttStepL(s))}</b><span class="pl-who">${pid ? av(pid, 'sm') + esc(nm(pid)) : esc(L3('to be assigned', 'لم يُسند بعد'))} <small>· ${esc(ttRoleL(s.role))}</small>${s.ret && (s.kind === 'review' || s.kind === 'approve') ? ` <small class="tt-retc">${ic('refresh', 's')}${esc(L3('can send back', 'يمكنه الإعادة'))}</small>` : ''}</span></div><span class="pl-m ${cur ? 'cur' : ''}">${esc(meta)}</span></li>`; }).join('')}
    <li class="${appr ? 'd' : ''}"><span class="pl-dot">${appr ? ic('check', 's') : ic('ok', 's')}</span><div class="pl-b"><b>${esc(tk.noReport ? L3('Completed', 'مكتملة') : L3('Published to Library', 'نُشر في المكتبة'))}</b></div><span class="pl-m">${appr ? fdt(tk.stepDates[7]) : ''}</span></li></ol></div>`;
};
/* custom field values on the task */
const _tabOvTT = tabOverview;
tabOverview = function (tk) {
  const h = _tabOvTT(tk), d = tk.wf && TYPES[tk.type].def; if (!d || !d.fields.length) return h;
  const ed = tk.status !== 'approved' && (canAct(tk) || ['tl', 'dm', 'director'].includes(role()));
  const val = f => { const v = tk.cf[f.id]; return f.kind === 'yesno' ? (v === true || v === 'true' ? L3('Yes', 'نعم') : v === false || v === 'false' ? L3('No', 'لا') : '—') : f.kind === 'date' && v ? fdate(new Date(v + 'T12:00').toISOString()) : v || '—'; };
  return `<div class="card tt-fc"><div class="card-h"><h3>${esc(L3('Type fields', 'حقول النوع'))}</h3><span class="tt-cust" style="background:${d.color}1a;color:${d.color}">${esc(d.short)}</span><span class="grow"></span>${ed ? `<span class="tiny muted">${esc(L3('Changes save automatically', 'تُحفظ التغييرات تلقائياً'))}</span>` : ''}</div><div class="tt-fg">${d.fields.map(f => `<div class="tt-fi ${f.req && (tk.cf[f.id] == null || tk.cf[f.id] === '') ? 'miss' : ''}"><span class="lbl ${f.req ? 'req' : ''}">${esc(isAr() ? f.ar || f.en : f.en)}</span>${ed ? ttFieldInput(f, tk.cf[f.id], `data-cfv="${tk.id}:${f.id}"`) : `<span class="tt-fv">${esc(val(f))}</span>`}</div>`).join('')}</div></div>` + h;
};
function ttFieldInput(f, v, attr) {
  const opts = String(f.opts || '').split(',').map(s => s.trim()).filter(Boolean);
  if (f.kind === 'long') return `<textarea class="in" rows="2" dir="auto" ${attr}>${esc(v || '')}</textarea>`;
  if (f.kind === 'select') return `<select class="in" ${attr}><option value="">${esc(L3('Select…', 'اختر…'))}</option>${opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (f.kind === 'yesno') return `<label class="tt-yn"><input type="checkbox" ${v === true || v === 'true' ? 'checked' : ''} ${attr}><span>${esc(L3('Yes', 'نعم'))}</span></label>`;
  return `<input class="in" dir="auto" type="${f.kind === 'number' ? 'number' : f.kind === 'date' ? 'date' : 'text'}" value="${esc(v || '')}" ${attr}>`;
}
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset && el.dataset.cfv; if (k) { const [id, fid] = k.split(':'), tk = byId(id); if (!tk) return; tk.cf[fid] = el.type === 'checkbox' ? el.checked : el.value; const d = TYPES[tk.type].def, f = d.fields.find(x => x.id === fid); log(tk, (f ? f.en : fid) + ' updated'); el.closest('.tt-fi') && el.closest('.tt-fi').classList.toggle('miss', f.req && !tk.cf[fid]); toast(L3('Saved', 'حُفظ')); return; }
  if (el.id === 'ntt') ttNtFields();
});

/* ---------- New task: custom fields for custom types ---------- */
const _ntTT = newTask;
newTask = function () { _ntTT(); const tps = [...$('#ntt').options]; tps.forEach(o => { const T = TYPES[o.value]; if (T && T.custom && T.retired) o.remove(); }); if (S.ntPre && TYPES[S.ntPre] && [...$('#ntt').options].some(o => o.value === S.ntPre)) { $('#ntt').value = S.ntPre; $('#ntt').dispatchEvent(new Event('change')); } S.ntPre = null; ttNtFields(); };
function ttNtFields() {
  const old = $('#ntcf'); old && old.remove(); const sel = $('#ntt'); if (!sel) return;
  const T = TYPES[sel.value], body = $('.modal.nt .nt-b'); if (!T || !T.custom || !body) return;
  const d = T.def;
  body.insertAdjacentHTML('beforeend', `<div id="ntcf" class="nt-cf" style="--tc:${d.color}"><div class="nt-cf-h"><span class="tchip" style="background:${d.color}1a;color:${d.color}">${esc(d.short)}</span><b>${esc(L3('Fields for ', 'حقول ') + tyl(sel.value))}</b><span class="grow"></span><span class="tiny muted">${d.wf.length} ${esc(L3('steps', 'خطوات'))} · ${d.slaOn ? 'SLA ' + dd(ttSum(d)) + ' ' + esc(L3('days', 'أيام')) : esc(L3('No SLA', 'بلا مستوى خدمة'))}</span></div>
    <div class="tt-flow sm">${d.wf.map(s => ttNodeMini(s)).join(ic(isAr() ? 'left' : 'right', 's'))}</div>
    ${d.fields.length ? `<div class="tt-fg">${d.fields.map(f => `<div class="tt-fi"><span class="lbl ${f.req ? 'req' : ''}">${esc(isAr() ? f.ar || f.en : f.en)}</span>${ttFieldInput(f, '', `data-cf="${f.id}" ${f.req ? 'data-cfreq="1"' : ''}`)}<div class="nt-err" data-cferr="${f.id}"></div></div>`).join('')}</div>` : ''}</div>`);
  if (!d.slaOn) { const h = $('#ntsla'); if (h) h.innerHTML = `${ic('clock', 's')} ${esc(L3('No SLA for this type — the due date is a target only', 'لا يوجد مستوى خدمة لهذا النوع — تاريخ الاستحقاق هدف فقط'))}`; }
}
document.addEventListener('click', e => {
  if (!e.target.closest('#ntok') || !$('#ntcf')) return;
  let bad = false; $$('#ntcf [data-cfreq]').forEach(i => { const ok = i.type === 'checkbox' ? true : !!i.value.trim(); i.classList.toggle('bad', !ok); const er = $(`[data-cferr="${i.dataset.cf}"]`); if (er) er.textContent = ok ? '' : L3('Required', 'مطلوب'); if (!ok) bad = true; });
  if (bad) { e.stopPropagation(); e.preventDefault(); const f = $('#ntcf .bad'); f && f.focus(); }
}, true);

/* ---------- SLA settings: custom types are timed inside their own workflow ---------- */
const _slaPageTT = slaPage;
slaPage = function () {
  const h = _slaPageTT(), d = document.createElement('div'); d.innerHTML = h;
  d.querySelectorAll('tr[data-slarow^="c_"]').forEach(r => r.remove());
  d.querySelectorAll('tr.sla-g').forEach(g => { const n = g.nextElementSibling; if (!n || n.classList.contains('sla-g')) g.remove(); });
  const cs = S.ctypes.filter(c => c.dept === me().dept);
  if (cs.length) { const tb = d.querySelector('.card'); tb && tb.insertAdjacentHTML('beforebegin', `<div class="banner info" style="margin-bottom:12px">${ic('zap')}<span class="t tiny">${esc(L3(`${cs.length} custom task type(s) set their SLA inside their own workflow.`, `${cs.length} نوع مهمة مخصص يحدد مستوى الخدمة داخل سير عمله.`))}</span><button class="btn sm" data-go="settings-types">${esc(L3('Open task types', 'فتح أنواع المهام'))}</button></div>`); }
  return d.innerHTML;
};
const _setPageTT = setPage;
setPage = function () {
  const h = _setPageTT(); if (!slaAdmin()) return h;
  const cs = S.ctypes.filter(c => c.dept === me().dept), last = cs.slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''))[0];
  const tile = `<button class="set-tile" data-go="settings-types"><span class="set-ic" style="background:var(--pur50);color:var(--pur700)">${ic('zap')}</span><span class="set-b"><b>${esc(L3('Task types & workflows', 'أنواع المهام وسير العمل'))}</b><span class="set-d">${esc(L3('Design your own task types — fields, workflow steps and SLA. No IT needed.', 'صمّم أنواع مهامك — الحقول وخطوات سير العمل ومستوى الخدمة. دون الحاجة لتقنية المعلومات.'))}</span><span class="set-m"><i>${esc(L3(`${cs.length} custom types`, `${cs.length} أنواع مخصصة`))}</i><i>${esc(L3('Team Leads can design too', 'يمكن لقادة الفرق التصميم أيضاً'))}</i></span><span class="set-f">${esc(last ? L3('Last change ', 'آخر تغيير ') + fdt(last.at) + ' · ' + nm(last.by) : L3('None yet', 'لا شيء بعد'))}</span></span>${ic(isAr() ? 'left' : 'right', 's')}</button>`;
  return h.replace(/<\/div><\/div>$/, tile + '</div></div>');
};

/* ---------- "Add list" popover in a department space ---------- */
function addListPop(anchor, spId) {
  const x = S.spaces.find(s => s.id === spId); if (!x) return;
  const avail = Object.keys(TYPES).filter(k => (TYPES[k].dept === me().dept || TYPES[k].dept === 'ANY') && !x.types.includes(k) && !TYPES[k].retired);
  const row = k => { const T = TYPES[k]; return `<button class="al-row" data-aladd="${k}"><span class="tchip" style="${T.custom ? `background:${T.color}1a;color:${T.color}` : ''}">${esc(T.short)}</span><span class="grow ell">${esc(tyl(k))}</span>${T.custom ? `<span class="al-c">${esc(L3('Custom', 'مخصص'))}</span>` : ''}${ic('plus', 's')}</button>`; };
  const p = pop(anchor, `<div class="al-pop"><div class="al-h">${esc(L3('Add a list to ', 'إضافة قائمة إلى ') + x.name)}</div>
    <button class="al-new" data-alnew="1"><span class="al-ni">${ic('zap')}</span><span class="grow"><b>${esc(L3('Design a new task type', 'تصميم نوع مهمة جديد'))}</b><span class="tiny muted">${esc(L3('Your own fields, workflow and SLA — no IT needed', 'حقولك وسير عملك ومستوى الخدمة — دون تقنية المعلومات'))}</span></span>${ic(isAr() ? 'left' : 'right', 's')}</button>
    ${avail.length ? `<div class="al-sec">${esc(L3('Or add an existing type', 'أو أضف نوعاً موجوداً'))}</div><div class="al-list">${avail.filter(k => TYPES[k].custom).map(row).join('')}${avail.filter(k => !TYPES[k].custom).map(row).join('')}</div>` : `<div class="al-sec">${esc(L3('Every existing type is already in this space', 'كل الأنواع موجودة في هذه المساحة'))}</div>`}</div>`, 320);
  p.addEventListener('click', e => {
    const b = e.target.closest('[data-aladd],[data-alnew]'); if (!b) return; e.stopPropagation();
    if (b.dataset.alnew) { closePop(); ttOpen(null, spId); return; }
    x.types.push(b.dataset.aladd); spSave(); closePop(); S.f.space = spId; S.f.type = b.dataset.aladd; render(); toast(L3('List added: ', 'أُضيفت القائمة: ') + tyl(b.dataset.aladd));
  });
}

/* ---------- Designer ---------- */
function ttOpen(key, spId) {
  const c = key && ttDef(key);
  S.tt = { tab: 'general', from: spId || null, key: key || null, d: c ? JSON.parse(JSON.stringify(c)) : { key: '', en: '', ar: '', short: '', color: '#6A47D6', dept: me().dept, desc: '', output: 'checklist', slaOn: true, rework: 1, checklist: [], fields: [], wf: ttClone(TT_TPL.simple) }, showErr: false };
  go('tasktype');
}
function ttCheck(d) {
  const E = [], W = [], A = (a, en, ar, tab) => a.push({ m: L3(en, ar), tab });
  if (!d.en.trim()) A(E, 'Give the type an English name', 'أدخل الاسم بالإنجليزية', 'general');
  if (!/^[A-Za-z0-9]{2,6}$/.test(d.short)) A(E, 'Short code must be 2–6 letters or digits', 'الرمز المختصر من 2 إلى 6 أحرف أو أرقام', 'general');
  else if (Object.keys(TYPES).some(k => k !== d.key && TYPES[k].short.toUpperCase() === d.short.toUpperCase() && (TYPES[k].dept === d.dept || TYPES[k].dept === 'ANY'))) A(E, `Short code ${d.short.toUpperCase()} is already used`, `الرمز ${d.short.toUpperCase()} مستخدم`, 'general');
  if (!d.ar.trim()) A(W, 'No Arabic name — the English name will show in Arabic', 'لا يوجد اسم عربي — سيظهر الاسم الإنجليزي', 'general');
  d.fields.forEach((f, i) => { if (!f.en.trim()) A(E, `Field ${i + 1} needs a label`, `الحقل ${i + 1} يحتاج عنواناً`, 'fields'); if (f.kind === 'select' && String(f.opts || '').split(',').filter(s => s.trim()).length < 2) A(E, `“${f.en || i + 1}” needs at least 2 options`, `«${f.ar || f.en || i + 1}» يحتاج خيارين على الأقل`, 'fields'); });
  if (!d.wf.length) A(E, 'Add at least one step to the workflow', 'أضف خطوة واحدة على الأقل', 'workflow');
  else if (!d.wf.some(s => s.kind === 'work')) A(E, 'Add at least one Work step', 'أضف خطوة عمل واحدة على الأقل', 'workflow');
  d.wf.forEach((s, i) => {
    const before = d.wf.slice(0, i), nm2 = ttStepL(s) || (i + 1);
    if (!s.en.trim()) A(E, `Step ${i + 1} needs a name`, `الخطوة ${i + 1} تحتاج اسماً`, 'workflow');
    if (s.role === 'officer' && !before.some(b => b.kind === 'assign' && b.role === 'tl')) A(E, `“${nm2}” is done by an Officer, but no earlier step assigns one — add “Assign” (Team Lead assigns an Officer) before it`, `«${nm2}» ينفذها أخصائي ولا توجد خطوة إسناد قبلها — أضف «إسناد» (قائد الفريق يسند لأخصائي)`, 'workflow');
    if (d.slaOn && !(+s.days > 0)) A(E, `“${nm2}” needs SLA days`, `«${nm2}» تحتاج عدد أيام`, 'workflow');
    if ((s.kind === 'review' || s.kind === 'approve') && s.ret && !before.some(b => b.kind === 'work')) A(E, `“${nm2}” can send back, but there is no earlier work step`, `«${nm2}» يمكنها الإعادة ولا توجد خطوة عمل قبلها`, 'workflow');
    if (s.kind === 'assign' && before.some(b => b.kind === 'assign' && b.role === s.role)) A(W, `“${nm2}” repeats an earlier assignment`, `«${nm2}» تكرر إسناداً سابقاً`, 'workflow');
  });
  if (d.wf.length && !['review', 'approve'].includes(d.wf[d.wf.length - 1].kind)) A(W, 'No review or approval at the end — the task completes when the last step is done', 'لا مراجعة أو اعتماد في النهاية — تكتمل المهمة بانتهاء آخر خطوة', 'workflow');
  if (d.output === 'report' && !d.wf.some(s => s.kind === 'work' && s.role === 'officer')) A(W, 'Report output, but no Officer work step — who writes the report?', 'المخرج تقرير ولا توجد خطوة عمل لأخصائي — من يكتب التقرير؟', 'workflow');
  return { E, W };
}
const ttRoleCol = { dm: '#2A6193', tl: '#517632', officer: '#6A47D6', director: '#B5477A' };
function ttBar(d) { const tot = ttSum(d) || 1; return `<div class="sla-bd tt-bd">${d.wf.filter(s => +s.days > 0).map(s => `<i style="flex:${s.days};background:${ttRoleCol[s.role]}" title="${esc(ttStepL(s) + ' · ' + dLab(+s.days))}"></i>`).join('')}</div>`; }
function ttAside() {
  const d = S.tt.d, { E, W } = ttCheck(d), tot = ttSum(d), roles = [...new Set(d.wf.map(s => s.role))];
  return `<div class="card tt-sum"><div class="tt-prev" style="--tc:${d.color}"><span class="tt-code">${esc((d.short || '??').toUpperCase())}</span><div class="grow"><b>${esc((isAr() ? d.ar || d.en : d.en) || L3('Untitled type', 'نوع بلا اسم'))}</b><div class="tiny muted">${esc(d.dept)} · ${esc(d.output === 'report' ? L3('Report in Word', 'تقرير في Word') : L3('Checklist / action', 'قائمة تحقق / إجراء'))}</div></div></div>
    <div class="tt-kpi"><div><span class="tiny muted">${esc(L3('Case SLA', 'مستوى خدمة الحالة'))}</span><b>${d.slaOn ? dd(tot) + `<small> ${esc(L3('days', 'أيام'))}</small>` : `<small>${esc(L3('No SLA', 'بلا'))}</small>`}</b></div><div><span class="tiny muted">${esc(L3('Steps', 'الخطوات'))}</span><b>${d.wf.length}</b></div><div><span class="tiny muted">${esc(L3('Fields', 'الحقول'))}</span><b>${d.fields.length}</b></div></div>
    ${d.slaOn && d.wf.length ? ttBar(d) + `<div class="tt-leg">${roles.map(r => `<span><i style="background:${ttRoleCol[r]}"></i>${esc(ttRoleL(r))}</span>`).join('')}</div>` : ''}
    <div class="tt-who"><span class="tiny muted">${esc(L3('Who is involved', 'المشاركون'))}</span><div>${roles.map(r => `<span class="tt-rc" style="--rc:${ttRoleCol[r]}">${esc(ttRoleL(r))}</span>`).join('') || '—'}</div></div>
    <div class="tt-val">${E.length || W.length ? [...E.map(x => `<button class="tt-vi err" data-tttab="${x.tab}">${ic('alert', 's')}<span>${esc(x.m)}</span></button>`), ...W.map(x => `<button class="tt-vi warn" data-tttab="${x.tab}">${ic('info', 's')}<span>${esc(x.m)}</span></button>`)].join('') : `<div class="tt-vi ok">${ic('ok', 's')}<span>${esc(L3('Ready to publish', 'جاهز للنشر'))}</span></div>`}</div>
    <p class="tiny muted" style="margin:10px 0 0">${esc(L3('Changes apply to new tasks only — tasks already running keep the workflow they started with.', 'تنطبق التغييرات على المهام الجديدة فقط — تحتفظ المهام الجارية بسير العمل الذي بدأت به.'))}</p></div>`;
}
function ttGeneral(d) {
  return `<div class="card tt-card"><div class="tt-g2"><div><label class="lbl req">${esc(L3('Name (English)', 'الاسم (بالإنجليزية)'))}</label><input class="in" data-ttf="en" maxlength="50" value="${esc(d.en)}" placeholder="e.g. Site Visit Note"></div><div><label class="lbl">${esc(L3('Name (Arabic)', 'الاسم (بالعربية)'))}</label><input class="in" dir="rtl" data-ttf="ar" maxlength="50" value="${esc(d.ar)}" placeholder="مثال: مذكرة زيارة ميدانية"></div></div>
    <div class="tt-g2"><div><label class="lbl req">${esc(L3('Short code', 'الرمز المختصر'))}</label><input class="in tt-codein" data-ttf="short" maxlength="6" value="${esc(d.short)}" placeholder="SVN"><div class="tiny muted" style="margin-top:4px">${esc(L3('Shown on task chips and in task IDs', 'يظهر على شارات المهام وفي معرّفاتها'))}</div></div><div><label class="lbl">${esc(L3('Department', 'الإدارة'))}</label><div class="sp-kind-fixed" style="margin:0">${ic('lock', 's')}${esc(d.dept)}<span class="muted">· ${esc(L3('only your department sees this type', 'لا يرى هذا النوع إلا إدارتك'))}</span></div></div></div>
    <div><label class="lbl">${esc(L3('Colour', 'اللون'))}</label><div class="sw-row">${SP_COLORS.map(c => `<button type="button" class="sw ${c === d.color ? 'on' : ''}" data-ttcol="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
    <div><label class="lbl">${esc(L3('Description', 'الوصف'))}</label><input class="in" data-ttf="desc" value="${esc(d.desc)}" placeholder="${esc(L3('When should people use this type?', 'متى يُستخدم هذا النوع؟'))}"></div>
    <div><label class="lbl req">${esc(L3('What does the task produce?', 'ما مخرج المهمة؟'))}</label><div class="sp-cards">${[['report', 'file', L3('A report', 'تقرير'), L3('Written in Word, reviewed in the workflow and published to the Library when approved.', 'يُكتب في Word ويُراجع ضمن سير العمل ويُنشر في المكتبة عند اعتماده.')], ['checklist', 'check', L3('A checklist / action', 'قائمة تحقق / إجراء'), L3('No document. Done when every workflow step is complete — e.g. a site visit or a data request.', 'بلا مستند. تكتمل بانتهاء كل خطوات سير العمل — مثل زيارة ميدانية أو طلب بيانات.')]].map(c => `<button type="button" class="sp-card ${d.output === c[0] ? 'on' : ''}" data-ttout="${c[0]}" role="radio" aria-checked="${d.output === c[0]}"><span class="sp-radio"></span><span class="sp-cic">${ic(c[1])}</span><b>${esc(c[2])}</b><span class="sp-cd">${esc(c[3])}</span></button>`).join('')}</div></div>
    <div><label class="lbl">${esc(L3('Default checklist', 'قائمة التحقق الافتراضية'))} <span class="tiny muted">${esc(L3('— copied into every new task of this type', '— تُنسخ في كل مهمة جديدة من هذا النوع'))}</span></label><div class="tt-cl">${d.checklist.map((c, i) => `<div class="pt-cli"><span class="psp-cb"></span><input class="in" data-ttcl="${i}" value="${esc(c)}" dir="auto"><button type="button" class="btn icon sm" data-ttclx="${i}" aria-label="Remove">${ic('x', 's')}</button></div>`).join('')}</div><div class="pt-cladd"><input class="in" id="ttcladd" dir="auto" placeholder="${esc(L3('Add an item, press Enter', 'أضف بنداً ثم Enter'))}"><button type="button" class="btn sm" data-ttcladd="1">${ic('plus', 's')}${esc(L3('Add', 'إضافة'))}</button></div></div></div>`;
}
function ttFields(d) {
  return `<div class="card tt-card"><div class="banner info" style="margin:0">${ic('info')}<span class="t tiny">${esc(L3('Every task already has title, description, client, requester, priority, due date, tags and checklist. Add only what is specific to this type.', 'كل مهمة تحتوي مسبقاً على العنوان والوصف والعميل ومقدّم الطلب والأولوية والاستحقاق والوسوم وقائمة التحقق. أضف فقط ما يخص هذا النوع.'))}</span></div>
    ${d.fields.length ? `<div class="tt-fl">${d.fields.map((f, i) => `<div class="tt-frow"><div class="tt-fmv"><button class="btn icon sm" data-ttfmv="${i}:-1" ${i ? '' : 'disabled'} aria-label="Up">${ic('down', 's')}</button><button class="btn icon sm" data-ttfmv="${i}:1" ${i < d.fields.length - 1 ? '' : 'disabled'} aria-label="Down">${ic('down', 's')}</button></div>
      <div class="tt-fmain"><div class="tt-g3"><input class="in" data-ttfl="${i}:en" value="${esc(f.en)}" placeholder="${esc(L3('Label (English)', 'العنوان بالإنجليزية'))}"><input class="in" dir="rtl" data-ttfl="${i}:ar" value="${esc(f.ar || '')}" placeholder="${esc(L3('Label (Arabic)', 'العنوان بالعربية'))}"><select class="in" data-ttfk="${i}">${TT_FK.map(k => `<option value="${k[0]}" ${f.kind === k[0] ? 'selected' : ''}>${esc(isAr() ? k[2] : k[1])}</option>`).join('')}</select></div>
      ${f.kind === 'select' ? `<input class="in" data-ttfl="${i}:opts" value="${esc(f.opts || '')}" placeholder="${esc(L3('Options, comma-separated — e.g. GASTAT, MODON, Internal', 'الخيارات مفصولة بفواصل'))}">` : ''}</div>
      <label class="tt-req"><input type="checkbox" data-ttfr="${i}" ${f.req ? 'checked' : ''}>${esc(L3('Required', 'مطلوب'))}</label><button class="btn icon sm" data-ttfx="${i}" aria-label="Remove">${ic('x', 's')}</button></div>`).join('')}</div>`
      : emptyState({ icon: 'table', orbit: ['plus', 'cal', 'check'], title: L3('No extra fields', 'لا حقول إضافية'), text: L3('That’s fine for most types. Add a field when people must capture something specific — a site location, a visit date, a data source.', 'هذا مناسب لمعظم الأنواع. أضف حقلاً عندما يلزم تسجيل شيء محدد — موقع أو تاريخ زيارة أو مصدر بيانات.'), size: 'sm' })}
    <div class="tt-fadd"><span class="tiny muted">${esc(L3('Add a field:', 'إضافة حقل:'))}</span>${TT_FK.map(k => `<button class="btn sm" data-ttfadd="${k[0]}">${ic('plus', 's')}${esc(isAr() ? k[2] : k[1])}</button>`).join('')}</div></div>`;
}
function ttNode(s, i, d) {
  const K = TT_KIND[s.kind], works = d.wf.slice(0, i).map((w, j) => [w, j]).filter(([w]) => w.kind === 'work');
  return `<div class="tt-node" style="--kc:${K.col};--rc:${ttRoleCol[s.role]}" data-ttnode="${i}">
    <div class="tt-nh"><span class="tt-drag" draggable="true" data-ttmove="${i}" title="${esc(L3('Drag to reorder', 'اسحب لإعادة الترتيب'))}">⋮⋮</span><span class="tt-nk">${ic(K.icon, 's')}${esc(isAr() ? K.ar : K.en)}</span><span class="tt-nn">${i + 1}</span><span class="grow"></span>
      <button class="btn icon sm" data-ttmv="${i}:-1" ${i ? '' : 'disabled'} aria-label="${esc(L3('Move up', 'لأعلى'))}" title="${esc(L3('Move up', 'لأعلى'))}">${ic('down', 's')}</button><button class="btn icon sm tt-dn" data-ttmv="${i}:1" ${i < d.wf.length - 1 ? '' : 'disabled'} aria-label="${esc(L3('Move down', 'لأسفل'))}" title="${esc(L3('Move down', 'لأسفل'))}">${ic('down', 's')}</button><button class="btn icon sm" data-ttdel="${i}" aria-label="${esc(L3('Remove step', 'حذف الخطوة'))}" title="${esc(L3('Remove step', 'حذف الخطوة'))}">${ic('x', 's')}</button></div>
    <div class="tt-nb">${s.kind === 'assign' ? '' : `<div class="tt-g2"><input class="in" data-tts="${i}:en" value="${esc(s.en)}" placeholder="${esc(L3('Step name (English)', 'اسم الخطوة بالإنجليزية'))}"><input class="in" dir="rtl" data-tts="${i}:ar" value="${esc(s.ar || '')}" placeholder="${esc(L3('Step name (Arabic)', 'اسم الخطوة بالعربية'))}"></div>`}
      <div class="tt-nrow"><label>${esc(s.kind === 'assign' ? L3('Who assigns', 'من يُسند') : s.kind === 'work' ? L3('Done by', 'ينفذها') : L3('Who', 'من'))}<select class="in" data-ttrole="${i}">${K.roles.map(r => `<option value="${r}" ${s.role === r ? 'selected' : ''}>${esc(s.kind === 'assign' ? ttAssignL(r) : ttRoleL(r))}</option>`).join('')}</select></label>
        ${d.slaOn ? `<label class="tt-days">${esc(L3('SLA', 'المدة'))}<span class="tt-dw"><input class="in" type="number" min="0.5" max="60" step="0.5" data-ttd="${i}" value="${dd(+s.days || 0)}"><small>${esc(L3('days', 'أيام'))}</small></span></label>` : ''}
        ${K.ret ? `<label class="tt-ret"><input type="checkbox" data-ttret="${i}" ${s.ret ? 'checked' : ''}>${esc(L3('Can send back', 'يمكنه الإعادة'))}</label>${s.ret ? `<label>${esc(L3('to', 'إلى'))}<select class="in" data-ttback="${i}">${works.length ? works.map(([w, j]) => `<option value="${w.id}" ${s.back === w.id || (!s.back && j === works[works.length - 1][1]) ? 'selected' : ''}>${j + 1}. ${esc(ttStepL(w))}</option>`).join('') : `<option>${esc(L3('no earlier work step', 'لا خطوة عمل سابقة'))}</option>`}</select></label>` : ''}` : ''}</div></div></div>`;
}
function ttWorkflow(d) {
  const drop = i => `<div class="tt-drop" data-ttdrop="${i}"><button class="tt-plus" data-ttins="${i}" aria-label="${esc(L3('Add a step here', 'أضف خطوة هنا'))}" title="${esc(L3('Add a step here', 'أضف خطوة هنا'))}">${ic('plus', 's')}</button></div>`;
  return `<div class="card tt-card tt-wfc">
    <div class="tt-slat"><label class="tt-sw"><input type="checkbox" data-ttsla="1" ${d.slaOn ? 'checked' : ''}><span class="tt-swt"></span></label><div class="grow"><b>${esc(L3('SLA applies', 'يطبَّق مستوى الخدمة'))}</b><div class="tiny muted">${esc(d.slaOn ? L3('Each step has a number of days. The case SLA is the sum, and tasks show due dates, at-risk and overdue.', 'لكل خطوة عدد أيام. مستوى خدمة الحالة هو مجموعها، وتظهر للمهام تواريخ الاستحقاق والتأخر.') : L3('No clock — tasks have a target date only and never show as overdue. Good for informal or internal requests.', 'بلا عدّاد — للمهام تاريخ مستهدف فقط ولا تظهر متأخرة. مناسب للطلبات الداخلية.'))}</div></div>${d.slaOn ? `<label class="tt-days">${esc(L3('Rework allowance', 'مهلة التعديل'))}<span class="tt-dw"><input class="in" type="number" min="0" max="10" step="0.5" data-ttrw="1" value="${dd(d.rework)}"><small>${esc(L3('days', 'أيام'))}</small></span></label><div class="tt-tot"><span class="tiny muted">${esc(L3('Case SLA', 'مستوى خدمة الحالة'))}</span><b>${dd(ttSum(d))}</b><span class="tiny muted">${esc(L3('days', 'أيام'))}</span></div>` : ''}</div>
    <div class="tt-tpl"><span class="tiny muted">${esc(L3('Start from:', 'ابدأ من:'))}</span>${TT_TPLL.map(x => `<button class="tt-tb" data-tttpl="${x[0]}"><b>${esc(isAr() ? x[2] : x[1])}</b><span>${esc(isAr() ? x[4] : x[3])}</span></button>`).join('')}</div>
    <div class="tt-canvas"><aside class="tt-pal"><div class="tt-palh">${esc(L3('Blocks', 'الكتل'))}</div><p class="tiny muted">${esc(L3('Drag a block onto the flow, or click to add it at the end.', 'اسحب كتلة إلى المسار أو انقر لإضافتها في النهاية.'))}</p>${Object.entries(TT_KIND).map(([k, K]) => `<button class="tt-blk" draggable="true" data-ttkind="${k}" style="--kc:${K.col}"><span class="tt-bi">${ic(K.icon, 's')}</span><span><b>${esc(isAr() ? K.ar : K.en)}</b><span class="tiny muted">${esc(isAr() ? K.dar : K.den)}</span></span></button>`).join('')}
      <div class="tt-palh" style="margin-top:14px">${esc(L3('Lanes', 'المسارات'))}</div>${Object.keys(TT_ROLE).map(r => `<div class="tt-lane"><i style="background:${ttRoleCol[r]}"></i>${esc(ttRoleL(r))}</div>`).join('')}</aside>
      <div class="tt-flowc"><div class="tt-term">${ic('inbox', 's')}${esc(L3('Task created — from Tamkeen+ or New task', 'إنشاء المهمة — من تمكين+ أو مهمة جديدة'))}</div>
        ${d.wf.map((s, i) => drop(i) + ttNode(s, i, d)).join('')}${drop(d.wf.length)}
        ${!d.wf.length ? `<div class="tt-emptyf">${esc(L3('Drag blocks here to build the workflow', 'اسحب الكتل هنا لبناء سير العمل'))}</div>` : ''}
        <div class="tt-term end">${ic('ok', 's')}${esc(d.output === 'report' ? L3('Approved — report published to the Library', 'معتمد — يُنشر التقرير في المكتبة') : L3('Completed — task closed', 'مكتملة — تُغلق المهمة'))}</div></div></div></div>`;
}
function ttPage() {
  if (!ttCanDesign() || !S.tt) return dashPage();
  const T = S.tt, d = T.d, ex = T.key && ttDef(T.key), { E } = ttCheck(d), cnt = tab => E.filter(x => x.tab === tab).length;
  const tabs = [['general', 'gear', L3('General', 'عام')], ['fields', 'table', L3('Fields', 'الحقول'), d.fields.length], ['workflow', 'zap', L3('Workflow & SLA', 'سير العمل ومستوى الخدمة'), d.wf.length]];
  const back = T.from ? L3('Back to space', 'العودة للمساحة') : L3('Back', 'رجوع');
  return `<div class="page tt">
    <div class="ptitle"><div class="row" style="gap:12px;align-items:flex-start"><button class="btn icon" data-ttback0="1" aria-label="${esc(back)}" title="${esc(back)}">${ic(isAr() ? 'right' : 'left')}</button><div><h1>${esc(ex ? L3('Edit task type', 'تعديل نوع المهمة') : L3('Design a task type', 'تصميم نوع مهمة'))}</h1><p>${esc(L3('Set it up yourself — fields, workflow and SLA. No IT needed.', 'أعدّه بنفسك — الحقول وسير العمل ومستوى الخدمة. دون الحاجة لتقنية المعلومات.'))}${ex ? ` <span class="tiny muted">· v${ex.ver || 1}</span>` : ''}</p></div></div>
      <div class="row" style="gap:8px"><button class="btn" data-ttback0="1">${esc(t('Cancel'))}</button><button class="btn pri" data-ttpub="1">${ic('check')}${esc(ex ? L3('Save changes', 'حفظ التغييرات') : T.from ? L3('Publish & add to space', 'نشر وإضافة للمساحة') : L3('Publish type', 'نشر النوع'))}</button></div></div>
    <div class="tt-tabs">${tabs.map((x, i) => `<button class="${T.tab === x[0] ? 'on' : ''}" data-tttab="${x[0]}"><span class="tt-tn">${i + 1}</span>${ic(x[1], 's')}${esc(x[2])}${x[3] ? `<span class="n">${x[3]}</span>` : ''}${T.showErr && cnt(x[0]) ? `<span class="tt-te">${cnt(x[0])}</span>` : ''}</button>`).join('')}</div>
    <div class="tt-grid"><div class="tt-main">${T.tab === 'fields' ? ttFields(d) : T.tab === 'workflow' ? ttWorkflow(d) : ttGeneral(d)}
      <div class="tt-nav">${T.tab !== 'general' ? `<button class="btn" data-tttab="${T.tab === 'workflow' ? 'fields' : 'general'}">${ic(isAr() ? 'right' : 'left', 's')}${esc(L3('Previous', 'السابق'))}</button>` : '<span></span>'}${T.tab !== 'workflow' ? `<button class="btn pri" data-tttab="${T.tab === 'general' ? 'fields' : 'workflow'}">${esc(L3('Next', 'التالي'))}${ic(isAr() ? 'left' : 'right', 's')}</button>` : `<button class="btn pri" data-ttpub="1">${ic('check')}${esc(ex ? L3('Save changes', 'حفظ التغييرات') : L3('Publish', 'نشر'))}</button>`}</div></div>
      <aside class="tt-aside" id="ttaside">${ttAside()}</aside></div></div>`;
}
const ttSync = () => { const a = $('#ttaside'); if (a) a.innerHTML = ttAside(); const tot = $('.tt-tot b'); if (tot) tot.textContent = dd(ttSum(S.tt.d)); };
function ttLeave() { const T = S.tt; S.tt = null; if (T && T.from) { S.f.space = T.from; S.f.type = 'all'; go('tasks'); } else go(slaAdmin() ? 'settings-types' : 'tasks'); }
function ttPublish() {
  const T = S.tt, d = T.d, { E } = ttCheck(d);
  if (E.length) { T.showErr = true; T.tab = E[0].tab; render(); toast(L3('Fix the highlighted items first', 'صحّح البنود المظللة أولاً'), 'alert'); return; }
  d.short = d.short.toUpperCase(); d.checklist = d.checklist.filter(c => c.trim());
  d.wf.forEach(s => { if (s.kind === 'assign') { const n = ttDefName('assign', s.role); s.en = n[0]; s.ar = n[1]; } if ((s.kind === 'review' || s.kind === 'approve') && s.ret && !s.back) { const w = d.wf.slice(0, d.wf.indexOf(s)).filter(x => x.kind === 'work').pop(); s.back = w ? w.id : null; } });
  const ex = T.key && ttDef(T.key), n = nowISO();
  if (ex) { Object.assign(ex, d, { ver: (ex.ver || 1) + 1, at: n, upd: S.me }); ttReg(ex); }
  else { d.key = 'c_' + d.short.toLowerCase() + Date.now().toString(36).slice(-3); Object.assign(d, { by: S.me, at: n, ver: 1 }); S.ctypes.push(d); ttReg(d); if (T.from) { const sp = S.spaces.find(s => s.id === T.from); if (sp && !sp.types.includes(d.key)) { sp.types.push(d.key); spSave(); } } }
  S.ttLog.unshift({ at: n, by: S.me, key: d.key, what: ex ? 'updated' : 'created', ver: ex ? ex.ver : 1 }); LS.set('ttlog', S.ttLog.slice(0, 50)); ttSave(); S.slaDraft = null;
  const name = isAr() ? d.ar || d.en : d.en; ttLeave(); setTimeout(() => toast((ex ? L3('Saved: ', 'حُفظ: ') : L3('Published: ', 'نُشر: ')) + name + (ex ? '' : L3(' — ready for new tasks', ' — جاهز للمهام الجديدة'))), 60);
}

/* ---------- Settings → Task types & workflows ---------- */
function ttListPage() {
  if (!slaAdmin()) return dashPage();
  const cs = S.ctypes.filter(c => c.dept === me().dept), std = Object.keys(TYPES).filter(k => !TYPES[k].custom && (TYPES[k].dept === me().dept || TYPES[k].dept === 'ANY')).length;
  const used = k => TASKS.filter(x => x.type === k).length;
  return `<div class="page tt-list">${subbar([[t('Settings'), 'settings'], [L3('Task types & workflows', 'أنواع المهام وسير العمل')]], 'settings')}
    <div class="ptitle"><div><h1>${esc(L3('Task types & workflows', 'أنواع المهام وسير العمل'))}</h1><p>${esc(L3(`Custom types for ${me().dept}. Standard types (${std}) keep the SIDF workflow and are timed in “SLA by stage”.`, `الأنواع المخصصة لإدارة ${me().dept}. الأنواع القياسية (${std}) تتبع سير عمل الصندوق وتُضبط في «مستوى الخدمة حسب المرحلة».`))}</p></div><button class="btn pri" data-ttnew="1">${ic('plus')}${esc(L3('Design a task type', 'تصميم نوع مهمة'))}</button></div>
    ${cs.length ? `<div class="tt-cards">${cs.map(c => `<div class="card tt-tc ${c.retired ? 'ret' : ''}" style="--tc:${c.color}"><div class="tt-tch"><span class="tt-code">${esc(c.short)}</span><div class="grow"><b>${esc(isAr() ? c.ar || c.en : c.en)}</b><div class="tiny muted">${esc(c.desc || '')}</div></div>${c.retired ? `<span class="tt-rt">${esc(L3('Retired', 'موقوف'))}</span>` : ''}</div>
      <div class="tt-flow">${c.wf.map(s => ttNodeMini(s)).join(ic(isAr() ? 'left' : 'right', 's'))}</div>
      <div class="tt-tcm"><span>${ic('clock', 's')}${c.slaOn ? dd(ttSum(c)) + ' ' + esc(L3('days SLA', 'أيام')) : esc(L3('No SLA', 'بلا مستوى خدمة'))}</span><span>${ic(c.output === 'report' ? 'file' : 'check', 's')}${esc(c.output === 'report' ? L3('Report', 'تقرير') : L3('Checklist', 'قائمة تحقق'))}</span><span>${ic('table', 's')}${c.fields.length} ${esc(L3('fields', 'حقول'))}</span><span>${ic('tasks', 's')}${used(c.key)} ${esc(L3('tasks', 'مهام'))}</span></div>
      <div class="tt-tcf">${av(c.upd || c.by, 'sm')}<span class="tiny muted grow">${esc(nm(c.upd || c.by))} · v${c.ver || 1} · ${fdt(c.at)}</span><button class="btn sm" data-ttret0="${c.key}">${esc(c.retired ? L3('Reactivate', 'إعادة تفعيل') : L3('Retire', 'إيقاف'))}</button><button class="btn sm" data-ttdup="${c.key}">${esc(L3('Duplicate', 'نسخ'))}</button><button class="btn sm pri" data-ttedit="${c.key}">${ic('gear', 's')}${esc(L3('Edit', 'تعديل'))}</button></div></div>`).join('')}</div>`
      : `<div class="card">${emptyState({ icon: 'zap', orbit: ['userplus', 'file', 'eye', 'check', 'clock'], title: L3('No custom task types yet', 'لا أنواع مهام مخصصة بعد'), text: L3('Design a type for work that doesn’t fit the standard reports — a site visit, a data request, an internal review. Pick the fields, draw the workflow, set the SLA.', 'صمّم نوعاً لعمل لا يناسب التقارير القياسية — زيارة ميدانية أو طلب بيانات أو مراجعة داخلية. اختر الحقول وارسم سير العمل وحدد مستوى الخدمة.'), ctas: [{ label: L3('Design a task type', 'تصميم نوع مهمة'), icon: 'plus', kind: 'pri', attrs: 'data-ttnew="1"' }] })}</div>`}
    <p class="note">${esc(L3('Retired types stay on existing tasks but can’t be picked for new ones.', 'تبقى الأنواع الموقوفة على المهام الحالية ولا يمكن اختيارها لمهام جديدة.'))}</p></div>`;
}

/* ---------- designer events ---------- */
document.addEventListener('input', e => {
  if (!S.tt || route().name !== 'tasktype') return;
  const el = e.target, d = S.tt.d, ds = el.dataset;
  if (ds.ttf) { d[ds.ttf] = ds.ttf === 'short' ? el.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase() : el.value; if (ds.ttf === 'short') el.value = d.short; }
  else if (ds.ttcl != null) d.checklist[+ds.ttcl] = el.value;
  else if (ds.ttfl) { const [i, k] = ds.ttfl.split(':'); d.fields[+i][k] = el.value; }
  else if (ds.tts) { const [i, k] = ds.tts.split(':'); d.wf[+i][k] = el.value; }
  else if (ds.ttd != null) d.wf[+ds.ttd].days = +el.value;
  else if (ds.ttrw) d.rework = +el.value;
  else return;
  ttSync();
});
document.addEventListener('change', e => {
  if (!S.tt || route().name !== 'tasktype') return;
  const el = e.target, d = S.tt.d, ds = el.dataset;
  if (ds.ttfk != null) d.fields[+ds.ttfk].kind = el.value;
  else if (ds.ttfr != null) { d.fields[+ds.ttfr].req = el.checked; ttSync(); return; }
  else if (ds.ttrole != null) { const s = d.wf[+ds.ttrole], n0 = ttDefName(s.kind, s.role); s.role = el.value; if (s.en === n0[0]) { const n = ttDefName(s.kind, s.role); s.en = n[0]; s.ar = n[1]; } }
  else if (ds.ttret != null) d.wf[+ds.ttret].ret = el.checked;
  else if (ds.ttback != null) { d.wf[+ds.ttback].back = el.value; ttSync(); return; }
  else if (ds.ttsla) d.slaOn = el.checked;
  else return;
  render();
});
document.addEventListener('keydown', e => { if (e.target.id === 'ttcladd' && e.key === 'Enter') { e.preventDefault(); const v = e.target.value.trim(); if (v) { S.tt.d.checklist.push(v); render(); setTimeout(() => { const q = $('#ttcladd'); q && q.focus(); }, 0); } } });
function ttInsPop(anchor, at) {
  const p = pop(anchor, `<div class="al-pop"><div class="al-h">${esc(L3('Add a step', 'إضافة خطوة'))}</div>${Object.entries(TT_KIND).map(([k, K]) => `<button class="al-row" data-ttpk="${k}" style="--kc:${K.col}"><span class="tt-bi">${ic(K.icon, 's')}</span><span class="grow"><b>${esc(isAr() ? K.ar : K.en)}</b><span class="tiny muted" style="display:block">${esc(isAr() ? K.dar : K.den)}</span></span></button>`).join('')}</div>`, 280);
  p.addEventListener('click', e => { const b = e.target.closest('[data-ttpk]'); if (!b) return; e.stopPropagation(); closePop(); ttAddStep(b.dataset.ttpk, at); });
}
function ttAddStep(kind, at) {
  const d = S.tt.d, K = TT_KIND[kind], hasTl = d.wf.slice(0, at).some(s => s.kind === 'assign' && s.role === 'tl'), hasDm = d.wf.slice(0, at).some(s => s.kind === 'assign' && s.role === 'dm');
  const role = kind === 'assign' ? (hasDm || hasTl ? 'tl' : 'dm') : kind === 'work' ? (hasTl ? 'officer' : 'tl') : K.roles[0];
  const s = ttStep(kind, role, kind === 'work' ? 2 : 1); if (s.ret) { const w = d.wf.slice(0, at).filter(x => x.kind === 'work').pop(); s.back = w ? w.id : null; }
  d.wf.splice(at, 0, s); S.tt.flash = s.id; render(); setTimeout(() => { const n = $(`[data-ttnode="${at}"]`); if (n) { n.classList.add('flash'); n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); const f = n.querySelector('input'); f && f.focus(); } }, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tttab],[data-ttback0],[data-ttpub],[data-ttcol],[data-ttout],[data-ttclx],[data-ttcladd],[data-ttfadd],[data-ttfx],[data-ttfmv],[data-ttmv],[data-ttdel],[data-ttins],[data-ttkind],[data-tttpl],[data-ttnew],[data-ttedit],[data-ttdup],[data-ttret0]'); if (!b) return;
  const ds = b.dataset;
  if (ds.ttnew) { ttOpen(null, null); return; }
  if (ds.ttedit) { ttOpen(ds.ttedit, null); return; }
  if (ds.ttdup) { const c = ttDef(ds.ttdup); ttOpen(null, null); S.tt.d = { ...JSON.parse(JSON.stringify(c)), key: '', en: c.en + ' (copy)', ar: c.ar ? c.ar + ' (نسخة)' : '', short: '', wf: ttClone(c.wf), retired: false }; S.tt.d.wf.forEach((s, i) => { if (s.back) { const j = c.wf.findIndex(x => x.id === s.back); s.back = j >= 0 ? S.tt.d.wf[j].id : null; } }); render(); return; }
  if (ds.ttret0) { const c = ttDef(ds.ttret0); c.retired = !c.retired; ttReg(c); ttSave(); render(); toast(c.retired ? L3('Retired — not offered for new tasks', 'أُوقف — لن يظهر للمهام الجديدة') : L3('Reactivated', 'أُعيد تفعيله')); return; }
  if (!S.tt || route().name !== 'tasktype') return;
  const d = S.tt.d;
  if (ds.tttab) { S.tt.tab = ds.tttab; render(); $('.main') && ($('.main').scrollTop = 0); return; }
  if (ds.ttback0) { ttLeave(); return; }
  if (ds.ttpub) { ttPublish(); return; }
  if (ds.ttcol) { d.color = ds.ttcol; render(); return; }
  if (ds.ttout) { d.output = ds.ttout; render(); return; }
  if (ds.ttclx != null) { d.checklist.splice(+ds.ttclx, 1); render(); return; }
  if (ds.ttcladd) { const v = $('#ttcladd').value.trim(); if (v) { d.checklist.push(v); render(); } return; }
  if (ds.ttfadd) { d.fields.push({ id: ttUid('f'), en: '', ar: '', kind: ds.ttfadd, req: false, opts: '' }); render(); setTimeout(() => { const l = $$('[data-ttfl$=":en"]').pop(); l && l.focus(); }, 0); return; }
  if (ds.ttfx != null) { d.fields.splice(+ds.ttfx, 1); render(); return; }
  if (ds.ttfmv) { const [i, k] = ds.ttfmv.split(':').map(Number), j = i + k; [d.fields[i], d.fields[j]] = [d.fields[j], d.fields[i]]; render(); return; }
  if (ds.ttmv) { const [i, k] = ds.ttmv.split(':').map(Number), j = i + k; [d.wf[i], d.wf[j]] = [d.wf[j], d.wf[i]]; render(); return; }
  if (ds.ttdel != null) { const gone = d.wf.splice(+ds.ttdel, 1)[0], i = +ds.ttdel; d.wf.forEach(s => { if (s.back === gone.id) s.back = null; }); render(); toast(L3('Step removed', 'حُذفت الخطوة'), 'check'); const tw = $('.toast-w .toast:last-child'); if (tw) { const u = document.createElement('button'); u.className = 'toast-undo'; u.textContent = L3('Undo', 'تراجع'); u.onclick = () => { S.tt && S.tt.d.wf.splice(i, 0, gone); render(); }; tw.appendChild(u); } return; }
  if (ds.ttins != null) { e.stopPropagation(); ttInsPop(b, +ds.ttins); return; }
  if (ds.ttkind) { ttAddStep(ds.ttkind, d.wf.length); return; }
  if (ds.tttpl) { const prev = d.wf; d.wf = ttClone(TT_TPL[ds.tttpl]); d.wf.forEach(s => { if (s.ret) { const w = d.wf.slice(0, d.wf.indexOf(s)).filter(x => x.kind === 'work').pop(); s.back = w ? w.id : null; } }); render(); if (prev.length) { toast(L3('Workflow replaced', 'استُبدل سير العمل')); const tw = $('.toast-w .toast:last-child'); if (tw) { const u = document.createElement('button'); u.className = 'toast-undo'; u.textContent = L3('Undo', 'تراجع'); u.onclick = () => { if (S.tt) { S.tt.d.wf = prev; render(); } }; tw.appendChild(u); } } return; }
});
/* drag & drop: palette blocks and step reordering */
document.addEventListener('dragstart', e => {
  const k = e.target.closest && e.target.closest('[data-ttkind],[data-ttmove]'); if (!k) return;
  e.dataTransfer.setData('text/plain', k.dataset.ttkind ? 'k:' + k.dataset.ttkind : 'm:' + k.dataset.ttmove); e.dataTransfer.effectAllowed = 'copyMove';
  document.body.classList.add('tt-dragging'); if (k.dataset.ttmove != null) k.closest('.tt-node').classList.add('drag');
});
document.addEventListener('dragend', () => { document.body.classList.remove('tt-dragging'); $$('.tt-node.drag').forEach(x => x.classList.remove('drag')); $$('.tt-drop.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-ttdrop]'); if (!z) return; e.preventDefault(); $$('.tt-drop.over').forEach(x => x !== z && x.classList.remove('over')); z.classList.add('over'); });
document.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('[data-ttdrop]'); if (!z || !S.tt) return; e.preventDefault(); document.body.classList.remove('tt-dragging');
  const v = e.dataTransfer.getData('text/plain'), at = +z.dataset.ttdrop, d = S.tt.d;
  if (v.startsWith('k:')) ttAddStep(v.slice(2), at);
  else if (v.startsWith('m:')) { const i = +v.slice(2); if (i === at || i + 1 === at) return render(); const s = d.wf.splice(i, 1)[0]; d.wf.splice(at > i ? at - 1 : at, 0, s); render(); }
});
