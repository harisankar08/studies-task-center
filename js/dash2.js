/* Dashboard v3 — persona layouts: focus hero, priorities, workload & team statistics with drill-downs */
const DV_COL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const dvTypes = dept => Object.keys(TYPES).filter(k => TYPES[k].dept === dept || TYPES[k].dept === 'ANY').slice(0, 8);
const dvCol = (dept, k) => DV_COL[Math.max(0, dvTypes(dept).indexOf(k))];
const dvTy = k => isAr() ? TYPES[k].ar : TYPES[k].short;
const dvTyL = k => isAr() ? TYPES[k].ar : TYPES[k].en;

const DV_PR = { critical: 0, high: 1, medium: 2, low: 3 };
function dvSort(a, b) { const sa = slaOf(a), sb = slaOf(b), ka = sa.c === 'pause' || sa.c === 'none' ? 999 : sa.d, kb = sb.c === 'pause' || sb.c === 'none' ? 999 : sb.d; return ka - kb || (DV_PR[a.priority] ?? 9) - (DV_PR[b.priority] ?? 9); }
const dvScope = () => role() === 'tl' ? scope().filter(x => (x.tl || x.tlPlanned) === S.me) : scope();
/* ---------- recently opened (tasks, Word drafts, library reports) ---------- */
const RC_KEY = () => 'recent.' + S.me;
function rcList() {
  let L = LS.get(RC_KEY(), null);
  if (!L) {
    const mineT = TASKS.filter(x => x.officer === S.me || owner(x) === S.me || (x.tl || x.tlPlanned) === S.me || x.dm === S.me).sort((a, b) => urg(a) - urg(b)).slice(0, 4), now = Date.now();
    L = mineT.map((x, i) => ({ k: 'task', id: x.id, at: now - (i * 5 + 1) * 36e5 }));
    const w = mineT.find(x => x.version && !x.noReport); if (w) L.splice(1, 0, { k: 'word', id: w.id, at: now - 2 * 36e5 });
    const lb = LIB.find(x => x.sector === CLIENTS[(mineT[0] || TASKS[0]).client].sector) || LIB[0]; if (lb) L.push({ k: 'lib', id: lb.id, at: now - 26 * 36e5 });
    LS.set(RC_KEY(), L);
  }
  return L.filter(r => r.k === 'lib' ? LIB.some(x => x.id === r.id) : byId(r.id));
}
function rcPush(k, id) { const L = rcList().filter(r => !(r.k === k && r.id === id)); L.unshift({ k, id, at: Date.now() }); LS.set(RC_KEY(), L.slice(0, 12)); }
const _renderD3 = render;
render = function () { try { const r = route(); if (S.me && ['task', 'word', 'lib'].includes(r.name) && r.id) rcPush(r.name, r.id); } catch (e) { } return _renderD3.apply(this, arguments); };

/* ---------- focus hero ---------- */
function dvFocusData() {
  const r = role(), mine = TASKS.filter(x => !x.archived && owner(x) === S.me && x.status !== 'approved').sort(dvSort);
  const pool = r === 'officer' ? TASKS.filter(x => !x.archived && (x.officer === S.me || owner(x) === S.me)) : dvScope();
  const due = pool.filter(x => x.status !== 'approved').map(x => ({ x, s: slaOf(x) })).filter(o => o.s.c !== 'pause' && o.s.c !== 'none' && o.s.d <= 3).sort((a, b) => a.s.d - b.s.d).map(o => o.x);
  const rc = rcList(), rAt = id => (rc.find(r => r.id === id) || {}).at || 0;
  const cont = TASKS.filter(x => !x.archived && owner(x) === S.me && x.status !== 'approved' && ((x.stage === 3 && x.progress > 0) || x.stage >= 4)).sort((a, b) => rAt(b.id) - rAt(a.id) || b.progress - a.progress);
  return { mine, due, cont, rc };
}
function dvRowT(x, right, sub) {
  return `<button class="fx-r" data-dgo="${x.id}"><span class="fx-m"><b class="ell">${esc(ttl(x))}</b><small class="ell">${esc(sub)}</small></span>${right}</button>`;
}
const dvDueTxt = x => { const s = slaOf(x); return `<span class="fx-due ${s.c}">${esc(s.l)}</span>`; };
/* focus: one component — list on the left, a green summary panel on the right that follows the selected tab */
const DV_ILL = {
  act: `<svg viewBox="0 0 140 110" aria-hidden="true"><path d="M18 64h30l8 14h28l8-14h30v28a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 64l14-30h76l14 30" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><rect x="44" y="14" width="52" height="46" rx="5" fill="#fff" fill-opacity=".92"/><path d="M53 27h34M53 36h26M53 45h30" stroke="#699843" stroke-width="3" stroke-linecap="round"/><circle cx="104" cy="22" r="13" fill="#F2B544"/><path d="M98 22.5l4 4 8-8.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  due: `<svg viewBox="0 0 140 110" aria-hidden="true"><rect x="22" y="20" width="76" height="74" rx="9" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="2.2"/><path d="M22 40h76" stroke="#fff" stroke-width="2.2"/><path d="M40 12v14M80 12v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/><g fill="#fff" fill-opacity=".85"><rect x="33" y="50" width="11" height="9" rx="2"/><rect x="54" y="50" width="11" height="9" rx="2"/><rect x="33" y="68" width="11" height="9" rx="2"/></g><rect x="75" y="50" width="11" height="9" rx="2" fill="#F2B544"/><circle cx="102" cy="74" r="22" fill="#fff"/><path d="M102 62v13l8 5" fill="none" stroke="#699843" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  cont: `<svg viewBox="0 0 140 110" aria-hidden="true"><path d="M30 12h50l20 20v62a5 5 0 0 1-5 5H30a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5z" fill="#fff" fill-opacity=".92"/><path d="M80 12v20h20" fill="none" stroke="#C9DCBD" stroke-width="2"/><path d="M38 44h46M38 54h40M38 64h30" stroke="#699843" stroke-width="3" stroke-linecap="round"/><rect x="38" y="78" width="46" height="6" rx="3" fill="#DCE9D2"/><rect x="38" y="78" width="30" height="6" rx="3" fill="#699843"/><path d="M96 86l26-26 8 8-26 26-11 3z" fill="#F2B544" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`,
  rec: `<svg viewBox="0 0 140 110" aria-hidden="true"><rect x="34" y="26" width="70" height="52" rx="8" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="2.2" transform="rotate(-8 69 52)"/><rect x="30" y="34" width="70" height="52" rx="8" fill="#fff" fill-opacity=".92"/><path d="M42 50h38M42 60h30M42 70h20" stroke="#699843" stroke-width="3" stroke-linecap="round"/><circle cx="104" cy="78" r="18" fill="#F2B544"/><path d="M104 69v9l6 4" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};
function dvHero() {
  const D = dvFocusData(), tab = S.fxTab || (D.mine.length ? 'act' : D.due.length ? 'due' : D.cont.length ? 'cont' : 'rec');
  const tabs = [['act', L3('Needs action', 'بانتظاري'), D.mine.length], ['due', L3('Due soon', 'يستحق قريباً'), D.due.length], ['cont', L3('Continue', 'تابع'), D.cont.length], ['rec', L3('Recent', 'الأخيرة'), 0]];
  const emp = (ic0, t0) => `<div class="fx-empty"><span class="fx-ei">${ic(ic0)}</span><span>${esc(t0)}</span></div>`;
  const L = {
    act: D.mine.slice(0, 4).map(x => dvRowT(x, dvDueTxt(x), x.id + ' · ' + nextAction(x).replace(/^./, c => c.toUpperCase()))).join('') || emp('check', L3('Nothing is waiting on you right now.', 'لا شيء بانتظارك الآن.')),
    due: D.due.slice(0, 4).map(x => { const o = owner(x); return dvRowT(x, dvDueTxt(x), x.id + (o ? ' · ' + (o === S.me ? L3('With you', 'لديك') : nm(o)) : '')); }).join('') || emp('clock', L3('Nothing is due in the next 3 days.', 'لا شيء يستحق خلال 3 أيام.')),
    cont: D.cont.slice(0, 4).map(x => { const rev = x.stage >= 4, w = canAct(x) && !x.noReport && x.version; return `<div class="fx-r" data-fxgo="${x.id}" role="button" tabindex="0"><span class="fx-m"><b class="ell">${esc(ttl(x))}</b><small class="ell">${esc(rev ? L3('Review in progress', 'المراجعة جارية') : L3('Drafting', 'قيد الصياغة'))}${x.version ? ' · ' + x.version : ''}</small></span>${rev ? '' : `<span class="fx-pg"><i style="width:${x.progress}%"></i></span><span class="fx-pn">${x.progress}%</span>`}${w ? `<button class="btn sm" data-go="word-${x.id}">${esc(L3('Resume', 'متابعة'))}</button>` : ''}</div>`; }).join('') || emp('play', L3('No work in progress to resume.', 'لا يوجد عمل جارٍ للمتابعة.')),
    rec: D.rc.slice(0, 4).map(r => {
      const when = `<span class="fx-when">${rel(new Date(r.at).toISOString())}</span>`;
      if (r.k === 'lib') { const x = LIB.find(l => l.id === r.id); return `<button class="fx-r" data-libp="${x.id}"><span class="fx-fi">${ic('lib', 's')}</span><span class="fx-m"><b class="ell">${esc(x.title)}</b><small class="ell">${esc(L3('Library', 'المكتبة'))} · ${x.year}</small></span>${when}</button>`; }
      const x = byId(r.id); if (r.k === 'word') return `<button class="fx-r" data-go="word-${x.id}"><span class="fx-fi w">W</span><span class="fx-m"><b class="ell">${esc(TYPES[x.type].short)}_${esc(CLIENTS[x.client].en.split(' ')[0])}_${x.version || 'v0.1'}.docx</b><small class="ell">${esc(L3('Report draft', 'مسودة التقرير'))} · ${esc(x.id)}</small></span>${when}</button>`;
      return `<button class="fx-r" data-dgo="${x.id}"><span class="fx-fi">${ic('file', 's')}</span><span class="fx-m"><b class="ell">${esc(ttl(x))}</b><small class="ell">${esc(x.id)} · ${esc(stageName(x))}</small></span>${when}</button>`;
    }).join('') || emp('clock', L3('Tasks, drafts and reports you open will show here.', 'ستظهر هنا المهام والمسودات والتقارير التي تفتحها.'))
  };
  const sl = x => slaOf(x), ov = a => a.filter(x => sl(x).c === 'late').length, soon = a => a.filter(x => sl(x).c !== 'late' && sl(x).c !== 'pause' && sl(x).d <= 3).length;
  const arrow = ic(isAr() ? 'left' : 'right', 's'), plural = (n, one, many, ar) => isAr() ? ar : (n === 1 ? one : many);
  const P = {
    act: { n: D.mine.length, l: plural(D.mine.length, 'task needs you', 'tasks need you', 'بانتظار إجرائك'), sub: [ov(D.mine) ? `${ov(D.mine)} ${L3('overdue', 'متأخرة')}` : '', soon(D.mine) ? `${soon(D.mine)} ${L3('due within 3 days', 'تستحق خلال 3 أيام')}` : ''].filter(Boolean).join(' · ') || L3('Nothing overdue', 'لا شيء متأخر'), cta: D.mine[0] ? `<button class="fx3-go" data-dgo="${D.mine[0].id}">${esc(L3('Start with ', 'ابدأ بـ ') + D.mine[0].id)}${arrow}</button>` : '' },
    due: { n: D.due.length, l: L3('due soon', 'تستحق قريباً'), sub: `${ov(D.due)} ${L3('overdue', 'متأخرة')} · ${D.due.length - ov(D.due)} ${L3('within 3 days', 'خلال 3 أيام')}`, cta: D.due.length ? `<button class="fx3-go" data-kpi="due">${esc(L3('See all in Task Center', 'عرض الكل في مركز المهام'))}${arrow}</button>` : '' },
    cont: { n: D.cont.length, l: L3('in progress to resume', 'قيد التنفيذ للمتابعة'), sub: L3('Pick up your drafts and reviews where you left them', 'تابع مسوداتك ومراجعاتك من حيث توقفت'), cta: D.cont[0] && canAct(D.cont[0]) && D.cont[0].version ? `<button class="fx3-go" data-go="word-${D.cont[0].id}">${esc(L3('Resume ', 'تابع ') + D.cont[0].id)}${arrow}</button>` : '' },
    rec: { n: D.rc.length, l: L3('recently opened', 'فُتحت مؤخراً'), sub: L3('Tasks, drafts and reports you opened lately', 'المهام والمسودات والتقارير التي فتحتها مؤخراً'), cta: '' }
  };
  return `<section class="card fx3" data-fx="${tab}"><div class="fx3-pat"></div>
    <div class="fx3-r"><div class="fx3-hex"></div>${tabs.map(x => { const p = P[x[0]]; return `<div class="fx3-s ${tab === x[0] ? 'on' : ''}" data-fxs="${x[0]}"><span class="fx2-chip"><i></i>${esc(L3('Today', 'اليوم'))}</span><div class="fx3-ill">${DV_ILL[x[0]]}</div><h2 class="fx3-h"><b>${p.n}</b> ${esc(p.l)}</h2><p class="fx3-sub">${esc(p.sub)}</p>${p.cta}</div>`; }).join('')}</div>
    <div class="fx3-l"><div class="fx2-lh"><h2>${esc(L3('Your focus', 'تركيزك'))}</h2><div class="seg sm" role="tablist">${tabs.map(x => `<button role="tab" aria-selected="${tab === x[0]}" class="${tab === x[0] ? 'on' : ''}" data-fxtab="${x[0]}">${esc(x[1])}${x[2] ? `<span class="fx-n">${x[2]}</span>` : ''}</button>`).join('')}</div></div>
    <div class="fx3-panes">${tabs.map(x => `<div class="fx-list fx3-p ${tab === x[0] ? 'on' : ''}" data-fxp="${x[0]}" role="tabpanel">${L[x[0]]}</div>`).join('')}</div></div></section>`;
}
function dvPrio(top) {
  return `<div class="dp">${`<div class="dp-r hd"><span>${esc(L3('Task', 'المهمة'))}</span><span>${esc(L3('With', 'لدى'))}</span><span>${esc(L3('Due', 'الاستحقاق'))}</span><span>${esc(L3('Status', 'الحالة'))}</span></div>`}${top.map(x => { const o = owner(x) || x.officer; return `<button class="dp-r" data-dgo="${x.id}"><span class="fx-m"><b class="ell">${esc(ttl(x))}</b><small class="ell">${esc(x.id)} · ${esc(stageName(x))}</small></span><span class="dp-w">${o ? av(o, 'sm') + `<span class="ell">${esc(o === S.me ? L3('You', 'أنت') : nm(o))}</span>` : '—'}</span><span class="dp-d">${fdate(x.due)}</span>${dvDueTxt(x)}</button>`; }).join('')}</div>`;
}

/* ---------- workload: horizontal stacked bars by task type, drill-down ---------- */
const dvOfficers = (dept, tl) => Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'officer' && PEOPLE[id].dept === dept && (!tl || PEOPLE[id].team === tl));
const dvTLs = dept => Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'tl' && PEOPLE[id].dept === dept);
const dvDiv = id => { const m = (PEOPLE[id].title || '').match(/Div\.\s*(\d)/); return m ? +m[1] : 9; };
const dvUnitL = id => isAr() ? `القسم ${dvDiv(id)}` : `Division ${dvDiv(id)}`;
function dvOpen(f) { const st = S.wlSt || 'prog'; return TASKS.filter(x => !x.archived && x.status !== 'approved' && f(x) && (st === 'prog' ? x.stage === 3 : x.stage >= 2 && x.stage <= 6)); }
function dvSegs(dept, L) { const T = dvTypes(dept); return T.map(k => [k, L.filter(x => x.type === k).length]).filter(s => s[1]); }
function dvBar(dept, L, max) {
  const segs = dvSegs(dept, L);
  return `<span class="wb-tr">${segs.map(s => `<i style="flex:0 0 ${s[1] / max * 100}%;background:${dvCol(dept, s[0])}" data-tip="${esc(dvTyL(s[0]))}: ${s[1]}"></i>`).join('')}</span>`;
}
function dvTaskList(L) {
  return `<div class="wb-tasks">${L.sort((a, b) => urg(a) - urg(b)).map(x => `<button class="wb-t" data-dgo="${x.id}">${tchip(x)}<span class="fx-m"><b class="ell">${esc(cn(x))}</b><small class="ell">${esc(x.id)} · ${esc(stageName(x))}</small></span><span class="tiny muted nowrap">${esc(L3('due ', 'يستحق '))}${fdate(x.due)}</span>${slaChip(x)}</button>`).join('') || `<div class="tiny muted" style="padding:8px 4px">${esc(L3('No tasks in this view.', 'لا مهام في هذا العرض.'))}</div>`}</div>`;
}
function dvWorkload(o) {
  /* o: { key, title, sub, dept, items: [{ id, label, sub, avatar, tasks, children? }], ctl } */
  const max = Math.max(1, ...o.items.map(i => i.tasks.length)), open = S.wlOpen2 || (S.wlOpen2 = {}), types = [...new Set(o.items.flatMap(i => i.tasks.map(x => x.type)))];
  const row = (it, lvl) => { const k = o.key + ':' + it.id, on = !!open[k];
    return `<div class="wb-row lv${lvl} ${on ? 'on' : ''}"><button class="wb-h" data-wbx="${k}" aria-expanded="${on}"><span class="wb-chev">${ic(isAr() ? 'left' : 'right', 's')}</span><span class="wb-who">${it.avatar ? av(it.avatar, 'sm') : `<span class="wb-unit">${esc(String(it.badge || ''))}</span>`}<span class="ell"><b class="ell">${esc(it.label)}</b>${it.sub ? `<small class="ell">${esc(it.sub)}</small>` : ''}</span></span>${dvBar(o.dept, it.tasks, max)}<b class="wb-n">${it.tasks.length}</b></button>
      ${on ? `<div class="wb-d">${it.children ? it.children.map(c => row(c, lvl + 1)).join('') : dvTaskList(it.tasks)}</div>` : ''}</div>`; };
  const st = S.wlSt || 'prog';
  return `<section class="card wb" id="wb-${o.key}"><div class="card-h"><div><h2>${esc(o.title)}</h2><p class="cl-cap">${esc(o.sub)}</p></div><div class="row" style="gap:8px">${o.ctl || ''}<div class="seg sm">${[['prog', L3('In progress', 'قيد التنفيذ')], ['open', L3('All open', 'كل المفتوحة')]].map(s => `<button class="${st === s[0] ? 'on' : ''}" data-wlst="${s[0]}">${esc(s[1])}</button>`).join('')}</div></div></div>
    <div class="dv-leg">${dvTypes(o.dept).filter(k => types.includes(k)).map(k => `<span><i style="background:${dvCol(o.dept, k)}"></i>${esc(dvTy(k))}</span>`).join('')}</div>
    <div class="card-b wb-b">${o.items.map(it => row(it, 0)).join('') || `<div class="tiny muted">${esc(L3('No people in this view.', 'لا يوجد أشخاص في هذا العرض.'))}</div>`}</div></section>`;
}
function dvPersonItem(id) { return { id, label: nm(id), sub: isAr() ? PEOPLE[id].titleAr : PEOPLE[id].title, avatar: id, tasks: dvOpen(x => x.officer === id) }; }
function dvUnitItem(tl) { const offs = dvOfficers(PEOPLE[tl].dept, tl); return { id: tl, label: dvUnitL(tl), sub: nm(tl) + ' · ' + offs.length + L3(' officers', ' أخصائيين'), badge: dvDiv(tl), tasks: dvOpen(x => (x.tl || x.tlPlanned) === tl), children: offs.map(dvPersonItem) }; }

/* ---------- team statistics: completed reports by type, drill-down ---------- */
let _DONE = null;
function dvDone() {
  if (_DONE) return _DONE;
  const out = [], r = laRng(2026), PF = { ftr: 'FTR', rftr: 'RFTR', civil: 'CIV', safety: 'SAF', ir: 'IR', prescreen: 'PRE', opinion: 'OPN', condition: 'CND', fmr: 'FMR', product: 'PRD', it: 'IT', econ: 'ECO' };
  let n = 1000;
  Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'officer').forEach(id => {
    const P = PEOPLE[id], sk = Object.keys(TYPES).filter(k => (P.skills || []).some(s => s === TYPES[k].short || TYPES[k].en.toLowerCase().includes(s.toLowerCase().split(' ')[0]))), T = sk.length ? sk : dvTypes(P.dept).slice(0, 3);
    for (let m = 0; m < 12; m++) T.forEach((k, j) => { const c = Math.floor(r() * (j === 0 ? 3 : 2.2)); for (let q = 0; q < c; q++) { const days = Math.round(TYPES[k].sla * (.6 + r() * .7)), at = Date.now() - (m * 30 + Math.floor(r() * 30)) * DAY; out.push({ id: `${P.dept}-${PF[k]}-${n++}`, type: k, officer: id, tl: P.team, dept: P.dept, client: Math.floor(r() * 10), at, days, met: days <= TYPES[k].sla }); } });
  });
  TASKS.filter(x => x.status === 'approved').forEach(x => out.push({ id: x.id, type: x.type, officer: x.officer, tl: x.tl || x.tlPlanned, dept: x.dept, client: x.client, at: new Date(x.stepDates[7] || x.due).getTime(), days: x.slaDays, met: true, real: true }));
  return _DONE = out.sort((a, b) => b.at - a.at);
}
function dvStats(o) {
  const per = S.stPer || 3, since = Date.now() - per * 30 * DAY, L = dvDone().filter(x => x.dept === o.dept && x.at >= since && (!o.tl || x.tl === o.tl));
  const T = dvTypes(o.dept), cnt = T.map(k => [k, L.filter(x => x.type === k).length]), max = Math.max(1, ...cnt.map(c => c[1])), sel = S.stSel && T.includes(S.stSel) ? S.stSel : null;
  const step = Math.max(1, Math.ceil(max / 4 / (max > 20 ? 5 : 1)) * (max > 20 ? 5 : 1)), nice = step * 4, ticks = [0, 1, 2, 3, 4].map(i => i * step);
  const met = L.length ? Math.round(L.filter(x => x.met).length / L.length * 100) : 0, avg = L.length ? (L.reduce((a, x) => a + x.days, 0) / L.length).toFixed(1) : '—';
  let drill = '';
  if (sel) {
    const D = L.filter(x => x.type === sel), by = {}; D.forEach(x => (by[x.officer] = by[x.officer] || []).push(x));
    const ppl = Object.entries(by).sort((a, b) => b[1].length - a[1].length), pm = Math.max(1, ...ppl.map(p => p[1].length)), dm = D.length ? Math.round(D.filter(x => x.met).length / D.length * 100) : 0;
    drill = `<div class="st-d"><div class="st-dh"><span class="dv-sw" style="background:${dvCol(o.dept, sel)}"></span><b>${esc(dvTyL(sel))}</b><span class="tiny muted">${D.length} ${esc(L3('completed', 'مكتملة'))} · ${dm}% ${esc(L3('within SLA', 'ضمن مستوى الخدمة'))}</span><span class="grow"></span><button class="lnk2" data-stsel="">${ic('x', 's')}${esc(L3('Close', 'إغلاق'))}</button></div>
      <div class="st-dg"><div><div class="st-k">${esc(L3('By officer', 'حسب الأخصائي'))}</div>${ppl.map(p => `<div class="st-p">${av(p[0], 'sm')}<span class="ell">${esc(nm(p[0]))}</span><span class="st-pt"><i style="width:${p[1].length / pm * 100}%;background:${dvCol(o.dept, sel)}"></i></span><b>${p[1].length}</b></div>`).join('')}</div>
      <div><div class="st-k">${esc(L3('Most recent', 'الأحدث'))}</div>${D.slice(0, 6).map(x => `<${x.real ? `button class="st-r" data-dgo="${x.id}"` : 'div class="st-r"'}><span class="fx-m"><b class="ell">${esc(isAr() ? CLIENTS[x.client].ar : CLIENTS[x.client].en)}</b><small class="ell">${esc(x.id)} · ${esc(nm(x.officer))}</small></span><span class="tiny muted nowrap">${fdate(new Date(x.at).toISOString(), { day: '2-digit', month: 'short' })}</span><span class="sla ${x.met ? 'ok' : 'late'}">${esc(x.met ? L3('Met', 'ضمن المدة') : L3('Late', 'متأخر'))} · ${x.days}${esc(L3('d', 'ي'))}</span></${x.real ? 'button' : 'div'}>`).join('')}</div></div></div>`;
  }
  return `<section class="card st" id="st-${o.key}"><div class="card-h"><div><h2>${esc(o.title)}</h2><p class="cl-cap">${esc(L3('Completed reports by task type — select a bar to drill down', 'التقارير المكتملة حسب نوع المهمة — اختر عموداً للتفاصيل'))}</p></div><div class="seg sm">${[[1, L3('30 days', '30 يوماً')], [3, L3('3 months', '3 أشهر')], [6, L3('6 months', '6 أشهر')], [12, L3('12 months', '12 شهراً')]].map(p => `<button class="${per === p[0] ? 'on' : ''}" data-stper="${p[0]}">${esc(p[1])}</button>`).join('')}</div></div>
    <div class="st-sum"><div><small>${esc(L3('Completed', 'مكتملة'))}</small><b>${L.length}</b></div><div><small>${esc(L3('Within SLA', 'ضمن مستوى الخدمة'))}</small><b>${met}%</b></div><div><small>${esc(L3('Avg. days to complete', 'متوسط أيام الإنجاز'))}</small><b>${avg}</b></div></div>
    <div class="card-b"><div class="st-ch"><div class="st-ax">${ticks.slice().reverse().map(t0 => `<span>${t0}</span>`).join('')}</div><div class="st-pl">${ticks.map(t0 => `<i class="st-gl" style="bottom:${t0 / nice * 100}%"></i>`).join('')}${cnt.map(c => `<button class="st-b ${sel === c[0] ? 'on' : ''} ${sel && sel !== c[0] ? 'dim' : ''}" data-stsel="${c[0]}" data-tip="${esc(dvTyL(c[0]))}: ${c[1]}" aria-label="${esc(dvTyL(c[0]))}: ${c[1]}"><span class="st-v">${c[1]}</span><i style="height:${c[1] / nice * 100}%;background:${dvCol(o.dept, c[0])}"></i><span class="st-x">${esc(dvTy(c[0]))}</span></button>`).join('')}</div></div>${drill}</div></section>`;
}

/* ---------- page ---------- */
dashPage = function () {
  const r = role(), dept = me().dept, L = dvScope(), open = L.filter(x => x.status !== 'approved'), mineA = TASKS.filter(x => owner(x) === S.me && !x.archived);
  const due3 = open.filter(x => { const s = slaOf(x); return s.c !== 'pause' && s.c !== 'none' && s.d <= 3; }), risk = open.filter(x => ['risk', 'late'].includes(slaOf(x).c)), late = risk.filter(x => slaOf(x).c === 'late').length;
  const appr = L.filter(x => x.status === 'approved'), met = appr.length ? Math.round(appr.filter(x => slaOf(x).l === 'Met' || slaOf(x).l === 'ضمن المدة').length / appr.length * 100) : null;
  const h = new Date().getHours(), greet = t(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'), first = nm(S.me).replace('Dr. ', '').replace('د. ', '').split(' ')[0];
  const top = (mineA.length ? mineA.filter(x => x.status !== 'approved') : open).slice().sort(dvSort);
  const K = [['open', 'blue', 'tasks', open.length, t('Open tasks')], ['due', 'amber', 'clock', due3.length, t('Due in 3 days')], ['risk', 'red', 'alert', risk.length, t('At risk / breached'), late ? late + L3(' overdue', ' متأخرة') : ''], ['mine', 'purple', 'inbox', mineA.filter(x => x.status !== 'approved').length, t('Awaiting my action')]];
  const prio = `<section class="card"><div class="card-h"><h2>${esc(t('My priorities'))}</h2><button class="btn ghost sm" data-kpi="${mineA.length ? 'mine' : 'open'}">${esc(t('View all'))}</button></div>${top.length ? dvPrio(top.slice(0, 6)) : `<div class="card-b">${emptyState({ icon: 'check', orbit: ['tasks', 'clock', 'flag'], title: L3('You’re all caught up', 'لا مهام بانتظارك'), text: L3('New assignments, returned reports and approvals will appear here, ordered by SLA risk.', 'ستظهر هنا المهام الجديدة والتقارير المعادة والاعتمادات مرتبة حسب خطر مستوى الخدمة.'), size: 'sm' })}</div>`}</section>`;
  const pipeT = r === 'officer' ? L3('My tasks — open tasks by stage', 'مهامي — المهام المفتوحة حسب المرحلة') : r === 'tl' ? L3('My team — open tasks by stage', 'فريقي — المهام المفتوحة حسب المرحلة') : r === 'dm' ? L3('My division — open tasks by stage', 'قسمي — المهام المفتوحة حسب المرحلة') : L3('Department — open tasks by stage', 'الإدارة — المهام المفتوحة حسب المرحلة');
  const pipe = dPipe(open).replace(/<h2>[^<]*<\/h2>/, `<h2>${esc(pipeT)}</h2>`);
  const sec = (title, body) => `<div class="dv-sec"><h3>${esc(title)}</h3></div>${body}`;
  let team = '';
  if (r === 'tl') team = dvWorkload({ key: 'off', dept, title: L3('Officer workload', 'عبء الأخصائيين'), sub: L3('Tasks each officer is working on now, by type — select a name to see the tasks', 'المهام التي يعمل عليها كل أخصائي الآن حسب النوع — اختر اسماً لعرض المهام'), items: dvOfficers(dept, S.me).map(dvPersonItem) })
    + dvStats({ key: 'tl', dept, tl: S.me, title: L3('Team statistics', 'إحصاءات الفريق') });
  if (r === 'dm') team = dvWorkload({ key: 'team', dept, title: L3('Team workload', 'عبء الفرق'), sub: L3('Tasks ongoing in each team — select a team to see its officers, then an officer to see the tasks', 'المهام الجارية في كل فريق — اختر فريقاً لعرض أخصائييه ثم أخصائياً لعرض المهام'), items: dvTLs(dept).sort((a, b) => dvDiv(a) - dvDiv(b)).map(dvUnitItem) })
    + dvWorkload({ key: 'off', dept, title: L3('Officer workload', 'عبء الأخصائيين'), sub: L3('All officers in the division — select a name to see the tasks', 'كل أخصائيي القسم — اختر اسماً لعرض المهام'), items: dvOfficers(dept).map(dvPersonItem).sort((a, b) => b.tasks.length - a.tasks.length) })
    + dvStats({ key: 'dm', dept, title: L3('Team statistics', 'إحصاءات الفريق') });
  if (r === 'director') { const tls = dvTLs(dept).sort((a, b) => dvDiv(a) - dvDiv(b)), dv = tls.includes(S.dvSel) ? S.dvSel : tls[0];
    team = dvWorkload({ key: 'div', dept, title: L3('Division workload', 'عبء الأقسام'), sub: L3('Tasks ongoing in each division — select one to drill down to officers and tasks', 'المهام الجارية في كل قسم — اختر قسماً للتفاصيل حتى مستوى الأخصائي والمهمة'), items: tls.map(dvUnitItem) })
    + dvWorkload({ key: 'team', dept, title: L3('Team workload', 'عبء الفريق'), sub: L3('Officers in the selected division — select a name to see the tasks', 'أخصائيو القسم المحدد — اختر اسماً لعرض المهام'), ctl: `<select class="dv-sel" data-dvsel aria-label="${esc(L3('Division', 'القسم'))}">${tls.map(id => `<option value="${id}" ${id === dv ? 'selected' : ''}>${esc(dvUnitL(id))}</option>`).join('')}</select>`, items: dvOfficers(dept, dv).map(dvPersonItem) })
    + dvStats({ key: 'dir', dept, title: L3('Team statistics', 'إحصاءات الفريق') }); }
  return `<div class="page dv"><div class="ptitle"><div><h1>${esc(greet)}${isAr() ? '،' : ','} ${esc(first)}</h1><p>${new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())} · ${esc(hijri(new Date()))}</p></div><div class="row">${r === 'dm' || r === 'director' ? `<button class="btn pri" data-newtask>${ic('plus')}${esc(t('New task'))}</button>` : ''}</div></div>
    ${dvHero()}
    <div class="kpis">${K.map(k => `<button class="kpi k-${k[1]} ${k[0] === 'risk' && k[3] ? 'hot' : ''}" data-kpi="${k[0]}"><div class="k-top"><div class="v">${k[3]}</div><span class="k-ic">${ic(k[2], 's')}</span></div><div class="l">${esc(k[4])}</div>${k[5] ? `<div class="s">${esc(k[5])}</div>` : ''}</button>`).join('')}</div>
    ${sec(L3('My work', 'عملي'), prio + `<div class="dv-2">${pipe}${dActCard()}</div>`)}
    ${team ? sec(r === 'tl' ? L3('My team', 'فريقي') : r === 'dm' ? L3('My division', 'قسمي') : L3('Department', 'الإدارة'), team) : ''}
  </div>`;
};

/* ---------- interactions ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fxtab],[data-wbx],[data-wlst],[data-stper],[data-stsel]'); if (!b) return; const d = b.dataset;
  const keep = () => { const m = $('#main') || document.querySelector('.main'); return m ? m.scrollTop : 0; }, restore = y => { const m = $('#main') || document.querySelector('.main'); if (m) m.scrollTop = y; };
  const y = keep();
  if (d.fxtab) { S.fxTab = d.fxtab; const r = b.closest('.fx3'); if (r) { r.dataset.fx = d.fxtab; r.querySelectorAll('[data-fxtab]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); r.querySelectorAll('.fx3-p').forEach(x => x.classList.toggle('on', x.dataset.fxp === d.fxtab)); r.querySelectorAll('.fx3-s').forEach(x => x.classList.toggle('on', x.dataset.fxs === d.fxtab)); return; } }
  else if (d.wbx) { (S.wlOpen2 = S.wlOpen2 || {})[d.wbx] = !S.wlOpen2[d.wbx]; }
  else if (d.wlst) S.wlSt = d.wlst;
  else if (d.stper) { S.stPer = +d.stper; }
  else if ('stsel' in d) S.stSel = d.stsel && S.stSel !== d.stsel ? d.stsel : null;
  render(); restore(y);
});
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-dvsel]')) { const m = document.querySelector('.main'), y = m ? m.scrollTop : 0; S.dvSel = e.target.value; render(); if (m) document.querySelector('.main').scrollTop = y; } });
document.addEventListener('click', e => { const c = e.target.closest('[data-fxgo]'); if (!c || e.target.closest('[data-go]')) return; go('task-' + c.dataset.fxgo); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.fxgo) { e.preventDefault(); go('task-' + e.target.dataset.fxgo); } });
/* chart tooltip */
(() => { let tip;
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (!el) return; tip = tip || Object.assign(document.createElement('div'), { className: 'dv-tip' }); tip.textContent = el.dataset.tip; document.body.appendChild(tip); const r = el.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px'; tip.style.top = (r.top - tip.offsetHeight - 8) + 'px'; });
  document.addEventListener('mouseout', e => { if (tip && e.target.closest && e.target.closest('[data-tip]')) tip.remove(); });
  document.addEventListener('scroll', () => tip && tip.remove(), true);
})();
