/* ---------- Assign dialog v3: simple, plain-language ----------
   Top: a prominent search box and a team overview (reports, opinions and reviews in progress).
   Rows: person, one recommended pick with a short reason, what they have in progress in words, and a status.
   Removed: sort switches, "other department", load numbers, capacity, fit scores. */
const AS_OP = ['opinion', 'condition', 'prescreen'];
function asWork(id, lvl, tk) {
  const L = TASKS.filter(x => !x.archived && x.status !== 'approved' && x.id !== tk.id && (lvl === 'tl' ? (x.tl || x.tlPlanned) === id && x.stage >= 2 : x.officer === id && x.stage >= 3));
  const prog = L.filter(x => x.stage === 3 || (lvl === 'tl' && x.stage === 2));
  return { rep: prog.filter(x => !AS_OP.includes(x.type)), op: prog.filter(x => AS_OP.includes(x.type)), rev: L.filter(x => x.stage >= 4) };
}
function asWords(w) {
  const A = isAr(), parts = [];
  const g = {}; w.rep.forEach(x => g[x.type] = (g[x.type] || 0) + 1);
  Object.entries(g).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => parts.push(`<b>${n}</b> ${esc(TYPES[k].short)}`));
  if (w.op.length) parts.push(`<b>${w.op.length}</b> ${esc(A ? 'آراء' : w.op.length === 1 ? 'Opinion' : 'Opinions')}`);
  if (w.rev.length) parts.push(`<b>${w.rev.length}</b> ${esc(A ? 'مراجعات' : w.rev.length === 1 ? 'Review' : 'Reviews')}`);
  return `<span class="aw-l">${esc(L3('In-progress tasks', 'المهام قيد التنفيذ'))}</span><span class="aw-v">${parts.length ? parts.join(', ') : `<span class="muted">${esc(L3('None', 'لا شيء'))}</span>`}</span>`;
}
function asTypeMix(L) {
  const g = {}; L.forEach(x => g[x.type] = (g[x.type] || 0) + 1);
  return Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${TYPES[k].short} ${n}`).join(' · ');
}
assignModal = function (tk, lvl) {
  const A = isAr(), role0 = lvl === 'tl' ? 'tl' : 'officer';
  const lead = tk.tl || tk.tlPlanned, deptIds = Object.keys(PEOPLE).filter(id => PEOPLE[id].role === role0 && PEOPLE[id].dept === tk.dept);
  const team = lvl === 'tl' ? [] : deptIds.filter(id => PEOPLE[id].team === lead);
  const ids = team.length ? team : deptIds;
  const P = ids.map(id => ({ ...asProfile(tk, id, lvl), w: asWork(id, lvl, tk) }));
  const best = P.filter(p => !p.clash).sort((a, b) => b.score - a.score)[0] || P[0];
  P.sort((a, b) => (b === best) - (a === best) || a.pct - b.pct);
  const st = p => p.clash ? [L3('On leave', 'في إجازة') + ' ' + fdate(p.lv[0].toISOString()), 'warn'] : p.pct >= 1 ? [L3('Over capacity', 'فوق السعة'), 'err'] : p.pct >= .8 ? [L3('Busy', 'مشغول'), 'warn'] : [L3('Available', 'متاح'), 'ok'];
  const why = p => [p.pct < .6 ? L3('light workload', 'عبء خفيف') : '', p.fit && lvl !== 'tl' ? L3('right skills', 'المهارات المناسبة') : '', !p.lv ? L3('no leave planned', 'بلا إجازات') : ''].filter(Boolean).join(' · ');
  const row = p => { const s = st(p), isB = p === best; return `<label class="asr ${isB ? 'sel' : ''}" data-n="${esc(normQ(nm(p.id) + ' ' + PEOPLE[p.id].name + ' ' + (p.P.skills || []).join(' ')))}">
    <input type="radio" name="as" value="${p.id}" ${isB ? 'checked' : ''}>${av(p.id, 'lg')}
    <span class="asr-who"><span class="row" style="gap:8px;flex-wrap:wrap"><b>${esc(nm(p.id))}</b>${isB ? `<span class="as-rec">${SPARK(11)}${esc(L3('Recommended', 'موصى به'))}</span>` : ''}</span><span class="tiny muted">${isB && why(p) ? esc(why(p).replace(/^./, c => c.toUpperCase())) : esc(ptitle(p.id))}</span></span>
    <span class="asr-w">${asWords(p.w)}</span>
    <span class="as-st ${s[1]}">${esc(s[0])}</span></label>`; };
  const title = lvl === 'tl' ? t('Assign to Team Lead') : t('Assign to Officer');
  modal(`<div class="nt-h"><span class="nt-ic">${ic('userplus', 'l')}</span><div class="grow"><h3>${esc(title)}</h3><p>${esc(tk.id)} · ${esc(ttl(tk))} · ${esc(L3('due', 'الاستحقاق'))} <b>${fdate(tk.due)}</b></p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b as3">
      <label class="as3-s">${ic('search')}<input id="asq" placeholder="${esc(lvl === 'tl' ? L3('Search team leads by name…', 'ابحث عن قائد فريق بالاسم…') : L3('Search officers by name or skill…', 'ابحث عن أخصائي بالاسم أو المهارة…'))}" autocomplete="off"></label>
      <div class="asl" id="aslist" role="radiogroup">${P.map(row).join('')}<div class="as-none tiny muted" hidden>${esc(L3('No one matches your search.', 'لا أحد يطابق البحث.'))}</div></div>
      <div><label class="lbl">${esc(L3('Note to assignee (optional)', 'ملاحظة للمُسنَد إليه (اختياري)'))}</label><input class="in" id="asnote" placeholder="${esc(L3('e.g. Start with the capex section; RM expects a draft by Thursday', 'مثال: ابدأ بقسم التكاليف'))}"></div></div>
    <div class="modal-f"><button type="button" class="wl-link grow" data-wlhelp="${role0}" style="justify-content:flex-start"><span class="wl-q i">?</span>${esc(L3('How is availability decided?', 'كيف يُحدَّد التوفر؟'))}</button><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="okas">${ic('userplus')}<span id="okasl"></span></button></div>`, 'nt as-modal as3m');
  const sync = () => { const v = ($('.asr input:checked') || {}).value; $$('.asr').forEach(l => l.classList.toggle('sel', l.querySelector('input').checked)); $('#okasl').textContent = L3('Assign to ', 'إسناد إلى ') + (v ? nm(v).replace('Dr. ', '').split(' ')[0] : '…'); $('#okas').disabled = !v; };
  $('#aslist').addEventListener('change', sync);
  $('#asq').addEventListener('input', () => { const q = normQ($('#asq').value.trim()); let n = 0; $$('.asr').forEach(r => { const on = !q || r.dataset.n.includes(q); r.hidden = !on; n += on; }); $('.as-none').hidden = !!n; });
  setTimeout(() => $('#asq').focus(), 30);
  sync();
  $('#okas').onclick = () => { const v = $('.asr input:checked').value, note = $('#asnote').value.trim(); closeModal(); if (note) tk.comments.push({ by: S.me, at: nowISO(), text: '@' + nm(v).split(' ')[0] + ' ' + note, kind: 'comment' }); act(tk, lvl === 'tl' ? 'assignTL' : 'assignOfficer', { to: v }); setTimeout(() => toast(L3('Assigned to ', 'أُسندت إلى ') + nm(v), 'check'), 60); };
};
