/* AI-generated photo avatars (fictional people) with illustrated SVG fallback */
const AVP = ['noura','lama','reem','huda','sara','omar','yousef','faisal','khalid','ahmed','faraj','sudairi','mansour','majed','turki','bandar','nasser','saad','fahad'];
/* Illustrated avatars — original SVG portraits (Saudi men in ghutra/shemagh, women in hijab). */
const AVX = {
  'u-noura':   { g: 'f', skin: '#E2B48C', scarf: '#3E4A6B', bg: '#E4ECF7' },
  'u-lama':    { g: 'f', skin: '#EAC4A0', scarf: '#8C6E63', bg: '#F4EBE2' },
  'u-reem':    { g: 'f', skin: '#D7A57C', scarf: '#6E5A7E', bg: '#EEE8F6' },
  'u-huda':    { g: 'f', skin: '#E6BD96', scarf: '#2C2C34', bg: '#E8EFE2' },
  'u-sara':    { g: 'f', skin: '#DDB08A', scarf: '#1F4E5A', bg: '#E1F0EE', glasses: 1 },
  'u-omar':    { g: 'm', skin: '#D4A27A', cloth: 'red', bg: '#F6E7E2', beard: '#2A211C' },
  'u-yousef':  { g: 'm', skin: '#E3B992', cloth: 'white', bg: '#E4ECF7', beard: '#30251E' },
  'u-faisal':  { g: 'm', skin: '#C99368', cloth: 'white', bg: '#E8EFE2', beard: '#231B16' },
  'u-khalid':  { g: 'm', skin: '#D9AA80', cloth: 'red', bg: '#F4EBDD', beard: '#2A211C' },
  'u-ahmed':   { g: 'm', skin: '#E0B48C', cloth: 'white', bg: '#E1F0EE', beard: '#3A2C22', glasses: 1 },
  'u-faraj':   { g: 'm', skin: '#CF9C72', cloth: 'white', bg: '#EEE8F6', beard: '#8E8A86' },
  'u-mansour': { g: 'm', skin: '#D8AC86', cloth: 'white', bg: '#E4ECF7', beard: '#9A948E', glasses: 1 },
  'u-sudairi': { g: 'm', skin: '#D8A87E', cloth: 'red', bg: '#F6E7E2', beard: '#2A211C' },
  'u-majed':   { g: 'm', skin: '#D2A07A', cloth: 'white', bg: '#EAF1E4', beard: '#2B221C' },
  'u-nasser':  { g: 'm', skin: '#C8956C', cloth: 'red', bg: '#EEE8F6', beard: '#241C17' },
  'u-turki':   { g: 'm', skin: '#D6A47C', cloth: 'red', bg: '#E4ECF7', beard: '#2A211C' },
  'u-bandar':  { g: 'm', skin: '#CB9970', cloth: 'white', bg: '#F4EBDD', beard: '#231B16', glasses: 1 },
  'u-saad':    { g: 'm', skin: '#DBAE86', cloth: 'white', bg: '#E1F0EE', beard: '#30251E' },
  'u-fahad':   { g: 'm', skin: '#C4906A', cloth: 'red', bg: '#F6E7E2', beard: '#2B221C' },
};
(() => { const SK = ['#D4A27A', '#E3B992', '#C99368', '#D9AA80', '#E0B48C', '#CF9C72', '#D8AC86'], BG = ['#E4ECF7', '#F4EBE2', '#EEE8F6', '#E8EFE2', '#E1F0EE', '#F6E7E2'], SC = ['#3E4A6B', '#8C6E63', '#6E5A7E', '#2C2C34', '#1F4E5A'], F = ['u-rawan', 'u-hessa', 'u-reema', 'u-sarahq', 'u-hind', 'u-dana', 'u-ghada', 'u-amal', 'u-maha'];
  Object.keys(window.STC.PEOPLE).filter(id => window.STC.PEOPLE[id].extra && !AVX[id]).forEach((id, i) => { AVX[id] = F.includes(id) ? { g: 'f', skin: SK[i % 7], scarf: SC[i % 5], bg: BG[i % 6], glasses: i % 4 === 0 ? 1 : 0 } : { g: 'm', skin: SK[(i + 2) % 7], cloth: i % 2 ? 'red' : 'white', bg: BG[(i + 1) % 6], beard: '#2A211C', glasses: i % 5 === 0 ? 1 : 0 }; }); })();
const _avc = {};
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
function avSvg(id) {
  if (_avc[id]) return _avc[id];
  const pk = String(id).replace('u-', ''); if (AVP.includes(pk)) return (_avc[id] = 'img/av/' + pk + '.jpg');
  const p = AVX[id]; if (!p) return null;
  const sk = p.skin, skD = shade(sk, .86);
  const eyes = `<ellipse cx="27.6" cy="30.2" rx="1.35" ry="1.5" fill="#241C17"/><ellipse cx="36.4" cy="30.2" rx="1.35" ry="1.5" fill="#241C17"/><circle cx="28" cy="29.7" r=".4" fill="#fff"/><circle cx="36.8" cy="29.7" r=".4" fill="#fff"/>`;
  const glasses = p.glasses ? `<g fill="none" stroke="#3A3A3A" stroke-width=".9"><rect x="23.6" y="27.4" width="7.6" height="5.6" rx="2.4"/><rect x="32.8" y="27.4" width="7.6" height="5.6" rx="2.4"/><path d="M31.2 29.6h1.6"/></g>` : '';
  let body;
  if (p.g === 'm') {
    const red = p.cloth === 'red', cl = '#FBFBF9', cl2 = '#E4E4DF';
    const pat = red ? `<pattern id="sh" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#FBF8F6"/><path d="M0 0h4M0 0v4" stroke="#C0392B" stroke-width="1.5"/></pattern>` : '';
    const gf = red ? 'url(#sh)' : cl;
    body = `<defs>${pat}</defs>
      <path d="M6 66c2-13 12-19 26-19s24 6 26 19z" fill="${cl}" stroke="${cl2}" stroke-width=".8"/>
      <path d="M28.5 47l3.5 6 3.5-6" fill="none" stroke="${cl2}" stroke-width="1"/>
      <path d="M15 31c0-14 7.5-21.5 17-21.5S49 17 49 31l3 23c-6-1.5-10-4.5-12-8.5H24c-2 4-6 7-12 8.5z" fill="${gf}"/>
      <path d="M15 31c0-14 7.5-21.5 17-21.5S49 17 49 31l3 23c-6-1.5-10-4.5-12-8.5H24c-2 4-6 7-12 8.5z" fill="none" stroke="${red ? '#B5332A' : cl2}" stroke-width=".7" opacity=".6"/>
      <rect x="27.5" y="38" width="9" height="9" rx="3" fill="${skD}"/>
      <ellipse cx="32" cy="30.5" rx="9.6" ry="11.6" fill="${sk}"/>
      <path d="M22.5 30c.3 8.5 4 13 9.5 13s9.2-4.5 9.5-13c-1 3.4-2.8 5.6-5 6.6-1.3-1.2-2.8-1.7-4.5-1.7s-3.2.5-4.5 1.7c-2.2-1-4-3.2-5-6.6z" fill="${p.beard}"/>
      <path d="M28.2 35.2c1.2-.9 2.4-1.2 3.8-1.2s2.6.3 3.8 1.2c-1.2.6-2.5.8-3.8.8s-2.6-.2-3.8-.8z" fill="${p.beard}"/>
      <path d="M30.1 37.6c1.2.5 2.6.5 3.8 0" stroke="${shade(sk, .7)}" stroke-width=".8" fill="none" stroke-linecap="round"/>
      ${eyes}
      <path d="M25.6 26.6c1.2-.8 2.8-.9 4.1-.4M34.3 26.2c1.3-.5 2.9-.4 4.1.4" stroke="${p.beard}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      <path d="M31.4 30.5l-.7 3.3c.8.3 1.8.3 2.6 0" stroke="${shade(sk, .78)}" stroke-width=".8" fill="none" stroke-linecap="round"/>
      ${glasses}
      <path d="M19.8 27c.6-9.4 5.4-14.2 12.2-14.2S43.6 17.6 44.2 27c-3.4-3.2-7.4-4.6-12.2-4.6S23.2 23.8 19.8 27z" fill="${gf}"/>
      <path d="M19.8 27c3.4-3.2 7.4-4.6 12.2-4.6s8.8 1.4 12.2 4.6" fill="none" stroke="${red ? '#B5332A' : cl2}" stroke-width=".8"/>
      <path d="M18.2 19.6c3.6-3 8.4-4.4 13.8-4.4s10.2 1.4 13.8 4.4" fill="none" stroke="#1B1B1D" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M18.8 22.3c3.6-2.9 8.2-4.2 13.2-4.2s9.6 1.3 13.2 4.2" fill="none" stroke="#1B1B1D" stroke-width="2.2" stroke-linecap="round"/>`;
  } else {
    const sc = p.scarf, scD = shade(sc, .8), scL = shade(sc, 1.18);
    body = `<path d="M6 66c2-13 12-19 26-19s24 6 26 19z" fill="${scD}"/>
      <path d="M14.5 33c0-15 7.5-23.5 17.5-23.5S49.5 18 49.5 33c0 9-2.5 15-7 19.5H21.5c-4.5-4.5-7-10.5-7-19.5z" fill="${sc}"/>
      <path d="M20 50c3-1 5.5-3 7-6M44 50c-3-1-5.5-3-7-6" stroke="${scD}" stroke-width="1" fill="none" opacity=".7"/>
      <ellipse cx="32" cy="31" rx="10.6" ry="12.8" fill="${scL}"/>
      <ellipse cx="32" cy="31.4" rx="9.2" ry="11.4" fill="${sk}"/>
      <path d="M21.4 28.5c1.4-7.6 5.4-11.6 10.6-11.6s9.2 4 10.6 11.6c-2.6-4-6.2-6-10.6-6s-8 2-10.6 6z" fill="${scL}"/>
      <path d="M21.4 28.5c2.6-4 6.2-6 10.6-6s8 2 10.6 6" fill="none" stroke="${sc}" stroke-width=".8" opacity=".7"/>
      ${eyes}
      <path d="M26.1 30.2l-.9-.8M37.9 30.2l.9-.8" stroke="#241C17" stroke-width=".7" stroke-linecap="round"/>
      <path d="M25.6 26.9c1.2-.8 2.7-.9 4-.4M34.4 26.5c1.3-.5 2.8-.4 4 .4" stroke="#3A2A22" stroke-width=".9" fill="none" stroke-linecap="round"/>
      <path d="M31.5 31l-.6 3c.7.3 1.5.3 2.2 0" stroke="${shade(sk, .78)}" stroke-width=".75" fill="none" stroke-linecap="round"/>
      <path d="M29.4 37.4c1.6 1.1 3.6 1.1 5.2 0-.8 1.3-1.6 1.8-2.6 1.8s-1.8-.5-2.6-1.8z" fill="#B56A63"/>
      <ellipse cx="26" cy="34.6" rx="2" ry="1.2" fill="#E58E80" opacity=".22"/><ellipse cx="38" cy="34.6" rx="2" ry="1.2" fill="#E58E80" opacity=".22"/>
      ${glasses}
      <path d="M22.4 40c2.4 4.4 5.7 6.4 9.6 6.4s7.2-2 9.6-6.4c.6 3.6-.2 7-2.2 9.4H24.6c-2-2.4-2.8-5.8-2.2-9.4z" fill="${sc}"/>
      <path d="M24.6 49.4c3-1.8 5.4-2.6 7.4-2.6s4.4.8 7.4 2.6" stroke="${scD}" stroke-width=".9" fill="none"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 9 44 44"><clipPath id="c"><circle cx="32" cy="31" r="22"/></clipPath><g clip-path="url(#c)"><rect width="64" height="64" fill="${p.bg}"/>${body}</g></svg>`;
  return (_avc[id] = 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/\s+/g, ' ')));
}
