/* Report lifecycle — every report type is written in Word from the same sections as its view-mode design,
   reviewed with document comments, returned, revised, approved by TL then DM, and published to the Library.
   Hand-offs: after each workflow step the next person is notified and you can continue as them. */

const SB_HAS = ['ftr', 'rftr', 'civil', 'safety', 'fmr', 'product', 'it'];
function sbClean(html) { const d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('.rcmt,button').forEach(n => n.remove()); return d.innerHTML; }

/* ---------- Word document built from the report's sections ---------- */
const _docHTML = docHTML;
docHTML = function (tk) {
  if (S.docs[tk.id] || !SB_HAS.includes(tk.type)) return _docHTML(tk);
  const secs = sbSections(tk), c = CLIENTS[tk.client], early = tk.status === 'received' || tk.status === 'assigned' || tk.progress < 10;
  const fill = early ? 0 : Math.round(secs.length * Math.min(1, tk.progress / 100 + (tk.stage >= 4 ? 1 : 0)));
  const rv = tk.stage >= 4 || tk.status === 'returned';
  let html = `<div class="doc-t">${esc(TYPES[tk.type].en)}</div><div class="doc-s">${esc(c.en)} · ${esc(c.la)} · ${tk.id} · ${esc(tk.version || 'v0.1')}</div>` + secs.map((s, i) => `<section class="sb-sec" data-sid="${s[0]}"><h1>${i + 1}. ${esc(s[1])}</h1>${i < fill ? `<div class="sb-c">${sbClean(s[3])}</div>` : `<div class="ai-slot" contenteditable="false" data-sid="${s[0]}" data-slot="${i}" data-key="${esc(s[1])}" data-instr="${esc(s[1])}">${SPARK(16)}<span class="q"><b>${esc(s[1])}</b> — ${isAr() ? 'اكتب هذا القسم من المصادر المحددة' : 'write this section from the selected sources'}</span><button class="btn sm aifill" data-draft>${isAr() ? 'صياغة بالذكاء الاصطناعي' : 'Draft with AI'}</button><button class="btn sm" data-write>${isAr() ? 'سأكتبها بنفسي' : 'I\'ll write it'}</button></div>`}</section>`).join('');
  if (rv) { const d = document.createElement('div'); d.innerHTML = html; const p = d.querySelector('.sb-c p.rtxt'); if (p) p.innerHTML = `<span class="mark-c" data-cmt="seed">${p.innerHTML}</span>`; html = d.innerHTML; }
  return html;
};
const _draftSlot = draftSlot;
draftSlot = async function (tk, slot) {
  if (!slot || !slot.dataset.sid) return _draftSlot(tk, slot);
  const s = sbSections(tk).find(x => x[0] === slot.dataset.sid); if (!s) return _draftSlot(tk, slot);
  slot.innerHTML = `${SPARK(16)}<span class="q">${isAr() ? 'جارٍ الصياغة من المصادر المحددة…' : 'Drafting from your selected sources…'}</span><span class="typing"><i></i><i></i><i></i></span>`;
  await new Promise(r => setTimeout(r, 900));
  const out = document.createElement('div'); out.className = 'sb-c ai-gen lc-in'; out.innerHTML = sbClean(s[3]); slot.replaceWith(out);
  const tag = document.createElement('div'); tag.contentEditable = 'false'; tag.className = 'tiny'; tag.style.cssText = 'color:#5636B0;margin:-4px 0 10px'; tag.innerHTML = SPARK(11) + ' ' + (isAr() ? 'مسودة بالذكاء الاصطناعي — راجعها قبل الإرسال' : 'AI draft — review before submitting'); out.after(tag);
  tk.progress = Math.min(95, (tk.progress || 0) + Math.round(80 / sbSections(tk).length)); log(tk, 'Drafted "' + s[1] + '" with Copilot'); save();
};
const _wcomments = wcomments;
wcomments = function (tk) { if (!S.wcomments[tk.id] && (S.docs[tk.id] || tk.demo)) S.wcomments[tk.id] = []; return _wcomments(tk); };

/* ---------- publish to the Library on final approval ---------- */
function finalDoc(tk) {
  const d = document.createElement('div'); d.innerHTML = S.docs[tk.id] || docHTML(tk);
  d.querySelectorAll('.ai-slot,del.tc,[contenteditable="false"].tiny,.selbar').forEach(n => n.remove());
  d.querySelectorAll('ins.tc,.mark-c').forEach(n => n.replaceWith(...n.childNodes));
  d.querySelectorAll('[contenteditable]').forEach(n => n.removeAttribute('contenteditable'));
  d.querySelectorAll('.ai-gen,.lc-in').forEach(n => n.classList.remove('ai-gen', 'lc-in'));
  return d.innerHTML;
}
function publishLib(tk) {
  const id = 'LIB-' + tk.id; if (LIB.some(x => x.id === id)) return id;
  const c = CLIENTS[tk.client];
  LIB.unshift({ id, type: SB_TYPE[tk.type] || TYPES[tk.type].short, title: tk.title ? tk.title.replace(/^.*?—\s*/, '') : c.en, sector: c.sector, client: tk.client, year: String(new Date().getFullYear()), by: tk.officer, rel: 99, approved: nowISO(), ver: 'v1.0', task: tk.id, doc: finalDoc(tk), tl: tk.tl || tk.tlPlanned, dm: tk.dm, fresh: true });
  notify(id + ' published to the Library', tk.id);
  return id;
}
const _act = act;
act = function (tk, a, p) {
  const final = a === 'approve' && ((tk.stage === 5 && !tk.director) || tk.stage === 6);
  if (final) { S.docs[tk.id] = S.docs[tk.id] || docHTML(tk); }
  _act(tk, a, p);
  if (final && tk.status === 'approved') { const id = publishLib(tk); log(tk, 'Stored in the Library as ' + id, 'system'); render(); }
};

/* ---------- view mode for reports published from a task ---------- */
const _reportPage = reportPage;
reportPage = function (id) {
  const x = LIB.find(r => r.id === id);
  if (!x || !x.doc) return _reportPage(id);
  const d = document.createElement('div'); d.innerHTML = x.doc;
  let secs = [...d.querySelectorAll('section.sb-sec')].map((s, i) => { const h = s.querySelector('h1'); const title = (h ? h.textContent : 'Section ' + (i + 1)).replace(/^\d+\.\s*/, ''); h && h.remove(); return [s.dataset.sid || 's' + i, title, title, s.innerHTML]; });
  if (!secs.length) { let cur = null; secs = []; [...d.children].forEach(n => { if (n.tagName === 'H1') { cur = ['s' + secs.length, n.textContent, n.textContent, '']; secs.push(cur); } else if (cur && !n.classList.contains('doc-t') && !n.classList.contains('doc-s')) cur[3] += n.outerHTML; }); }
  const m = rvModel(x); m.tl = x.tl || m.tl; m.dm = x.dm || m.dm; const L = s => isAr() ? s[2] : s[1];
  S.rvLast = id;
  return `<div class="rv">
    <div class="rv-top">${subbar([[t('Library'), 'library'], [RV_EN[x.type] || x.type, 'library'], [x.title]], 'library', `<span class="tiny muted nowrap">${x.ver}</span><div class="row rv-acts"><button class="btn sm ai" data-rvai="${id}">${SPARK(12)}<span class="bl">${isAr() ? 'ملخص' : 'AI summary'}</span></button><button class="btn sm" data-go="task-${x.task}">${ic('tasks', 's')}<span class="bl">${isAr() ? 'المهمة' : 'Task'}</span></button><button class="btn sm" data-rvx="docx">${ic('file', 's')}<span class="bl">Word</span></button><button class="btn sm pri" data-rvx="pdf">${ic('dl', 's')}<span class="bl">PDF</span></button></div>`)}</div>
    <div class="rv-body"><aside class="rv-nav"><div class="rv-nav-h"><div class="row between"><span class="eyebrow">${isAr() ? 'أقسام التقرير' : 'Report sections'}</span><span class="rv-nav-c">${secs.length + 1}/${secs.length + 1}</span></div><div class="rv-prog"><i></i></div><div class="row tiny" style="gap:6px;color:var(--ok700);font-weight:600">${ic('ok', 's')}${isAr() ? 'كل الأقسام مكتملة ومعتمدة' : 'All sections complete & approved'}</div></div>
      <nav>${[['context', 'Context', 'السياق'], ...secs].map((s, i) => `<a href="#" data-rvgo="rs-${s[0]}" class="${i ? '' : 'on'}"><span class="rv-ck">${ic('check', 's')}</span><span class="rv-n">${String(i + 1).padStart(2, '0')}</span><span class="rv-l">${esc(L(s))}</span></a>`).join('')}</nav>
      <div class="rv-nav-f">${av(m.dm, 'sm')}<div><div class="tiny b">${isAr() ? 'اعتمده' : 'Approved by'} ${esc(nm(m.dm))}</div><div class="tiny muted">${rvD(x.approved)} · ${esc(x.ver)}</div></div></div></aside>
      <div class="rv-main" id="rvmain"><div class="rv-alert ok">${ic('ok')}<div class="grow"><b>${isAr() ? 'نُشر من المهمة ' : 'Published from task '}${esc(x.task)}</b><div class="tiny">${isAr() ? 'أعدّه' : 'Prepared by'} ${esc(nm(x.by))} · ${isAr() ? 'راجعه' : 'reviewed by'} ${esc(nm(m.tl))} · ${isAr() ? 'اعتمده' : 'approved by'} ${esc(nm(m.dm))}</div></div></div>${rvContext(m)}
        ${secs.map((s, i) => `<section class="card rsec" id="rs-${s[0]}"><header class="rsec-h"><span class="rsec-n">${i + 1}</span><h2>${esc(L(s))}</h2>${rTag(isAr() ? 'مكتمل' : 'Completed', 'ok')}</header><div class="rsec-b rv-doc">${s[3]}</div></section>`).join('')}
        <p class="note">${isAr() ? 'عرض للقراءة فقط لتقرير معتمد.' : 'Read-only view of the approved report, exactly as signed off in Word.'}</p></div></div></div>`;
};

/* ---------- review loop helpers ---------- */
const _wordAfter2 = wordAfter;
wordAfter = function (tk) {
  _wordAfter2(tk);
  if (!$('#wpage')) return;
  if (canAct(tk) && tk.stage >= 4 && tk.status !== 'approved' && !S._trackSet) { S.track = true; S._trackSet = tk.id; $$('[data-w="track"]').forEach(b => b.classList.add('on')); }
  if (tk.stage === 3) S._trackSet = null;
  const open = wcomments(tk).filter(x => !x.res).length;
  if (open && (tk.status === 'returned' || tk.stage >= 4) && S.wtab !== 'cmts' && !(S.smart && S.smart.id === tk.id && S.smart.state === 'run')) { S.wtab = 'cmts'; refreshSide(tk); }
};
const _submitModal = submitModal;
submitModal = function (tk) {
  _submitModal(tk);
  const open = (S.wcomments[tk.id] || []).filter(x => !x.res);
  if (open.length) { const b = $('.modal .modal-b'); b && b.insertAdjacentHTML('afterbegin', `<div class="banner warn" style="margin:0 0 12px">${ic('alert')}<span class="t tiny">${open.length} ${isAr() ? 'تعليقات غير محلولة في المستند. حلّها قبل الإرسال أو أرسل مع توضيح.' : `reviewer comment${open.length > 1 ? 's are' : ' is'} still unresolved in the document. Resolve ${open.length > 1 ? 'them' : 'it'} first, or submit and explain in Activity.`}</span><button class="btn sm" data-close data-go="word-${tk.id}">${isAr() ? 'فتح في Word' : 'Open in Word'}</button></div>`); }
};

/* ---------- real hand-offs between people ---------- */
const _notify = notify;
notify = function (text, task) { const tk = byId(task); S.notifs.unshift({ at: nowISO(), text, task, un: true, to: tk ? (owner(tk) || tk.officer) : null }); };
const STEP_VERB = { submit: ['Submitted for review', 'أُرسل للمراجعة'], changes: ['Returned with comments', 'أعيد مع تعليقات'], approve: ['Approved', 'اعتُمد'], assignTL: ['Assigned', 'أُسند'], assignOfficer: ['Assigned', 'أُسند'] };
const _act2 = act;
act = function (tk, a, p) {
  const before = S.me; if (a === 'submit' && S.smart && S.smart.id === tk.id) S.smart.ack = true; _act2(tk, a, p);
  if (!STEP_VERB[a]) return;
  const next = tk.status === 'approved' ? null : owner(tk);
  if (next && next !== before) tk.newFor = next;
  handoff(tk, a, next);
};
function handoff(tk, a, next) {
  $$('.handoff').forEach(x => x.remove()); S.hoEl = null;
  const el = document.createElement('div'); el.className = 'handoff';
  const lib = tk.status === 'approved' && LIB.find(x => x.task === tk.id);
  const stepName = next ? (isAr() ? STEPS[tk.stage].ar : STEPS[tk.stage].en) : '';
  el.innerHTML = lib
    ? `<span class="ho-ic ok">${ic('lib')}</span><div class="grow"><b>${isAr() ? 'اعتُمد وحُفظ في المكتبة' : 'Approved and stored in the Library'}</b><div class="tiny muted">${esc(tk.id)} → ${esc(lib.id)} · ${isAr() ? 'مقفل على الإصدار 1.0' : 'locked at v1.0'}</div></div><button class="btn sm pri" data-ho="lib">${ic('lib', 's')}${isAr() ? 'فتح في المكتبة' : 'Open in Library'}</button><button class="ho-x" data-ho="x" aria-label="Dismiss">${ic('x', 's')}</button>`
    : next && next !== S.me
      ? `${av(next, 'lg')}<div class="grow"><b>${esc(isAr() ? STEP_VERB[a][1] : STEP_VERB[a][0])} — ${isAr() ? 'الآن لدى' : 'now with'} ${esc(nm(next))}</b><div class="tiny muted">${esc(tk.id)} · ${esc(stepName)} · ${esc(ptitle(next))}</div></div><button class="btn sm pri" data-ho="as">${ic('users', 's')}${isAr() ? 'المتابعة باسم ' : 'Continue as '}${esc(nm(next).replace('Dr. ', '').split(' ')[0])}</button><button class="ho-x" data-ho="x" aria-label="Dismiss">${ic('x', 's')}</button>`
      : '';
  if (!el.innerHTML) return;
  el._me = S.me; el._h = location.hash; el._t = Date.now();
  document.body.appendChild(el); S.hoEl = el; setTimeout(() => { if (S.hoEl === el) { el.remove(); S.hoEl = null; } }, 20000);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-ho]'); if (!b) return; el.remove(); S.hoEl = null;
    if (b.dataset.ho === 'lib') go('lib-' + lib.id);
    if (b.dataset.ho === 'as') { S.me = next; LS.set('me', next); S.mine = true; LS.set('mine.' + next, true); S.f = { dept: 'all', type: 'all', prio: 'all', sla: 'all' }; S.q = ''; S._ret = false; S._trackSet = null; S.wtab = 'ai'; S.wmode = null; S.flash = tk.id; toast((isAr() ? 'تعمل الآن باسم ' : 'Now working as ') + nm(next) + ' · ' + ptitle(next), 'users'); go('tasks'); }
  });
}
const _render2 = render;
render = function () {
  if (S.hoEl && (S.hoEl._me !== S.me || (S.hoEl._h !== location.hash && Date.now() - S.hoEl._t > 1500))) { S.hoEl.remove(); S.hoEl = null; }
  const r = route(); if (r.name === 'task' || r.name === 'word') { const tk = byId(r.id); if (tk && tk.newFor === S.me) delete tk.newFor; }
  _render2();
  if (S.hoEl && !S.hoEl.isConnected) document.body.appendChild(S.hoEl);
  if (S.flash && r.name === 'tasks') { const row = $(`.lrow[data-id="${S.flash}"], .kcard[data-id="${S.flash}"], tr.r[data-id="${S.flash}"]`); if (row) { row.classList.add('flash'); row.scrollIntoView({ block: 'center' }); } S.flash = null; }
};

/* ---------- section AI bar: AI stays available on every section, even after "I'll write it" ---------- */
document.addEventListener('click', e => {
  const w = e.target.closest('.ai-slot[data-sid] [data-write]'); if (!w || route().name !== 'word') return;
  e.stopPropagation(); e.preventDefault();
  const slot = w.closest('.ai-slot'), sid = slot.dataset.sid, title = slot.dataset.key;
  const d = document.createElement('div'); d.className = 'sb-c man'; d.dataset.sid = sid; d.innerHTML = `<p data-ph="${esc((isAr() ? 'اكتب ' : 'Start writing ') + title + (isAr() ? '… أو استخدم ✦ للمساعدة' : '… or use ✦ AI above for help'))}"><br></p>`;
  slot.replaceWith(d); placeCaret(d.firstChild); save(); secBarShow(d.closest('.sb-sec'));
}, true);
function secText(sec) { const c = sec && sec.querySelector('.sb-c'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : ''; }
function secBarShow(sec) {
  const cv = $('#wcv'), pg = $('#wpage'); if (!cv || !pg || !sec || pg.getAttribute('contenteditable') !== 'true') { $$('.sec-bar').forEach(b => b.remove()); return; }
  if (sec.querySelector('.ai-slot')) { $$('.sec-bar').forEach(b => b.remove()); return; }
  let bar = $('.sec-bar'); if (!bar) { bar = document.createElement('div'); bar.className = 'sec-bar'; cv.appendChild(bar); bar.addEventListener('mousedown', e => e.preventDefault()); bar.addEventListener('click', secBarAct); }
  const has = !!secText(sec), man = !!sec.querySelector('.man');
  bar.dataset.sid = sec.dataset.sid;
  bar.innerHTML = `${SPARK(13)}<button data-sa="draft">${has ? (isAr() ? 'أضف مسودة' : 'Add AI draft') : (isAr() ? 'صياغة بالذكاء' : 'Draft with AI')}</button>${has ? `<button data-sa="improve">${isAr() ? 'حسّن نصي' : man ? 'Improve my text' : 'Improve'}</button><button data-sa="continue">${isAr() ? 'أكمل الكتابة' : 'Continue writing'}</button>` : ''}${has && !man ? `<button data-sa="redraft">${isAr() ? 'أعد الصياغة' : 'Redraft'}</button>` : ''}`;
  const h = sec.querySelector('h1') || sec, r = h.getBoundingClientRect(), c = cv.getBoundingClientRect(), pr = pg.getBoundingClientRect();
  bar.style.top = (r.top - c.top + cv.scrollTop + r.height / 2 - 15) + 'px'; bar.style.left = (pr.right - c.left - bar.offsetWidth - 24) + 'px';
}
async function secBarAct(e) {
  const b = e.target.closest('[data-sa]'); if (!b) return; const tk = byId(route().id), bar = $('.sec-bar'), pg = $('#wpage');
  const sec = $(`.sb-sec[data-sid="${bar.dataset.sid}"]`, pg); if (!tk || !sec) return; const sid = sec.dataset.sid, S0 = sbSections(tk).find(x => x[0] === sid), a = b.dataset.sa;
  const busy = () => { bar.innerHTML = `${SPARK(13)}<span class="sb-busy">${isAr() ? 'جارٍ العمل…' : 'Working…'}</span><span class="typing"><i></i><i></i><i></i></span>`; };
  const tag = () => { const t = document.createElement('div'); t.contentEditable = 'false'; t.className = 'tiny'; t.style.cssText = 'color:#5636B0;margin:-4px 0 10px'; t.innerHTML = SPARK(11) + ' ' + (isAr() ? 'مسودة بالذكاء الاصطناعي — راجعها قبل الإرسال' : 'AI draft — review before submitting'); return t; };
  if (a === 'draft' || a === 'redraft') {
    busy(); await new Promise(r => setTimeout(r, 800));
    const out = document.createElement('div'); out.className = 'sb-c ai-gen lc-in'; out.innerHTML = S0 ? sbClean(S0[3]) : `<p>${esc(canned(tk, 'draft'))}</p>`;
    if (a === 'redraft') { sec.querySelectorAll('.sb-c,[contenteditable="false"].tiny').forEach(n => n.remove()); sec.querySelector('h1').after(out); }
    else { const man = sec.querySelector('.man'); if (man && !secText(sec)) man.replaceWith(out); else (sec.querySelector('.sb-c:last-of-type') || sec.querySelector('h1')).after(out); }
    out.after(tag()); log(tk, (a === 'redraft' ? 'Redrafted "' : 'Drafted "') + (S0 ? S0[1] : sid) + '" with Copilot');
  } else if (a === 'improve') {
    const box = sec.querySelector('.man') || sec.querySelector('.sb-c'); const ps = $$('p', box).filter(p => p.textContent.trim()); if (!ps.length) return;
    busy();
    for (const p of ps) { const r = document.createRange(); r.selectNodeContents(p); await rewriteRange(tk, r, 'rewrite'); }
    toast(isAr() ? 'تم تحسين النص' : 'Text improved — tracked as an edit you can undo (Ctrl+Z)');
  } else if (a === 'continue') {
    busy(); const box = sec.querySelector('.man') || sec.querySelector('.sb-c'); const prompt = 'Continue this SIDF report section "' + (S0 ? S0[1] : sid) + '" with one or two sentences that follow on from: ' + secText(sec).slice(-600);
    let txt = S.ai ? splitDoc(await askAI(tk, prompt, null, 'draft'), 'draft').doc : (S0 ? (new DOMParser().parseFromString(S0[3], 'text/html').querySelector('.rtxt') || { textContent: canned(tk, 'draft') }).textContent : canned(tk, 'draft'));
    const p = document.createElement('p'); p.className = 'ai-cont'; p.textContent = txt; box.appendChild(p);
  }
  save(); secBarShow(sec);
}
const _wordAfter4 = wordAfter;
wordAfter = function (tk) {
  _wordAfter4(tk); const pg = $('#wpage'), cv = $('#wcv'); if (!pg) return;
  let cur = null; const upd = sec => { if (sec !== cur) { cur = sec; } secBarShow(sec); };
  pg.addEventListener('mouseover', e => { const s = e.target.closest('.sb-sec'); if (s && s !== cur) upd(s); });
  document.addEventListener('selectionchange', function h() { if (!$('#wpage')) { document.removeEventListener('selectionchange', h); return; } const sl = getSelection(); if (!sl.rangeCount) return; const n = sl.anchorNode; const s = n && (n.nodeType === 1 ? n : n.parentElement) && (n.nodeType === 1 ? n : n.parentElement).closest && (n.nodeType === 1 ? n : n.parentElement).closest('.sb-sec'); if (s && pg.contains(s) && s !== cur) upd(s); });
  pg.addEventListener('input', () => cur && setTimeout(() => secBarShow(cur), 750));
  cv.addEventListener('scroll', () => cur && secBarShow(cur), { passive: true });
};
