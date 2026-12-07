/* ---------- Spaces v3: For my department / Personal ----------
   Department space: lists of task types for a team; tasks keep workflow, SLA and approvals; visible to the department.
     TL / DM / Director can add lists — a standard type, an existing custom type, or design a new one (ttypes.js).
   Personal space: private task manager for one person — List / Table / Kanban, tags in the side menu,
     fields: title, description, status, priority, start, end, due, tags, checklist. No workflow, SLA or reporting.
   Delete uses an in-dialog confirmation (browser confirm() is blocked inside the published artifact). */
const spKind = x => x.kind || 'dept';
const spCanDept = () => role() !== 'officer';
const spSave = () => LS.set('spaces', S.spaces);
const spVisible = x => x.owner === S.me || (spKind(x) === 'dept' && x.vis !== 'me' && x.dept === me().dept);
const PT_ST = [['todo', 'To do', 'للتنفيذ'], ['doing', 'In progress', 'قيد التنفيذ'], ['done', 'Done', 'منجزة']];
const ptSt = k => PT_ST.find(s => s[0] === k) || PT_ST[0];
const ptStL = k => isAr() ? ptSt(k)[2] : ptSt(k)[1];
function ptMigrate(x) {
  if (!x.tasks) { x.tasks = (x.todos || []).map(t => ({ id: t.id, title: t.t, desc: '', status: t.done ? 'done' : 'todo', priority: 'medium', start: '', end: '', due: t.d || '', tags: [], checklist: [], created: nowISO() })); delete x.todos; delete x.pins; delete x.notes; }
  x.tags = x.tags || [];
  x.tasks.forEach(t => t.tags.forEach(g => { if (!x.tags.includes(g)) x.tags.push(g); }));
  return x;
}

/* ---------- sidebar ---------- */
customSpaces = function (r) {
  return S.spaces.filter(spVisible).map(x => {
    if (spKind(x) === 'personal') {
      ptMigrate(x);
      const on = r.name === 'pspace' && S.psp === x.id, open = x.tasks.filter(t => t.status !== 'done');
      return `<details open><summary><span class="sq" style="background:${x.color}">${esc(x.name.trim()[0].toUpperCase())}</span><span class="sp-nm">${esc(x.name)}</span><span class="sp-lock" title="${esc(L3('Personal — only you', 'شخصية — لك وحدك'))}">${ic('lock', 's')}</span><button class="sp-ed" data-editspace="${x.id}" title="${esc(L3('Edit space', 'تعديل'))}">${ic('more', 's')}</button></summary><div class="lst">
        <button data-psp="${x.id}" class="${on && !S.pspTag ? 'on' : ''}">${L3('All tasks', 'كل المهام')}<span class="c">${open.length}</span></button>
        ${x.tags.map(g => `<button data-psp="${x.id}:${esc(g)}" class="${on && S.pspTag === g ? 'on' : ''}"><span class="sp-hash">#</span>${esc(g)}<span class="c">${open.filter(t => t.tags.includes(g)).length}</span></button>`).join('')}
        <button class="sp-addl" data-pspnewtag="${x.id}">${ic('plus', 's')}${L3('Add tag', 'إضافة وسم')}</button></div></details>`;
    }
    const on = r.name === 'tasks' && S.f.space === x.id, canAdd = role() !== 'officer' && x.dept === me().dept;
    return `<details open><summary><span class="sq" style="background:${x.color}">${esc(x.name.trim()[0].toUpperCase())}</span><span class="sp-nm">${esc(x.name)}</span><button class="sp-ed" data-editspace="${x.id}" title="${esc(L3('Edit space', 'تعديل'))}">${ic('more', 's')}</button></summary><div class="lst">
      <button data-cspace="${x.id}" class="${on && S.f.type === 'all' ? 'on' : ''}">${L3('All tasks', 'كل المهام')}<span class="c">${spTasks(x)}</span></button>${x.types.filter(k => TYPES[k]).map(k => `<button data-cspace="${x.id}:${k}" class="${on && S.f.type === k ? 'on' : ''}">${TYPES[k].custom ? `<span class="sp-cdot" style="background:${TYPES[k].color || '#6A47D6'}"></span>` : ''}${esc(tyl(k))}<span class="c">${spTasks(x, k)}</span></button>`).join('')}
      ${canAdd ? `<button class="sp-addl" data-addlist="${x.id}">${ic('plus', 's')}${L3('Add list', 'إضافة قائمة')}</button>` : ''}</div></details>`;
  }).join('');
};

/* ---------- explainer under the two category cards ---------- */
function spExplain(kind) {
  const D = kind === 'dept', ok = t => `<li>${ic('check', 's')}<span>${esc(t)}</span></li>`, no = t => `<li class="no">${ic('x', 's')}<span>${esc(t)}</span></li>`;
  const ill = D
    ? `<div class="spx-ill dept"><div class="spx-win"><div class="spx-h"><i style="background:#2A6193"></i><b></b></div>${['FTR', 'Civil', 'Safety'].map((x, i) => `<div class="spx-row"><span class="spx-chip">${x}</span><span class="spx-ln"></span><span class="spx-n">${[4, 2, 1][i]}</span></div>`).join('')}</div><span class="spx-badge b1">${ic('clock', 's')}SLA</span><span class="spx-badge b2">${ic('users', 's')}${esc(me().dept)}</span><span class="spx-badge b3">${ic('check', 's')}${L3('Workflow', 'سير العمل')}</span></div>`
    : `<div class="spx-ill pers"><div class="spx-win"><div class="spx-h"><i style="background:#6A47D6"></i><b></b></div><div class="spx-kb">${[3, 2, 1].map((n, i) => `<div class="spx-col">${Array.from({ length: n }, () => `<span class="spx-card ${i === 2 ? 'dn' : ''}"></span>`).join('')}</div>`).join('')}</div></div><span class="spx-badge b1 lock">${ic('lock', 's')}${L3('Only you', 'لك وحدك')}</span><span class="spx-badge b2">#${L3('follow-up', 'متابعة')}</span></div>`;
  const list = D
    ? ok(L3('Lists for standard or your own custom task types', 'قوائم لأنواع مهام قياسية أو مخصصة')) + ok(L3('Tasks follow their workflow, SLA and approvals', 'تتبع المهام سير العمل ومستوى الخدمة والاعتماد')) + ok(L3(`Visible to everyone in ${me().dept}`, `يراها الجميع في ${me().dept}`)) + ok(L3('Counts in team reports', 'تُحتسب في تقارير الفريق'))
    : ok(L3('Your own tasks in List, Table and Kanban views', 'مهامك في عرض القائمة والجدول وكانبان')) + ok(L3('Start, end and due dates, priority and a checklist', 'تواريخ البدء والانتهاء والاستحقاق والأولوية وقائمة تحقق')) + ok(L3('Tags become lists in the side menu', 'تتحول الوسوم إلى قوائم في القائمة الجانبية')) + no(L3('No workflow, SLA or approvals', 'لا سير عمل ولا مستوى خدمة ولا اعتماد')) + no(L3('Not shared, not in reports', 'غير مشتركة ولا تظهر في التقارير'));
  return `<div class="spx ${D ? 'dept' : 'pers'}">${ill}<div class="spx-t"><b>${esc(D ? L3('A shared space for team work', 'مساحة مشتركة لعمل الفريق') : L3('A private task manager just for you', 'مدير مهام خاص بك وحدك'))}</b><ul>${list}</ul></div></div>`;
}

/* ---------- create / edit space ---------- */
spaceModal = function (id) {
  const ex = S.spaces.find(s => s.id === id);
  const x = ex || { name: '', color: SP_COLORS[2], dept: me().dept, types: [], desc: '', vis: 'dept', kind: spCanDept() ? 'dept' : 'personal' };
  let kind = spKind(x), color = x.color;
  const cards = [
    ['dept', 'users', L3('For my department', 'لإدارتي'), L3(`Shared with ${me().dept}. Groups the task types a team works on — tasks keep their workflow and SLA.`, `مشتركة مع ${me().dept}. تجمع أنواع المهام التي يعمل عليها الفريق مع بقاء سير العمل ومستوى الخدمة.`)],
    ['personal', 'lock', L3('Personal', 'شخصية'), L3('Only for you — your own tasks with dates, priority, tags and checklists. No workflow, SLA or reporting.', 'لك وحدك: مهامك بتواريخ وأولوية ووسوم وقوائم تحقق. بلا سير عمل أو مستوى خدمة أو تقارير.')],
  ];
  const dTypes = () => Object.keys(TYPES).filter(k => TYPES[k].dept === me().dept || TYPES[k].dept === 'ANY');
  const body = () => `
    ${ex ? `<div class="sp-kind-fixed">${ic(kind === 'dept' ? 'users' : 'lock', 's')}${esc(kind === 'dept' ? L3('Department space', 'مساحة إدارة') : L3('Personal space', 'مساحة شخصية'))}<span class="muted">· ${esc(L3('the type can’t be changed after creation', 'لا يمكن تغيير النوع بعد الإنشاء'))}</span></div>` : `<div><label class="lbl req">${L3('What kind of space?', 'ما نوع المساحة؟')}</label><div class="sp-cards" role="radiogroup">${cards.map(c => { const dis = c[0] === 'dept' && !spCanDept(); return `<button type="button" role="radio" aria-checked="${kind === c[0]}" class="sp-card ${kind === c[0] ? 'on' : ''}" data-spk="${c[0]}" ${dis ? 'disabled' : ''}><span class="sp-radio"></span><span class="sp-cic">${ic(c[1])}</span><b>${esc(c[2])}</b><span class="sp-cd">${esc(dis ? L3('Team Leads, Division Managers and Directors create department spaces.', 'ينشئ قادة الفرق ومدراء الأقسام والمدراء مساحات الإدارة.') : c[3])}</span></button>`; }).join('')}</div></div>${spExplain(kind)}`}
    <div><label class="lbl req">${L3('Space name', 'اسم المساحة')}</label><input class="in" id="spn" maxlength="40" value="${esc(x.name)}" placeholder="${esc(kind === 'dept' ? L3('e.g. Renewables programme', 'مثال: مشاريع الطاقة المتجددة') : L3('e.g. My follow-ups', 'مثال: متابعاتي'))}"><div class="nt-err" id="spe"></div></div>
    <div><label class="lbl">${L3('Colour', 'اللون')}</label><div class="sw-row">${SP_COLORS.map(c => `<button type="button" class="sw ${c === color ? 'on' : ''}" data-sw="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
    ${kind === 'dept' ? `<div><label class="lbl req">${L3('Lists (task types)', 'القوائم (أنواع المهام)')}</label><div class="chips" id="spt">${dTypes().map(k => `<label class="chipc ${x.types.includes(k) ? 'on' : ''}"><input type="checkbox" value="${k}" ${x.types.includes(k) ? 'checked' : ''}>${TYPES[k].custom ? `<span class="sp-cdot" style="background:${TYPES[k].color}"></span>` : ''}${esc(tyl(k))}</label>`).join('')}</div><div class="tiny muted" style="margin-top:6px">${esc(L3('Need a type that isn’t here? Use “Add list → Design a new task type” in the side menu.', 'تحتاج نوعاً غير موجود؟ استخدم «إضافة قائمة ← تصميم نوع مهمة جديد» في القائمة الجانبية.'))}</div></div>` : ''}
    <div><label class="lbl">${L3('Description', 'الوصف')}</label><input class="in" id="spdesc" value="${esc(x.desc || '')}" placeholder="${esc(L3('Optional', 'اختياري'))}"></div>`;
  modal(`<div class="nt-h"><span class="nt-ic" style="background:${color}1a;color:${color}" id="spic">${ic('layers', 'l')}</span><div class="grow"><h3>${esc(ex ? L3('Edit space', 'تعديل المساحة') : L3('Create a space', 'مساحة جديدة'))}</h3><p>${esc(L3('Organise work your way — for your team or just for yourself', 'نظّم عملك بطريقتك — لفريقك أو لنفسك فقط'))}</p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b nt-b sp-b" id="spbody">${body()}</div>
    <div class="modal-f" id="spfoot">${ex ? `<button class="btn dan" id="spdel" style="margin-inline-end:auto">${ic('x', 's')}${esc(L3('Delete space', 'حذف المساحة'))}</button>` : ''}<button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="spok">${ic(ex ? 'check' : 'plus')}${esc(ex ? L3('Save', 'حفظ') : L3('Create space', 'إنشاء المساحة'))}</button></div>`, 'nt sp-modal');
  const wire = () => {
    $$('[data-spk]').forEach(b => b.onclick = () => { if (b.disabled) return; const keep = { name: $('#spn').value, desc: $('#spdesc').value }; kind = b.dataset.spk; $('#spbody').innerHTML = body(); $('#spn').value = keep.name; $('#spdesc').value = keep.desc; wire(); });
    $$('[data-sw]').forEach(b => b.onclick = () => { color = b.dataset.sw; $$('[data-sw]').forEach(y => y.classList.toggle('on', y === b)); const i = $('#spic'); i.style.background = color + '1a'; i.style.color = color; });
    $$('#spt input').forEach(i => i.onchange = () => i.parentElement.classList.toggle('on', i.checked));
  };
  wire();
  $('#spok').onclick = () => {
    const name = $('#spn').value.trim(), tys = $$('#spt input:checked').map(i => i.value);
    if (!name) { $('#spe').textContent = L3('Give the space a name', 'أدخل اسماً'); $('#spn').focus(); return; }
    if (kind === 'dept' && !tys.length) { $('#spe').textContent = L3('Pick at least one task type', 'اختر نوعاً واحداً على الأقل'); return; }
    const v = { ...(ex || {}), id: id || 'sp-' + Date.now().toString(36), kind, name, color, desc: $('#spdesc').value.trim(), owner: x.owner || S.me };
    if (kind === 'dept') Object.assign(v, { dept: me().dept, vis: 'dept', types: tys }); else Object.assign(v, { dept: me().dept, vis: 'me', types: [], tasks: v.tasks || [], tags: v.tags || [] });
    if (ex) S.spaces[S.spaces.findIndex(s => s.id === id)] = v; else S.spaces.push(v);
    spSave(); closeModal();
    if (!ex && kind === 'personal') { S.psp = v.id; S.pspTag = null; history.replaceState(null, '', '#pspace'); }
    render();
    toast((ex ? L3('Saved ', 'حُفظت ') : L3('Space created: ', 'أُنشئت المساحة ')) + name);
  };
  const del = $('#spdel');
  if (del) del.onclick = () => {
    $('#spfoot').innerHTML = `<div class="sp-delc">${ic('alert')}<span class="grow"><b>${esc(L3(`Delete “${x.name}”?`, `حذف «${x.name}»؟`))}</b> ${esc(kind === 'dept' ? L3('Tasks are not affected — only this sidebar group is removed.', 'لن تتأثر المهام — تُحذف هذه المجموعة من الشريط الجانبي فقط.') : L3('Your tasks and tags in it will be deleted.', 'ستُحذف مهامك ووسومك فيها.'))}</span><button class="btn" id="spkeep">${esc(L3('Keep', 'إبقاء'))}</button><button class="btn danger" id="spdelok">${ic('x', 's')}${esc(L3('Delete', 'حذف'))}</button></div>`;
    $('#spkeep').onclick = () => { closeModal(); spaceModal(id); };
    $('#spdelok').onclick = () => {
      const i = S.spaces.findIndex(s => s.id === id), gone = S.spaces[i];
      S.spaces.splice(i, 1); spSave(); if (S.f.space === id) S.f.space = 'all';
      closeModal(); if (route().name === 'pspace' && S.psp === id) history.replaceState(null, '', '#home'); render();
      toast(L3('Space deleted', 'حُذفت المساحة'), 'check');
      const tw = $('.toast-w .toast:last-child'); if (tw) { const u = document.createElement('button'); u.className = 'toast-undo'; u.textContent = L3('Undo', 'تراجع'); u.onclick = () => { S.spaces.splice(i, 0, gone); spSave(); render(); toast(L3('Space restored', 'استُعيدت المساحة'), 'refresh'); }; tw.appendChild(u); }
    };
  };
};

/* ---------- personal space: task manager ---------- */
const pspCur = () => { const x = S.spaces.find(s => s.id === S.psp && s.owner === S.me); return x && ptMigrate(x); };
const ptDue = d => { if (!d) return ''; const n = Math.ceil((new Date(d + 'T23:59') - Date.now()) / DAY); return `<span class="psp-due ${n < 0 ? 'late' : n <= 1 ? 'soon' : ''}">${ic('clock', 's')}${fdate(new Date(d + 'T12:00').toISOString())}</span>`; };
const ptD = d => d ? fdate(new Date(d + 'T12:00').toISOString()) : '—';
const ptTags = (t, max = 3) => t.tags.slice(0, max).map(g => `<span class="pt-tag">#${esc(g)}</span>`).join('') + (t.tags.length > max ? `<span class="pt-tag">+${t.tags.length - max}</span>` : '');
const ptCl = t => t.checklist.length ? `<span class="pt-cl ${t.checklist.every(c => c.done) ? 'all' : ''}">${ic('check', 's')}${t.checklist.filter(c => c.done).length}/${t.checklist.length}</span>` : '';
const ptPrio = p => `<span class="pt-pr ${p}">${ic('flag', 's')}${esc(isAr() ? I18N.ar[p] : PRL[p])}</span>`;
function pspPage() {
  const x = pspCur(); if (!x) return dashPage();
  const v = S.pspView || 'list', tag = S.pspTag, q = normQ(S.pspQ || '');
  const L = x.tasks.filter(t => (!tag || t.tags.includes(tag)) && (!q || normQ(t.title + ' ' + t.desc + ' ' + t.tags.join(' ')).includes(q)));
  const ord = { critical: 0, high: 1, medium: 2, low: 3 }, srt = a => a.slice().sort((p, r) => (p.status === 'done') - (r.status === 'done') || (p.due || '9').localeCompare(r.due || '9') || ord[p.priority] - ord[r.priority]);
  const views = [['list', 'list', L3('List', 'قائمة')], ['table', 'table', L3('Table', 'جدول')], ['kanban', 'board', L3('Kanban', 'كانبان')]];
  const list = () => `<div class="card pt-list">${srt(L).map(t => `<div class="pt-row ${t.status === 'done' ? 'done' : ''}" data-pted="${t.id}" role="button" tabindex="0"><button class="psp-cb ${t.status === 'done' ? 'on' : ''}" data-ptdone="${t.id}" aria-label="${esc(L3('Mark done', 'إنجاز'))}">${t.status === 'done' ? ic('check', 's') : ''}</button><div class="grow ell"><span class="pt-ti" dir="auto">${esc(t.title)}</span><div class="pt-meta">${ptTags(t)}${ptCl(t)}${t.start || t.end ? `<span class="tiny muted">${ptD(t.start)} → ${ptD(t.end)}</span>` : ''}</div></div>${t.status === 'doing' ? `<span class="pt-st doing">${esc(ptStL('doing'))}</span>` : ''}${ptPrio(t.priority)}${ptDue(t.due)}</div>`).join('')}</div>`;
  const table = () => `<div class="card tbl-wrap pt-tw"><table class="t pt-t"><thead><tr><th>${L3('Task', 'المهمة')}</th><th>${L3('Status', 'الحالة')}</th><th>${L3('Priority', 'الأولوية')}</th><th>${L3('Start', 'البدء')}</th><th>${L3('End', 'الانتهاء')}</th><th>${L3('Due', 'الاستحقاق')}</th><th>${L3('Tags', 'الوسوم')}</th><th>${L3('Checklist', 'قائمة التحقق')}</th></tr></thead><tbody>${srt(L).map(t => `<tr class="r" data-pted="${t.id}"><td class="b" dir="auto">${esc(t.title)}</td><td><span class="pt-st ${t.status}">${esc(ptStL(t.status))}</span></td><td>${ptPrio(t.priority)}</td><td>${ptD(t.start)}</td><td>${ptD(t.end)}</td><td>${t.due ? ptDue(t.due) : '—'}</td><td>${ptTags(t, 4) || '—'}</td><td>${ptCl(t) || '—'}</td></tr>`).join('')}</tbody></table></div>`;
  const kanban = () => `<div class="pt-kb">${PT_ST.map(s => { const C = srt(L.filter(t => t.status === s[0])); return `<div class="pt-kc" data-ptcol="${s[0]}"><div class="pt-kh"><span class="pt-st ${s[0]}">${esc(isAr() ? s[2] : s[1])}</span><span class="tiny muted">${C.length}</span><span class="grow"></span><button class="btn icon sm" data-ptnew="${s[0]}" aria-label="${esc(L3('Add', 'إضافة'))}">${ic('plus', 's')}</button></div>${C.map(t => `<div class="pt-kcard ${t.status === 'done' ? 'done' : ''}" draggable="true" data-ptdrag="${t.id}" data-pted="${t.id}"><div class="pt-ti" dir="auto">${esc(t.title)}</div><div class="pt-meta">${ptTags(t, 2)}${ptCl(t)}</div><div class="row between" style="margin-top:8px">${ptPrio(t.priority)}${ptDue(t.due)}</div></div>`).join('') || `<div class="pt-kemp tiny muted">${esc(L3('Drop tasks here', 'أفلت المهام هنا'))}</div>`}</div>`; }).join('')}</div>`;
  const empty = !x.tasks.length ? `<div class="card">${emptyState({ icon: 'check', orbit: ['clock', 'flag', 'lock', 'board', 'table'], title: L3('No tasks yet', 'لا مهام بعد'), text: L3('Plan your own work here — follow-ups, reading, prep for a site visit. Add dates, priority, tags and a checklist. It’s private and never affects SLAs or reports.', 'خطّط لعملك هنا: متابعات، قراءة، تحضير لزيارة ميدانية. أضف تواريخ وأولوية ووسوماً وقائمة تحقق. هي خاصة ولا تؤثر في مستوى الخدمة أو التقارير.'), ctas: [{ label: L3('Add first task', 'أضف أول مهمة'), icon: 'plus', kind: 'pri', attrs: 'data-ptnew="todo"' }] })}</div>`
    : !L.length ? `<div class="card">${emptyState({ icon: 'search', orbit: ['filter', 'flag'], title: L3('No tasks match', 'لا مهام مطابقة'), text: tag ? L3(`Nothing tagged #${tag} yet. Add a task with this tag, or show all tasks.`, `لا شيء موسوم #${tag} بعد. أضف مهمة بهذا الوسم أو اعرض كل المهام.`) : L3('Try another search.', 'جرّب بحثاً آخر.'), ctas: [{ label: L3('Add task', 'إضافة مهمة'), icon: 'plus', kind: 'pri', attrs: 'data-ptnew="todo"' }, { label: L3('Show all', 'عرض الكل'), attrs: `data-psp="${x.id}"` }] })}</div>` : '';
  return `<div class="page psp" style="--spc:${x.color}">
    <div class="ptitle"><div class="row" style="gap:14px;align-items:flex-start"><span class="psp-sq">${esc(x.name.trim()[0].toUpperCase())}</span><div><h1>${esc(x.name)}${tag ? ` <span class="psp-tagh">#${esc(tag)}</span>` : ''}</h1><p><span class="psp-tag">${ic('lock', 's')}${esc(L3('Personal · only you', 'شخصية · لك وحدك'))}</span> <span class="tiny muted">${esc(L3('No workflow, SLA or reporting', 'بلا سير عمل أو مستوى خدمة أو تقارير'))}</span></p></div></div><div class="row" style="gap:8px"><button class="btn" data-editspace="${x.id}">${ic('gear', 's')}${esc(L3('Edit space', 'تعديل المساحة'))}</button><button class="btn pri" data-ptnew="todo">${ic('plus', 's')}${esc(L3('New task', 'مهمة جديدة'))}</button></div></div>
    <div class="pt-bar"><div class="views">${views.map(w => `<button data-ptview="${w[0]}" class="${v === w[0] ? 'on' : ''}">${ic(w[1])}${esc(w[2])}</button>`).join('')}</div><span class="grow"></span>${tag ? `<button class="fbtn on" data-psp="${x.id}">#${esc(tag)}${ic('x', 's')}</button>` : ''}<label class="srch pt-srch">${ic('search', 's')}<input id="ptq" placeholder="${esc(L3('Search my tasks…', 'ابحث في مهامي…'))}" value="${esc(S.pspQ || '')}"></label></div>
    ${x.tasks.length ? `<div class="pt-quick">${ic('plus', 's')}<input id="ptadd" dir="auto" maxlength="160" placeholder="${esc(L3('Quick add a task — type #tag to tag it, press Enter', 'أضف مهمة سريعة — اكتب #وسم لوسمها ثم Enter'))}"></div>` : ''}
    ${empty || (v === 'table' ? table() : v === 'kanban' ? kanban() : list())}</div>`;
}

/* task editor */
function ptEdit(x, id, st) {
  const ex = x.tasks.find(t => t.id === id), t0 = ex ? JSON.parse(JSON.stringify(ex)) : { id: 'pt' + Date.now().toString(36), title: '', desc: '', status: st || 'todo', priority: 'medium', start: '', end: '', due: '', tags: S.pspTag ? [S.pspTag] : [], checklist: [], created: nowISO() };
  const tags = () => t0.tags.map((g, i) => `<span class="pt-tagc">#${esc(g)}<button type="button" data-pttagx="${i}" aria-label="Remove">${ic('x', 's')}</button></span>`).join('');
  const cl = () => t0.checklist.map((c, i) => `<div class="pt-cli"><button type="button" class="psp-cb ${c.done ? 'on' : ''}" data-ptcli="${i}">${c.done ? ic('check', 's') : ''}</button><input class="in" data-ptclt="${i}" value="${esc(c.t)}" dir="auto"><button type="button" class="btn icon sm" data-ptclx="${i}" aria-label="Remove">${ic('x', 's')}</button></div>`).join('');
  modal(`<div class="nt-h"><span class="nt-ic" style="background:${x.color}1a;color:${x.color}">${ic('check', 'l')}</span><div class="grow"><h3>${esc(ex ? L3('Edit task', 'تعديل المهمة') : L3('New personal task', 'مهمة شخصية جديدة'))}</h3><p>${ic('lock', 's')} ${esc(x.name)} · ${esc(L3('only you can see this', 'لا يراها غيرك'))}</p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b nt-b pt-ed">
      <div><label class="lbl req">${L3('Title', 'العنوان')}</label><input class="in" id="pttitle" dir="auto" maxlength="160" value="${esc(t0.title)}" placeholder="${esc(L3('e.g. Prepare questions for the Yanbu site visit', 'مثال: تحضير أسئلة زيارة موقع ينبع'))}"><div class="nt-err" id="pterr"></div></div>
      <div><label class="lbl">${L3('Description', 'الوصف')}</label><textarea class="in" id="ptdesc" rows="3" dir="auto">${esc(t0.desc)}</textarea></div>
      <div class="nt-2"><div><label class="lbl">${L3('Status', 'الحالة')}</label><select class="in" id="ptst">${PT_ST.map(s => `<option value="${s[0]}" ${t0.status === s[0] ? 'selected' : ''}>${esc(isAr() ? s[2] : s[1])}</option>`).join('')}</select></div><div><label class="lbl">${L3('Priority', 'الأولوية')}</label><select class="in" id="ptpr">${['critical', 'high', 'medium', 'low'].map(p => `<option value="${p}" ${t0.priority === p ? 'selected' : ''}>${esc(isAr() ? I18N.ar[p] : PRL[p])}</option>`).join('')}</select></div></div>
      <div class="pt-dates"><div><label class="lbl">${L3('Start', 'البدء')}</label><input class="in" type="date" id="ptstart" value="${t0.start}"></div><div><label class="lbl">${L3('End', 'الانتهاء')}</label><input class="in" type="date" id="ptend" value="${t0.end}"></div><div><label class="lbl">${L3('Due', 'الاستحقاق')}</label><input class="in" type="date" id="ptdue" value="${t0.due}"></div></div>
      <div><label class="lbl">${L3('Tags', 'الوسوم')} <span class="muted tiny">${esc(L3('— each tag becomes a list in the side menu', '— كل وسم يصبح قائمة في القائمة الجانبية'))}</span></label><div class="pt-tagw"><span id="pttags">${tags()}</span><input id="pttagi" list="pttagl" placeholder="${esc(L3('Add a tag, press Enter', 'أضف وسماً ثم Enter'))}"><datalist id="pttagl">${x.tags.map(g => `<option value="${esc(g)}">`).join('')}</datalist></div></div>
      <div><label class="lbl">${L3('Checklist', 'قائمة التحقق')} <span class="muted tiny" id="ptcln">${t0.checklist.length ? t0.checklist.filter(c => c.done).length + '/' + t0.checklist.length : ''}</span></label><div id="ptcl" class="pt-clw">${cl()}</div><div class="pt-cladd"><input class="in" id="ptcladd" dir="auto" placeholder="${esc(L3('Add an item, press Enter', 'أضف بنداً ثم Enter'))}"><button type="button" class="btn sm" data-ptcladd="1">${ic('plus', 's')}${L3('Add', 'إضافة')}</button></div></div>
    </div>
    <div class="modal-f" id="ptfoot">${ex ? `<button class="btn dan" id="ptdel" style="margin-inline-end:auto">${ic('x', 's')}${esc(L3('Delete', 'حذف'))}</button>` : ''}<button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="ptok">${ic('check')}${esc(ex ? L3('Save', 'حفظ') : L3('Add task', 'إضافة المهمة'))}</button></div>`, 'nt pt-modal');
  const sync = () => { $('#pttags').innerHTML = tags(); $('#ptcl').innerHTML = cl(); $('#ptcln').textContent = t0.checklist.length ? t0.checklist.filter(c => c.done).length + '/' + t0.checklist.length : ''; };
  const addTag = () => { const g = $('#pttagi').value.trim().replace(/^#/, '').replace(/\s+/g, '-').slice(0, 24); if (g && !t0.tags.includes(g)) t0.tags.push(g); $('#pttagi').value = ''; sync(); };
  const addCl = () => { const v = $('#ptcladd').value.trim(); if (!v) return; t0.checklist.push({ t: v, done: false }); $('#ptcladd').value = ''; sync(); $('#ptcladd').focus(); };
  $('#pttagi').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } });
  $('#ptcladd').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addCl(); } });
  $('.pt-ed').addEventListener('click', e => { const b = e.target.closest('[data-pttagx],[data-ptcli],[data-ptclx],[data-ptcladd]'); if (!b) return; const d = b.dataset;
    if (d.pttagx != null) t0.tags.splice(+d.pttagx, 1); else if (d.ptcli != null) t0.checklist[+d.ptcli].done = !t0.checklist[+d.ptcli].done; else if (d.ptclx != null) t0.checklist.splice(+d.ptclx, 1); else return addCl(); sync(); });
  $('.pt-ed').addEventListener('input', e => { if (e.target.dataset.ptclt != null) t0.checklist[+e.target.dataset.ptclt].t = e.target.value; });
  $('#pttitle').focus();
  $('#ptok').onclick = () => {
    if ($('#pttagi').value.trim()) addTag();
    const ti = $('#pttitle').value.trim(); if (!ti) { $('#pterr').textContent = L3('Give the task a title', 'أدخل عنواناً'); return; }
    const s0 = $('#ptstart').value, e0 = $('#ptend').value; if (s0 && e0 && e0 < s0) { $('#pterr').textContent = L3('End date is before the start date', 'تاريخ الانتهاء قبل تاريخ البدء'); return; }
    Object.assign(t0, { title: ti, desc: $('#ptdesc').value.trim(), status: $('#ptst').value, priority: $('#ptpr').value, start: s0, end: e0, due: $('#ptdue').value });
    t0.checklist = t0.checklist.filter(c => c.t.trim());
    if (ex) Object.assign(ex, t0); else x.tasks.unshift(t0);
    t0.tags.forEach(g => { if (!x.tags.includes(g)) x.tags.push(g); });
    spSave(); closeModal(); render(); toast(ex ? L3('Task saved', 'حُفظت المهمة') : L3('Task added', 'أُضيفت المهمة'));
  };
  const del = $('#ptdel'); if (del) del.onclick = () => {
    $('#ptfoot').innerHTML = `<div class="sp-delc">${ic('alert')}<span class="grow"><b>${esc(L3('Delete this task?', 'حذف هذه المهمة؟'))}</b></span><button class="btn" data-close>${esc(L3('Keep', 'إبقاء'))}</button><button class="btn danger" id="ptdelok">${ic('x', 's')}${esc(L3('Delete', 'حذف'))}</button></div>`;
    $('#ptdelok').onclick = () => { x.tasks = x.tasks.filter(t => t.id !== id); spSave(); closeModal(); render(); toast(L3('Task deleted', 'حُذفت المهمة')); };
  };
}

/* events */
document.addEventListener('input', e => { if (e.target.id === 'ptq') { S.pspQ = e.target.value; const pos = e.target.selectionStart; render(); const q = $('#ptq'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } } });
document.addEventListener('keydown', e => {
  if (e.target.id === 'ptadd' && e.key === 'Enter') { e.preventDefault(); const x = pspCur(), raw = e.target.value.trim(); if (!x || !raw) return; const tg = [...raw.matchAll(/#([^\s#]+)/g)].map(m => m[1].slice(0, 24)), title = raw.replace(/#[^\s#]+/g, '').replace(/\s+/g, ' ').trim() || raw; if (S.pspTag && !tg.includes(S.pspTag)) tg.push(S.pspTag); x.tasks.unshift({ id: 'pt' + Date.now().toString(36), title, desc: '', status: 'todo', priority: 'medium', start: '', end: '', due: '', tags: tg, checklist: [], created: nowISO() }); tg.forEach(g => { if (!x.tags.includes(g)) x.tags.push(g); }); spSave(); render(); toast(L3('Task added', 'أُضيفت المهمة')); setTimeout(() => { const q = $('#ptadd'); q && q.focus(); }, 0); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('pt-row')) { e.preventDefault(); const x = pspCur(); x && ptEdit(x, e.target.dataset.pted); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-psp],[data-ptview],[data-ptnew],[data-ptdone],[data-pted],[data-pspnewtag],[data-addlist]'); if (!b) return;
  const d = b.dataset;
  if (d.addlist) { e.preventDefault(); e.stopPropagation(); if (typeof addListPop === 'function') addListPop(b, d.addlist); return; }
  if (d.pspnewtag) {
    e.preventDefault(); e.stopPropagation();
    const x = S.spaces.find(s => s.id === d.pspnewtag); if (!x) return; ptMigrate(x);
    pop(b, `<div style="padding:10px;display:flex;gap:6px"><input class="in" id="pnt" placeholder="${esc(L3('Tag name', 'اسم الوسم'))}" style="height:34px"><button class="btn pri sm" id="pntok">${esc(L3('Add', 'إضافة'))}</button></div>`, 260);
    const ok = () => { const g = $('#pnt').value.trim().replace(/^#/, '').replace(/\s+/g, '-').slice(0, 24); if (!g) return; if (!x.tags.includes(g)) x.tags.push(g); spSave(); closePop(); S.psp = x.id; S.pspTag = g; route().name === 'pspace' ? render() : go('pspace'); };
    $('#pnt').focus(); $('#pntok').onclick = ok; $('#pnt').addEventListener('keydown', ev => { if (ev.key === 'Enter') ok(); });
    return;
  }
  if (b.hasAttribute('data-psp')) { e.preventDefault(); e.stopPropagation(); const i = d.psp.indexOf(':'); S.psp = i < 0 ? d.psp : d.psp.slice(0, i); S.pspTag = i < 0 ? null : d.psp.slice(i + 1); S.pspQ = ''; if (innerWidth < 760) S.side = false; route().name === 'pspace' ? render() : go('pspace'); return; }
  if (route().name !== 'pspace' && !$('.pt-modal')) return;
  const x = pspCur(); if (!x) return;
  if (d.ptview) { S.pspView = d.ptview; render(); return; }
  if (d.ptnew) { e.stopPropagation(); ptEdit(x, null, d.ptnew); return; }
  if (d.ptdone) { e.stopPropagation(); const t0 = x.tasks.find(t => t.id === d.ptdone); t0.status = t0.status === 'done' ? 'todo' : 'done'; spSave(); render(); return; }
  if (d.pted && !e.target.closest('.modal')) { ptEdit(x, d.pted); return; }
}, true);
/* kanban drag & drop */
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('[data-ptdrag]'); if (!c) return; e.dataTransfer.setData('text/plain', c.dataset.ptdrag); e.dataTransfer.effectAllowed = 'move'; c.classList.add('drag'); });
document.addEventListener('dragend', e => { const c = e.target.closest && e.target.closest('[data-ptdrag]'); c && c.classList.remove('drag'); $$('.pt-kc.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('dragover', e => { const col = e.target.closest && e.target.closest('[data-ptcol]'); if (!col) return; e.preventDefault(); $$('.pt-kc.over').forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); });
document.addEventListener('drop', e => { const col = e.target.closest && e.target.closest('[data-ptcol]'); if (!col) return; e.preventDefault(); const x = pspCur(), id = e.dataTransfer.getData('text/plain'), t0 = x && x.tasks.find(t => t.id === id); if (!t0) return; t0.status = col.dataset.ptcol; spSave(); render(); toast(L3('Moved to ', 'نُقلت إلى ') + ptStL(t0.status)); });
