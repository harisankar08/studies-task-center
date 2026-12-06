/* Smart Report Builder — "Prepare report" → choose AI or manual → AI drafts the report section by section in Word,
   then hands the document to the officer to edit. Content comes from the report-view generators (report.js). */

const SB_TYPE = { ftr: 'FTR', rftr: 'FTR', civil: 'Civil', fmr: 'FMR', product: 'Product', safety: 'Safety', it: 'IT', ir: 'IR', econ: 'Econ.' };
const SB_SRC = { background: ['mci', 'sub'], products: ['mci', 'sub'], policy: ['lib'], submission: ['sub'], standards: ['sub', 'lib'], licenses: ['mci'], process: ['sub'], technology: ['sub'], team: ['sub'], supply: ['sub'], capacity: ['sub', 'dep'], capital: ['sub', 'lib'], risk: ['lib', 'sub'], implementation: ['sub'], comparison: ['lib'], recommendations: ['sub', 'mci', 'lib'], intro: ['sub'], site: ['mci', 'sub'], scope: ['sub'], ccd: ['sub', 'lib'], observations: ['sub'], recommendation: ['sub', 'lib'], year: ['sub'], sample: ['mci'], supply2: ['lib'], endusers: ['lib'], demand: ['lib', 'dep'], prices: ['lib'], success: ['sub'], analysis: ['lib'], slc: ['sub'], note: ['sub'], summary: ['sub', 'mci'], hazard: ['sub'], environment: ['sub'], energy: ['sub'], systems: ['sub', 'lib'], estimate: ['sub', 'lib'], itcost: ['sub', 'lib'], comments: ['sub'], market: ['lib', 'dep'], product: ['dep'], it: ['dep'], econ: ['lib'], risks: ['lib'] };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function sbSources(tk) {
  const c = CLIENTS[tk.client], deps = tk.deps.map(byId).filter(Boolean), lib = LIB.filter(x => x.sector === c.sector || x.type === SB_TYPE[tk.type]).slice(0, 3);
  return [
    { k: 'sub', ic: 'file', t: isAr() ? 'ملف العميل' : 'Client submission', d: (isAr() ? tk.docs.length + ' مستندات' : tk.docs.length + ' documents') + ' · feasibility study, capex quotations, land lease, site visit' },
    { k: 'mci', ic: 'link', t: 'Tamkeen+ · MCI · MIM', d: (isAr() ? 'التراخيص والملكية وطلب التمويل ' : 'Licences, ownership, CR and loan application ') + c.la },
    ...(deps.length ? [{ k: 'dep', ic: 'layers', t: isAr() ? 'تقرير مرتبط' : 'Linked report', d: deps.map(d => d.id + ' · ' + tyl(d.type)).join(', ') }] : []),
    { k: 'lib', ic: 'lib', t: isAr() ? 'المكتبة — تقارير معتمدة مشابهة' : 'Library · similar approved reports', d: lib.map(x => x.type + ' ' + x.year).join(' · ') || c.sector },
  ];
}
function sbSections(tk) {
  const x = { id: tk.id + '-SB', client: tk.client, by: tk.officer || S.me, type: SB_TYPE[tk.type] || 'Other', title: ttl(tk), year: '2026', approved: new Date().toISOString(), ver: 'v0.1' };
  return rvSections(rvModel(x)).filter(s => s[0] !== 'appendix');
}
function smartDoc(tk) {
  const secs = sbSections(tk), c = CLIENTS[tk.client];
  const d = document.createElement('div');
  d.innerHTML = `<div class="doc-t">${esc(TYPES[tk.type].en)}</div><div class="doc-s">${esc(c.en)} · ${esc(c.la)} · ${tk.id} · v0.1 · ${isAr() ? 'مسودة' : 'Draft'}</div>` +
    secs.map((s, i) => `<section class="sb-sec" data-sb="${i}" data-sid="${s[0]}"><h1>${i + 1}. ${esc(isAr() ? s[2] : s[1])}</h1><div class="ai-gen sb-c">${s[3]}</div></section>`).join('');
  d.querySelectorAll('.rcmt,button').forEach(n => n.remove());
  return d.innerHTML;
}

/* ---------- step 1: choose how to prepare ---------- */
function prepareModal(tk) {
  const src = sbSources(tk), n = sbSections(tk).length, kind = TYPES[tk.type].short;
  modal(`<div class="nt-h"><span class="nt-ic">${ic('file', 'l')}</span><div class="grow"><h3>${isAr() ? 'إعداد التقرير' : 'Prepare report'}</h3><p>${esc(tyl(tk.type))} · ${esc(cn(tk))}</p></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-b pr-b"><div class="eyebrow">${isAr() ? 'كيف تريد أن تبدأ؟' : 'How do you want to start?'}</div>
      <label class="pr-opt on"><input type="radio" name="pr" value="smart" checked><span class="pr-ic ai">${SPARK(22)}</span><span class="grow"><span class="row" style="gap:8px"><b>${isAr() ? 'منشئ التقارير الذكي' : 'Smart Report Builder'}</b><span class="pr-badge">${isAr() ? 'موصى به' : 'Recommended'}</span></span>
        <span class="pr-d">${isAr() ? `يكتب الذكاء الاصطناعي كل أقسام ${kind} (${n}) في Word قسماً بعد قسم من المصادر أدناه. تراجع وتعدّل كل شيء قبل الإرسال.` : `AI drafts all ${n} sections of the ${kind} in Word, one section at a time, from the sources below. You review and edit everything before you submit.`}</span>
        <span class="pr-meta">${ic('clock', 's')}${isAr() ? 'نحو 30 ثانية' : 'About 30 seconds'}<span>·</span>${ic('link', 's')}${isAr() ? 'كل رقم مرتبط بمصدره' : 'Every figure linked to its source'}</span></span>${ic('check', 's')}</label>
      <label class="pr-opt"><input type="radio" name="pr" value="manual"><span class="pr-ic">${ic('file')}</span><span class="grow"><b>${isAr() ? 'البدء يدوياً' : 'Start manually'}</b>
        <span class="pr-d">${isAr() ? 'افتح قالب التقرير في Word بأقسام فارغة. اطلب من المساعد المساعدة في أي قسم متى شئت.' : `Open the ${kind} template in Word with empty sections. Ask Copilot for help on any section, any time.`}</span></span>${ic('check', 's')}</label>
      <div class="pr-src" id="prsrc"><div class="eyebrow">${isAr() ? 'المصادر التي سيستخدمها المنشئ' : 'Sources the builder will use'}</div>${src.map(s => `<label class="pr-s"><input type="checkbox" checked value="${s.k}"><span class="pr-si">${ic(s.ic, 's')}</span><span class="grow"><b>${esc(s.t)}</b><small>${esc(s.d)}</small></span></label>`).join('')}</div></div>
    <div class="modal-f"><button class="btn lg" data-close>${esc(t('Cancel'))}</button><button class="btn pri lg" id="prok">${ic('wand')}${isAr() ? 'ابدأ البناء بالذكاء الاصطناعي' : 'Build with AI'}</button></div>`, 'nt');
  $$('[name=pr]').forEach(r => r.onchange = () => { $$('.pr-opt').forEach(o => o.classList.toggle('on', o.contains(r) ? r.checked : !r.checked)); const smart = r.value === 'smart' && r.checked || r.value === 'manual' && !r.checked; $('#prsrc').style.display = smart ? '' : 'none'; $('#prok').innerHTML = smart ? ic('wand') + (isAr() ? 'ابدأ البناء بالذكاء الاصطناعي' : 'Build with AI') : ic('file') + (isAr() ? 'فتح القالب في Word' : 'Open template in Word'); });
  $('#prok').onclick = () => { const mode = $('[name=pr]:checked').value, srcs = $$('#prsrc input:checked').map(i => i.value); closeModal(); startPrepare(tk, mode, srcs); };
}
function startPrepare(tk, mode, srcs) {
  tk.status = 'inprogress'; tk.version = 'v0.1'; tk.progress = 5;
  tk.activity.unshift({ at: nowISO(), by: S.me, text: mode === 'smart' ? 'Started the report with the Smart Report Builder' : 'Started the report from the blank template' });
  if (mode === 'smart') { S.docs[tk.id] = smartDoc(tk); S.smart = { id: tk.id, state: 'run', speed: 1, srcs: srcs || ['sub', 'mci', 'dep', 'lib'] }; S.wtab = 'ai'; }
  else { delete S.docs[tk.id]; S.smart = null; }
  go('word-' + tk.id);
}

/* ---------- step 2: the build ---------- */
const _wordAfter = wordAfter;
wordAfter = function (tk) { _wordAfter(tk); const sm = S.smart; if (sm && sm.id === tk.id && sm.state === 'run') smartRun(tk); else if (sm && sm.id === tk.id && sm.state === 'done' && !sm.ack) sbDoneHud(tk); };

function sbPlan(tk, titles, sids) {
  const src = sbSources(tk), S2 = Object.fromEntries(src.map(s => [s.k, s.t.split(' · ')[0].split(' — ')[0]]));
  return `<div class="panel-h"><b class="ai-text row" style="gap:6px">${SPARK(16)}${isAr() ? 'خطة البناء' : 'Build plan'}</b><span class="tiny muted" id="sbcount">0 / ${titles.length}</span></div>
    <div class="sb-plan"><ol>${titles.map((t, i) => `<li class="q" data-i="${i}"><span class="st"><i></i></span><span class="grow"><b>${esc(t)}</b><small>${(SB_SRC[sids[i]] || ['sub']).filter(k => S2[k]).map(k => S2[k]).join(' · ')}</small></span><em></em></li>`).join('')}</ol></div>`;
}
async function smartRun(tk) {
  const sm = S.smart; sm.state = 'running'; sm.t0 = Date.now(); sm.skip = false; sm.paused = false;
  const pg = $('#wpage'), cv = $('#wcv'), secs = $$('.sb-sec', pg); if (!pg || !secs.length) return;
  pg.setAttribute('contenteditable', 'false'); $('#ww').classList.add('sb-on');
  const titles = secs.map(s => s.querySelector('h1').textContent), sids = secs.map(s => s.dataset.sid);
  secs.forEach(s => s.classList.add('sb-wait'));
  const src = sbSources(tk).filter(s => sm.srcs.includes(s.k));
  cv.insertAdjacentHTML('afterbegin', `<div class="sb-hud" id="sbhud"><span class="sb-orb">${SPARK(20)}</span><div class="grow"><div class="sb-t"><b>${isAr() ? 'منشئ التقارير الذكي' : 'Smart Report Builder'}</b><span id="sbstep">${isAr() ? 'جارٍ تحليل المصادر…' : 'Reading the sources…'}</span></div><div class="sb-bar"><i id="sbbar"></i></div>
    <div class="sb-src">${src.map(s => `<span data-k="${s.k}">${ic(s.ic, 's')}${esc(s.t)}</span>`).join('')}</div></div>
    <div class="sb-ctl"><button data-sbc="speed" title="Speed">1×</button><button data-sbc="pause">${ic('pause', 's')}<span>${isAr() ? 'إيقاف' : 'Pause'}</span></button><button data-sbc="skip">${isAr() ? 'تخطَّ إلى النهاية' : 'Skip to end'}${ic('right', 's')}</button></div></div>`);
  const side = $('.w-side .panel'); if (side) side.innerHTML = sbPlan(tk, titles, sids);
  const navBtns = () => $$('#wnav [data-nav]'); navBtns().forEach((b, i) => i > 0 && b.classList.add('sb-dim'));
  const step = (i, st) => { const li = $(`.sb-plan li[data-i="${i}"]`); if (!li) return; li.className = st; if (st === 'done') li.querySelector('em').textContent = ((Date.now() - sm.ts) / 1000).toFixed(1) + 's'; if (st !== 'q') li.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  const srcOn = keys => $$('.sb-src span').forEach(s => s.classList.toggle('on', keys.includes(s.dataset.k)));
  const prog = i => { if (!$('#sbbar')) return; $('#sbbar').style.width = (i / secs.length * 100) + '%'; $('#sbcount') && ($('#sbcount').textContent = i + ' / ' + secs.length); };
  await sleep(700);
  for (let i = 0; i < secs.length; i++) {
    if (!document.body.contains(pg)) { sm.state = 'done'; return; }
    if (sm.skip) break;
    await sbHold(sm);
    const sec = secs[i], title = titles[i]; sm.ts = Date.now(); sm.cur = sec;
    step(i, 'read'); srcOn(SB_SRC[sids[i]] || ['sub']);
    $('#sbstep').innerHTML = `${isAr() ? 'قراءة المصادر لـ' : 'Reading sources for'} <b>${esc(title.replace(/^\d+\.\s*/, ''))}</b>`;
    const sk = document.createElement('div'); sk.className = 'sb-skel'; sk.innerHTML = `<div class="sb-sk-h"></div><div></div><div></div><div style="width:62%"></div>`; sec.before(sk);
    sbScroll(cv, sk); await sleep(650 / sm.speed); await sbHold(sm); if (!document.body.contains(pg)) { sm.state = 'done'; return; } sk.remove(); if (sm.skip) break;
    step(i, 'write'); $('#sbstep').innerHTML = `${isAr() ? 'كتابة' : 'Writing'} <b>${esc(title.replace(/^\d+\.\s*/, ''))}</b>`;
    sec.classList.remove('sb-wait'); sec.classList.add('sb-live'); const nb = navBtns()[i + 1]; nb && nb.classList.remove('sb-dim');
    await sbType(sec, sm, cv); if (!document.body.contains(pg)) { sm.state = 'done'; return; }
    sec.classList.remove('sb-live'); step(i, 'done'); prog(i + 1);
  }
  sbFinish(tk, secs);
}
async function sbHold(sm) { while (sm.paused && !sm.skip) await sleep(120); }
function sbScroll(cv, el) { const hud = $('#sbhud'), off = (hud ? hud.offsetHeight : 0) + 40, r = el.getBoundingClientRect(), c = cv.getBoundingClientRect(); if (r.bottom > c.bottom - 60 || r.top < c.top + off) cv.scrollTo({ top: cv.scrollTop + r.top - c.top - off, behavior: 'smooth' }); }
async function sbType(sec, sm, cv) {
  const h = sec.querySelector('h1'), body = sec.querySelector('.sb-c'), units = [];
  const BLOCK = 'tr,.rkv>div,.rprod,.rcardx,.rfive>div,.rdoc,svg.rchart,.rp-leg,.row.tiny,.rinfo,.rcond-h,.rsrc,.rtag';
  (function walk(n) { for (const ch of [...n.childNodes]) { if (ch.nodeType === 3) { if (ch.textContent.trim()) units.push({ t: 'x', n: ch, s: ch.textContent }); } else if (ch.nodeType === 1) { if (ch.matches(BLOCK)) units.push({ t: 'b', n: ch }); else if (ch.matches('table,thead,tbody,.rkv')) walk(ch); else walk(ch); } } })(body);
  units.forEach(u => { if (u.t === 'x') u.n.textContent = ''; else u.n.classList.add('sb-r0'); });
  sm.units = units; h.classList.add('sb-h');
  let last = 0;
  for (const u of units) {
    if (sm.skip) break; await sbHold(sm);
    if (u.t === 'b') { u.n.classList.add('sb-r1'); await sleep(55 / sm.speed); }
    else { const cps = 420 * sm.speed; let k = 0; while (k < u.s.length && !sm.skip) { await sleep(16); k = Math.min(u.s.length, k + Math.max(2, Math.round(cps * 0.016))); u.n.textContent = u.s.slice(0, k); } u.n.textContent = u.s; }
    if (Date.now() - last > 250) { const el = u.n.nodeType === 3 ? u.n.parentElement : u.n; el && sbScroll(cv, el); last = Date.now(); }
  }
  units.forEach(u => { if (u.t === 'x') u.n.textContent = u.s; else u.n.classList.add('sb-r1'); });
  await sleep(160 / sm.speed);
}
function sbFinish(tk, secs) {
  const sm = S.smart; if (!sm || sm.state === 'done') return;
  if (sm.units) sm.units.forEach(u => { if (u.t === 'x') u.n.textContent = u.s; else u.n.classList.add('sb-r1'); });
  $$('.sb-skel').forEach(n => n.remove());
  secs.forEach((s, i) => { s.classList.remove('sb-wait', 'sb-live'); const li = $(`.sb-plan li[data-i="${i}"]`); if (li && li.className !== 'done') { li.className = 'done'; } });
  $$('#wnav .sb-dim').forEach(b => b.classList.remove('sb-dim'));
  const pg = $('#wpage'); if (!pg) return;
  $$('.sb-r0,.sb-r1,.sb-h', pg).forEach(n => n.classList.remove('sb-r0', 'sb-r1', 'sb-h'));
  pg.setAttribute('contenteditable', String(canEditDoc(tk)));
  S.docs[tk.id] = pg.innerHTML;
  sm.state = 'done'; sm.secs = secs.length; sm.words = (pg.innerText.match(/\S+/g) || []).length; sm.secsTook = Math.round((Date.now() - sm.t0) / 1000);
  tk.progress = 70; tk.checklist.forEach((c, i) => { if (i < Math.ceil(tk.checklist.length * 0.66)) { c.done = true; c.ai = true; } });
  tk.activity.unshift({ at: nowISO(), by: S.me, text: `Smart Report Builder drafted ${secs.length} sections (${sm.words} words) — ready for the officer's review` });
  pg.dispatchEvent(new Event('input'));
  sbDoneHud(tk);
}
function sbDoneHud(tk) {
  const sm = S.smart, cv = $('#wcv'); if (!cv) return; $('#ww') && $('#ww').classList.remove('sb-on');
  $('#sbhud') && $('#sbhud').remove();
  cv.insertAdjacentHTML('afterbegin', `<div class="sb-hud done" id="sbhud"><span class="sb-orb ok">${ic('check')}</span><div class="grow"><div class="sb-t"><b>${isAr() ? 'المسودة جاهزة' : 'Draft ready'}</b><span>${sm.secs} ${isAr() ? 'قسماً' : 'sections'} · ${sm.words.toLocaleString('en-US')} ${isAr() ? 'كلمة' : 'words'} · ${sm.secsTook}s</span></div>
    <div class="tiny" style="color:var(--n700)">${isAr() ? 'النص المكتوب بالذكاء الاصطناعي مظلل بالبنفسجي. يمكنك تعديل أي شيء — كل التغييرات تحفظ تلقائياً في SharePoint.' : 'AI-written text is highlighted in purple. Edit anything — every change is saved to SharePoint automatically.'}</div></div>
    <div class="sb-ctl"><button data-sbc="validate">${SPARK(12)}${isAr() ? 'تحقق بالذكاء الاصطناعي' : 'Validate with AI'}</button><button data-sbc="edit" class="pri">${ic('file', 's')}${isAr() ? 'ابدأ المراجعة والتعديل' : 'Review & edit'}</button></div></div>`);
  refreshSide(tk);
  const side = $('.w-side .panel'); if (side && !$('.sb-sum', side)) side.insertAdjacentHTML('afterbegin', `<div class="sb-sum">${ic('ok', 's')}<span>${isAr() ? 'بُني بواسطة منشئ التقارير الذكي — اسأل المساعد لإعادة كتابة أي قسم.' : 'Built by the Smart Report Builder — ask Copilot to rewrite, shorten or source any section.'}</span></div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sbc]'); if (!b) return; const sm = S.smart, a = b.dataset.sbc, tk = byId(route().id); if (!sm || !tk) return;
  if (a === 'speed') { sm.speed = sm.speed === 1 ? 2 : sm.speed === 2 ? 4 : 1; b.textContent = sm.speed + '×'; }
  else if (a === 'pause') { sm.paused = !sm.paused; b.innerHTML = sm.paused ? ic('play', 's') + `<span>${isAr() ? 'متابعة' : 'Resume'}</span>` : ic('pause', 's') + `<span>${isAr() ? 'إيقاف' : 'Pause'}</span>`; $('#sbhud').classList.toggle('paused', sm.paused); }
  else if (a === 'skip') { sm.skip = true; sm.paused = false; }
  else if (a === 'edit') { sm.ack = true; $('#sbhud') && $('#sbhud').remove(); const pg = $('#wpage'), h = pg && pg.querySelector('.sb-sec h1'); if (h) { $('#wcv').scrollTo({ top: 0, behavior: 'smooth' }); const p = h.nextElementSibling && h.nextElementSibling.querySelector('p,dd,td'); p && placeCaret(p); } toast(isAr() ? 'المستند قابل للتعديل الآن' : 'The document is yours to edit'); }
  else if (a === 'validate') wAct(tk, 'validate');
});
