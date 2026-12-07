/* ---------- Task Center → Workload (TL, DM, Director only) ----------
   Per person: what they are working on, when each task was allocated, when it is due, how much of the time is used,
   SLA state, capacity and free-from date. DM / Director can switch between officers and team leads. */
function wlPerson(id, lvl) {
  const P = PEOPLE[id], cap = P.cap || (lvl === 'tl' ? 14 : 5);
  const mine = TASKS.filter(x => !x.archived && x.status !== 'approved' && (lvl === 'tl' ? (x.tl || x.tlPlanned) === id && x.stage >= 2 : x.officer === id && x.stage >= 3));
  const full = mine.filter(x => lvl === 'tl' ? x.stage === 2 || x.stage === 4 : x.stage === 3), light = mine.filter(x => !full.includes(x));
  const load = full.length + light.length * .25, pct = load / cap;
  const lv = P.leave, now = Date.now();
  const leaveSoon = lv && lv[0] <= 14 && lv[1] >= 0;
  const free = full.length ? new Date(Math.max(...full.map(x => (wlDue(x) || new Date(x.due)).getTime()))) : new Date(now);
  const st = leaveSoon && lv[0] <= 0 ? ['On leave', 'في إجازة', 'warn'] : pct >= 1 ? ['Over capacity', 'فوق السعة', 'err'] : pct >= .8 ? ['Busy', 'مشغول', 'warn'] : ['Available', 'متاح', 'ok'];
  return { id, P, cap, full, light, load, pct, lv, leaveSoon, free, st };
}
const wlAlloc = (x, lvl) => new Date(lvl === 'tl' ? (x.stage === 4 ? x.stepDates[3] : x.stepDates[1]) || x.received : x.stepDates[2] || x.received);
const wlDue = x => { const s = typeof stageDue === 'function' ? stageDue(x) : null; return s ? s.due : null; };
function wlRow(x, lvl, light) {
  const a = wlAlloc(x, lvl), sd = wlDue(x) || new Date(x.due), s = slaOf(x);
  const span = Math.max(1, (sd - a) / DAY), used = Math.max(0, (Date.now() - a) / DAY), frac = Math.min(1, used / span);
  const col = x.status === 'onhold' ? 'var(--n400)' : frac >= 1 ? 'var(--err)' : frac >= .75 ? 'var(--warn)' : 'var(--g500)';
  const ago = Math.floor((Date.now() - a) / DAY);
  return `<div class="wl2-r ${light ? 'light' : ''}" data-id="${x.id}" role="button" tabindex="0">
    <div class="wl2-t">${tchip(x)}<div class="ell"><b>${x.id}</b> <span class="muted">${esc(cn(x))}</span><div class="tiny muted ell">${esc(ttl(x))}</div></div></div>
    <div>${pill(x)}</div>
    <div class="tiny"><b>${fdate(a.toISOString())}</b><div class="muted">${esc(ago <= 0 ? L3('today', 'اليوم') : isAr() ? 'قبل ' + arDays(ago) : ago + 'd ago')}</div></div>
    <div class="tiny"><b>${fdate(sd.toISOString())}</b><div class="muted">${esc(L3('case', 'الحالة'))} ${fdate(x.due)}</div></div>
    <div class="wl2-tu"><div class="wl2-bar"><i style="width:${Math.round(frac * 100)}%;background:${col}"></i></div><span class="tiny muted">${esc(isAr() ? `${Math.min(Math.round(used), Math.round(span))} من ${Math.round(span)} أيام` : `${Math.min(Math.round(used), Math.round(span))} of ${Math.round(span)} day${Math.round(span) === 1 ? '' : 's'}`)}</span></div>
    <div><span class="sla ${s.c}">${esc(s.l)}</span></div></div>`;
}
wlView = function () {
  const lvl = role() === 'tl' ? 'officer' : (S.wlLvl || 'officer');
  const ids = Object.keys(PEOPLE).filter(id => PEOPLE[id].dept === me().dept && PEOPLE[id].role === (lvl === 'tl' ? 'tl' : 'officer') && (role() !== 'tl' || PEOPLE[id].team === S.me));
  const W = ids.map(id => wlPerson(id, lvl)).sort((a, b) => b.pct - a.pct);
  const capU = W.reduce((a, w) => a + w.load, 0) / Math.max(1, W.reduce((a, w) => a + w.cap, 0));
  const cnt = k => W.filter(w => w.st[0] === k).length, lvN = W.filter(w => w.leaveSoon).length;
  const head = `<div class="wl2-head"><div class="wl2-tiles">
      <div class="wl2-tile"><b>${Math.round(capU * 100)}%</b><span>${esc(L3('Team capacity used', 'سعة الفريق المستخدمة'))}</span></div>
      <div class="wl2-tile ok"><b>${cnt('Available')}</b><span>${esc(L3('Available', 'متاح'))}</span></div>
      <div class="wl2-tile warn"><b>${cnt('Busy')}</b><span>${esc(L3('Busy', 'مشغول'))}</span></div>
      <div class="wl2-tile err"><b>${cnt('Over capacity')}</b><span>${esc(L3('Over capacity', 'فوق السعة'))}</span></div>
      <div class="wl2-tile"><b>${lvN}</b><span>${esc(L3('Leave in next 14 days', 'إجازة خلال 14 يوماً'))}</span></div></div>
    <div class="row" style="gap:8px">${role() === 'tl' ? '' : `<div class="seg sm">${[['officer', L3('Officers', 'الأخصائيون')], ['tl', L3('Team Leads', 'قادة الفرق')]].map(o => `<button data-wllvl="${o[0]}" class="${lvl === o[0] ? 'on' : ''}">${esc(o[1])}</button>`).join('')}</div>`}<button type="button" class="wl-link" data-wlhelp="${lvl}"><span class="wl-q i">?</span>${esc(L3('How is workload calculated?', 'كيف يُحسب العبء؟'))}</button></div></div>`;
  const cols = `<div class="wl2-r hd"><div>${esc(L3('Task', 'المهمة'))}</div><div>${esc(L3('Stage', 'المرحلة'))}</div><div>${esc(L3('Allocated', 'أُسندت'))}</div><div>${esc(L3('Due (stage)', 'الاستحقاق (المرحلة)'))}</div><div>${esc(L3('Time used', 'الوقت المستخدم'))}</div><div>${esc(L3('Case SLA', 'مستوى خدمة الحالة'))}</div></div>`;
  const card = w => `<div class="card wl2-p"><div class="wl2-ph">${av(w.id, 'lg')}<div class="grow"><div class="row" style="gap:8px;flex-wrap:wrap"><b>${esc(nm(w.id))}</b><span class="as-st ${w.st[2]}">${esc(isAr() ? w.st[1] : w.st[0])}</span>${w.leaveSoon ? `<span class="wl2-lv">${ic('cal', 's')}${esc(L3('Leave', 'إجازة'))} ${fdate(new Date(Date.now() + w.lv[0] * DAY).toISOString())} – ${fdate(new Date(Date.now() + w.lv[1] * DAY).toISOString())}</span>` : ''}</div><div class="tiny muted">${esc(ptitle(w.id))}${w.P.skills ? ' · ' + esc(w.P.skills.join(', ')) : ''}</div><div style="margin-top:6px">${workSummary({ active: [...w.full, ...w.light] }, lvl)}</div></div>
      <div class="wl2-cap"><div class="row between tiny"><span><b>${String(Math.round(w.load * 100) / 100)}</b> / ${w.cap}${w.light.length ? ` <span class="muted">· ${w.light.length} ${esc(L3(lvl === 'tl' ? 'with team' : 'in review', lvl === 'tl' ? 'لدى الفريق' : 'قيد المراجعة'))}</span>` : ''}</span><b>${Math.round(w.pct * 100)}%</b></div><div class="bk-cap"><i style="width:${Math.min(100, w.pct * 100)}%;background:${w.pct >= 1 ? 'var(--err)' : w.pct >= .8 ? 'var(--warn)' : 'var(--g500)'}"></i></div><div class="tiny muted" style="margin-top:6px">${esc(L3('Free from', 'متاح من'))} <b style="color:var(--n800)">${(w.free - Date.now()) / DAY < .5 ? esc(L3('now', 'الآن')) : fdate(w.free.toISOString())}</b></div></div></div>
    ${w.full.length || w.light.length ? `<div class="wl2-tbl">${cols}${w.full.sort((a, b) => (wlDue(a) || new Date(a.due)) - (wlDue(b) || new Date(b.due))).map(x => wlRow(x, lvl)).join('')}${w.light.length ? `<div class="wl2-sep">${esc(lvl === 'tl' ? L3('With officers or the DM — counts as ¼', 'لدى الأخصائيين أو مدير القسم — تُحسب بالربع') : L3('Waiting for review — counts as ¼', 'بانتظار المراجعة — تُحسب بالربع'))}</div>${w.light.map(x => wlRow(x, lvl, 1)).join('')}` : ''}</div>` : `<div class="tiny muted" style="padding:14px 18px">${esc(L3('No active tasks — free to take new work.', 'لا مهام نشطة — متاح لعمل جديد.'))}</div>`}</div>`;
  return head + (W.length ? W.map(card).join('') : `<div class="card">${emptyState({ icon: 'users', orbit: ['tasks', 'clock', 'chart'], title: L3('No team members', 'لا أعضاء في الفريق'), text: L3('Workload appears here once people are assigned to your team.', 'يظهر العبء هنا عند إسناد أشخاص إلى فريقك.'), ctas: [{ label: L3('Open Team & workload', 'الفريق والعبء'), attrs: 'data-go="team"', kind: 'pri' }] })}</div>`);
};
document.addEventListener('click', e => { const b = e.target.closest('[data-wllvl]'); if (!b) return; S.wlLvl = b.dataset.wllvl; render(); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('wl2-r') && e.target.dataset.id) { e.preventDefault(); go('task-' + e.target.dataset.id); } });
