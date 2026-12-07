/* ---------- Empty state: one pattern everywhere ----------
   1 illustration · 2 message · 3 what it does / why it exists (short, contextual) · 4 call to action
   emptyState({ icon, orbit: [icons], title, text, ctas: [{ label, icon, attrs, kind }], size: 'sm' | '' }) */
const ES_POS = [[-104, -58, 1], [-34, -86, .9], [70, -70, 1], [120, -18, .75], [-120, 30, .7], [92, 44, .85], [-58, 62, .8]];
function emptyState(o) {
  const orbit = (o.orbit || ['file', 'tasks', 'users', 'chart', 'lib', 'msg']).slice(0, ES_POS.length);
  const ill = `<div class="es-ill" aria-hidden="true"><span class="es-ring r1"></span><span class="es-ring r2"></span><span class="es-ring r3"></span>
    ${orbit.map((x, i) => { const [dx, dy, s] = ES_POS[i]; return `<span class="es-o" style="--x:${dx}px;--y:${dy}px;--s:${s};--d:${(i * .6).toFixed(1)}s">${ic(x, 's')}</span>`; }).join('')}
    <span class="es-core">${ic(o.icon || 'file', 'l')}</span></div>`;
  const ctas = (o.ctas || []).map(c => `<button type="button" class="btn ${c.kind === 'pri' ? 'es-pri' : ''} ${o.size === 'sm' ? 'sm' : ''}" ${c.attrs || ''}>${c.icon ? ic(c.icon, 's') : ''}${esc(c.label)}</button>`).join('');
  return `<div class="es ${o.size || ''}">${ill}<b class="es-t">${esc(o.title)}</b>${o.text ? `<p class="es-p">${esc(o.text)}</p>` : ''}${ctas ? `<div class="es-c">${ctas}</div>` : ''}</div>`;
}
const L3 = (en, ar) => isAr() ? ar : en;
/* generic CTA actions used by empty states */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-es]'); if (!b) return;
  const a = b.dataset.es;
  if (a === 'focus-cmt') { const q = $('#cmq'); q && q.focus(); return; }
  if (a === 'lib-clear') { S.lq = ''; S.lt = 'all'; render(); return; }
  if (a === 'rp-all') { S.rpq = ''; S.rpcat = 'all'; render(); return; }
});
/* prototype starts with no team comments (review "return" notes stay — they drive the returned state) */
TASKS.forEach(tk => { tk.comments = tk.comments.filter(c => c.kind === 'return'); });
