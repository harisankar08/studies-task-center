/* ---------- 1. Ask AI as a docked side panel (like Copilot in the browser) ----------
   Opens from the header, stays open while you move between pages, keeps the conversation,
   and uses the page you are on as context (on a task page it answers about that task).
   ---------- 2. Task side panels can pop out as floating windows ----------
   AI, Comments and Email each have a pop-out button. Popped windows can be dragged, resized,
   brought to front, docked back or closed, and several can be open at once.
   Popping one out collapses the main navigation to give the page room. */

P.in = P.in || 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3';
/* ===== AI dock ===== */
S.aiDock = LS.get('aidock', false);
S.dkChats = LS.get('aichats', []); S.dkCur = LS.get('aichatcur', null);
if (!S.dkChats.some(c => c.id === S.dkCur)) S.dkCur = null;
S.dkMsgs = S.dkCur ? S.dkChats.find(c => c.id === S.dkCur).msgs : [];
const dkSave = () => { LS.set('aichats', S.dkChats.slice(0, 30).map(c => ({ ...c, msgs: c.msgs.filter(m => !m.p) }))); LS.set('aichatcur', S.dkCur); };
function dkHist() {
  const L = S.dkChats;
  return `<div class="dk-hist"><div class="dk-hh">${esc(L3('Chat history', 'سجل المحادثات'))}</div>${L.length ? L.map(c => `<div class="dk-hi-r ${c.id === S.dkCur ? 'on' : ''}"><button class="dk-hopen" data-dkopen="${c.id}"><b class="ell">${esc(c.title)}</b><span class="tiny muted">${esc(c.ctx || '')}${c.ctx ? ' · ' : ''}${rel(c.at)} · ${(n => esc(isAr() ? n + ' أسئلة' : n + (n === 1 ? ' question' : ' questions')))(Math.ceil(c.msgs.length / 2))}</span></button><button class="fw-b" data-dkdel="${c.id}" title="${esc(L3('Delete chat', 'حذف المحادثة'))}" aria-label="${esc(L3('Delete chat', 'حذف المحادثة'))}">${ic('x', 's')}</button></div>`).join('') : `<div class="tiny muted" style="padding:20px;text-align:center">${esc(L3('No chats yet. Your conversations are kept here.', 'لا محادثات بعد. تُحفظ محادثاتك هنا.'))}</div>`}</div>`;
}
const dkCtx = () => {
  const r = route(), tk = r.name === 'task' || r.name === 'word' ? byId(r.id) : null;
  if (tk) return { tk, l: tk.id + ' · ' + cn(tk), ic: 'tasks' };
  const n = { home: [L3('Dashboard', 'لوحة المعلومات'), 'home'], tasks: [L3('Task Center', 'مركز المهام'), 'tasks'], library: [L3('Library', 'المكتبة'), 'lib'], lib: [L3('Library report', 'تقرير من المكتبة'), 'lib'], reports: [L3('Reports', 'التقارير'), 'chart'], team: [L3('Team & workload', 'الفريق والعبء'), 'users'], settings: [L3('Settings', 'الإعدادات'), 'gear'] }[r.name] || [L3('Studies Task Center', 'مركز مهام الدراسات'), 'home'];
  return { tk: null, l: n[0], ic: n[1] };
};
function dkSuggest(c) {
  if (c.tk) return [L3('Summarise this task', 'لخّص هذه المهمة'), L3('What is blocking it?', 'ما الذي يعيقها؟'), L3('Draft a reply to the requester', 'صغ رداً لمقدّم الطلب')];
  return role() === 'officer'
    ? [L3('What should I work on today?', 'ما الذي يجب أن أعمل عليه اليوم؟'), L3('Which of my tasks are at risk?', 'أي مهامي معرضة للتأخير؟'), L3('Find similar approved reports', 'اعثر على تقارير معتمدة مشابهة')]
    : [L3('Which tasks are at risk and why?', 'أي المهام معرضة للتأخير ولماذا؟'), L3('Summarise my team’s status', 'لخّص حالة فريقي'), L3('Suggest how to rebalance workload', 'اقترح إعادة توزيع العمل')];
}
function dkHTML() {
  const c = dkCtx();
  return `<aside class="aidock" id="aidock" role="complementary" aria-label="${esc(L3('Ask AI', 'اسأل الذكاء'))}">
    <div class="dk-h">${SPARK(18)}<b class="ai-text">${esc(L3('Tamkeen AI', 'مساعد تمكين'))}</b><span class="grow"></span>
      <button class="btn icon sm ghost ${S.dkHistOn ? 'on' : ''}" data-dkhist title="${esc(L3('Chat history', 'سجل المحادثات'))}" aria-label="${esc(L3('Chat history', 'سجل المحادثات'))}">${ic('clock', 's')}</button>
      ${S.dkMsgs.length ? `<button class="btn icon sm ghost" data-dknew title="${esc(L3('New chat', 'محادثة جديدة'))}" aria-label="${esc(L3('New chat', 'محادثة جديدة'))}">${ic('plus', 's')}</button>` : ''}
      <button class="btn icon sm ghost" data-dkclose title="${esc(L3('Close', 'إغلاق'))}" aria-label="${esc(L3('Close', 'إغلاق'))}">${ic('x', 's')}</button></div>
    <div class="dk-ctx">${ic(c.ic, 's')}<span class="ell">${esc(L3('Context: ', 'السياق: '))}<b>${esc(c.l)}</b></span></div>
    <div class="dk-b" id="dkb">${S.dkHistOn ? dkHist() : S.dkMsgs.length ? `<div class="dk-msgs">${S.dkMsgs.map(m => `<div class="msg ${m.r}">${m.p ? '<span class="typing"><i></i><i></i><i></i></span>' : esc(m.x)}</div>`).join('')}</div>`
      : `<div class="dk-hi"><div class="dk-hi-i">${SPARK(26)}</div><b>${esc(L3('How can I help?', 'كيف أستطيع المساعدة؟'))}</b><span class="tiny muted">${esc(L3('I stay open while you move around the platform and use the page you are on as context.', 'أبقى مفتوحاً أثناء تنقلك وأستخدم الصفحة الحالية كسياق.'))}</span></div>`}
      ${S.dkMsgs.length || S.dkHistOn ? '' : `<div class="dk-sg">${dkSuggest(c).map(s => `<button data-dkq="${esc(s)}">${SPARK(12)}<span>${esc(s)}</span></button>`).join('')}</div>`}</div>
    <div class="dk-f"><div class="cbox"><textarea id="dkq" rows="2" placeholder="${esc(t('Ask AI…'))}"></textarea><button class="send" data-dksend aria-label="${esc(t('Send'))}">${ic('send')}</button></div><div class="tiny muted dk-note">${esc(L3('AI can make mistakes — check before you rely on it.', 'قد يخطئ الذكاء الاصطناعي — تحقق قبل الاعتماد عليه.'))}</div></div></aside>`;
}
function dkMount() {
  const old = $('#aidock'); old && old.remove();
  document.body.classList.toggle('dock-on', !!S.aiDock);
  const hb = $('[data-askai]'); hb && hb.classList.toggle('on', !!S.aiDock);
  if (!S.aiDock) return;
  document.body.insertAdjacentHTML('beforeend', dkHTML());
  const b = $('#dkb'); b && (b.scrollTop = 1e6);
}
async function dkSend(q) {
  q = (q || '').trim(); if (!q) return;
  const c = dkCtx(); S.dkHistOn = false;
  if (!S.dkCur) { const ch = { id: 'c' + Date.now().toString(36), title: q.slice(0, 70), ctx: c.l, at: nowISO(), msgs: [] }; S.dkChats.unshift(ch); S.dkCur = ch.id; S.dkMsgs = ch.msgs; }
  const cur = S.dkChats.find(x => x.id === S.dkCur); cur.at = nowISO(); S.dkChats = [cur, ...S.dkChats.filter(x => x !== cur)];
  S.dkMsgs.push({ r: 'u', x: q }); const m = { r: 'a', x: '', p: true }; S.dkMsgs.push(m); dkMount(); dkSave();
  const txt = await askAI(c.tk, q, () => { }); m.p = false; m.x = txt; dkSave(); dkMount();
  const els = $$('#aidock .dk-msgs .msg.a'), el = els[els.length - 1]; if (el) { await typeOut(el, txt); const b = $('#dkb'); b && (b.scrollTop = 1e6); }
}
function dkOpen(q) { S.aiDock = true; LS.set('aidock', true); dkMount(); setTimeout(() => { const i = $('#dkq'); i && i.focus(); }, 30); if (q) dkSend(q); }
askGlobal = function (q) { dkOpen(q); };
document.addEventListener('click', e => {
  const a = e.target.closest('[data-askai]');
  if (a) { e.stopPropagation(); e.preventDefault(); if (S.aiDock) { S.aiDock = false; LS.set('aidock', false); dkMount(); } else dkOpen(); return; }
  const b = e.target.closest('#aidock [data-dkclose],#aidock [data-dknew],#aidock [data-dkq],#aidock [data-dksend],#aidock [data-dkhist],#aidock [data-dkopen],#aidock [data-dkdel]'); if (!b) return; const d = b.dataset;
  if (d.dkhist != null) { S.dkHistOn = !S.dkHistOn; dkMount(); return; }
  if (d.dkopen) { const c = S.dkChats.find(x => x.id === d.dkopen); if (c) { S.dkCur = c.id; S.dkMsgs = c.msgs; S.dkHistOn = false; dkSave(); dkMount(); } return; }
  if (d.dkdel) { S.dkChats = S.dkChats.filter(x => x.id !== d.dkdel); if (S.dkCur === d.dkdel) { S.dkCur = null; S.dkMsgs = []; } dkSave(); dkMount(); toast(L3('Chat deleted', 'حُذفت المحادثة'), 'check'); return; }
  if (d.dkclose != null) { S.aiDock = false; LS.set('aidock', false); dkMount(); return; }
  if (d.dknew != null) { S.dkCur = null; S.dkMsgs = []; S.dkHistOn = false; dkSave(); dkMount(); return; }
  if (d.dkq) { dkSend(d.dkq); return; }
  if (d.dksend != null) { const i = $('#dkq'); dkSend(i.value); i.value = ''; }
}, true);
document.addEventListener('keydown', e => { if (e.target.id === 'dkq' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); dkSend(e.target.value); } });

/* ===== floating task panels ===== */
S.pops = S.pops || {}; S.popZ = S.popZ || 60;
const FW_KEYS = { ai: ['spark', () => L3('AI', 'الذكاء')], cmts: ['msg', () => L3('Comments', 'التعليقات')], mail: ['mail', () => L3('Email', 'البريد')] };
function fwBody(tk, k) {
  if (k === 'ai') return panelHead(isAr() ? 'المساعد الذكي' : 'Copilot', true) + copilot(tk, 'task');
  if (k === 'cmts') return commentsPanel(tk);
  if (k === 'mail') return typeof mailPanel === 'function' ? mailPanel(tk) : '';
  return '';
}
function fwGeom(k) {
  const n = Object.keys(S.pops).length, w = 380, h = Math.min(560, innerHeight - 140);
  const x = isAr() ? 80 + n * 36 + (S.aiDock ? 400 : 0) : innerWidth - w - 80 - n * 36 - (S.aiDock ? 400 : 0);
  return { x: Math.max(16, Math.min(innerWidth - w - 16, x)), y: 90 + n * 36, w, h, z: ++S.popZ };
}
const _dpFW = detailPage;
detailPage = function (tk) {
  Object.keys(S.pops).forEach(k => { if (S.panel === k) S.panel = null; });
  if (S.pops.mail && !(typeof mailCanSee === 'function' && mailCanSee(tk))) delete S.pops.mail;
  let h = _dpFW(tk);
  Object.keys(S.pops).forEach(k => { h = h.replace(new RegExp(`<button data-panel="${k}" class="([^"]*)"`), `<button data-panel="${k}" class="$1 popped" data-fwfocus="${k}"`); });
  if (S.panel && FW_KEYS[S.panel]) h = h.replace(/(<div class="panel(?: mailp)?\s*">)/, `$1<button class="fw-out" data-popout="${S.panel}" title="${esc(L3('Pop out as a floating window', 'افتح كنافذة عائمة'))}" aria-label="${esc(L3('Pop out', 'نافذة عائمة'))}">${ic('out', 's')}</button>`);
  const wins = Object.entries(S.pops).map(([k, g]) => `<section class="fwin ${k === 'mail' ? 'mailp' : ''}" data-fw="${k}" style="left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px;z-index:${g.z}" role="dialog" aria-label="${esc(FW_KEYS[k][1]())}">
    <div class="fw-h" data-fwdrag="${k}">${ic(FW_KEYS[k][0], 's')}<b>${esc(FW_KEYS[k][1]())}</b><span class="tiny muted ell">${esc(tk.id)}</span><span class="grow"></span>
      <button class="fw-b" data-fwdock="${k}" title="${esc(L3('Dock back to the side panel', 'إرجاع إلى اللوحة الجانبية'))}" aria-label="${esc(L3('Dock', 'إرجاع'))}">${ic('in', 's')}</button><button class="fw-b" data-fwclose="${k}" title="${esc(L3('Close', 'إغلاق'))}" aria-label="${esc(L3('Close', 'إغلاق'))}">${ic('x', 's')}</button></div>
    <div class="fw-c panel">${fwBody(tk, k)}</div></section>`).join('');
  return h.replace(/<\/aside><\/main>\s*$/, wins + '</aside></main>');
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-popout],[data-fwdock],[data-fwclose],[data-fwfocus]'); if (!b) return; const d = b.dataset;
  e.stopPropagation(); e.preventDefault();
  if (d.popout) { const k = d.popout; S.pops[k] = fwGeom(k); S.panel = null; S.side = false; render(); toast(L3('Opened in a floating window — drag it anywhere', 'فُتحت في نافذة عائمة — اسحبها لأي مكان'), 'check'); return; }
  if (d.fwdock) { const k = d.fwdock; delete S.pops[k]; S.panel = k; render(); return; }
  if (d.fwclose) { delete S.pops[d.fwclose]; render(); return; }
  if (d.fwfocus) { const w = $(`.fwin[data-fw="${d.fwfocus}"]`); if (w) { S.pops[d.fwfocus].z = ++S.popZ; w.style.zIndex = S.popZ; w.classList.remove('flash'); void w.offsetWidth; w.classList.add('flash'); } }
}, true);
/* drag, resize, bring to front */
(() => {
  let drag = null;
  document.addEventListener('mousedown', e => {
    const w = e.target.closest('.fwin'); if (!w) return; const k = w.dataset.fw, g = S.pops[k]; if (!g) return;
    g.z = ++S.popZ; w.style.zIndex = g.z;
    const h = e.target.closest('[data-fwdrag]'); if (!h || e.target.closest('button')) return;
    e.preventDefault(); drag = { w, g, dx: e.clientX - w.offsetLeft, dy: e.clientY - w.offsetTop }; w.classList.add('moving');
  });
  document.addEventListener('mousemove', e => {
    if (!drag) return; const { w, g } = drag;
    g.x = Math.max(0, Math.min(innerWidth - 120, e.clientX - drag.dx)); g.y = Math.max(56, Math.min(innerHeight - 48, e.clientY - drag.dy));
    w.style.left = g.x + 'px'; w.style.top = g.y + 'px';
  });
  document.addEventListener('mouseup', () => {
    if (drag) { drag.w.classList.remove('moving'); drag = null; }
    $$('.fwin').forEach(w => { const g = S.pops[w.dataset.fw]; if (g) { g.w = w.offsetWidth; g.h = w.offsetHeight; } });
  });
})();

/* ===== mount the dock after every render ===== */
const _renderFW = render;
render = function () { _renderFW(); dkMount(); };
