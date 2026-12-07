/* ---------- E1 · Bulk actions for TL / DM ----------
   Select tasks in List / Table view → one action on all of them.
   In scope: assign / reassign (one person or auto-distribute), hold / resume, priority, export, cancel (DM).
   Never in bulk: approve / return / submit. Every action: one dialog, Undo for 10 s, one audit entry per task,
   one notification digest per recipient. */
S.sel = new Set(); S.selFor = S.me;
const BK = { last: null };
const L2 = (en, ar) => isAr() ? ar : en;
const bkRole = () => ['tl', 'dm'].includes(role());
const bkOn = () => bkRole() && route().name === 'tasks' && ['list', 'table'].includes(S.view);
const bkLvl = () => role() === 'dm' ? 'tl' : 'officer';
const bkCands = () => Object.keys(PEOPLE).filter(id => role() === 'dm' ? PEOPLE[id].role === 'tl' && PEOPLE[id].dept === me().dept : PEOPLE[id].role === 'officer' && PEOPLE[id].team === S.me);
const bkCur = tk => role() === 'dm' ? (tk.stage >= 2 ? tk.tl || tk.tlPlanned : null) : (tk.stage >= 3 ? tk.officer : null);
const bkFirst = id => nm(id).replace('Dr. ', '').split(' ')[0];
const nPpl = n => role() === 'dm' ? L2(n === 1 ? '1 team lead' : n + ' team leads', n === 1 ? 'قائد فريق واحد' : n + ' قادة فرق') : L2(n === 1 ? '1 officer' : n + ' officers', n === 1 ? 'أخصائي واحد' : n + ' أخصائيين');
const nTasks = n => isAr() ? (n === 1 ? 'مهمة واحدة' : n === 2 ? 'مهمتان' : n + (n <= 10 ? ' مهام' : ' مهمة')) : n + ' task' + (n === 1 ? '' : 's');

/* ---------- eligibility: '' = applies, otherwise the reason it is skipped ---------- */
const bkStageWhy = tk => ({ 1: L2('Waiting for DM triage', 'بانتظار فرز مدير القسم'), 4: L2('In TL review', 'قيد مراجعة قائد الفريق'), 5: L2('In DM approval', 'بانتظار اعتماد مدير القسم'), 6: L2('In Director sign-off', 'بانتظار اعتماد مدير الإدارة') })[tk.stage] || '';
function bkScope(tk) {
  if (tk.status === 'approved') return L2('Already approved', 'معتمدة مسبقاً');
  if (role() === 'dm') return tk.dept === me().dept ? '' : L2('Other department', 'إدارة أخرى');
  if ((tk.tl || tk.tlPlanned) !== S.me) return L2('Not your team', 'ليست ضمن فريقك');
  return tk.stage < 2 ? bkStageWhy(tk) : '';
}
const BK_RULES = {
  assign: tk => bkScope(tk) || (tk.stage <= 3 && (role() === 'dm' || tk.stage >= 2) ? '' : bkStageWhy(tk)),
  hold: tk => bkScope(tk) || (tk.status === 'onhold' ? L2('Already on hold', 'موقوفة مسبقاً') : tk.stage <= 3 ? '' : bkStageWhy(tk)),
  resume: tk => bkScope(tk) || (tk.status === 'onhold' ? '' : L2('Not on hold', 'ليست موقوفة')),
  prio: tk => bkScope(tk),
  cancel: tk => role() === 'dm' ? bkScope(tk) : L2('Division Manager only', 'لمدير القسم فقط'),
  export: () => '',
};
function bkSplit(a) { const ok = [], skip = []; [...S.sel].map(byId).filter(Boolean).forEach(tk => { const w = BK_RULES[a](tk); w ? skip.push([tk, w]) : ok.push(tk); }); return { ok, skip, n: ok.length + skip.length }; }

/* ---------- selection UI ---------- */
const bxHtml = (id, cls = '') => { const on = id && S.sel.has(id); return `<span class="bkx ${cls} ${on ? 'on' : ''}" ${id ? `data-bx="${id}"` : ''} role="checkbox" aria-checked="${!!on}" tabindex="0" aria-label="${esc(id ? L2('Select ', 'تحديد ') + id : L2('Select all', 'تحديد الكل'))}"></span>`; };
const _lrowBk = lrow;
lrow = function (tk) {
  const h = _lrowBk(tk); if (!bkOn()) return h;
  return h.replace('<div class="lrow"', `<div class="lrow${S.sel.has(tk.id) ? ' sel' : ''}"`).replace(/<\/div>$/, bxHtml(tk.id) + '</div>');
};
const _listViewBk = listView;
listView = function (L) {
  const h = _listViewBk(L); if (!bkOn()) return h;
  return h.replace('<div class="lrow hd"><span></span>', `<div class="lrow hd"><span></span>${bxHtml(null, 'bx-all')}`).replace(/(<div class="grp-h" data-grp="[^"]*">)/g, `$1${bxHtml(null, 'bx-g')}`);
};
const _tableViewBk = tableView;
tableView = function (L) {
  const h = _tableViewBk(L); if (!bkOn()) return h;
  return h.replace('<thead><tr>', `<thead><tr><th class="bxc">${bxHtml(null, 'bx-all')}</th>`).replace(/<tr class="r" data-id="([^"]+)">/g, (m, id) => `<tr class="r${S.sel.has(id) ? ' sel' : ''}" data-id="${id}"><td class="bxc">${bxHtml(id)}</td>`);
};
const setTri = (g, ids) => { const k = ids.filter(i => S.sel.has(i)).length, all = ids.length && k === ids.length; g.classList.toggle('on', !!all); g.classList.toggle('mix', k > 0 && !all); g.setAttribute('aria-checked', k === 0 ? 'false' : all ? 'true' : 'mixed'); };
function syncSel() {
  $$('[data-bx]').forEach(b => { const on = S.sel.has(b.dataset.bx); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); const r = b.closest('.lrow,tr.r'); r && r.classList.toggle('sel', on); });
  $$('.bx-g').forEach(g => setTri(g, [...g.closest('.grp').querySelectorAll('[data-bx]')].map(b => b.dataset.bx)));
  $$('.bx-all').forEach(g => setTri(g, $$('[data-bx]').map(b => b.dataset.bx)));
  const tc = $('.tc'); tc && tc.classList.toggle('has-sel', S.sel.size > 0); tc && tc.classList.toggle('bk', bkOn());
  bkBar();
}
function bkToggle(b, shift) {
  if (b.dataset.bx) {
    const id = b.dataset.bx, on = !S.sel.has(id);
    if (shift && BK.last) { const all = $$('[data-bx]').map(x => x.dataset.bx), i = all.indexOf(BK.last), j = all.indexOf(id); if (i > -1 && j > -1) all.slice(Math.min(i, j), Math.max(i, j) + 1).forEach(x => on ? S.sel.add(x) : S.sel.delete(x)); else on ? S.sel.add(id) : S.sel.delete(id); }
    else on ? S.sel.add(id) : S.sel.delete(id);
    BK.last = id;
  } else {
    const ids = [...(b.classList.contains('bx-g') ? b.closest('.grp') : document).querySelectorAll('[data-bx]')].map(x => x.dataset.bx), all = ids.every(i => S.sel.has(i));
    ids.forEach(i => all ? S.sel.delete(i) : S.sel.add(i));
  }
  syncSel();
}
document.addEventListener('click', e => { const b = e.target.closest('.bkx'); if (!b) return; e.stopPropagation(); e.preventDefault(); bkToggle(b, e.shiftKey); }, true);
document.addEventListener('keydown', e => {
  const b = e.target.closest && e.target.closest('.bkx');
  if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); bkToggle(b, e.shiftKey); return; }
  if (e.key === 'Escape' && S.sel.size && !$('.scrim') && !$('.pop')) { S.sel.clear(); syncSel(); }
}, true);

/* ---------- action bar ---------- */
function bkBar() {
  $$('.bk-bar').forEach(x => x.remove());
  if (!bkOn() || !S.sel.size) return;
  const n = S.sel.size;
  const btn = (a, icon, lab, caret) => { const k = bkSplit(a).ok.length; return `<button class="bk-b" data-bk="${a}" ${k ? '' : 'disabled'} title="${esc(k === n ? '' : k ? L2(`Applies to ${k} of ${n}`, `ينطبق على ${k} من ${n}`) : L2('Doesn\'t apply to the selected tasks', 'لا ينطبق على المهام المحددة'))}">${ic(icon, 's')}<span>${esc(lab)}</span>${k && k < n ? `<em>${k}/${n}</em>` : ''}${caret ? ic('down', 's') : ''}</button>`; };
  const el = document.createElement('div'); el.className = 'bk-bar'; el.setAttribute('role', 'toolbar'); el.setAttribute('aria-label', L2('Bulk actions', 'إجراءات جماعية'));
  el.innerHTML = `<span class="bk-n"><b>${n}</b><i>${esc(L2('selected', 'محددة'))}</i></span><span class="bk-sep"></span>
    ${btn('assign', 'userplus', role() === 'dm' ? L2('Assign TL', 'إسناد لقائد فريق') : L2('Assign', 'إسناد'))}${btn('hold', 'pause', L2('Hold', 'إيقاف'))}${btn('resume', 'play', L2('Resume', 'استئناف'))}${btn('prio', 'flag', L2('Priority', 'الأولوية'), 1)}${btn('export', 'dl', L2('Export', 'تصدير'), 1)}
    ${role() === 'dm' ? `<button class="bk-b" data-bk="more">${ic('more', 's')}<span>${esc(L2('More', 'المزيد'))}</span></button>` : ''}
    <span class="bk-sep"></span><button class="bk-b ghost" data-bk="clear" title="Esc">${ic('x', 's')}<span>${esc(L2('Clear', 'مسح'))}</span></button>`;
  document.body.appendChild(el);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bk]'); if (!b || b.disabled) return;
  const a = b.dataset.bk;
  if (a === 'clear') { S.sel.clear(); syncSel(); return; }
  if (a === 'assign') return bkAssignModal();
  if (a === 'hold') return bkHoldModal();
  if (a === 'resume') return bkResumeModal();
  if (a === 'prio') return bkPrioPop(b);
  if (a === 'export') return bkExportPop(b);
  if (a === 'more') { const p = pop(b, `<div class="menu"><button class="dg" data-bkm="cancel" ${bkSplit('cancel').ok.length ? '' : 'disabled'}>${ic('no', 's')}${esc(L2('Cancel / withdraw…', 'إلغاء / سحب…'))}</button></div>`, 220); p.onclick = ev => { if (ev.target.closest('[data-bkm="cancel"]:not([disabled])')) { closePop(); bkCancelModal(); } }; }
});

/* ---------- shared dialog parts ---------- */
function bkHead(title, icon, ok, n) { return `<div class="nt-h"><span class="nt-ic">${ic(icon, 'l')}</span><div class="grow"><h3>${esc(title)}</h3><p>${esc(ok < n ? L2(`Applies to ${ok} of ${n} selected tasks`, `ينطبق على ${ok} من ${n} مهام محددة`) : L2(`${nTasks(ok)} selected`, `${nTasks(ok)} محددة`))}</p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>`; }
function bkSkipped(skip) { return skip.length ? `<details class="bk-skip"><summary>${ic('alert', 's')}<b>${esc(L2(`${nTasks(skip.length)} will be skipped`, `سيتم تخطي ${nTasks(skip.length)}`))}</b><span class="muted tiny">${esc(L2('Show why', 'عرض السبب'))}</span></summary><ul>${skip.map(([tk, w]) => `<li>${tchip(tk)}<b>${tk.id}</b><span class="grow ell">${esc(cn(tk))}</span><span class="bk-why">${esc(w)}</span></li>`).join('')}</ul></details>` : ''; }
function bkChips(ok) { return `<div class="bk-tl">${ok.slice(0, 8).map(tk => `<span class="bk-tk">${tchip(tk)}<b>${tk.id}</b></span>`).join('')}${ok.length > 8 ? `<span class="muted tiny">+${ok.length - 8}</span>` : ''}</div>`; }
function bkReason(opts, req) { return `<div class="bk-rs"><label class="lbl">${esc(L2('Reason', 'السبب'))}${req ? '<span class="req"></span>' : ''}</label><div class="bk-chips">${opts.map(o => `<button type="button" class="fchip2" data-rs="${esc(o[0])}">${esc(isAr() ? o[1] : o[0])}</button>`).join('')}</div><input class="in" id="bkrs" placeholder="${esc(L2('Add detail (optional)…', 'أضف تفاصيل (اختياري)…'))}"></div>`; }
function bkReasonWire(onChange) { $$('[data-rs]').forEach(b => b.onclick = () => { $$('[data-rs]').forEach(x => x.classList.toggle('on', x === b && !x.classList.contains('on'))); onChange(); }); const i = $('#bkrs'); i && i.addEventListener('input', onChange); }
const bkReasonVal = () => { const c = $('[data-rs].on'), d = ($('#bkrs') || {}).value; return [c ? c.dataset.rs : '', (d || '').trim()].filter(Boolean).join(': '); };
const bkFoot = (lab, icon, cls = 'pri') => `<div class="modal-f"><span class="tiny muted grow" id="bksum"></span><button class="btn lg" data-close>${esc(t('Cancel'))}</button><button class="btn ${cls} lg" id="bkok">${ic(icon)}<span id="bkokl">${esc(lab)}</span></button></div>`;

/* ---------- undo, audit, digest ---------- */
const bkSnap = ok => ({ tasks: ok.map(tk => JSON.parse(JSON.stringify(tk))), n: S.notifs.length });
function bkRestore(s) { s.tasks.forEach(o => { const tk = byId(o.id); if (!tk) return; Object.keys(tk).forEach(k => delete tk[k]); Object.assign(tk, o); }); S.notifs.splice(0, S.notifs.length - s.n); }
function bkDigest(map, text) { Object.entries(map).forEach(([to, ids]) => { if (to && to !== S.me) S.notifs.unshift({ at: nowISO(), text: text(ids.length) + ': ' + ids.join(', '), task: ids[0], un: true, to }); }); }
const bkPush = (map, to, id) => { if (to) (map[to] = map[to] || []).push(id); };
function bkDone(snap, msg) {
  S.sel.clear(); BK.last = null; render();
  $$('.bk-undo').forEach(x => x.remove());
  const el = document.createElement('div'); el.className = 'bk-undo'; el._t0 = Date.now();
  el.innerHTML = `${ic('check')}<span class="grow"></span><button class="bk-u">${esc(L2('Undo', 'تراجع'))}</button><button class="bk-ux" aria-label="Dismiss">${ic('x', 's')}</button><i class="bk-t"></i>`;
  el.querySelector('span').textContent = msg;
  document.body.appendChild(el); S.bkUndoEl = el;
  const done = () => { clearTimeout(tm); el.remove(); if (S.bkUndoEl === el) S.bkUndoEl = null; };
  const tm = setTimeout(done, 10000);
  el.querySelector('.bk-u').onclick = () => { bkRestore(snap); done(); render(); toast(L2('Undone — tasks restored', 'تم التراجع واستعادة المهام'), 'undo'); };
  el.querySelector('.bk-ux').onclick = done;
}

/* ---------- assign / reassign: one person or auto-distribute ---------- */
function bkPlan(ok, cands) {
  const add = {}; cands.forEach(c => add[c] = 0);
  const plan = {};
  ok.slice().sort((a, b) => new Date(a.due) - new Date(b.due)).forEach(tk => {
    let best = null, bs = -1e9;
    cands.filter(c => c !== bkCur(tk)).forEach(c => { const p = asProfile(tk, c, bkLvl()); const s = p.score - add[c] * 30 / p.cap; if (s > bs) { bs = s; best = c; } });
    best = best || cands[0]; add[best]++; plan[tk.id] = best;
  });
  return plan;
}
function bkAssign(tk, to, reason) {
  const n = nowISO(), from = bkCur(tk), re = !!from;
  if (from === to) return false;
  if (role() === 'dm') { tk.tl = to; tk.tlPlanned = to; if (!re) { tk.stage = 2; tk.status = 'assigned'; tk.stepDates[1] = n; } }
  else { tk.officer = to; if (!re) { tk.stage = 3; tk.status = 'inprogress'; tk.stepDates[2] = n; tk.version = tk.version || 'v0.1'; } }
  log(tk, (re ? 'Reassigned in bulk to ' : 'Assigned in bulk to ') + PEOPLE[to].name + (role() === 'dm' ? ' (Team Lead)' : '') + (re ? ' — was ' + PEOPLE[from].name : '') + (reason ? ' · reason: ' + reason : ''));
  if (owner(tk) === to) tk.newFor = to;
  return true;
}
function bkAssignModal() {
  const { ok, skip, n } = bkSplit('assign'), lvl = bkLvl(), cands = bkCands(), ref = ok.slice().sort((a, b) => new Date(a.due) - new Date(b.due))[0];
  const re = ok.filter(bkCur), mode = S.bkMode || 'one';
  const prof = c => { const ps = ok.map(tk => asProfile(tk, c, lvl)), p = asProfile(ref, c, lvl), takes = ok.filter(tk => bkCur(tk) !== c).length; return { id: c, p, takes, clash: ps.some(x => x.clash), fit: ps.filter(x => x.fit).length, score: Math.round(ps.reduce((s, x) => s + x.score, 0) / ps.length - takes * 30 / p.cap) }; };
  const profs = cands.map(prof), best = profs.filter(x => !x.clash && x.takes).sort((a, b) => b.score - a.score)[0] || profs.filter(x => x.takes)[0] || profs[0];
  const lf = v => String(Math.round(v * 100) / 100);
  const st = x => { const after = (x.p.load + x.takes) / x.p.cap; return x.clash ? [L2('Leave in this window', 'إجازة خلال الفترة'), 'warn'] : after > 1 ? [L2('Over capacity', 'فوق السعة'), 'err'] : after >= .8 ? [L2('Busy', 'مشغول'), 'warn'] : [L2('Available', 'متاح'), 'ok']; };
  const capBar = (cur, add, cap) => `<div class="bk-cap"><i style="width:${Math.min(100, cur / cap * 100)}%"></i><i class="add" style="width:${Math.max(0, Math.min(100 - cur / cap * 100, add / cap * 100))}%"></i></div>`;
  const one = () => profs.slice().sort((a, b) => (b === best) - (a === best) || b.score - a.score).map(x => { const s = st(x); return `<label class="bk-p ${x === best ? 'sel' : ''}"><input type="radio" name="bkto" value="${x.id}" ${x === best ? 'checked' : ''}>${av(x.id, 'lg')}<div class="grow"><div class="row" style="gap:6px;flex-wrap:wrap"><b>${esc(nm(x.id))}</b>${x === best ? `<span class="as-rec">${SPARK(11)}${esc(L2('Recommended', 'موصى به'))}</span>` : ''}</div><div class="tiny muted">${esc(ptitle(x.id))}${lvl === 'officer' && x.fit ? ` · ${esc(L2(`skills fit ${x.fit} of ${ok.length}`, `المهارات تناسب ${x.fit} من ${ok.length}`))}` : ''}</div>${workSummary(x.p, lvl)}</div>
      <div class="bk-free"><small>${esc(L2('Free from', 'متاح من'))}</small><b>${(x.p.free - Date.now()) / DAY < .5 ? esc(L2('Now', 'الآن')) : fdate(x.p.free.toISOString())}</b></div><div class="bk-pl"><div class="row between tiny"><span>${x.takes ? `<span class="add-n">+${nTasks(x.takes)}</span>` : `<span class="muted">${esc(L2('No change', 'بلا تغيير'))}</span>`}</span><span class="as-st ${s[1]}">${esc(s[0])}</span></div>${capBar(x.p.load, x.takes, x.p.cap)}</div></label>`; }).join('');
  const auto = plan => { const add = {}; Object.entries(plan).forEach(([id, c]) => { if (bkCur(byId(id)) !== c) add[c] = (add[c] || 0) + 1; });
    const sum = profs.filter(x => add[x.id]).map(x => `<span class="bk-ad">${av(x.id, 'sm')}<b>${esc(bkFirst(x.id))}</b><span class="add-n">+${add[x.id]}</span><span class="${x.p.load + add[x.id] > x.p.cap ? 'bk-over' : 'muted'}">→ ${lf(x.p.load + add[x.id])}/${x.p.cap}</span>${x.clash ? `<span class="bk-lv" title="${esc(L2('Leave during this window', 'إجازة خلال الفترة'))}">${ic('alert', 's')}</span>` : ''}</span>`).join('');
    return `<div class="bk-adsum">${sum}</div><div class="bk-at">${ok.map(tk => `<div class="bk-ar">${tchip(tk)}<div class="grow ell"><b>${tk.id}</b> <span class="muted">${esc(cn(tk))}</span><div class="tiny muted">${esc(L2('due', 'الاستحقاق'))} ${fdate(tk.due)}${bkCur(tk) ? ` · ${esc(L2('now with', 'حالياً لدى'))} ${esc(nm(bkCur(tk)))}` : ''}</div></div>${ic(isAr() ? 'left' : 'right', 's')}<select class="in bk-sel" data-tk="${tk.id}">${cands.map(c => `<option value="${c}" ${plan[tk.id] === c ? 'selected' : ''}>${esc(nm(c))}${c === bkCur(tk) ? ' (' + L2('current', 'الحالي') + ')' : ''}</option>`).join('')}</select></div>`).join('')}</div>`; };
  let plan = bkPlan(ok, cands);
  modal(`${bkHead(role() === 'dm' ? L2('Assign Team Lead', 'إسناد إلى قائد فريق') : L2('Assign to officers', 'إسناد إلى الأخصائيين'), 'userplus', ok.length, n)}
    <div class="modal-b bk-b-w">${bkChips(ok)}${bkSkipped(skip)}
      <div class="row between" style="gap:10px;flex-wrap:wrap"><div class="seg bk-mode">${[['one', L2('One person', 'شخص واحد')], ['auto', L2('Auto-distribute by workload', 'توزيع تلقائي حسب العبء')]].map(m => `<button data-bkmode="${m[0]}" class="${mode === m[0] ? 'on' : ''}">${m[0] === 'auto' ? SPARK(12) : ''}${esc(m[1])}</button>`).join('')}</div><button type="button" class="wl-link" data-wlhelp="${lvl}"><span class="wl-q i">?</span>${esc(L2('How is workload calculated?', 'كيف يُحسب العبء؟'))}</button></div>
      <div id="bkpick">${mode === 'one' ? one() : auto(plan)}</div>
      ${re.length ? bkReason([['Officer on leave', 'الأخصائي في إجازة'], ['Rebalancing workload', 'إعادة توازن العبء'], ['Skills match', 'مطابقة المهارات']].map(o => role() === 'dm' && o[0] === 'Officer on leave' ? ['Team Lead on leave', 'قائد الفريق في إجازة'] : o), true) : ''}
    </div>${bkFoot('', 'userplus')}`, 'nt bk-modal');
  const sync = () => {
    const m = $('.bk-mode .on').dataset.bkmode, r = bkReasonVal(), need = re.length && !r;
    let lab, sum;
    if (m === 'one') { const v = ($('[name="bkto"]:checked') || {}).value; $$('.bk-p').forEach(l => l.classList.toggle('sel', l.querySelector('input').checked)); const x = profs.find(p => p.id === v); lab = v ? L2(`Assign ${nTasks(x.takes)} to ${bkFirst(v)}`, `إسناد ${nTasks(x.takes)} إلى ${bkFirst(v)}`) : '…'; sum = x && x.takes < ok.length ? L2(`${ok.length - x.takes} already with ${bkFirst(v)} — unchanged`, `${ok.length - x.takes} لدى ${bkFirst(v)} أصلاً — بلا تغيير`) : ''; $('#bkok').disabled = !v || !x.takes || need; }
    else { $$('.bk-sel').forEach(s => plan[s.dataset.tk] = s.value); const k = ok.filter(tk => bkCur(tk) !== plan[tk.id]).length, ppl = new Set(Object.values(plan)).size; lab = isAr() ? `إسناد ${nTasks(k)} إلى ${nPpl(ppl)}` : `Assign ${nTasks(k)} to ${nPpl(ppl)}`; sum = L2('Adjust any line before applying', 'يمكنك تعديل أي سطر قبل التطبيق'); $('#bkok').disabled = !k || need; }
    $('#bkokl').textContent = lab; $('#bksum').textContent = need ? L2('Choose a reason for the reassignment', 'اختر سبب إعادة الإسناد') : sum;
  };
  const wire = () => { $('#bkpick').onchange = e => { if (e.target.matches('.bk-sel')) { plan[e.target.dataset.tk] = e.target.value; $('#bkpick').innerHTML = auto(plan); wire(); } sync(); }; };
  $$('[data-bkmode]').forEach(b => b.onclick = () => { S.bkMode = b.dataset.bkmode; $$('[data-bkmode]').forEach(x => x.classList.toggle('on', x === b)); $('#bkpick').innerHTML = S.bkMode === 'one' ? one() : auto(plan); wire(); sync(); });
  bkReasonWire(sync); wire(); sync();
  $('#bkok').onclick = () => {
    const m = $('.bk-mode .on').dataset.bkmode, v = ($('[name="bkto"]:checked') || {}).value, reason = bkReasonVal(), snap = bkSnap(ok), dig = {}; let k = 0;
    ok.forEach(tk => { const to = m === 'one' ? v : plan[tk.id]; if (bkAssign(tk, to, reason)) { k++; bkPush(dig, to, tk.id); } });
    bkDigest(dig, c => `${PEOPLE[S.me].name} assigned you ${nTasks(c)}`);
    closeModal();
    const ppl = Object.keys(dig);
    bkDone(snap, ppl.length === 1 ? L2(`${nTasks(k)} assigned to ${nm(ppl[0])}`, `أُسندت ${nTasks(k)} إلى ${nm(ppl[0])}`) : (isAr() ? `وُزعت ${nTasks(k)} على ${nPpl(ppl.length)}` : `${nTasks(k)} distributed across ${nPpl(ppl.length)}`));
  };
}

/* ---------- hold / resume ---------- */
const BK_HOLD = [['Awaiting client', 'بانتظار العميل'], ['Awaiting RM / PM', 'بانتظار مدير العلاقة / المحفظة'], ['Awaiting dependent report', 'بانتظار تقرير مرتبط'], ['Awaiting site visit', 'بانتظار زيارة الموقع']];
function bkHoldModal() {
  const { ok, skip, n } = bkSplit('hold'), clients = new Set(ok.map(tk => tk.client)).size;
  modal(`${bkHead(L2('Put on hold', 'إيقاف مؤقت'), 'pause', ok.length, n)}<div class="modal-b bk-b-w">${bkChips(ok)}${bkSkipped(skip)}
    <div class="banner info">${ic('clock')}<span class="t tiny">${esc(L2('The SLA clock pauses on every task until it is resumed; the paused time is added back to the due date.', 'يتوقف عداد مستوى الخدمة لكل مهمة حتى الاستئناف، وتُضاف مدة الإيقاف إلى تاريخ الاستحقاق.'))}</span></div>
    ${clients > 1 ? `<div class="banner warn">${ic('alert')}<span class="t tiny">${esc(L2(`These tasks belong to ${clients} different clients. Make sure they are all waiting on the same input.`, `تعود هذه المهام إلى ${clients} عملاء مختلفين. تأكد أنها جميعاً بانتظار المدخل نفسه.`))}</span></div>` : ''}
    ${bkReason(BK_HOLD, true)}</div>${bkFoot(L2(`Hold ${nTasks(ok.length)}`, `إيقاف ${nTasks(ok.length)}`), 'pause')}`, 'nt bk-modal');
  const sync = () => { $('#bkok').disabled = !bkReasonVal(); $('#bksum').textContent = bkReasonVal() ? '' : L2('A reason is required', 'السبب مطلوب'); };
  bkReasonWire(sync); sync();
  $('#bkok').onclick = () => {
    const r = bkReasonVal(), snap = bkSnap(ok), dig = {}, at = nowISO();
    ok.forEach(tk => { tk.holdPrev = tk.status; tk.holdAt = at; tk.status = 'onhold'; tk.hold = r; log(tk, 'SLA paused in bulk — ' + r); bkPush(dig, owner(tk) || tk.officer, tk.id); });
    bkDigest(dig, c => `${PEOPLE[S.me].name} paused ${nTasks(c)} of yours (${r})`);
    closeModal(); bkDone(snap, L2(`${nTasks(ok.length)} on hold · SLA paused`, `${nTasks(ok.length)} موقوفة · مستوى الخدمة متوقف`));
  };
}
function bkResumeModal() {
  const { ok, skip, n } = bkSplit('resume');
  modal(`${bkHead(L2('Resume', 'استئناف'), 'play', ok.length, n)}<div class="modal-b bk-b-w">${bkChips(ok)}${bkSkipped(skip)}
    <div class="banner info">${ic('clock')}<span class="t tiny">${esc(L2('The SLA clock restarts and each due date moves out by the time the task was paused.', 'يُستأنف عداد مستوى الخدمة ويُمدّد تاريخ استحقاق كل مهمة بمدة إيقافها.'))}</span></div></div>${bkFoot(L2(`Resume ${nTasks(ok.length)}`, `استئناف ${nTasks(ok.length)}`), 'play')}`, 'nt bk-modal');
  $('#bkok').onclick = () => {
    const snap = bkSnap(ok), dig = {};
    ok.forEach(tk => { const days = tk.holdAt ? Math.max(0, Math.ceil((Date.now() - new Date(tk.holdAt)) / DAY)) : 1; tk.status = tk.holdPrev || ({ 1: 'received', 2: 'assigned' }[tk.stage] || 'inprogress'); tk.hold = null; delete tk.holdPrev; delete tk.holdAt; tk.due = new Date(new Date(tk.due).getTime() + days * DAY).toISOString(); log(tk, 'SLA resumed in bulk' + (days ? ' — due date extended by ' + days + ' day' + (days > 1 ? 's' : '') : '')); bkPush(dig, owner(tk) || tk.officer, tk.id); });
    bkDigest(dig, c => `${PEOPLE[S.me].name} resumed ${nTasks(c)} of yours`);
    closeModal(); bkDone(snap, L2(`${nTasks(ok.length)} resumed · SLA running`, `استُؤنفت ${nTasks(ok.length)} · مستوى الخدمة يعمل`));
  };
}

/* ---------- priority ---------- */
function bkPrioPop(b) {
  const { ok, n } = bkSplit('prio');
  const p = pop(b, `<div class="menu bk-menu"><div class="bk-mh tiny muted">${esc(ok.length < n ? L2(`Applies to ${ok.length} of ${n}`, `ينطبق على ${ok.length} من ${n}`) : L2(`Set priority for ${nTasks(ok.length)}`, `تحديد أولوية ${nTasks(ok.length)}`))}</div>${['critical', 'high', 'medium', 'low'].map(x => `<button data-bkp="${x}">${prio(x)}</button>`).join('')}</div>`, 220);
  p.onclick = e => {
    const x = e.target.closest('[data-bkp]'); if (!x) return; closePop();
    const v = x.dataset.bkp, chg = ok.filter(tk => tk.priority !== v); if (!chg.length) { toast(L2('Priority unchanged', 'لم تتغير الأولوية'), 'info'); return; }
    const snap = bkSnap(chg);
    chg.forEach(tk => { log(tk, 'Priority changed in bulk: ' + PRL[tk.priority] + ' → ' + PRL[v]); tk.priority = v; });
    bkDone(snap, L2(`Priority set to ${PRL[v]} on ${nTasks(chg.length)}`, `عُيّنت الأولوية «${I18N.ar[v]}» لـ ${nTasks(chg.length)}`));
  };
}

/* ---------- export ---------- */
function bkRows(L) { return [['ID', 'Task', 'Type', 'Department', 'Client', 'Status', 'Stage', 'Current owner', 'Priority', 'Due', 'SLA']].concat(L.map(x => [x.id, x.title || TYPES[x.type].en + ' — ' + CLIENTS[x.client].en, TYPES[x.type].short, x.dept, CLIENTS[x.client].en, STL[vst(x)], STEPS[x.stage].en, PEOPLE[owner(x)] ? PEOPLE[owner(x)].name : '—', PRL[x.priority], x.due.slice(0, 10), slaOf(x).c === 'pause' ? 'Paused' : slaOf(x).c === 'late' ? Math.abs(slaOf(x).d) + 'd overdue' : slaOf(x).d + 'd left'])); }
function bkExportPop(b) {
  const p = pop(b, `<div class="menu bk-menu"><div class="bk-mh tiny muted">${esc(L2(`Export ${nTasks(S.sel.size)}`, `تصدير ${nTasks(S.sel.size)}`))}</div><button data-bkx="csv">${ic('table', 's')}Excel (.csv)</button><button data-bkx="pdf">${ic('pdf', 's')}PDF</button></div>`, 200);
  p.onclick = async e => {
    const x = e.target.closest('[data-bkx]'); if (!x) return; closePop();
    const L = [...S.sel].map(byId).filter(Boolean).sort((a, b) => urg(a) - urg(b)), rows = bkRows(L), stamp = new Date().toISOString().slice(0, 10);
    if (x.dataset.bkx === 'csv') return saveFile(`studies-tasks-${stamp}.csv`, '﻿' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n'));
    try { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); } catch (err) { toast(L2('Could not load the PDF generator', 'تعذّر تحميل مولّد PDF'), 'alert'); return; }
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' }), W = [70, 190, 48, 40, 120, 70, 70, 90, 48, 58, 62], X = W.reduce((a, w, i) => (a.push(a[i] + w), a), [28]);
    doc.setFontSize(14); doc.text('Studies Task Center — task export', 28, 36); doc.setFontSize(8); doc.setTextColor(110); doc.text(`${L.length} tasks · exported by ${PEOPLE[S.me].name} · ${new Date().toLocaleString('en-GB')}`, 28, 50); doc.setTextColor(20);
    let y = 74;
    rows.forEach((r, i) => { if (y > 560) { doc.addPage(); y = 40; } if (!i) { doc.setFillColor(30, 30, 30); doc.rect(24, y - 11, 794, 16, 'F'); doc.setTextColor(255); } else if (i % 2) { doc.setFillColor(246, 248, 244); doc.rect(24, y - 11, 794, 16, 'F'); } r.forEach((c, j) => doc.text(doc.splitTextToSize(String(c), W[j] - 6)[0], X[j], y)); if (!i) doc.setTextColor(20); y += 16; });
    saveFile(`studies-tasks-${stamp}.pdf`, doc.output('blob'));
  };
}

/* ---------- cancel / withdraw (DM only) ---------- */
function bkCancelModal() {
  const { ok, skip, n } = bkSplit('cancel');
  modal(`${bkHead(L2('Cancel / withdraw', 'إلغاء / سحب'), 'no', ok.length, n)}<div class="modal-b bk-b-w">${bkChips(ok)}${bkSkipped(skip)}
    <div class="banner warn">${ic('alert')}<span class="t tiny">${esc(L2('Cancelled tasks leave every queue and stop their SLA. They stay in the audit log, and you can undo for 10 seconds.', 'تخرج المهام الملغاة من كل القوائم ويتوقف مستوى الخدمة. تبقى في سجل التدقيق، ويمكن التراجع خلال 10 ثوانٍ.'))}</span></div>
    ${bkReason([['Loan withdrawn', 'سُحب طلب التمويل'], ['Duplicate request', 'طلب مكرر'], ['Requester cancelled', 'ألغاه مقدم الطلب']], true)}</div>${bkFoot(L2(`Cancel ${nTasks(ok.length)}`, `إلغاء ${nTasks(ok.length)}`), 'no', 'danger')}`, 'nt bk-modal');
  const sync = () => { $('#bkok').disabled = !bkReasonVal(); $('#bksum').textContent = bkReasonVal() ? '' : L2('A reason is required', 'السبب مطلوب'); };
  bkReasonWire(sync); sync();
  $('#bkok').onclick = () => {
    const r = bkReasonVal(), snap = bkSnap(ok), dig = {};
    ok.forEach(tk => { bkPush(dig, owner(tk) || tk.officer, tk.id); bkPush(dig, tk.requester, tk.id); tk.archived = true; tk.cancelled = { by: S.me, at: nowISO(), reason: r }; log(tk, 'Cancelled / withdrawn in bulk · reason: ' + r); });
    bkDigest(dig, c => `${PEOPLE[S.me].name} cancelled ${nTasks(c)} (${r})`);
    closeModal(); bkDone(snap, L2(`${nTasks(ok.length)} cancelled`, `أُلغيت ${nTasks(ok.length)}`));
  };
}

/* ---------- keep selection, bar and undo toast across renders ---------- */
const _renderBk = render;
render = function () {
  if (S.selFor !== S.me) { S.sel.clear(); S.selFor = S.me; BK.last = null; }
  if (!bkOn()) S.sel.clear();
  _renderBk();
  if (bkOn()) { const ids = new Set($$('[data-bx]').map(b => b.dataset.bx)); [...S.sel].forEach(id => ids.has(id) || S.sel.delete(id)); }
  if (S.bkUndoEl && !S.bkUndoEl.isConnected) { const t = S.bkUndoEl.querySelector('.bk-t'); t && (t.style.animationDelay = -(Date.now() - S.bkUndoEl._t0) + 'ms'); document.body.appendChild(S.bkUndoEl); }
  syncSel();
};
