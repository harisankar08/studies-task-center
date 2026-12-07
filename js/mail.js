/* ---------- Task email: send & receive emails that belong to one task ----------
   Sent from the department's shared studies mailbox; replies come back to the task (reply-to is tagged with the task ID).
   Visible only to the task's officer, Team Lead and Division Manager. Not an Outlook sync: only threads started from the task.
   Prototype: a simulated mailbox. "Simulate reply" delivers an inbound reply (typed, or drafted by AI) so the full loop can be shown. */
P.mail = 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3.5 6.5 12 13l8.5-6.5';
const MB = d => (d === 'MSD' ? 'msd-studies' : 'psd-studies') + '@sidf.gov.sa';
const MB_TAG = tk => MB(tk.dept).replace('@', '+' + tk.id + '@');
const PEMAIL = { 'u-faraj': 'm.alfaraj@sidf.gov.sa', 'u-sudairi': 'a.alsudairi@sidf.gov.sa' };
const CL_PEOPLE = [['Eng. Saad Al-Qahtani', 'Project Director'], ['Eng. Rania Al-Harthi', 'Technical Manager'], ['Mr. Fahad Al-Mutlaq', 'CFO'], ['Eng. Majed Al-Otaibi', 'Plant Manager'], ['Eng. Hessa Al-Dossary', 'Project Engineer'], ['Mr. Turki Al-Saud', 'General Manager']];
const clSlug = ci => CLIENTS[ci].en.toLowerCase().replace(/\b(co|company|industries|factory)\b\.?/g, '').replace(/[^a-z]/g, '').slice(0, 16);
function mailContacts(tk) {
  const c = [];
  [0, 1].forEach(i => { const p = CL_PEOPLE[(tk.client * 2 + i) % CL_PEOPLE.length], first = p[0].split(' ').slice(-2).join('.').toLowerCase().replace(/[^a-z.]/g, ''); c.push({ kind: 'client', name: p[0], role: p[1] + ' · ' + CLIENTS[tk.client].en, email: first + '@' + clSlug(tk.client) + '.com.sa' }); });
  c.push({ kind: 'rm', name: PEOPLE['u-faraj'].name, role: 'Relationship Manager', email: PEMAIL['u-faraj'], id: 'u-faraj' });
  c.push({ kind: 'pm', name: PEOPLE['u-sudairi'].name, role: 'Portfolio Manager', email: PEMAIL['u-sudairi'], id: 'u-sudairi' });
  (S.mailExtra[tk.id] || []).forEach(x => c.push(x));
  return c;
}
const mailCanSee = tk => [tk.officer, tk.tl || tk.tlPlanned, tk.dm].filter(Boolean).includes(S.me);
const mailWho = tk => [tk.officer, tk.tl || tk.tlPlanned, tk.dm].filter(Boolean);
S.mail = S.mail || {}; S.mailExtra = S.mailExtra || {}; S.mailT = null; S.mailF = 'all';
const ago = (d, h = 10) => { const x = new Date(Date.now() - d * DAY); x.setHours(h, 12, 0, 0); return x.toISOString(); };
const mid = () => 'm' + Math.random().toString(36).slice(2, 9);

/* ---------- seed: a few realistic threads on Noura's FTRs ---------- */
(function seed() { return;
  const a = byId('PSD-FTR-2611'), b = byId('PSD-FTR-2633');
  if (a) {
    const C = mailContacts(a), cl = C[0], rm = C[2];
    S.mail[a.id] = [
      { id: mid(), subject: 'Updated M&E quotation and kiln supplier', to: [cl], cc: [rm], status: 'replied', unread: {}, messages: [
        { id: mid(), dir: 'out', by: a.officer, from: { name: nm(a.officer), email: MB(a.dept) }, to: [cl], cc: [rm], at: ago(4, 9), body: `Dear ${cl.name},\n\nThank you for the feasibility study. To complete the technical evaluation for the Full Technical Report, could you please share:\n\n1. The updated M&E quotation (the version in the client portal is v2 from March).\n2. Confirmation of the kiln supplier.\n\nRegards,\n${nm(a.officer)}\nProject Studies Department, SIDF`, att: [] },
        { id: mid(), dir: 'in', from: { name: cl.name, email: cl.email }, to: [{ name: 'PSD Studies', email: MB_TAG(a) }], cc: [rm], at: ago(3, 13), body: `Dear ${nm(a.officer).split(' ')[0]},\n\nPlease find attached the updated M&E quotation (v3). The kiln supplier is confirmed as FLSmidth; the purchase agreement is expected next month.\n\nBest regards,\n${cl.name}\n${cl.role}`, att: [{ n: 'ME_Quotation_v3_FLSmidth.pdf', s: '2.4 MB' }] }] },
      { id: mid(), subject: 'Waste-heat recovery unit — in scope for phase 1?', to: [rm], cc: [], status: 'awaiting', unread: {}, messages: [
        { id: mid(), dir: 'out', by: a.officer, from: { name: nm(a.officer), email: MB(a.dept) }, to: [rm], cc: [], at: ago(1, 11), body: `Dear ${rm.name.split(' ')[0]},\n\nCould you confirm with the sponsor whether the waste-heat recovery unit is part of phase 1, and its estimated cost? It affects the capex and energy sections of the FTR.\n\nThanks,\n${nm(a.officer)}`, att: [] }] },
    ];
  }
  if (b) {
    const C = mailContacts(b), cl = C[0], rm = C[2];
    S.mail[b.id] = [{ id: mid(), subject: 'Missing documents — land lease and utility approvals', to: [cl], cc: [rm], status: 'awaiting', unread: {}, messages: [
      { id: mid(), dir: 'out', by: b.officer, from: { name: nm(b.officer), email: MB(b.dept) }, to: [cl], cc: [rm], at: ago(0.4, 9), body: `Dear ${cl.name},\n\nTo start the Full Technical Report, we still need:\n\n• The signed MODON land lease agreement\n• Power and water connection approvals\n\nCould you upload them to the client portal or reply to this email with the files?\n\nRegards,\n${nm(b.officer)}\nProject Studies Department, SIDF`, att: [] }] }];
  }
})();

/* ---------- templates ---------- */
const MAIL_TPL = [
  ['blank', 'Blank', 'فارغ', () => ['', '']],
  ['docs', 'Request missing documents', 'طلب مستندات ناقصة', (tk, to, ar) => ar ? ['مستندات ناقصة', `السلام عليكم ${to},\n\nلاستكمال ${TYPES[tk.type].ar}، نحتاج إلى المستندات التالية:\n\n• \n• \n\nنأمل إرسالها بالرد على هذا البريد أو رفعها في بوابة العملاء.\n\nمع التحية،\n${nm(S.me)}\nصندوق التنمية الصناعية السعودي`] : ['Missing documents', `Dear ${to},\n\nTo complete the ${TYPES[tk.type].en}, we still need the following documents:\n\n• \n• \n\nPlease reply to this email with the files or upload them to the client portal.\n\nRegards,\n${nm(S.me)}\n${tk.dept === 'PSD' ? 'Project' : 'Market'} Studies Department, SIDF`]],
  ['capex', 'Clarify capex quotation', 'توضيح عرض التكاليف الرأسمالية', (tk, to, ar) => ar ? ['توضيح التكاليف الرأسمالية', `السلام عليكم ${to},\n\nنرجو توضيح البنود التالية في عرض التكاليف الرأسمالية:\n\n1. \n2. \n\nمع التحية،\n${nm(S.me)}`] : ['Capex quotation — clarification', `Dear ${to},\n\nCould you please clarify the following items in the capex quotation?\n\n1. \n2. \n\nRegards,\n${nm(S.me)}`]],
  ['visit', 'Confirm site visit date', 'تأكيد موعد الزيارة الميدانية', (tk, to, ar) => ar ? ['موعد الزيارة الميدانية', `السلام عليكم ${to},\n\nنود تأكيد الزيارة الميدانية لموقع المشروع في ${CLIENTS[tk.client].ar} يوم ___ الساعة ___.\n\nمع التحية،\n${nm(S.me)}`] : ['Site visit — date confirmation', `Dear ${to},\n\nWe would like to confirm a site visit to the project site in ${CLIENTS[tk.client].city} on ___ at ___. Please confirm the date and a contact person on site.\n\nRegards,\n${nm(S.me)}`]],
];

/* ---------- helpers ---------- */
const mThreads = tk => S.mail[tk.id] || [];
const mUnread = (tk, who = S.me) => mThreads(tk).filter(t => t.unread[who]).length;
const mLast = t => t.messages[t.messages.length - 1];
const mIni = n => n.replace(/^(Eng\.|Mr\.|Ms\.|Dr\.)\s*/, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const mAv = (m, sz = '') => m.by ? av(m.by, sz) : `<span class="mav ${sz}">${esc(mIni(m.from.name))}</span>`;
const mPpl = L => L.map(x => x.name).join(', ');
const M_ST = { awaiting: ['Awaiting reply', 'بانتظار الرد', 'warn'], replied: ['Replied', 'تم الرد', 'ok'], closed: ['Closed', 'مغلقة', 'mute'] };
const mStatus = s => `<span class="mst ${M_ST[s][2]}">${esc(isAr() ? M_ST[s][1] : M_ST[s][0])}</span>`;
const kindLbl = k => ({ client: ['Client', 'العميل'], rm: ['RM', 'مدير العلاقة'], pm: ['PM', 'مدير المحفظة'], other: ['Other', 'أخرى'] })[k][isAr() ? 1 : 0];

/* ---------- rich text editor (email body) ---------- */
const RTE_TAGS = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, UL: 1, OL: 1, LI: 1, A: 1, P: 1, BR: 1, DIV: 1, SPAN: 1 };
function mSanitize(html) {
  const d = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html'), root = d.body.firstChild;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) return;
    if (c.nodeType !== 1 || !RTE_TAGS[c.tagName]) { if (c.nodeType === 1 && !['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(c.tagName)) { walk(c); c.replaceWith(...c.childNodes); } else c.remove(); return; }
    const href = c.tagName === 'A' ? c.getAttribute('href') || '' : '';
    [...c.attributes].forEach(a => c.removeAttribute(a.name));
    if (c.tagName === 'A') { if (/^(https:|mailto:)/i.test(href)) { c.setAttribute('href', href); c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); } else c.replaceWith(...c.childNodes); }
    walk(c);
  });
  walk(root); return root.innerHTML;
}
const txt2html = t => { const lines = esc(t).split('\n'); let out = '', ul = false; lines.forEach(l => { const m = /^\s*[•\-]\s?(.*)$/.exec(l); if (m) { if (!ul) { out += '<ul>'; ul = true; } out += '<li>' + (m[1] || '<br>') + '</li>'; } else { if (ul) { out += '</ul>'; ul = false; } out += '<div>' + (l || '<br>') + '</div>'; } }); return out + (ul ? '</ul>' : ''); };
function rteHtml(id, ph, small) {
  const B = (c, icon, title, extra = '') => `<button type="button" class="rte-b" data-rte="${c}" ${extra} title="${esc(title)}" aria-label="${esc(title)}">${ic(icon, 's')}</button>`;
  return `<div class="rte ${small ? 'sm' : ''}" data-rtefor="${id}"><div class="rte-tb" role="toolbar">${B('bold', 'bold', 'Bold (Ctrl+B)')}${B('italic', 'italic', 'Italic (Ctrl+I)')}${B('underline', 'under', 'Underline (Ctrl+U)')}<span class="rte-s"></span>${B('insertUnorderedList', 'ul', 'Bulleted list')}${B('insertOrderedList', 'ol', 'Numbered list')}<span class="rte-s"></span>${B('link', 'link', 'Insert link')}${B('removeFormat', 'x', 'Clear formatting')}<span class="rte-s"></span>${B('undo', 'undo', 'Undo')}${B('redo', 'redo', 'Redo')}</div>
    <div class="rte-link" hidden><input class="in" type="url" placeholder="https://"><button type="button" class="btn sm" data-rtelink>${isAr() ? 'إدراج' : 'Insert'}</button></div>
    <div class="rte-ed" id="${id}" contenteditable="true" dir="auto" role="textbox" aria-multiline="true" data-ph="${esc(ph)}"></div></div>`;
}
const rteText = id => { const e = $('#' + id); return e ? e.innerText.replace(/\u00a0/g, ' ').trim() : ''; };
const rteGet = id => { const e = $('#' + id); return e ? mSanitize(e.innerHTML) : ''; };
const rteSet = (id, t) => { const e = $('#' + id); if (e) { e.innerHTML = txt2html(t); e.dispatchEvent(new Event('input', { bubbles: true })); } };
document.addEventListener('mousedown', e => { if (e.target.closest('.rte-b')) e.preventDefault(); });
document.addEventListener('click', e => {
  const b = e.target.closest('.rte-b'), w = e.target.closest('.rte'); if (!w) return;
  const ed = w.querySelector('.rte-ed');
  if (b) { const c = b.dataset.rte; ed.focus(); if (c === 'link') { const l = w.querySelector('.rte-link'); l.hidden = !l.hidden; const sel = getSelection(); w._range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null; l.hidden || l.querySelector('input').focus(); return; } document.execCommand(c, false, null); ed.dispatchEvent(new Event('input', { bubbles: true })); rteState(w); return; }
  if (e.target.closest('[data-rtelink]')) { const inp = w.querySelector('.rte-link input'), u = inp.value.trim(); if (!/^(https:\/\/|mailto:)/i.test(u)) { inp.classList.add('bad'); return; } ed.focus(); if (w._range) { const s = getSelection(); s.removeAllRanges(); s.addRange(w._range); } if (getSelection().isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(u)}">${esc(u)}</a>`); else document.execCommand('createLink', false, u); inp.value = ''; inp.classList.remove('bad'); w.querySelector('.rte-link').hidden = true; }
});
function rteState(w) { ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList'].forEach(c => { const b = w.querySelector(`[data-rte="${c}"]`); try { b && b.classList.toggle('on', document.queryCommandState(c)); } catch (e) {} }); }
document.addEventListener('selectionchange', () => { const a = document.activeElement; if (a && a.classList && a.classList.contains('rte-ed')) rteState(a.closest('.rte')); });

/* ---------- panel ---------- */
function mailPanel(tk) {
  const head = panelHead(isAr() ? 'البريد' : 'Email');
  if (!mailCanSee(tk)) return head + `<div class="panel-b"><div class="m-lock">${ic('lock', 'l')}<b>${isAr() ? 'البريد متاح لفريق المهمة فقط' : 'Email is visible to the task team only'}</b><p class="tiny muted">${esc(isAr() ? 'الأخصائي وقائد الفريق ومدير القسم المسؤولون عن هذه المهمة.' : 'The officer, Team Lead and Division Manager on this task.')}</p><div class="m-who">${mailWho(tk).map(id => av(id, 'sm')).join('')}</div></div></div>`;
  const who = `<div class="m-vis">${ic('lock', 's')}<span>${isAr() ? 'يراه' : 'Visible to'}</span><span class="m-who">${mailWho(tk).map(id => `<span title="${esc(nm(id) + ' · ' + ptitle(id))}">${av(id, 'sm')}</span>`).join('')}</span><span class="grow"></span><span class="tiny muted m-box" title="${esc(isAr() ? 'الردود تعود إلى هذه المهمة' : 'Replies come back to this task')}">${esc(MB(tk.dept))}</span></div>`;
  const T = mThreads(tk), th = S.mailT && T.find(x => x.id === S.mailT);
  if (th) return head + who + mailThread(tk, th);
  const F = S.mailF, L = T.slice().sort((a, b) => new Date(mLast(b).at) - new Date(mLast(a).at)).filter(t => F === 'all' || (F === 'await' ? t.status === 'awaiting' : t.unread[S.me]));
  return head + who + `${T.length ? '' : '<!--'}<div class="m-bar"><div class="seg sm">${[['all', isAr() ? 'الكل' : 'All'], ['await', isAr() ? 'بانتظار الرد' : 'Awaiting reply'], ['unread', isAr() ? 'غير مقروءة' : 'Unread']].map(f => `<button data-mf="${f[0]}" class="${F === f[0] ? 'on' : ''}">${esc(f[1])}</button>`).join('')}</div><button class="btn pri sm" data-mnew>${ic('plus', 's')}${isAr() ? 'رسالة جديدة' : 'New email'}</button></div>${T.length ? '' : '-->'}
    <div class="panel-b m-list">${L.length ? L.map(t => { const l = mLast(t); return `<button class="m-row ${t.unread[S.me] ? 'un' : ''}" data-mt="${t.id}"><span class="m-r1"><b class="ell">${esc(t.subject)}</b><span class="tiny muted nowrap">${rel(l.at)}</span></span><span class="m-r2 ell">${l.dir === 'in' ? ic('back', 's') : ic('send', 's')}<span class="ell">${esc(l.dir === 'in' ? l.from.name : (isAr() ? 'إلى ' : 'To ') + mPpl(t.to))}</span></span><span class="m-r3 ell muted">${esc(l.body.replace(/\s+/g, ' ').slice(0, 110))}</span><span class="m-r4">${mStatus(t.status)}<span class="tiny muted">${t.messages.length} ${isAr() ? 'رسائل' : t.messages.length === 1 ? 'message' : 'messages'}</span>${t.messages.some(m => m.att.length) ? ic('file', 's') : ''}${t.pause && tk.status === 'onhold' && tk.holdMail === t.id ? `<span class="sla pause">${ic('pause', 's')}${isAr() ? 'موقوف' : 'SLA paused'}</span>` : ''}</span></button>`; }).join('') : (T.length ? emptyState({ icon: 'search', orbit: ['mail', 'filter', 'msg', 'clock'], title: L3('No emails match', 'لا رسائل مطابقة'), text: L3('Nothing fits this filter. Switch back to All to see every email on this task.', 'لا شيء يطابق هذا الفلتر. عُد إلى «الكل» لرؤية كل رسائل المهمة.'), ctas: [{ label: L3('Show all emails', 'عرض كل الرسائل'), attrs: 'data-mf="all"', kind: 'pri' }] }) : emptyState({ icon: 'mail', orbit: ['users', 'file', 'pause', 'send', 'lock', 'clock'], title: L3('No emails on this task yet', 'لا رسائل على هذه المهمة بعد'), text: L3('Email the client, RM or PM without leaving the task. Replies come back here, attachments are saved to Documents, and the SLA can pause while you wait for an answer. Only the officer, Team Lead and Division Manager can see these emails.', 'راسل العميل أو مدير العلاقة أو المحفظة دون مغادرة المهمة. تعود الردود هنا وتُحفظ المرفقات في المستندات، ويمكن إيقاف مستوى الخدمة أثناء انتظار الرد. لا يرى هذه الرسائل إلا الأخصائي وقائد الفريق ومدير القسم.'), ctas: [{ label: L3('Send email', 'إرسال رسالة'), icon: 'send', kind: 'pri', attrs: 'data-mnew' }] }))}</div>`;
}
function mailThread(tk, t) {
  if (t.unread[S.me]) { delete t.unread[S.me]; }
  const ext = [...t.to, ...t.cc].filter(x => x.kind === 'client' || x.kind === 'other' || x.kind === 'rm' || x.kind === 'pm'), sim = ext[0];
  const msgs = t.messages.map(m => `<div class="m-msg ${m.dir}"><div class="m-mh">${mAv(m, 'sm')}<div class="grow"><b>${esc(m.from.name)}</b>${m.dir === 'out' ? `<span class="tiny muted"> · ${esc(isAr() ? 'عبر ' : 'via ')}${esc(MB(tk.dept))}</span>` : `<span class="tiny muted"> · ${esc(m.from.email)}</span>`}<div class="tiny muted">${esc(isAr() ? 'إلى ' : 'To ')}${esc(mPpl(m.to))}${m.cc && m.cc.length ? ` · ${isAr() ? 'نسخة' : 'Cc'} ${esc(mPpl(m.cc))}` : ''}</div></div><span class="tiny muted nowrap">${fdt(m.at)}</span></div>${m.html ? `<div class="m-body rich" dir="auto">${mSanitize(m.html)}</div>` : `<div class="m-body" dir="auto">${esc(m.body)}</div>`}${m.att.length ? `<div class="m-att">${m.att.map(a => `<span class="m-af">${ic('file', 's')}<span class="ell">${esc(a.n)}</span><span class="muted">${esc(a.s)}</span>${m.dir === 'in' ? `<span class="m-saved">${ic('check', 's')}${isAr() ? 'في المستندات' : 'In Documents'}</span>` : ''}</span>`).join('')}</div>` : ''}</div>`).join('');
  const pauseOk = canAct(tk) && tk.stage <= 3 && tk.status !== 'onhold';
  return `<div class="m-th-h"><button class="btn icon sm" data-mback aria-label="Back">${ic(isAr() ? 'right' : 'left', 's')}</button><div class="grow"><b dir="auto">${esc(t.subject)}</b><div class="tiny muted"><span class="m-tag">[${tk.id}]</span> ${esc(mPpl(t.to))}</div></div>${mStatus(t.status)}<button class="btn sm ghost" data-mclose title="${esc(t.status === 'closed' ? 'Reopen' : 'Close thread')}">${ic(t.status === 'closed' ? 'refresh' : 'check', 's')}</button></div>
    <div class="panel-b m-th">${msgs}
      ${sim ? `<div class="m-sim"><div class="m-sim-h">${ic('zap', 's')}<b>${isAr() ? 'نموذج تجريبي — محاكاة رد وارد' : 'Prototype — simulate an incoming reply'}</b></div><div class="m-sim-b"><select class="in" id="msimfrom">${ext.map((x, i) => `<option value="${i}">${esc(x.name)} (${esc(kindLbl(x.kind))})</option>`).join('')}</select><button class="btn sm" data-msim="write">${ic('msg', 's')}${isAr() ? 'اكتب الرد' : 'Write reply'}</button><button class="btn sm ai" data-msim="ai">${SPARK(12)}${isAr() ? 'رد بالذكاء' : 'AI reply'}</button></div><div id="msimbox"></div></div>` : ''}
    </div>
    <div class="panel-f m-reply">${rteHtml('mrq', (isAr() ? 'اكتب ردك… يُرسل إلى ' : 'Write a reply… sends to ') + mPpl(t.to), true)}
      <div class="row between" style="gap:8px;margin-top:8px">${pauseOk ? `<label class="tiny row" style="gap:6px"><input type="checkbox" id="mrpause">${isAr() ? 'إيقاف مستوى الخدمة حتى الرد' : 'Pause SLA until reply'}</label>` : '<span></span>'}<button class="btn pri sm" data-mreply>${ic('send', 's')}${isAr() ? 'رد للجميع' : 'Reply all'}</button></div></div>`;
}

/* ---------- compose ---------- */
function mailCompose(tk) {
  const C = mailContacts(tk), pauseOk = canAct(tk) && tk.stage <= 3 && tk.status !== 'onhold';
  S.mc = { to: [], cc: [], lang: S.mc && S.mc.lang || 'en' };
  const docs = tk.docs.slice(0, 8);
  modal(`<div class="nt-h"><span class="nt-ic">${ic('send', 'l')}</span><div class="grow"><h3>${isAr() ? 'رسالة جديدة' : 'New email'}</h3><p>${esc(tk.id)} · ${esc(ttl(tk))}</p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b m-cmp">
      <div class="m-f"><label class="lbl">${isAr() ? 'إلى' : 'To'}</label><div class="m-chips" id="mto"></div></div>
      <div class="m-pick">${C.map((c, i) => `<button type="button" class="m-pc" data-mpick="${i}"><span class="mk ${c.kind}">${esc(kindLbl(c.kind))}</span><b>${esc(c.name)}</b><span class="muted ell">${esc(c.email)}</span></button>`).join('')}<span class="m-addw"><button type="button" class="m-pc add" data-madd>${ic('plus', 's')}${isAr() ? 'عنوان آخر' : 'Other address'}</button><span class="m-addf" hidden><input class="in" id="maddi" type="email" placeholder="name@company.com"><button type="button" class="btn sm" data-maddok>${isAr() ? 'إضافة' : 'Add'}</button></span></span></div>
      <div class="m-f"><label class="lbl">${isAr() ? 'نسخة' : 'Cc'}</label><div class="m-chips" id="mcc"></div></div>
      <div class="m-ccnote tiny" id="mccnote" hidden>${ic('info', 's')}${isAr() ? 'أُضيف مدير العلاقة نسخةً لأن الرسالة موجهة للعميل.' : 'The RM is copied because this email goes to the client.'}</div>
      <div class="row" style="gap:10px;flex-wrap:wrap"><div class="grow" style="min-width:220px"><label class="lbl">${isAr() ? 'قالب' : 'Template'}</label><select class="in" id="mtpl">${MAIL_TPL.map(x => `<option value="${x[0]}">${esc(isAr() ? x[2] : x[1])}</option>`).join('')}</select></div><div><label class="lbl">${isAr() ? 'لغة الرسالة' : 'Email language'}</label><div class="seg sm" id="mlang"><button type="button" data-ml="en" class="${S.mc.lang === 'en' ? 'on' : ''}">English</button><button type="button" data-ml="ar" class="${S.mc.lang === 'ar' ? 'on' : ''}">العربية</button></div></div></div>
      <div class="m-f"><label class="lbl">${isAr() ? 'الموضوع' : 'Subject'}</label><div class="m-subj"><span class="m-tag">[${esc(tk.id)}]</span><input class="in" id="msub" dir="auto" placeholder="${esc(isAr() ? 'موضوع الرسالة' : 'Subject')}"></div></div>
      <div class="m-f"><div class="row between"><label class="lbl">${isAr() ? 'الرسالة' : 'Message'}</label><button type="button" class="btn sm ai" data-mdraft>${SPARK(12)}${isAr() ? 'صياغة بالذكاء' : 'Draft with AI'}</button></div>${rteHtml('mbody', isAr() ? 'اكتب رسالتك…' : 'Write your email…')}</div>
      ${docs.length ? `<details class="m-docs"><summary>${ic('file', 's')}${isAr() ? 'إرفاق من مستندات المهمة' : 'Attach from task documents'}<span class="muted tiny" id="mattn"></span></summary><div>${docs.map(d => `<label class="row tiny" style="gap:8px"><input type="checkbox" data-matt="${esc(d.id)}">${esc(d.n)}<span class="muted">${esc(d.s || '')}</span></label>`).join('')}</div></details>` : ''}
      ${pauseOk ? `<label class="m-pause"><input type="checkbox" id="mpause"><span><b>${isAr() ? 'إيقاف مستوى الخدمة حتى الرد' : 'Pause SLA until they reply'}</b><span class="tiny muted">${esc(isAr() ? 'يُستأنف تلقائياً عند وصول الرد إلى هذه المهمة.' : 'Resumes automatically when the reply arrives on this task.')}</span></span></label>` : ''}
    </div>
    <div class="modal-f"><span class="tiny muted grow m-from">${ic('lock', 's')}${esc(isAr() ? `يُرسل من ${MB(tk.dept)} باسم ${nm(S.me)} · الردود تعود إلى هذه المهمة` : `Sent from ${MB(tk.dept)} as ${nm(S.me)} · replies come back to this task`)}</span><button class="btn lg" data-close>${esc(t('Cancel'))}</button><button class="btn pri lg" id="msend" disabled>${ic('send')}${isAr() ? 'إرسال' : 'Send'}</button></div>`, 'nt m-modal');
  const chips = () => {
    ['to', 'cc'].forEach(k => { $('#m' + k).innerHTML = S.mc[k].map((c, i) => `<span class="m-chip"><span class="mk ${c.kind}">${esc(kindLbl(c.kind))}</span>${esc(c.name)}<button type="button" data-mrm="${k}:${i}" aria-label="Remove">${ic('x', 's')}</button></span>`).join('') || `<span class="tiny muted">${k === 'to' ? (isAr() ? 'اختر من الأسفل' : 'Pick recipients below') : '—'}</span>`; });
    $$('[data-mpick]').forEach(b => b.classList.toggle('on', [...S.mc.to, ...S.mc.cc].some(x => x.email === C[+b.dataset.mpick].email)));
    $('#mccnote').hidden = !(S.mc.to.some(x => x.kind === 'client') && S.mc.cc.some(x => x.kind === 'rm' && x.auto));
    const p = $('#mpause'); if (p && !p.dataset.touched) p.checked = S.mc.to.some(x => x.kind === 'client');
    valid();
  };
  const valid = () => { $('#msend').disabled = !S.mc.to.length || !$('#msub').value.trim() || !rteText('mbody'); };
  const addTo = c => { if ([...S.mc.to, ...S.mc.cc].some(x => x.email === c.email)) return; S.mc.to.push(c); if (c.kind === 'client' && !S.mc.cc.some(x => x.kind === 'rm') && !S.mc.to.some(x => x.kind === 'rm')) { const rm = C.find(x => x.kind === 'rm'); rm && S.mc.cc.push({ ...rm, auto: true }); } chips(); };
  const applyTpl = () => { const k = $('#mtpl').value, f = MAIL_TPL.find(x => x[0] === k)[3], first = S.mc.to[0] ? S.mc.to[0].name : (S.mc.lang === 'ar' ? 'الفاضل' : 'Sir / Madam'), r = f(tk, first, S.mc.lang === 'ar'); $('#msub').value = r[0]; rteSet('mbody', r[1]); $('#mbody').dir = S.mc.lang === 'ar' ? 'rtl' : 'auto'; valid(); };
  $$('[data-mpick]').forEach(b => b.onclick = () => { const c = C[+b.dataset.mpick]; const i = S.mc.to.findIndex(x => x.email === c.email); if (i > -1) { S.mc.to.splice(i, 1); chips(); } else addTo({ ...c }); });
  $('[data-madd]').onclick = () => { $('.m-addf').hidden = false; $('[data-madd]').hidden = true; $('#maddi').focus(); };
  const addOther = () => { const v = $('#maddi').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { $('#maddi').classList.add('bad'); return; } const c = { kind: 'other', name: v, role: '', email: v }; (S.mailExtra[tk.id] = S.mailExtra[tk.id] || []).push(c); $('#maddi').value = ''; $('#maddi').classList.remove('bad'); addTo(c); };
  $('[data-maddok]').onclick = addOther; $('#maddi').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addOther(); } });
  $('.m-cmp').addEventListener('click', e => { const r = e.target.closest('[data-mrm]'); if (r) { const [k, i] = r.dataset.mrm.split(':'); S.mc[k].splice(+i, 1); chips(); } });
  $('#mtpl').onchange = applyTpl;
  $$('[data-ml]').forEach(b => b.onclick = () => { S.mc.lang = b.dataset.ml; $$('[data-ml]').forEach(x => x.classList.toggle('on', x === b)); $('#mbody').dir = S.mc.lang === 'ar' ? 'rtl' : 'auto'; if ($('#mtpl').value !== 'blank') applyTpl(); });
  ['#msub', '#mbody'].forEach(s => $(s).addEventListener('input', valid));
  const mp = $('#mpause'); mp && mp.addEventListener('change', () => mp.dataset.touched = 1);
  $$('[data-matt]').forEach(c => c.onchange = () => { const n = $$('[data-matt]:checked').length; $('#mattn').textContent = n ? ' · ' + n : ''; });
  $('[data-mdraft]').onclick = async b => { const btn = $('[data-mdraft]'), cur = rteText('mbody'); btn.disabled = true; btn.innerHTML = SPARK(12) + (isAr() ? 'جارٍ الصياغة…' : 'Drafting…');
    const txt = await mailAI(tk, `Write a short, polite email from ${nm(S.me)} (${ptitle(S.me)}, SIDF ${tk.dept}) to ${S.mc.to.map(x => x.name + ' (' + kindLbl(x.kind) + ')').join(', ') || 'the client'} about task ${tk.id} (${TYPES[tk.type].en} for ${CLIENTS[tk.client].en}). Purpose: ${$('#msub').value || 'request what is still missing to complete the report'}. ${cur ? 'Improve this draft: ' + cur : ''} Write in ${S.mc.lang === 'ar' ? 'formal Arabic' : 'English'}. Output only the email body with greeting and sign-off, no subject.`, () => MAIL_TPL[1][3](tk, S.mc.to[0] ? S.mc.to[0].name : 'Sir / Madam', S.mc.lang === 'ar')[1]);
    rteSet('mbody', txt.trim()); if (!$('#msub').value) $('#msub').value = S.mc.lang === 'ar' ? 'استيضاح بخصوص الدراسة' : 'Information needed for the study'; btn.disabled = false; btn.innerHTML = SPARK(12) + (isAr() ? 'صياغة بالذكاء' : 'Draft with AI'); valid(); };
  chips();
  $('#msend').onclick = () => {
    const att = $$('[data-matt]:checked').map(c => { const d = tk.docs.find(x => x.id === c.dataset.matt); return { n: d.n, s: d.s || '' }; });
    const th = { id: mid(), subject: $('#msub').value.trim(), to: S.mc.to.map(x => ({ ...x })), cc: S.mc.cc.map(x => ({ ...x })), status: 'awaiting', unread: {}, messages: [] };
    (S.mail[tk.id] = S.mail[tk.id] || []).unshift(th);
    const tm = mailSend(tk, th, rteText('mbody'), att, !!($('#mpause') && $('#mpause').checked), rteGet('mbody'));
    closeModal(); S.panel = 'mail'; S.mailT = th.id; render(); toast(...tm);
  };
}
function mailSend(tk, th, body, att, pause, html) {
  th.messages.push({ id: mid(), dir: 'out', by: S.me, from: { name: nm(S.me), email: MB(tk.dept) }, to: th.to, cc: th.cc, at: nowISO(), body, html: html || '', att });
  th.status = 'awaiting';
  mailWho(tk).filter(x => x !== S.me).forEach(x => th.unread[x] = true);
  log(tk, `Email sent to ${mPpl(th.to)}${th.cc.length ? ' (cc ' + mPpl(th.cc) + ')' : ''} — "${th.subject}"`);
  if (pause && tk.status !== 'onhold') { const r = th.to.some(x => x.kind === 'client') ? 'Awaiting client' : 'Awaiting RM / PM'; tk.holdPrev = tk.status; tk.holdAt = nowISO(); tk.status = 'onhold'; tk.hold = r; tk.holdMail = th.id; th.pause = true; log(tk, `SLA paused — ${r} (email "${th.subject}")`); }
  return [(isAr() ? 'أُرسلت من ' : 'Sent from ') + MB(tk.dept), 'send'];
}
async function mailAI(tk, prompt, fallback) {
  if (S.ai) { try { const r = await S.ai(prompt, { modelTier: 'default', cache: false }); if (r && r.text) return r.text; } catch (e) { if (e && e.code === 'not_granted') S.ai = null; } }
  await new Promise(r => setTimeout(r, 500)); return fallback();
}

/* ---------- receive (simulated inbound) ---------- */
function mailReceive(tk, th, from, body, att) {
  th.messages.push({ id: mid(), dir: 'in', from: { name: from.name, email: from.email }, to: [{ name: tk.dept + ' Studies', email: MB_TAG(tk) }], cc: th.cc.filter(x => x.email !== from.email), at: nowISO(), body, att });
  th.status = 'replied';
  mailWho(tk).forEach(x => th.unread[x] = true); delete th.unread[S.me];
  att.forEach(a => tk.docs.unshift({ id: tk.id + '-e' + Date.now() + a.n.length, n: a.n, k: /\.xlsx?$/i.test(a.n) ? 'xlsx' : /\.docx?$/i.test(a.n) ? 'docx' : 'pdf', s: a.s, src: 'Email from ' + from.name, v: 'v1', date: nowISO(), by: 'client' }));
  log(tk, `Email received from ${from.name} — "${th.subject}"${att.length ? ` · ${att.length} attachment${att.length > 1 ? 's' : ''} saved to Documents` : ''}`, 'system');
  let resumed = false;
  if (tk.status === 'onhold' && tk.holdMail === th.id) {
    const days = tk.holdAt ? Math.max(0, Math.round((Date.now() - new Date(tk.holdAt)) / DAY)) : 0;
    tk.status = tk.holdPrev || 'inprogress'; tk.hold = null; delete tk.holdPrev; delete tk.holdAt; delete tk.holdMail; th.pause = false;
    if (days) tk.due = new Date(new Date(tk.due).getTime() + days * DAY).toISOString();
    log(tk, 'SLA resumed — reply received by email' + (days ? ` (due date extended by ${days} day${days > 1 ? 's' : ''})` : ''), 'system'); resumed = true;
  }
  mailWho(tk).forEach(to => S.notifs.unshift({ at: nowISO(), text: `${from.name} replied by email on ${tk.id}: "${th.subject}"${resumed ? ' · SLA resumed' : ''}`, task: tk.id, un: true, to }));
  return [(isAr() ? 'وصل رد من ' : 'Reply received from ') + from.name + (resumed ? (isAr() ? ' · استُؤنف مستوى الخدمة' : ' · SLA resumed') : ''), 'msg'];
}
function cannedReply(tk, th, from) {
  const o = nm(tk.officer || S.me).split(' ')[0];
  if (from.kind === 'client') return [`Dear ${o},\n\nThank you for your email. Please find the requested document attached. Let us know if anything else is needed for the study.\n\nBest regards,\n${from.name}\n${from.role || CLIENTS[tk.client].en}`, [{ n: (/visit/i.test(th.subject) ? 'Site_Visit_Contact_Details' : /capex|quotation/i.test(th.subject) ? 'Capex_Clarification_Response' : 'Requested_Documents') + '.pdf', s: (1 + Math.round(Math.random() * 30) / 10) + ' MB' }]];
  return [`Hi ${o},\n\nI checked with the sponsor — confirmed. I have asked them to upload the supporting details to the client portal this week.\n\nThanks,\n${from.name}`, []];
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  if (route().name !== 'task') return;
  const tk = byId(route().id); if (!tk) return;
  const b = e.target.closest('[data-mnew],[data-mt],[data-mback],[data-mf],[data-mreply],[data-msim],[data-mclose],[data-msimsend]'); if (!b) return;
  const d = b.dataset, th = S.mailT && mThreads(tk).find(x => x.id === S.mailT);
  if (d.mnew != null) return mailCompose(tk);
  if (d.mt) { S.mailT = d.mt; render(); return; }
  if (d.mback != null) { S.mailT = null; render(); return; }
  if (d.mf) { S.mailF = d.mf; render(); return; }
  if (d.mclose != null && th) { th.status = th.status === 'closed' ? 'awaiting' : 'closed'; log(tk, (th.status === 'closed' ? 'Email thread closed — "' : 'Email thread reopened — "') + th.subject + '"'); render(); return; }
  if (d.mreply != null && th) { const v = rteText('mrq'); if (!v) { $('#mrq').focus(); return; } const pause = $('#mrpause') && $('#mrpause').checked; const tm = mailSend(tk, th, v, [], pause, rteGet('mrq')); render(); toast(...tm); return; }
  if (d.msim && th) {
    const ext = [...th.to, ...th.cc], from = ext[+$('#msimfrom').value] || ext[0], box = $('#msimbox');
    if (d.msim === 'write') { const [body, att] = cannedReply(tk, th, from); box.innerHTML = `<div class="m-simw"><div class="tiny muted">${esc((isAr() ? 'رد من ' : 'Reply from ') + from.name + ' <' + from.email + '>')}</div><textarea class="in" id="msimtx" dir="auto" rows="5">${esc(body)}</textarea><label class="tiny row" style="gap:6px"><input type="checkbox" id="msimatt" ${att.length ? 'checked' : ''}>${isAr() ? 'مع مرفق' : 'With attachment'} <span class="muted">${esc(att[0] ? att[0].n : 'Requested_Documents.pdf')}</span></label><button class="btn pri sm" data-msimsend="${esc(from.email)}">${ic('down', 's')}${isAr() ? 'تسليم الرد إلى المهمة' : 'Deliver reply to this task'}</button></div>`; box._att = att.length ? att : [{ n: 'Requested_Documents.pdf', s: '1.2 MB' }]; return; }
    if (d.msim === 'ai') { b.disabled = true; b.innerHTML = SPARK(12) + (isAr() ? 'جارٍ الكتابة…' : 'Writing…'); const [fb, att] = cannedReply(tk, th, from);
      const body = await mailAI(tk, `You are ${from.name}, ${from.role || kindLbl(from.kind)}${from.kind === 'client' ? ' at ' + CLIENTS[tk.client].en : ' at SIDF'}. Reply briefly and realistically to this email thread about ${TYPES[tk.type].en} ${tk.id}. Last message:\n\n${mLast(th).body}\n\nAnswer the questions with plausible specifics. If documents were requested, say they are attached. Output only the email body with greeting and sign-off.`, () => fb);
      const tm = mailReceive(tk, th, from, body.trim(), from.kind === 'client' || /attach/i.test(body) ? (att.length ? att : [{ n: 'Requested_Documents.pdf', s: '1.2 MB' }]) : []); render(); toast(...tm); return; }
  }
  if (d.msimsend && th) { const ext = [...th.to, ...th.cc], from = ext.find(x => x.email === d.msimsend) || ext[0], box = $('#msimbox'); const tm = mailReceive(tk, th, from, $('#msimtx').value.trim() || '(no text)', $('#msimatt').checked ? box._att : []); render(); toast(...tm); return; }
});

/* ---------- wire into the task page: rail button, panel, list indicator ---------- */
const _detailPageMail = detailPage;
detailPage = function (tk) {
  if (S._mailTk !== tk.id) { S._mailTk = tk.id; S.mailT = null; S.mailF = 'all'; }
  if (S.panel === 'mail' && S.mailT) { const t0 = mThreads(tk).find(x => x.id === S.mailT); t0 && delete t0.unread[S.me]; }
  let h = _detailPageMail(tk);
  if (!mailCanSee(tk) && S.panel === 'mail') S.panel = null;
  if (mailCanSee(tk)) {
    const n = mUnread(tk);
    h = h.replace(/<\/nav>(\s*<div class="panel )/, `<button data-panel="mail" class="${S.panel === 'mail' ? 'on' : ''}" title="${esc(isAr() ? 'البريد' : 'Email')}">${ic('mail', 'l')}<span>${esc(isAr() ? 'البريد' : 'Email')}</span>${n ? `<span class="bdg">${n}</span>` : ''}</button></nav>$1`);
    if (S.panel === 'mail') h = h.replace(/<div class="panel ">\s*<\/div><\/aside>/, `<div class="panel mailp">${mailPanel(tk)}</div></aside>`);
  }
  return h;
};
const _lrowMail = lrow;
lrow = function (tk) {
  const h = _lrowMail(tk), T = mThreads(tk); if (!T.length || !mailCanSee(tk)) return h;
  const un = mUnread(tk), aw = T.some(t => t.status === 'awaiting');
  return h.replace('</small>', `<span class="m-li ${un ? 'un' : ''}" title="${esc(isAr() ? 'رسائل البريد' : 'Emails on this task')}">${ic('mail', 's')} ${T.length}${un ? ' · ' + un + (isAr() ? ' جديدة' : ' new') : aw ? (isAr() ? ' · بانتظار الرد' : ' · awaiting') : ''}</span></small>`);
};
