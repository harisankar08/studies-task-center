/* Searchable select (combobox) + workload-aware assignment dialog */

/* ---------- combobox: progressive enhancement of a native <select> ---------- */
function combo(sel, meta, o = {}) {
  if (!sel || sel._combo) return; sel._combo = true; sel.classList.add('cb-native');
  const wrap = document.createElement('div'); wrap.className = 'cb' + (o.cls ? ' ' + o.cls : '');
  wrap.innerHTML = `<button type="button" class="cb-t" aria-haspopup="listbox" aria-expanded="false"><span class="cb-v"></span>${ic('down', 's')}</button>`;
  sel.after(wrap); const btn = wrap.firstElementChild;
  const opts = () => [...sel.options].map(op => ({ v: op.value, ...meta(op.value, op.textContent) }));
  const lead = m => m.lead ? `<span class="cb-lead">${m.lead}</span>` : '';
  const paint = () => { const m = opts().find(x => x.v === sel.value) || opts()[0]; btn.querySelector('.cb-v').innerHTML = m ? `${lead(m)}<span class="cb-lb"><b>${esc(m.label)}</b>${m.sub && !o.compact ? `<small>${esc(m.sub)}</small>` : ''}</span>` : `<span class="muted">${esc(o.ph || 'Select…')}</span>`; btn.disabled = sel.disabled; wrap.classList.toggle('dis', sel.disabled); };
  const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(sel, 'value', { get() { return d.get.call(sel); }, set(v) { d.set.call(sel, v); paint(); }, configurable: true });
  new MutationObserver(paint).observe(sel, { attributes: true, attributeFilter: ['disabled'] });
  const dD = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'disabled') || Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'disabled');
  if (dD) Object.defineProperty(sel, 'disabled', { get() { return dD.get.call(sel); }, set(v) { dD.set.call(sel, v); paint(); }, configurable: true });
  const open = () => {
    closeCombo(); btn.setAttribute('aria-expanded', 'true'); wrap.classList.add('open');
    const r = btn.getBoundingClientRect(), p = document.createElement('div'); p.className = 'cb-pop'; p.style.width = Math.max(r.width, o.minW || 0) + 'px';
    p.innerHTML = `<div class="cb-s">${ic('search', 's')}<input placeholder="${esc(o.search || (isAr() ? 'بحث…' : 'Search…'))}" aria-label="Search"></div><div class="cb-l" role="listbox"></div><div class="cb-f tiny muted"><span><kbd>↑</kbd><kbd>↓</kbd> ${isAr() ? 'للتنقل' : 'to move'}</span><span><kbd>Enter</kbd> ${isAr() ? 'للاختيار' : 'to select'}</span><span><kbd>Esc</kbd> ${isAr() ? 'للإغلاق' : 'to close'}</span></div>`;
    document.body.appendChild(p); const inp = p.querySelector('input'), list = p.querySelector('.cb-l'); let hi = 0, shown = [];
    let above = null; const place = () => { const rr = btn.getBoundingClientRect(), ph = p.offsetHeight; if (above === null) above = rr.bottom + 6 + Math.min(420, innerHeight * .7) > innerHeight - 8 && rr.top > innerHeight - rr.bottom; if (above) { p.style.top = ''; p.style.bottom = (innerHeight - rr.top + 6) + 'px'; } else { p.style.bottom = ''; p.style.top = (rr.bottom + 6) + 'px'; } p.style.left = Math.max(8, Math.min(isAr() ? rr.right - p.offsetWidth : rr.left, innerWidth - p.offsetWidth - 8)) + 'px'; };
    const draw = () => {
      const q = normQ(inp.value.trim()); shown = opts().filter(m => !q || normQ([m.label, m.sub, m.kw, isAr() && typeof arTx === 'function' ? (arTx(m.sub || '') || '') + ' ' + (arTx(m.label || '') || '') : ''].join(' ')).includes(q));
      if (hi >= shown.length) hi = Math.max(0, shown.length - 1);
      let g = null; list.innerHTML = shown.length ? shown.map((m, i) => { const gh = m.group && m.group !== g ? `<div class="cb-g">${esc(m.group)}</div>` : ''; g = m.group; const rq = inp.value.trim(); const lab = rq ? esc(m.label).replace(new RegExp('(' + rq.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>') : esc(m.label); return `${gh}<div class="cb-o ${i === hi ? 'hi' : ''} ${m.v === sel.value ? 'sel' : ''}" role="option" data-i="${i}" aria-selected="${m.v === sel.value}">${lead(m)}<span class="cb-lb"><b>${lab}</b>${m.sub ? `<small>${esc(m.sub)}</small>` : ''}</span>${m.tag ? `<span class="cb-tag">${m.tag}</span>` : ''}${m.v === sel.value ? ic('check', 's') : ''}</div>`; }).join('') : `<div class="cb-empty">${isAr() ? 'لا نتائج' : 'No matches for'} "${esc(inp.value)}"</div>`;
      const h = list.querySelector('.hi'); h && h.scrollIntoView({ block: 'nearest' }); place && typeof place === 'function' && p.isConnected && place();
    };
    const pick = i => { const m = shown[i]; if (!m) return; sel.value = m.v; sel.dispatchEvent(new Event('change', { bubbles: true })); closeCombo(); btn.focus(); };
    hi = Math.max(0, opts().findIndex(m => m.v === sel.value)); draw(); place(); inp.focus();
    inp.addEventListener('input', () => { hi = 0; draw(); });
    inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(shown.length - 1, hi + 1); draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); draw(); } else if (e.key === 'Enter') { e.preventDefault(); pick(hi); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCombo(); btn.focus(); } else if (e.key === 'Tab') closeCombo(); });
    list.addEventListener('mousemove', e => { const x = e.target.closest('.cb-o'); if (x && +x.dataset.i !== hi) { hi = +x.dataset.i; list.querySelectorAll('.cb-o').forEach(n => n.classList.toggle('hi', +n.dataset.i === hi)); } });
    list.addEventListener('mousedown', e => { const x = e.target.closest('.cb-o'); if (x) { e.preventDefault(); pick(+x.dataset.i); } });
    p._owner = wrap; setTimeout(() => document.addEventListener('mousedown', function h(e) { if (!p.contains(e.target) && !wrap.contains(e.target)) { closeCombo(); document.removeEventListener('mousedown', h); } }), 0);
    const sc = $('.modal-b'); sc && sc.addEventListener('scroll', closeCombo, { once: true });
  };
  btn.addEventListener('click', () => wrap.classList.contains('open') ? closeCombo() : open());
  btn.addEventListener('keydown', e => { if (['ArrowDown', 'Enter', ' '].includes(e.key) || (e.key.length === 1 && /\w/.test(e.key))) { e.preventDefault(); open(); if (e.key.length === 1 && e.key !== ' ') { const i = $('.cb-pop input'); i.value = e.key; i.dispatchEvent(new Event('input')); } } });
  paint(); return wrap;
}
function closeCombo() { $$('.cb-pop').forEach(p => { p._owner && p._owner.classList.remove('open'); p._owner && p._owner.querySelector('.cb-t').setAttribute('aria-expanded', 'false'); p.remove(); }); }

/* ---------- Create task: rich, searchable selects ---------- */
const _newTask = newTask;
newTask = function () {
  _newTask();
  const openN = ci => TASKS.filter(x => x.client === ci && x.status !== 'approved').length;
  const deptName = d => d === 'PSD' ? (isAr() ? 'الدراسات الفنية' : 'Project Studies') : d === 'MSD' ? (isAr() ? 'الدراسات التسويقية' : 'Market Studies') : (isAr() ? 'أي إدارة' : 'Any department');
  combo($('#ntt'), v => { const T = TYPES[v]; return { label: tyl(v), sub: `SLA ${T.sla} ${isAr() ? 'يوم' : 'days'} · ${T.dept === 'ANY' ? (isAr() ? 'الإدارتان' : 'Either department') : T.dept}`, lead: `<span class="tchip dept-${T.dept}">${esc(T.short)}</span>`, group: deptName(T.dept), kw: T.short + ' ' + T.en + ' ' + T.ar }; }, { search: isAr() ? 'ابحث عن نوع المهمة…' : 'Search task types…', minW: 340 });
  combo($('#ntd'), v => ({ label: v + ' — ' + deptName(v), sub: v === 'PSD' ? 'Khalid Al-Ghamdi (TL) · Ahmed Al-Zahrani (DM)' : 'Reem Al-Otaibi (TL) · Huda Al-Saleh (DM)', lead: `<span class="cb-sq" style="background:${v === 'PSD' ? '#2A6193' : '#517632'}">${v[0]}</span>` }), { search: isAr() ? 'ابحث…' : 'Search departments…' });
  combo($('#ntcl'), v => { const c = CLIENTS[+v], n = openN(+v); return { label: isAr() ? c.ar : c.en, sub: `${c.la} · ${c.sector} · ${c.city}`, lead: `<span class="cb-cl">${esc(c.en.split(' ').slice(0, 2).map(w => w[0]).join(''))}</span>`, tag: n ? `${n} ${isAr() ? 'مفتوحة' : 'open'}` : '', kw: c.ar + ' ' + c.hs + ' SAR ' + c.loan + 'M' }; }, { search: isAr() ? 'ابحث بالاسم أو رقم الطلب أو القطاع…' : 'Search by name, LA number, sector or city…', minW: 420 });
  const rq = $('#ntr'); Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'rm' && ![...rq.options].some(o => o.value === id)).forEach(id => rq.add(new Option(nm(id), id)));
  combo(rq, v => ({ label: nm(v), sub: ptitle(v) + ' · ' + (PEOPLE[v].dept || ''), lead: av(v, 'sm'), group: isAr() ? 'مدراء العلاقات والمحافظ' : 'Relationship & portfolio managers' }), { search: isAr() ? 'ابحث عن شخص…' : 'Search people…' });
  const PD = { critical: [isAr() ? 'يعطّل قرار لجنة أو صرفاً' : 'Blocks an MC decision or disbursement', '#C0392B'], high: [isAr() ? 'مطلوب للجنة القادمة' : 'Needed for the next MC', '#D9822B'], medium: [isAr() ? 'ضمن مستوى الخدمة المعتاد' : 'Standard SLA', '#2A6193'], low: [isAr() ? 'عند توفر السعة' : 'When capacity allows', '#7A8578'] };
  combo($('#ntp'), v => ({ label: isAr() ? I18N.ar[v] : PRL[v], sub: PD[v][0], lead: `<span class="cb-flag" style="color:${PD[v][1]}">${ic('flag', 's')}</span>` }), { search: isAr() ? 'ابحث…' : 'Search priority…' });
};

/* ---------- Assign: every candidate with workload, current tasks and free-from date ---------- */
function asProfile(tk, id, lvl) {
  const P = PEOPLE[id], cap = P.cap || (lvl === 'tl' ? 14 : 6), now = Date.now();
  const active = TASKS.filter(x => !x.archived && x.status !== 'approved' && x.id !== tk.id && (lvl === 'tl' ? (x.tl === id || x.tlPlanned === id && x.stage >= 2) : x.officer === id && x.stage >= 3));
  const prep = lvl === 'tl' ? active.filter(x => x.stage === 2 || x.stage === 4) : active.filter(x => x.stage === 3), rev = active.filter(x => !prep.includes(x));
  const load = prep.length + rev.length * .25, pct = load / cap;
  const free = prep.length ? new Date(Math.max(...prep.map(x => +new Date(x.due)))) : new Date(now);
  const lv = P.leave ? [new Date(now + P.leave[0] * DAY), new Date(now + P.leave[1] * DAY)] : null;
  const ty = TYPES[tk.type], key = ty.short.toLowerCase().replace(/^r-/, ''), skills = P.skills || [];
  const fit = lvl === 'tl' ? 1 : skills.some(s => s.toLowerCase().includes(key) || ty.en.toLowerCase().includes(s.toLowerCase().split(' ')[0]) || (tk.type === 'opinion' && s === 'Opinions') || (tk.type === 'condition' && s === 'Conditions')) ? 1 : 0;
  const due = new Date(tk.due), clash = lv && lv[0] < due && lv[1] > new Date(now);
  const dept = P.dept === tk.dept || P.dept === 'ALL';
  const score = Math.round(Math.max(0, Math.min(99, 55 + fit * 25 - pct * 30 - (clash ? 35 : 0) - Math.max(0, (free - now) / DAY - 3) * 1.5 + (dept ? 0 : -30))));
  return { id, P, cap, active, prep, rev, load, pct, free, lv, clash, fit, score, dept };
}
function asTimeline(p, tk) {
  const now = Date.now(), span = 21 * DAY, x = d => Math.max(0, Math.min(100, (new Date(d) - now) / span * 100));
  const bars = p.active.slice().sort((a, b) => new Date(a.due) - new Date(b.due)).slice(0, 5).map((t, i) => { const s = slaOf(t), w = Math.max(3, x(t.due)); return `<div class="as-bar ${s.c} ${p.prep.includes(t) ? '' : 'rv'}" style="width:${w}%;top:${i * 9}px" title="${esc(t.id + ' · ' + ttl(t) + ' · due ' + fdate(t.due))}"></div>`; }).join('');
  const lv = p.lv ? `<div class="as-leave" style="inset-inline-start:${x(p.lv[0])}%;width:${Math.max(2, x(p.lv[1]) - x(p.lv[0]))}%" title="${isAr() ? 'إجازة' : 'On leave'}"></div>` : '';
  const dueX = x(tk.due);
  return `<div class="as-tl" style="height:${Math.max(1, Math.min(5, p.active.length)) * 9 + 6}px">${lv}${bars}<i class="as-due" style="inset-inline-start:${dueX}%" title="${isAr() ? 'استحقاق هذه المهمة' : 'This task is due'} ${fdate(tk.due)}"></i></div>`;
}
assignModal = function (tk, lvl) {
  const all = Object.keys(PEOPLE).filter(id => PEOPLE[id].role === (lvl === 'tl' ? 'tl' : 'officer'));
  S.asOther = S.asOther || false; S.asSort = S.asSort || 'rec';
  const profs = all.map(id => asProfile(tk, id, lvl)), best = profs.filter(p => p.dept && !p.clash).sort((a, b) => b.score - a.score)[0] || profs[0];
  const reasons = p => [p.fit && lvl !== 'tl' ? (isAr() ? 'مهارة مطابقة' : 'Skills match ' + TYPES[tk.type].short) : '', p.pct < .6 ? (isAr() ? 'عبء منخفض' : 'Light load') : '', (p.free - Date.now()) / DAY < 3 ? (isAr() ? 'متاح قريباً' : 'Free within 3 days') : '', !p.lv ? (isAr() ? 'لا إجازات' : 'No leave planned') : ''].filter(Boolean);
  const status = p => p.clash ? [`${isAr() ? 'إجازة' : 'On leave'} ${fdate(p.lv[0].toISOString())}–${fdate(p.lv[1].toISOString())}`, 'warn'] : p.pct >= 1 ? [isAr() ? 'فوق السعة' : 'Over capacity', 'err'] : p.pct >= .8 ? [isAr() ? 'مشغول' : 'Busy', 'warn'] : [isAr() ? 'متاح' : 'Available', 'ok'];
  const row = p => { const st = status(p), isB = p === best; return `<label class="as-row ${isB ? 'sel' : ''} ${p.dept ? '' : 'other'}" data-n="${esc(nm(p.id).toLowerCase() + ' ' + (p.P.skills || []).join(' ').toLowerCase())}">
      <input type="radio" name="as" value="${p.id}" ${isB ? 'checked' : ''}>
      <div class="as-who">${av(p.id, 'lg')}<div class="as-nm"><div class="row" style="gap:6px;flex-wrap:wrap"><b>${esc(nm(p.id))}</b>${isB ? `<span class="as-rec">${SPARK(11)}${isAr() ? 'موصى به' : 'Recommended'}</span>` : ''}${p.dept ? '' : `<span class="tchip dept-${p.P.dept}">${p.P.dept}</span>`}</div><div class="tiny muted">${esc(ptitle(p.id))}</div><div class="as-sk">${(p.P.skills || [lvl === 'tl' ? (isAr() ? 'مراجعة واعتماد' : 'Review & approval') : '']).map(s => `<span class="${p.fit && lvl !== 'tl' && (s.toLowerCase().includes(TYPES[tk.type].short.toLowerCase().replace(/^r-/, '')) || TYPES[tk.type].en.toLowerCase().includes(s.toLowerCase().split(' ')[0])) ? 'm' : ''}">${esc(s)}</span>`).join('')}</div></div></div>
      <div class="as-load"><div class="row between tiny"><b>${p.prep.length}${p.rev.length ? ` <span class="muted">+${p.rev.length} ${isAr() ? 'مراجعة' : 'in review'}</span>` : ''}</b><span class="muted">${isAr() ? 'السعة' : 'cap'} ${p.cap}</span></div><div class="cap"><i style="width:${Math.min(100, p.pct * 100)}%;background:${p.pct >= 1 ? 'var(--err)' : p.pct >= .8 ? '#D9822B' : 'var(--g500)'}"></i></div><span class="as-st ${st[1]}">${esc(st[0])}</span></div>
      <div class="as-gist">${asTimeline(p, tk)}<div class="as-list">${p.active.length ? p.active.slice().sort((a, b) => new Date(a.due) - new Date(b.due)).slice(0, 3).map(t => `<span title="${esc(ttl(t))}">${tchip(t)}<span class="nowrap">${esc(cn(t).split(' ')[0])}</span><span class="muted nowrap">${fdate(t.due)}</span></span>`).join('') + (p.active.length > 3 ? `<span class="muted">+${p.active.length - 3}</span>` : '') : `<span class="muted">${isAr() ? 'لا مهام حالية' : 'No current tasks'}</span>`}</div></div>
      <div class="as-free"><small>${isAr() ? 'متاح من' : 'Free from'}</small><b>${(p.free - Date.now()) / DAY < 0.5 ? (isAr() ? 'الآن' : 'Now') : fdate(p.free.toISOString())}</b><span class="as-score" title="${isAr() ? 'درجة الملاءمة' : 'Fit score'}">${p.score}% ${isAr() ? 'ملاءمة' : 'fit'}</span></div>
    </label>`; };
  const sorted = () => { const L = profs.filter(p => p.dept || S.asOther); return L.sort((a, b) => S.asSort === 'load' ? a.pct - b.pct : S.asSort === 'free' ? a.free - b.free : (b === best) - (a === best) || b.score - a.score); };
  const title = lvl === 'tl' ? t('Assign to Team Lead') : t('Assign to Officer');
  modal(`<div class="nt-h"><span class="nt-ic">${ic('userplus', 'l')}</span><div class="grow"><h3>${esc(title)}</h3><p>${esc(tk.id)} · ${esc(ttl(tk))} · ${isAr() ? 'الاستحقاق' : 'due'} <b>${fdate(tk.due)}</b></p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b as-b"><div class="as-ai">${SPARK(18)}<div class="grow"><b class="ai-text">${isAr() ? 'التوصية' : 'Recommended'}: ${esc(nm(best.id))}</b><div class="tiny">${esc(reasons(best).join(' · ') || (isAr() ? 'أفضل توازن بين السعة والمهارات' : 'Best balance of capacity and skills'))} — ${isAr() ? 'متاح من' : 'free from'} ${(best.free - Date.now()) / DAY < 0.5 ? (isAr() ? 'الآن' : 'now') : fdate(best.free.toISOString())}.</div>${(() => { const sk = profs.filter(p => p.dept && p.fit && p !== best && lvl !== 'tl')[0]; return !best.fit && sk && lvl !== 'tl' ? `<div class="tiny muted" style="margin-top:2px">${esc(nm(sk.id))} ${isAr() ? 'يملك المهارة لكنه' : 'has the ' + TYPES[tk.type].short + ' skills but is'} ${sk.clash ? (isAr() ? 'في إجازة' : 'on leave in this window') : (isAr() ? 'فوق السعة' : 'at ' + Math.round(sk.pct * 100) + '% capacity')} — ${isAr() ? 'اختره إن كانت الخبرة أهم من الوقت' : 'choose them if expertise matters more than turnaround'}.</div>` : ''; })()}</div></div>
      <div class="as-tools"><label class="srch">${ic('search', 's')}<input id="asq" placeholder="${isAr() ? 'ابحث بالاسم أو المهارة…' : 'Search by name or skill…'}"></label><div class="seg sm">${[['rec', isAr() ? 'موصى به' : 'Recommended'], ['load', isAr() ? 'الأقل عبئاً' : 'Lightest load'], ['free', isAr() ? 'الأقرب توفراً' : 'Free soonest']].map(s => `<button data-assort="${s[0]}" class="${S.asSort === s[0] ? 'on' : ''}">${esc(s[1])}</button>`).join('')}</div><label class="tiny row" style="gap:6px;margin-inline-start:auto"><input type="checkbox" id="asoth" ${S.asOther ? 'checked' : ''}>${isAr() ? 'إظهار الإدارة الأخرى' : 'Show other department'}</label></div>
      <div class="as-head tiny muted"><span>${lvl === 'tl' ? (isAr() ? 'قائد الفريق' : 'Team lead') : (isAr() ? 'الأخصائي' : 'Officer')}</span><span>${isAr() ? 'العبء الحالي' : 'Current load'}</span><span class="as-axis"><span>${isAr() ? 'المهام الحالية ومواعيد انتهائها' : 'Current tasks & end dates'}</span><span class="as-ticks"><i>${isAr() ? 'اليوم' : 'Today'}</i><i>${isAr() ? '+أسبوع' : '+1w'}</i><i>${isAr() ? '+أسبوعان' : '+2w'}</i><i>${isAr() ? '+3 أسابيع' : '+3w'}</i></span></span><span>${isAr() ? 'التوفر' : 'Availability'}</span></div>
      <div class="as-list-w" id="aslist">${sorted().map(row).join('')}</div>
      <div class="as-legend tiny muted"><span><i class="lg-b ok"></i>${isAr() ? 'ضمن المدة' : 'On track'}</span><span><i class="lg-b risk"></i>${isAr() ? 'معرّضة' : 'At risk'}</span><span><i class="lg-b late"></i>${isAr() ? 'متأخرة' : 'Overdue'}</span><span><i class="lg-b rv"></i>${isAr() ? 'قيد المراجعة' : 'In review'}</span><span><i class="lg-b lv"></i>${isAr() ? 'إجازة' : 'Leave'}</span><span><i class="lg-d"></i>${isAr() ? 'استحقاق هذه المهمة' : 'This task\'s due date'}</span></div>
      <div><label class="lbl">${isAr() ? 'ملاحظة للمُسنَد إليه (اختياري)' : 'Note to assignee (optional)'}</label><input class="in" id="asnote" placeholder="${isAr() ? 'مثال: ابدأ بالقسم C' : 'e.g. Start with the capex section; RM expects a draft by Thursday'}"></div></div>
    <div class="modal-f"><span class="tiny muted grow" id="assum"></span><button class="btn lg" data-close>${esc(t('Cancel'))}</button><button class="btn pri lg" id="okas">${ic('userplus')}<span id="okasl"></span></button></div>`, 'nt as-modal');
  const sync = () => { const v = ($('.as-row input:checked') || {}).value; $$('.as-row').forEach(l => l.classList.toggle('sel', l.querySelector('input').checked)); const p = profs.find(x => x.id === v); $('#okasl').textContent = (isAr() ? 'إسناد إلى ' : 'Assign to ') + (v ? nm(v).replace('Dr. ', '').split(' ')[0] : '…'); $('#okas').disabled = !v; $('#assum').innerHTML = p ? (p.clash ? `<span style="color:#B4690E">${ic('alert', 's')} ${isAr() ? 'لديه إجازة خلال فترة المهمة' : 'On leave during this task\'s SLA window'}</span>` : p.pct >= 1 ? `<span style="color:var(--err)">${ic('alert', 's')} ${isAr() ? 'سيتجاوز السعة' : 'This will put them over capacity'} (${p.prep.length + 1}/${p.cap})</span>` : `${isAr() ? 'بعد الإسناد:' : 'After assigning:'} ${p.prep.length + 1}/${p.cap} ${isAr() ? 'مهام' : 'active tasks'}`) : ''; };
  const redraw = () => { const cur = ($('.as-row input:checked') || {}).value; $('#aslist').innerHTML = sorted().map(row).join(''); if (cur) { const i = $(`.as-row input[value="${cur}"]`); if (i) i.checked = true; } filter(); sync(); };
  const filter = () => { const q = normQ($('#asq').value.trim()); $$('.as-row').forEach(r => r.style.display = !q || normQ(r.dataset.n + ' ' + r.innerText).includes(q) ? '' : 'none'); };
  $('#aslist').addEventListener('change', sync); $('#asq').addEventListener('input', filter);
  $$('[data-assort]').forEach(b => b.onclick = () => { S.asSort = b.dataset.assort; $$('[data-assort]').forEach(x => x.classList.toggle('on', x === b)); redraw(); });
  $('#asoth').onchange = e => { S.asOther = e.target.checked; redraw(); };
  sync();
  $('#okas').onclick = () => { const v = $('.as-row input:checked').value, note = $('#asnote').value.trim(); closeModal(); if (note) tk.comments.push({ by: S.me, at: nowISO(), text: '@' + nm(v).split(' ')[0] + ' ' + note, kind: 'comment' }); act(tk, lvl === 'tl' ? 'assignTL' : 'assignOfficer', { to: v }); toast((isAr() ? 'أُسندت إلى ' : 'Assigned to ') + nm(v)); };
};
