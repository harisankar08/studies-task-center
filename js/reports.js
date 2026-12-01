/* Reports — operational reporting for the Task Center, modelled on the Munafasat Reports module:
   a catalogue grouped by audience, and a report page with filters, KPI tiles, charts, a grouped table and CSV export.
   Data = 12 months of generated history + the live tasks. Scoped by role (officer → own, TL/DM → department, Director → all). */

const RP_STAGES = [['Triage', 'الفرز'], ['Assign officer', 'إسناد الأخصائي'], ['Prepare report', 'إعداد التقرير'], ['TL review', 'مراجعة القائد'], ['DM approval', 'اعتماد المدير'], ['Director sign-off', 'اعتماد المديرة']];
const RP_PAUSE = ['Client information', 'Dependent report', 'Site visit', 'RM clarification'];
const RP_GROUPS = {
  A: { en: 'Executive & performance', ar: 'التقارير التنفيذية والأداء', who: 'Director, Division Managers', whoAr: 'المديرة، مدراء الأقسام', color: '#2A6193', soft: '#EEF4FB', tag: ['Executive', 'تنفيذي'] },
  B: { en: 'Workload & productivity', ar: 'عبء العمل والإنتاجية', who: 'Team Leads, Division Managers', whoAr: 'قادة الفرق، مدراء الأقسام', color: '#517632', soft: '#EEF5E8' },
  C: { en: 'Workflow & approvals', ar: 'سير العمل والاعتمادات', who: 'Division Managers, Process owners', whoAr: 'مدراء الأقسام، ملاك العملية', color: '#B25B00', soft: '#FFF3E6', tag: ['Bottleneck finder', 'كاشف الاختناقات'] },
  D: { en: 'Report output & quality', ar: 'مخرجات التقارير وجودتها', who: 'Team Leads, Quality reviewers', whoAr: 'قادة الفرق، مراجعو الجودة', color: '#6A47D6', soft: '#F1EEFB' },
  E: { en: 'Clients & portfolio', ar: 'العملاء والمحفظة', who: 'Director, Credit & Relationship Managers', whoAr: 'المديرة، الائتمان ومدراء العلاقات', color: '#0E7A7A', soft: '#E6F4F4' },
};

/* ---------- data ---------- */
let RP_DATA = null;
function rpData() {
  if (RP_DATA) return RP_DATA;
  let h = 7; const r = () => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x9e3779b9 | 0; h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const tw = [['ftr', 14], ['rftr', 6], ['civil', 9], ['safety', 6], ['ir', 7], ['prescreen', 8], ['fmr', 9], ['product', 10], ['it', 5], ['econ', 4], ['opinion', 12], ['condition', 8]], tot = tw.reduce((a, b) => a + b[1], 0);
  const pick = () => { let x = r() * tot; for (const t of tw) { if ((x -= t[1]) < 0) return t[0]; } return 'ftr'; };
  const offs = d => Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'officer' && PEOPLE[id].dept === d), now = Date.now(), out = [];
  for (let i = 0; i < 260; i++) {
    const type = pick(), T = TYPES[type], dept = T.dept === 'ANY' ? (r() < .55 ? 'PSD' : 'MSD') : T.dept, os = offs(dept), officer = os[Math.floor(r() * os.length)];
    const created = now - (3 + r() * 362) * DAY, returns = r() < .7 ? 0 : r() < .75 ? 1 : 2, director = !!T.director;
    const raw = [.3 + r() * .9, .3 + r() * 1.2, 4 + r() * 4 + returns * 1.5, .8 + r() * 1.6 * (1 + returns * .4), .5 + r() * 1.2, director ? .5 + r() * 1 : 0], tgt = T.sla * (.5 + r() * .42 + returns * .1 + (r() < .05 ? .45 : 0)), rs = raw.reduce((a, b) => a + b, 0);
    const sd = raw.map(v => +(v / rs * tgt).toFixed(1));
    const paused = r() < .16 ? Math.round(2 + r() * 7) : 0, cycle = +sd.reduce((a, b) => a + b, 0).toFixed(1), end = created + (cycle + paused) * DAY, done = end < now;
    const ci = Math.floor(r() * CLIENTS.length);
    let stage = 6, status = 'approved';
    if (!done) { let el = (now - created) / DAY - paused, s = 0; while (s < 5 && el > sd[s]) { el -= sd[s]; s++; } stage = s; status = paused && r() < .4 ? 'onhold' : s < 2 ? 'assigned' : s === 2 ? (returns ? 'returned' : 'inprogress') : 'review'; }
    out.push({ id: dept + '-H' + (1000 + i), type, dept, client: ci, sector: CLIENTS[ci].sector, city: CLIENTS[ci].city, loan: CLIENTS[ci].loan, officer, tl: dept === 'PSD' ? 'u-khalid' : 'u-reem', priority: ['critical', 'high', 'medium', 'medium', 'low'][Math.floor(r() * 5)], created, closed: done ? end : null, status, stage, sd: done ? sd : sd.slice(0, stage), cycle: done ? cycle : null, sla: T.sla, slaMet: done ? cycle <= T.sla : null, late: !done && (now - created) / DAY - paused > T.sla, returns, paused, pauseWhy: paused ? RP_PAUSE[Math.floor(r() * 4)] : null, live: false });
  }
  TASKS.forEach(k => { const c = CLIENTS[k.client], cl = k.status === 'approved' ? new Date(k.stepDates[7] || k.due).getTime() : null, s = slaOf(k);
    out.push({ id: k.id, type: k.type, dept: k.dept, client: k.client, sector: c.sector, city: c.city, loan: c.loan, officer: k.officer, tl: k.tl || k.tlPlanned, priority: k.priority, created: new Date(k.received).getTime(), closed: cl, status: k.status, stage: Math.max(0, k.stage - 1), sd: [], cycle: cl ? (cl - new Date(k.received)) / DAY : null, sla: k.slaDays, slaMet: cl ? s.c !== 'late' : null, late: !cl && s.c === 'late', risk: !cl && s.c === 'risk', returns: k.returned || 0, paused: k.status === 'onhold' ? 2 : 0, pauseWhy: k.status === 'onhold' ? 'Client information' : null, live: true }); });
  return (RP_DATA = out);
}
function rpScope() {
  const ro = role(), d = me().dept;
  return rpData().filter(x => ro === 'director' || (ro === 'officer' ? x.officer === S.me : x.dept === d));
}

/* ---------- helpers ---------- */
const rpSum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0), rpAvg = (a, f) => { const v = a.map(f).filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const rpPct = (n, d) => d ? n / d * 100 : null, rpDone = a => a.filter(x => x.closed), rpOpen = a => a.filter(x => !x.closed);
const rpGroupBy = (a, f) => { const m = new Map(); a.forEach(x => { const k = f(x); if (!k && k !== 0) return; if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return m; };
const rpMonth = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const rpMonLbl = k => new Intl.DateTimeFormat(loc(), { month: 'short' }).format(new Date(k + '-15'));
function rpFmt(v, f) { if (v == null || (typeof v === 'number' && isNaN(v))) return '—'; if (f === 'pct') return Math.round(v) + '%'; if (f === 'days') return v.toFixed(1) + (isAr() ? ' يوم' : 'd'); if (f === 'dec') return v.toFixed(2); if (f === 'sar') return sar(Math.round(v)); return Math.round(v).toLocaleString('en-US'); }
const rpTy = k => TYPES[k] ? (isAr() ? TYPES[k].ar : TYPES[k].short) : k, rpOff = id => nm(id).replace(/^(Dr\. |د\. )/, '');
const rpStg = i => isAr() ? RP_STAGES[i][1] : RP_STAGES[i][0];

/* ---------- report definitions ---------- */
const RP = [
  { id: 'overview', g: 'A', icon: 'chart', en: 'Studies Overview', ar: 'نظرة عامة على الدراسات', desc: 'Requests received, completed and open, SLA attainment and cycle time across report types.', descAr: 'الطلبات المستلمة والمنجزة والمفتوحة، والالتزام بمستوى الخدمة وزمن الدورة حسب نوع التقرير.', dk: 'created',
    kpis: [['Requests', a => a.length, 'num', 'Tasks received in the period.'], ['Completed', a => rpDone(a).length, 'num', 'Approved and published to Tamkeen+.'], ['Open', a => rpOpen(a).length, 'num', 'Still in the workflow.'], ['SLA met', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct', 'Completed within the business-day SLA, pauses excluded.', 90], ['Avg cycle', a => rpAvg(rpDone(a), x => x.cycle), 'days', 'Received → published, pauses excluded.'], ['Returns / report', a => rpAvg(rpDone(a), x => x.returns), 'dec', 'Average number of times a report was sent back.', null, 'down']],
    charts: [{ t: 'Requests by report type', k: 'hbar', by: x => rpTy(x.type) }, { t: 'Requests by status', k: 'donut', by: x => x.closed ? (isAr() ? 'منجزة' : 'Completed') : x.late ? (isAr() ? 'متأخرة' : 'Breached') : (isAr() ? 'مفتوحة' : 'Open') }, { t: 'Monthly intake vs completed', k: 'cols', wide: 1 }],
    table: { by: x => rpTy(x.type), h: 'Report type', cols: [['Requests', a => a.length, 'num'], ['Completed', a => rpDone(a).length, 'num'], ['Open', a => rpOpen(a).length, 'num'], ['SLA met', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct'], ['Avg cycle', a => rpAvg(rpDone(a), x => x.cycle), 'days']] } },
  { id: 'sla', g: 'A', icon: 'clock', en: 'SLA Performance', ar: 'أداء مستوى الخدمة', desc: 'SLA attainment by type and month, breaches and the stages where time is lost.', descAr: 'الالتزام بمستوى الخدمة حسب النوع والشهر، والتجاوزات والمراحل التي يضيع فيها الوقت.', dk: 'created',
    kpis: [['SLA met', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct', 'Completed within SLA.', 90], ['Breached (closed)', a => rpDone(a).filter(x => !x.slaMet).length, 'num', 'Completed after the SLA.', null, 'down'], ['Breached now', a => a.filter(x => x.late).length, 'num', 'Open tasks already past SLA.', null, 'down'], ['Avg days over SLA', a => rpAvg(rpDone(a).filter(x => !x.slaMet), x => x.cycle - x.sla), 'days', 'For breached reports only.', null, 'down']],
    charts: [{ t: 'SLA met by report type', k: 'pbar', by: x => rpTy(x.type), val: a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), tgt: 90 }, { t: 'Monthly SLA attainment', k: 'line', val: a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), tgt: 90 }],
    table: { by: x => rpTy(x.type), h: 'Report type', cols: [['SLA (days)', a => a[0].sla, 'num'], ['Completed', a => rpDone(a).length, 'num'], ['SLA met', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct'], ['Breached', a => rpDone(a).filter(x => !x.slaMet).length, 'num'], ['Avg cycle', a => rpAvg(rpDone(a), x => x.cycle), 'days'], ['Breached now', a => a.filter(x => x.late).length, 'num']] } },
  { id: 'workload', g: 'B', icon: 'users', en: 'Officer Workload & Capacity', ar: 'عبء العمل والسعة', desc: 'Open tasks per officer against capacity, and who can take the next assignment.', descAr: 'المهام المفتوحة لكل أخصائي مقارنة بالسعة، ومن يمكنه استلام الإسناد التالي.', dk: null, noOfficer: 1,
    kpis: [['Open tasks', a => rpOpen(a).length, 'num', 'Open tasks in scope.'], ['In "Prepare report"', a => rpOpen(a).filter(x => x.stage === 2).length, 'num', 'Tasks officers are actively writing.'], ['Avg utilisation', a => { const o = rpOffs(a); return rpAvg(o, id => rpLoad(a, id)); }, 'pct', 'Tasks in preparation ÷ officer capacity.'], ['Over capacity', a => rpOffs(a).filter(id => rpLoad(a, id) > 100).length, 'num', 'Officers above 100% of capacity.', null, 'down']],
    charts: [{ t: 'Utilisation by officer', k: 'pbar', by: x => x.officer && rpOff(x.officer), val: (a, key) => { const id = a[0].officer; return rpLoad(rpScope(), id); }, tgt: 80, src: a => rpOpen(a) }],
    table: { by: x => x.officer, lbl: id => rpOff(id), h: 'Officer', src: a => a, cols: [['Open', a => rpOpen(a).length, 'num'], ['Preparing', a => rpOpen(a).filter(x => x.stage === 2).length, 'num'], ['Capacity', a => PEOPLE[a[0].officer] && PEOPLE[a[0].officer].cap, 'num'], ['Utilisation', a => rpLoad(rpScope(), a[0].officer), 'pct'], ['Completed (90d)', a => rpDone(a).filter(x => x.closed > Date.now() - 90 * DAY).length, 'num']] } },
  { id: 'productivity', g: 'B', icon: 'zap', en: 'Officer Productivity', ar: 'إنتاجية الأخصائيين', desc: 'Reports completed, on-time rate, average cycle and rework by officer.', descAr: 'التقارير المنجزة ونسبة الالتزام ومتوسط الدورة وإعادة العمل لكل أخصائي.', dk: 'closed',
    kpis: [['Completed', a => rpDone(a).length, 'num', 'Approved in the period.'], ['On time', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct', 'Within SLA.', 90], ['Avg prepare time', a => rpAvg(rpDone(a), x => x.sd[2]), 'days', 'Days in "Prepare report".'], ['Returns / report', a => rpAvg(rpDone(a), x => x.returns), 'dec', 'Rework per report.', null, 'down']],
    charts: [{ t: 'Completed by officer', k: 'hbar', by: x => x.closed && x.officer && rpOff(x.officer) }, { t: 'On-time rate by officer', k: 'pbar', by: x => x.closed && x.officer && rpOff(x.officer), val: a => rpPct(a.filter(x => x.slaMet).length, a.length), tgt: 90 }],
    table: { by: x => x.closed && x.officer, lbl: id => rpOff(id), h: 'Officer', cols: [['Completed', a => a.length, 'num'], ['On time', a => rpPct(a.filter(x => x.slaMet).length, a.length), 'pct'], ['Avg cycle', a => rpAvg(a, x => x.cycle), 'days'], ['Avg prepare', a => rpAvg(a, x => x.sd[2]), 'days'], ['Returns / report', a => rpAvg(a, x => x.returns), 'dec']] } },
  { id: 'stage', g: 'C', icon: 'layers', en: 'Stage Aging & Bottlenecks', ar: 'أعمار المراحل والاختناقات', desc: 'Average days spent in each workflow stage by report type — find where work waits.', descAr: 'متوسط الأيام في كل مرحلة حسب نوع التقرير — اكتشف أين ينتظر العمل.', dk: 'closed',
    kpis: [['Avg cycle', a => rpAvg(rpDone(a), x => x.cycle), 'days', 'End-to-end.'], ['Slowest stage', a => { const v = RP_STAGES.map((_, i) => rpAvg(rpDone(a).filter(x => x.sd.length > i && (i < 5 || x.sd[5])), x => x.sd[i]) || 0); return rpStg(v.indexOf(Math.max(...v))); }, 'txt', 'Highest average days.'], ['Review & approval share', a => { const d = rpDone(a); return rpPct(rpSum(d, x => x.sd[3] + x.sd[4] + x.sd[5]), rpSum(d, x => x.cycle)); }, 'pct', 'Share of cycle spent in TL / DM / Director review.', null, 'down'], ['At risk or breached now', a => rpOpen(a).filter(x => x.late || x.risk).length, 'num', 'Open tasks at risk or past SLA.', null, 'down']],
    charts: [{ t: 'Where the time goes — avg days per stage', k: 'stack', by: x => x.closed && rpTy(x.type), wide: 1 }],
    table: { by: x => x.closed && rpTy(x.type), h: 'Report type', cols: RP_STAGES.map((s, i) => [s[0], a => rpAvg(a.filter(x => i < 5 || x.sd[5]), x => x.sd[i]), 'days']).concat([['Total', a => rpAvg(a, x => x.cycle), 'days']]) } },
  { id: 'returns', g: 'C', icon: 'refresh', en: 'Returns & Rework', ar: 'الإرجاع وإعادة العمل', desc: 'How often reports are sent back, by type and officer, and the cost in days.', descAr: 'عدد مرات إرجاع التقارير حسب النوع والأخصائي، وكلفتها بالأيام.', dk: 'closed',
    kpis: [['Return rate', a => rpPct(rpDone(a).filter(x => x.returns).length, rpDone(a).length), 'pct', 'Reports returned at least once.', null, 'down'], ['Returns / report', a => rpAvg(rpDone(a), x => x.returns), 'dec', '', null, 'down'], ['Extra days from rework', a => rpAvg(rpDone(a).filter(x => x.returns), x => x.cycle) - rpAvg(rpDone(a).filter(x => !x.returns), x => x.cycle), 'days', 'Cycle of returned vs first-time-right reports.', null, 'down'], ['First-time right', a => rpPct(rpDone(a).filter(x => !x.returns).length, rpDone(a).length), 'pct', 'Approved without a return.']],
    charts: [{ t: 'Return rate by report type', k: 'pbar', by: x => x.closed && rpTy(x.type), val: a => rpPct(a.filter(x => x.returns).length, a.length), inv: 1 }, { t: 'Returns per report', k: 'donut', by: x => x.closed && (x.returns ? x.returns + (isAr() ? ' إرجاع' : x.returns > 1 ? ' returns' : ' return') : (isAr() ? 'بدون إرجاع' : 'No return')) }],
    table: { by: x => x.closed && rpTy(x.type), h: 'Report type', cols: [['Completed', a => a.length, 'num'], ['Returned', a => a.filter(x => x.returns).length, 'num'], ['Return rate', a => rpPct(a.filter(x => x.returns).length, a.length), 'pct'], ['Avg cycle (returned)', a => rpAvg(a.filter(x => x.returns), x => x.cycle), 'days'], ['Avg cycle (first-time)', a => rpAvg(a.filter(x => !x.returns), x => x.cycle), 'days']] } },
  { id: 'pauses', g: 'C', icon: 'pause', en: 'SLA Pauses', ar: 'إيقاف مستوى الخدمة', desc: 'Why the SLA clock is paused, how long, and which report types wait most.', descAr: 'أسباب إيقاف عداد مستوى الخدمة ومدته، والأنواع الأكثر انتظاراً.', dk: 'created',
    kpis: [['Paused tasks', a => a.filter(x => x.paused).length, 'num', 'Tasks with at least one pause.'], ['Pause rate', a => rpPct(a.filter(x => x.paused).length, a.length), 'pct', '', null, 'down'], ['Avg paused days', a => rpAvg(a.filter(x => x.paused), x => x.paused), 'days', '', null, 'down'], ['On hold now', a => rpOpen(a).filter(x => x.status === 'onhold').length, 'num', 'Waiting on client, RM or another report.']],
    charts: [{ t: 'Pause reasons', k: 'donut', by: x => x.pauseWhy }, { t: 'Paused days by report type', k: 'hbar', by: x => x.paused ? rpTy(x.type) : null, val: a => rpSum(a, x => x.paused), fmt: 'num' }],
    table: { by: x => x.pauseWhy, h: 'Reason', cols: [['Pauses', a => a.length, 'num'], ['Avg days', a => rpAvg(a, x => x.paused), 'days'], ['Total days', a => rpSum(a, x => x.paused), 'num'], ['Still on hold', a => a.filter(x => x.status === 'onhold').length, 'num']] } },
  { id: 'output', g: 'D', icon: 'file', en: 'Reports Delivered', ar: 'التقارير المنجزة', desc: 'Approved reports by type and month, published to Tamkeen+ and the library.', descAr: 'التقارير المعتمدة حسب النوع والشهر، والمنشورة في تمكين+ والمكتبة.', dk: 'closed',
    kpis: [['Delivered', a => rpDone(a).length, 'num', 'Approved in the period.'], ['Full reports (FTR / FMR)', a => rpDone(a).filter(x => ['ftr', 'fmr'].includes(x.type)).length, 'num', ''], ['Director sign-offs', a => rpDone(a).filter(x => TYPES[x.type].director).length, 'num', ''], ['Avg per month', a => rpDone(a).length / Math.max(1, new Set(rpDone(a).map(x => rpMonth(x.closed))).size), 'dec', '']],
    charts: [{ t: 'Delivered per month', k: 'cols', only: 'closed', wide: 1 }, { t: 'Delivered by report type', k: 'hbar', by: x => x.closed && rpTy(x.type) }, { t: 'By department', k: 'donut', by: x => x.closed && x.dept }],
    table: { by: x => x.closed && rpTy(x.type), h: 'Report type', cols: [['Delivered', a => a.length, 'num'], ['Avg cycle', a => rpAvg(a, x => x.cycle), 'days'], ['On time', a => rpPct(a.filter(x => x.slaMet).length, a.length), 'pct'], ['Returns / report', a => rpAvg(a, x => x.returns), 'dec']] } },
  { id: 'sector', g: 'E', icon: 'globe', en: 'Studies by Sector & Region', ar: 'الدراسات حسب القطاع والمنطقة', desc: 'Where the study demand comes from — sectors, cities and financing under study.', descAr: 'مصادر الطلب على الدراسات — القطاعات والمدن والتمويل قيد الدراسة.', dk: 'created',
    kpis: [['Studies', a => a.length, 'num', ''], ['Clients', a => new Set(a.map(x => x.client)).size, 'num', ''], ['Financing studied', a => rpSum(a, x => x.loan), 'sar', 'Sum of requested loans (one per study).'], ['Top sector', a => { const m = rpGroupBy(a, x => x.sector); return [...m].sort((p, q) => q[1].length - p[1].length)[0]?.[0] || '—'; }, 'txt', '']],
    charts: [{ t: 'Studies by sector', k: 'hbar', by: x => x.sector }, { t: 'Studies by city', k: 'donut', by: x => x.city.replace(/ \d.*| Industrial City/, '') }],
    table: { by: x => x.sector, h: 'Sector', cols: [['Studies', a => a.length, 'num'], ['Clients', a => new Set(a.map(x => x.client)).size, 'num'], ['Open', a => rpOpen(a).length, 'num'], ['Avg cycle', a => rpAvg(rpDone(a), x => x.cycle), 'days'], ['SLA met', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct']] } },
  { id: 'pipeline', g: 'E', icon: 'link', en: 'Loan Pipeline Coverage', ar: 'تغطية خط التمويل', desc: 'Loan applications currently under study, by stage and priority — what reaches the MC next.', descAr: 'طلبات التمويل قيد الدراسة حسب المرحلة والأولوية — ما يصل للجنة لاحقاً.', dk: null,
    kpis: [['Under study', a => rpOpen(a).length, 'num', 'Open studies.'], ['Financing under study', a => rpSum(rpOpen(a), x => x.loan), 'sar', ''], ['Critical / high', a => rpOpen(a).filter(x => ['critical', 'high'].includes(x.priority)).length, 'num', ''], ['In final approval', a => rpOpen(a).filter(x => x.stage >= 3).length, 'num', 'TL review onwards.']],
    charts: [{ t: 'Open studies by stage', k: 'hbar', by: x => !x.closed && rpStg(Math.min(5, x.stage)), order: RP_STAGES.map((_, i) => rpStg(i)) }, { t: 'Open by priority', k: 'donut', by: x => !x.closed && (isAr() ? I18N.ar[x.priority] : PRL[x.priority]) }],
    table: { by: x => !x.closed && rpStg(Math.min(5, x.stage)), h: 'Stage', order: RP_STAGES.map((_, i) => rpStg(i)), cols: [['Studies', a => a.length, 'num'], ['Financing', a => rpSum(a, x => x.loan), 'sar'], ['Breached', a => a.filter(x => x.late).length, 'num'], ['Critical / high', a => a.filter(x => ['critical', 'high'].includes(x.priority)).length, 'num']] } },
];
function rpOffs(a) { return [...new Set(a.map(x => x.officer).filter(Boolean))]; }
function rpLoad(a, id) { const p = PEOPLE[id]; return p && p.cap ? a.filter(x => !x.closed && x.officer === id && x.stage === 2).length / p.cap * 100 : null; }

/* ---------- filters ---------- */
function rpFiltered(R) {
  const F = S.rpf || (S.rpf = { per: '12m', dept: 'all', type: 'all', off: 'all' }), days = { '30d': 30, '90d': 90, '12m': 365, all: 1e5 }[F.per], from = Date.now() - days * DAY;
  return rpScope().filter(x => (!R.dk || (R.dk === 'closed' ? (x.closed ? x.closed >= from : true) : x.created >= from)) && (F.dept === 'all' || x.dept === F.dept) && (F.type === 'all' || x.type === F.type) && (F.off === 'all' || x.officer === F.off));
}

/* ---------- charts ---------- */
const RP_PAL = ['#517632', '#3378B5', '#9C8AE6', '#E0A100', '#0E7A7A', '#D9730D', '#AEB4A8', '#C2547A'];
function rpChart(c, a, color) {
  const lab = isAr() ? (c.ar || c.t) : c.t, body = (() => {
    if (c.k === 'cols' || c.k === 'line') {
      const months = [...Array(12)].map((_, i) => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - 11 + i); return rpMonth(d.getTime()); });
      if (c.k === 'line') { const v = months.map(m => { const g = rpDone(a).filter(x => rpMonth(x.closed) === m); return g.length >= 3 ? c.val(g) : null; }); return rpSvgLine(months.map(rpMonLbl), v, c.tgt, color); }
      const s1 = months.map(m => a.filter(x => rpMonth(x.created) === m).length), s2 = months.map(m => rpDone(a).filter(x => rpMonth(x.closed) === m).length);
      return rpSvgCols(months.map(rpMonLbl), c.only === 'closed' ? [[isAr() ? 'منجزة' : 'Delivered', s2, color]] : [[isAr() ? 'مستلمة' : 'Received', s1, '#BBD6A9'], [isAr() ? 'منجزة' : 'Completed', s2, color]]);
    }
    const src = c.src ? c.src(a) : a, m = rpGroupBy(src, c.by);
    let rows = [...m].map(([k, v]) => [k, c.val ? c.val(v, k) : v.length]).filter(r => r[1] != null);
    if (c.order) rows.sort((p, q) => c.order.indexOf(p[0]) - c.order.indexOf(q[0])); else rows.sort((p, q) => q[1] - p[1]);
    if (!rows.length) return `<div class="rp-empty">${isAr() ? 'لا توجد بيانات للفترة المحددة' : 'No data for the selected period'}</div>`;
    if (c.k === 'donut') return rpSvgDonut(rows);
    if (c.k === 'stack') { const rs = [...m].map(([k, v]) => [k, RP_STAGES.map((_, i) => rpAvg(v.filter(x => i < 5 || x.sd[5]), x => x.sd[i]) || 0)]).sort((p, q) => q[1].reduce((s, x) => s + x, 0) - p[1].reduce((s, x) => s + x, 0)), mx = Math.max(...rs.map(r => r[1].reduce((s, x) => s + x, 0)));
      return rs.map(r => `<div class="rp-bar"><span>${esc(r[0])}</span><span class="rp-tr stk">${r[1].map((v, i) => v ? `<i style="width:${v / mx * 100}%;background:${RP_PAL[i]}" title="${esc(rpStg(i))}: ${v.toFixed(1)}d"></i>` : '').join('')}</span><b>${r[1].reduce((s, x) => s + x, 0).toFixed(1)}d</b></div>`).join('') + `<div class="rp-leg">${RP_STAGES.map((_, i) => `<span><i style="background:${RP_PAL[i]}"></i>${esc(rpStg(i))}</span>`).join('')}</div>`; }
    const pct = c.k === 'pbar', mx = pct ? 100 : Math.max(...rows.map(r => r[1]));
    return rows.slice(0, 12).map(r => { const ok = c.tgt ? (c.inv ? r[1] <= c.tgt : r[1] >= c.tgt) : true, col = pct && c.tgt ? (ok ? color : r[1] >= c.tgt * .9 ? '#E0A100' : '#DD3822') : pct && c.inv ? (r[1] > 30 ? '#DD3822' : r[1] > 20 ? '#E0A100' : color) : color;
      return `<div class="rp-bar"><span title="${esc(r[0])}">${esc(r[0])}</span><span class="rp-tr">${c.tgt ? `<u style="inset-inline-start:${c.tgt}%"></u>` : ''}<i style="width:${Math.min(100, r[1] / (mx || 1) * 100)}%;background:${col}"></i></span><b>${rpFmt(r[1], pct ? 'pct' : c.fmt || 'num')}</b></div>`; }).join('') + (c.tgt ? `<div class="rp-leg"><span><u></u>${isAr() ? 'المستهدف' : 'Target'} ${c.tgt}%</span></div>` : '');
  })();
  return `<div class="card rp-chart ${c.wide ? 'wide' : ''}"><div class="card-h"><h3>${esc(lab)}</h3></div><div class="card-b">${body}</div></div>`;
}
function rpSvgCols(labels, series) {
  const W = 720, H = 220, pl = 32, pb = 26, pt = 12, mx = Math.max(1, ...series.flatMap(s => s[1])) * 1.1, n = labels.length, gw = (W - pl - 8) / n, bw = Math.min(16, gw / (series.length + 1));
  const y = v => pt + (H - pt - pb) * (1 - v / mx), ticks = [0, .5, 1].map(f => Math.round(mx / 1.1 * f));
  return `<svg class="rp-svg" viewBox="0 0 ${W} ${H}">${ticks.map(v => `<line x1="${pl}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" stroke="#E7EAE3"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#868D80">${v}</text>`).join('')}
    ${labels.map((l, i) => series.map((s, j) => { const v = s[1][i], x = pl + i * gw + gw / 2 - (series.length * bw) / 2 + j * bw; return `<rect x="${x}" y="${y(v)}" width="${bw - 2}" height="${H - pb - y(v)}" rx="2" fill="${s[2]}"><title>${esc(l)} · ${esc(s[0])}: ${v}</title></rect>`; }).join('') + `<text x="${pl + i * gw + gw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#868D80">${esc(l)}</text>`).join('')}</svg><div class="rp-leg">${series.map(s => `<span><i style="background:${s[2]}"></i>${esc(s[0])}</span>`).join('')}</div>`;
}
function rpSvgLine(labels, vals, tgt, color) {
  const W = 720, H = 220, pl = 36, pb = 26, pt = 14, lo = Math.min(60, ...vals.filter(v => v != null)), x = i => pl + i * (W - pl - 14) / (labels.length - 1), y = v => pt + (100 - v) / (100 - lo) * (H - pt - pb);
  const pts = vals.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
  return `<svg class="rp-svg" viewBox="0 0 ${W} ${H}">${[lo, (lo + 100) / 2, 100].map(v => `<line x1="${pl}" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}" stroke="#E7EAE3"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#868D80">${Math.round(v)}%</text>`).join('')}
    ${tgt ? `<line x1="${pl}" x2="${W - 14}" y1="${y(tgt)}" y2="${y(tgt)}" stroke="#E08E00" stroke-dasharray="4 4"/>` : ''}<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2.5"/>
    ${vals.map((v, i) => v == null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="${color}" stroke-width="2"><title>${esc(labels[i])}: ${Math.round(v)}%</title></circle>`).join('')}${labels.map((l, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#868D80">${esc(l)}</text>`).join('')}</svg>${tgt ? `<div class="rp-leg"><span><i style="background:${color}"></i>${isAr() ? 'الالتزام' : 'SLA met'}</span><span><u></u>${isAr() ? 'المستهدف' : 'Target'} ${tgt}%</span></div>` : ''}`;
}
function rpSvgDonut(rows) {
  const tot = rows.reduce((s, r) => s + r[1], 0) || 1, R = 54, C = 2 * Math.PI * R; let off = 0;
  return `<div class="rp-donut"><svg viewBox="0 0 140 140" width="150" height="150"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#F0F2EE" stroke-width="20"/>${rows.slice(0, 8).map((r, i) => { const l = r[1] / tot * C, s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${RP_PAL[i]}" stroke-width="20" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${esc(r[0])}: ${r[1]}</title></circle>`; off += l; return s; }).join('')}<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="700" fill="#1B1F19">${Math.round(tot)}</text><text x="70" y="86" text-anchor="middle" font-size="10.5" fill="#868D80">${isAr() ? 'الإجمالي' : 'total'}</text></svg>
    <div class="rp-dl">${rows.slice(0, 8).map((r, i) => `<div><i style="background:${RP_PAL[i]}"></i><span>${esc(r[0])}</span><b>${r[1]}</b><small>${Math.round(r[1] / tot * 100)}%</small></div>`).join('')}</div></div>`;
}

/* ---------- pages ---------- */
function repCatalog() {
  const q = (S.rpq || '').toLowerCase(), L = RP.filter(R => !q || (R.en + ' ' + R.ar + ' ' + R.desc).toLowerCase().includes(q));
  return `<div class="page"><div class="rp-hero"><div><h1>${isAr() ? 'التقارير' : 'Reports'} <span class="rp-cnt">${RP.length}</span></h1><p>${isAr() ? 'رؤى مستوى الخدمة وعبء العمل وسير العمل والمخرجات في مكان واحد — من النظرة التنفيذية حتى السجلات التفصيلية.' : 'SLA, workload, workflow and output insight in one place — from executive overviews to the underlying records.'}</p><div class="tiny muted" style="margin-top:6px">${ic('lock', 's')} ${isAr() ? 'النطاق' : 'Scope'}: ${esc(role() === 'director' ? (isAr() ? 'كل الإدارات' : 'All departments') : role() === 'officer' ? (isAr() ? 'مهامي' : 'My tasks') : me().dept)}</div></div>
    <label class="srch" style="height:40px;min-width:280px">${ic('search', 's')}<input id="rpq" placeholder="${esc(isAr() ? 'ابحث في التقارير…' : 'Search reports…')}" value="${esc(S.rpq || '')}"></label></div>
    ${Object.keys(RP_GROUPS).map(g => { const G = RP_GROUPS[g], items = L.filter(R => R.g === g); if (!items.length) return ''; return `<section class="rp-grp"><div class="rp-gh"><span class="rp-gi" style="background:${G.soft};color:${G.color}">${g}</span><div class="grow"><h2>${esc(isAr() ? G.ar : G.en)}${G.tag ? ` <span class="rp-tag" style="color:${G.color};background:${G.soft}">${esc(isAr() ? G.tag[1] : G.tag[0])}</span>` : ''}</h2><div class="tiny muted">${isAr() ? 'لـ' : 'For'} ${esc(isAr() ? G.whoAr : G.who)}</div></div><span class="tiny muted">${items.length} ${isAr() ? 'تقارير' : items.length > 1 ? 'reports' : 'report'}</span></div>
      <div class="rp-cards">${items.map(R => `<button class="card rp-card" data-go="rep-${R.id}"><span class="rp-ic" style="background:${G.soft};color:${G.color}">${ic(R.icon, 'l')}</span><span class="grow"><b>${esc(isAr() ? R.ar : R.en)}</b><span class="tiny muted">${esc(isAr() ? R.descAr : R.desc)}</span></span>${ic(isAr() ? 'left' : 'right', 's')}</button>`).join('')}</div></section>`; }).join('') || `<div class="card empty">${isAr() ? 'لا نتائج' : 'No reports match'}</div>`}</div>`;
}
function rpInsight(R, a) {
  const d = rpDone(a), met = rpPct(d.filter(x => x.slaMet).length, d.length), bt = [...rpGroupBy(d, x => x.type)].map(([k, v]) => [k, rpPct(v.filter(x => x.slaMet).length, v.length), v.length]).filter(r => r[2] >= 3).sort((p, q) => p[1] - q[1]);
  const st = RP_STAGES.map((_, i) => rpAvg(d.filter(x => i < 5 || x.sd[5]), x => x.sd[i]) || 0), si = st.indexOf(Math.max(...st));
  const lines = [];
  if (met != null) lines.push((isAr() ? 'الالتزام بمستوى الخدمة ' : 'SLA attainment is ') + Math.round(met) + '%' + (met >= 90 ? (isAr() ? ' — فوق المستهدف.' : ' — above the 90% target.') : (isAr() ? ' — أقل من المستهدف 90%.' : ' — below the 90% target.')));
  if (bt[0]) lines.push((isAr() ? 'الأضعف: ' : 'Weakest type: ') + TYPES[bt[0][0]].en + ' (' + Math.round(bt[0][1]) + '%).');
  if (d.length) lines.push((isAr() ? 'أطول مرحلة: ' : 'Most time is spent in ') + rpStg(si) + ' (' + st[si].toFixed(1) + (isAr() ? ' يوم' : 'd avg') + ').');
  const late = a.filter(x => x.late).length; if (late) lines.push(late + (isAr() ? ' مهام متأخرة الآن.' : ' open task' + (late > 1 ? 's are' : ' is') + ' past SLA now.'));
  return lines.join(' ');
}
function repDetail(id) {
  const R = RP.find(x => x.id === id); if (!R) return repCatalog();
  const G = RP_GROUPS[R.g], a = rpFiltered(R), F = S.rpf, ro = role(), all = rpScope();
  const types = [...new Set(all.map(x => x.type))], offs = rpOffs(all);
  const sel = (k, opts, lab) => `<label class="rp-sel"><span>${esc(lab)}</span><select data-rpf="${k}">${opts.map(o => `<option value="${o[0]}" ${F[k] === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
  const tb = R.table, m = rpGroupBy(tb.src ? tb.src(a) : a, tb.by); let rows = [...m];
  if (tb.order) rows.sort((p, q) => tb.order.indexOf(p[0]) - tb.order.indexOf(q[0])); else rows.sort((p, q) => q[1].length - p[1].length);
  S._rpCsv = [[tb.h, ...tb.cols.map(c => c[0])], ...rows.map(([k, v]) => [tb.lbl ? tb.lbl(k) : k, ...tb.cols.map(c => rpFmt(c[1](v), c[2]))])];
  return `<div class="page">
    <div class="rp-dh"><span class="rp-ic lg" style="background:${G.soft};color:${G.color}">${ic(R.icon, 'l')}</span><div class="grow"><div class="tiny muted"><button class="lnk" data-go="reports">${isAr() ? 'التقارير' : 'Reports'}</button><span style="margin:0 6px;color:var(--n300)">/</span>${esc(isAr() ? G.ar : G.en)}</div><h1>${esc(isAr() ? R.ar : R.en)}</h1><p>${esc(isAr() ? R.descAr : R.desc)}</p></div>
      <div class="row"><button class="btn" data-rprefresh>${ic('refresh', 's')}${isAr() ? 'تحديث' : 'Refresh'}</button><button class="btn" data-rpsched>${ic('clock', 's')}${isAr() ? 'جدولة' : 'Schedule'}</button><button class="btn pri" data-rpcsv="${R.id}">${ic('dl', 's')}${isAr() ? 'تصدير CSV' : 'Export CSV'}</button></div></div>
    <div class="card rp-filt"><div class="seg">${[['30d', isAr() ? '30 يوماً' : '30 days'], ['90d', isAr() ? '90 يوماً' : '90 days'], ['12m', isAr() ? '12 شهراً' : '12 months'], ['all', isAr() ? 'الكل' : 'All time']].map(p => `<button data-rpper="${p[0]}" class="${F.per === p[0] ? 'on' : ''}" ${R.dk ? '' : 'disabled title="Snapshot report — period does not apply"'}>${esc(p[1])}</button>`).join('')}</div>
      ${ro === 'director' ? sel('dept', [['all', isAr() ? 'كل الإدارات' : 'All departments'], ['PSD', 'PSD'], ['MSD', 'MSD']], t('Department')) : ''}${sel('type', [['all', isAr() ? 'كل الأنواع' : 'All types'], ...types.map(k => [k, tyl(k)])], t('Type'))}${ro !== 'officer' && !R.noOfficer ? sel('off', [['all', isAr() ? 'كل الأخصائيين' : 'All officers'], ...offs.map(o => [o, rpOff(o)])], isAr() ? 'الأخصائي' : 'Officer') : ''}
      <span class="grow"></span><span class="tiny muted">${a.length} ${isAr() ? 'سجل' : 'records'} · ${isAr() ? 'محدث' : 'updated'} ${new Intl.DateTimeFormat(loc(), { hour: '2-digit', minute: '2-digit' }).format(new Date())}</span>${Object.entries(F).some(([k, v]) => k !== 'per' && v !== 'all') ? `<button class="btn sm ghost" data-rpclear>${ic('x', 's')}${isAr() ? 'مسح' : 'Clear'}</button>` : ''}</div>
    <div class="ai-card rp-ai">${SPARK(16)}<div><b class="ai-text">${isAr() ? 'قراءة الذكاء الاصطناعي' : 'AI read-out'}</b> <span class="tiny">${esc(rpInsight(R, a))}</span></div></div>
    <div class="rp-kpis">${R.kpis.map(k => { const v = k[1](a), warn = k[4] && v != null && v < k[4]; return `<div class="rp-kpi ${warn ? 'warn' : ''}" title="${esc(k[3] || '')}"><div class="l">${esc(k[0])}${k[3] ? ` ${ic('info', 's')}` : ''}</div><div class="v">${k[2] === 'txt' ? `<span style="font-size:18px">${esc(v)}</span>` : rpFmt(v, k[2])}</div>${k[4] ? `<div class="s">${isAr() ? 'المستهدف' : 'Target'} ${k[4]}%</div>` : ''}</div>`; }).join('')}</div>
    <div class="rp-charts">${R.charts.map(c => rpChart(c, a, G.color)).join('')}</div>
    <div class="card" style="margin-top:16px"><div class="card-h"><h3>${isAr() ? 'التفاصيل' : 'Breakdown'} · ${esc(tb.h)}</h3><span class="tiny muted">${rows.length} ${isAr() ? 'صف' : 'rows'}</span></div><div class="tbl-wrap" style="border:0;border-radius:0;max-height:none"><table class="t"><thead><tr><th>${esc(tb.h)}</th>${tb.cols.map(c => `<th style="text-align:end">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${rows.map(([k, v]) => `<tr><td class="b">${esc(tb.lbl ? tb.lbl(k) : k)}</td>${tb.cols.map(c => `<td class="num">${rpFmt(c[1](v), c[2])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${tb.cols.length + 1}" class="muted">—</td></tr>`}</tbody></table></div></div>
    <p class="note">${isAr() ? 'السجل التاريخي (12 شهراً) بيانات تجريبية مولدة، تضاف إليها المهام الحالية.' : 'Twelve months of generated sample history plus the live tasks in this app. Business-day SLA; pauses excluded.'}</p></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rpper],[data-rpcsv],[data-rprefresh],[data-rpsched],[data-rpclear]'); if (!b) return; const d = b.dataset;
  if (d.rpper) { S.rpf.per = d.rpper; render(); } else if (d.rpcsv) saveFile('report-' + d.rpcsv + '.csv', S._rpCsv.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n'));
  else if (b.hasAttribute('data-rprefresh')) { RP_DATA = null; render(); toast(isAr() ? 'تم تحديث البيانات' : 'Data refreshed', 'refresh'); }
  else if (b.hasAttribute('data-rpclear')) { S.rpf = { per: S.rpf.per, dept: 'all', type: 'all', off: 'all' }; render(); }
  else if (b.hasAttribute('data-rpsched')) modal(`${mh(isAr() ? 'جدولة التقرير' : 'Schedule this report')}<div class="modal-b"><label class="lbl">${isAr() ? 'التكرار' : 'Frequency'}</label><select class="in" id="rsf"><option>${isAr() ? 'أسبوعياً — الأحد 8:00' : 'Weekly — Sunday 08:00'}</option><option>${isAr() ? 'شهرياً — أول يوم عمل' : 'Monthly — first business day'}</option></select><label class="lbl" style="margin-top:10px">${isAr() ? 'المستلمون' : 'Recipients'}</label><input class="in" value="${esc(nm(S.me))}"><div class="tiny muted" style="margin-top:8px">${isAr() ? 'يُرسل كملف Excel عبر Outlook.' : 'Sent as an Excel attachment through Outlook.'}</div></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="rsok">${isAr() ? 'جدولة' : 'Schedule'}</button></div>`) && ($('#rsok').onclick = () => { closeModal(); toast(isAr() ? 'تمت الجدولة' : 'Report scheduled'); });
});
document.addEventListener('change', e => { const s = e.target.closest('[data-rpf]'); if (s) { S.rpf[s.dataset.rpf] = s.value; render(); } });
document.addEventListener('input', e => { if (e.target.id === 'rpq') { S.rpq = e.target.value; clearTimeout(S._rpt); S._rpt = setTimeout(() => { const p = e.target.selectionStart; render(); const i = $('#rpq'); if (i) { i.focus(); i.setSelectionRange(p, p); } }, 200); } });
