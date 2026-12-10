/* Custom spaces + Create-task dialog */
S.spaces = LS.get('spaces', []);
const SP_COLORS = ['#517632', '#2A6193', '#6A47D6', '#B25B00', '#0E7A7A', '#C2547A', '#474D43'];
function spaceMatch(x) { const id = S.f && S.f.space; if (!id || id === 'all') return true; const sp = S.spaces.find(s => s.id === id); return !sp || (sp.types.includes(x.type) && (sp.dept === 'ALL' || x.dept === sp.dept)); }
function spTasks(sp, ty) { return (role() === 'officer' ? visible() : TASKS.filter(x => x.dept === me().dept)).filter(x => x.status !== 'approved' && !x.archived && (sp.dept === 'ALL' || x.dept === sp.dept) && (ty ? x.type === ty : sp.types.includes(x.type))).length; }
function customSpaces(r) {
  const m = me(), L = S.spaces.filter(x => x.owner === S.me || x.dept === m.dept);
  return L.map(x => { const on = r.name === 'tasks' && S.f.space === x.id; return `<details open><summary><span class="sq" style="background:${x.color}">${esc(x.name.trim()[0].toUpperCase())}</span><span class="sp-nm">${esc(x.name)}</span><button class="sp-ed" data-editspace="${x.id}" title="${isAr() ? 'تعديل' : 'Edit space'}">${ic('more', 's')}</button></summary><div class="lst">
    <button data-cspace="${x.id}" class="${on && S.f.type === 'all' ? 'on' : ''}">${isAr() ? 'كل المهام' : 'All tasks'}<span class="c">${spTasks(x)}</span></button>${x.types.map(k => `<button data-cspace="${x.id}:${k}" class="${on && S.f.type === k ? 'on' : ''}">${esc(tyl(k))}<span class="c">${spTasks(x, k)}</span></button>`).join('')}</div></details>`; }).join('');
}
function spaceChip() { const sp = S.f.space && S.spaces.find(s => s.id === S.f.space); return sp ? `<button class="fbtn on" data-clrspace title="${isAr() ? 'إزالة' : 'Remove'}"><span class="sq-s" style="background:${sp.color}"></span>${esc(sp.name)}${ic('x', 's')}</button>` : ''; }
function spaceModal(id) {
  const x = S.spaces.find(s => s.id === id) || { name: '', color: SP_COLORS[2], dept: me().dept, types: [], desc: '', vis: 'dept' };
  const types = Object.keys(TYPES);
  modal(`<div class="nt-h"><span class="nt-ic" style="background:${x.color}1a;color:${x.color}" id="spic">${ic('layers', 'l')}</span><div class="grow"><h3>${id ? (isAr() ? 'تعديل المساحة' : 'Edit space') : (isAr() ? 'مساحة جديدة' : 'Create a space')}</h3><p>${isAr() ? 'جمّع أنواع المهام التي يعمل عليها فريقك في مكان واحد' : 'Group the task types a team works on, with its own lists in the sidebar'}</p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b nt-b"><div><label class="lbl req">${isAr() ? 'اسم المساحة' : 'Space name'}</label><input class="in" id="spn" maxlength="40" value="${esc(x.name)}" placeholder="${isAr() ? 'مثال: مشاريع الطاقة المتجددة' : 'e.g. Renewables programme'}" autofocus><div class="nt-err" id="spe"></div></div>
      <div><label class="lbl">${isAr() ? 'اللون' : 'Colour'}</label><div class="sw-row">${SP_COLORS.map(c => `<button type="button" class="sw ${c === x.color ? 'on' : ''}" data-sw="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
      <div class="nt-2"><div><label class="lbl req">${t('Department')}</label><select class="in" id="spd">${[['PSD', 'PSD — Project Studies'], ['MSD', 'MSD — Market Studies']].filter(o => o[0] === me().dept).map(o => `<option value="${o[0]}" ${x.dept === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>
      <div><label class="lbl">${isAr() ? 'الظهور' : 'Visible to'}</label><select class="in" id="spv"><option value="dept" ${x.vis === 'dept' ? 'selected' : ''}>${isAr() ? 'الإدارة' : 'Department'}</option><option value="me" ${x.vis === 'me' ? 'selected' : ''}>${isAr() ? 'أنا فقط' : 'Only me'}</option></select></div></div>
      <div><label class="lbl req">${isAr() ? 'القوائم (أنواع المهام)' : 'Lists (task types)'}</label><div class="chips" id="spt">${types.map(k => `<label class="chipc ${x.types.includes(k) ? 'on' : ''}"><input type="checkbox" value="${k}" ${x.types.includes(k) ? 'checked' : ''}>${esc(tyl(k))}</label>`).join('')}</div></div>
      <div><label class="lbl">${isAr() ? 'الوصف' : 'Description'}</label><input class="in" id="spdesc" value="${esc(x.desc || '')}" placeholder="${isAr() ? 'اختياري' : 'Optional'}"></div></div>
    <div class="modal-f">${id ? `<button class="btn dan" id="spdel" style="margin-inline-end:auto">${ic('x', 's')}${isAr() ? 'حذف' : 'Delete space'}</button>` : ''}<button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="spok">${ic(id ? 'check' : 'plus')}${id ? (isAr() ? 'حفظ' : 'Save') : (isAr() ? 'إنشاء المساحة' : 'Create space')}</button></div>`, 'nt');
  let color = x.color;
  $$('[data-sw]').forEach(b => b.onclick = () => { color = b.dataset.sw; $$('[data-sw]').forEach(y => y.classList.toggle('on', y === b)); const i = $('#spic'); i.style.background = color + '1a'; i.style.color = color; });
  $$('#spt input').forEach(i => i.onchange = () => i.parentElement.classList.toggle('on', i.checked));
  $('#spok').onclick = () => {
    const name = $('#spn').value.trim(), tys = $$('#spt input:checked').map(i => i.value);
    if (!name || !tys.length) { $('#spe').textContent = !name ? (isAr() ? 'أدخل اسماً' : 'Give the space a name') : (isAr() ? 'اختر نوعاً واحداً على الأقل' : 'Pick at least one task type'); return; }
    const v = { id: id || 'sp-' + Date.now().toString(36), name, color, dept: $('#spd').value, vis: $('#spv').value, types: tys, desc: $('#spdesc').value.trim(), owner: x.owner || S.me };
    if (id) S.spaces[S.spaces.findIndex(s => s.id === id)] = v; else S.spaces.push(v);
    LS.set('spaces', S.spaces); closeModal(); toast((id ? (isAr() ? 'حُفظت ' : 'Saved ') : (isAr() ? 'أُنشئت المساحة ' : 'Space created: ')) + name); render();
  };
  const del = $('#spdel'); del && (del.onclick = () => { if (!confirm(isAr() ? 'حذف هذه المساحة؟ لن تُحذف المهام.' : 'Delete this space? Tasks are not deleted.')) return; S.spaces = S.spaces.filter(s => s.id !== id); LS.set('spaces', S.spaces); if (S.f.space === id) S.f.space = 'all'; closeModal(); render(); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-newspace],[data-editspace],[data-cspace],[data-clrspace]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const d = b.dataset;
  if (b.hasAttribute('data-newspace')) spaceModal(); else if (d.editspace) spaceModal(d.editspace);
  else if (d.cspace) { const [id, ty] = d.cspace.split(':'); S.f = { dept: 'all', type: ty || 'all', prio: 'all', sla: 'all', space: id }; S.mine = false; if (innerWidth < 760) S.side = false; go('tasks'); }
  else if (b.hasAttribute('data-clrspace')) { S.f.space = 'all'; render(); }
}, true);

/* ---------- Create new task ---------- */
function newTask() {
  const tps = Object.keys(TYPES).filter(k => TYPES[k].dept === 'ANY' || TYPES[k].dept === me().dept), dDue = ty => { const d = new Date(Date.now() + TYPES[ty].sla * DAY); d.setHours(16, 0, 0, 0); return d.toISOString().slice(0, 16); };
  const t0 = tps[0], deptOpts = [['PSD', isAr() ? 'PSD — الدراسات الفنية' : 'PSD - Project Studies Department'], ['MSD', isAr() ? 'MSD — الدراسات التسويقية' : 'MSD - Market Studies Department']].filter(o => o[0] === me().dept);
  modal(`<div class="nt-h"><span class="nt-ic">${ic('plus', 'l')}</span><div class="grow"><h3>${isAr() ? 'إنشاء مهمة جديدة' : 'Create new task'}</h3><p>${isAr() ? 'ستُنشأ المهمة بحالة: مستلمة' : 'Task will be created with status:'} <b>${isAr() ? '' : 'Received'}</b></p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b nt-b">
      <details class="nt-ai"><summary>${SPARK(14)}<b class="ai-text">${isAr() ? 'املأ النموذج من طلب وارد' : 'Fill from an incoming request'}</b><span class="tiny muted">${isAr() ? 'الصق البريد أو طلب تمكين+' : 'Paste the email or Tamkeen+ request — AI fills the fields'}</span>${ic('down', 's')}</summary>
        <textarea class="in" id="ntx" rows="3">Dear Studies team, please prepare the technical study for Jeddah Aluminium Extrusion Co. (LA-2026-0455) — new extrusion line, revised machinery list attached. Needed urgently before the January MC.</textarea><button class="btn sm ai" id="ntc" style="margin-top:8px">${SPARK(12)}${isAr() ? 'املأ بالذكاء الاصطناعي' : 'Fill with AI'}</button></details>
      <div><div class="row between"><label class="lbl req" for="ntti">${isAr() ? 'العنوان' : 'Title'}</label><span class="tiny muted" id="ntcnt">0/150</span></div><input class="in lg" id="ntti" maxlength="150" placeholder="${isAr() ? 'أدخل عنوان المهمة…' : 'Enter task title…'}" autofocus><div class="nt-err" data-err="ntti"></div></div>
      <div><label class="lbl req" for="ntde">${isAr() ? 'الوصف' : 'Description'}</label><textarea class="in lg" id="ntde" rows="4" placeholder="${isAr() ? 'أدخل وصفاً تفصيلياً…' : 'Enter detailed description…'}"></textarea><div class="nt-err" data-err="ntde"></div></div>
      <div class="nt-2"><div><label class="lbl req">${isAr() ? 'نوع المهمة' : 'Task type'}</label><select class="in lg" id="ntt">${tps.map(k => `<option value="${k}">${esc(tyl(k))}</option>`).join('')}</select></div>
        <div><label class="lbl req">${t('Department')}</label><select class="in lg" id="ntd">${deptOpts.map(o => `<option value="${o[0]}">${esc(o[1])}</option>`).join('')}</select></div></div>
      <div class="nt-2"><div><label class="lbl req">${t('Client')}</label><select class="in lg" id="ntcl">${CLIENTS.map((c, i) => `<option value="${i}">${esc(isAr() ? c.ar : c.en)} · ${c.la}</option>`).join('')}</select></div>
        <div><label class="lbl">${t('Requester')}</label><select class="in lg" id="ntr"><option value="u-faraj">${esc(nm('u-faraj'))}</option><option value="u-sudairi">${esc(nm('u-sudairi'))}</option></select></div></div>
      <div class="nt-2"><div><label class="lbl req">${t('Priority')}</label><select class="in lg" id="ntp">${['critical', 'high', 'medium', 'low'].map(p => `<option value="${p}" ${p === 'medium' ? 'selected' : ''}>${esc(isAr() ? I18N.ar[p] : PRL[p])}</option>`).join('')}</select></div>
        <div><label class="lbl req">${isAr() ? 'تاريخ الاستحقاق' : 'Due date'}</label><input class="in lg" type="datetime-local" id="ntdue" value="${dDue(t0)}"><div class="tiny muted" id="ntsla" style="margin-top:4px"></div></div></div>
      <div><label class="lbl">${isAr() ? 'الوسوم' : 'Tags'} <span class="muted" style="font-weight:400">${isAr() ? '(مفصولة بفواصل)' : '(comma-separated)'}</span></label><input class="in lg" id="nttg" placeholder="${isAr() ? 'مثال: عاجل، الربع الأول، لجنة يناير' : 'e.g. Urgent, Q1 2027, January MC'}"></div>
    </div>
    <div class="modal-f"><button class="btn lg" data-close>${esc(t('Cancel'))}</button><button class="btn pri lg" id="ntok">${ic('plus')}${isAr() ? 'إنشاء المهمة' : 'Create task'}</button></div>`, 'nt');
  const syncType = (keepDue) => { const ty = $('#ntt').value, T = TYPES[ty]; if (T.dept !== 'ANY') { $('#ntd').value = T.dept; $('#ntd').disabled = true; } else { $('#ntd').disabled = false; if (me().dept !== 'ALL') $('#ntd').value = me().dept; } if (!keepDue) $('#ntdue').value = dDue(ty); slaHint(); };
  const slaHint = () => { const ty = TYPES[$('#ntt').value], due = new Date($('#ntdue').value), days = Math.ceil((due - Date.now()) / DAY); $('#ntsla').innerHTML = `${ic('clock', 's')} SLA ${ty.sla} ${isAr() ? 'أيام عمل' : 'business days'}${days < ty.sla ? ` · <span style="color:var(--warn700)">${isAr() ? 'أقصر من مستوى الخدمة' : 'shorter than the SLA'}</span>` : ''}${ty.director ? (isAr() ? ' · اعتماد مدير الإدارة' : ' · Director sign-off') : ''}`; };
  $$('#ntti,#ntde').forEach(el => el.addEventListener('input', () => { el.classList.remove('bad'); const er = $(`[data-err="${el.id}"]`); if (er) er.textContent = ''; }));
  $('#ntt').onchange = () => syncType(); $('#ntdue').onchange = slaHint; syncType();
  const ti = $('#ntti'); ti.oninput = () => { $('#ntcnt').textContent = ti.value.length + '/150'; };
  $('#ntc').onclick = () => {
    const x = $('#ntx').value, lx = x.toLowerCase(), ty = /market|fmr|demand/.test(lx) ? 'fmr' : /civil|land|building/.test(lx) ? 'civil' : /safety|fire/.test(lx) ? 'safety' : /opinion/.test(lx) ? 'opinion' : /condition/.test(lx) ? 'condition' : /revised ftr|revised technical report/.test(lx) ? 'rftr' : 'ftr';
    if (tps.includes(ty)) $('#ntt').value = ty; syncType(); const ci = CLIENTS.findIndex(c => lx.includes(c.en.split(' ')[0].toLowerCase())); if (ci >= 0) $('#ntcl').value = ci;
    $('#ntp').value = /urgent|asap|critical/.test(lx) ? 'high' : 'medium'; const c = CLIENTS[+$('#ntcl').value];
    ti.value = tyl($('#ntt').value) + ' — ' + c.en; ti.oninput(); $('#ntde').value = x.replace(/^dear[^,]*,\s*/i, '').trim().replace(/^./, ch => ch.toUpperCase()); $$('#ntti,#ntde').forEach(el => el.dispatchEvent(new Event('input')));
    $('#nttg').value = [/january mc/i.test(x) ? 'January MC' : '', /urgent/i.test(x) ? 'Urgent' : '', /machinery/i.test(x) ? 'Machinery list' : ''].filter(Boolean).join(', ');
    $('.nt-ai').open = false; toast(isAr() ? 'تمت التعبئة — راجع الحقول' : 'Fields filled — please review', 'spark');
  };
  $('#ntok').onclick = () => {
    let bad = false; [['ntti', isAr() ? 'العنوان مطلوب' : 'Title is required'], ['ntde', isAr() ? 'الوصف مطلوب' : 'Description is required']].forEach(([k, m]) => { const ok = $('#' + k).value.trim(); $('#' + k).classList.toggle('bad', !ok); $(`[data-err="${k}"]`).textContent = ok ? '' : m; if (!ok) bad = true; });
    if (bad) return;
    const ty = $('#ntt').value, ci = +$('#ntcl').value, dept = $('#ntd').value, n = 2640 + TASKS.length, due = new Date($('#ntdue').value);
    const id = dept + '-' + TYPES[ty].short.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) + '-' + n;
    const tk = { id, type: ty, dept, client: ci, title: $('#ntti').value.trim(), officer: null, tl: null, tlPlanned: dept === 'PSD' ? 'u-khalid' : 'u-reem', dm: dept === 'PSD' ? 'u-ahmed' : 'u-huda', director: !!TYPES[ty].director, status: 'received', stage: 1, priority: $('#ntp').value, progress: 0, received: nowISO(), due: (isNaN(due) ? new Date(Date.now() + TYPES[ty].sla * DAY) : due).toISOString(), slaDays: TYPES[ty].sla, stepDates: [nowISO(), null, null, null, null, null, null, null], requester: $('#ntr').value, origin: 'Tamkeen+ · ' + CLIENTS[ci].la, phase: 'Appraisal', desc: $('#ntde').value.trim(), hold: null, returned: 0, deps: [], version: null, tags: $('#nttg').value.split(',').map(s => s.trim()).filter(Boolean), checklist: [{ t: 'Review client submission', done: false }, { t: 'Analyse & benchmark', done: false }, { t: 'Write findings', done: false }, { t: 'Recommendations', done: false }], comments: [], activity: [{ at: nowISO(), by: S.me, text: 'Task created with status Received and routed to the Division Manager' }], docs: [] };
    TASKS.unshift(tk); if (typeof RP_DATA !== 'undefined') RP_DATA = null; closeModal(); go('task-' + id); setTimeout(() => toast(L3('Task created successfully · ', 'أُنشئت المهمة بنجاح · ') + id, 'check'), 80);
  };
}
