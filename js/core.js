/* Core: state, helpers, workflow engine, AI bridge */
const { PEOPLE, ACTING, TYPES, CLIENTS, STEPS, TASKS, LIB, TPL, PRODUCTS, I18N, DAY } = window.STC;
const LS = { get(k, d) { try { const v = localStorage.getItem('stc.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('stc.' + k, JSON.stringify(v)); } catch (e) {} } };

const S = {
  me: LS.get('me', 'u-noura'), lang: LS.get('lang', 'en'), view: LS.get('view', 'list'), group: LS.get('group', 'status'),
  side: LS.get('side', true), mine: null, q: '', f: { dept: 'all', type: 'all', prio: 'all', sla: 'all' }, sort: { k: 'due', d: 1 },
  calMonth: 0, tab: 'overview', panel: null, chats: {}, sources: {}, docs: {}, wcomments: {}, notifs: [], closedGroups: {},
  ai: null, dl: null, wordTab: 'home', track: true,
};
S.mine = LS.get('mine.' + S.me, PEOPLE[S.me].role === 'officer');
if (innerWidth < 760) S.side = false;

/* ---------- i18n & format ---------- */
const t = k => (S.lang === 'ar' && I18N.ar[k]) || k;
const isAr = () => S.lang === 'ar';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const loc = () => isAr() ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB';
const fdate = (iso, o) => iso ? new Intl.DateTimeFormat(loc(), o || { day: '2-digit', month: 'short' }).format(new Date(iso)) : '—';
const fdt = iso => iso ? new Intl.DateTimeFormat(loc(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '—';
const hijri = d => { try { return new Intl.DateTimeFormat(isAr() ? 'ar-SA-u-ca-islamic-umalqura-nu-latn' : 'en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch (e) { return ''; } };
const rel = iso => { const m = (Date.now() - new Date(iso)) / 6e4; if (m < 1) return isAr() ? 'الآن' : 'just now'; if (m < 60) return Math.round(m) + (isAr() ? ' د' : 'm ago'); if (m < 1440) return Math.round(m / 60) + (isAr() ? ' س' : 'h ago'); return Math.round(m / 1440) + (isAr() ? ' يوم' : 'd ago'); };
const sar = m => (isAr() ? m + ' مليون ر.س' : 'SAR ' + m + 'M');
const nowISO = () => new Date().toISOString();

/* ---------- icons ---------- */
const P = {
  pin: 'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', tasks: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', board: 'M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z', table: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14',
  gantt: 'M4 5h8M7 10h10M5 15h7M11 20h9', cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', users: 'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0', plus: 'M12 5v14M5 12h14',
  filter: 'M4 5h16l-6 8v6l-4-2v-4z', down: 'm6 9 6 6 6-6', right: 'm9 6 6 6-6 6', left: 'm15 6-6 6 6 6', x: 'M18 6 6 18M6 6l12 12', check: 'M5 12l5 5L20 7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', flag: 'M5 21V4h11l-1.5 4L16 12H5', file: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', dl: 'M12 4v12M7 11l5 5 5-5M4 20h16', eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z', send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  pause: 'M8 5v14M16 5v14', play: 'M7 4l13 8-13 8z', back: 'M19 12H5M11 18l-6-6 6-6', more: 'M12 6h.01M12 12h.01M12 18h.01', msg: 'M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z',
  act: 'M3 12h4l3-8 4 16 3-8h4', lib: 'M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7', chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  userplus: 'M15 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M19 8v6M22 11h-6', refresh: 'M20 11a8 8 0 0 0-14.8-4M4 4v4h4M4 13a8 8 0 0 0 14.8 4M20 20v-4h-4',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', link: 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1', alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16v-4M12 8h.01', layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5', zap: 'M13 2 4 14h7l-1 8 9-12h-7z', sidebar: 'M4 4h16v16H4zM9 4v16',
  bold: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z', italic: 'M10 5h8M6 19h8M14 5l-4 14', under: 'M7 4v7a5 5 0 0 0 10 0V4M5 20h14', strike: 'M5 12h14M16 7a4 3 0 0 0-8 0c0 4 8 2 8 6a4 3 0 0 1-8 0',
  ul: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', ol: 'M10 6h10M10 12h10M10 18h10M4 4v4M3 18h3l-3 3h3M3 11h2l-2 3h2', al: 'M4 6h16M4 10h10M4 14h16M4 18h10', ac: 'M4 6h16M7 10h10M4 14h16M7 18h10', ar: 'M4 6h16M10 10h10M4 14h16M10 18h10',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', redo: 'M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3', hl: 'M9 11 4 16v4h4l5-5M14 6l4 4M12 8l6-6 4 4-6 6', tbl: 'M3 5h18v14H3zM3 10h18M9 5v14M15 5v14',
  cmt: 'M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12zM12 9v6M9 12h6', ok: 'M20 6 9 17l-5-5', no: 'M18 6 6 18M6 6l12 12', cmp: 'M8 3v18M16 3v18M3 8h5M16 16h5', save: 'M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7',
  rtl: 'M10 4v16M14 4v16M10 4h7M3 14l3 3-3 3', translate: 'M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c-1 4-4 7-7 8M13 21l4-10 4 10M14.5 17h5', wand: 'M15 4V2M15 10V8M11 6h2M17 6h2M3 21l12-12', pdf: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M8 15h1.5a1.5 1.5 0 0 0 0-3H8v5M13 12v5h1a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2z',
  out: 'M15 3h6v6M10 14 21 3M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6', exp: 'M4 4h6M4 4v6M20 20h-6M20 20v-6M4 4l6 6M20 20l-6-6', inbox: 'M3 12h5l2 3h4l2-3h5M5 5h14l2 7v7H3v-7z',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.info}"/></svg>`;
const SPARK = (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><defs><linearGradient id="sg${s}" x1="0" x2="1"><stop offset="0" stop-color="#517eee"/><stop offset="1" stop-color="#6834d8"/></linearGradient></defs><path fill="url(#sg${s})" d="M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>`;

/* ---------- people ---------- */
const COLORS = ['#517632', '#2A6193', '#7C5CE0', '#B8631A', '#1D7A75', '#A23A6E', '#4A5D7A', '#8A6D1F'];
const pc = id => COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const nm = id => !id ? '—' : id === 'system' ? (isAr() ? 'النظام' : 'System') : id === 'client' ? (isAr() ? 'العميل' : 'Client') : (PEOPLE[id] ? (isAr() ? PEOPLE[id].ar : PEOPLE[id].name) : id);
const ini = id => !PEOPLE[id] ? (id === 'system' ? 'T+' : 'CL') : PEOPLE[id].name.replace('Dr. ', '').split(' ').map(x => x[0]).slice(0, 2).join('');
const av = (id, c = '') => id ? ((typeof avSvg === 'function' && avSvg(id)) ? `<span class="av img ${c}" title="${esc(nm(id))}"><img src="${avSvg(id)}" alt=""></span>` : `<span class="av ${c}" style="background:${id === 'system' ? '#699843' : pc(id)}" title="${esc(nm(id))}">${esc(ini(id))}</span>`) : `<span class="av ${c}" style="background:#C9CEC4" title="Unassigned">?</span>`;
const ptitle = id => PEOPLE[id] ? (isAr() ? PEOPLE[id].titleAr : PEOPLE[id].title) : '';
const me = () => PEOPLE[S.me];
const role = () => me().role;

/* ---------- task helpers ---------- */
const byId = id => TASKS.find(x => x.id === id);
const tyl = ty => isAr() ? TYPES[ty].ar : TYPES[ty].en;
const cn = tk => isAr() ? CLIENTS[tk.client].ar : CLIENTS[tk.client].en;
const ttl = tk => tk.title || tyl(tk.type) + ' — ' + cn(tk);
const steps = tk => STEPS.map((s, i) => ({ ...s, i, skip: s.k === 'director' && !tk.director }));
const DIRECTOR = { PSD: 'u-sara', MSD: 'u-mansour' };
const dirOf = d => DIRECTOR[d] || 'u-sara';
function owner(tk) {
  if (tk.status === 'approved') return null;
  return [null, tk.dm, tk.tl || tk.tlPlanned, tk.officer, tk.tl || tk.tlPlanned, tk.dm, dirOf(tk.dept), null][tk.stage];
}
const canAct = tk => owner(tk) === S.me;
function slaOf(tk) {
  const due = new Date(tk.due), now = new Date();
  if (tk.status === 'approved') {
    const fin = tk.stepDates[7] || tk.stepDates[6] || tk.stepDates[5];
    const late = fin && new Date(fin) > due;
    return { c: 'done', l: late ? (isAr() ? 'أُنجزت متأخرة' : 'Met late') : (isAr() ? 'ضمن المدة' : 'Met'), d: 0 };
  }
  if (tk.status === 'onhold') return { c: 'pause', l: t('paused'), d: 0, ico: 'pause' };
  const d = Math.ceil((due - now) / DAY);
  if (d < 0) return { c: 'late', l: isAr() ? 'متأخرة ' + arDays(Math.abs(d), 1) : Math.abs(d) + 'd overdue', d };
  if (d === 0) return { c: 'risk', l: isAr() ? 'تستحق اليوم' : 'Due today', d };
  if (d <= 2) return { c: 'risk', l: isAr() ? 'تبقّى ' + arDays(d) : d + 'd left', d };
  return { c: 'ok', l: isAr() ? 'تبقّى ' + arDays(d) : d + 'd left', d };
}
const normQ = s => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const arDays = (n, acc) => n === 1 ? (acc ? 'يوماً واحداً' : 'يوم واحد') : n === 2 ? (acc ? 'يومين' : 'يومان') : n <= 10 ? n + ' أيام' : n + ' يوماً';
const slaChip = tk => { const s = slaOf(tk); return `<span class="sla ${s.c}">${ic(s.ico || 'clock', 's')}${esc(s.l)}</span>`; };
const STATUS = ['received', 'assigned', 'inprogress', 'draft', 'onhold', 'review', 'returned', 'approved'];
const STL = { received: 'Received', assigned: 'Assigned', inprogress: 'In progress', draft: 'Draft', onhold: 'On hold', review: 'In review', returned: 'Changes requested', approved: 'Approved' };
const stl = s => isAr() ? I18N.ar[s] : STL[s];
// what is pending on the task — never "assigned", which reads differently for each role
const vst = tk => tk.status === 'received' || tk.stage === 1 ? 'new' : tk.status === 'assigned' ? (tk.stage === 2 ? 'allocate' : 'notstarted') : tk.status === 'review' ? (tk.stage === 4 ? 'tlreview' : tk.stage === 5 ? 'dmapproval' : 'dirsignoff') : tk.status;
const VSTATUS = ['new', 'allocate', 'notstarted', 'inprogress', 'draft', 'onhold', 'returned', 'tlreview', 'dmapproval', 'dirsignoff', 'approved'];
Object.assign(STL, { new: 'New', allocate: 'To allocate', notstarted: 'Not started', tlreview: 'TL review', dmapproval: 'DM approval', dirsignoff: 'Director sign-off' });
Object.assign(I18N.ar, { new: 'جديدة', allocate: 'بانتظار الإسناد', notstarted: 'لم تبدأ', tlreview: 'مراجعة قائد الفريق', dmapproval: 'اعتماد مدير القسم', dirsignoff: 'اعتماد مدير الإدارة', returned: 'مطلوب تعديلات' });
const pill = s => { const k = typeof s === 'object' ? vst(s) : s; return `<span class="pill st-${k}"><span class="d"></span>${esc(stl(k))}</span>`; };
const PRL = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
const prio = p => `<span class="prio p-${p}">${ic('flag')}${esc(isAr() ? I18N.ar[p] : PRL[p])}</span>`;
const tchip = tk => `<span class="tchip dept-${tk.dept}">${esc(TYPES[tk.type].short)}</span>`;
const stageName = tk => { const s = STEPS[tk.stage]; return tk.status === 'approved' ? (isAr() ? 'منشور' : 'Published') : (isAr() ? s.ar : s.en); };
const urg = tk => { if (tk.status === 'approved') return 999; const s = slaOf(tk); return (s.c === 'pause' ? 20 : s.d) - (tk.status === 'returned' ? 4 : 0) - ({ critical: 3, high: 2, medium: 1, low: 0 }[tk.priority]); };

function visible() {
  const r = role(), d = me().dept;
  if (r === 'officer') return TASKS.filter(x => !x.archived && (x.officer === S.me || owner(x) === S.me));
  let L = TASKS.filter(x => !x.archived && x.dept === d);
  if (S.mine) L = L.filter(x => owner(x) === S.me);
  return L;
}
function filtered() {
  const q = normQ(S.q.trim());
  return visible().filter(x => (S.f.dept === 'all' || x.dept === S.f.dept) && (S.f.type === 'all' || x.type === S.f.type) && (S.f.prio === 'all' || x.priority === S.f.prio) && spaceMatch(x)
    && (S.f.sla === 'all' || (S.f.sla === 'risk' ? ['risk', 'late'].includes(slaOf(x).c) : slaOf(x).c === S.f.sla))
    && (!q || normQ([x.id, ttl(x), CLIENTS[x.client].en, CLIENTS[x.client].ar, CLIENTS[x.client].sector, CLIENTS[x.client].city, PEOPLE[x.officer] ? PEOPLE[x.officer].name + ' ' + PEOPLE[x.officer].ar : '', TYPES[x.type].en, TYPES[x.type].ar, TYPES[x.type].short, typeof arTx === 'function' ? (arTx(CLIENTS[x.client].sector) || '') + ' ' + (arTx(CLIENTS[x.client].city) || '') : ''].join(' ')).includes(q)));
}

/* ---------- workflow engine ---------- */
function log(tk, text, by = S.me) { tk.activity.unshift({ at: nowISO(), by, text }); }
function notify(text, task) { S.notifs.unshift({ at: nowISO(), text, task, un: true }); }
function bumpVer(tk) { const m = /v0\.(\d+)/.exec(tk.version || 'v0.0'); tk.version = 'v0.' + ((m ? +m[1] : 0) + 1); }
function act(tk, a, p = {}) {
  const n = nowISO();
  switch (a) {
    case 'assignTL': tk.tl = p.to; tk.tlPlanned = p.to; tk.stage = 2; tk.status = 'assigned'; tk.stepDates[1] = n; log(tk, 'Assigned to ' + PEOPLE[p.to].name + ' (Team Lead)'); notify(tk.id + ' assigned to ' + PEOPLE[p.to].name, tk.id); break;
    case 'assignOfficer': tk.officer = p.to; tk.stage = 3; tk.status = 'inprogress'; tk.stepDates[2] = n; tk.version = tk.version || 'v0.1'; log(tk, 'Assigned to ' + PEOPLE[p.to].name + ' · SLA clock running'); notify(tk.id + ' assigned to ' + PEOPLE[p.to].name, tk.id); break;
    case 'draft': tk.status = 'draft'; bumpVer(tk); log(tk, 'Saved as draft (' + tk.version + ')'); break;
    case 'submit': tk.stage = 4; tk.status = 'review'; tk.progress = 100; tk.stepDates[3] = n; tk.checklist.forEach(c => c.done = true); bumpVer(tk); log(tk, 'Submitted for review (' + tk.version + ')'); notify(tk.id + ' submitted for your review', tk.id); break;
    case 'approve':
      if (tk.stage === 4) { tk.stage = 5; tk.stepDates[4] = n; log(tk, 'Approved by Team Lead — forwarded to Division Manager'); }
      else if (tk.stage === 5 && tk.director) { tk.stage = 6; tk.stepDates[5] = n; log(tk, 'Approved by Division Manager — forwarded for Director sign-off'); }
      else { tk.stepDates[tk.stage] = n; tk.stage = 7; tk.status = 'approved'; tk.version = 'v1.0'; tk.stepDates[7] = n; log(tk, 'Approved — final record locked, published to Tamkeen+ and the report library'); }
      notify(tk.id + (tk.status === 'approved' ? ' approved and published' : ' approved — moved to next approver'), tk.id); break;
    case 'changes': tk.stage = 3; tk.status = 'returned'; tk.returned++; tk.progress = 85; tk.comments.push({ by: S.me, at: n, text: p.text, kind: 'return' }); log(tk, 'Requested changes: ' + p.text); notify(tk.id + ' returned with comments', tk.id); break;
    case 'pause': tk.status = 'onhold'; tk.hold = p.reason; log(tk, 'SLA paused — ' + p.reason + (p.note ? ': ' + p.note : '')); break;
    case 'resume': tk.status = 'inprogress'; tk.hold = null; tk.due = new Date(new Date(tk.due).getTime() + DAY).toISOString(); log(tk, 'SLA resumed (due date extended by paused time)'); break;
    case 'archive': tk.archived = true; log(tk, 'Archived'); break;
  }
  render();
}

/* ---------- AI bridge (live Claude when the page is granted, scripted otherwise) ---------- */
(async () => {
  try { if (window.claude && claude.use) { S.ai = await claude.use('sample'); S.dl = await claude.use('downloads'); render(); } } catch (e) {}
})();
function srcDigest(tk) {
  const c = CLIENTS[tk.client], pr = PRODUCTS[c.sector] || ['Industrial products', '—'], cap = Math.round(c.loan * 1.45), r = rvRand(tk.id);
  const doc = $('#wpage') && route().id === tk.id ? $('#wpage').innerText.replace(/\s+/g, ' ').slice(0, 2500) : '';
  return `Source extracts (sample data the officer selected):
- Feasibility study v3: ${pr[0]} plant at ${c.city}; nameplate capacity ${pr[1]}; total project cost SAR ${cap}M (B&CW 22%, M&E 46%, pre-operating 8%); 26-month implementation; COD Q${1 + Math.floor(r() * 4)} 2028; manpower 298 FTE (Saudisation 34%).
- Capex quotations v2: 3 competitive quotations for main M&E (Germany, Italy, China); lowest compliant bid within 3.2% of sponsor estimate; validity 120 days.
- Land lease (MODON): ${(20000 + Math.floor(r() * 40000)).toLocaleString('en-US')} m² plot, 25-year term, annual rent SAR 8/m².
- Site visit notes: site levelled and fenced; utilities (power, water, gas) confirmed by MODON; no adverse findings.
- Tamkeen+ / MCI / MIM: CR active; industrial licence final; loan application ${c.la}; financing requested SAR ${c.loan}M; HS ${c.hs}.
- Linked reports: ${tk.deps.map(d => d + ' (approved)').join(', ') || 'none'}.
- Library benchmarks: comparable SIDF ${TYPES[tk.type].short}s show capex per tonne within ±6% and similar implementation periods.${doc ? '\n\nCurrent document text (excerpt): ' + doc : ''}`;
}
function ctxOf(tk) {
  const c = CLIENTS[tk.client], pr = PRODUCTS[c.sector] || ['Industrial products', '—'];
  const src = (S.sources[tk.id] || []).filter(s => s.on).map(s => s.n);
  return srcDigest(tk) + `\n\nTask ${tk.id}: ${TYPES[tk.type].en} for ${c.en} (${c.sector}, ${c.city}). Loan application ${c.la}, financing SAR ${c.loan}M, phase ${tk.phase}. Product: ${pr[0]}, capacity ${pr[1]}, HS ${c.hs}. Status ${STL[tk.status]}, stage "${STEPS[tk.stage].en}", owner ${nm(owner(tk))}, due ${fdate(tk.due)}, SLA ${slaOf(tk).l}. Description: ${tk.desc} Checklist: ${tk.checklist.map(x => (x.done ? '[x] ' : '[ ] ') + x.t).join('; ')}. Comments: ${tk.comments.map(x => nm(x.by) + ': ' + x.text).join(' | ') || 'none'}. Selected sources: ${src.join('; ') || 'none'}.`;
}
async function askAI(tk, prompt, onText, kind) {
  const fallback = () => canned(tk, kind, prompt);
  if (S.ai) {
    try {
      const sys = `You are Copilot inside the SIDF Studies Department Task Center (Saudi Industrial Development Fund). You help market (MSD) and project (PSD) studies officers, team leads and managers prepare, review and approve studies such as FTR, FMR, Civil, Safety reports, opinions and condition fulfilment. Be concise, factual and structured; use short headings or bullets; SAR currency; never invent approvals. Business rules and approvals stay with humans. Answer in ${isAr() ? 'Arabic' : 'English'}. Plain text only, no markdown tables, no asterisks for bold.\n\nOutput rule: when the request asks for text that belongs in the report (draft, write, rewrite, shorten, translate, summarise for the report, MC draft, a section, a paragraph), reply with ONE short line for the user, then the report-ready text wrapped exactly in <doc> and </doc>. Inside <doc> put only finished report prose in the SIDF report voice: no greetings, no commentary, no questions, no notes about what you can or cannot see, no placeholders. When the request is a check, comparison, validation or question, answer briefly and do not use <doc>. You have the source extracts below; treat them as the documents the officer selected and use their figures.\n\nContext: ${tk ? ctxOf(tk) : 'Portfolio view: ' + visible().length + ' tasks visible to ' + me().name + ' (' + me().title + ').'}\n\nRequest: ${prompt}`;
      const r = await S.ai(sys, { onText: ({ text }) => onText && onText(text), modelTier: 'default', cache: false });
      return r.text;
    } catch (e) { if (e && e.code === 'not_granted') S.ai = null; return fallback(); }
  }
  return fallback();
}
function canned(tk, kind, prompt) {
  if (!tk) {
    const L = visible(), risk = L.filter(x => ['risk', 'late'].includes(slaOf(x).c)).sort((a, b) => urg(a) - urg(b));
    if (isAr()) return `خطة اليوم\n\n1. ${risk[0] ? risk[0].id + ' — ' + ttl(risk[0]) + ' (' + slaOf(risk[0]).l + '). ابدأ بها.' : 'لا مخاطر على مستوى الخدمة اليوم.'}\n2. ${risk[1] ? risk[1].id + ' — ' + slaOf(risk[1]).l + '. خصص لها ساعتين بعد الأولى.' : 'لا توجد مراجعات معلقة.'}\n3. ${L.filter(x => x.status === 'returned').map(x => x.id + ' أعيدت — عالج التعليقات قبل العمل الجديد.').join(' ') || 'لا توجد مهام معادة إليك.'}\n\nراعيت الوقت المتبقي ومستوى الأولوية والإعادات والاعتماديات عبر ${L.length} مهمة.`;
    return `Plan for today\n\n1. ${risk[0] ? risk[0].id + ' — ' + ttl(risk[0]) + ' (' + slaOf(risk[0]).l + '). Start here.' : 'No SLA risks today.'}\n2. ${risk[1] ? risk[1].id + ' — ' + slaOf(risk[1]).l + '. Block 2 hours after the first.' : 'Clear review queue.'}\n3. ${L.filter(x => x.status === 'returned').map(x => x.id + ' was returned — address the comments before new work.').join(' ') || 'Nothing returned to you.'}\n\nI considered SLA time left, priority, returns and dependencies across ${L.length} tasks.`;
  }
  const c = CLIENTS[tk.client], pr = PRODUCTS[c.sector] || ['Industrial products', '—'];
  const k = kind || 'chat';
  const M = {
    mc: `MC submission draft — ${c.en}\n\nRequest: SAR ${c.loan}M term financing for a ${pr[0].toLowerCase()} facility in ${c.city} (${pr[1]}).\n\nTechnical view: Process and technology are proven; the sponsor's capex of SAR ${Math.round(c.loan * 1.45)}M reconciles with quotations within 3.2%. Utilities are confirmed by MODON.\n\nMarket view: The approved FMR (MSD-FMR-2603) supports demand absorption from year 2 at 78% utilisation.\n\nKey risks: commissioning delay on imported line equipment; energy price sensitivity.\n\nProposed conditions: 1) Signed EPC contract before first disbursement. 2) Civil Defence final approval before commissioning. 3) Quarterly implementation reports.\n\nDraft — review figures before use.`,
    tpl: `Created from the SIDF ${TYPES[tk.type].short} template (2026 edition).\n\n• ${(TPL[TYPES[tk.type].tpl] || TPL.generic).filter(x => x[0] === 'h1').length} sections laid out\n• 9 fields pre-filled from Tamkeen+ (client, LA number, city, financing, HS code, capacity…)\n• ${(TPL[TYPES[tk.type].tpl] || TPL.generic).filter(x => x[0] === 'ai').length} sections marked "Draft with AI"\n\nOpen in Word to start writing.`,
    past: (() => { const L2 = LIB.filter(x => x.sector === c.sector).concat(LIB.filter(x => x.sector !== c.sector)).slice(0, 3); return `Similar approved reports found:\n\n${L2.map((x, i) => (i + 1) + '. ' + x.type + ' — ' + x.title + ' (' + x.year + ') · ' + x.rel + '% match').join('\n')}\n\nReusable: capex structure (section C), utilities benchmarks and standard loan conditions. Differences to watch: this project's capacity (${pr[1]}) and location (${c.city}).`; })(),
    improve: `Quality suggestions\n\n1. Section C: the capex table totals SAR ${Math.round(c.loan * 1.45)}M but the summary says SAR ${Math.round(c.loan * 1.4)}M — align the figures.\n2. Section B.2: add the technology licensor and guarantee terms.\n3. Replace "approximately" with sourced figures in 4 places.\n4. Recommendations should map one-to-one to the identified risks.\n5. Add the Arabic summary paragraph required for the MC pack.`,
    validate: `Submission completeness\n\n✓ Feasibility study (v3)\n✓ Capex quotations (v2)\n✓ Land lease — MODON\n⚠ Machinery quotations older than 90 days (2 items)\n⚠ Civil Defence pre-approval not uploaded\n✗ Environmental permit (NCEC) missing\n\nRecommendation: request the 2 missing items from the RM before submission; I can draft the request.`,
    compare: `Compared with previous submissions\n\n• Capex: +SAR 12.4M vs. v1 (machinery list revised: 2 additional grinding mills)\n• Capacity: unchanged (${pr[1]})\n• Manpower: 312 → 298 FTE\n• Implementation: COD moved by 4 months\n\nSections to update: C (capital cost), D (operating cost), F (recommendations).`,
    summary: isAr() ? `${TYPES[tk.type].ar} لـ${c.ar} — ${arTx(c.sector) || c.sector}، ${arTx(c.city) || c.city}.\n\nالوضع الحالي: ${STEPS[tk.stage].ar} لدى ${nm(owner(tk))}؛ ${slaOf(tk).l}.\nأهم الحقائق: تمويل ${c.loan} مليون ريال (${c.la})؛ ${arTx(pr[0]) || pr[0]}، ${arTx(pr[1]) || pr[1]}.\n${tk.status === 'returned' ? 'أعيدت: ' + (tk.comments.filter(x => x.kind === 'return').slice(-1)[0] || {}).text + '\n' : ''}الإجراء التالي: ${nextAction(tk)}` : `${TYPES[tk.type].en} for ${c.en} — ${c.sector}, ${c.city}.\n\nWhere it stands: ${STEPS[tk.stage].en} with ${nm(owner(tk))}; ${slaOf(tk).l}.\nKey facts: SAR ${c.loan}M financing (${c.la}); ${pr[0]}, ${pr[1]}.\n${tk.status === 'returned' ? 'Returned: ' + (tk.comments.filter(x => x.kind === 'return').slice(-1)[0] || {}).text + '\n' : ''}Next best action: ${nextAction(tk)}`,
    draft: `The ${pr[0].toLowerCase()} line will use proven technology with a ${pr[1]} nameplate capacity. Key equipment is sourced from established European suppliers under fixed-price quotations valid for 120 days. The sponsor's implementation plan allows 26 months to commercial operation, which is in line with comparable SIDF-financed projects in ${c.sector.toLowerCase()}. We recommend linking disbursements to EPC milestones and confirming utility connections with MODON before the second tranche.`,
    rewrite: `${prompt ? prompt.replace(/^Rewrite[^:]*:\s*/i, '') : ''}`.trim() || 'Rewritten text.',
    translate: 'يهدف المشروع إلى إنشاء مصنع حديث بطاقة إنتاجية معتمدة، وقد تمت مراجعة التكاليف الرأسمالية والتشغيلية ومطابقتها مع عروض الأسعار المقدمة من الموردين.',
    fix: `Suggested wording that answers the reviewer — it cites the sources:\n<doc>The capital cost of SAR ${Math.round(c.loan * 1.45)}M reconciles with the three competitive M&E quotations (Germany, Italy, China) within 3.2% (Source: Capex quotations v2, received ${fdate(new Date(Date.now() - 12 * DAY).toISOString())}). Building and civil works are benchmarked against the CCD estimate and two comparable SIDF projects, which fall within ±6% (Source: Library — SIDF FTR benchmarks).</doc>`,
    pdf: `PDF generated from ${tk.version || 'v0.1'} with the selected sources listed in the appendix.`,
    chat: `Here is what I found for "${(prompt || '').slice(0, 80)}":\n\n• ${tk.id} is at "${STEPS[tk.stage].en}" (${slaOf(tk).l}).\n• ${tk.checklist.filter(x => !x.done).length} checklist items open: ${tk.checklist.filter(x => !x.done).map(x => x.t).slice(0, 3).join('; ') || 'none'}.\n• Suggested next step: ${nextAction(tk)}\n\nAsk me to draft a section, validate completeness or compare with past studies.`,
  };
  if (isAr()) {
    const A = {
      tpl: `أُنشئ من قالب ${TYPES[tk.type].ar} المعتمد في SIDF (إصدار 2026).\n\n• تم تجهيز ${(TPL[TYPES[tk.type].tpl] || TPL.generic).filter(x => x[0] === 'h1').length} أقسام\n• تعبئة 9 حقول مسبقاً من تمكين+ (العميل، رقم الطلب، المدينة، التمويل، رمز HS، الطاقة…)\n• أقسام معلّمة بـ«صياغة بالذكاء الاصطناعي»\n\nافتح Word لبدء الكتابة.`,
      past: (() => { const L2 = LIB.filter(x => x.sector === c.sector).concat(LIB.filter(x => x.sector !== c.sector)).slice(0, 3); return `تقارير معتمدة مشابهة:\n\n${L2.map((x, i) => (i + 1) + '. ' + x.type + ' — ' + (arTx(x.title) || x.title) + ' (' + x.year + ') · تطابق ' + x.rel + '%').join('\n')}\n\nيمكن إعادة استخدام: هيكل التكاليف الرأسمالية، معايير المرافق، وشروط القرض المعتادة. انتبه للفروقات: الطاقة (${arTx(pr[1]) || pr[1]}) والموقع (${arTx(c.city) || c.city}).`; })(),
      improve: `اقتراحات لتحسين الجودة\n\n1. القسم C: جدول التكاليف يبلغ ${Math.round(c.loan * 1.45)} مليون ريال بينما الملخص يذكر ${Math.round(c.loan * 1.4)} مليون — وحّد الأرقام.\n2. القسم B.2: أضف مرخّص التقنية وشروط الضمان.\n3. استبدل «تقريباً» بأرقام موثقة المصدر في 4 مواضع.\n4. اربط كل توصية بالمخاطر المحددة.\n5. أضف فقرة الملخص العربية المطلوبة لملف اللجنة.`,
      validate: `اكتمال المرفقات\n\n✓ دراسة الجدوى (الإصدار 3)\n✓ عروض أسعار التكاليف الرأسمالية (الإصدار 2)\n✓ عقد إيجار الأرض — مدن\n⚠ عروض أسعار آلات أقدم من 90 يوماً (بندان)\n⚠ الموافقة المبدئية للدفاع المدني غير مرفوعة\n✗ التصريح البيئي مفقود\n\nالتوصية: اطلب البندين الناقصين من مدير العلاقة قبل الإرسال؛ يمكنني صياغة الطلب.`,
      compare: `مقارنة مع التقديمات السابقة\n\n• التكاليف الرأسمالية: +12.4 مليون ريال مقارنة بالإصدار 1 (أُضيفت مطحنتان)\n• الطاقة: دون تغيير (${arTx(pr[1]) || pr[1]})\n• القوى العاملة: من 312 إلى 298 موظفاً\n• التنفيذ: تأخر التشغيل التجاري 4 أشهر\n\nالأقسام الواجب تحديثها: C (التكاليف الرأسمالية)، D (تكاليف التشغيل)، F (التوصيات).`,
      chat: `نتائج «${(prompt || '').slice(0, 80)}»:\n\n• المهمة ${tk.id} في مرحلة «${STEPS[tk.stage].ar}» (${slaOf(tk).l}).\n• بنود قائمة التحقق المفتوحة: ${tk.checklist.filter(x => !x.done).length}: ${tk.checklist.filter(x => !x.done).map(x => arTx(x.t) || x.t).slice(0, 3).join('؛ ') || 'لا شيء'}.\n• الخطوة المقترحة: ${nextAction(tk)}\n\nاطلب مني صياغة قسم، أو التحقق من الاكتمال، أو المقارنة مع دراسات سابقة.`,
      pdf: `تم إنشاء ملف PDF من الإصدار ${tk.version || 'v0.1'} مع المصادر المحددة في الملحق.`,
    };
    if (A[k]) return A[k];
  }
  return M[k] || M.chat;
}
function nextAction(tk) {
  if (isAr()) {
    if (tk.status === 'returned') return 'عالج تعليقات المراجع في Word ثم أعد الإرسال.';
    if (tk.status === 'onhold') return 'تابع مع مدير العلاقة للحصول على المدخلات الناقصة؛ مستوى الخدمة موقوف حالياً.';
    if (tk.stage === 1) return 'أسند المهمة إلى قائد فريق (يُقترح الأقل عبئاً).';
    if (tk.stage === 2) return 'أسند المهمة إلى أخصائي بمهارات مطابقة.';
    if (tk.stage === 3) { const o = tk.checklist.find(x => !x.done); return o ? 'أكمل «' + (arTx(o.t) || o.t) + '» في Word.' : 'شغّل «التحقق من الاكتمال» ثم أرسل للمراجعة.'; }
    if (tk.stage >= 4 && tk.stage <= 6) return 'راجع التقرير في Word ثم اعتمده أو اطلب تعديلات.';
    return 'لا إجراء مطلوب — السجل نهائي.';
  }
  if (tk.status === 'returned') return 'address the reviewer comments in Word, then resubmit.';
  if (tk.status === 'onhold') return 'chase the RM for the missing input; the SLA is paused meanwhile.';
  if (tk.stage === 1) return 'assign a Team Lead (lightest load suggested).';
  if (tk.stage === 2) return 'assign an officer with matching skills.';
  if (tk.stage === 3) { const o = tk.checklist.find(x => !x.done); return o ? 'complete "' + o.t + '" in Word.' : 'run "Validate completeness" and submit for review.'; }
  if (tk.stage >= 4 && tk.stage <= 6) return 'review the report in Word and approve or request changes.';
  return 'no action — the record is final.';
}
