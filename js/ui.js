/* Shell, router, Task Center views, overlays */
const LOGO = window.SIDF_LOGO || '';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function route() { const h = (location.hash || '#home').slice(1); const m = /^(task|word|lib|rep)-(.+)$/.exec(h); return m ? { name: m[1], id: m[2] } : { name: h || 'home' }; }
function go(h) { if (location.hash === '#' + h) render(); else location.hash = h; }
const NAVH = [];
window.addEventListener('hashchange', e => { const old = (e.oldURL.split('#')[1] || 'home'); if (S._back) S._back = false; else if (old !== location.hash.slice(1)) { NAVH.push(old); if (NAVH.length > 50) NAVH.shift(); } closePop(); render(); $('.main') && ($('.main').scrollTop = 0); });
function goBack(fallback) { const prev = NAVH.pop(); if (prev && prev !== location.hash.slice(1)) { S._back = true; location.hash = prev; } else go(fallback || 'home'); }
/* consistent sub-header for every detail page: Back · breadcrumb · page actions */
function subbar(crumbs, fallback, acts) {
  const prev = NAVH[NAVH.length - 1], lbl = prev ? backLabel(prev) : backLabel(fallback);
  return `<div class="subbar"><button class="back" data-back="${esc(fallback)}" title="${esc(lbl)}">${ic('back')}<span>${esc(isAr() ? 'رجوع' : 'Back')}</span></button><span class="sb-sep"></span><nav class="crumbs" aria-label="Breadcrumb">${crumbs.map((c, i) => i < crumbs.length - 1 ? `<button data-go="${esc(c[1])}"${c[2] ? ` data-crumbf="${esc(c[2])}"` : ''}>${esc(c[0])}</button>${ic(isAr() ? 'left' : 'right', 's')}` : `<span aria-current="page">${esc(c[0])}</span>`).join('')}</nav><span class="grow"></span>${acts || ''}</div>`;
}
function backLabel(h) { const n = (h || '').split('-')[0]; return (isAr() ? 'رجوع إلى ' : 'Back to ') + ({ home: t('Home'), tasks: t('Task Center'), task: isAr() ? 'المهمة' : 'task', library: t('Library'), lib: t('Library'), reports: t('Reports'), rep: t('Reports'), team: t('Team & workload'), settings: t('Settings') }[n] || t('Home')); }
document.addEventListener('click', e => { const b = e.target.closest('[data-back]'); if (b) { e.stopPropagation(); goBack(b.dataset.back); } const c = e.target.closest('[data-crumbf]'); if (c) { const [dp, ty] = c.dataset.crumbf.split(':'); S.f = { dept: dp, type: ty || 'all', prio: 'all', sla: 'all' }; S.mine = false; } }, true);

/* ---------- toasts / popovers / modals ---------- */
function toast(msg, icon = 'check') { let w = $('.toast-w'); if (!w) { w = document.createElement('div'); w.className = 'toast-w'; document.body.appendChild(w); } const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = ic(icon) + '<span></span>'; d.querySelector('span').textContent = msg; w.appendChild(d); setTimeout(() => d.remove(), 3200); }
function closePop() { $$('.pop').forEach(p => p.remove()); }
function pop(anchor, html, w) {
  closePop(); const r = anchor.getBoundingClientRect(); const p = document.createElement('div'); p.className = 'pop'; p.innerHTML = html; if (w) p.style.width = w + 'px'; document.body.appendChild(p);
  const pw = p.offsetWidth, ph = p.offsetHeight; let x = isAr() ? r.right - pw : r.left; x = Math.max(8, Math.min(x, innerWidth - pw - 8)); let y = r.bottom + 6; if (y + ph > innerHeight - 8) y = Math.max(8, r.top - ph - 6);
  p.style.left = x + 'px'; p.style.top = y + 'px'; setTimeout(() => document.addEventListener('click', function h(e) { if (!p.contains(e.target)) { p.remove(); document.removeEventListener('click', h); } }), 0); return p;
}
function modal(html, cls = '') { closeModal(); const s = document.createElement('div'); s.className = 'scrim'; s.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`; s.addEventListener('mousedown', e => { if (e.target === s) closeModal(); }); document.body.appendChild(s); const f = s.querySelector('[autofocus]') || s.querySelector('input,textarea,select,button.pri'); f && setTimeout(() => f.focus(), 30); return s; }
function closeModal() { $$('.scrim').forEach(s => s.remove()); }
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdk(); }
  if (e.key === 'Escape') { if ($('.scrim')) closeModal(); else closePop(); }
});
function mh(title, icon) { return `<div class="modal-h">${icon || ''}<h3>${esc(title)}</h3><button class="x" data-close aria-label="Close">${ic('x')}</button></div>`; }
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });

/* ---------- shell ---------- */
function shell() {
  const r = route(), m = me(), myN = TASKS.filter(x => owner(x) === S.me).length, un = S.notifs.filter(x => x.un && (!x.to || x.to === S.me)).length + (S._seen || S.me !== 'u-noura' ? 0 : 3);
  document.documentElement.dir = isAr() ? 'rtl' : 'ltr'; document.documentElement.lang = S.lang;
  const nav = [['home', 'home', 'Home'], ['tasks', 'tasks', 'Task Center', myN], ['library', 'lib', 'Library'], ['reports', 'chart', 'Reports']];
  if (role() !== 'officer') nav.push(['team', 'users', 'Team & workload']);
  if (['dm', 'director'].includes(role())) nav.push(['settings', 'gear', 'Settings']);
  const spaces = ['MSD', 'PSD'].filter(d => m.dept === d);
  const sp = spaces.map(d => {
    const types = Object.keys(TYPES).filter(k => TYPES[k].dept === d || TYPES[k].dept === 'ANY');
    return `<details ${r.name === 'tasks' && S.f && S.f.dept === d && S.f.type !== 'all' ? 'open' : ''}><summary><span class="sq" style="background:${d === 'PSD' ? '#2A6193' : '#517632'}">${d[0]}</span>${esc(d === 'PSD' ? (isAr() ? 'الدراسات الفنية' : 'Project Studies') : (isAr() ? 'الدراسات التسويقية' : 'Market Studies'))}</summary><div class="lst">${types.map(k => { const n = (role() === 'officer' ? visible() : TASKS).filter(x => x.dept === d && x.type === k && x.status !== 'approved').length; return n ? `<button data-space="${d}:${k}" class="${r.name === 'tasks' && S.f.dept === d && S.f.type === k ? 'on' : ''}">${esc(tyl(k))}<span class="c">${n}</span></button>` : ''; }).join('')}</div></details>`;
  }).join('');
  return `<header class="hdr">
    <img class="logo" src="${LOGO}" alt="SIDF"><span class="app-name">${isAr() ? 'مركز مهام الدراسات' : 'Studies Task Center'}</span>
    <button class="gsearch" data-cmdk>${ic('search')}<span>${esc(t('Search tasks, clients, reports…'))}</span><span class="kbd">Ctrl K</span></button>
    <button class="hbtn ai" data-askai title="Ask AI">${SPARK(16)}<span class="hide-s">${isAr() ? 'اسأل الذكاء' : 'Ask AI'}</span></button>
    <button class="hbtn" data-lang>${isAr() ? 'English' : 'عربي'}</button>
    <button class="hbtn" data-notif aria-label="${esc(t('Notifications'))}">${ic('bell')}${un ? '<span class="dot"></span>' : ''}</button>
    <button class="me" data-profile>${av(S.me)}<span><div class="nm">${esc(nm(S.me))}</div><div class="rl">${esc(ptitle(S.me))}</div></span>${ic('down', 's')}</button>
  </header>
  <div class="shell"><aside class="side ${S.side ? '' : 'min'}">
    <div class="top"><button class="collapse" data-collapse aria-label="Toggle sidebar">${ic('sidebar')}</button></div>
    <nav class="nav">${nav.map(n => `<button data-go="${n[0]}" class="${r.name === n[0] || (n[0] === 'tasks' && r.name === 'task') || (n[0] === 'library' && r.name === 'lib') || (n[0] === 'reports' && (r.name === 'rep' || r.name === 'analytics')) || (n[0] === 'settings' && r.name.startsWith('settings')) ? 'on' : ''}">${ic(n[1])}<span>${esc(t(n[2]))}</span>${n[3] ? `<span class="cnt">${n[3]}</span>` : ''}</button>`).join('')}</nav>
    <div class="sec-t">${isAr() ? 'المساحات' : 'Spaces'}<button class="sec-add" data-newspace title="${isAr() ? 'مساحة جديدة' : 'New space'}" aria-label="New space">${ic('plus', 's')}</button></div><div class="space">${sp}${customSpaces(r)}</div>
  </aside><main class="main" id="main"></main></div>`;
}

function render() {
  const r = route(), y = $('.main') ? $('.main').scrollTop : 0;
  document.body.innerHTML = shell();
  const main = $('#main');
  try {
    if (r.name === 'task' && byId(r.id)) main.outerHTML = detailPage(byId(r.id));
    else if (r.name === 'word' && byId(r.id)) { main.innerHTML = detailHome(); document.body.insertAdjacentHTML('beforeend', wordPage(byId(r.id))); }
    else if (r.name === 'lib') { main.innerHTML = libPage(); if (LIB.find(x => x.id === r.id)) document.body.insertAdjacentHTML('beforeend', lwPage(r.id)); }
    else if (r.name === 'rep') main.innerHTML = repDetail(r.id);
    else main.innerHTML = ({ home: dashPage, tasks: tcPage, library: libPage, reports: repCatalog, analytics: repCatalog, team: teamPage, settings: setPage, 'settings-sla': () => slaPage(), pspace: () => pspPage(), tasktype: () => ttPage(), 'settings-types': () => ttListPage() }[r.name] || dashPage)();
  } catch (e) { console.error(e); main.innerHTML = `<div class="page"><div class="banner err">${ic('alert')}<span class="t">Something went wrong rendering this view: ${esc(e.message)}</span><button class="btn" data-go="home">Home</button></div></div>`; }
  after(r);
  if ($('.main') && r.name !== 'task') $('.main').scrollTop = y;
}
function detailHome() { return `<div class="page"></div>`; }
function after(r) {
  drawCharts();
  if (r.name === 'word') wordAfter(byId(r.id));
  if (r.name === 'lib') lwAfter(); else if ($('.main')) $('.main').onscroll = null;
  if (r.name === 'task') { const tk = byId(r.id); tk && bindCopilot(tk, 'task'); $$('.td-side .msgs').forEach(m => m.parentElement.scrollTop = 1e6); }
  if (r.name === 'tasks' && S.view === 'board') boardDnD();
  if (r.name === 'tasks' && S.view === 'gantt') { const g = $('.gantt'), td = $('.g-today'); if (g && td) g.scrollLeft = isAr() ? -Math.max(0, 300 + 14 * 34) : Math.max(0, 14 * 34); }
}

/* ---------- global clicks ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-open],[data-go],[data-newtask],a[data-go],.lrow,.kcard,tr.r,.g-name,.g-bar,.ev,.dep,.brief-row,.notif,.it,.wl .cell');
  if (!b) return;
  const d = b.dataset;
  if (d.go) { if (innerWidth < 760 && b.closest('.side')) S.side = false; go(d.go); return; }
  if (d.open) { go('task-' + d.open); return; }
  if (d.collapse != null) { S.side = !S.side; LS.set('side', S.side); render(); return; }
  if (d.lang != null) { S.lang = isAr() ? 'en' : 'ar'; LS.set('lang', S.lang); render(); return; }
  if (d.cmdk != null) { cmdk(); return; }
  if (d.askai != null) { askGlobal(); return; }
  if (d.notif != null) { notifPop(b); return; }
  if (d.profile != null) { profilePop(b); return; }
  if (d.space) { const [dp, ty] = d.space.split(':'); S.f = { dept: dp, type: ty, prio: 'all', sla: 'all' }; S.mine = false; go('tasks'); return; }
  if (d.saved) { S.f = { dept: 'all', type: 'all', prio: 'all', sla: 'all' }; S.mine = true; if (d.saved === 'risk') S.f.sla = 'risk'; if (d.saved === 'pause') S.f.sla = 'pause'; S.q = ''; if (d.saved === 'returned') { S.q = ''; S._ret = true; } go('tasks'); return; }
  if (d.view) { S.view = d.view; LS.set('view', S.view); render(); return; }
  if (d.mine != null) { S.mine = d.mine === '1'; LS.set('mine.' + S.me, S.mine); render(); return; }
  if (d.fmenu) { filterPop(b, d.fmenu); return; }
  if (d.filters != null) { filtersPop(b); return; }
  if (d.tst) { S._ret = d.tst === 'ret'; S.f.sla = ['risk', 'late', 'pause'].includes(d.tst) ? d.tst : 'all'; render(); return; }
  if (d.fset) { const [k, v] = d.fset.split(':'); if (k === 'group') { S.group = v; LS.set('group', v); } else S.f[k] = v; closePop(); render(); return; }
  if (d.clear != null) { S.f = { dept: 'all', type: 'all', prio: 'all', sla: 'all' }; S.q = ''; S._ret = false; render(); return; }
  if (d.grp) { S.closedGroups[d.grp] = !S.closedGroups[d.grp]; b.closest('.grp').classList.toggle('closed'); return; }
  if (d.sortk) { S.sort = { k: d.sortk, d: S.sort.k === d.sortk ? -S.sort.d : 1 }; render(); return; }
  if (d.newtask != null) { newTask(); return; }
  if (d.cal) { S.calMonth += +d.cal; render(); return; }
  if (d.plan != null) { planDay(); return; }
  if (b.matches('.lrow:not(.hd),.kcard,tr.r,.g-name,.g-bar,.ev,.dep,.brief-row,.wl .cell') && b.dataset.id) { go('task-' + b.dataset.id); return; }
});
document.addEventListener('input', e => { if (e.target.id === 'tcq') { S.q = e.target.value; clearTimeout(S._qt); S._qt = setTimeout(() => { const p = e.target.selectionStart; render(); const i = $('#tcq'); if (i) { i.focus(); i.setSelectionRange(p, p); } }, 180); } });

/* ---------- popovers ---------- */
function notifPop(b) {
  S._seen = true;
  const base = [
    { at: new Date(Date.now() - 36e5 * 2).toISOString(), text: 'PSD-RFTR-2598 returned by Khalid Al-Ghamdi with comments', task: 'PSD-RFTR-2598' },
    { at: new Date(Date.now() - 36e5 * 5).toISOString(), text: 'SLA warning: PSD-IR-2609 is overdue — escalation tier 1 reached', task: 'PSD-IR-2609' },
    { at: new Date(Date.now() - 36e5 * 26).toISOString(), text: 'MSD-FMR-2603 approved — dependency for PSD-FTR-2611 cleared', task: 'PSD-FTR-2611' },
  ];
  const L = [...S.notifs.filter(x => !x.to || x.to === S.me), ...(S.me === 'u-noura' ? base : [])];
  pop(b, `<div class="card-h"><h3>${esc(t('Notifications'))}</h3><button class="btn ghost sm" data-close>${isAr() ? 'تعليم الكل كمقروء' : 'Mark all read'}</button></div>${L.map(n => `<div class="notif ${n.un ? 'un' : ''}" data-id="${esc(n.task)}">${ic(n.text.includes('SLA') ? 'alert' : n.text.includes('approved') ? 'check' : 'bell')}<div><div>${esc(n.text)}</div><div class="tiny muted">${rel(n.at)}</div></div></div>`).join('')}`, 360);
  S.notifs.forEach(n => { if (!n.to || n.to === S.me) n.un = false; });
  $$('.pop .notif').forEach(n => n.addEventListener('click', () => { closePop(); go('task-' + n.dataset.id); }));
}
function profilePop(b) {
  const p = pop(b, `<div class="menu" style="padding:6px 0;max-height:70vh;overflow:auto"><div class="tiny muted" style="padding:6px 12px">${esc(t('Switch person'))}</div>${ACTING.map(id => `<button data-as="${id}" class="${id === S.me ? 'on' : ''}">${av(id, 'sm')}<span><div>${esc(nm(id))}</div><div class="tiny muted">${esc(ptitle(id))}</div></span></button>`).join('')}<div class="sep"></div><button data-deleg>${ic('userplus')}${isAr() ? 'تفويض الصلاحيات أثناء الغياب' : 'Delegate while I\'m away'}</button><button data-lang>${ic('globe')}${isAr() ? 'English' : 'العربية'}</button></div>`, 300);
  p.addEventListener('click', e => { const x = e.target.closest('[data-as]'); if (x) { S.me = x.dataset.as; LS.set('me', S.me); S.mine = LS.get('mine.' + S.me, role() === 'officer'); S.f = { dept: 'all', type: 'all', prio: 'all', sla: 'all' }; closePop(); toast((isAr() ? 'تعمل الآن باسم ' : 'Now working as ') + nm(S.me)); render(); } if (e.target.closest('[data-deleg]')) { closePop(); delegate(); } });
}
function filterPop(b, k) {
  const opts = {
    dept: [['all', isAr() ? 'كل الإدارات' : 'All departments'], ['MSD', 'MSD'], ['PSD', 'PSD']],
    type: [['all', isAr() ? 'كل الأنواع' : 'All types'], ...Object.keys(TYPES).map(x => [x, tyl(x)])],
    prio: [['all', isAr() ? 'كل الأولويات' : 'All priorities'], ...['critical', 'high', 'medium', 'low'].map(x => [x, isAr() ? I18N.ar[x] : PRL[x]])],
    sla: [['all', isAr() ? 'كل الحالات' : 'Any SLA'], ['ok', isAr() ? 'ضمن المدة' : 'On track'], ['risk', isAr() ? 'معرضة / متأخرة' : 'At risk or overdue'], ['late', isAr() ? 'متأخرة' : 'Overdue'], ['pause', isAr() ? 'موقوفة' : 'Paused']],
    group: [['status', t('Status')], ['type', t('Type')], ['owner', isAr() ? 'المسؤول الحالي' : 'Current owner'], ['priority', t('Priority')], ['dept', t('Department')]],
  }[k];
  const cur = k === 'group' ? S.group : S.f[k];
  pop(b, `<div class="menu" style="padding:6px 0;max-height:320px;overflow:auto">${opts.map(o => `<button data-fset="${k}:${o[0]}" class="${cur === o[0] ? 'on' : ''}">${cur === o[0] ? ic('check') : '<span style="width:16px"></span>'}${esc(o[1])}</button>`).join('')}</div>`, 240);
}

/* ---------- Task Center ---------- */
function tcPage() {
  let L = filtered(); if (S._ret) L = L.filter(x => x.status === 'returned');
  if (!['status', 'owner', 'type', 'none'].includes(S.group) || (role() === 'officer' && S.group === 'owner')) S.group = 'status'; if (S.view === 'workload') S.view = 'list';
  const base = visible().filter(x => x.status !== 'approved'), sc = x => slaOf(x).c;
  const late = base.filter(x => sc(x) === 'late'), first = base.slice().sort((a, b) => urg(a) - urg(b))[0];
  const stats = [
    ['all', isAr() ? 'مفتوحة' : 'Open', base.length, '', !S._ret && S.f.sla === 'all'],
    ['risk', isAr() ? 'معرضة للتأخير' : 'At risk', base.filter(x => ['risk', 'late'].includes(sc(x))).length, 'warn', S.f.sla === 'risk'],
    ['late', isAr() ? 'متأخرة' : 'Overdue', late.length, 'err', S.f.sla === 'late'],
    ['ret', isAr() ? 'معادة' : 'Returned', base.filter(x => x.status === 'returned').length, 'err', !!S._ret],
    ['pause', isAr() ? 'موقوفة' : 'Paused', base.filter(x => sc(x) === 'pause').length, 'mute', S.f.sla === 'pause'],
  ];
  const VIEWS = [['list', 'list', 'List'], ['board', 'board', 'Board'], ['table', 'table', 'Table'], ['gantt', 'gantt', 'Gantt'], ['calendar', 'cal', 'Calendar'], ['workload', 'users', 'Workload']].filter(v => role() !== 'officer' || !['gantt', 'workload'].includes(v[0]));
  if (role() === 'officer' && ['gantt', 'workload'].includes(S.view)) S.view = 'list';
  const body = { list: listView, board: boardView, table: tableView, gantt: ganttView, calendar: calView, workload: wlView }[S.view] || listView;
  const fn = ['dept', 'type', 'prio'].filter(k => S.f[k] !== 'all').length;
  const flab = { dept: k => k, type: tyl, prio: k => isAr() ? I18N.ar[k] : PRL[k] };
  const chips = ['dept', 'type', 'prio'].filter(k => S.f[k] !== 'all').map(k => `<button class="fchip" data-fset="${k}:all">${esc(flab[k](S.f[k]))}${ic('x', 's')}</button>`).join('');
  const sub = role() === 'officer' ? `${base.length} ${isAr() ? 'مهام مفتوحة مسندة إليك' : 'open tasks assigned to you'}` : `${base.length} ${isAr() ? 'مهمة مفتوحة' : 'open tasks'} · ${esc(me().dept)}`;
  return `<div class="page tc"><div class="tc-top"><div><h1>${esc(t('Task Center'))}</h1><p>${sub}</p></div>
    <div class="tc-cta"><button class="btn quiet-ai" data-plan>${SPARK(14)}${role() === 'officer' ? (isAr() ? 'خطط يومي' : 'Plan my day') : (isAr() ? 'اقترح إعادة توزيع' : 'Suggest rebalancing')}</button><button class="btn pri lg" data-newtask>${ic('plus')}${esc(t('New task'))}</button></div></div>
    <div class="tc-stats">${stats.map(x => `<button class="tst ${x[3]} ${x[4] ? 'on' : ''}" data-tst="${x[0]}"><b>${x[2]}</b><span>${esc(x[1])}</span></button>`).join('')}
      ${first ? `<button class="tc-next" data-open="${first.id}">${SPARK(14)}<span><span class="muted">${isAr() ? 'ابدأ بـ' : 'Start with'}</span> <b>${esc(first.id)}</b> · ${esc(first.status === 'returned' ? (isAr() ? 'معادة للتعديل' : 'returned for rework') : slaOf(first).l)}</span>${ic('right', 's')}</button>` : ''}</div>
    <div class="views">${VIEWS.map(v => `<button data-view="${v[0]}" class="${S.view === v[0] ? 'on' : ''}">${ic(v[1])}${esc(t(v[2]))}</button>`).join('')}</div>
    <div class="tc-tools"><label class="srch">${ic('search', 's')}<input id="tcq" placeholder="${esc(isAr() ? 'ابحث في المهام…' : 'Search tasks…')}" value="${esc(S.q)}"></label>
      ${role() === 'officer' ? '' : `<div class="seg"><button data-mine="1" class="${S.mine ? 'on' : ''}">${esc(isAr() ? 'بانتظار إجرائي' : 'Needs my action')}</button><button data-mine="0" class="${!S.mine ? 'on' : ''}">${esc(t('All visible'))}</button></div>`}
      <button class="fbtn2 ${fn ? 'on' : ''}" data-filters>${ic('filter', 's')}${isAr() ? 'تصفية' : 'Filters'}${fn ? `<span class="n">${fn}</span>` : ''}</button>${spaceChip()}${chips}
      <span class="grow"></span>
      ${S.view === 'list' ? `<span class="glab">${esc(t('Group by'))}</span><div class="seg sm">${[['status', t('Status')], ['owner', isAr() ? 'المسؤول' : 'Owner']].map(g => `<button data-fset="group:${g[0]}" class="${S.group === g[0] ? 'on' : ''}">${esc(g[1])}</button>`).join('')}</div>` : ''}</div>
    ${L.length || S.view === 'workload' ? body(L) : `<div class="card">${emptyState({ icon: 'inbox', orbit: ['filter', 'search', 'tasks', 'users', 'clock', 'flag'], title: L3('No tasks match', 'لا توجد مهام مطابقة'), text: role() === 'officer' ? L3('Nothing fits the current search and filters. Your Team Lead assigns tasks to you; new ones also appear on Home.', 'لا شيء يطابق البحث وعوامل التصفية. يسند إليك قائد الفريق المهام، وتظهر الجديدة أيضاً في الرئيسية.') : L3('Nothing fits the current search and filters. Clear them, or switch to All visible to see your whole department’s queue.', 'لا شيء يطابق البحث وعوامل التصفية. امسحها أو اختر «كل المهام» لرؤية قائمة إدارتك كاملة.'), ctas: [{ label: L3('Clear filters', 'مسح التصفية'), icon: 'x', kind: 'pri', attrs: 'data-clear' }, ...(role() !== 'officer' && S.mine ? [{ label: L3('All visible', 'كل المهام'), attrs: 'data-mine="0"' }] : [])] })}</div>`}</div>`;
}
function filtersPop(b) {
  const sec = (k, lab, opts) => `<div class="fp-s"><div class="fp-l">${esc(lab)}</div><div class="fp-o">${opts.map(o => `<button class="fchip2 ${S.f[k] === o[0] ? 'on' : ''}" data-fp="${k}:${o[0]}">${esc(o[1])}</button>`).join('')}</div></div>`;
  const p = pop(b, `<div class="fp">
    ${sec('type', t('Type'), [['all', isAr() ? 'الكل' : 'All'], ...Object.keys(TYPES).filter(k => TYPES[k].dept === me().dept || TYPES[k].dept === 'ANY').map(x => [x, tyl(x)])])}
    ${sec('prio', t('Priority'), [['all', isAr() ? 'الكل' : 'All'], ...['critical', 'high', 'medium', 'low'].map(x => [x, isAr() ? I18N.ar[x] : PRL[x]])])}
    <div class="fp-f"><button class="btn ghost sm" data-fp="reset:all">${isAr() ? 'إعادة تعيين' : 'Reset'}</button><button class="btn pri sm" data-close-pop>${isAr() ? 'تم' : 'Done'}</button></div></div>`, 340);
  p.addEventListener('click', e => {
    const x = e.target.closest('[data-fp]'); if (e.target.closest('[data-close-pop]')) { closePop(); return; } if (!x) return;
    e.stopPropagation(); const [k, v] = x.dataset.fp.split(':');
    if (k === 'reset') { S.f.dept = S.f.type = S.f.prio = 'all'; } else S.f[k] = v;
    render(); const nb = $('[data-filters]'); nb && filtersPop(nb);
  });
}
function stepMini(tk) { const n = tk.director ? 7 : 6, c = Math.min(tk.status === 'approved' ? n : tk.stage, n); return `<div class="row" style="gap:6px"><div class="bar" style="flex:1;max-width:64px"><i style="width:${Math.round(c / n * 100)}%;background:${tk.status === 'returned' ? 'var(--err)' : 'var(--g500)'}"></i></div><span class="tiny muted nowrap">${c}/${n}</span></div>`; }
function lrow(tk) {
  const o = owner(tk) || tk.officer;
  return `<div class="lrow" data-id="${tk.id}"><span class="pill st-${vst(tk)}" style="width:10px;height:10px;padding:0" title="${esc(stl(vst(tk)))}"></span>
    <div class="tt"><b>${tk.newFor === S.me ? `<span class="newb">${isAr() ? 'جديد' : 'New'}</span>` : ''}${esc(ttl(tk))}</b><small><span>${tk.id}</span>·<span>${esc(stageName(tk))}</span>${tk.returned ? `<span class="loop">${ic('refresh', 's')}${tk.returned}</span>` : ''}${tk.comments.length ? `<span>${ic('msg', 's')} ${tk.comments.length}</span>` : ''}</small></div>
    <span class="c-type">${tchip(tk)}</span><span class="row" style="gap:6px">${av(o, 'sm')}<span class="tiny nowrap" style="overflow:hidden;text-overflow:ellipsis">${esc(nm(o))}</span></span>
    <span class="tiny nowrap">${fdate(tk.due)}</span><span>${slaChip(tk)}</span><span class="c-prio">${prio(tk.priority)}</span><span class="c-prog">${stepMini(tk)}</span></div>`;
}
function listView(L) {
  const key = { status: x => vst(x), type: x => x.type, owner: x => role() === 'officer' ? x.officer : (owner(x) || x.officer || 'none'), priority: x => x.priority, dept: x => x.dept }[S.group];
  const order = { status: VSTATUS, priority: ['critical', 'high', 'medium', 'low'], type: Object.keys(TYPES) }[S.group];
  const groups = {}; L.slice().sort((a, b) => urg(a) - urg(b)).forEach(x => (groups[key(x)] = groups[key(x)] || []).push(x));
  const ks = Object.keys(groups).sort((a, b) => order ? order.indexOf(a) - order.indexOf(b) : S.group === 'owner' ? (b === S.me) - (a === S.me) || nm(a).localeCompare(nm(b)) : a.localeCompare(b));
  const lab = k => S.group === 'status' ? pill(k) : S.group === 'type' ? `<b>${esc(tyl(k))}</b>` : S.group === 'owner' ? `${av(k === 'none' ? null : k, 'sm')}<b>${esc(k === 'none' ? (isAr() ? 'غير مسند' : 'Unassigned') : nm(k))}</b>${PEOPLE[k] ? `<span class="tiny muted">${esc(ptitle(k))}</span>` : ''}` : S.group === 'priority' ? prio(k) : `<span class="tchip dept-${k}">${k}</span>`;
  const hd = `<div class="lrow hd"><span></span><span>${isAr() ? 'المهمة' : 'Task'}</span><span class="c-type">${t('Type')}</span><span>${isAr() ? 'المسؤول الحالي' : 'Current owner'}</span><span>${t('Due')}</span><span>${t('SLA')}</span><span class="c-prio">${t('Priority')}</span><span class="c-prog">${t('Stage')}</span></div>`;
  return (ks.length ? `<div class="lhead">${hd}</div>` : `<div class="card">${emptyState({ icon: 'inbox', orbit: ['filter', 'search', 'tasks', 'clock'], title: L3('No tasks match', 'لا توجد مهام مطابقة'), text: L3('Nothing fits these filters. Clear them to see the full list again.', 'لا شيء يطابق عوامل التصفية. امسحها لرؤية القائمة كاملة.'), ctas: [{ label: L3('Clear filters', 'مسح التصفية'), icon: 'x', kind: 'pri', attrs: 'data-clear' }] })}</div>`) + ks.map(k => `<div class="grp ${S.closedGroups[k] ? 'closed' : ''}"><div class="grp-h" data-grp="${esc(k)}">${ic('down', 'chev')}${lab(k)}<span class="cnt">${groups[k].length}</span></div><div class="rows">${groups[k].map(lrow).join('')}${role() === 'dm' || role() === 'director' ? `<div class="addrow" data-newtask>${ic('plus', 's')}${esc(t('New task'))}</div>` : ''}</div></div>`).join('');
}
function kcard(tk) {
  const o = owner(tk) || tk.officer;
  return `<div class="kcard" draggable="true" data-id="${tk.id}"><div class="row between"><span class="tiny muted">${tk.id}</span>${tchip(tk)}</div><div class="ttl">${esc(ttl(tk))}</div>
    <div class="meta">${slaChip(tk)}${prio(tk.priority)}</div>${tk.hold ? `<div class="tiny" style="color:var(--warn700)">${ic('pause', 's')} ${esc(tk.hold)}</div>` : ''}
    <div class="row between"><span class="row" style="gap:6px">${av(o, 'sm')}<span class="tiny muted">${esc(stageName(tk))}</span></span><span class="tiny muted row" style="gap:8px">${tk.returned ? `<span class="loop">${ic('refresh', 's')}${tk.returned}</span>` : ''}<span>${ic('file', 's')} ${tk.docs.length}</span><span>${ic('msg', 's')} ${tk.comments.length}</span></span></div></div>`;
}
function boardView(L) { return `<div class="board">${VSTATUS.filter(s => s !== 'dirsignoff' || L.some(x => vst(x) === s)).map(s => { const C = L.filter(x => vst(x) === s).sort((a, b) => urg(a) - urg(b)); return `<div class="bcol st-col-${s}" data-col="${s}"><div class="bcol-h"><span class="bdot"></span><b>${esc(stl(s))}</b><span class="n">${C.length}</span></div><div class="bcol-b">${C.map(kcard).join('')}<div class="bdrop">${C.length ? (isAr() ? 'أفلت هنا للنقل' : 'Drop here to move') : `${ic('inbox')}<span>${isAr() ? 'لا مهام في هذه الحالة' : 'No tasks in this status'}</span>`}</div></div></div>`; }).join('')}</div>`; }
function boardDnD() {
  let dragId = null;
  $$('.kcard').forEach(c => { c.addEventListener('dragstart', e => { dragId = c.dataset.id; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; }); c.addEventListener('dragend', () => c.classList.remove('drag')); });
  $$('.bcol').forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
    col.addEventListener('dragleave', () => col.classList.remove('over'));
    col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('over'); const tk = byId(dragId); if (tk) dropTo(tk, col.dataset.col); });
  });
}
function dropTo(tk, to) {
  if (vst(tk) === to) return;
  to = { allocate: 'assigned', notstarted: 'inprogress', tlreview: 'review', dmapproval: 'approved', dirsignoff: 'approved' }[to] || to;
  if (!canAct(tk)) { toast(isAr() ? 'النقل يتبع سير العمل — هذه المهمة لدى ' + nm(owner(tk)) : 'Moves follow the workflow — this task is with ' + nm(owner(tk)), 'lock'); return; }
  const f = tk.status, s = tk.stage;
  if (s === 1 && to === 'assigned') return assignModal(tk, 'tl');
  if (s === 2 && to === 'inprogress') return assignModal(tk, 'officer');
  if (s === 3 && to === 'draft') return act(tk, 'draft');
  if (s === 3 && to === 'review') return submitModal(tk);
  if (s === 3 && to === 'onhold') return pauseModal(tk);
  if (f === 'onhold' && to === 'inprogress') return act(tk, 'resume');
  if (s >= 4 && to === 'approved') return approveModal(tk);
  if (s >= 4 && to === 'returned') return changesModal(tk);
  toast(isAr() ? 'هذا الانتقال غير مسموح في سير العمل' : 'That move isn\'t allowed by the workflow', 'lock');
}
function tableView(L) {
  const cols = [['id', 'ID'], ['title', isAr() ? 'المهمة' : 'Task'], ['type', t('Type')], ['dept', t('Department')], ['sector', isAr() ? 'القطاع' : 'Sector'], ['requester', t('Requester')], ['stage', t('Stage')], ['status', t('Status')], ['owner', isAr() ? 'المسؤول' : 'Owner'], ['prio', t('Priority')], ['received', t('Received')], ['due', t('Due')], ['sla', t('SLA')], ['loan', isAr() ? 'التمويل' : 'Financing'], ['ver', isAr() ? 'الإصدار' : 'Version'], ['docs', isAr() ? 'مستندات' : 'Docs']];
  const val = { id: x => x.id, title: x => ttl(x), type: x => tyl(x.type), dept: x => x.dept, sector: x => CLIENTS[x.client].sector, requester: x => nm(x.requester), stage: x => x.stage, status: x => VSTATUS.indexOf(vst(x)), owner: x => nm(owner(x)), prio: x => ['critical', 'high', 'medium', 'low'].indexOf(x.priority), received: x => x.received, due: x => x.due, sla: x => urg(x), loan: x => CLIENTS[x.client].loan, ver: x => x.version || '', docs: x => x.docs.length };
  const k = S.sort.k, R = L.slice().sort((a, b) => { const A = val[k](a), B = val[k](b); return (A > B ? 1 : A < B ? -1 : 0) * S.sort.d; });
  return `<div class="tbl-wrap"><table class="t"><thead><tr>${cols.map(c => `<th data-sortk="${c[0]}">${esc(c[1])} ${S.sort.k === c[0] ? (S.sort.d > 0 ? '↑' : '↓') : ''}</th>`).join('')}</tr></thead><tbody>${R.map(x => `<tr class="r" data-id="${x.id}"><td class="b">${x.id}</td><td style="max-width:320px;overflow:hidden;text-overflow:ellipsis">${esc(ttl(x))}</td><td>${tchip(x)}</td><td>${x.dept}</td><td>${esc(CLIENTS[x.client].sector)}</td><td>${esc(nm(x.requester))}</td><td>${esc(stageName(x))}</td><td>${pill(x)}</td><td><span class="row">${av(owner(x), 'sm')}${esc(nm(owner(x)))}</span></td><td>${prio(x.priority)}</td><td>${fdate(x.received)}</td><td>${fdate(x.due)}</td><td>${slaChip(x)}</td><td class="num">${esc(sar(CLIENTS[x.client].loan))}</td><td>${esc(x.version || '—')}</td><td class="num">${x.docs.length}</td></tr>`).join('')}</tbody></table></div>`;
}
function ganttView(L) {
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 21); const N = 42, CW = 34;
  const days = [...Array(N)].map((_, i) => new Date(start.getTime() + i * DAY)), off = iso => (new Date(iso) - start) / DAY;
  const R = L.slice().sort((a, b) => a.received < b.received ? -1 : 1);
  const col = { received: '#8A94A3', assigned: '#3378B5', inprogress: '#2F7DD3', draft: '#9C8550', onhold: '#E08E00', review: '#7C5CE0', returned: '#DD3822', approved: '#23945A' };
  const todayX = 21 * CW;
  return `<div class="gantt"><div class="g-grid" style="grid-template-columns:300px ${N * CW}px">
    <div class="g-name g-head" style="font-weight:600;color:var(--n600);z-index:4;cursor:default">${isAr() ? 'المهمة' : 'Task'}</div>
    <div class="g-head" style="display:grid;grid-template-columns:repeat(${N},${CW}px)">${days.map(d => `<div class="g-day ${[5, 6].includes(d.getDay()) ? 'we' : ''}">${new Intl.DateTimeFormat(loc(), { weekday: 'narrow' }).format(d)}<b>${d.getDate()}</b></div>`).join('')}</div>
    ${R.map(x => { const a = Math.max(0, off(x.received)), end = x.status === 'approved' && x.stepDates[7] ? off(x.stepDates[7]) : Math.max(off(x.due), (Date.now() - start) / DAY); const b = Math.min(N, end); const dueX = off(x.due) * CW;
      return `<div class="g-name" data-id="${x.id}">${tchip(x)}<span style="overflow:hidden;text-overflow:ellipsis">${esc(cn(x))}</span></div><div class="g-cell" style="background-image:repeating-linear-gradient(90deg,transparent 0 ${CW - 1}px,var(--n100) ${CW - 1}px ${CW}px)">${b > 0 && a < N ? `<div class="g-bar" data-id="${x.id}" style="inset-inline-start:${a * CW + 2}px;width:${Math.max(CW, (b - a) * CW - 4)}px;background:${col[x.status]}" title="${esc(ttl(x))}">${x.id} · ${esc(stl(vst(x)))}</div>` : ''}${dueX > 0 && dueX < N * CW && x.status !== 'approved' ? `<span class="g-due" style="inset-inline-start:${dueX - 6}px" title="SLA due ${fdate(x.due)}"></span>` : ''}</div>`; }).join('')}
    <div class="g-today" style="inset-inline-start:${300 + todayX + CW / 2}px"></div></div></div><p class="note">${isAr() ? 'الأشرطة من تاريخ الاستلام حتى الاستحقاق (أو الإنجاز). المعيّن الأحمر = موعد مستوى الخدمة. الخط الأحمر = اليوم.' : 'Bars run from received to SLA due date (or completion). Red diamond = SLA deadline · red line = today.'}</p>`;
}
function calView(L) {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + S.calMonth); const y = base.getFullYear(), m = base.getMonth();
  const first = new Date(y, m, 1), startD = new Date(first); startD.setDate(1 - first.getDay());
  const cells = [...Array(42)].map((_, i) => new Date(startD.getTime() + i * DAY)), today = new Date().toDateString();
  const col = { received: '#EEF0F3', assigned: '#EAF1F8', inprogress: '#E4F0FD', draft: '#F1EEE6', onhold: '#FDF3E0', review: '#F2EEFC', returned: '#FCEBEA', approved: '#E9F5EE' };
  const wd = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(loc(), { weekday: 'short' }).format(new Date(2026, 10, 1 + i)));
  return `<div class="row between" style="margin-bottom:10px"><div class="row"><button class="btn sm" data-cal="-1">${ic(isAr() ? 'right' : 'left', 's')}</button><b style="font-size:16px">${new Intl.DateTimeFormat(loc(), { month: 'long', year: 'numeric' }).format(base)}</b><button class="btn sm" data-cal="1">${ic(isAr() ? 'left' : 'right', 's')}</button></div><span class="tiny muted">${isAr() ? 'المهام حسب تاريخ الاستحقاق' : 'Tasks by SLA due date'}</span></div>
    <div class="cal">${wd.map(d => `<div class="dh">${esc(d)}</div>`).join('')}${cells.map(d => { const E = L.filter(x => new Date(x.due).toDateString() === d.toDateString()); return `<div class="dc ${d.getMonth() !== m ? 'out' : ''} ${d.toDateString() === today ? 'today' : ''}"><span class="dn">${d.getDate()}</span>${E.slice(0, 3).map(x => `<div class="ev" data-id="${x.id}" style="background:${col[x.status]}" title="${esc(ttl(x))}">${TYPES[x.type].short} · ${esc(cn(x))}</div>`).join('')}${E.length > 3 ? `<span class="tiny muted">+${E.length - 3}</span>` : ''}</div>`; }).join('')}</div>`;
}
function wlView() {
  const dept = [me().dept];
  const off = Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'officer' && dept.includes(PEOPLE[id].dept));
  const colr = x => ({ ok: '#3FA76A', risk: '#E0A100', late: '#DD3822', pause: '#AEB4A8', done: '#AEB4A8' }[slaOf(x).c]);
  return `<div class="card">${off.map(id => { const A = TASKS.filter(x => x.officer === id && x.stage === 3), R = TASKS.filter(x => x.officer === id && x.stage >= 4 && x.stage <= 6); const load = A.length / PEOPLE[id].cap; const lv = PEOPLE[id].leave;
    return `<div class="wl"><div class="row">${av(id, 'lg')}<div><b>${esc(nm(id))}</b><div class="tiny muted">${esc(ptitle(id))} · ${esc(PEOPLE[id].skills.join(', '))}</div>${lv ? `<div class="tiny" style="color:var(--warn700)">${ic('cal', 's')} ${isAr() ? 'إجازة' : 'On leave'} ${fdate(new Date(Date.now() + lv[0] * DAY).toISOString())}–${fdate(new Date(Date.now() + lv[1] * DAY).toISOString())}</div>` : ''}</div></div>
      <div class="cells">${A.map(x => `<span class="cell" data-id="${x.id}" style="background:${colr(x)}" title="${esc(x.id + ' · ' + ttl(x) + ' · ' + slaOf(x).l)}">${TYPES[x.type].short}</span>`).join('')}${R.map(x => `<span class="cell" data-id="${x.id}" style="background:#B9A6EF" title="${esc(x.id + ' in review')}">${TYPES[x.type].short}</span>`).join('') || ''}${!A.length && !R.length ? `<span class="tiny muted">${isAr() ? 'لا توجد مهام نشطة' : 'No active tasks'}</span>` : ''}</div>
      <div><div class="row between tiny"><span>${A.length}/${PEOPLE[id].cap}</span><span class="${load > .8 ? 'b' : 'muted'}" style="color:${load > .8 ? 'var(--err)' : ''}">${Math.round(load * 100)}%</span></div><div class="cap"><i style="width:${Math.min(100, load * 100)}%;background:${load > .8 ? 'var(--err)' : load > .5 ? 'var(--warn)' : 'var(--g500)'}"></i></div></div></div>`; }).join('')}</div>
    <p class="note">${isAr() ? 'المربعات: مهام قيد الإعداد (اللون = حالة مستوى الخدمة) والبنفسجي = قيد المراجعة. السعة = الحد الأقصى للمهام المتزامنة.' : 'Blocks: tasks in preparation (colour = SLA state); violet = in review. Capacity = max concurrent tasks per officer.'}</p>`;
}

/* ---------- command palette & global AI ---------- */
function cmdk() {
  const s = modal(`<div class="in-w">${ic('search')}<input id="ck" placeholder="${esc(isAr() ? 'ابحث في المهام والتقارير والصفحات، أو اسأل الذكاء الاصطناعي…' : 'Search tasks, reports, pages — or ask AI…')}" autofocus><span class="kbd" style="background:var(--n100)">Esc</span></div><div class="res" id="ckr"></div>`, 'cmdk');
  const inp = $('#ck'); let sel = 0;
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    const T = (role() === 'officer' ? visible() : TASKS).filter(x => !q || (x.id + ' ' + ttl(x) + ' ' + CLIENTS[x.client].en + ' ' + CLIENTS[x.client].sector).toLowerCase().includes(q)).slice(0, 6);
    const R = LIB.filter(x => q && (x.title + ' ' + x.type + ' ' + x.sector).toLowerCase().includes(q)).slice(0, 4);
    const Pg = [['home', 'Home'], ['tasks', 'Task Center'], ['library', 'Library'], ['reports', 'Reports'], ['team', 'Team & workload'], ['settings', 'Settings']].filter(p => (p[0] !== 'settings' || ['dm', 'director'].includes(role())) && (p[0] !== 'team' || role() !== 'officer')).filter(p => !q || t(p[1]).toLowerCase().includes(q) || p[1].toLowerCase().includes(q));
    const items = [];
    if (q) items.push({ g: 'AI', h: `<span class="it" data-k="ai">${SPARK(16)}<span>${isAr() ? 'اسأل الذكاء الاصطناعي:' : 'Ask AI:'} <b>${esc(inp.value)}</b></span></span>` });
    T.forEach(x => items.push({ g: isAr() ? 'المهام' : 'Tasks', h: `<span class="it" data-k="t:${x.id}">${tchip(x)}<span class="grow">${esc(ttl(x))}<div class="tiny muted">${x.id} · ${esc(stageName(x))}</div></span>${slaChip(x)}</span>` }));
    R.forEach(x => items.push({ g: isAr() ? 'المكتبة' : 'Library', h: `<span class="it" data-k="r:${x.id}">${ic('lib')}<span class="grow">${esc(x.type + ' — ' + x.title)}<div class="tiny muted">${esc(x.sector)} · ${x.year}</div></span></span>` }));
    Pg.forEach(p => items.push({ g: isAr() ? 'الصفحات' : 'Pages', h: `<span class="it" data-k="p:${p[0]}">${ic('right')}<span>${esc(t(p[1]))}</span></span>` }));
    items.push({ g: isAr() ? 'إجراءات' : 'Actions', h: `<span class="it" data-k="new">${ic('plus')}<span>${esc(t('New task'))}</span></span>` }, { g: isAr() ? 'إجراءات' : 'Actions', h: `<span class="it" data-k="lang">${ic('globe')}<span>${isAr() ? 'التبديل إلى English' : 'Switch to العربية'}</span></span>` });
    let g0 = ''; $('#ckr').innerHTML = items.map((x, i) => { const gh = x.g !== g0 ? `<div class="gt">${esc(x.g)}</div>` : ''; g0 = x.g; return gh + x.h.replace('class="it"', `class="it ${i === sel ? 'act' : ''}"`); }).join('');
  };
  const run = k => { if (!k) return; closeModal(); if (k === 'ai') askGlobal(inp.value); else if (k.startsWith('t:')) go('task-' + k.slice(2)); else if (k.startsWith('r:')) go('lib-' + k.slice(2)); else if (k.startsWith('p:')) go(k.slice(2)); else if (k === 'new') newTask(); else if (k === 'lang') { S.lang = isAr() ? 'en' : 'ar'; LS.set('lang', S.lang); render(); } };
  inp.addEventListener('input', () => { sel = 0; draw(); });
  inp.addEventListener('keydown', e => { const n = $$('#ckr .it').length; if (e.key === 'ArrowDown') { sel = (sel + 1) % n; draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = (sel - 1 + n) % n; draw(); e.preventDefault(); } if (e.key === 'Enter') { const a = $$('#ckr .it')[sel]; a && run(a.dataset.k); } });
  $('#ckr').addEventListener('click', e => { const a = e.target.closest('.it'); a && run(a.dataset.k); });
  draw();
}
function askGlobal(q) {
  modal(`${mh(isAr() ? 'اسأل المساعد الذكي' : 'Ask Tamkeen AI', SPARK(20))}<div class="modal-b"><div class="jump">${[isAr() ? 'ما الذي يجب أن أعمل عليه اليوم؟' : 'What should I work on today?', isAr() ? 'أي المهام معرضة للتأخير ولماذا؟' : 'Which tasks are at risk and why?', isAr() ? 'لخّص حالة فريقي' : 'Summarise my team\'s status'].map(x => `<button data-q="${esc(x)}">${SPARK(12)}${esc(x)}</button>`).join('')}</div><div class="msgs" id="gm"></div></div><div class="modal-f" style="display:block"><div class="cbox"><textarea id="gq" placeholder="${esc(t('Ask AI…'))}" autofocus>${esc(q || '')}</textarea><button class="send" id="gs" aria-label="${esc(t('Send'))}">${ic('send')}</button></div></div>`, 'wide');
  const send = async txt => { if (!txt.trim()) return; const box = $('#gm'); box.insertAdjacentHTML('beforeend', `<div class="msg u"></div><div class="msg a"><span class="typing"><i></i><i></i><i></i></span></div>`); box.children[box.children.length - 2].textContent = txt; const a = box.lastElementChild; $('#gq').value = ''; const res = await askAI(null, txt, x => { a.textContent = x; }); await typeOut(a, res); };
  $('#gs').onclick = () => send($('#gq').value); $('#gq').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('#gq').value); } });
  $$('.scrim .jump button').forEach(b => b.onclick = () => send(b.dataset.q));
  if (q) send(q);
}
async function typeOut(el, text) { if (!el) return; if (S.ai) { el.textContent = text; return; } el.textContent = ''; const words = text.split(/(\s+)/); for (let i = 0; i < words.length; i += 3) { el.textContent += words.slice(i, i + 3).join(''); await new Promise(r => setTimeout(r, 12)); } }
function planDay() { askGlobal(role() === 'officer' ? (isAr() ? 'خطط يومي حسب الأولوية ومستوى الخدمة' : 'Plan my day by SLA risk and priority') : (isAr() ? 'اقترح إعادة توزيع المهام على الفريق' : 'Suggest how to rebalance my team\'s workload')); }
