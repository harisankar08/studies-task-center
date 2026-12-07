/* ---------- E8 · Stage SLAs ----------
   Case SLA = sum of stage SLAs per report type (calculated, never typed).
   Editable in Settings by the Director (all types) and a DM (own department's types). Officers and TLs don't see Settings.
   Changes apply to tasks created after saving; in-flight tasks keep the plan they started with. Every change is logged. */
const SLA_ST = [
  ['triage', 1, 'dm', 'Triage & assign TL', 'الفرز والإسناد لقائد الفريق'],
  ['assign', 2, 'tl', 'Assign officer', 'الإسناد للأخصائي'],
  ['prepare', 3, 'officer', 'Prepare report', 'إعداد التقرير'],
  ['tlreview', 4, 'tl', 'TL review', 'مراجعة قائد الفريق'],
  ['dmapprove', 5, 'dm', 'DM approval', 'اعتماد مدير القسم'],
  ['director', 6, 'director', 'Director sign-off', 'اعتماد مدير الإدارة'],
];
const SLA_WHO = { dm: ['Division Manager', 'مدير القسم'], tl: ['Team Lead', 'قائد الفريق'], officer: ['Officer', 'الأخصائي'], director: ['Director', 'مدير الإدارة'] };
const slaAdmin = () => ['dm', 'director'].includes(role());
const slaCanEdit = k => TYPES[k].dept === me().dept || (role() === 'director' && TYPES[k].dept === 'ANY');
const dd = n => (Math.round(n * 2) / 2).toString();
const dLab = n => isAr() ? dd(n) + (n === 1 ? ' يوم' : n === 2 ? ' يومان' : ' أيام') : dd(n) + (n === 1 ? ' day' : ' days');
const caseSla = (st, dir) => SLA_ST.reduce((a, [k]) => a + (k === 'director' && !dir ? 0 : +st[k] || 0), 0);

/* seed a stage plan for every type from today's case SLA */
Object.keys(TYPES).forEach(k => {
  const T = TYPES[k], s = T.sla, b = s >= 12 ? [1, 1, 2, 2, 2] : s >= 6 ? [1, 1, 1, 1, 1] : [.5, .5, .5, .5, .5];
  T.stages = { triage: b[0], assign: b[1], tlreview: b[2], dmapprove: b[3], director: b[4] };
  T.stages.prepare = Math.max(.5, s - b[0] - b[1] - b[2] - b[3] - (T.director ? b[4] : 0));
  T.rework = s >= 6 ? 1 : .5;
  T.sla = caseSla(T.stages, T.director);
});
/* each task keeps the plan it was created with */
const planOf = tk => tk.slaPlan || (tk.slaPlan = { st: { ...TYPES[tk.type].stages }, rework: TYPES[tk.type].rework, dir: !!tk.director });
TASKS.forEach(planOf);
const _unshiftT = TASKS.unshift;
TASKS.unshift = function (...a) { a.forEach(tk => { if (tk && tk.type && TYPES[tk.type]) { tk.slaPlan = null; planOf(tk); } }); return _unshiftT.apply(this, a); };

/* ---------- stage due date on each task ---------- */
function stageDue(tk) {
  if (tk.status === 'approved' || tk.archived) return null;
  const s = SLA_ST.find(x => x[1] === tk.stage); if (!s) return null;
  const p = planOf(tk); let days = p.st[s[0]], start = tk.stage === 1 ? tk.received : tk.stepDates[tk.stage - 1] || tk.received, rework = false;
  if (tk.stage === 3 && tk.status === 'returned') { const r = tk.comments.filter(c => c.kind === 'return').slice(-1)[0]; if (r) { start = r.at; days = p.rework; rework = true; } }
  const due = new Date(new Date(start).getTime() + days * DAY);
  return { s, days, due, d: Math.ceil((due - Date.now()) / DAY), rework };
}
function stageChip(tk) {
  const x = stageDue(tk); if (!x) return '';
  if (tk.status === 'onhold') return `<span class="sla pause">${ic('pause', 's')}${isAr() ? 'المرحلة موقوفة' : 'Stage paused'}</span>`;
  const c = x.d < 0 ? 'late' : x.d <= 1 ? 'risk' : 'ok';
  const l = x.d < 0 ? (isAr() ? 'متأخرة ' + arDays(-x.d, 1) : -x.d + 'd overdue') : x.d === 0 ? (isAr() ? 'تستحق اليوم' : 'Due today') : (isAr() ? 'تبقّى ' + arDays(x.d) : x.d + 'd left');
  return `<span class="sla ${c}">${ic('clock', 's')}${esc(l)}</span>`;
}
const _stageTrackerSla = stageTracker;
stageTracker = function (tk) {
  const h = _stageTrackerSla(tk), x = stageDue(tk); if (!x) return h;
  const mine = canAct(tk), nm2 = isAr() ? x.s[4] : x.s[3];
  const line = `<div class="trk-sd"><span class="trk-sdl">${ic('clock', 's')}${esc(mine ? (isAr() ? 'مرحلتك' : 'Your stage') : (isAr() ? 'المرحلة الحالية' : 'Current stage'))}</span><b>${esc(nm2)}</b>
    <span class="muted">${esc(x.rework ? (isAr() ? 'مهلة التعديل ' : 'rework allowance ') + dLab(x.days) : (isAr() ? 'مدة المرحلة ' : 'stage SLA ') + dLab(x.days))} · ${esc(isAr() ? 'تستحق' : 'due')} ${fdate(x.due.toISOString())}</span>${stageChip(tk)}
    <span class="grow"></span><span class="tiny muted">${esc(isAr() ? 'استحقاق الحالة' : 'Case due')} ${fdate(tk.due)}</span></div>`;
  return h.replace('<div class="trk-bar">', line + '<div class="trk-bar">');
};
stepSla = function (tk, s) { const k = SLA_ST.find(x => x[1] === s.i); return k ? planOf(tk).st[k[0]] : s.sla; };

/* ---------- Settings: DM / Director only ---------- */
S.slaLog = S.slaLog || [];
function slaDraft() {
  if (!S.slaDraft) { S.slaDraft = {}; Object.keys(TYPES).forEach(k => S.slaDraft[k] = { st: { ...TYPES[k].stages }, rework: TYPES[k].rework, dir: !!TYPES[k].director }); }
  return S.slaDraft;
}
const slaDirty = () => S.slaDraft && Object.keys(TYPES).some(k => { const d = S.slaDraft[k], T = TYPES[k]; return d.dir !== !!T.director || d.rework !== T.rework || SLA_ST.some(([s]) => d.st[s] !== T.stages[s]); });
function slaBar(d) {
  const tot = caseSla(d.st, d.dir) || 1;
  return `<div class="sla-bd">${SLA_ST.filter(([k]) => k !== 'director' || d.dir).map(([k, , w, en, ar]) => `<i class="w-${w}" style="flex:${d.st[k]}" title="${esc((isAr() ? ar : en) + ' · ' + dLab(d.st[k]))}"></i>`).join('')}</div>`;
}
function slaRow(k) {
  const d = slaDraft()[k], ed = slaCanEdit(k), T = TYPES[k];
  const inp = (s, dis) => `<input class="in sla-in" type="number" min="0.5" max="60" step="0.5" value="${dd(d.st[s])}" data-sk="${k}:${s}" ${ed && !dis ? '' : 'disabled'} aria-label="${esc(tyl(k) + ' — ' + s)}">`;
  return `<tr data-slarow="${k}" class="${ed ? '' : 'ro'}"><td class="b sla-ty"><div>${esc(tyl(k))}</div>${ed ? '' : `<span class="tiny muted sla-lock">${ic('lock', 's')}${esc(T.dept === 'ANY' ? (isAr() ? 'يديره مدير الإدارة' : 'Managed by the Director') : (isAr() ? 'يديره مدير قسم ' : 'Managed by the ') + T.dept + (isAr() ? '' : ' Division Manager'))}</span>`}</td>
    ${SLA_ST.map(([s]) => s === 'director' ? `<td><div class="sla-dir"><input type="checkbox" data-sdir="${k}" ${d.dir ? 'checked' : ''} ${ed ? '' : 'disabled'} aria-label="${esc(isAr() ? 'اعتماد مدير الإدارة مطلوب' : 'Director sign-off required')}">${d.dir ? inp(s) : `<span class="tiny muted">${isAr() ? 'غير مطلوب' : 'Off'}</span>`}</div></td>` : `<td>${inp(s)}</td>`).join('')}
    <td class="sla-rw"><input class="in sla-in" type="number" min="0" max="10" step="0.5" value="${dd(d.rework)}" data-srw="${k}" ${ed ? '' : 'disabled'} aria-label="${esc(isAr() ? 'مهلة التعديل لكل إعادة' : 'Rework allowance per return')}"></td>
    <td class="sla-tot"><b data-stot="${k}">${dd(caseSla(d.st, d.dir))}</b><span class="tiny muted">${isAr() ? 'أيام' : 'days'}</span><div data-sbar="${k}">${slaBar(d)}</div></td></tr>`;
}
const slaLast = () => S.slaLog[0];
setPage = function () {
  if (!slaAdmin()) return dashPage();
  const n = Object.keys(TYPES).filter(k => TYPES[k].dept === me().dept || TYPES[k].dept === 'ANY').length, mine = Object.keys(TYPES).filter(slaCanEdit).length, last = slaLast();
  const tiles = [
    { go: 'settings-sla', icon: 'clock', t: isAr() ? 'مستوى الخدمة حسب المرحلة' : 'SLA by stage', d: isAr() ? 'عدد أيام كل مرحلة لكل نوع تقرير. مستوى خدمة الحالة يُحسب تلقائياً.' : 'Days for each stage of every report type. The case SLA is calculated from them.',
      meta: [isAr() ? `${n} أنواع تقارير` : `${n} report types`, (isAr() ? `يمكنك تعديل ${mine}` : `You can edit ${mine}`)],
      foot: last ? `${isAr() ? 'آخر تغيير' : 'Last changed'} ${fdt(last.at)} · ${nm(last.by)}` : (isAr() ? 'لا تغييرات بعد' : 'No changes yet') },
  ];
  return `<div class="page set-page"><div class="ptitle"><div><h1>${esc(t('Settings'))}</h1><p>${esc(isAr() ? 'إعدادات الإدارة لمركز مهام الدراسات' : 'Admin controls for the Studies Task Center')}</p></div></div>
    <div class="set-grid">${tiles.map(x => `<button class="set-tile" data-go="${x.go}"><span class="set-ic">${ic(x.icon)}</span><span class="set-b"><b>${esc(x.t)}</b><span class="set-d">${esc(x.d)}</span><span class="set-m">${x.meta.map(m => `<i>${esc(m)}</i>`).join('')}</span><span class="set-f">${esc(x.foot)}</span></span>${ic(isAr() ? 'left' : 'right', 's')}</button>`).join('')}</div></div>`;
};
function slaPage() {
  if (!slaAdmin()) return dashPage();
  const dir = role() === 'director', mine = Object.keys(TYPES).filter(slaCanEdit).length, dirty = slaDirty();
  const groups = [['PSD', isAr() ? 'الدراسات الفنية (PSD)' : 'Project Studies (PSD)'], ['MSD', isAr() ? 'الدراسات التسويقية (MSD)' : 'Market Studies (MSD)'], ['ANY', isAr() ? 'مشتركة بين الإدارتين' : 'Shared by both departments']];
  const order = groups.filter(g => g[0] === me().dept || g[0] === 'ANY');
  const th = SLA_ST.map(([, , w, en, ar]) => `<th><span class="sla-th"><i class="w-${w}"></i>${esc(isAr() ? ar : en)}</span><small>${esc(isAr() ? SLA_WHO[w][1] : SLA_WHO[w][0])}</small></th>`).join('');
  const log = S.slaLog.slice(0, 12);
  const acts = `<span class="sla-dirty" ${dirty ? '' : 'hidden'}>${ic('info', 's')}${isAr() ? 'تغييرات غير محفوظة' : 'Unsaved changes'}</span><button class="btn sm" id="sladisc" ${dirty ? '' : 'hidden'}>${isAr() ? 'تجاهل' : 'Discard'}</button><button class="btn pri sm" id="slasave" ${dirty ? '' : 'disabled'}>${ic('save', 's')}${isAr() ? 'حفظ التغييرات' : 'Save changes'}</button>`;
  return `<div class="page sla-page">${subbar([[t('Settings'), 'settings'], [isAr() ? 'مستوى الخدمة حسب المرحلة' : 'SLA by stage']], 'settings', `<div class="row" style="gap:8px">${acts}</div>`)}
    <div class="ptitle"><div><h1>${esc(isAr() ? 'مستوى الخدمة حسب المرحلة' : 'SLA by stage')}</h1><p>${esc((isAr() ? 'أنواع تقارير ' : 'Report types for ') + me().dept + (isAr() ? ' والأنواع المشتركة' : ' and shared types'))}</p></div></div>
    <div class="card"><div class="card-h"><div><h2>${isAr() ? 'المراحل والأيام' : 'Stages and days'}</h2><div class="tiny muted" style="margin-top:2px">${esc(isAr() ? 'أيام عمل. مستوى خدمة الحالة = مجموع المراحل ويُحسب تلقائياً.' : 'Business days. The case SLA is the sum of the stages and is calculated for you.')}</div></div>
      <span class="tiny muted">${esc(isAr() ? `يمكنك تعديل ${mine} من ${Object.keys(TYPES).filter(k => TYPES[k].dept === me().dept || TYPES[k].dept === 'ANY').length} أنواع` : `You can edit ${mine} of ${Object.keys(TYPES).filter(k => TYPES[k].dept === me().dept || TYPES[k].dept === 'ANY').length} types`)}</span></div>
      <div class="banner info sla-note">${ic('clock')}<span class="t tiny">${esc(isAr() ? 'تُطبّق التغييرات على المهام التي تُنشأ بعد الحفظ فقط. المهام الجارية تحتفظ بمستوى الخدمة الذي بدأت به. كل تغيير يُسجّل في سجل التدقيق.' : 'Changes apply only to tasks created after you save. Tasks already in progress keep the SLA they started with. Every change is recorded in the audit log.')}</span></div>
      <div class="tbl-wrap sla-wrap"><table class="t sla-t"><thead><tr><th>${t('Type')}</th>${th}<th><span class="sla-th">${ic('refresh', 's')}${isAr() ? 'مهلة التعديل' : 'Rework'}</span><small>${isAr() ? 'لكل إعادة' : 'per return'}</small></th><th>${isAr() ? 'مستوى خدمة الحالة' : 'Case SLA'}</th></tr></thead>
      <tbody>${order.map(([g, lab]) => { const ks = Object.keys(TYPES).filter(k => TYPES[k].dept === g); return ks.length ? `<tr class="sla-g"><td colspan="${SLA_ST.length + 3}">${g === 'ANY' ? '' : `<span class="tchip dept-${g}">${g}</span>`}<b>${esc(lab)}</b></td></tr>` + ks.map(slaRow).join('') : ''; }).join('')}</tbody></table></div>
      <div class="sla-legend tiny muted">${['dm', 'tl', 'officer', 'director'].map(w => `<span><i class="w-${w}"></i>${esc(isAr() ? SLA_WHO[w][1] : SLA_WHO[w][0])}</span>`).join('')}<span>${ic('refresh', 's')}${esc(isAr() ? 'عند إعادة التقرير يحصل الأخصائي على مهلة التعديل، ويبقى مستوى خدمة الحالة كما هو' : 'When a report is returned, the officer gets the rework allowance; the case SLA does not change')}</span></div></div>
    
    <div style="margin-top:16px;max-width:720px"><div class="card"><div class="card-h"><h2>${isAr() ? 'سجل التغييرات' : 'Change history'}</h2></div><div class="card-b col tiny sla-log">${log.length ? log.map(x => `<div class="row" style="align-items:flex-start">${av(x.by, 'sm')}<span class="grow"><b>${esc(nm(x.by))}</b> · ${esc(tyl(x.type))}<div>${esc(slaWhat(x.what))}: <s class="muted">${esc(slaVal(x.from))}</s> → <b>${esc(slaVal(x.to))}</b></div><div class="muted">${fdt(x.at)}</div></span></div>`).join('') : `<div class="muted">${isAr() ? 'لا تغييرات بعد. كل تعديل يُسجّل هنا مع من غيّره ومتى.' : 'No changes yet. Each edit is logged here with who changed it and when.'}</div>`}</div></div>
      </div></div>`;
}
const slaWhat = w => { if (!isAr()) return w; const st = SLA_ST.find(x => x[3] === w); return st ? st[4] : { 'Director sign-off': 'اعتماد مدير الإدارة', 'Rework per return': 'مهلة التعديل لكل إعادة', 'Case SLA': 'مستوى خدمة الحالة' }[w] || w; };
const slaVal = v => { if (!isAr()) return v; const m = /^([\d.]+) days?$/.exec(v); return m ? dLab(+m[1]) : { Required: 'مطلوب', Off: 'غير مطلوب' }[v] || v; };
function slaRefresh(k) {
  const d = slaDraft()[k], tot = $(`[data-stot="${k}"]`), bar = $(`[data-sbar="${k}"]`);
  tot && (tot.textContent = dd(caseSla(d.st, d.dir))); bar && (bar.innerHTML = slaBar(d));
  const T = TYPES[k], row = $(`[data-slarow="${k}"]`); row && row.classList.toggle('chg', d.dir !== !!T.director || d.rework !== T.rework || SLA_ST.some(([s]) => d.st[s] !== T.stages[s]));
  const dt = slaDirty(), sv = $('#slasave'); if (sv) sv.disabled = !dt; $$('.sla-dirty,#sladisc').forEach(x => x.hidden = !dt);
}
document.addEventListener('input', e => {
  const i = e.target; if (!i.closest || !i.closest('.sla-t')) return;
  const v = Math.max(+i.min || 0, Math.min(+i.max || 60, Math.round((+i.value || 0) * 2) / 2));
  if (i.dataset.sk) { const [k, s] = i.dataset.sk.split(':'); slaDraft()[k].st[s] = Math.max(.5, v); slaRefresh(k); }
  if (i.dataset.srw) { slaDraft()[i.dataset.srw].rework = v; slaRefresh(i.dataset.srw); }
});
document.addEventListener('change', e => {
  const i = e.target;
  if (i.dataset && i.dataset.sdir) { slaDraft()[i.dataset.sdir].dir = i.checked; render(); return; }
  if (i.closest && i.closest('.sla-t') && (i.dataset.sk || i.dataset.srw)) { const k = (i.dataset.sk || i.dataset.srw).split(':')[0], s = i.dataset.sk && i.dataset.sk.split(':')[1], d = slaDraft()[k]; i.value = dd(s ? d.st[s] : d.rework); }
});
document.addEventListener('click', e => {
  if (e.target.closest('#sladisc')) { S.slaDraft = null; render(); return; }
  if (!e.target.closest('#slasave')) return;
  const D = slaDraft(), at = nowISO(); let n = 0;
  Object.keys(TYPES).filter(slaCanEdit).forEach(k => {
    const d = D[k], T = TYPES[k], before = caseSla(T.stages, T.director);
    SLA_ST.forEach(([s, , , en]) => { if (d.st[s] !== T.stages[s]) { S.slaLog.unshift({ at, by: S.me, type: k, what: en, from: dLab(T.stages[s]), to: dLab(d.st[s]) }); n++; } });
    if (d.dir !== !!T.director) { S.slaLog.unshift({ at, by: S.me, type: k, what: 'Director sign-off', from: T.director ? 'Required' : 'Off', to: d.dir ? 'Required' : 'Off' }); n++; }
    if (d.rework !== T.rework) { S.slaLog.unshift({ at, by: S.me, type: k, what: 'Rework per return', from: dLab(T.rework), to: dLab(d.rework) }); n++; }
    T.stages = { ...d.st }; T.director = d.dir; T.rework = d.rework; T.sla = caseSla(T.stages, T.director);
    const after = T.sla; if (after !== before) S.slaLog.unshift({ at, by: S.me, type: k, what: 'Case SLA', from: dLab(before), to: dLab(after) });
  });
  S.slaDraft = null; if (typeof RP_DATA !== 'undefined') RP_DATA = null; render();
  toast(isAr() ? `حُفظ ${n} تغيير — يُطبّق على المهام الجديدة` : `Saved ${n} change${n === 1 ? '' : 's'} — applies to new tasks`);
});

/* ---------- officers and TLs never reach Settings ---------- */
const _renderSla = render;
render = function () {
  if (route().name.startsWith('settings') && !slaAdmin()) { history.replaceState(null, '', '#home'); S.slaDraft = null; }
  if (route().name !== 'settings-sla') S.slaDraft = null;
  _renderSla();
};
