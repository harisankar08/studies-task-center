/* ---------- Library → approved report opened as a Word document (view only) ----------
   Same frame as the Prepare screen (title bar, tabs, ribbon, navigation pane, page, side panel, status bar),
   but every tab is disabled and the ribbon holds a single Download action. */
const LW_TY = { FTR: 'ftr', FMR: 'fmr', Product: 'product', Civil: 'civil', Safety: 'safety', IR: 'ir', 'Econ.': 'econ', IT: 'it' };
function lwTask(x) {
  const ty = LW_TY[x.type] || 'ftr', c = CLIENTS[x.client];
  return { id: x.id, type: ty, dept: TYPES[ty].dept === 'MSD' ? 'MSD' : 'PSD', client: x.client, title: x.title, status: 'approved', stage: 7, progress: 100, phase: 'Appraisal', origin: 'Tamkeen+ · ' + c.la, version: x.ver, officer: x.by, returned: 0, comments: [], activity: [], docs: [], checklist: [], stepDates: [x.approved, x.approved, x.approved, x.approved, x.approved, x.approved, x.approved, x.approved], received: x.approved, due: x.approved };
}
function lwDoc(x) {
  const tk = lwTask(x), dm = tk.dept === 'MSD' ? 'u-huda' : 'u-ahmed', d = document.createElement('div');
  const had = S.docs[tk.id]; delete S.docs[tk.id]; d.innerHTML = docHTML(tk); if (had) S.docs[tk.id] = had;
  d.querySelectorAll('del, .ai-slot, .mark-c button, [data-draft], [data-write]').forEach(n => n.remove());
  d.querySelectorAll('ins, .mark-c').forEach(n => n.replaceWith(...n.childNodes));
  d.querySelectorAll('[contenteditable]').forEach(n => n.removeAttribute('contenteditable'));
  const ctl = `<table class="lw-ctl"><tbody><tr><th>Document</th><td>${esc(x.title)}</td><th>Version</th><td>${esc(x.ver)} · Final</td></tr><tr><th>Client</th><td>${esc(CLIENTS[x.client].en)}</td><th>Loan application</th><td>${esc(CLIENTS[x.client].la)}</td></tr><tr><th>Prepared by</th><td>${esc(PEOPLE[x.by] ? PEOPLE[x.by].name : '—')}</td><th>Approved by</th><td>${esc(PEOPLE[dm].name)} · ${new Date(x.approved).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td></tr></tbody></table>`;
  return ctl + d.innerHTML;
}
function lwPage(id) {
  const x = LIB.find(r => r.id === id); if (!x) return '';
  const fn = x.type.replace(/\W/g, '') + '_' + CLIENTS[x.client].en.split(' ')[0] + '_' + x.ver + '.docx';
  const tabs = ['File', 'Home', 'Insert', 'Draw', 'Design', 'Layout', 'References', 'Mailings', 'Review', 'View', 'Help', 'Copilot'];
  const dm = (LW_TY[x.type] && TYPES[LW_TY[x.type]].dept === 'MSD') ? 'u-huda' : 'u-ahmed';
  const row = (k, v) => `<div class="lw-kv"><span>${esc(k)}</span><b>${v}</b></div>`;
  return `<div class="ww wmode-view lw" id="ww"><div class="w-title"><button class="wb" data-lwback title="${esc(L3('Back to Library', 'العودة للمكتبة'))}">${ic('back')}<span>${esc(L3('Back to Library', 'العودة للمكتبة'))}</span></button><span class="w-sep"></span><span class="wlogo">W</span><span class="fnb lw-fn"><span class="fn">${esc(fn)}</span><span class="sv">${ic('lock', 's')} ${esc(L3('Read-only · Approved', 'للقراءة فقط · معتمد'))}</span></span>
    <span class="grow"></span><label class="w-search">${ic('search', 's')}<input id="lwsearch" placeholder="${esc(L3('Find in document', 'بحث في المستند'))}"></label><span class="grow"></span>
    <span class="avs">${av(x.by, 'sm')}${av(dm, 'sm')}</span><span class="wb lw-mode">${ic('eye', 's')}${esc(L3('Viewing', 'عرض'))}</span></div>
    <div class="w-tabs">${tabs.map(t0 => `<button disabled aria-disabled="true" class="${t0 === 'View' ? 'on' : ''}">${esc(t0)}</button>`).join('')}</div>
    <div class="ribbon lw-rib"><div class="rg"><div class="rr"><button class="rb big" data-lwdl="docx">${ic('dl')}${esc(L3('Download', 'تنزيل'))}</button></div><div class="rt">${esc(L3('Download', 'تنزيل'))}</div></div><span class="lw-note">${ic('lock', 's')}${esc(L3('This report is approved and final. Editing is turned off.', 'هذا التقرير معتمد ونهائي. التحرير غير متاح.'))}</span></div>
    <div class="w-body"><nav class="w-nav" id="wnav"></nav>
      <div class="w-canvas" id="wcv"><article class="wpage" id="wpage" dir="ltr">${lwDoc(x)}</article></div>
      <aside class="w-side"><div class="panel" style="width:auto;height:100%">${panelHead(L3('Report details', 'تفاصيل التقرير'))}<div class="panel-b lw-side">
        ${row(L3('Type', 'النوع'), `<span class="tchip dept-${TYPES[LW_TY[x.type] || 'ftr'].dept === 'MSD' ? 'MSD' : 'PSD'}">${esc(x.type)}</span> ${esc(RV_EN[x.type] || x.type)}`)}
        ${row(L3('Client', 'العميل'), esc(cn({ client: x.client })))}${row(L3('Sector', 'القطاع'), esc(x.sector))}${row(L3('Loan application', 'طلب التمويل'), esc(CLIENTS[x.client].la))}
        ${row(L3('Prepared by', 'أعدّه'), av(x.by, 'sm') + ' ' + esc(nm(x.by)))}${row(L3('Approved by', 'اعتمده'), av(dm, 'sm') + ' ' + esc(nm(dm)))}${row(L3('Approved on', 'تاريخ الاعتماد'), fdate(x.approved, { day: '2-digit', month: 'short', year: 'numeric' }))}${row(L3('Version', 'الإصدار'), esc(x.ver) + ' · ' + esc(L3('Final', 'نهائي')))}
        <div class="lw-ai"><div class="row" style="gap:6px">${SPARK(14)}<b class="ai-text">Copilot</b></div><button class="btn sm ai" data-rvai="${x.id}">${SPARK(12)}${esc(L3('Summarise this report', 'لخّص هذا التقرير'))}</button><button class="btn sm" data-rvuse="${x.id}">${ic('layers', 's')}${esc(L3('Use as a source', 'استخدم كمصدر'))}</button></div></div></div></aside></div>
    <div class="w-status"><span id="wpg">Page 1</span><span id="wwc">0 words</span><span>English (Saudi Arabia)</span><span class="sp"></span><span>${ic('lock', 's')} ${esc(L3('Read-only', 'للقراءة فقط'))} · SharePoint · SIDF Studies / Library / ${esc(x.id)}</span></div></div>`;
}
function lwAfter() {
  const pg = $('#wpage'); if (!pg || !$('.ww.lw')) return;
  $('#wnav').innerHTML = `<h4>${isAr() ? 'التنقل' : 'Navigation'}</h4>` + $$('h1,h2', pg).map((h, i) => `<button class="${h.tagName.toLowerCase()}" data-lwnav="${i}">${esc(h.textContent)}</button>`).join('');
  $('#wwc').textContent = (pg.innerText.match(/\S+/g) || []).length + ' words'; $('#wpg').textContent = 'Page 1 of ' + Math.max(1, Math.ceil(pg.scrollHeight / 1123));
  $('#wnav').addEventListener('click', e => { const b = e.target.closest('[data-lwnav]'); if (b) { $$('h1,h2', pg)[+b.dataset.lwnav].scrollIntoView({ behavior: 'smooth', block: 'start' }); $$('#wnav button').forEach(x => x.classList.toggle('on', x === b)); } });
  const q = $('#lwsearch'); q.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const v = q.value.trim(); if (!v) return; if (window.find && !window.find(v)) toast(L3('No matches', 'لا نتائج'), 'info'); });
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-lwback],[data-lwdl]'); if (!b) return;
  if (b.dataset.lwback != null) { go('library'); return; }
  const id = route().id, x = LIB.find(r => r.id === id); if (!x) return;
  try { await loadScript('https://cdn.jsdelivr.net/npm/html-docx-js@0.3.1/dist/html-docx.js'); } catch (er) { toast(L3('Could not load the Word generator', 'تعذّر تحميل مولّد Word'), 'alert'); return; }
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:11pt}h1{font-size:18pt}h2{font-size:14pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:4px 6px;font-size:10pt}th{background:#f2f2f2;text-align:left}</style></head><body>${$('#wpage').innerHTML}</body></html>`;
  await saveFile((x.type + '_' + x.title).replace(/[^\w]+/g, '_').slice(0, 60) + '_' + x.ver + '.docx', window.htmlDocx.asBlob(html));
  toast(L3('Download started', 'بدأ التنزيل'), 'check');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.ww.lw') && !$('.scrim') && !$('.pop')) go('library'); });
