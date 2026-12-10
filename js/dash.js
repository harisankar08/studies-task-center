/* ---------- Dashboard v2 ----------
   1. My priorities: labelled columns + stage hover card (also used by the Task Center list)
   2. Colour-coded summary cards
   3. Open tasks by stage: name, bar, count; View all → Task Center board
   4. Team workload: full names
   5. Activity: officers see their own; TL / DM / Director toggle "Mine" ↔ team / division / department */

/* ---------- stage hover card ---------- */
const DST_WHO = tk => [null, tk.dm, tk.tl || tk.tlPlanned, tk.officer, tk.tl || tk.tlPlanned, tk.dm, dirOf(tk.dept), null];
function dStages(tk) {
  if (tk.wf) {
    const appr = tk.status === 'approved';
    return tk.wf.map((s, i) => ({ n: ttStepL(s), who: ttWho(tk, s.role), role: ttRoleL(s.role), st: appr || i < tk.wi ? 'd' : i === tk.wi ? 'c' : '', at: tk.wfAt && tk.wfAt[i] && tk.wfAt[i].out }));
  }
  const W = DST_WHO(tk), appr = tk.status === 'approved';
  return steps(tk).filter(x => !x.skip).map(x => { const i = x.i; return { n: isAr() ? x.ar : x.en, who: i === 0 ? null : W[i], st: appr || i < tk.stage ? 'd' : i === tk.stage ? 'c' : '', at: i === 0 ? tk.received : tk.stepDates[i + 1] || (i === 7 && appr && tk.stepDates[7]) }; });
}
function dStageNow(tk) { const L = dStages(tk), c = L.findIndex(s => s.st === 'c'); return { L, n: L.length, c: tk.status === 'approved' ? L.length : c + 1 }; }
stepMini = function (tk) {
  const { n, c } = dStageNow(tk);
  return `<div class="row stg-mini" style="gap:6px" data-stg="${tk.id}" tabindex="0" aria-label="${esc(L3('Stage ', 'المرحلة ') + c + '/' + n)}"><div class="bar" style="flex:1;max-width:64px"><i style="width:${Math.round(c / n * 100)}%;background:${tk.status === 'returned' ? 'var(--err)' : tk.status === 'onhold' ? 'var(--warn)' : 'var(--g500)'}"></i></div><span class="tiny muted nowrap">${c}/${n}</span></div>`;
};
function stgPopHtml(tk) {
  const { L, n, c } = dStageNow(tk), o = owner(tk), x = typeof stageDue === 'function' ? stageDue(tk) : null, cur = L[c - 1];
  return `<div class="stp-h"><span class="stp-n">${c}<small>/${n}</small></span><div class="grow"><div class="tiny muted">${esc(tk.status === 'approved' ? L3('Completed', 'مكتملة') : L3('Current stage', 'المرحلة الحالية'))}</div><b>${esc(cur ? cur.n : '—')}</b></div>${pill(tk)}</div>
    ${tk.status !== 'approved' ? `<div class="stp-m"><div><span>${esc(L3('With', 'لدى'))}</span><b class="row" style="gap:6px">${o ? av(o, 'sm') + esc(nm(o)) : '—'}</b></div><div><span>${esc(L3('Stage due', 'استحقاق المرحلة'))}</span><b>${x ? fdate(x.due.toISOString()) + ' ' + stageChip(tk) : tk.noSla ? esc(L3('No SLA', 'بلا مستوى خدمة')) : '—'}</b></div><div><span>${esc(L3('Case due', 'استحقاق الحالة'))}</span><b>${fdate(tk.due)} ${slaChip(tk)}</b></div>${tk.returned ? `<div><span>${esc(L3('Returned', 'أعيدت'))}</span><b>${tk.returned}×</b></div>` : ''}</div>` : ''}
    <ol class="stp-l">${L.map((s, i) => `<li class="${s.st}"><span class="stp-d">${s.st === 'd' ? ic('check', 's') : i + 1}</span><span class="grow ell">${esc(s.n)}</span><span class="tiny muted ell">${s.who ? esc(nm(s.who)) : ''}</span><span class="tiny muted nowrap">${s.st === 'd' && s.at ? fdate(s.at) : s.st === 'c' ? esc(L3('now', 'الآن')) : ''}</span></li>`).join('')}</ol>`;
}
(() => {
  let pop = null, tmr = null;
  const hide = () => { clearTimeout(tmr); if (pop) { pop.remove(); pop = null; } };
  const show = el => {
    const tk = byId(el.dataset.stg); if (!tk) return; hide();
    pop = document.createElement('div'); pop.className = 'stg-pop'; pop.setAttribute('role', 'tooltip'); pop.innerHTML = stgPopHtml(tk); document.body.appendChild(pop);
    const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    let left = isAr() ? r.left : r.right - w; left = Math.max(8, Math.min(innerWidth - w - 8, left));
    let top = r.bottom + 8; if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 8);
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
  };
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-stg]'); if (!el) return; clearTimeout(tmr); tmr = setTimeout(() => show(el), 180); });
  document.addEventListener('mouseout', e => { const el = e.target.closest && e.target.closest('[data-stg]'); if (el && !el.contains(e.relatedTarget)) { clearTimeout(tmr); tmr = setTimeout(hide, 80); } });
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-stg]'); if (el) show(el); });
  document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('[data-stg]')) hide(); });
  document.addEventListener('scroll', hide, true); document.addEventListener('click', hide, true);
})();

/* ---------- activity feed ---------- */
function dActScope() {
  const r = role();
  if (r === 'officer') return null;
  return r === 'tl' ? L3('My team', 'فريقي') : r === 'dm' ? L3('My division', 'قسمي') : L3('Department', 'الإدارة');
}
function dActs(mode) {
  const r = role(), dept = me().dept;
  let src;
  if (mode === 'me' || r === 'officer') src = TASKS.filter(x => x.dept === dept).flatMap(x => x.activity.filter(a => a.by === S.me).map(a => ({ ...a, tk: x })));
  else if (r === 'tl') { const team = new Set(Object.keys(PEOPLE).filter(id => PEOPLE[id].team === S.me).concat(S.me)); src = TASKS.filter(x => (x.tl || x.tlPlanned) === S.me).flatMap(x => x.activity.map(a => ({ ...a, tk: x }))).filter(a => team.has(a.by) || a.by === 'system'); }
  else src = TASKS.filter(x => x.dept === dept).flatMap(x => x.activity.map(a => ({ ...a, tk: x })));
  return src.sort((a, b) => a.at < b.at ? 1 : -1);
}
function dActCard() {
  const r = role(), sc = dActScope(), mode = r === 'officer' ? 'me' : (S.actMode || 'me'), A = dActs(mode), max = S.actMore ? 20 : 5;
  const who = a => a.by === S.me ? L3('You', 'أنت') : nm(a.by);
  return `<div class="card"><div class="card-h"><h2>${esc(mode === 'me' ? L3('My recent activity', 'نشاطي الأخير') : L3('Recent activity — ', 'آخر النشاطات — ') + sc)}</h2>${sc ? `<div class="seg sm">${[['me', L3('Mine', 'نشاطي')], ['team', sc]].map(o => `<button data-actmode="${o[0]}" class="${mode === o[0] ? 'on' : ''}">${esc(o[1])}</button>`).join('')}</div>` : ''}</div>
    <div class="card-b act-l">${A.slice(0, max).map(a => `<button class="act-i" data-dgo="${a.tk.id}">${av(a.by, 'sm')}<span class="grow"><span class="act-t"><b>${esc(who(a))}</b> ${esc(a.text)}</span><span class="tiny muted">${esc(a.tk.id)} · ${esc(cn(a.tk))} · ${rel(a.at)}</span></span></button>`).join('')
      || emptyState({ icon: 'clock', orbit: ['tasks', 'msg', 'check'], title: mode === 'me' ? L3('No activity from you yet', 'لا نشاط منك بعد') : L3('No team activity yet', 'لا نشاط للفريق بعد'), text: mode === 'me' ? L3('Assignments, submissions, approvals and comments you make will show here.', 'ستظهر هنا الإسنادات والتسليمات والاعتمادات والتعليقات التي تقوم بها.') : L3('Actions taken by your team will show here.', 'ستظهر هنا الإجراءات التي يتخذها فريقك.'), size: 'sm' })}
      ${A.length > 5 ? `<button class="btn ghost sm act-more" data-actmore="1">${esc(S.actMore ? L3('Show less', 'عرض أقل') : L3('Show more', 'عرض المزيد') + '')}</button>` : ''}</div></div>`;
}

/* ---------- stage pipeline with drill-down ---------- */
function dPipe(open) {
  const rows = STEPS.slice(1, 7).map((s, i) => ({ i: i + 1, n: isAr() ? s.ar : s.en, L: open.filter(x => x.stage === i + 1) })).filter(x => x.i !== 6 || x.L.length);
  const max = Math.max(1, ...rows.map(x => x.L.length));
  return `<div class="card"><div class="card-h"><h2>${esc(role() === 'officer' ? L3('My open tasks by stage', 'مهامي المفتوحة حسب المرحلة') : L3('Open tasks by stage', 'المهام المفتوحة حسب المرحلة'))}</h2><button class="btn ghost sm" data-dstall="1">${esc(t('View all'))}</button></div><div class="card-b">${rows.map(R => `<div class="hbar"><span>${esc(R.n)}</span><span class="tr"><i style="width:${Math.round(R.L.length / max * 100)}%;background:${R.L.some(x => slaOf(x).c === 'late') ? 'var(--err)' : R.L.some(x => slaOf(x).c === 'risk') ? 'var(--warn)' : 'var(--g500)'}"></i></span><b class="num" style="text-align:end">${R.L.length}</b></div>`).join('')}</div></div>`;
}

/* ---------- priorities table ---------- */
function dPrio(top) {
  const hd = `<div class="pr-r hd"><span>${esc(L3('Task', 'المهمة'))}</span><span>${esc(L3('With', 'لدى'))}</span><span>${esc(L3('Due', 'الاستحقاق'))}</span><span>${esc(L3('SLA', 'مستوى الخدمة'))}</span><span>${esc(L3('Priority', 'الأولوية'))}</span><span title="${esc(L3('Stage reached / total stages — hover for details', 'المرحلة الحالية / عدد المراحل — مرّر للتفاصيل'))}">${esc(L3('Stage', 'المرحلة'))}</span></div>`;
  return `<div class="pr-w"><div class="pr-t">${hd}${top.map(x => { const o = owner(x) || x.officer; return `<div class="pr-r" data-dgo="${x.id}" role="button" tabindex="0">
    <span class="pr-task">${tchip(x)}<span class="ell"><b class="ell">${esc(ttl(x))}</b><small>${esc(x.id)} · ${esc(stageName(x))}</small></span></span>
    <span class="row ell" style="gap:6px">${o ? av(o, 'sm') + `<span class="tiny ell">${esc(o === S.me ? L3('You', 'أنت') : nm(o))}</span>` : '—'}</span>
    <span class="tiny nowrap">${fdate(x.due)}</span><span>${slaChip(x)}</span><span>${prio(x.priority)}</span><span>${stepMini(x)}</span></div>`; }).join('')}</div></div>`;
}

/* ---------- page ---------- */
dashPage = function () {
  const r = role(), L = scope(), open = L.filter(x => x.status !== 'approved'), mineA = TASKS.filter(x => owner(x) === S.me), due3 = open.filter(x => { const s = slaOf(x); return s.c !== 'pause' && s.c !== 'none' && s.d <= 3; }), risk = open.filter(x => ['risk', 'late'].includes(slaOf(x).c));
  const appr = L.filter(x => x.status === 'approved'), met = appr.length ? Math.round(appr.filter(x => slaOf(x).l === 'Met' || slaOf(x).l === 'ضمن المدة').length / appr.length * 100) : 88;
  const h = new Date().getHours(), greet = t(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'), first = nm(S.me).replace('Dr. ', '').replace('د. ', '').split(' ')[0];
  const top = (mineA.length ? mineA : open).slice().sort((a, b) => urg(a) - urg(b));
  const brief = top.slice(0, 3).map((x, i) => `<div class="brief-row" data-id="${x.id}"><span class="bn">${i + 1}</span><span class="grow"><span class="row" style="gap:8px"><b>${esc(cn(x))}</b>${tchip(x)}</span><div class="tiny muted">${esc(x.id)} · ${esc(nextAction(x).replace(/^./, c => c.toUpperCase()))}</div></span>${slaChip(x)}</div>`).join('');
  const late = risk.filter(x => slaOf(x).c === 'late').length;
  const K = [
    ['open', 'blue', 'tasks', open.length, t('Open tasks'), r === 'officer' ? L3('assigned to you', 'مسندة إليك') : L3('in your scope', 'في نطاقك')],
    ['due', 'amber', 'clock', due3.length, t('Due in 3 days'), L3('including today', 'تشمل اليوم')],
    ['risk', 'red', 'alert', risk.length, t('At risk / breached'), late + L3(' overdue', ' متأخرة')],
    ['mine', 'purple', 'inbox', mineA.length, t('Awaiting my action'), L3('you hold the next step', 'أنت المسؤول الآن')],
    ['sla', met >= 90 ? 'green' : 'amber', 'ok', met + '%', t('SLA met (30 days)'), L3('target 90%', 'المستهدف 90%')],
  ];
  const wl = r === 'officer' ? '' : `<div class="card"><div class="card-h"><h2>${esc(r === 'tl' ? L3('My team workload', 'عبء فريقي') : L3('Team workload', 'عبء الفريق'))}</h2><button class="btn ghost sm" data-go="team">${esc(t('View all'))}</button></div><div class="card-b">${Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'officer' && PEOPLE[id].dept === me().dept && (r !== 'tl' || PEOPLE[id].team === S.me)).map(id => { const w = wlPerson(id, 'officer'); return `<div class="hbar dwl"><span class="row ell" style="gap:8px">${av(id, 'sm')}<span class="ell" title="${esc(nm(id))}">${esc(nm(id))}</span></span><span class="tr"><i style="width:${Math.min(100, w.pct * 100)}%;background:${w.pct >= 1 ? 'var(--err)' : w.pct >= .8 ? 'var(--warn)' : 'var(--g500)'}"></i></span><b style="text-align:end">${Math.round(w.load * 100) / 100}/${w.cap}</b></div>`; }).join('')}</div></div>`;
  return `<div class="page"><div class="ptitle"><div><h1>${esc(greet)}${isAr() ? '،' : ','} ${esc(first)}</h1><p>${new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())} · ${esc(hijri(new Date()))}</p></div><div class="row"><button class="btn" data-go="tasks">${ic('tasks')}${esc(t('Task Center'))}</button>${r === 'dm' || r === 'director' ? `<button class="btn pri" data-newtask>${ic('plus')}${esc(t('New task'))}</button>` : ''}</div></div>
    <div class="ai-card" style="margin-bottom:16px"><div class="row between wrap" style="margin-bottom:10px"><div class="row">${SPARK(22)}<b class="ai-text" style="font-size:15px">${isAr() ? 'موجزك اليومي' : 'Your daily brief'}</b></div><div class="row"><button class="btn sm ai" data-plan>${SPARK(12)}${r === 'officer' ? (isAr() ? 'خطط يومي' : 'Plan my day') : (isAr() ? 'اقترح إعادة توزيع' : 'Suggest rebalancing')}</button>${top[0] && canAct(top[0]) && top[0].stage >= 3 && !top[0].noReport ? `<button class="btn sm word" data-go="word-${top[0].id}"><b>W</b>${isAr() ? 'ابدأ الأولى في Word' : 'Start the first in Word'}</button>` : ''}</div></div><div class="col" style="gap:6px">${brief || `<div class="tiny">${isAr() ? 'لا شيء عاجل اليوم.' : 'Nothing urgent today.'}</div>`}</div></div>
    <div class="kpis">${K.map(k => `<button class="kpi k-${k[1]} ${k[0] === 'risk' && k[3] ? 'hot' : ''}" data-kpi="${k[0]}"><div class="k-top"><div class="v">${k[3]}</div><span class="k-ic">${ic(k[2], 's')}</span></div><div class="l">${esc(k[4])}</div>${k[0] === 'risk' && late ? `<div class="s">${esc(k[5])}</div>` : ''}</button>`).join('')}</div>
    <div class="grid2" style="margin-top:16px"><div class="col" style="gap:16px">
      <div class="card"><div class="card-h"><h2>${esc(t('My priorities'))}</h2><span class="grow"></span><button class="btn ghost sm" data-kpi="${mineA.length ? 'mine' : 'open'}">${esc(t('View all'))}</button></div>${top.length ? dPrio(top.slice(0, 6)) : `<div class="card-b">${emptyState({ icon: 'check', orbit: ['tasks', 'clock', 'flag', 'users', 'msg'], title: L3('You’re all caught up', 'لا مهام بانتظارك'), text: L3('Nothing needs your action right now. New assignments, returned reports and approvals will appear here, ordered by SLA risk.', 'لا شيء يحتاج إجراءك الآن. ستظهر هنا المهام الجديدة والتقارير المعادة والاعتمادات مرتبة حسب خطر مستوى الخدمة.'), ctas: [{ label: L3('Open Task Center', 'فتح مركز المهام'), icon: 'tasks', kind: 'pri', attrs: 'data-go="tasks"' }], size: 'sm' })}</div>`}</div>
      ${r === 'dm' || r === 'director' ? `<div class="card"><div class="card-h"><h2>${isAr() ? 'الالتزام بمستوى الخدمة — آخر 12 أسبوعاً' : 'SLA attainment — last 12 weeks'}</h2><span class="tiny muted">${isAr() ? 'المستهدف 90%' : 'target 90%'}</span></div><div class="card-b"><div class="chart"><svg data-chart="sla" aria-label="SLA trend"></svg></div></div></div>` : ''}
    </div><div class="col" style="gap:16px">${dPipe(open)}${wl}${dActCard()}</div></div></div>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-dgo],[data-dstall],[data-actmode],[data-actmore]'); if (!b) return;
  const d = b.dataset;
  if (d.dgo) { go('task-' + d.dgo); return; }
  if (d.dstall) { goFilter({}, role() === 'officer'); S.view = 'board'; render(); return; }
  if (d.actmode) { S.actMode = d.actmode; S.actMore = false; render(); return; }
  if (d.actmore) { S.actMore = !S.actMore; render(); return; }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('pr-r') && e.target.dataset.dgo) { e.preventDefault(); go('task-' + e.target.dataset.dgo); } });
