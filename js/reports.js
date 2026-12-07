/* Reports — operational reporting for the Task Center, modelled on the Munafasat Reports module:
   a catalogue grouped by audience, and a report page with filters, KPI tiles, charts, a grouped table and CSV export.
   Data = 12 months of generated history + the live tasks. Scoped by role (officer → own, TL/DM → department, Director → all). */

const RP_STAGES = [['Triage', 'الفرز'], ['Assign officer', 'إسناد الأخصائي'], ['Prepare report', 'إعداد التقرير'], ['TL review', 'مراجعة القائد'], ['DM approval', 'اعتماد المدير'], ['Director sign-off', 'اعتماد مدير الإدارة']];
const RP_PAUSE = ['Client information', 'Dependent report', 'Site visit', 'RM clarification'];
const RP_GROUPS = {
  A: { en: 'Executive & performance', ar: 'التقارير التنفيذية والأداء', who: 'Director, Division Managers', whoAr: 'مدير الإدارة، مدراء الأقسام', color: '#2A6193', soft: '#EEF4FB', tag: ['Executive', 'تنفيذي'] },
  B: { en: 'Workload & productivity', ar: 'عبء العمل والإنتاجية', who: 'Team Leads, Division Managers', whoAr: 'قادة الفرق، مدراء الأقسام', color: '#517632', soft: '#EEF5E8' },
  C: { en: 'Workflow & approvals', ar: 'سير العمل والاعتمادات', who: 'Division Managers, Process owners', whoAr: 'مدراء الأقسام، ملاك العملية', color: '#B25B00', soft: '#FFF3E6', tag: ['Bottleneck finder', 'كاشف الاختناقات'] },
  D: { en: 'Report output & quality', ar: 'مخرجات التقارير وجودتها', who: 'Team Leads, Quality reviewers', whoAr: 'قادة الفرق، مراجعو الجودة', color: '#6A47D6', soft: '#F1EEFB' },
  E: { en: 'Clients & portfolio', ar: 'العملاء والمحفظة', who: 'Director, Credit & Relationship Managers', whoAr: 'مدير الإدارة، الائتمان ومدراء العلاقات', color: '#0E7A7A', soft: '#E6F4F4' },
};

/* ---------- data ---------- */
let RP_DATA = null;
function rpData() {
  if (RP_DATA) return RP_DATA;
  let h = 7; const r = () => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x9e3779b9 | 0; h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const tw = [['ftr', 14], ['rftr', 6], ['civil', 9], ['safety', 6], ['ir', 7], ['prescreen', 8], ['fmr', 9], ['product', 10], ['it', 5], ['econ', 4], ['opinion', 12], ['condition', 8]], tot = tw.reduce((a, b) => a + b[1], 0);
  const pick = () => { let x = r() * tot; for (const t of tw) { if ((x -= t[1]) < 0) return t[0]; } return 'ftr'; };
  const offs = d => Object.keys(PEOPLE).filter(id => PEOPLE[id].role === 'officer' && PEOPLE[id].dept === d), now = Date.now(), out = [];
  for (let i = 0; i < 500; i++) {
    const type = pick(), T = TYPES[type], dept = T.dept === 'ANY' ? (r() < .55 ? 'PSD' : 'MSD') : T.dept, os = offs(dept), officer = os[Math.floor(r() * os.length)];
    const created = now - (3 + r() * 727) * DAY, returns = r() < .7 ? 0 : r() < .75 ? 1 : 2, director = !!T.director;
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
  return rpData().filter(x => (ro === 'officer' ? x.officer === S.me : x.dept === d));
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
    kpis: [['Requests', a => a.length, 'num', 'Tasks received in the period.'], ['Completed', a => rpDone(a).length, 'num', 'Approved and published to Tamkeen+.'], ['Open', a => rpOpen(a).length, 'num', 'Still in the workflow.'], ['SLA met', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct', 'Completed within the business-day SLA, pauses excluded.', 90], ['Avg cycle', a => rpAvg(rpDone(a), x => x.cycle), 'days', 'Received → published, pauses excluded.', null, 'down'], ['Returns / report', a => rpAvg(rpDone(a), x => x.returns), 'dec', 'Average number of times a report was sent back.', null, 'down']],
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
    kpis: [['Completed', a => rpDone(a).length, 'num', 'Approved in the period.'], ['On time', a => rpPct(rpDone(a).filter(x => x.slaMet).length, rpDone(a).length), 'pct', 'Within SLA.', 90], ['Avg prepare time', a => rpAvg(rpDone(a), x => x.sd[2]), 'days', 'Days in "Prepare report".', null, 'down'], ['Returns / report', a => rpAvg(rpDone(a), x => x.returns), 'dec', 'Rework per report.', null, 'down']],
    charts: [{ t: 'Completed by officer', k: 'hbar', by: x => x.closed && x.officer && rpOff(x.officer) }, { t: 'On-time rate by officer', k: 'pbar', by: x => x.closed && x.officer && rpOff(x.officer), val: a => rpPct(a.filter(x => x.slaMet).length, a.length), tgt: 90 }],
    table: { by: x => x.closed && x.officer, lbl: id => rpOff(id), h: 'Officer', cols: [['Completed', a => a.length, 'num'], ['On time', a => rpPct(a.filter(x => x.slaMet).length, a.length), 'pct'], ['Avg cycle', a => rpAvg(a, x => x.cycle), 'days'], ['Avg prepare', a => rpAvg(a, x => x.sd[2]), 'days'], ['Returns / report', a => rpAvg(a, x => x.returns), 'dec']] } },
  { id: 'stage', g: 'C', icon: 'layers', en: 'Stage Aging & Bottlenecks', ar: 'أعمار المراحل والاختناقات', desc: 'Average days spent in each workflow stage by report type — find where work waits.', descAr: 'متوسط الأيام في كل مرحلة حسب نوع التقرير — اكتشف أين ينتظر العمل.', dk: 'closed',
    kpis: [['Avg cycle', a => rpAvg(rpDone(a), x => x.cycle), 'days', 'End-to-end.', null, 'down'], ['Slowest stage', a => { const v = RP_STAGES.map((_, i) => rpAvg(rpDone(a).filter(x => x.sd.length > i && (i < 5 || x.sd[5])), x => x.sd[i]) || 0); return rpStg(v.indexOf(Math.max(...v))); }, 'txt', 'Highest average days.'], ['Review & approval share', a => { const d = rpDone(a); return rpPct(rpSum(d, x => x.sd[3] + x.sd[4] + x.sd[5]), rpSum(d, x => x.cycle)); }, 'pct', 'Share of cycle spent in TL / DM / Director review.', null, 'down'], ['At risk or breached now', a => rpOpen(a).filter(x => x.late || x.risk).length, 'num', 'Open tasks at risk or past SLA.', null, 'down']],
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
const RP_PER = { '30d': 30, '90d': 90, '12m': 365, all: 1e5 };
function rpF() { return S.rpf || (S.rpf = { per: '12m', dept: 'all', type: 'all', off: 'all', st: 'all', cmp: 'none' }); }
function rpWin(R, x, from, to) { if (!R.dk) return true; const ts = R.dk === 'closed' ? x.closed : x.created; if (R.dk === 'closed' && !x.closed) return to === Infinity; return ts >= from && ts < to; }
function rpFiltered(R, prev) {
  const F = rpF(), d = RP_PER[F.per] * DAY, now = Date.now(), from = prev ? now - 2 * d : now - d, to = prev ? now - d : Infinity;
  let a = rpScope().filter(x => rpWin(R, x, from, to) && (F.dept === 'all' || x.dept === F.dept) && (F.type === 'all' || x.type === F.type) && (F.off === 'all' || x.officer === F.off) && (F.st === 'all' || (F.st === 'open' ? !x.closed : !!x.closed)));
  const D = S.rpDrill; if (D && D.r === R.id) { const c = R.charts[D.c]; if (c && c.by) a = a.filter(x => c.by(x) === D.k); }
  return a;
}

/* ---------- charts (one calm colour per report group; donut uses a palette) ---------- */
const RP_PAL = ['#2A6193', '#517632', '#7C5CE0', '#E0A100', '#0E7A7A', '#C2547A', '#AEB4A8', '#D9730D'];
function rpChart(R, c, ci, a, color) {
  const drill = S.rpDrill && S.rpDrill.r === R.id && S.rpDrill.c === ci ? S.rpDrill.k : null;
  const sub = c.tgt ? `<span class="rpc-sub">${isAr() ? 'المستهدف' : 'Target'} ${c.tgt}%</span>` : '';
  const body = (() => {
    if (c.k === 'cols' || c.k === 'line') {
      const months = [...Array(12)].map((_, i) => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - 12 + i); return rpMonth(d.getTime()); });
      if (c.k === 'line') { const v = months.map(m => { const g = rpDone(a).filter(x => rpMonth(x.closed) === m); return g.length >= 3 ? c.val(g) : null; }); return rpSvgLine(months, v, color, '%'); }
      const s2 = months.map(m => rpDone(a).filter(x => rpMonth(x.closed) === m).length);
      if (c.only === 'closed') return rpSvgLine(months, s2, color, '');
      return rpSvgLine(months, months.map(m => a.filter(x => rpMonth(x.created) === m).length), color, '', s2);
    }
    const src = c.src ? c.src(a) : a, m = rpGroupBy(src, c.by);
    let rows = [...m].map(([k, v]) => [k, c.val ? c.val(v, k) : v.length]).filter(r => r[1] != null);
    if (c.order) rows.sort((p, q) => c.order.indexOf(p[0]) - c.order.indexOf(q[0])); else rows.sort((p, q) => q[1] - p[1]);
    if (!rows.length) return emptyState({ icon: 'chart', orbit: ['filter', 'clock', 'tbl', 'search'], title: L3('No data for these filters', 'لا بيانات لعوامل التصفية هذه'), text: L3('This chart only counts tasks that match the period and filters above. Widen the period or reset the filters.', 'يحسب هذا الرسم المهام المطابقة للفترة وعوامل التصفية أعلاه فقط. وسّع الفترة أو أعد تعيين التصفية.'), ctas: [{ label: L3('Reset filters', 'إعادة تعيين التصفية'), icon: 'refresh', kind: 'pri', attrs: 'data-rpclear' }], size: 'sm' });
    if (c.k === 'donut') return rpSvgDonut(rows, R.id, ci, drill);
    if (c.k === 'stack') { const rs = [...m].map(([k, v]) => [k, RP_STAGES.map((_, i) => rpAvg(v.filter(x => i < 5 || x.sd[5]), x => x.sd[i]) || 0)]).sort((p, q) => q[1].reduce((s, x) => s + x, 0) - p[1].reduce((s, x) => s + x, 0)), mx = Math.max(...rs.map(r => r[1].reduce((s, x) => s + x, 0)));
      return `<div class="rp-hb">${rs.map(r => `<button class="rp-hr ${drill === r[0] ? 'on' : ''}" data-rpd="${R.id}|${ci}|${esc(r[0])}"><span class="rp-hl"><span>${esc(r[0])}</span><b>${r[1].reduce((s, x) => s + x, 0).toFixed(1)}d</b></span><span class="rp-ht stk">${r[1].map((v, i) => v ? `<i style="width:${v / mx * 100}%;background:${RP_PAL[i]}" title="${esc(rpStg(i))}: ${v.toFixed(1)}d"></i>` : '').join('')}</span></button>`).join('')}</div><div class="rp-leg">${RP_STAGES.map((_, i) => `<span><i style="background:${RP_PAL[i]}"></i>${esc(rpStg(i))}</span>`).join('')}</div>`; }
    const pct = c.k === 'pbar', mx = pct ? 100 : Math.max(...rows.map(r => r[1])), shown = rows.slice(0, 6);
    return `<div class="rp-hb">${shown.map(r => `<button class="rp-hr ${drill === r[0] ? 'on' : ''}" data-rpd="${R.id}|${ci}|${esc(r[0])}"><span class="rp-hl"><span>${esc(r[0])}</span><b>${rpFmt(r[1], pct ? 'pct' : c.fmt || 'num')}</b></span><span class="rp-ht"><i style="width:${Math.max(1, Math.min(100, r[1] / (mx || 1) * 100))}%;background:${color}"></i></span></button>`).join('')}</div>${rows.length > 6 ? `<div class="rp-hint">+${rows.length - 6} ${isAr() ? 'أخرى' : 'more'} · ${isAr() ? 'انقر عنصراً لعرض سجلاته' : 'Click a bar to drill into its records.'}</div>` : `<div class="rp-hint">${isAr() ? 'انقر عنصراً لعرض سجلاته' : 'Click a bar to drill into its records.'}</div>`}`;
  })();
  return `<div class="card rp-chart ${c.wide && c.k === 'stack' ? 'wide' : ''}"><div class="rpc-h"><h3>${esc(isAr() ? (c.ar || c.t) : c.t)}</h3>${sub}</div>${body}</div>`;
}
function rpSvgLine(months, vals, color, unit, vals2) {
  const W = 420, H = 170, pl = 6, pr = 6, pt = 10, pb = 22, all = vals.concat(vals2 || []).filter(v => v != null), mx = unit === '%' ? 100 : Math.max(1, ...all) * 1.15, mn = unit === '%' ? Math.max(0, Math.min(...all) - 10) : 0;
  const x = i => pl + i * (W - pl - pr) / (months.length - 1), y = v => pt + (1 - (v - mn) / (mx - mn || 1)) * (H - pt - pb);
  const path = vs => { const p = vs.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean); return p; };
  const p1 = path(vals), p2 = vals2 ? path(vals2) : null, lbl = k => k.slice(0, 7);
  return `<svg class="rp-svg" viewBox="0 0 ${W} ${H}">${[0, .5, 1].map(f => `<line x1="${pl}" x2="${W - pr}" y1="${pt + f * (H - pt - pb)}" y2="${pt + f * (H - pt - pb)}" stroke="#EEF0EC"/>`).join('')}
    ${p1.length ? `<polygon points="${p1[0][0]},${H - pb} ${p1.map(p => p.join(',')).join(' ')} ${p1[p1.length - 1][0]},${H - pb}" fill="${color}" opacity=".08"/><polyline points="${p1.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2"/>${p1.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="#fff" stroke="${color}" stroke-width="1.8"><title>${rpMonLbl(months[i])}: ${rpFmt(vals.filter(v => v != null)[i], unit === '%' ? 'pct' : 'num')}</title></circle>`).join('')}` : ''}
    ${p2 && p2.length ? `<polyline points="${p2.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" stroke-dasharray="4 4" opacity=".7"/>` : ''}
    ${months.map((m, i) => i % 2 ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === months.length - 1 ? 'end' : 'middle'}" font-size="10" fill="#868D80">${lbl(m)}</text>`).join('')}</svg>
    ${p2 ? `<div class="rp-leg"><span><i style="background:${color}"></i>${isAr() ? 'مستلمة' : 'Received'}</span><span><i class="dash" style="border-color:${color}"></i>${isAr() ? 'منجزة' : 'Completed'}</span></div>` : ''}<div class="rp-hint">${isAr() ? 'آخر 12 شهراً مكتملاً' : 'Last 12 complete months'}</div>`;
}
function rpSvgDonut(rows, rid, ci, drill) {
  const tot = rows.reduce((s, r) => s + r[1], 0) || 1, R = 48, C = 2 * Math.PI * R; let off = 0;
  return `<div class="rp-donut"><svg viewBox="0 0 130 130" width="130" height="130">${rows.slice(0, 7).map((r, i) => { const l = r[1] / tot * C, s = `<circle cx="65" cy="65" r="${R}" fill="none" stroke="${RP_PAL[i]}" stroke-width="${drill === r[0] ? 22 : 18}" stroke-dasharray="${Math.max(0, l - 1.5)} ${C - l + 1.5}" stroke-dashoffset="${-off}" transform="rotate(-90 65 65)" data-rpd="${rid}|${ci}|${esc(r[0])}" style="cursor:pointer"><title>${esc(r[0])}: ${r[1]}</title></circle>`; off += l; return s; }).join('')}<text x="65" y="60" text-anchor="middle" font-size="9.5" fill="#868D80" letter-spacing=".06em">${isAr() ? 'الإجمالي' : 'TOTAL'}</text><text x="65" y="78" text-anchor="middle" font-size="20" font-weight="700" fill="#1B1F19">${Math.round(tot)}</text></svg>
    <div class="rp-dl">${rows.slice(0, 7).map((r, i) => `<button class="${drill === r[0] ? 'on' : ''}" data-rpd="${rid}|${ci}|${esc(r[0])}"><i style="background:${RP_PAL[i]}"></i><span>${esc(r[0])}</span><b>${Math.round(r[1] / tot * 100)}%</b></button>`).join('')}</div></div><div class="rp-hint">${isAr() ? 'انقر جزءاً لعرض سجلاته' : 'Click a segment to drill into its records.'}</div>`;
}

/* ---------- catalogue ---------- */
const rpFav = () => S.rpFav || (S.rpFav = LS.get('rpfav', ['overview', 'sla']));
function repCatalog() {
  const q = (S.rpq || '').toLowerCase(), cat = S.rpcat || 'all', fav = rpFav();
  const L = RP.filter(R => (!q || (R.en + ' ' + R.ar + ' ' + R.desc).toLowerCase().includes(q)) && (cat === 'all' || (cat === 'fav' ? fav.includes(R.id) : R.g === cat)));
  const upd = new Intl.DateTimeFormat(loc(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  const groups = cat === 'fav' ? [['fav', L]] : Object.keys(RP_GROUPS).map(g => [g, L.filter(R => R.g === g)]).filter(g => g[1].length);
  return `<div class="page rpx"><section class="rpx-hero"><div><h1>${isAr() ? 'التقارير' : 'Reports'} <span class="rp-cnt">${RP.length}</span></h1><p>${isAr() ? 'رؤى مستوى الخدمة وعبء العمل وسير العمل والمخرجات في مكان واحد — من النظرة التنفيذية حتى السجلات التفصيلية.' : 'SLA, workload, workflow and output insight in one place — from executive overviews to the underlying records.'}</p></div><span class="rpx-upd"><i></i>${isAr() ? 'آخر تحديث' : 'Data refreshed'} <b>${upd}</b></span></section>
    <div class="rpx-bar"><label class="rpx-s">${ic('search', 's')}<input id="rpq" placeholder="${esc(isAr() ? 'ابحث في التقارير…' : 'Search reports…')}" value="${esc(S.rpq || '')}"></label>
      <div class="rpx-chips"><button class="${cat === 'all' ? 'on dark' : ''}" data-rpcat="all">${isAr() ? 'الكل' : 'All'}</button><button class="${cat === 'fav' ? 'on dark' : ''}" data-rpcat="fav">★ ${isAr() ? 'المفضلة' : 'Favourites'}</button>${Object.keys(RP_GROUPS).map(g => `<button class="${cat === g ? 'on dark' : ''}" data-rpcat="${g}"><span class="muted">${g}.</span> ${esc(isAr() ? RP_GROUPS[g].ar : RP_GROUPS[g].en)}</button>`).join('')}</div>
      <span class="rpx-n">${L.length} ${isAr() ? 'تقارير' : 'reports'}</span></div>
    ${groups.map(([g, items]) => { const G = RP_GROUPS[g]; return `<section class="rpx-grp">${G ? `<div class="rpx-gh"><span class="rpx-gl" style="background:${G.color}">${g}</span><div class="grow"><h2>${esc(isAr() ? G.ar : G.en)}${G.tag ? `<span class="rpx-tag" style="color:${G.color};background:${G.soft}">${esc(isAr() ? G.tag[1] : G.tag[0])}</span>` : ''}</h2><p>${isAr() ? 'المستخدمون' : 'Who uses it'}: ${esc(isAr() ? G.whoAr : G.who)}</p></div><span class="rpx-n">${items.length} ${isAr() ? 'تقارير' : items.length > 1 ? 'reports' : 'report'}</span></div>` : ''}
      <div class="rpx-cards">${items.map(R => { const GG = RP_GROUPS[R.g], f = fav.includes(R.id); return `<div class="rpx-card" data-go="rep-${R.id}" role="link" tabindex="0"><div class="rpx-ct"><span class="rpx-ic" style="background:${GG.soft};color:${GG.color}">${ic(R.icon)}</span><button class="rpx-star ${f ? 'on' : ''}" data-rpfav="${R.id}" aria-label="${f ? 'Remove from favourites' : 'Add to favourites'}">${f ? '★' : '☆'}</button></div><b>${esc(isAr() ? R.ar : R.en)}</b><p>${esc(isAr() ? R.descAr : R.desc)}</p><small>${R.kpis.length} KPIs · ${R.charts.length} ${R.charts.length > 1 ? 'charts' : 'chart'}</small></div>`; }).join('')}</div></section>`; }).join('') || `<div class="card">${cat === 'fav' ? emptyState({ icon: 'flag', orbit: ['chart', 'tbl', 'clock', 'users', 'spark'], title: L3('No favourites yet', 'لا توجد تقارير مفضلة بعد'), text: L3('Star the reports you check often — SLA, workload, cycle time — and they will wait for you here.', 'ضع نجمة على التقارير التي تتابعها كثيراً، مثل مستوى الخدمة والعبء وزمن الدورة، لتجدها هنا.'), ctas: [{ label: L3('Browse all reports', 'تصفح كل التقارير'), icon: 'chart', kind: 'pri', attrs: 'data-es="rp-all"' }] }) : emptyState({ icon: 'search', orbit: ['chart', 'tbl', 'filter', 'clock'], title: L3('No reports match', 'لا تقارير مطابقة'), text: L3('Try another word, such as SLA, workload or a report type.', 'جرّب كلمة أخرى مثل مستوى الخدمة أو العبء أو نوع التقرير.'), ctas: [{ label: L3('Show all reports', 'عرض كل التقارير'), icon: 'x', kind: 'pri', attrs: 'data-es="rp-all"' }] })}</div>`}</div>`;
}

/* ---------- report page ---------- */
function rpInsight(a) {
  const d = rpDone(a), met = rpPct(d.filter(x => x.slaMet).length, d.length), bt = [...rpGroupBy(d, x => x.type)].map(([k, v]) => [k, rpPct(v.filter(x => x.slaMet).length, v.length), v.length]).filter(r => r[2] >= 3).sort((p, q) => p[1] - q[1]);
  const st = RP_STAGES.map((_, i) => rpAvg(d.filter(x => i < 5 || x.sd[5]), x => x.sd[i]) || 0), si = st.indexOf(Math.max(...st)), late = a.filter(x => x.late).length, L = [];
  if (met != null) L.push(`SLA attainment is ${Math.round(met)}% against a 90% target.`); if (bt[0]) L.push(`Weakest report type: ${TYPES[bt[0][0]].en} (${Math.round(bt[0][1])}%).`);
  if (d.length) L.push(`Most time is spent in ${rpStg(si)} (${st[si].toFixed(1)} days on average).`); if (late) L.push(`${late} open task${late > 1 ? 's are' : ' is'} past SLA now.`);
  return L;
}
function repDetail(id) {
  const R = RP.find(x => x.id === id); if (!R) return repCatalog();
  const D = S.rpDrill && S.rpDrill.r === id ? S.rpDrill : null, G = RP_GROUPS[R.g], F = rpF(), a = rpFiltered(R), cmp = F.cmp === 'prev' && R.dk && F.per !== 'all', b = cmp ? rpFiltered(R, true) : null, ro = role(), all = rpScope();
  const types = [...new Set(all.map(x => x.type))], offs = rpOffs(all), views = (LS.get('rpviews', {})[R.id] || []);
  const sel = (k, lab, opts, dis) => `<label class="rpx-sel ${F[k] !== opts[0][0] ? 'set' : ''} ${dis ? 'dis' : ''}"><span>${esc(lab)}</span><select data-rpf="${k}" ${dis ? 'disabled' : ''}>${opts.map(o => `<option value="${o[0]}" ${F[k] === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>${ic('down', 's')}</label>`;
  const scopeLbl = ro === 'director' ? (isAr() ? 'المدير — ' : 'Director — ') + me().dept : ro === 'officer' ? (isAr() ? 'أخصائي — مهامي فقط' : 'Officer — my tasks only') : (ro === 'dm' ? 'Division Manager' : 'Team Lead') + ' — ' + me().dept;
  /* table */
  const tb = R.table, m = rpGroupBy(tb.src ? tb.src(a) : a, tb.by); let rows = [...m].map(([k, v]) => [tb.lbl ? tb.lbl(k) : k, tb.cols.map(c => c[1](v)), v]);
  const sk = S.rpSort && S.rpSort.r === R.id ? S.rpSort : { c: tb.order ? -1 : 0, d: -1 };
  if (sk.c === -1 && tb.order) rows.sort((p, q) => tb.order.indexOf(p[0]) - tb.order.indexOf(q[0])); else rows.sort((p, q) => { const x = sk.c === -1 ? p[0] : p[1][sk.c], y = sk.c === -1 ? q[0] : q[1][sk.c]; return (x > y ? 1 : x < y ? -1 : 0) * sk.d; });
  const tq = (S.rptq || '').toLowerCase(); if (tq) rows = rows.filter(r => String(r[0]).toLowerCase().includes(tq));
  const allRows = tb.src ? tb.src(a) : a, tot = tb.cols.map(c => { try { return c[1](allRows.filter(x => { const k = tb.by(x); return k || k === 0; })); } catch (e) { return null; } });
  S._rpCsv = [[tb.h, ...tb.cols.map(c => c[0])], ...rows.map(r => [r[0], ...r[1].map((v, i) => rpFmt(v, tb.cols[i][2]))]), ['Total', ...tot.map((v, i) => tb.cols[i][2] === 'num' || tb.cols[i][2] === 'sar' ? rpFmt(v, tb.cols[i][2]) : rpFmt(v, tb.cols[i][2]))]];
  const delta = (k, v) => { if (!cmp || v == null || typeof v !== 'number') return ''; const pv = k[1](b); if (pv == null || !pv || k[0].includes('now')) return ''; const ch = (v - pv) / Math.abs(pv) * 100, good = k[5] === 'down' ? ch <= 0 : ch >= 0; return `<div class="rpk-d ${Math.abs(ch) < .5 ? '' : good ? 'up' : 'dn'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(0)}% <span>${isAr() ? 'عن الفترة السابقة' : 'vs previous period'}</span></div>`; };
  const upd = new Intl.DateTimeFormat(loc(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  return `<div class="page rpx">
    <header class="rpd-h"><button class="rpd-back" data-back="reports" aria-label="${isAr() ? 'رجوع' : 'Back'}" title="${isAr() ? 'رجوع' : 'Back'}">${ic('back')}</button><span class="rpx-ic lg" style="background:${G.soft};color:${G.color}">${ic(R.icon, 'l')}</span>
      <div class="grow"><div class="rpd-crumb"><button data-go="reports">${isAr() ? 'التقارير' : 'Reports'}</button><span>/</span><button data-go="reports" data-rpcatgo="${R.g}">${esc(isAr() ? G.ar : G.en)}</button></div><h1>${esc(isAr() ? R.ar : R.en)}</h1><p>${esc(isAr() ? R.descAr : R.desc)}</p></div>
      <div class="rpd-acts"><button class="btn" data-rprefresh title="${isAr() ? 'تحديث' : 'Refresh'}">${ic('refresh', 's')}<span class="muted">${isAr() ? 'محدث' : 'Updated'}</span> <b>${upd}</b></button><button class="btn" data-rpdef="${R.id}">${ic('info', 's')}${isAr() ? 'التعريفات' : 'Definitions'}</button><button class="btn" data-rpsched>${ic('clock', 's')}${isAr() ? 'جدولة' : 'Schedule'}</button><button class="btn pri" data-rpexp="${R.id}">${ic('dl', 's')}${isAr() ? 'تصدير' : 'Export'}${ic('down', 's')}</button></div></header>
    <div class="rpd-scope"><span>${ic('lock', 's')} ${isAr() ? 'العرض بصفة' : 'Viewing as'} <b class="rpd-pill">${esc(scopeLbl)}</b></span><span class="muted tiny">${isAr() ? 'الوصول' : 'Access'}: ${esc(isAr() ? RP_GROUPS[R.g].whoAr : RP_GROUPS[R.g].who)}</span><span class="grow"></span>
      <span class="muted tiny">${isAr() ? 'العرض المحفوظ' : 'Saved view'}</span><select class="rpd-view" data-rpview="${R.id}"><option value="">${isAr() ? 'العرض الافتراضي' : 'Default view'}</option>${views.map((v, i) => `<option value="${i}" ${S.rpViewSel === R.id + ':' + i ? 'selected' : ''}>${esc(v.n)}</option>`).join('')}</select><button class="btn sm" data-rpsave="${R.id}">${ic('plus', 's')}${isAr() ? 'حفظ العرض' : 'Save view'}</button></div>
    <div class="card rpd-filt">${sel('per', isAr() ? 'الفترة' : 'Period', [['12m', isAr() ? 'آخر 12 شهراً' : 'Last 12 months'], ['90d', isAr() ? 'آخر 90 يوماً' : 'Last 90 days'], ['30d', isAr() ? 'آخر 30 يوماً' : 'Last 30 days'], ['all', isAr() ? 'كل الأوقات' : 'All time']], !R.dk)}
      
      ${sel('type', isAr() ? 'نوع التقرير' : 'Report type', [['all', isAr() ? 'كل الأنواع' : 'All types'], ...types.map(k => [k, tyl(k)])])}
      ${ro !== 'officer' && !R.noOfficer ? sel('off', isAr() ? 'الأخصائي' : 'Officer', [['all', isAr() ? 'كل الأخصائيين' : 'All officers'], ...offs.map(o => [o, rpOff(o)])]) : ''}
      ${sel('st', t('Status'), [['all', isAr() ? 'كل الحالات' : 'All statuses'], ['open', isAr() ? 'مفتوحة' : 'Open'], ['done', isAr() ? 'منجزة' : 'Completed']])}
      ${sel('cmp', isAr() ? 'مقارنة' : 'Compare', [['none', isAr() ? 'بدون مقارنة' : 'No comparison'], ['prev', isAr() ? 'الفترة السابقة' : 'Previous period']], !R.dk || F.per === 'all')}
      ${D ? `<button class="rpd-chip" data-rpundrill title="${isAr() ? 'إزالة' : 'Clear drill-down'}">${isAr() ? 'تصفية' : 'Drill-down'}: ${esc(D.k)} ${ic('x', 's')}</button>` : ''}
      ${Object.entries(F).some(([k, v]) => ({ per: '12m', cmp: 'none' }[k] || 'all') !== v) ? `<button class="btn sm ghost" data-rpclear>${ic('x', 's')}${isAr() ? 'إعادة ضبط' : 'Reset'}</button>` : ''}</div>
    <div class="rpd-kpis">${R.kpis.map(k => { const v = k[1](a); return `<div class="rpk"><div class="rpk-l"><span>${esc(k[0])}</span>${k[3] ? `<span class="rpk-i" title="${esc(k[3])}">${ic('info', 's')}</span>` : ''}</div><div class="rpk-v">${k[2] === 'txt' ? `<span class="txt">${esc(v)}</span>` : rpFmt(v, k[2])}</div>${delta(k, v)}${!cmp && k[4] ? `<div class="rpk-d">${isAr() ? 'المستهدف' : 'Target'} ${k[4]}%</div>` : ''}</div>`; }).join('')}</div>
    <div class="rpd-sec"><span>${isAr() ? 'رؤى' : 'Insights'}</span><span class="row" style="gap:14px"><button class="lnk2 ai" data-rpai="${R.id}">${SPARK(12)}${isAr() ? 'لخّص بالذكاء الاصطناعي' : 'Summarise with AI'}</button><button class="lnk2" data-rpcharts>${ic(S.rpHide ? 'right' : 'down', 's')}${S.rpHide ? (isAr() ? 'إظهار الرسوم' : 'Show charts') : (isAr() ? 'إخفاء الرسوم' : 'Hide charts')}</button></span></div>
    ${S.rpHide ? '' : `<div class="rpd-charts n${R.charts.length}">${R.charts.map((c, i) => rpChart(R, c, i, D && D.c === i ? rpFiltered(Object.assign({}, R, { id: '_' })) : a, G.color)).join('')}</div>`}
    <div class="card rpd-rec"><div class="rpd-rh"><h3>${isAr() ? 'السجلات' : 'Records'} <span>${rows.length} ${isAr() ? 'صف' : 'rows'}</span></h3>${D ? `<button class="rpd-chip" data-rpundrill>${esc(D.k)} ${ic('x', 's')}</button>` : ''}<span class="grow"></span><label class="rpx-s sm">${ic('search', 's')}<input id="rptq" placeholder="${esc(isAr() ? 'ابحث في السجلات…' : 'Search records…')}" value="${esc(S.rptq || '')}"></label></div>
      <div class="rpd-tw"><table class="rpd-t"><thead><tr><th data-rpsort="${R.id}|-1" class="${sk.c === -1 ? 'on' : ''}">${esc(tb.h)}${sk.c === -1 ? (sk.d > 0 ? ' ▲' : ' ▼') : ''}</th>${tb.cols.map((c, i) => `<th class="n ${sk.c === i ? 'on' : ''}" data-rpsort="${R.id}|${i}">${esc(c[0])}${sk.c === i ? (sk.d > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td>${r[1].map((v, i) => `<td class="n">${rpFmt(v, tb.cols[i][2])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${tb.cols.length + 1}">${emptyState({ icon: 'tbl', orbit: ['filter', 'search', 'chart'], title: L3('No records', 'لا سجلات'), text: L3('No tasks match the current filters for this table.', 'لا مهام تطابق عوامل التصفية الحالية لهذا الجدول.'), ctas: [{ label: L3('Reset filters', 'إعادة تعيين التصفية'), icon: 'refresh', attrs: 'data-rpclear' }], size: 'sm' })}</td></tr>`}</tbody>
      ${rows.length > 1 ? `<tfoot><tr><td>${isAr() ? 'الإجمالي' : 'Total'}</td>${tot.map((v, i) => `<td class="n">${rpFmt(v, tb.cols[i][2])}</td>`).join('')}</tr></tfoot>` : ''}</table></div></div>
    <div class="rpd-sec" style="margin-top:22px"><span>${isAr() ? 'تقارير ذات صلة' : 'Related reports'}</span></div>
    <div class="rpd-rel">${RP.filter(x => x.id !== R.id && (x.g === R.g || ['overview', 'sla'].includes(x.id))).slice(0, 5).map(x => `<button data-go="rep-${x.id}">${ic(x.icon, 's')}${esc(isAr() ? x.ar : x.en)}</button>`).join('')}</div>
    <p class="note">${isAr() ? 'السجل التاريخي (12 شهراً) بيانات تجريبية مولدة، تضاف إليها المهام الحالية.' : 'Twelve months of generated sample history plus the live tasks in this app. Business-day SLA; pauses excluded.'}</p></div>`;
}

/* ---------- interactions ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rpcat],[data-rpfav],[data-rpd],[data-rpundrill],[data-rpsort],[data-rpcharts],[data-rpcsv],[data-rpexp],[data-rprefresh],[data-rpsched],[data-rpclear],[data-rpdef],[data-rpai],[data-rpsave],[data-rpcatgo]'); if (!b) return; const d = b.dataset;
  if (d.rpfav) { e.stopPropagation(); const f = rpFav(), i = f.indexOf(d.rpfav); i >= 0 ? f.splice(i, 1) : f.push(d.rpfav); LS.set('rpfav', f); render(); return; }
  if (d.rpcatgo) { S.rpcat = d.rpcatgo; return; }
  if (d.rpcat) { S.rpcat = d.rpcat; render(); return; }
  if (d.rpd) { const [r, c, ...k] = d.rpd.split('|'), key = k.join('|'), cur = S.rpDrill; S.rpDrill = cur && cur.r === r && cur.c === +c && cur.k === key ? null : { r, c: +c, k: key }; render(); return; }
  if (b.hasAttribute('data-rpundrill')) { S.rpDrill = null; render(); return; }
  if (d.rpsort) { const [r, c] = d.rpsort.split('|'), cur = S.rpSort; S.rpSort = { r, c: +c, d: cur && cur.r === r && cur.c === +c ? -cur.d : -1 }; render(); return; }
  if (b.hasAttribute('data-rpcharts')) { S.rpHide = !S.rpHide; render(); return; }
  if (b.hasAttribute('data-rprefresh')) { RP_DATA = null; render(); toast(isAr() ? 'تم تحديث البيانات' : 'Data refreshed', 'refresh'); return; }
  if (b.hasAttribute('data-rpclear')) { S.rpf = null; S.rpDrill = null; S.rpViewSel = null; render(); return; }
  if (d.rpexp) { pop(b, `<div class="menu" style="padding:4px 0"><button data-rpcsv="${d.rpexp}">${ic('table')}${isAr() ? 'Excel (CSV)' : 'Excel (CSV)'}</button><button onclick="closePop();window.print()">${ic('pdf')}${isAr() ? 'PDF / طباعة' : 'PDF / Print'}</button></div>`, 200); return; }
  if (d.rpcsv) { closePop(); saveFile('report-' + d.rpcsv + '.csv', S._rpCsv.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')); return; }
  if (d.rpdef) { const R = RP.find(x => x.id === d.rpdef); modal(`${mh(isAr() ? 'التعريفات' : 'Definitions')}<div class="modal-b"><dl class="rpd-defs">${R.kpis.map(k => `<div><dt>${esc(k[0])}</dt><dd>${esc(k[3] || '—')}${k[4] ? ` ${isAr() ? 'المستهدف' : 'Target'}: ${k[4]}%.` : ''}</dd></div>`).join('')}<div><dt>SLA</dt><dd>${isAr() ? 'أيام عمل، تُستثنى فترات الإيقاف.' : 'Business days from receipt to publication in Tamkeen+, excluding paused time.'}</dd></div></dl></div><div class="modal-f"><button class="btn" data-close>${isAr() ? 'إغلاق' : 'Close'}</button></div>`); return; }
  if (d.rpai) { const R = RP.find(x => x.id === d.rpai), L = rpInsight(rpFiltered(R)); modal(`${mh((isAr() ? 'ملخص: ' : 'AI summary — ') + (isAr() ? R.ar : R.en), SPARK(18))}<div class="modal-b"><ul class="rlist">${L.map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="tiny muted">${isAr() ? 'مولّد من البيانات المفلترة الحالية.' : 'Generated from the data under the current filters.'}</div></div><div class="modal-f"><button class="btn" data-close>${isAr() ? 'إغلاق' : 'Close'}</button></div>`); return; }
  if (d.rpsave) { modal(`${mh(isAr() ? 'حفظ العرض' : 'Save this view')}<div class="modal-b"><label class="lbl">${isAr() ? 'الاسم' : 'Name'}</label><input class="in" id="rvn" placeholder="${isAr() ? 'مثال: PSD — آخر 90 يوماً' : 'e.g. PSD — last 90 days'}" autofocus><div class="tiny muted" style="margin-top:6px">${isAr() ? 'يحفظ الفلاتر الحالية' : 'Saves the current filters'}</div></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="rvok">${isAr() ? 'حفظ' : 'Save'}</button></div>`); $('#rvok').onclick = () => { const n = $('#rvn').value.trim() || 'My view', all = LS.get('rpviews', {}); (all[d.rpsave] = all[d.rpsave] || []).push({ n, f: Object.assign({}, rpF()) }); LS.set('rpviews', all); S.rpViewSel = d.rpsave + ':' + (all[d.rpsave].length - 1); closeModal(); toast(isAr() ? 'حُفظ العرض' : 'View saved'); render(); }; return; }
  if (b.hasAttribute('data-rpsched')) { modal(`${mh(isAr() ? 'جدولة التقرير' : 'Schedule this report')}<div class="modal-b"><label class="lbl">${isAr() ? 'التكرار' : 'Frequency'}</label><select class="in" id="rsf"><option>${isAr() ? 'أسبوعياً — الأحد 8:00' : 'Weekly — Sunday 08:00'}</option><option>${isAr() ? 'شهرياً — أول يوم عمل' : 'Monthly — first business day'}</option></select><label class="lbl" style="margin-top:10px">${isAr() ? 'المستلمون' : 'Recipients'}</label><input class="in" value="${esc(nm(S.me))}"><div class="tiny muted" style="margin-top:8px">${isAr() ? 'يُرسل كملف Excel عبر Outlook.' : 'Sent as an Excel attachment through Outlook.'}</div></div><div class="modal-f"><button class="btn" data-close>${esc(t('Cancel'))}</button><button class="btn pri" id="rsok">${isAr() ? 'جدولة' : 'Schedule'}</button></div>`); $('#rsok').onclick = () => { closeModal(); toast(isAr() ? 'تمت الجدولة' : 'Report scheduled'); }; }
});
document.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('.rpx-card'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(c.dataset.go); } });
document.addEventListener('change', e => {
  const s = e.target.closest('[data-rpf]'); if (s) { rpF()[s.dataset.rpf] = s.value; S.rpViewSel = null; render(); return; }
  const v = e.target.closest('[data-rpview]'); if (v) { const L = LS.get('rpviews', {})[v.dataset.rpview] || []; if (v.value === '') { S.rpf = null; S.rpViewSel = null; } else { S.rpf = Object.assign({}, L[+v.value].f); S.rpViewSel = v.dataset.rpview + ':' + v.value; } render(); }
});
document.addEventListener('input', e => {
  const id = e.target.id; if (id !== 'rpq' && id !== 'rptq') return; S[id] = e.target.value; clearTimeout(S._rpt);
  S._rpt = setTimeout(() => { const p = e.target.selectionStart; render(); const i = $('#' + id); if (i) { i.focus(); i.setSelectionRange(p, p); } }, 200);
});
