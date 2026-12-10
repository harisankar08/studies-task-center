/* ---------- Task Center v3 + inline editing ----------
   • Scope: officers see their own tasks; TL / DM / Director pick "My tasks" or "My team tasks" from a ghost dropdown.
   • Toolbar: longer search, Filters (side panel), chips, Group by (TL / DM / Director only), scope dropdown.
   • Filter panel: type, priority, current owner, status, created date range, due date range, SLA breached.
   • Inline editing on the task page (TL / DM / Director, own department, not approved):
     title, description, priority, due date, type (until work starts), client, requester, tags. Every change is logged. */
P.edit = 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4';
const tcMgr = () => role() !== 'officer';
const tcTeamL = () => L3('My team tasks', 'مهام فريقي');

/* scope: TL "team" = tasks they lead or their officers hold */
const _visibleTC = visible;
visible = function () {
  const r = role();
  if (r === 'officer') return _visibleTC();
  if (S.mine || r !== 'tl') return _visibleTC();
  const team = new Set(Object.keys(PEOPLE).filter(id => PEOPLE[id].team === S.me));
  return _visibleTC().filter(x => (x.tl || x.tlPlanned) === S.me || team.has(x.officer));
};

/* ---------- advanced filters ---------- */
const FF0 = () => ({ types: [], prios: [], owners: [], sts: [], cf: '', ct: '', df: '', dt: '', br: '' });
S.ff = S.ff || FF0(); if (S.ff.br === 'any') S.ff.br = '';
const ffCount = f => ['types', 'prios', 'owners', 'sts'].reduce((a, k) => a + (f[k].length ? 1 : 0), 0) + (f.cf || f.ct ? 1 : 0) + (f.df || f.dt ? 1 : 0) + (f.br ? 1 : 0);
const ffDay = (iso, from, to) => { const d = iso.slice(0, 10); return (!from || d >= from) && (!to || d <= to); };
function ffMatch(x, f = S.ff) {
  if (f.types.length && !f.types.includes(x.type)) return false;
  if (f.prios.length && !f.prios.includes(x.priority)) return false;
  if (f.owners.length && !f.owners.includes(owner(x) || x.officer || 'none')) return false;
  if (f.sts.length && !f.sts.includes(vst(x))) return false;
  if ((f.cf || f.ct) && !ffDay(x.received, f.cf, f.ct)) return false;
  if ((f.df || f.dt) && !ffDay(x.due, f.df, f.dt)) return false;
  if (f.br) { const late = slaOf(x).c === 'late' || (x.status === 'approved' && x.stepDates[7] && x.stepDates[7] > x.due); if ((f.br === 'yes') !== !!late) return false; }
  return true;
}
const _filteredTC = filtered;
filtered = function () { return _filteredTC().filter(x => ffMatch(x)); };

function ffOpts() {
  const d = me().dept, base = _visibleTC();
  const types = Object.keys(TYPES).filter(k => TYPES[k].dept === d || TYPES[k].dept === 'ANY' || base.some(x => x.type === k));
  const owners = [...new Set(base.map(x => owner(x) || x.officer || 'none'))].sort((a, b) => a === 'none' ? 1 : b === 'none' ? -1 : nm(a).localeCompare(nm(b)));
  const sts = VSTATUS.filter(s => base.some(x => vst(x) === s));
  return { types, owners, sts };
}
function ffPanel() {
  const f = JSON.parse(JSON.stringify(S.ff)), O = ffOpts(), iso = d => d.toISOString().slice(0, 10), td = new Date(), add = n => iso(new Date(Date.now() + n * DAY));
  const mStart = iso(new Date(td.getFullYear(), td.getMonth(), 1)), mEnd = iso(new Date(td.getFullYear(), td.getMonth() + 1, 0));
  const isOn = (k, v) => k === 'br1' ? f.br === v : f[k].includes(v);
  const tg = (k, v, lab, cls = '') => `<button type="button" class="ff-t ${cls} ${isOn(k, v) ? 'on' : ''}" data-fft="${k}" data-v="${esc(v)}" aria-pressed="${isOn(k, v)}">${lab}</button>`;
  const sec = (title, body, k, extra = '') => `<section class="ff-sec" data-sec="${k}"><div class="ff-sh"><b>${esc(title)}</b>${extra}<span class="grow"></span><button type="button" class="ff-clr" data-ffclr="${k}">${esc(L3('Clear', 'مسح'))}</button></div>${body}</section>`;
  const dates = (k, a, b, pres) => `<div class="ff-dr"><label><span>${esc(L3('From', 'من'))}</span><input class="in" type="date" data-ffd="${a}" value="${f[a]}"></label><label><span>${esc(L3('To', 'إلى'))}</span><input class="in" type="date" data-ffd="${b}" value="${f[b]}"></label></div><div class="ff-pre">${pres.map(p => `<button type="button" class="ff-t sm" data-ffpre="${a},${b},${p[1]},${p[2]}">${esc(p[0])}</button>`).join('')}</div>`;
  const html = `<div class="ff-scrim" data-ffclose></div><aside class="ff" role="dialog" aria-label="${esc(L3('Filters', 'التصفية'))}">
    <div class="ff-h"><div><b>${esc(L3('Filters', 'التصفية'))}</b><div class="tiny muted" id="ffsub"></div></div><button class="x" data-ffclose aria-label="Close">${ic('x')}</button></div>
    <div class="ff-b">
      ${sec(L3('SLA breached', 'تجاوز مستوى الخدمة'), `<div class="ff-tg">${tg('br1', 'yes', `<i class="ff-dot err"></i>${esc(L3('Yes — breached', 'نعم — متجاوزة'))}`)}${tg('br1', 'no', `<i class="ff-dot ok"></i>${esc(L3('No — within SLA', 'لا — ضمن المدة'))}`)}</div>`, 'br')}
      ${sec(L3('Priority', 'الأولوية'), `<div class="ff-tg">${['critical', 'high', 'medium', 'low'].map(p => tg('prios', p, prio(p))).join('')}</div>`, 'prios')}
      ${sec(L3('Type', 'النوع'), `<div class="ff-tg">${O.types.map(k => tg('types', k, `<span class="tchip dept-${me().dept}">${esc(TYPES[k].short)}</span>${esc(tyl(k))}`)).join('')}</div>`, 'types')}
      ${sec(L3('Status', 'الحالة'), `<div class="ff-tg">${O.sts.map(s => tg('sts', s, `<i class="ff-dot st-${s}"></i>${esc(stl(s))}`)).join('')}</div>`, 'sts')}
      ${sec(L3('Current owner', 'المسؤول الحالي'), `${O.owners.length > 6 ? `<label class="srch ff-os">${ic('search', 's')}<input id="ffoq" placeholder="${esc(L3('Search people…', 'ابحث عن شخص…'))}"></label>` : ''}<div class="ff-ol">${O.owners.map(id => `<button type="button" class="ff-o ${f.owners.includes(id) ? 'on' : ''}" data-fft="owners" data-v="${id}" data-oq="${esc(normQ(id === 'none' ? 'unassigned غير مسند' : nm(id) + ' ' + PEOPLE[id].name))}">${id === 'none' ? `<span class="ff-na">?</span>` : av(id, 'sm')}<span class="grow ell">${esc(id === 'none' ? L3('Unassigned', 'غير مسند') : nm(id))}</span><span class="ff-ck">${ic('check', 's')}</span></button>`).join('')}</div>`, 'owners')}
      ${sec(L3('Created date', 'تاريخ الإنشاء'), dates('created', 'cf', 'ct', [[L3('Last 7 days', 'آخر 7 أيام'), add(-7), iso(td)], [L3('Last 30 days', 'آخر 30 يوماً'), add(-30), iso(td)], [L3('This month', 'هذا الشهر'), mStart, mEnd]]), 'created')}
      ${sec(L3('Due date', 'تاريخ الاستحقاق'), dates('due', 'df', 'dt', [[L3('Overdue', 'متأخرة'), '', add(-1)], [L3('Next 7 days', 'خلال 7 أيام'), iso(td), add(7)], [L3('This month', 'هذا الشهر'), mStart, mEnd]]), 'due')}
    </div>
    <div class="ff-f"><button class="btn" data-ffreset>${esc(L3('Reset all', 'مسح الكل'))}</button><button class="btn pri" data-ffapply></button></div></aside>`;
  const w = document.createElement('div'); w.className = 'ff-w'; w.innerHTML = html; document.body.appendChild(w);
  requestAnimationFrame(() => w.classList.add('in'));
  const sync = () => {
    w.querySelectorAll('[data-fft]').forEach(b => { const k = b.dataset.fft, on = k === 'br1' ? f.br === b.dataset.v : f[k].includes(b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    w.querySelectorAll('[data-ffd]').forEach(i => i.value = f[i.dataset.ffd]);
    const n = _filteredTC().filter(x => ffMatch(x, f)).length, c = ffCount(f);
    w.querySelector('[data-ffapply]').textContent = isAr() ? `عرض ${n} مهمة` : `Show ${n} task${n === 1 ? '' : 's'}`;
    w.querySelector('#ffsub').textContent = c ? (isAr() ? `${c} مفعّلة` : `${c} active`) : L3('None applied', 'لا شيء مفعّل');
    w.querySelectorAll('.ff-sec').forEach(sc => { const k = sc.dataset.sec, on = k === 'br' ? !!f.br : k === 'created' ? !!(f.cf || f.ct) : k === 'due' ? !!(f.df || f.dt) : f[k].length; sc.classList.toggle('act', !!on); });
  };
  const close = () => { w.classList.remove('in'); setTimeout(() => w.remove(), 180); document.removeEventListener('keydown', esc1); };
  const esc1 = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc1);
  w.addEventListener('change', e => { const el = e.target; if (el.dataset.ffd) { f[el.dataset.ffd] = el.value; sync(); } });
  w.addEventListener('input', e => { if (e.target.id === 'ffoq') { const v = normQ(e.target.value); w.querySelectorAll('[data-oq]').forEach(x => x.hidden = v && !x.dataset.oq.includes(v)); } });
  w.addEventListener('click', e => {
    const b = e.target.closest('[data-ffclose],[data-fft],[data-ffclr],[data-ffreset],[data-ffapply],[data-ffpre]'); if (!b) return; e.stopPropagation(); const d = b.dataset;
    if (d.ffclose != null) return close();
    if (d.fft) { const k = d.fft, v = d.v; if (k === 'br1') f.br = f.br === v ? '' : v; else f[k] = f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v]; }
    if (d.ffpre) { const [a, z, from, to] = d.ffpre.split(','); f[a] = from; f[z] = to; }
    if (d.ffclr) { if (d.ffclr === 'created') f.cf = f.ct = ''; else if (d.ffclr === 'due') f.df = f.dt = ''; else if (d.ffclr === 'br') f.br = ''; else f[d.ffclr] = []; }
    if (d.ffreset != null) Object.assign(f, FF0());
    if (d.ffapply != null) { const had = ffCount(S.ff), c = ffCount(f); S.ff = f; close(); render(); toast(c ? (isAr() ? `طُبّقت ${c} ${c === 1 ? 'تصفية' : 'تصفيات'}` : `${c} filter${c === 1 ? '' : 's'} applied successfully`) : had ? L3('Filters cleared', 'مُسحت التصفية') : L3('No filters applied', 'لا توجد تصفية'), c || had ? 'check' : 'info'); return; }
    sync();
  });
  sync(); setTimeout(() => { const fb = w.querySelector('.ff-h .x'); fb && fb.focus(); }, 50);
}
function ffChips() {
  const f = S.ff, C = [], ch = (lab, k, v) => C.push(`<button class="fchip" data-ffx="${k}${v != null ? ':' + esc(v) : ''}">${lab}${ic('x', 's')}</button>`);
  f.types.forEach(k => ch(esc(tyl(k)), 'types', k)); f.prios.forEach(p => ch(esc(isAr() ? I18N.ar[p] : PRL[p]), 'prios', p));
  f.owners.forEach(id => ch(esc(id === 'none' ? L3('Unassigned', 'غير مسند') : nm(id)), 'owners', id)); f.sts.forEach(s => ch(esc(stl(s)), 'sts', s));
  const dr = (a, b) => (a ? fdate(a + 'T12:00') : '…') + ' – ' + (b ? fdate(b + 'T12:00') : '…');
  if (f.cf || f.ct) ch(esc(L3('Created ', 'أُنشئت ') + dr(f.cf, f.ct)), 'created'); if (f.df || f.dt) ch(esc(L3('Due ', 'تستحق ') + dr(f.df, f.dt)), 'due');
  if (f.br) ch(esc(f.br === 'yes' ? L3('SLA breached', 'تجاوزت مستوى الخدمة') : L3('SLA not breached', 'ضمن مستوى الخدمة')), 'br');
  return C.join('') + (C.length > 1 ? `<button class="fchip clr" data-ffx="all">${esc(L3('Clear all', 'مسح الكل'))}</button>` : '');
}

/* ---------- Task Center toolbar ---------- */
const _tcPageTC = tcPage;
tcPage = function () {
  if (role() === 'officer') S.mine = false;
  const h = _tcPageTC(), i = h.indexOf('<div class="tc-tools">'); if (i < 0) return h;
  let depth = 0, j = i; const re = /<div\b|<\/div>/g; re.lastIndex = i;
  for (let m; (m = re.exec(h));) { depth += m[0] === '</div>' ? -1 : 1; if (!depth) { j = re.lastIndex; break; } }
  const oldChips = ['dept', 'type', 'prio'].filter(k => S.f[k] !== 'all').map(k => `<button class="fchip" data-fset="${k}:all">${esc(({ dept: v => v, type: tyl, prio: v => isAr() ? I18N.ar[v] : PRL[v] })[k](S.f[k]))}${ic('x', 's')}</button>`).join('');
  const n = ffCount(S.ff);
  const tools = `<div class="tc-tools">
    <label class="srch tc-srch">${ic('search', 's')}<input id="tcq" placeholder="${esc(L3('Search by task ID, client, type or person…', 'ابحث برقم المهمة أو العميل أو النوع أو الشخص…'))}" value="${esc(S.q)}"></label>
    <button class="fbtn2 ${n ? 'on' : ''}" data-ffopen>${ic('filter', 's')}${esc(L3('Filters', 'التصفية'))}${n ? `<span class="n">${n}</span>` : ''}</button>
    <span class="grow"></span>
    ${S.view === 'list' ? `<span class="glab">${esc(t('Group by'))}</span><div class="seg sm">${[['status', t('Status')], tcMgr() ? ['owner', isAr() ? 'المسؤول' : 'Owner'] : null, ['type', t('Type')], ['none', L3('None', 'بدون')]].filter(Boolean).map(g => `<button data-fset="group:${g[0]}" class="${S.group === g[0] ? 'on' : ''}">${esc(g[1])}</button>`).join('')}</div>` : ''}
    ${tcMgr() ? `<button class="btn ghost tc-scope" data-scopedd aria-haspopup="menu">${ic(S.mine ? 'inbox' : 'users', 's')}${esc(S.mine ? L3('My tasks', 'مهامي') : tcTeamL())}${ic('down', 's')}</button>` : ''}</div>
    ${spaceChip() || oldChips || n ? `<div class="tc-chips">${spaceChip()}${oldChips}${ffChips()}</div>` : ''}`;
  return (h.slice(0, i) + tools + h.slice(j)).replace(/<button class="tc-next"[\s\S]*?<\/button>/, '').replace(/<button data-view="workload"[^>]*>[\s\S]*?<\/button>/, '').replace('Clear them, or switch to All visible to see your whole department’s queue.', 'Clear them, or switch to My team tasks.').replace('امسحها أو اختر «كل المهام» لرؤية قائمة إدارتك كاملة.', 'امسحها أو اختر «مهام فريقي».').replace(/(data-mine="0"[^>]*>)[^<]*/, '$1' + esc(tcTeamL()));
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ffopen],[data-ffx],[data-scopedd]'); if (!b) return; const d = b.dataset;
  if (d.ffopen != null) { e.stopPropagation(); ffPanel(); return; }
  if (d.ffx) { e.stopPropagation(); const [k, v] = d.ffx.split(':'); if (k === 'all') S.ff = FF0(); else if (k === 'created') { S.ff.cf = S.ff.ct = ''; } else if (k === 'due') { S.ff.df = S.ff.dt = ''; } else if (k === 'br') S.ff.br = ''; else S.ff[k] = S.ff[k].filter(x => x !== v); render(); toast(k === 'all' ? L3('Filters cleared', 'مُسحت التصفية') : L3('Filter removed', 'أُزيلت التصفية'), 'check'); return; }
  if (d.scopedd != null) {
    e.stopPropagation();
    const opt = (v, ic0, lab, sub) => `<button class="sc-o ${S.mine === v ? 'on' : ''}" data-scope="${v ? 1 : 0}" role="menuitemradio" aria-checked="${S.mine === v}"><span class="sc-i">${ic(ic0, 's')}</span><span class="grow"><b>${esc(lab)}</b><span class="tiny muted">${esc(sub)}</span></span>${S.mine === v ? ic('check', 's') : ''}</button>`;
    const p = pop(b, `<div class="sc-pop" role="menu">${opt(true, 'inbox', L3('My tasks', 'مهامي'), L3('Waiting on you now', 'بانتظار إجرائك الآن'))}${opt(false, 'users', tcTeamL(), role() === 'tl' ? L3('Everything you and your officers hold', 'كل ما لديك ولدى أخصائييك') : L3(`Everything in ${me().dept}`, `كل مهام ${me().dept}`))}</div>`, 280);
    p.addEventListener('click', ev => { const o = ev.target.closest('[data-scope]'); if (!o) return; S.mine = o.dataset.scope === '1'; LS.set('mine.' + S.me, S.mine); closePop(); render(); toast(L3('Showing ', 'عرض ') + (S.mine ? L3('My tasks', 'مهامي') : tcTeamL()), 'check'); });
  }
}, true);

/* ---------- dashboard tweaks ---------- */
const _dashTC = dashPage;
dashPage = function () {
  let h = _dashTC();
  h = h.replace(/<button class="btn" data-go="tasks">.*?<\/button>/, '');
  const r = role(), lab = r === 'officer' ? L3('My tasks — open tasks by stage', 'مهامي — المهام المفتوحة حسب المرحلة') : r === 'tl' ? L3('My team — open tasks by stage', 'فريقي — المهام المفتوحة حسب المرحلة') : r === 'dm' ? L3('My division — open tasks by stage', 'قسمي — المهام المفتوحة حسب المرحلة') : L3('Department — open tasks by stage', 'الإدارة — المهام المفتوحة حسب المرحلة');
  return h.replace(new RegExp('<h2>(' + [L3('My open tasks by stage', 'مهامي المفتوحة حسب المرحلة'), L3('Open tasks by stage', 'المهام المفتوحة حسب المرحلة')].map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')</h2>'), `<h2>${esc(lab)}</h2>`);
};

/* ---------- inline editing on the task page ---------- */
const edCan = tk => tk && ['tl', 'dm', 'director'].includes(role()) && tk.dept === me().dept && !tk.archived && tk.status !== 'approved';
const edTypeOk = tk => tk.stage <= 2 && !tk.wf;
const edPen = () => `<span class="ed-pen">${ic('edit', 's')}</span>`;
const _ppTC = propsPanel;
propsPanel = function (tk) {
  let h = _ppTC(tk); if (!edCan(tk)) return h;
  const wrap = (lab, f) => { h = h.replace(new RegExp(`(<span class="pp-k">${lab.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span><span class="pp-v">)([\\s\\S]*?)(</span></div>)`), (m, a, v, z) => `${a}<button class="ed-v" data-edf="${f}" title="${esc(L3('Edit', 'تعديل'))}">${v}${edPen()}</button>${z}`); };
  wrap(esc(t('Due')), 'due'); wrap(esc(t('Priority')), 'priority'); wrap(esc(t('Requester')), 'requester');
  if (edTypeOk(tk)) wrap(esc(t('Type')), 'type');
  if (tk.tags && tk.tags.length) wrap(esc(isAr() ? 'الوسوم' : 'Tags'), 'tags');
  else { const rk = `<div class="pp-r"><span class="pp-k">${isAr() ? 'التقرير' : 'Report'}</span>`; h = h.replace(rk, `<div class="pp-r"><span class="pp-k">${esc(isAr() ? 'الوسوم' : 'Tags')}</span><span class="pp-v"><button class="ed-v muted" data-edf="tags">${esc(L3('Add tags', 'إضافة وسوم'))}${edPen()}</button></span></div>` + rk); }
  h = h.replace('<div class="pp-client">', `<button class="pp-client ed-v ed-blk" data-edf="client" title="${esc(L3('Change client', 'تغيير العميل'))}">`).replace(/(<button class="pp-client[^>]*>[\s\S]*?<\/span>)<\/div>/, `$1${edPen()}</button>`);
  return h;
};
const _dpTC = detailPage;
detailPage = function (tk) {
  let h = _dpTC(tk); if (!edCan(tk)) return h;
  h = h.replace(/<h1>([\s\S]*?)<\/h1>/, `<h1 class="ed-ti" data-edti tabindex="0" role="button" title="${esc(L3('Click to edit the title', 'انقر لتعديل العنوان'))}">$1${edPen()}</h1>`);
  h = h.replace('<div class="card-b ov-desc">', `<div class="card-b ov-desc ed-desc" data-eddesc tabindex="0" role="button" title="${esc(L3('Click to edit the description', 'انقر لتعديل الوصف'))}">`);
  return h;
};
function edSave(tk, field, val, from, to) {
  if (from != null && from === to) return render();
  tk[field] = val; log(tk, `${{ title: 'Title', desc: 'Description', priority: 'Priority', due: 'Due date', type: 'Type', client: 'Client', requester: 'Requester', tags: 'Tags' }[field]} changed${from != null && to != null ? ` from ${from} to ${to}` : ''}`);
  if (typeof RP_DATA !== 'undefined') RP_DATA = null;
  render(); toast(L3('Saved', 'حُفظ'));
}
function edPop(b, tk, f) {
  const row = (v, lab, on) => `<button class="sc-o ${on ? 'on' : ''}" data-edval="${esc(v)}">${lab}<span class="grow"></span>${on ? ic('check', 's') : ''}</button>`;
  let html = '';
  if (f === 'priority') html = `<div class="sc-pop">${['critical', 'high', 'medium', 'low'].map(p => row(p, prio(p), tk.priority === p)).join('')}</div>`;
  else if (f === 'requester') html = `<div class="sc-pop">${Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'rm').map(id => row(id, av(id, 'sm') + `<span>${esc(nm(id))}<span class="tiny muted" style="display:block">${esc(ptitle(id))}</span></span>`, tk.requester === id)).join('')}</div>`;
  else if (f === 'type') html = `<div class="sc-pop"><div class="ed-note tiny muted">${esc(L3('Type can change until work starts. SLA and due date follow the new type.', 'يمكن تغيير النوع حتى بدء العمل. يتبع مستوى الخدمة والاستحقاق النوع الجديد.'))}</div>${Object.keys(TYPES).filter(k => !TYPES[k].custom && (TYPES[k].dept === tk.dept || TYPES[k].dept === 'ANY')).map(k => row(k, `<span class="tchip dept-${tk.dept}">${esc(TYPES[k].short)}</span><span>${esc(tyl(k))}</span>`, tk.type === k)).join('')}</div>`;
  else if (f === 'client') html = `<div class="sc-pop"><label class="srch" style="height:34px;margin:4px 4px 6px">${ic('search', 's')}<input id="edcq" placeholder="${esc(L3('Search clients…', 'ابحث عن عميل…'))}"></label><div class="ed-cl">${CLIENTS.map((c, i) => `<button class="sc-o ${tk.client === i ? 'on' : ''}" data-edval="${i}" data-edq="${esc(normQ(c.en + ' ' + c.ar + ' ' + c.la + ' ' + c.city))}"><span class="grow"><b>${esc(isAr() ? c.ar : c.en)}</b><span class="tiny muted" style="display:block">${esc(c.la)} · ${esc(c.city)}</span></span>${tk.client === i ? ic('check', 's') : ''}</button>`).join('')}</div></div>`;
  else if (f === 'due') html = `<div class="ed-form"><label class="lbl">${esc(L3('Due date', 'تاريخ الاستحقاق'))}</label><input class="in" type="date" id="eddue" value="${tk.due.slice(0, 10)}"><div class="tiny muted" style="margin-top:6px">${esc(L3('Changing the due date is logged on the task.', 'يُسجَّل تغيير تاريخ الاستحقاق في سجل المهمة.'))}</div><div class="ed-ff"><button class="btn sm" data-edcancel>${esc(t('Cancel'))}</button><button class="btn pri sm" data-edok>${esc(L3('Save', 'حفظ'))}</button></div></div>`;
  else if (f === 'tags') html = `<div class="ed-form"><label class="lbl">${esc(L3('Tags', 'الوسوم'))}</label><input class="in" id="edtags" value="${esc((tk.tags || []).join(', '))}" placeholder="${esc(L3('Comma-separated', 'مفصولة بفواصل'))}"><div class="ed-ff"><button class="btn sm" data-edcancel>${esc(t('Cancel'))}</button><button class="btn pri sm" data-edok>${esc(L3('Save', 'حفظ'))}</button></div></div>`;
  const p = pop(b, html, f === 'client' ? 340 : 280);
  const q = p.querySelector('#edcq'); if (q) { q.focus(); q.addEventListener('input', () => { const v = normQ(q.value); p.querySelectorAll('[data-edq]').forEach(x => x.hidden = v && !x.dataset.edq.includes(v)); }); }
  const inp = p.querySelector('#eddue,#edtags'); if (inp) { inp.focus(); inp.addEventListener('keydown', e => { if (e.key === 'Enter') p.querySelector('[data-edok]').click(); if (e.key === 'Escape') closePop(); }); }
  p.addEventListener('click', e => {
    const o = e.target.closest('[data-edval],[data-edok],[data-edcancel]'); if (!o) return; e.stopPropagation();
    if (o.dataset.edcancel != null) return closePop();
    if (o.dataset.edok != null) {
      if (f === 'due') { const v = p.querySelector('#eddue').value; if (!v) return; const d0 = tk.due.slice(0, 10); closePop(); const nd = new Date(v + 'T' + tk.due.slice(11, 19) + 'Z'); const enD = d => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }); edSave(tk, 'due', isNaN(nd) ? new Date(v + 'T12:00').toISOString() : nd.toISOString(), enD(tk.due), enD(v + 'T12:00')); if (v === d0) return; }
      else { const v = p.querySelector('#edtags').value.split(',').map(s => s.trim()).filter(Boolean); const o0 = (tk.tags || []).join(', '); closePop(); edSave(tk, 'tags', v, o0 || '—', v.join(', ') || '—'); }
      return;
    }
    const v = o.dataset.edval; closePop();
    if (f === 'priority') edSave(tk, 'priority', v, PRL[tk.priority], PRL[v]);
    else if (f === 'requester') edSave(tk, 'requester', v, PEOPLE[tk.requester] ? PEOPLE[tk.requester].name : '—', PEOPLE[v].name);
    else if (f === 'client') { const i = +v; if (i === tk.client) return; const a = CLIENTS[tk.client].en; tk.origin = 'Tamkeen+ · ' + CLIENTS[i].la; edSave(tk, 'client', i, a, CLIENTS[i].en); }
    else if (f === 'type') { if (v === tk.type) return; const a = TYPES[tk.type].en, T = TYPES[v]; tk.slaDays = T.sla; tk.director = !!T.director; tk.due = new Date(new Date(tk.received).getTime() + T.sla * DAY).toISOString(); delete tk.slaPlan; if (typeof planOf === 'function') planOf(Object.assign(tk, { type: v })); edSave(tk, 'type', v, a, T.en); }
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-edf],[data-edti],[data-eddesc]'); if (!b || e.target.closest('.ed-inl')) return;
  const tk = byId(route().id); if (!edCan(tk)) return; e.stopPropagation();
  if (b.dataset.edf) return edPop(b, tk, b.dataset.edf);
  if (b.hasAttribute('data-edti')) {
    b.outerHTML = `<div class="ed-inl ed-tiw"><input class="in ed-tin" id="edti" maxlength="150" value="${esc(ttl(tk))}" dir="auto"><button class="btn sm" data-edx>${esc(t('Cancel'))}</button><button class="btn pri sm" data-edsave="title">${esc(L3('Save', 'حفظ'))}</button></div>`;
    const i = $('#edti'); i.focus(); i.select(); i.addEventListener('keydown', ev => { if (ev.key === 'Enter') $('[data-edsave="title"]').click(); if (ev.key === 'Escape') render(); });
    return;
  }
  if (b.hasAttribute('data-eddesc')) {
    b.outerHTML = `<div class="card-b ed-inl"><textarea class="in" id="eddesc" rows="5" dir="auto">${esc(tk.desc)}</textarea><div class="ed-ff"><button class="btn sm" data-edx>${esc(t('Cancel'))}</button><button class="btn pri sm" data-edsave="desc">${esc(L3('Save', 'حفظ'))}</button></div></div>`;
    const ta = $('#eddesc'); ta.focus(); ta.addEventListener('keydown', ev => { if (ev.key === 'Escape') render(); });
  }
}, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-edsave],[data-edx]'); if (!b) return; const tk = byId(route().id); if (!tk) return;
  if (b.dataset.edx != null) return render();
  if (b.dataset.edsave === 'title') { const v = $('#edti').value.trim(); if (!v) { $('#edti').classList.add('bad'); return; } edSave(tk, 'title', v, null, null); }
  if (b.dataset.edsave === 'desc') { const v = $('#eddesc').value.trim(); if (!v) { $('#eddesc').classList.add('bad'); return; } edSave(tk, 'desc', v, null, null); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-edti],[data-eddesc]')) { e.preventDefault(); e.target.click(); } });

/* ---------- quick filters (Open / At risk / Overdue / Returned / Paused): apply to every view ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tst]'); if (!b) return; const k = b.dataset.tst;
  setTimeout(() => toast(k === 'all' ? L3('Showing all open tasks', 'عرض كل المهام المفتوحة') : L3('Filter applied: ', 'طُبّقت التصفية: ') + b.querySelector('span').textContent, 'check'), 0);
});
/* ---------- list groups: collapse / expand (header is a div, not caught by the global button handler) ---------- */
document.addEventListener('click', e => {
  const h = e.target.closest('.grp-h'); if (!h || e.target.closest('.bkx,button,a')) return;
  const k = h.dataset.grp; S.closedGroups[k] = !S.closedGroups[k]; const g = h.closest('.grp'); g.classList.toggle('closed', S.closedGroups[k]); h.setAttribute('aria-expanded', !S.closedGroups[k]);
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('grp-h')) { e.preventDefault(); e.target.click(); } });
const _listViewTC = listView;
listView = function (L) {
  if (S.group === 'none') {
    S.group = 'status'; let h; try { h = _listViewTC(L); } finally { S.group = 'none'; } const hd = (h.match(/<div class="lhead">[\s\S]*?<\/div><\/div>/) || [''])[0];
    if (!L.length) return h;
    return hd + `<div class="grp flat"><div class="rows">${L.slice().sort((a, b) => urg(a) - urg(b)).map(lrow).join('')}${role() === 'dm' || role() === 'director' ? `<div class="addrow" data-newtask>${ic('plus', 's')}${esc(t('New task'))}</div>` : ''}</div></div>`;
  }
  return _listViewTC(L).replace(/<div class="grp-h" data-grp="([^"]*)">/g, (m, k) => `<div class="grp-h" data-grp="${k}" role="button" tabindex="0" aria-expanded="${!S.closedGroups[k]}">`);
};
/* ---------- table: sortable headers ---------- */
const _tableViewTC = tableView;
tableView = function (L) {
  return _tableViewTC(L).replace(/<th data-sortk="([^"]+)">([^<]*?)\s*(↑|↓)?<\/th>/g, (m, k, lab, dir) => `<th data-sortk="${k}" class="srt ${dir ? 'on' : ''}" tabindex="0" aria-sort="${dir === '↑' ? 'ascending' : dir === '↓' ? 'descending' : 'none'}" title="${esc(L3('Sort by ', 'ترتيب حسب ') + lab.trim())}"><span>${lab.trim()}</span><span class="srt-i">${dir === '↑' ? '▲' : dir === '↓' ? '▼' : '↕'}</span></th>`);
};
document.addEventListener('click', e => { const th = e.target.closest('th[data-sortk]'); if (!th || e.target.closest('.bkx')) return; const k = th.dataset.sortk; S.sort = { k, d: S.sort.k === k ? -S.sort.d : 1 }; render(); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('th[data-sortk]')) { e.preventDefault(); e.target.click(); } });
