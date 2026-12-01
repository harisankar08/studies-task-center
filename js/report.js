/* Report repository — read-only "view mode" of completed reports.
   Section structure, field labels and table columns follow the SIDF report designs:
   PSD Full Technical Report (FTR v2 · View Mode EPC), PSD Civil Report (View), MSD Product Report (View Mode – Default).
   FMR reuses the Product/market structure; other types use a generic structure. All figures are generated sample data. */

const RV_PRODS = [
  [['Ordinary Portland Cement', '2523.29', 'Tonne'], ['Low-carbon blended cement', '2523.90', 'Tonne'], ['Clinker', '2523.10', 'Tonne']],
  [['PP homopolymer compound', '3902.10', 'Tonne'], ['PP copolymer compound', '3902.30', 'Tonne']],
  [['Canned vegetables', '2005.99', 'Tonne'], ['Fruit jams & preserves', '2007.99', 'Tonne']],
  [['BOPP flexible film', '3920.20', 'Tonne'], ['PE shrink film', '3920.10', 'Tonne']],
  [['ERW steel pipes', '7306.30', 'Tonne'], ['API 5L line pipe', '7305.11', 'Tonne']],
  [['Date paste', '2008.99', 'Tonne'], ['Date syrup', '1702.90', 'Litre']],
  [['Film-coated tablets', '3004.90', 'Unit'], ['Hard capsules', '3004.90', 'Unit']],
  [['UHT milk — 1L', '0401.20', 'Litre'], ['Laban — 2L', '0403.90', 'Litre']],
  [['Aluminium extruded profiles', '7604.29', 'Tonne'], ['Aluminium billets', '7601.20', 'Tonne']],
  [['Solar float glass 3.2 mm', '7007.19', 'm²'], ['AR-coated solar glass', '7007.19', 'm²']],
];
const RV_PEERS = ['Saudi Cement Co.', 'Arabian Industrial Group', 'Gulf National Industries', 'Al-Watania Manufacturing', 'Eastern Province Industries', 'Najd Industrial Co.'];
const RV_COUNTRIES = ['Germany', 'Italy', 'China', 'Japan', 'Switzerland', 'Saudi Arabia'];
const RV_EN = { FTR: 'Full Technical Report', Civil: 'Civil Report', Product: 'Product Report', FMR: 'Full Marketing Report', Safety: 'Safety Report', IR: 'Investment Review', 'Econ.': 'Economic Study' };

function rvRand(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const rvN = (v, d = 0) => (v == null || v === '' ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
const rvD = iso => fdate(iso, { day: '2-digit', month: 'short', year: 'numeric' });

/* ---------- read-only building blocks ---------- */
function rTbl(cols, rows, o = {}) {
  const al = c => Array.isArray(c) && c[1] === 'n' ? ' class="n"' : '', lab = c => Array.isArray(c) ? c[0] : c;
  const head = o.group ? `<tr>${o.group.map(g => `<th colspan="${g[1]}" class="${g[2] || ''}">${esc(g[0])}</th>`).join('')}</tr>` : '';
  return `<div class="rt-wrap"><table class="rtab${o.cls ? ' ' + o.cls : ''}"><thead>${head}<tr>${cols.map(c => `<th${al(c)}>${esc(lab(c))}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r._tot ? ' class="tot"' : ''}>${(r._tot ? r.cells : r).map((v, i) => `<td${al(cols[i])}>${v == null ? '—' : v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const rTot = cells => ({ _tot: 1, cells });
function rKv(pairs, cols = 4) { return `<dl class="rkv c${cols}">${pairs.map(p => `<div${p[2] ? ` class="${p[2]}"` : ''}><dt>${esc(p[0])}</dt><dd>${p[1] == null || p[1] === '' ? '—' : p[1]}</dd></div>`).join('')}</dl>`; }
const rSub = (t, extra) => `<div class="rsub"><h3>${esc(t)}</h3>${extra || ''}</div>`;
const rTxt = t => `<p class="rtxt">${esc(t)}</p>`;
const rSrc = s => `<span class="rsrc" title="${esc('Pulled from ' + s + ' at submission')}">${ic('link', 's')}${esc(s)}</span>`;
const rCmt = (by, t) => `<div class="rcmt"><div class="rcmt-h">${av(by, 'sm')}<b>${esc(nm(by))}</b><span class="muted">· ${isAr() ? 'تعليق المُعِد' : 'Analyst comment'}</span></div><div>${esc(t)}</div></div>`;
const rCond = (t, items) => `<div class="rcond"><div class="rcond-h">${ic('flag', 's')}${esc(t)} <span class="muted">(${items.length})</span></div><ol>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ol></div>`;
const rTag = (t, k) => `<span class="rtag ${k || ''}">${esc(t)}</span>`;
const rRate = v => rTag(v, { Low: 'ok', Satisfactory: 'ok', Good: 'ok', Medium: 'warn', High: 'err', Moderate: 'warn' }[v] || '');
function rBars(labels, vals, o = {}) {
  const W = 640, H = 180, pb = 26, pt = 18, mx = Math.max(...vals) * 1.15 || 1, bw = Math.min(46, (W - 40) / vals.length * .55), x = i => 30 + (i + .5) * (W - 40) / vals.length;
  return `<svg class="rchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'chart')}">${[0, .5, 1].map(f => `<line x1="30" x2="${W - 10}" y1="${pt + (H - pt - pb) * (1 - f)}" y2="${pt + (H - pt - pb) * (1 - f)}" stroke="#E7EAE3"/>`).join('')}${vals.map((v, i) => { const h = (H - pt - pb) * v / mx, fc = o.split != null && i >= o.split; return `<rect x="${x(i) - bw / 2}" y="${H - pb - h}" width="${bw}" height="${h}" rx="3" fill="${fc ? '#BBD6A9' : '#699843'}"><title>${esc(labels[i])}: ${rvN(v)}${o.unit || ''}</title></rect><text x="${x(i)}" y="${H - pb - h - 5}" text-anchor="middle" font-size="11" fill="#474D43">${rvN(v)}${o.unit || ''}</text><text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#868D80">${esc(labels[i])}</text>`; }).join('')}</svg>${o.split != null ? `<div class="row tiny muted" style="gap:14px;margin-top:4px"><span class="row" style="gap:5px"><i class="lgd" style="background:#699843"></i>${isAr() ? 'فعلي' : 'Historical'}</span><span class="row" style="gap:5px"><i class="lgd" style="background:#BBD6A9"></i>${isAr() ? 'متوقع' : 'Forecast'}</span></div>` : ''}`;
}

/* ---------- model: one completed report built from a library record ---------- */
function rvModel(x) {
  const r = rvRand(x.id), c = CLIENTS[x.client], pd = PEOPLE[x.by] || {}, dept = pd.dept || (['FTR', 'Civil', 'Safety', 'IR'].includes(x.type) ? 'PSD' : 'MSD');
  const prods = RV_PRODS[x.client] || RV_PRODS[0], ap = new Date(x.approved), dd = n => new Date(ap.getTime() - n * DAY).toISOString();
  return { x, r, c, dept, prods, tl: dept === 'PSD' ? 'u-khalid' : 'u-reem', dm: dept === 'PSD' ? 'u-ahmed' : 'u-huda',
    pid: 'SAU-' + (4000 + Math.floor(r() * 900)), loanId: String(4700 + Math.floor(r() * 280)), ver: x.ver.replace('v', ''),
    prepOn: dd(9), revOn: dd(5), apprOn: x.approved, capex: Math.round(c.loan * 1.45 * 1000), year: +x.year };
}

function rvContext(m) {
  const { x, c } = m, typ = RV_EN[x.type] || x.type;
  const extra = x.type === 'FTR' ? [['Loan type', 'Project Finance'], ['Purpose of project', 'Expansion'], ['Project scope', 'New M&E · Storage & warehousing'], ['Implementation status', 'Concept / feasibility']] : [];
  return `<section class="card rv-head" id="rs-context">
    <div class="rv-h1"><div><div class="eyebrow">${esc(typ)} · ${isAr() ? 'الإصدار' : 'Version'} ${esc(m.ver)}</div><h1>${esc(x.title)}</h1><div class="muted">${esc(c.en)} · ${esc(c.city)}</div></div>
      <div class="rv-ar" dir="rtl" lang="ar"><div class="eyebrow">اسم المشروع</div><b>${esc(c.ar)}</b></div></div>
    <div class="row wrap" style="gap:6px;margin:12px 0 16px">${rTag(isAr() ? 'معتمد' : 'Approved', 'ok')}${rTag(isAr() ? 'للعرض فقط' : 'Read-only')}${rTag(m.dept === 'PSD' ? (isAr() ? 'الدراسات الفنية' : 'Project Studies (PSD)') : (isAr() ? 'الدراسات التسويقية' : 'Market Studies (MSD)'))}</div>
    ${rKv([['Project ID', m.pid], ['Loan ID', m.loanId], ['Sector', esc(c.sector)], ['Loan application', esc(c.la)], ...extra.map(e => [e[0], esc(e[1])])], 4)}
    <div class="rv-sign">${[['Prepared by', x.by, m.prepOn], ['Reviewed by', m.tl, m.revOn], ['Approved by', m.dm, m.apprOn]].map(s => `<div><div class="eyebrow">${s[0]}</div><div class="row" style="gap:8px">${av(s[1], 'sm')}<b>${esc(nm(s[1]))}</b></div><div class="tiny muted">${esc(ptitle(s[1]))} · ${rvD(s[2])}</div></div>`).join('')}</div>
  </section>`;
}

/* ---------- PSD · Full Technical Report ---------- */
function rvFTR(m) {
  const { r, c, x, prods } = m, cap = m.capex, by = x.by;
  const shares = [['Building & civil works', .22], ['Industrial safety', .03], ['Machinery & equipment', .46], ['Transportation vehicles', .04], ['Office furniture', .01], ['IT software & equipment', .02], ['Pre-operating expenses', .08]];
  const acc = shares.map(s => { const sp = Math.round(cap * s[1]), p = Math.round(sp * (.9 + r() * .1)); return [s[0], sp, p]; }), tS = acc.reduce((a, b) => a + b[1], 0), tP = acc.reduce((a, b) => a + b[2], 0), nf = Math.round(tP * .04);
  const cpTxt = ['Prior to signing the Loan Agreement, the borrower to submit an amended Land Lease Agreement covering the full loan tenor.', 'Prior to first disbursement, the borrower to submit the signed EPC contract with performance guarantees acceptable to SIDF.'];
  return [
    ['background', 'Project Background', 'خلفية المشروع', rSub('Location', rSrc('MCI')) + rKv([['Site', esc(c.city)], ['Plot area (m²)', rvN(20000 + Math.floor(r() * 40000))], ['Land type', 'MODON lease'], ['Utilities', 'Power · water · gas available']], 4)
      + rSub('Project rationale') + rTxt(`${c.en} is expanding capacity to serve unmet domestic demand for ${prods[0][0].toLowerCase()} and to replace imports. The expansion uses proven technology and the existing site infrastructure, reducing implementation risk.`)
      + rSub('History of the company and business activities', rSrc('MCI')) + rTxt(`Established in ${2004 + Math.floor(r() * 10)}, the company operates one production line in ${c.city} and supplies the Saudi and GCC markets. Management has delivered two prior expansions on schedule.`)
      + rSub('Previously financed projects') + rTbl(['Loan ID', 'Project', ['Loan amount (SR M)', 'n'], 'Year', 'Status'], [[String(3100 + Math.floor(r() * 400)), 'Line 1 construction', rvN(Math.round(c.loan * .4)), String(m.year - 8), rTag('Fully repaid', 'ok')], [String(3600 + Math.floor(r() * 400)), 'Debottlenecking', rvN(Math.round(c.loan * .12)), String(m.year - 3), rTag('Performing', 'ok')]])
      + rCmt(by, 'Background verified against MCI records and site visit. No adverse findings.')],
    ['products', 'Products and Application', 'المنتجات والاستخدامات', `<div class="rinfo">${ic('info', 's')}Product Report is generated only for products that require a market study.</div>` + `<div class="rprods">${prods.map((p, i) => `<div class="rprod"><span class="rnum">${i + 1}</span>${rKv([['Product name', esc(p[0])], ['HS code', p[1]], ['UOM', p[2]], ['Source', rSrc('MCI')], ['Description & uses', esc(`Used by ${['construction', 'industrial', 'consumer', 'export'][i % 4]} customers; conforms to applicable SASO standards.`), 'span2']], 4)}</div>`).join('')}</div>` + rSub('Market overview') + rTxt('Domestic demand has grown at a mid-single-digit CAGR over the last three years, supported by giga-project construction and import substitution under the National Industrial Strategy.')],
    ['policy', 'SIDF Lending Policy', 'سياسة الإقراض', rTbl(['Policy criterion', 'Assessment', 'Remarks'], [['Eligible industrial activity', rTag('Compliant', 'ok'), 'Activity listed under MIM eligible sectors'], ['Industry 4.0 readiness', rTag('Compliant', 'ok'), 'DCS, MES and predictive maintenance in scope'], ['Local content', rTag('Compliant', 'ok'), `${30 + Math.floor(r() * 20)}% local content in M&E and services`], ['Sponsor equity contribution', rTag('Compliant', 'ok'), 'Equity ≥ 25% of financeable CapEx']]) + rCmt(by, 'Project meets SIDF lending policy; no exceptions requested.')],
    ['submission', 'Sponsor Submission', 'تقديم المستثمر', rKv([['Quality of submission', rRate('Good')], ['Completeness', '100% of mandatory documents'], ['Clarifications raised', '3 (all closed)'], ['Submission date', rvD(m.prepOn)]], 4)],
    ['standards', 'Saudi & International Standards', 'المواصفات القياسية', rTbl(['Standard description', 'Standard no.', 'Specification'], prods.map((p, i) => [esc(p[0] + ' — product specification'), ['SASO GSO 1914', 'ASTM C150', 'SASO 2870', 'ISO 9001'][i % 4], 'Selected from SASO catalogue']))],
    ['licenses', 'Regulatory Licenses and Permits', 'التراخيص والتصاريح', rSub('Industrial license', rSrc('MIM')) + rKv([['Factory name', esc(c.en)], ['Factory ID', 'FAC-' + (10000 + Math.floor(r() * 9000))], ['License number', String(421000000 + Math.floor(r() * 99999))], ['License type', 'Final'], ['Issue date', rvD(new Date(m.year - 2, 4, 14).toISOString())], ['Expiration date', rvD(new Date(m.year + 3, 4, 14).toISOString())], ['City', esc(c.city)], ['No. of labourers', rvN(150 + Math.floor(r() * 400))], ['Investment (SR)', rvN(cap * 1000)]], 3)
      + rTbl(['Product', 'HS code', 'ISIC code', 'UOM', ['Licensed capacity', 'n']], prods.map(p => [esc(p[0]), p[1], String(2390 + Math.floor(r() * 9)), p[2], rvN(50000 + Math.floor(r() * 500000))])) + rCond('Loan condition — Industrial', [cpTxt[0]])],
    ['process', 'Manufacturing Process', 'عملية التصنيع', prods.slice(0, 2).map(p => rSub(p[0]) + rKv([['Company name', esc(c.en)], ['Relevant experience', `${8 + Math.floor(r() * 12)} years`], ['Total annual capacity', rvN(80000 + Math.floor(r() * 400000)) + ' ' + p[2]], ['Expected commercial start-up', 'Q' + (1 + Math.floor(r() * 4)) + ' ' + (m.year + 2)]], 4) + rTbl([['Seq.', 'n'], 'Process name', 'Process details'], ['Raw material receiving', 'Crushing & preparation', 'Processing', 'Quality control', 'Packing', 'Storage & dispatch'].map((s, i) => [i + 1, s, ['Inbound QC and weighing of raw materials', 'Size reduction to process specification', 'Core conversion step on the main line', 'In-line and lab testing against standard', 'Automatic bagging / filling', 'Warehouse and truck loading'][i]]))).join('')],
    ['technology', 'Technology / Know-how / Licensing Agreements', 'التقنية والمعرفة', (() => { const a = [['Technical know-how', 'Process design and improvements', '3 years', 500000], ['Raw-material formulation', 'Recipe and supplier qualification', '2 months', 500000]]; return rTbl(['Agreement type', 'Scope', 'Duration', ['Sponsor cost (SR)', 'n'], ['PCD accepted cost (SR)', 'n'], 'Documents'], a.map(k => [k[0], k[1], k[2], rvN(k[3]), rvN(k[3]), `<span class="rlink">${ic('file', 's')}View</span>`]).concat([rTot(['Total', '', '', rvN(1000000), rvN(1000000), ''])])); })() + rCond('Loan conditions', [cpTxt[1]])],
    ['team', 'Technical Management Team', 'فريق الإدارة الفنية', rTbl(['Name', 'Position', 'Nationality', 'Education', ['Relevant experience (yrs)', 'n'], 'Documents'], [['Michele Leonello', 'Plant Manager', 'Italy', 'M.Sc. Chemical Engineering', 15], ['Faisal Al-Dosari', 'Operations Manager', 'Saudi Arabia', 'B.Sc. Mechanical Engineering', 11], ['Rajesh Menon', 'Maintenance Manager', 'India', 'B.E. Electrical', 18]].map(p => [...p, `<span class="rlink">${ic('file', 's')}View</span>`])) + rKv([['Team assessment', rRate('Satisfactory')]], 4) + rCond('Loan condition — Management team', ['Prior to first disbursement, the borrower to appoint a Saudi Quality Manager with at least 8 years of relevant experience.'])],
    ['supply', 'Source of Supply', 'مصادر التوريد', rTbl(['Description', ['Local (%)', 'n'], ['Imported (%)', 'n']], [['Machinery and equipment', 20, 80], ['Raw materials', 85, 15]])],
    ['capacity', 'Installed Capacities', 'الطاقات المركبة', (() => { const rows = prods.map(p => { const cu = 50000 + Math.floor(r() * 300000), ex = Math.round(cu * (.4 + r() * .6)), f = Math.round((cu + ex) * (.7 + r() * .2)); return [esc(p[0]), p[2], rvN(cu + ex), rvN(cu), rvN(ex), rvN(cu + ex), rvN(f), Math.round(f / (cu + ex) * 100) + '%']; }); return rTbl(['Product', 'UOM', ['Licensed', 'n'], ['Current', 'n'], ['Expansion', 'n'], ['Total', 'n'], ['MSD max sales forecast', 'n'], ['Utilization', 'n']], rows, { group: [['', 3], ['Installed capacity (unit / year)', 3, 'grp'], ['', 2]] }); })() + rSub('Operating pattern') + rKv([['Working hours / shift', '8'], ['No. of shifts / day', '3'], ['Working days / year', '330'], ['Efficiency', '90%']], 4)],
    ['capital', 'Capital Costs', 'التكاليف الرأسمالية', rTbl([['No.', 'n'], 'Capital cost', 'Supplier', 'Origin', ["Submitted cost (SR '000)", 'n'], ["PCD cost (SR '000)", 'n']], acc.map((a, i) => [i + 1, a[0], i === 2 ? 'FLSmidth / Sinoma' : i === 0 ? 'EPC contractor' : 'Various', i === 2 ? RV_COUNTRIES[Math.floor(r() * 5)] : 'Saudi Arabia', rvN(a[1]), rvN(a[2])]).concat([rTot(['', 'Total', '', '', rvN(tS), rvN(tP)])]))],
    ['risk', 'Technical Risk', 'المخاطر الفنية', rTbl(['Risk area', 'Rating', 'Mitigation'], [['Technology', 'Low', 'Proven, licensed process with reference plants'], ['Regulations', 'Low', 'All licences in place'], ['Technical management', 'Low', 'Experienced team in post'], ['Implementation', 'Medium', 'Lump-sum turnkey EPC with LDs'], ['Risk related to contractors', 'Medium', 'Performance bond 10%'], ['Capacity', 'Low', 'Conservative ramp-up assumed'], ['Product approvals', 'Low', 'SASO certification obtained for Line 1'], ['Land', 'Low', 'Long-term MODON lease'], ['Safety', 'Low', 'Civil Defence approval obtained'], ['Raw materials', 'Medium', 'Two qualified suppliers per input']].map(k => [k[0], rRate(k[1]), k[2]]))],
    ['implementation', 'Project Implementation', 'تنفيذ المشروع', rKv([['Current implementation', rTag('Ongoing', 'warn')], ['Planned duration', '7 quarters']], 4) + rSub('Total project progress plan') + rTbl(['Items', ["Cost (SR '000)", 'n'], ...[1, 2, 3, 4, 5, 6, 7].map(q => ['Q' + q + ' %', 'n'])], acc.slice(0, 6).map((a, i) => { let left = 100; const qs = [1, 2, 3, 4, 5, 6, 7].map(q => { if (q < 1 + (i % 3) || left <= 0) return ''; const v = q === 7 ? left : Math.min(left, 10 + Math.floor(r() * 30)); left -= v; return v; }); return [a[0], rvN(a[2]), ...qs.map(v => v === '' ? '' : v)]; }))],
    ['comparison', 'Project Comparison', 'مقارنة المشاريع', rTbl(['Project', 'SAU', 'Location', 'Year', ['Plot area (m²)', 'n'], ["B&CW (SR '000)", 'n'], ["M&E (SR '000)", 'n'], ["Total capital (SR '000)", 'n']], [[esc(x.title), m.pid, esc(c.city), x.year, rvN(30000), rvN(acc[0][2]), rvN(acc[2][2]), rvN(tP)], ...[0, 1].map(i => { const k = .7 + r() * .6; return [RV_PEERS[(x.client + i) % 6] + ' expansion', 'SAU' + (4100 + Math.floor(r() * 800)), CLIENTS[(x.client + i + 3) % 10].city, String(m.year - 1 - i), rvN(Math.round(26000 * k)), rvN(Math.round(acc[0][2] * k)), rvN(Math.round(acc[2][2] * k)), rvN(Math.round(tP * k))]; })]) + rCmt(by, 'Unit costs are within ±8% of comparable SIDF-financed projects.')],
    ['recommendations', 'Recommendations', 'التوصيات', rSub('Project capital cost', rSrc('Client submission')) + rTbl(["Cost (SR '000)", ['Sponsor', 'n'], ['PCD accepted', 'n'], ['Accepted %', 'n']], acc.map(a => [a[0], rvN(a[1]), rvN(a[2]), (a[2] / a[1] * 100).toFixed(1) + '%']).concat([rTot(['Total CapEx', rvN(tS), rvN(tP), (tP / tS * 100).toFixed(1) + '%']), ['Non-financeable B&CW & M&E', '—', rvN(nf), ''], rTot(['Total financeable CapEx', '', rvN(tP - nf), ((tP - nf) / tS * 100).toFixed(1) + '%'])]))
      + rSub('Ownership') + rvOwners(m) + rSub('Loan conditions') + rTbl(['Area / type', 'Special condition'], [['Land', cpTxt[0]], ['EPC', cpTxt[1]], ['Management team', 'Prior to first disbursement, the borrower to appoint a Saudi Quality Manager.']])],
  ];
}
function rvOwners(m) {
  const sh = Math.round(25 + m.r() * 30);
  return rTbl(['Name (legal entity)', 'Type', 'Nationality', ['Share (%)', 'n'], ["Net worth SR '000", 'n'], 'Net worth / SIDF exposure', 'Credit concerns', 'SIDF relationship'], [['Mohammed Al-Omran', 'Individual', 'Saudi Arabia', sh + '%', rvN(100000), 'Yes', 'No', rTag('Satisfactory', 'ok')], ['Saudi Horizons (LLC)', 'Company', 'Saudi Arabia', (100 - sh) + '%', rvN(420000), 'Yes', 'No', rTag('Satisfactory', 'ok')]]);
}

/* ---------- PSD · Civil Report ---------- */
function rvCivil(m) {
  const { r, c, x } = m, bcw = Math.round(m.capex * .22), pre = Math.round(bcw * .012), post = Math.round(bcw * .008);
  const bld = [['Main production building', 9600, 'Steel structure', 1], ['Raw material store', 4200, 'Steel structure', 1], ['Finished goods warehouse', 5800, 'Steel structure', 1], ['Administration building', 1400, 'RC frame', 2], ['Utilities & substation', 900, 'RC frame', 1], ['Gatehouse & fencing', 120, 'RC frame', 1]];
  const rate = [1850, 1500, 1500, 2900, 2600, 2200].map(v => Math.round(v * (.9 + r() * .2)));
  const items = bld.map((b, i) => { const ccd = Math.round(b[1] * rate[i] / 1000), sp = Math.round(ccd * (1 + (r() - .3) * .2)); return [b[0], sp, ccd]; }), tC = items.reduce((a, b) => a + b[2], 0), tSp = items.reduce((a, b) => a + b[1], 0);
  const q = [25, 30, 25, 20];
  return [
    ['intro', 'Introduction', 'مقدمة', rTxt(`This report assesses the site, buildings and civil works (B&CW) for ${x.title}. It reviews the sponsor-submitted B&CW cost against the Civil Cost Department (CCD) estimate, records site-visit findings and sets the conditions that apply to B&CW financing.`) + rKv([['Site visit date', rvD(m.prepOn)], ['Visited by', esc(nm(x.by))], ['Consultant', 'Desert Stars Engineering'], ['Report basis', 'Approved IFC drawings rev. C']], 4)],
    ['site', 'Site Information', 'معلومات الموقع', rSub('Land lease', rSrc('MODON')) + rTbl(['Description', 'Location', 'Contract no.', 'Plot & plan no.', ['Plot area (m²)', 'n'], 'Lease start', 'Duration', ['Site rental fees (SR)', 'n'], 'Nature of work', 'Authority', ['Completion', 'n']], [['Land lease 1', esc(c.city), 'CR-' + (2000 + Math.floor(r() * 900)), String(200 + Math.floor(r() * 100)) + ' / ' + (300 + Math.floor(r() * 100)), rvN(30000), rvD(new Date(m.year - 1, 5, 22).toISOString()), '25 years', rvN(450000), 'Expansion', 'MODON', '80%']])
      + rSub('Private land') + rTbl(['Description', 'Location', 'Deed no.', 'Deed dated', ['Plot area (m²)', 'n'], ['Allocated area (m²)', 'n'], ['Land purchase cost (SR)', 'n'], 'Nature of work', 'Site visit date', ['Completion', 'n']], [['Private land 1', esc(c.city), String(310000000 + Math.floor(r() * 99999)), rvD(new Date(m.year - 4, 1, 8).toISOString()), rvN(50000), rvN(22000), rvN(18500000), 'Expansion', rvD(m.prepOn), '40%']])
      + rKv([['Overall completion', `<span class="row" style="gap:8px"><span class="bar" style="width:120px"><i style="width:60%"></i></span>60%</span>`]], 4)],
    ['scope', 'Scope of Work', 'نطاق العمل', rSub('Buildings', rSrc('MCI')) + rTbl(['Building', ['Built-up area (m²)', 'n'], 'Structure', ['Floors', 'n']], bld.map(b => [b[0], rvN(b[1]), b[2], b[3]]).concat([rTot(['Total', rvN(bld.reduce((a, b) => a + b[1], 0)), '', ''])])) + rSub('Ownership') + rvOwners(m) + rCmt(x.by, 'Scope reconciled with layout drawings; mezzanine in admin building excluded from financeable area.')],
    ['ccd', 'CCD Estimate & Sponsor Submitted Cost', 'تقدير التكاليف', rSub('Reclassified sponsor submitted cost', rSrc('MCI')) + rTbl(['Item', ["Sponsor submitted (SR '000)", 'n'], ['Share', 'n']], items.map(i => [i[0], rvN(i[1]), (i[1] / tSp * 100).toFixed(1) + '%']).concat([rTot(['Total', rvN(tSp), '100%'])]))
      + rSub('CCD estimate and sponsor submission cost comparison') + rTbl(['Item', ["Sponsor (SR '000)", 'n'], ["CCD estimate (SR '000)", 'n'], ['Variance', 'n']], items.map(i => [i[0], rvN(i[1]), rvN(i[2]), `<span class="${i[1] > i[2] ? 'neg' : 'pos'}">${((i[2] - i[1]) / i[1] * 100).toFixed(1)}%</span>`]).concat([rTot(['Total', rvN(tSp), rvN(tC), ((tC - tSp) / tSp * 100).toFixed(1) + '%'])]))
      + rSub('Professional fees comparison') + rTbl(['Fee', ["Sponsor (SR '000)", 'n'], ["CCD estimate (SR '000)", 'n']], [['Design (pre-contract)', rvN(Math.round(pre * 1.1)), rvN(pre)], ['Supervision (post-contract)', rvN(Math.round(post * 1.15)), rvN(post)]])],
    ['comparison', 'Project Comparison', 'مقارنة المشاريع', `<div class="rcards">${[[x.title, 'Land lease — 1', c.city, x.year, 20000, 'Expansion', tC], [RV_PEERS[x.client % 6] + ' plant', 'Private land — 1', CLIENTS[(x.client + 4) % 10].city, String(m.year - 1), 18000, 'New project', Math.round(tC * .92)], [RV_PEERS[(x.client + 2) % 6] + ' factory', 'No land yet', CLIENTS[(x.client + 6) % 10].city, String(m.year - 2), 24000, 'New project', Math.round(tC * 1.12)]].map((p, i) => `<div class="rcardx${i ? '' : ' me'}"><div class="eyebrow">${i ? 'SAU' + (4100 + i * 77) : m.pid + ' · ' + (isAr() ? 'هذا المشروع' : 'This project')}</div><b>${esc(p[0])}</b>${rKv([['Site', p[1]], ['Location', esc(p[2])], ['Year', p[3]], ['Area (m²)', rvN(p[4])], ['Nature of work', p[5]], ["Total amount (SR '000)", rvN(p[6])]], 2)}</div>`).join('')}</div>`],
    ['implementation', 'Implementation Status', 'حالة التنفيذ', rKv([['Current implementation', rTag('Not started')], ['B&CW duration (months)', '11'], ['B&CW start date', 'Q1 ' + (m.year + 1)], ['Expected B&CW completion', 'Q4 ' + (m.year + 1)]], 4) + rSub('Project progress plan') + rTbl(['Quarters', ...q.map((_, i) => ['Q' + (i + 1) + ' ' + (m.year + 1), 'n']), ['Total', 'n']], [['Progress %', ...q.map(v => v + '%'), '100%']]) + rBars(q.map((_, i) => 'Q' + (i + 1)), q, { unit: '%', label: 'Progress plan' })],
    ['observations', 'Observations & Findings', 'الملاحظات', rSub('General notes') + `<ul class="rlist"><li>Site is levelled and fenced; access road from the industrial city spine is complete.</li><li>Soil investigation report confirms shallow foundations are adequate.</li></ul>` + rSub('Building & civil work risks') + `<ul class="rlist"><li>Steel price volatility — mitigated by a lump-sum contract with price fixed at award.</li><li>Summer working-hour restrictions may extend the programme by up to 6 weeks.</li></ul>` + rSub('Construction stakeholders remarks') + `<ul class="rlist"><li>Civil Defence pre-approval obtained; final approval required before occupancy.</li></ul>`],
    ['recommendation', 'Recommendation', 'التوصية', rSub('Cost') + rTbl(['Item', ["Amount (SR '000)", 'n']], [['Building & civil works cost', rvN(tC)], ['Professional fees (pre-contract)', rvN(pre)], ['Professional fees (post-contract)', rvN(post)], rTot(['Total B&CW cost', rvN(tC + pre + post)])])
      + rCond('Conditions precedent', ['Prior to signing the Loan Agreement, the borrower to submit a permit from the related authority for the expansion works.', 'Prior to signing the Loan Agreement, the borrower to submit the signed B&CW contract consistent with the CCD-accepted scope.']) + rCond('Special covenants', ['The borrower to submit quarterly B&CW progress reports certified by the supervision consultant.', 'The borrower to obtain the final Civil Defence certificate before the last disbursement.'])],
  ];
}

/* ---------- MSD · Product Report (also FMR) ---------- */
function rvProduct(m) {
  const { r, c, x, prods } = m, Y = m.year, yrs = [Y - 3, Y - 2, Y - 1, Y, Y + 1, Y + 2], yl = yrs.map((y, i) => String(y) + (i < 3 ? ' H' : ' F'));
  const series = base => { let v = base; return yrs.map((_, i) => (v = Math.round(v * (i ? 1.03 + r() * .06 : 1)))); };
  const prodRows = prods.map(p => [p, series(40000 + Math.floor(r() * 200000))]), dem = prodRows.map(p => p[1].map(v => Math.round(v * 1.35)));
  const pcols = ['Product name', 'UOM', ...yl.map(y => [y, 'n'])], producers = [c.en, RV_PEERS[x.client % 6], RV_PEERS[(x.client + 1) % 6]];
  return [
    ['year', 'Report Year', 'سنة التقرير', rKv([['Initial year', String(Y)], ['Historical period', `${Y - 3} – ${Y - 1}`], ['Forecast period', `${Y} – ${Y + 2}`]], 4)],
    ['sample', 'Product Report Sample', 'عينة التقرير', rTxt('Companies surveyed for this product report. Contact details are masked in the repository view.') + rTbl(['Company name', 'Classification', 'Response status', 'Contact name', 'Contact', 'Location'], [[esc(c.en), 'Manufacturer', rTag('Responded', 'ok'), '••••••••', '•••••••90', esc(c.city)], [RV_PEERS[x.client % 6], 'Manufacturer', rTag('Responded', 'ok'), '••••••••', '•••••••14', CLIENTS[(x.client + 2) % 10].city], ['Gulf Trading Est.', 'Importer', rTag('No response'), '—', '—', 'Jeddah'], [RV_PEERS[(x.client + 1) % 6], 'Cooperative', rTag('Responded', 'ok'), '••••••••', '•••••••37', CLIENTS[(x.client + 5) % 10].city]])],
    ['products', 'Products Description', 'وصف المنتجات', `<div class="rinfo">${ic('info', 's')}Product Report is generated only for products that require a market study.</div><div class="rprods">${prods.map((p, i) => `<div class="rprod"><span class="rnum">${i + 1}</span>${rKv([['Product name', esc(p[0])], ['HS code', p[1]], ['UOM', p[2]], ['Source', rSrc('MCI')], ['Additional information', 'Conforms to SASO / GSO standards; sold in bulk and retail packs.', 'span2']], 4)}</div>`).join('')}</div>` + rSub('Market overview') + rTxt(`The Saudi market for ${prods[0][0].toLowerCase()} is served by ${producers.length} local producers and imports, mainly from the GCC and Asia. Demand is driven by downstream ${c.sector.toLowerCase()} activity and Vision 2030 localisation targets.`)],
    ['background', 'Project Background', 'خلفية المشروع', rSub('Ownership', rSrc('MCI')) + rvOwners(m)],
    ['supply', 'Market Supply', 'العرض في السوق', rSub('Local producers — installed and additional capacities') + rTbl(['Company name', 'Product name', 'UOM', ['Annual installed capacity', 'n'], ['Utilization', 'n'], ['Planned additional capacity', 'n'], 'Expected commercial start-up'], producers.flatMap((co, j) => prods.slice(0, j ? 1 : 2).map(p => { const cp = 60000 + Math.floor(r() * 300000); return [esc(co), esc(p[0]), p[2], rvN(cp), Math.round(60 + r() * 30) + '%', j === 0 ? rvN(Math.round(cp * .6)) : '—', j === 0 ? rvD(new Date(Y + 1, 6, 12).toISOString()) : '—']; })))
      + rSub('Local producers domestic sales') + rTbl(pcols, prodRows.map(p => [esc(p[0][0]), p[0][2], ...p[1].map(v => rvN(v))]).concat([rTot(['Growth (%)', '', '—', ...[5, 6, 7, 8, 9].map(v => v + '%')])]), { group: [['', 2], ['Historical', 3, 'grp'], ['Forecasted', 3, 'grp f']] })
      + rSub('Imports by HS code') + rTbl(['HS code', 'Product', ...yl.slice(0, 3).map(y => [y, 'n'])], prods.map(p => [p[1], esc(p[0]), ...[0, 1, 2].map(() => rvN(5000 + Math.floor(r() * 40000)))]))],
    ['endusers', 'Major End-Users Consumption', 'استهلاك كبار المستخدمين', rTbl(['Company name', 'Product name', 'UOM', ...yl.map(y => [y, 'n'])], ['National Contracting Co.', 'Al-Bina Holding', 'Other — Importer'].map((co, i) => { const s = series(8000 + Math.floor(r() * 30000)); return [co, esc(prods[i % prods.length][0]), prods[i % prods.length][2], ...s.map(v => rvN(v))]; }))],
    ['demand', 'Market Demand', 'الطلب في السوق', `<div class="rinfo">${SPARK(13)}Auto-computed from local producers' domestic sales and imports by HS code.</div>` + rTbl(pcols, prods.map((p, i) => [esc(p[0]), p[2], ...dem[i].map(v => rvN(v))]).concat([rTot(['Growth (%)', '', '—', ...[5, 6, 7, 8, 9].map(v => v + '%')])]), { group: [['', 2], ['Historical', 3, 'grp'], ['Forecasted', 3, 'grp f']] }) + rSub(`Estimated demand — ${prods[0][0]} (${prods[0][2]})`) + rBars(yl, dem[0], { split: 3, label: 'Market demand' })],
    ['prices', 'Prices', 'الأسعار', rSub('Local producers selling prices') + rTbl(['Company name', 'Product name', 'UOM', 'Specification', 'Target market', ['Selling price (SR)', 'n']], producers.slice(0, 2).flatMap(co => prods.map((p, i) => [esc(co), esc(p[0]), p[2], ['Standard grade', 'Premium grade', 'Bulk'][i % 3], i % 2 ? 'Export' : 'Local', rvN(200 + Math.floor(r() * 900))])))
      + rSub('Importers selling prices') + rTbl(['Importer', 'Product name', 'Country of origin', 'UOM', ['Selling price (SR)', 'n']], prods.map((p, i) => [['Saudi Aqua Trading', 'Gulf Trading Est.', 'Al-Rajhi Imports'][i % 3], esc(p[0]), ['China', 'UAE', 'Turkey'][i % 3], p[2], rvN(180 + Math.floor(r() * 900))]))],
    ['success', 'Success Factors', 'عوامل النجاح', `<ul class="rlist"><li>Proximity to ${esc(c.city)} customers cuts delivered cost versus imports.</li><li>Sponsor's existing distribution network and offtake agreements cover ~40% of planned output.</li><li>Product approvals already held for the current line.</li></ul>`],
    ['analysis', 'Market Analysis — Five Forces', 'تحليل القوى الخمس', `<div class="rfive">${[['Competitive rivalry', 'Moderate'], ['Threat of new entry', 'Low'], ['Power of suppliers', 'Moderate'], ['Power of buyers', 'High'], ['Threat of substitutes', 'Low']].map(f => `<div><div class="eyebrow">${f[0]}</div>${rRate(f[1])}<div class="rdots">${[1, 2, 3].map(i => `<i class="${i <= { Low: 1, Moderate: 2, High: 3 }[f[1]] ? 'on' : ''}"></i>`).join('')}</div></div>`).join('')}</div>` + rCmt(x.by, 'Buyer power is high because three contractors account for most offtake; mitigated by export optionality.')],
  ];
}

/* ---------- other types ---------- */
function rvGeneric(m) {
  const { x, c, prods } = m, tpl = TPL[{ FMR: 'fmr', IR: 'generic', Safety: 'generic' }[x.type]] || TPL.generic || [];
  const heads = tpl.filter(s => s[0] === 'h1').map(s => s[1]);
  return (heads.length ? heads : ['Executive Summary', 'Scope', 'Findings', 'Recommendation']).map((h, i) => [('s' + i), h, h, rTxt(`${h} for ${x.title} (${c.en}, ${c.city}). Approved content as published in ${x.ver}.`) + (i === 1 ? rTbl(['Product', 'HS code', 'UOM'], prods.map(p => [esc(p[0]), p[1], p[2]])) : '')]);
}

function rvAppendix(m) {
  const docs = [['Supported documents', 'organization_info.pdf', '6.5 KB'], ['Land documents', 'land_lease_contract.pdf', '1.2 MB'], ['Project layouts', 'site_layout_rev_C.pdf', '3.8 MB']];
  return ['appendix', 'Appendix', 'الملاحق', (m.x.type === 'Civil' ? rSub('Contacts') + rTbl(['Name', 'Position', 'Email', 'Contact details'], [['Abdullatif Samour', 'Eng., LEED GA', 'projects@client.example', '+966 5• ••• ••20']]) : '') + rSub('Attachments', `<span class="tiny muted">${docs.length} ${isAr() ? 'مرفقات' : 'documents'}</span>`) + `<div class="rdocs">${docs.map((d, i) => `<div class="rdoc"><span class="ficon f-pdf">PDF</span><div class="grow"><b>${esc(d[1])}</b><div class="tiny muted">${esc(d[0])} · ${d[2]} · ${rvD(new Date(new Date(m.prepOn).getTime() - (i + 3) * DAY).toISOString())}</div></div><button class="btn sm ghost" data-rvdoc="${esc(d[1])}">${ic('eye', 's')}${isAr() ? 'معاينة' : 'Preview'}</button></div>`).join('')}</div>`];
}

function rvSections(m) {
  const t = m.x.type, body = t === 'FTR' ? rvFTR(m) : t === 'Civil' ? rvCivil(m) : t === 'Product' || t === 'FMR' ? rvProduct(m) : rvGeneric(m);
  return body.concat([rvAppendix(m)]);
}

/* ---------- page ---------- */
function reportPage(id) {
  const x = LIB.find(r => r.id === id); if (!x) return `<div class="page"><div class="banner err">${ic('alert')}<span class="t">Report not found.</span><button class="btn" data-go="library">${esc(t('Library'))}</button></div></div>`;
  const m = rvModel(x), secs = rvSections(m), L = s => isAr() ? s[2] : s[1];
  S.rvLast = id;
  return `<div class="rv">
    <div class="rv-top"><button class="btn ghost sm" data-go="library">${ic(isAr() ? 'right' : 'left')}${esc(t('Library'))}</button><span class="rv-sep"></span><span class="tchip dept-${m.dept}">${esc(x.type)}</span><b class="rv-tt">${esc(x.title)}</b><span class="tiny muted nowrap">${x.ver}</span>
      <div class="row rv-acts"><button class="btn sm ai" data-rvai="${id}">${SPARK(12)}<span class="bl">${isAr() ? 'ملخص' : 'AI summary'}</span></button><button class="btn sm" data-rvuse="${id}" title="${isAr() ? 'استخدم كمصدر' : 'Use as source'}">${ic('layers', 's')}<span class="bl">${isAr() ? 'استخدم كمصدر' : 'Use as source'}</span></button><button class="btn sm" data-rvx="docx">${ic('file', 's')}Word</button><button class="btn sm pri" data-rvx="pdf">${ic('dl', 's')}PDF</button></div></div>
    <div class="rv-body"><aside class="rv-nav"><div class="rv-nav-h"><div class="row between"><span class="eyebrow">${isAr() ? 'أقسام التقرير' : 'Report sections'}</span><span class="rv-nav-c">${secs.length + 1}/${secs.length + 1}</span></div><div class="rv-prog"><i></i></div><div class="row tiny" style="gap:6px;color:var(--ok700);font-weight:600">${ic('ok', 's')}${isAr() ? 'كل الأقسام مكتملة ومعتمدة' : 'All sections complete & approved'}</div></div>
      <nav>${[['context', isAr() ? 'السياق' : 'Context', 'Context'], ...secs].map((s, i) => `<a href="#" data-rvgo="rs-${s[0]}" class="${i ? '' : 'on'}"><span class="rv-ck">${ic('check', 's')}</span><span class="rv-n">${String(i + 1).padStart(2, '0')}</span><span class="rv-l">${esc(i ? L(s) : s[1])}</span></a>`).join('')}</nav>
      <div class="rv-nav-f">${av(m.dm, 'sm')}<div><div class="tiny b">${isAr() ? 'اعتمده' : 'Approved by'} ${esc(nm(m.dm))}</div><div class="tiny muted">${rvD(m.apprOn)} · ${esc(x.ver)}</div></div></div></aside>
      <div class="rv-main" id="rvmain">${x.type === 'FTR' ? `<div class="rv-alert">${ic('info')}<div class="grow"><b>${isAr() ? 'هذا المشروع مصنّف EPC' : 'This project is marked as EPC'}</b><div class="tiny">${isAr() ? 'تم التأكيد من وزارة التجارة' : 'Confirmed — fetched from MCI at submission'}</div></div></div>` : ''}${rvContext(m)}
        ${secs.map((s, i) => `<section class="card rsec" id="rs-${s[0]}"><header class="rsec-h"><span class="rsec-n">${i + 1}</span><h2>${esc(L(s))}</h2>${rTag(isAr() ? 'مكتمل' : 'Completed', 'ok')}</header><div class="rsec-b">${s[3]}</div></section>`).join('')}
        <p class="note">${isAr() ? 'عرض للقراءة فقط لتقرير معتمد. كل الأسماء والأرقام تجريبية.' : 'Read-only view of an approved report. All names and figures are sample data.'}</p></div></div></div>`;
}
function rvAfter() {
  const mainEl = $('.main'), links = $$('.rv-nav a'); if (!mainEl || !links.length) return;
  const sync = () => { const top = mainEl.getBoundingClientRect().top + 90; let cur = links[0]; links.forEach(a => { const el = document.getElementById(a.dataset.rvgo); if (el && el.getBoundingClientRect().top <= top) cur = a; }); links.forEach(a => a.classList.toggle('on', a === cur)); };
  mainEl.onscroll = sync; sync();
}
function rvSummary(id) {
  const x = LIB.find(r => r.id === id), m = rvModel(x), c = m.c;
  const pts = x.type === 'Civil' ? ['B&CW cost accepted at the CCD estimate; professional fees benchmarked.', 'Implementation not started; 11-month B&CW programme planned.', 'Two conditions precedent (authority permit, signed B&CW contract) and two covenants.'] : x.type === 'Product' || x.type === 'FMR' ? [`Demand for ${m.prods[0][0].toLowerCase()} grows 5–9% a year over the forecast period.`, 'Three local producers plus imports supply the market; buyer power is high.', 'Planned capacity is absorbable at 70–90% utilisation.'] : ['Proven technology; technical risk rated low except implementation and contractors (medium).', `Capital cost accepted at ~95% of sponsor submission (financeable CapEx ≈ SAR ${Math.round(m.capex * .9 / 1000)}M).`, 'Conditions cover land lease, EPC contract and appointment of a Saudi Quality Manager.'];
  modal(`${mh((isAr() ? 'ملخص: ' : 'AI summary — ') + x.title, SPARK(18))}<div class="modal-b"><p class="tiny muted" style="margin-top:0">${esc(RV_EN[x.type] || x.type)} · ${esc(c.en)} · ${x.ver} · ${isAr() ? 'معتمد' : 'approved'} ${rvD(x.approved)}</p><ul class="rlist">${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul><div class="tiny muted">${isAr() ? 'مولّد بالذكاء الاصطناعي من التقرير المعتمد — راجع الأقسام قبل الاقتباس.' : 'Generated from the approved report — check the sections before quoting.'}</div></div><div class="modal-f"><button class="btn" data-close>${isAr() ? 'إغلاق' : 'Close'}</button></div>`);
}
function libUse(id) {
  const x = LIB.find(r => r.id === id), myT = TASKS.filter(k => owner(k) === S.me && k.stage === 3);
  modal(`${mh(isAr() ? 'استخدام كمصدر' : 'Use as a Copilot source')}<div class="modal-b"><p class="tiny muted" style="margin-top:0">${esc(x.type + ' — ' + x.title)} (${x.year})</p>${myT.length ? `<label class="lbl">${isAr() ? 'المهمة' : 'Add to task'}</label><select class="in" id="lpt">${myT.map(k => `<option value="${k.id}">${k.id} — ${esc(cn(k))}</option>`).join('')}</select>` : `<div class="banner info">${ic('info')}<span class="t">${isAr() ? 'لا توجد مهام قيد الإعداد لديك.' : 'You have no tasks in "Prepare report" to attach this to.'}</span></div>`}</div>
    <div class="modal-f"><button class="btn" data-close>${isAr() ? 'إلغاء' : 'Cancel'}</button>${myT.length ? `<button class="btn pri" id="lpu">${isAr() ? 'إضافة' : 'Add source'}</button>` : ''}</div>`);
  const u = $('#lpu'); u && (u.onclick = () => { const k = byId($('#lpt').value); srcList(k).push({ n: x.type + ' — ' + x.title + ' (' + x.year + ')', on: true, k: 'lib' }); closeModal(); toast((isAr() ? 'أُضيف كمصدر إلى ' : 'Added as a Copilot source to ') + k.id); });
}
async function rvExport(kind) {
  const id = route().id, x = LIB.find(r => r.id === id); if (!x) return;
  const base = (x.type + '_' + x.title).replace(/[^\w]+/g, '_').slice(0, 60) + '_' + x.ver;
  const clone = $('#rvmain').cloneNode(true); $$('button,.rv-ck,svg.i,.note', clone).forEach(n => n.remove()); $$('svg.rchart', clone).forEach(n => n.remove());
  if (kind === 'docx') {
    try { await loadScript('https://cdn.jsdelivr.net/npm/html-docx-js@0.3.1/dist/html-docx.js'); } catch (e) { toast(isAr() ? 'تعذّر تحميل مولّد Word' : 'Could not load the Word generator', 'alert'); return; }
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:10.5pt}h1{font-size:18pt;color:#2E441C}h2{font-size:14pt;color:#517632;border-bottom:1px solid #BBD6A9}h3{font-size:11.5pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:3px 5px;font-size:9.5pt}th{background:#699843;color:#fff}dt{color:#666;font-size:9pt}dd{margin:0 0 6px;font-weight:bold}</style></head><body>${clone.innerHTML}</body></html>`;
    await saveFile(base + '.docx', window.htmlDocx.asBlob(html)); return;
  }
  try { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); } catch (e) { toast(isAr() ? 'تعذّر تحميل مولّد PDF' : 'Could not load the PDF generator', 'alert'); return; }
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' }), W = 842 - 96; let y = 60;
  const nl = h => { if (y + h > 560) { doc.addPage(); y = 50; } };
  doc.setFillColor(105, 152, 67); doc.rect(0, 0, 842, 8, 'F'); doc.setFontSize(9); doc.setTextColor(110); doc.text('SIDF · Studies Department · ' + x.id + ' · ' + x.ver + ' · Approved', 48, 30);
  const walk = n => {
    if (n.nodeType !== 1) return; const tag = n.tagName;
    if (tag === 'H1' || tag === 'H2' || tag === 'H3') { const s = { H1: 18, H2: 13, H3: 10.5 }[tag]; nl(s * 2); doc.setFontSize(s); doc.setTextColor(46, 68, 28); doc.text(n.textContent.trim(), 48, y); y += s * 1.6; return; }
    if (tag === 'TABLE') { const rows = [...n.rows].map(r => [...r.cells].map(c => c.textContent.trim())), nc = Math.max(...rows.map(r => r.length)), cw = W / nc; doc.setFontSize(7.5); rows.forEach((r, ri) => { nl(14); if (ri === 0 || (n.tHead && ri < n.tHead.rows.length)) { doc.setFillColor(105, 152, 67); doc.rect(48, y - 9, W, 13, 'F'); doc.setTextColor(255); } else doc.setTextColor(40); r.forEach((c, i) => doc.text(doc.splitTextToSize(c, cw - 4)[0] || '', 50 + i * cw, y)); y += 13; }); y += 8; return; }
    if (tag === 'DL') { doc.setFontSize(8.5); const items = [...n.children]; for (let i = 0; i < items.length; i += 4) { nl(26); items.slice(i, i + 4).forEach((d, j) => { doc.setTextColor(120); doc.text(d.querySelector('dt').textContent.trim(), 48 + j * W / 4, y); doc.setTextColor(30); doc.text(doc.splitTextToSize(d.querySelector('dd').textContent.trim(), W / 4 - 8)[0] || '—', 48 + j * W / 4, y + 11); }); y += 26; } y += 4; return; }
    if (tag === 'P' || tag === 'LI') { doc.setFontSize(9); doc.setTextColor(40); doc.splitTextToSize((tag === 'LI' ? '• ' : '') + n.textContent.trim(), W).forEach(l => { nl(12); doc.text(l, 48, y); y += 12; }); y += 3; return; }
    [...n.children].forEach(walk);
  };
  walk(clone); await saveFile(base + '.pdf', doc.output('blob'));
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-rvgo],[data-rvai],[data-rvuse],[data-rvx],[data-rvdoc]'); if (!a) return; const d = a.dataset;
  if (d.rvgo) { e.preventDefault(); const el = document.getElementById(d.rvgo); if (el) { const mn = $('.main'); mn.scrollTo({ top: mn.scrollTop + el.getBoundingClientRect().top - mn.getBoundingClientRect().top - 72, behavior: 'smooth' }); } }
  else if (d.rvai) rvSummary(d.rvai); else if (d.rvuse) libUse(d.rvuse); else if (d.rvx) rvExport(d.rvx);
  else if (d.rvdoc) modal(`${mh(d.rvdoc)}<div class="modal-b"><div class="prev"><div class="pg"><b>${esc(d.rvdoc)}</b><p class="tiny muted">${isAr() ? 'معاينة المستند المرفق بالتقرير المعتمد.' : 'Attachment stored with the approved report in SharePoint.'}</p></div></div></div><div class="modal-f"><button class="btn" data-close>${isAr() ? 'إغلاق' : 'Close'}</button></div>`, 'wide');
});
