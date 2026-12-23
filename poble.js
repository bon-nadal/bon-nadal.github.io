/* Felicitació de Nadal: un poble del Pirineu que s'encén a cops de campana.
   Tot el dibuix i tot el so es generen aquí; no hi ha imatges ni biblioteques. */
(() => {
'use strict';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* Atzar amb llavor: el poble surt sempre igual */
function rng(s) {
  return () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- Colors: capvespre i nit ---------- */
const DUSK = {
  sky: [[0, '#17404a'], [.3, '#3a6f70'], [.52, '#86a895'], [.68, '#e3d3a4'], [.8, '#f2b98a'], [1, '#f2b98a']],
  peakLit: '#f6dcbb', peakShade: '#7e9f99', peakLit2: '#dfd3b8', peakShade2: '#628983', haze: '233,205,165',
  forest: '#3c6a66', forest2: '#2d5854',
  snow: '#f4f1e2', snowMid: '#d3dfd3', snowShade: '#a5c1ba', snowDeep: '#7fa5a1', path: '#b9cfc6',
  wall: ['#9c8d78', '#ab9678', '#8a8576'], wallLight: ['#b8a68a', '#c7ad88', '#a69d88'], wallShade: ['#6b6a60', '#75695a', '#5f645d'],
  church: '#b39c7b', churchShade: '#7c705e', churchLine: '#8d7b62', churchLight: '#cbb490',
  slate: '#3d5557', wood: '#5a4032', woodLight: '#7f5b41', pane: '#29424a', frame: '#d6c9ab',
  shut: ['#c23c2b', '#2f6c65', '#6d4b36'], fir: '#2d5a54', firDark: '#1f4541', ink: '#1d3538',
  stone: '#8f9a90', bark: '#6e4d38', cut: '#e2c08f', red: '#c93a29', cream: '#fbf1dc', stars: 0
};
const NIGHT = {
  sky: [[0, '#03131a'], [.35, '#072630'], [.6, '#0e3d45'], [.8, '#1b5657'], [1, '#1b5657']],
  peakLit: '#3c7577', peakShade: '#174850', peakLit2: '#2f6568', peakShade2: '#123e46', haze: '32,92,94',
  forest: '#0e343b', forest2: '#0a2a31',
  snow: '#6b999a', snowMid: '#4a7b7e', snowShade: '#2c5c62', snowDeep: '#1a444b', path: '#376a6f',
  wall: ['#33464a', '#3a4a49', '#2e4246'], wallLight: ['#405558', '#475855', '#3a5053'], wallShade: ['#1c3035', '#203235', '#192d33'],
  church: '#3d4f4f', churchShade: '#20343a', churchLine: '#2a3e41', churchLight: '#4c605d',
  slate: '#0d242a', wood: '#1d2a2c', woodLight: '#2f3a38', pane: '#081b21', frame: '#4f6a69',
  shut: ['#6d2c2a', '#164140', '#2d312f'], fir: '#113840', firDark: '#0a272e', ink: '#05161b',
  stone: '#2f4d51', bark: '#2f302e', cut: '#6f6a58', red: '#7d2b28', cream: '#9fb0a6', stars: 1
};

/* ---------- Estat ---------- */
let W = 0, H = 0, D = 1, U = 1, CX = 0;      // mida, densitat, escala del poble
let LIFT = 0, cam = 0, camAt = -1;           // quant puja la mirada cap al cel
let night = 0, nightTo = 0;
let step = 0;                                // passos del final: so, missatge, botons
let time = 0, last = 0;
let tolls = 0, lastToll = -1e4, finaleAt = -1;
let swing = 0, swingV = 0, nextNudge = 1.2;
let wins = [], smokes = [], sparks = [], rings = [], flakes = [], glowText = null, baked = null;
const APEX = 536, BELL_Y = 452;              // punta del campanar i eix de la campana

const layers = ['farDusk', 'farNight', 'nearDusk', 'nearNight'].map($);
const [farDusk, farNight, nearDusk, nearNight] = layers;
const live = $('live'), g = live.getContext('2d');

/* ---------- Pintor ---------- */
function painter(c, P, seed, record) {
  const r = rng(seed);
  const poly = (pts, fill) => {
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath(); c.fillStyle = fill; c.fill();
  };
  const line = (x1, y1, x2, y2, w, col) => {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
  };
  const arch = (x, yb, w, h) => {            // porta o finestra d'arc rodó, x = centre
    c.beginPath(); c.moveTo(x - w / 2, yb); c.lineTo(x - w / 2, yb - h + w / 2);
    c.arc(x, yb - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, yb); c.closePath();
  };
  /* vora de neu amb gruix irregular entre dos punts */
  const drift = (x1, y1, x2, y2, th, col) => {
    const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 9));
    c.beginPath(); c.moveTo(x1, y1 - th);
    c.lineTo(x2, y2 - th);
    let px = x2, py = y2 + th * .2;
    c.lineTo(px, py);
    for (let i = n - 1; i >= 0; i--) {
      const t = i / n, x = mix(x1, x2, t), y = mix(y1, y2, t) + th * (.05 + r() * .75);
      c.quadraticCurveTo(px + (x - px) * .5, Math.max(py, y) + th * .35, x, y);
      px = x; py = y;
    }
    c.closePath(); c.fillStyle = col; c.fill();
  };
  const stones = (pts, n, dark, light) => {
    c.save(); c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath(); c.clip();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let i = 0; i < n; i++) {
      const x = mix(x0, x1, r()), y = mix(y0, y1, r()), w = 2.5 + r() * 4, h = 1.2 + r() * 1.4, d = r() > .45;
      c.globalAlpha = .16 + r() * .2; c.fillStyle = d ? dark : light;
      c.fillRect(x, y, w, h);
    }
    c.restore();
  };
  const win = (x, yb, w, h, type = 'rect', extra = {}) => {
    if (type === 'rect') {
      c.fillStyle = P.frame; c.fillRect(x - w / 2 - 1.3, yb - h - 1.8, w + 2.6, h + 3);
      if (extra.shut != null) {
        c.fillStyle = P.shut[extra.shut];
        c.fillRect(x - w - 1.6, yb - h, w * .55, h); c.fillRect(x + w / 2 + 1.1 + .4, yb - h, w * .55, h);
      }
      c.fillStyle = P.pane; c.fillRect(x - w / 2, yb - h, w, h);
      c.fillStyle = P.snow; c.fillRect(x - w / 2 - 2.4, yb, w + 4.8, 2);
    } else if (type === 'arch') {
      arch(x, yb, w + 2.6, h + 1.6); c.fillStyle = extra.rim || P.churchLight; c.fill();
      arch(x, yb, w, h); c.fillStyle = P.pane; c.fill();
    } else {
      c.beginPath(); c.arc(x, yb - h / 2, w / 2 + 1.6, 0, TAU); c.fillStyle = P.churchLight; c.fill();
      c.beginPath(); c.arc(x, yb - h / 2, w / 2, 0, TAU); c.fillStyle = P.pane; c.fill();
    }
    if (record) wins.push({ x, y: yb - h / 2, w, h, type, ...extra });
  };

  /* el que es dibuixa davant tapa les finestres que ja hi havia */
  const inside = (pts, x, y) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  };
  const hide = pts => {
    if (record) wins = wins.filter(v => ![[0, 0], [-.46, -.46], [.46, -.46], [-.46, .46], [.46, .46]].some(k => inside(pts, v.x + k[0] * v.w, v.y + k[1] * v.h)));
  };

  /* Casa de pedra amb teulada de llosa nevada. dir 1: façana a l'esquerra; -1: a la dreta */
  const house = o => {
    const { x, y, w, h, roof, side, dir = 1, tone = 0, shut = 0 } = o;
    const X = v => x + dir * v, yb = -y, ye = yb - h, ya = ye - roof, m = w / 2, ov = 1.14, sn = o.snow || 6;
    const front = [[X(0), yb + 8], [X(0), ye], [X(m), ya], [X(w), ye], [X(w), yb + 8]];
    const flank = [[X(w), yb + 8], [X(w), ye], [X(w + side), ye], [X(w + side), yb + 8]];
    const eaveY = ya + roof * ov, eaveX = m + m * ov;
    hide([[X(m - m * ov - 2), yb + 6], [X(m - m * ov - 2), eaveY - sn], [X(m), ya - sn], [X(m + side + 5), ya - sn], [X(eaveX + side + 5), eaveY], [X(eaveX + side + 5), yb + 6]]);
    /* ombra a la neu */
    c.globalAlpha = .4; c.beginPath(); c.ellipse(X((w + side) / 2) + 5, yb + 4, (w + side) / 2 + 9, 7, 0, 0, TAU); c.fillStyle = P.snowDeep; c.fill(); c.globalAlpha = 1;
    /* xemeneia darrere la carena */
    if (o.chimney) {
      const cx = m + side * o.chimney;
      hide([[X(cx - 7), ya], [X(cx - 7), ya - 19], [X(cx + 7), ya - 19], [X(cx + 7), ya]]);
      poly([[X(cx - 5), ya + 8], [X(cx - 5), ya - 15], [X(cx + 5), ya - 15], [X(cx + 5), ya + 8]], P.wallShade[tone]);
      drift(X(cx - 7), ya - 15, X(cx + 7), ya - 15, 4, P.snow);
      if (record) smokes.push({ x: X(cx), y: ya - 20 });
    }
    poly(flank, dir === 1 ? P.wallShade[tone] : P.wallLight[tone]);
    stones(flank, side * h / 34, P.ink, P.frame);
    poly(front, P.wall[tone]);
    stones(front, w * h / 26, P.ink, P.frame);
    /* cantoneres */
    for (let q = 0, qy = yb; qy > ye + 6; q++, qy -= 6.5) {
      c.fillStyle = P.wallLight[tone];
      const l = q % 2 ? 4 : 6.5;
      c.fillRect(Math.min(X(0), X(l)), qy - 5, l, 4.6);
      c.fillRect(Math.min(X(w), X(w - l)), qy - 5, l, 4.6);
    }
    /* ombra sota els ràfecs */
    c.globalAlpha = .28;
    poly([[X(0), ye], [X(m), ya], [X(w), ye], [X(w), ye + 9], [X(m), ya + 11], [X(0), ye + 9]], P.ink);
    poly([[X(w), ye], [X(w + side), ye], [X(w + side), ye + 9], [X(w), ye + 9]], P.ink);
    c.globalAlpha = 1;
    /* finestres */
    (o.rows || []).forEach(q => {
      for (let i = 0; i < q.n; i++) win(X(w * (i + .5 + (q.off || 0)) / q.n), yb - q.y, q.w || 9, q.h || 13, 'rect', { shut: q.bare ? null : shut, base: y });
    });
    (o.sideRows || []).forEach(q => {
      for (let i = 0; i < q.n; i++) win(X(w + side * (i + .5) / q.n), yb - q.y, q.w || 7.5, q.h || 12, 'rect', { shut: null, base: y });
    });
    if (o.attic) win(X(m), ye - roof * .16, 7, 9, 'rect', { shut: null, base: y });
    /* balcó de fusta */
    if (o.balcony) {
      const by = yb - o.balcony, a = X(w * .1), b = X(w * .9), x0 = Math.min(a, b), x1 = Math.max(a, b);
      for (let v = x0 + 2; v <= x1 - 1; v += 4.6) line(v, by - 10, v, by, 1.3, P.wood);
      line(x0, by, x1, by, 2.8, P.wood); line(x0, by - 10, x1, by - 10, 1.8, P.woodLight);
      drift(x0 - 1, by - 11, x1 + 1, by - 11, 2.2, P.snow);
    }
    /* portal adovellat */
    if (o.door != null) {
      const dx = X(w * o.door);
      arch(dx, yb + 1, 25, 31); c.fillStyle = P.frame; c.fill();
      for (let a = Math.PI; a <= TAU + .01; a += Math.PI / 7) line(dx + Math.cos(a) * 8.5, yb - 17 + Math.sin(a) * 8.5, dx + Math.cos(a) * 12.5, yb - 17 + Math.sin(a) * 12.5, .7, P.wall[tone]);
      arch(dx, yb + 1, 16, 26); c.fillStyle = P.wood; c.fill();
      line(dx, yb - 23, dx, yb, .8, P.ink);
      c.beginPath(); c.arc(dx, yb - 15, 4.6, 0, TAU); c.lineWidth = 2.6; c.strokeStyle = P.fir; c.stroke();
      c.beginPath(); c.arc(dx, yb - 10.2, 1.5, 0, TAU); c.fillStyle = P.red; c.fill();
      if (record) wins.push({ x: dx + dir * 17, y: yb - 28, w: 3.4, h: 5, type: 'lamp', base: y });
      line(dx + dir * 17, yb - 33, dx + dir * 17, yb - 29, 1.2, P.ink);
      c.fillStyle = P.pane; c.fillRect(dx + dir * 17 - 2.2, yb - 31, 4.4, 6);
    }
    /* teulada: llosa i neu a sobre */
    poly([[X(m), ya], [X(m + side + 4), ya], [X(eaveX + side + 4), eaveY + 2.5], [X(eaveX), eaveY + 2.5]], P.slate);
    const roofCol = dir === 1 ? P.snowMid : P.snow;
    poly([[X(m), ya - sn], [X(m + side + 4), ya - sn], [X(eaveX + side + 4.5), eaveY - sn * .5], [X(eaveX), eaveY - sn * .5]], roofCol);
    drift(Math.min(X(eaveX), X(eaveX + side + 4.5)), eaveY - 1, Math.max(X(eaveX), X(eaveX + side + 4.5)), eaveY - 1, sn * .62, roofCol);
    /* frontó: llosa i gruix de neu */
    const lx = m - m * ov;
    poly([[X(lx), eaveY + 3], [X(lx), eaveY - 1], [X(m), ya - 2], [X(eaveX), eaveY - 1], [X(eaveX), eaveY + 3], [X(m), ya + 4]], P.slate);
    c.beginPath();
    c.moveTo(X(lx - 1), eaveY + .5);
    c.quadraticCurveTo(X(lx - 1.5), eaveY - sn, X(lx + 4), eaveY - sn * 1.05 - 3);
    c.lineTo(X(m - 3), ya - sn * 1.3 + 1.6);
    c.quadraticCurveTo(X(m), ya - sn * 1.5, X(m + 3), ya - sn * 1.3 + 1.6);
    c.lineTo(X(eaveX - 4), eaveY - sn * 1.05 - 3);
    c.quadraticCurveTo(X(eaveX + 1.5), eaveY - sn, X(eaveX + 1), eaveY + .5);
    c.lineTo(X(m), ya + .5); c.closePath();
    c.fillStyle = P.snow; c.fill();
    /* neu acumulada al peu de les parets, menys davant de la porta */
    const b0 = Math.min(X(-5), X(w + side + 5)), b1 = Math.max(X(-5), X(w + side + 5)), gap = o.door != null ? X(w * o.door) : 1e4;
    const melt = c.createLinearGradient(0, yb - 5, 0, yb + 11);
    melt.addColorStop(0, P.snow); melt.addColorStop(.45, P.snow); melt.addColorStop(1, P.snowMid + '00');
    c.beginPath(); c.moveTo(b0, yb + 11);
    for (let x = b0; x <= b1 + .1; x += (b1 - b0) / 26) {
      const e = clamp(Math.min(x - b0, b1 - x) / 9), d = clamp((Math.abs(x - gap) - 9) / 9);
      c.lineTo(x, yb + 7 - (7 + (3 + r() * 1.3 + Math.sin(x * .22) * 1.5) * d) * e);
    }
    c.lineTo(b1, yb + 11); c.closePath(); c.fillStyle = melt; c.fill();
  };

  const fir = (x, y, h, front) => {
    const w = h * .44, n = 5, yb = -y;
    hide([[x - w * .42, yb], [x, yb - h], [x + w * .42, yb]]);
    c.fillStyle = P.wood; c.fillRect(x - h * .025, yb - h * .12, h * .05, h * .14);
    for (let i = 0; i < n; i++) {
      const t = i / n, yy = yb - h * (.08 + t * .74), ww = w * (1 - t * .8), hh = h * .36 * (1 - t * .3);
      const j = (r() - .5) * w * .06;
      c.beginPath(); c.moveTo(x + j, yy - hh);
      c.quadraticCurveTo(x + ww * .22, yy - hh * .35, x + ww / 2, yy);
      c.quadraticCurveTo(x + ww * .2, yy - hh * .02, x, yy + hh * .1);
      c.quadraticCurveTo(x - ww * .2, yy - hh * .02, x - ww / 2, yy);
      c.quadraticCurveTo(x - ww * .22, yy - hh * .35, x + j, yy - hh);
      c.fillStyle = front ? P.firDark : P.fir; c.fill();
      c.beginPath(); c.moveTo(x + j, yy - hh);
      c.quadraticCurveTo(x - ww * .22, yy - hh * .35, x - ww / 2, yy);
      c.quadraticCurveTo(x - ww * .3, yy - hh * .22, x - ww * .16, yy - hh * .16);
      c.quadraticCurveTo(x - ww * .08, yy - hh * .5, x + ww * .12, yy - hh * .46);
      c.closePath(); c.globalAlpha = front ? .82 : .92; c.fillStyle = i % 2 ? P.snowMid : P.snow; c.fill(); c.globalAlpha = 1;
    }
  };

  /* franja de neu: fn(x) dona l'alçada */
  const ground = (fn, x0, x1, top, bottom, depth, crest) => {
    c.beginPath(); c.moveTo(x0, 40);
    for (let x = x0; x <= x1; x += 8) c.lineTo(x, -fn(x));
    c.lineTo(x1, 40); c.closePath();
    const y = -(crest || fn(0)), q = c.createLinearGradient(0, y - 16, 0, y + depth);
    q.addColorStop(0, top); q.addColorStop(1, bottom);
    c.fillStyle = q; c.fill();
  };

  return { r, poly, line, arch, drift, stones, win, house, fir, ground };
}

/* ---------- Església i campanar ---------- */
function church(c, P, k, record) {
  const { poly, line, arch, drift, stones, win } = k;
  const base = 206;
  /* nau: capçalera amb absis */
  const n0 = -122, n1 = -34, eave = 288, top = 332, mid = (n0 + n1) / 2;
  poly([[mid, -top], [mid + 142, -top], [n1 + 146, -eave + 5], [n1, -eave + 5]], P.slate);
  poly([[mid, -top - 6], [mid + 142, -top - 6], [n1 + 146, -eave + 1], [n1, -eave + 1]], P.snowMid);
  poly([[n1, -base], [n1, -eave], [n1 + 138, -eave], [n1 + 138, -base]], P.churchShade);
  drift(n1, -eave + 3, n1 + 147, -eave + 3, 4, P.snowMid);
  win(69, -base - 34, 6, 20, 'arch', { rim: P.churchLine, base });
  const wall = [[n0, -base + 6], [n0, -eave], [mid, -top], [n1, -eave], [n1, -base + 6]];
  poly(wall, P.church); stones(wall, 190, P.ink, P.cream);
  c.globalAlpha = .25; poly([[n0, -eave], [mid, -top], [n1, -eave], [n1, -eave + 8], [mid, -top + 11], [n0, -eave + 8]], P.ink); c.globalAlpha = 1;
  win(mid, -302, 12, 12, 'round', { base });
  const ap = 30, at = 272;
  const q = c.createLinearGradient(mid - ap, 0, mid + ap, 0);
  q.addColorStop(0, P.churchLight); q.addColorStop(.5, P.church); q.addColorStop(1, P.churchShade);
  c.fillStyle = q; c.fillRect(mid - ap, -at, ap * 2, at - base + 6);
  stones([[mid - ap, -at], [mid + ap, -at], [mid + ap, -base], [mid - ap, -base]], 90, P.ink, P.cream);
  for (let i = 0; i < 8; i++) {              // arcuacions llombardes
    c.beginPath(); c.arc(mid - ap + 3.75 + i * 7.5, -at + 11, 2.9, Math.PI, 0); c.lineWidth = 1.5; c.strokeStyle = P.churchLine; c.stroke();
  }
  [-ap + 1.5, -10, 10, ap - 1.5].forEach(d => line(mid + d, -at + 11, mid + d, -base, 1.8, P.churchLine));
  win(mid - 19, -base - 26, 5.5, 19, 'arch', { base }); win(mid, -base - 26, 6.5, 21, 'arch', { base }); win(mid + 19, -base - 26, 5.5, 19, 'arch', { base });
  c.beginPath(); c.moveTo(mid - ap - 5, -at + 3); c.quadraticCurveTo(mid - 16, -at - 9, mid, -at - 21); c.quadraticCurveTo(mid + 16, -at - 9, mid + ap + 5, -at + 3); c.closePath(); c.fillStyle = P.slate; c.fill();
  c.beginPath(); c.moveTo(mid - ap - 6, -at + 1); c.quadraticCurveTo(mid - 16, -at - 14, mid, -at - 25); c.quadraticCurveTo(mid + 16, -at - 14, mid + ap + 6, -at + 1); c.quadraticCurveTo(mid, -at + 5, mid - ap - 6, -at + 1); c.fillStyle = P.snow; c.fill();
  c.beginPath(); c.moveTo(n0 - 6, -eave + 4); c.lineTo(mid, -top - 8); c.lineTo(n1 + 4, -eave + 1); c.lineTo(n1 + 4, -eave + 5); c.lineTo(mid, -top + 1); c.lineTo(n0 - 6, -eave + 8); c.closePath(); c.fillStyle = P.snow; c.fill();

  /* campanar */
  const a = -35, b = 35, s = 59, t0 = 206, t1 = 484;
  const face = [[a, -t0 + 6], [a, -t1], [b, -t1], [b, -t0 + 6]], flank = [[b, -t0 + 6], [b, -t1], [s, -t1], [s, -t0 + 6]];
  poly(flank, P.churchShade); stones(flank, 150, P.ink, P.church);
  poly(face, P.church); stones(face, 420, P.ink, P.cream);
  const floors = [258, 302, 346, 390];
  floors.concat(t1 - 5).forEach((y, i) => {
    if (i) {                                  // fris d'arquets sota cada cornisa
      for (let x = a + 7.5; x < b - 4; x += 7.9) { c.beginPath(); c.arc(x, -y + 8.5, 3, Math.PI, 0); c.lineWidth = 1.5; c.strokeStyle = P.churchLine; c.stroke(); }
    }
    c.fillStyle = P.churchLight; c.fillRect(a - 1.5, -y - 2, b - a + 3, 3.2);
    c.fillStyle = P.churchLine; c.fillRect(b + 1.5, -y - 2, s - b, 3.2);
  });
  c.fillStyle = P.churchLight; c.fillRect(a, -t1, 5, t1 - t0); c.fillStyle = P.churchLine; c.fillRect(b - 4, -t1, 4, t1 - t0);
  arch(0, -t0 - 1, 19, 34); c.fillStyle = P.churchLight; c.fill(); arch(0, -t0 - 1, 13, 29); c.fillStyle = P.wood; c.fill();
  for (let i = 0; i < 3; i++) {
    const y = -floors[i] - 7;
    win(-9, y, 11, 25, 'arch', { floor: i + 1, base: t0 }); win(9, y, 11, 25, 'arch', { floor: i + 1, base: t0 });
    c.fillStyle = P.churchLight; c.fillRect(-1.7, y - 21, 3.4, 21);
    win((b + s) / 2 + .5, y, 7, 22, 'arch', { floor: i + 1, base: t0, rim: P.churchLine });
  }
  /* cambra de la campana */
  arch(0, -400, 54, 78); c.fillStyle = P.churchLight; c.fill();
  arch(0, -400, 47, 74.5); c.fillStyle = P.ink; c.fill();
  arch((b + s) / 2 + .5, -404, 11, 62); c.fillStyle = P.ink; c.fill();
  line(-24, -401, 24, -401, 2.6, P.churchLight);
  drift(-25, -401.5, 25, -401.5, 2.2, P.snow);
  /* coberta piramidal */
  poly([[a - 6, -t1 + 1], [7, -APEX], [b + 4, -t1 + 1]], P.slate); poly([[b + 4, -t1 + 1], [7, -APEX], [s + 6, -t1 + 1]], P.slate);
  poly([[a - 7, -t1 - 2], [7, -APEX - 5], [b + 3, -t1 - 2]], P.snow); poly([[b + 3, -t1 - 2], [7, -APEX - 5], [s + 7, -t1 - 2]], P.snowShade);
  drift(a - 7, -t1, b + 4, -t1, 4, P.snow); drift(b + 3, -t1, s + 7, -t1, 4, P.snowShade);
  line(7, -APEX - 3, 7, -APEX - 19, 1.7, P.ink); line(2, -APEX - 14, 12, -APEX - 14, 1.7, P.ink);
}

/* Un tió de Nadal al primer pla */
function tio(c, P, x, y, s) {
  c.save(); c.translate(x, -y); c.scale(s, s);
  c.globalAlpha = .35; c.beginPath(); c.ellipse(8, 5, 36, 5, 0, 0, TAU); c.fillStyle = P.snowDeep; c.fill(); c.globalAlpha = 1;
  c.lineCap = 'round'; c.strokeStyle = P.bark; c.lineWidth = 4;
  [[-14, -10, -19, 4], [-3, -10, -1, 4]].forEach(l => { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
  c.beginPath(); c.moveTo(-14, -27); c.lineTo(36, -19); c.quadraticCurveTo(43, -9, 36, 2); c.lineTo(-14, -5); c.closePath(); c.fillStyle = P.bark; c.fill();
  /* manta */
  c.beginPath(); c.moveTo(4, -27); c.quadraticCurveTo(22, -29, 38, -21); c.quadraticCurveTo(48, -8, 43, 4); c.quadraticCurveTo(34, 1, 27, 4); c.quadraticCurveTo(18, 0, 8, 3); c.quadraticCurveTo(2, -10, 4, -27); c.fillStyle = P.red; c.fill();
  c.save(); c.clip(); c.strokeStyle = P.cream; c.lineWidth = 1.5; c.globalAlpha = .85;
  for (let v = 12; v < 48; v += 9) { c.beginPath(); c.moveTo(v - 1, -32); c.quadraticCurveTo(v + 3, -12, v, 8); c.stroke(); }
  for (let v = -18; v < 4; v += 8.5) { c.beginPath(); c.moveTo(0, v - 3); c.quadraticCurveTo(24, v - 4, 50, v + 4); c.stroke(); }
  c.restore();
  /* cara */
  c.beginPath(); c.ellipse(-15, -16, 10, 12, 0, 0, TAU); c.fillStyle = P.cut; c.fill(); c.lineWidth = 1.6; c.strokeStyle = P.bark; c.stroke();
  c.fillStyle = P.ink;
  c.beginPath(); c.arc(-19, -17.5, 1.5, 0, TAU); c.arc(-11.5, -17.5, 1.5, 0, TAU); c.fill();
  c.beginPath(); c.arc(-15.2, -13.5, 4.2, .25, Math.PI - .25); c.lineWidth = 1.3; c.strokeStyle = P.ink; c.stroke();
  c.beginPath(); c.arc(-15.3, -14.6, 1.8, 0, TAU); c.fillStyle = P.red; c.fill();
  /* barretina */
  c.beginPath(); c.moveTo(-25.5, -22); c.quadraticCurveTo(-24, -40, -8, -39); c.quadraticCurveTo(8, -38, 9, -27); c.quadraticCurveTo(4, -31, -2, -29); c.quadraticCurveTo(-4, -26, -4.5, -21.5); c.closePath(); c.fillStyle = P.red; c.fill();
  c.beginPath(); c.moveTo(-26, -20.5); c.quadraticCurveTo(-15, -27, -4, -20.5); c.lineWidth = 4; c.strokeStyle = P.ink; c.stroke();
  c.restore();
}

/* ---------- Capa llunyana: cel, muntanyes, bosc ---------- */
function paintFar(c, P, h) {
  const k = painter(c, P, 5), { r, poly } = k;
  const span = W / 2 / U + 80, topY = -(h / U);
  const q = c.createLinearGradient(0, topY + LIFT / U, 0, -270);
  P.sky.forEach(s => q.addColorStop(s[0], s[1]));
  c.fillStyle = q; c.fillRect(-span, topY - 10, span * 2, h / U + 20);
  const rs = rng(77), area = span * 2 * -topY;
  for (let i = 0, n = area / 3000; i < n; i++) {
    const x = mix(-span, span, rs()), y = mix(topY, -380, Math.pow(rs(), 1.4)), s = .5 + rs() * .8;
    if (P.stars) { c.globalAlpha = .25 + rs() * .5; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = '#e8f3e4'; c.fill(); } else rs();
  }
  c.globalAlpha = 1;

  const mountain = (xp, hp, wl, wr, base, lit, shade) => {
    const n = 10, L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, j = i && i < n ? (r() - .5) * 11 : 0, e = Math.pow(t, 1.07);
      L.push([xp - wl * (1 - t) + j * .7, -(base + (hp - base) * e) + j]);
    }
    for (let i = n; i >= 0; i--) {
      const t = i / n, j = i && i < n ? (r() - .5) * 11 : 0, e = Math.pow(t, 1.07);
      R.push([xp + wr * (1 - t) + j * .7, -(base + (hp - base) * e) + j]);
    }
    poly([...L, ...R, [xp + wr, 0], [xp - wl, 0]], lit);
    const S = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      S.push([xp + (.1 + (r() - .5) * .16 + (i % 2 ? -.045 : .045)) * wr * (1 - t), -(base + (hp - base) * t)]);
    }
    poly([...S, ...R.slice(1), [xp + wr, 0], [xp, 0]], shade);
    for (let i = 0; i < 6; i++) {             // canals a la cara il·luminada
      const p = L[3 + Math.floor(r() * (n - 4))], d = 20 + r() * 40;
      poly([[p[0] + 1, p[1] + 3], [p[0] + 5 + r() * 5, p[1] + d * .5], [p[0] + 3 + r() * 9, p[1] + d], [p[0] - 2 + r() * 3, p[1] + d * .55]], shade);
    }
  };
  /* cadena del fons */
  const far = [];
  for (let x = 290; x < span + 200; x += 118) { far.push([x + r() * 40, 350 + r() * 66]); far.push([-x - 30 - r() * 40, 346 + r() * 70]); }
  far.sort((a, b) => b[1] - a[1]).forEach(p => mountain(p[0], p[1], 150 + r() * 60, 150 + r() * 60, 236, P.peakLit2, P.peakShade2));
  mountain(206, 372, 150, 150, 236, P.peakLit2, P.peakShade2);
  mountain(112, 418, 160, 140, 236, P.peakLit, P.peakShade);
  mountain(-226, 366, 130, 120, 236, P.peakLit2, P.peakShade2);
  mountain(-82, 428, 104, 170, 236, P.peakLit, P.peakShade);   // dos cims bessons
  mountain(-146, 452, 170, 92, 236, P.peakLit, P.peakShade);
  const mist = c.createLinearGradient(0, -400, 0, -250);
  mist.addColorStop(0, `rgba(${P.haze},0)`); mist.addColorStop(1, `rgba(${P.haze},.9)`);
  c.fillStyle = mist; c.fillRect(-span, -400, span * 2, 400);

  /* bosc */
  const wood = (y0, amp, col, hh, step) => {
    const f = x => y0 + Math.sin(x * .011 + y0) * amp + Math.abs(x) * .1;
    c.beginPath(); c.moveTo(-span, 40);
    for (let x = -span; x < span; x += step) {
      const y = f(x), hz = hh * (.65 + r() * .7);
      c.lineTo(x, -y); c.lineTo(x + step * .5, -y - hz); c.lineTo(x + step, -y + 1);
    }
    c.lineTo(span, 40); c.closePath(); c.fillStyle = col; c.fill();
  };
  wood(270, 14, P.forest, 15, 7.5);
  wood(246, 10, P.forest2, 19, 9);
}

/* ---------- Capa propera: el poble ---------- */
function paintNear(c, P, record) {
  const k = painter(c, P, 11, record), { r, house, fir, ground, line, poly, drift } = k;
  const span = W / 2 / U + 60;
  const far = Math.max(0, span - 235);
  const slope = x => Math.max(0, Math.abs(x) - 210);

  /* terrassa del darrere */
  const g1 = x => 238 + Math.sin(x * .02) * 4 - slope(x) * .05;
  ground(g1, -span, span, P.snow, P.snowShade, 70);
  for (let i = 0; i < 9 + far / 12; i++) {
    const x = mix(-span, span, r()), h = 34 + r() * 26;
    if (Math.abs(x) > 128 || h < 0) fir(x, g1(x) - 2, h);
  }
  house({ x: -204, y: 238, w: 42, h: 40, roof: 22, side: 30, tone: 1, shut: 1, chimney: .5, snow: 5, rows: [{ y: 18, n: 2, w: 7, h: 10 }], sideRows: [{ y: 18, n: 1, w: 6, h: 10 }] });
  house({ x: 196, y: 236, w: 46, h: 44, roof: 24, side: 34, dir: -1, tone: 2, shut: 0, snow: 5, rows: [{ y: 22, n: 2, w: 7, h: 11 }], sideRows: [{ y: 22, n: 2, w: 6, h: 10 }] });
  /* cases dels costats, si la pantalla és ampla */
  for (let i = 0; i * 118 < far; i++) {
    for (const s of [-1, 1]) {
      const x = s * (262 + i * 118 + r() * 26), y = 226 - i * 8 + r() * 10, w = 46 + r() * 10, side = 30 + r() * 12;
      const tone = Math.floor(r() * 3), shut = Math.floor(r() * 3), h = 44 + r() * 12;
      house({ x: x + (s < 0 ? -w : w), y, w, h, roof: 25, side, dir: s < 0 ? 1 : -1, tone, shut, snow: 5, chimney: r() > .5 ? .5 : 0, rows: [{ y: h * .5, n: 2, w: 7, h: 11 }], sideRows: [{ y: h * .5, n: 1, w: 6, h: 10 }] });
    }
  }

  /* terrassa de l'església */
  const g2 = x => 206 + Math.sin(x * .017 + 1) * 5 - slope(x) * .08;
  ground(g2, -span, span, P.snow, P.snowShade, 80);
  church(c, P, k, record);
  house({ x: 168, y: 196, w: 54, h: 58, roof: 30, side: 34, dir: -1, tone: 1, shut: 2, chimney: .5, rows: [{ y: 34, n: 2, w: 8, h: 12 }], sideRows: [{ y: 34, n: 2, w: 7, h: 12 }] });
  house({ x: -196, y: 184, w: 56, h: 60, roof: 30, side: 34, tone: 2, shut: 0, chimney: .4, rows: [{ y: 38, n: 2, w: 8, h: 12 }], sideRows: [{ y: 38, n: 1, w: 7, h: 12 }] });
  fir(88, 190, 40); fir(-134, 192, 46);

  /* terrassa del davant */
  const g3 = x => 158 + Math.sin(x * .014 + 2.2) * 6 - slope(x) * .12;
  ground(g3, -span, span, P.snow, P.snowShade, 95);
  for (let i = 0; i * 150 < far; i++) {
    for (const s of [-1, 1]) {
      const x = s * (300 + i * 150 + r() * 24), y = 122 - i * 9 + r() * 12, w = 66 + r() * 14, side = 44 + r() * 12, h = 62 + r() * 10;
      const tone = Math.floor(r() * 3), shut = Math.floor(r() * 3);
      house({ x: x + (s < 0 ? -w * .8 : w * .8), y, w, h, roof: 36, side, dir: s < 0 ? 1 : -1, tone, shut, chimney: .5, attic: true, door: r() > .5 ? .28 : null, rows: [{ y: h * .56, n: 3, w: 8, h: 13 }], sideRows: [{ y: h * .56, n: 2, w: 7.5, h: 12 }, { y: h * .16, n: 1, w: 7.5, h: 12 }] });
      fir(x + s * 78, y - 8, 62 + r() * 26);
    }
  }
  /* camí que puja a l'església */
  c.beginPath(); c.moveTo(-64, 20);
  c.bezierCurveTo(-52, -70, 34, -92, 18, -140); c.bezierCurveTo(10, -168, -8, -178, -7, -206);
  c.lineTo(8, -206); c.bezierCurveTo(12, -180, 38, -166, 44, -138); c.bezierCurveTo(58, -92, 30, -60, 66, 20);
  c.closePath(); c.fillStyle = P.path; c.fill();
  for (let i = 0; i < 9; i++) {
    const t = i / 8, y = 122 + t * 78, x = mix(33, 1, Math.pow(t, .8)), w = mix(12, 6, t);
    line(x - w, -y, x + w, -y, 1.4, P.snowDeep);
  }

  house({ x: -222, y: 112, w: 88, h: 78, roof: 44, side: 48, tone: 0, shut: 0, chimney: .55, attic: true, door: .7, balcony: 40, rows: [{ y: 44, n: 3, w: 9.5, h: 16 }], sideRows: [{ y: 44, n: 2, w: 8, h: 14 }, { y: 12, n: 2, w: 8, h: 13 }] });
  house({ x: 224, y: 104, w: 90, h: 74, roof: 42, side: 50, dir: -1, tone: 1, shut: 1, chimney: .5, attic: true, door: .66, rows: [{ y: 43, n: 3, w: 9.5, h: 15 }], sideRows: [{ y: 43, n: 2, w: 8, h: 14 }, { y: 11, n: 2, w: 8, h: 13 }] });

  /* primer pla */
  const soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const g4 = x => (66 + Math.sin(x * .016 + .6) * 9 + slope(x) * .03) * soft((-26 - x) / 66) - 4;
  ground(g4, -span, -26, P.snow, P.snowMid, 80, 66);
  ground(x => (60 + Math.sin(x * .02 + 2) * 8 + slope(x) * .03) * soft((x - 22) / 60) - 4, 22, span, P.snow, P.snowMid, 80, 60);
  /* mur de pedra seca */
  for (let row = 0; row < 3; row++) for (let x = -span; x < -96; x += 13) {
    const w = 11 + r() * 4, h = 7.5;
    c.fillStyle = r() > .5 ? P.stone : P.wallShade[2];
    c.beginPath(); c.ellipse(x + (row % 2) * 6, -g4(x) + 14 - row * 7, w / 2, h / 2, (r() - .5) * .2, 0, TAU); c.fill();
  }
  for (let x = -span; x < -98; x += 40) drift(x - 1, -g4(x) - 3, Math.min(x + 41, -88), -g4(Math.min(x + 41, -88)) - 3, 5, P.snow);
  /* tanca */
  for (let x = 128; x < span; x += 30) { line(x, -34, x + (r() - .5) * 3, -62, 3.6, P.wood); drift(x - 4, -62, x + 4, -62, 3, P.snow); }
  line(122, -52, span, -50, 2.6, P.woodLight); line(122, -42, span, -41, 2.6, P.woodLight);
  tio(c, P, 82, 30, 1);
  fir(-188, -6, 150, true); fir(206, -16, 128, true);
  for (const s of [-1, 1]) for (let x = 330 + r() * 50; x < span; x += 130 + r() * 190) {
    const h = 88 + r() * 84;
    fir(s * x, -14 - r() * 16, h, true);
    if (r() > .45) fir(s * (x + 30 + r() * 12), -20, h * (.5 + r() * .2), true);
  }
}

/* ---------- Muntatge ---------- */
let grainTile = null;
function grain() {
  if (grainTile) return grainTile;
  const n = 160, t = document.createElement('canvas'); t.width = t.height = n;
  const q = t.getContext('2d'), im = q.createImageData(n, n), r = rng(3);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = r() > .5 ? 255 : 0;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 17;
  }
  q.putImageData(im, 0, 0);
  return grainTile = t;
}
function paint(cv, P, fn, h, arg) {
  cv.width = Math.round(W * D); cv.height = Math.round(h * D);
  cv.style.width = W + 'px'; cv.style.height = h + 'px';
  const c = cv.getContext('2d');
  c.setTransform(U * D, 0, 0, U * D, CX * D, h * D);
  fn(c, P, arg);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = c.createPattern(grain(), 'repeat'); c.fillRect(0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'source-over';
}

/* sprites de llum */
function radial(size, stops) {
  const t = document.createElement('canvas'); t.width = t.height = size;
  const q = t.getContext('2d'), gr = q.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(s => gr.addColorStop(s[0], s[1]));
  q.fillStyle = gr; q.fillRect(0, 0, size, size);
  return t;
}
const GLOW = radial(128, [[0, 'rgba(255,176,82,.62)'], [.25, 'rgba(255,146,58,.26)'], [.6, 'rgba(240,110,44,.07)'], [1, 'rgba(230,90,40,0)']]);
const SPARK = [
  radial(48, [[0, 'rgba(255,252,240,1)'], [.16, 'rgba(255,240,205,.95)'], [.34, 'rgba(255,190,105,.32)'], [1, 'rgba(255,150,70,0)']]),
  radial(48, [[0, 'rgba(255,244,214,1)'], [.16, 'rgba(255,206,122,.95)'], [.34, 'rgba(255,160,70,.32)'], [1, 'rgba(255,130,50,0)']]),
  radial(48, [[0, 'rgba(255,226,206,1)'], [.16, 'rgba(255,122,88,.95)'], [.36, 'rgba(236,72,48,.34)'], [1, 'rgba(220,50,40,0)']])
];
const FLAKE = radial(24, [[0, 'rgba(255,255,255,.95)'], [.45, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
const PUFF = radial(64, [[0, 'rgba(226,238,232,.34)'], [.5, 'rgba(226,238,232,.13)'], [1, 'rgba(226,238,232,0)']]);

/* punts de llum que escriuen «Bon Nadal» */
function writeSky() {
  const wide = W > H * .95, lines = wide ? ['Bon Nadal'] : ['Bon', 'Nadal'];
  const m = document.createElement('canvas').getContext('2d');
  const font = s => `${s}px "Young Serif", Georgia, serif`;
  m.font = font(100);
  const em = Math.max(...lines.map(l => m.measureText(l).width)) / 100;
  const size = Math.min(W * (wide ? .74 : .84) / em, H * (wide ? .25 : mix(.138, .165, clamp((H / W - 1.7) / .4))));
  const top = Math.max(H * (wide ? .05 : .052), 22), lead = .9;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(W); cv.height = Math.ceil(size * (lines.length * lead + .35));
  const q = cv.getContext('2d', { willReadFrequently: true });
  q.font = font(size); q.textAlign = 'center'; q.fillStyle = '#fff';
  const put = (ctx, dy) => lines.forEach((l, i) => ctx.fillText(l, W / 2, dy + size * (.8 + i * lead)));
  put(q, 0);
  const px = q.getImageData(0, 0, cv.width, cv.height).data, on = (x, y) => px[(y * cv.width + x) * 4 + 3] > 120;
  const edge = [], body = [], in1 = Math.max(1, Math.round(size * .012));
  for (let y = 3; y < cv.height - 3; y++) for (let x = 3; x < cv.width - 3; x++) if (on(x, y)) {
    const near = !on(x - in1, y) || !on(x + in1, y) || !on(x, y - in1) || !on(x, y + in1);
    const skin = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
    (near && !skin ? edge : body).push([x, y]);
  }
  const r = rng(29), gap = Math.max(3.1, size * .042), cell = gap, grid = new Map(), pts = [];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const drop = (list, d) => shuffle(list).forEach(p => {
    const gx = Math.floor(p[0] / cell), gy = Math.floor(p[1] / cell);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const o of grid.get((gx + i) * 9973 + gy + j) || []) if (Math.hypot(o[0] - p[0], o[1] - p[1]) < d) return;
    const key = gx * 9973 + gy; if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(p); pts.push(p);
  });
  drop(edge, gap * .92); drop(body, gap * 1.12);
  sparks = pts.map(p => ({ tx: p[0], ty: p[1] + top, s: size * (.066 + r() * .036), c: r() < .09 ? 2 : r() < .45 ? 1 : 0, d: p[0] / W * 1.1 + r() * .75, l: 1.7 + r() * .9, ph: r() * TAU, k: r(), from: r(), side: (r() - .5) * W * .3 }));
  glowText = document.createElement('canvas'); glowText.width = cv.width * D; glowText.height = (cv.height + 40) * D;
  const t = glowText.getContext('2d'); t.scale(D, D); t.font = font(size); t.textAlign = 'center';
  t.shadowColor = 'rgba(255,150,60,.9)'; t.shadowBlur = size * .16 * D; t.fillStyle = 'rgba(255,196,112,.55)'; put(t, 20);
  glowText.top = top - 20; glowText.h = cv.height + 40;
  baked = document.createElement('canvas'); baked.width = glowText.width; baked.height = glowText.height;
  const k = baked.getContext('2d');
  k.globalAlpha = .62; k.drawImage(glowText, 0, 0); k.scale(D, D); k.globalCompositeOperation = 'lighter'; k.globalAlpha = .8;
  sparks.forEach(p => k.drawImage(SPARK[p.c], p.tx - p.s, p.ty - glowText.top - p.s, p.s * 2, p.s * 2));
  return top + size * (.8 + (lines.length - 1) * lead) + Math.max(18, size * .17);
}

function layout() {
  W = innerWidth; H = innerHeight; CX = W / 2;
  D = Math.min(window.devicePixelRatio || 1, W * H > 9e5 ? 1.5 : 2);
  U = Math.min(W / 392, H / 800);
  if (W > H) U = Math.min(W / 392, H / 770);
  /* el campanar i l'etiqueta han de cabre sota el text d'entrada */
  const intro = $('intro');
  if (intro.offsetWidth > W * .6) U = Math.min(U, (H - intro.offsetTop - intro.offsetHeight - $('hint').offsetHeight - 36) / (APEX + 22));
  const skyEnd = writeSky(), wish = $('wish');
  wish.style.top = skyEnd + 'px';
  LIFT = Math.round(clamp(skyEnd + wish.offsetHeight + 16 - (H - (APEX + 20) * U), 0, H * .42));
  wins = []; smokes = [];
  const h = H + LIFT;
  paint(farDusk, DUSK, paintFar, h, h); paint(farNight, NIGHT, paintFar, h, h);
  paint(nearDusk, DUSK, paintNear, h, true); paint(nearNight, NIGHT, paintNear, h, false);
  live.width = Math.round(W * D); live.height = Math.round(H * D);
  live.style.width = W + 'px'; live.style.height = H + 'px';

  /* a quin toc s'encén cada finestra, i quan */
  wins.forEach(w => {
    w.dist = Math.hypot(w.x, w.y + 430);
    w.toll = w.floor || (w.base >= 190 && Math.abs(w.x) < 215 ? 1 : Math.abs(w.x) < 235 ? 2 : 3);
    w.seed = Math.abs(Math.sin(w.x * 12.9 + w.y * 7.3));
    w.at = w.toll <= tolls ? -99 : null;
  });
  /* garlanda entre les dues cases del davant */
  [[-86, -196, 88, -186, 25], [-86, -178, 86, -150, 20]].forEach((q, j) => {
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      wins.push({ x: mix(q[0], q[2], t), y: mix(q[1], q[3], t) + Math.sin(t * Math.PI) * q[4], type: 'bulb', c: (i + j) % 3, toll: 2, dist: 230 + Math.abs(i - 6) * 26, seed: (i * .37 + j * .2) % 1, at: tolls >= 2 ? -99 : null });
    }
    wins.cords = wins.cords || []; wins.cords.push(q);
  });
  const r = rng(41), n = Math.round(clamp(W * H / 3600, 60, 230)) * (calm ? .35 : 1);
  flakes = Array.from({ length: n }, () => { const z = r(); return { x: r() * W, y: r() * H, s: 1.3 + z * z * 5, v: 14 + z * 38, a: .35 + z * .5, w: r() * TAU }; });
  place(true);
}

/* ---------- So ---------- */
let ac = null, out = null, room = null, muted = false;
function wake() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC();
  out = ac.createGain(); out.gain.value = muted ? 0 : .85;
  const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
  const len = Math.floor(ac.sampleRate * 2.2), ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
  const conv = ac.createConvolver(); conv.buffer = ir;
  room = ac.createGain(); room.gain.value = .32; room.connect(conv); conv.connect(out);
  if (ac.state !== 'running') ac.resume();
}
function tone(f, at, vol, parts) {
  const bus = ac.createGain(); bus.gain.value = vol; bus.connect(out); bus.connect(room);
  parts.forEach(([ratio, amp, dec]) => {
    const o = ac.createOscillator(), e = ac.createGain();
    o.frequency.value = f * ratio;
    e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(amp, at + .004); e.gain.exponentialRampToValueAtTime(.0001, at + dec);
    o.connect(e); e.connect(bus); o.start(at); o.stop(at + dec + .05);
  });
}
const BRONZE = [[.5, .5, 5.5], [1, .75, 3.6], [1.189, .42, 2.6], [1.5, .2, 1.9], [2, .85, 1.8], [2.52, .28, 1], [2.66, .24, .9], [3.01, .3, .8], [4.17, .2, .5], [5.43, .13, .32], [6.8, .08, .2]];
const GLASS = [[1, 1, 1.5], [2, .16, .8], [3, .2, .4], [6.2, .07, .12]];
const note = n => 261.63 * Math.pow(2, n / 12);
const PHRASES = [
  [7, 9, 12, 14, 16, null, 19, null, 16, 14, 12, null, 9, null, 7],
  [12, 16, 19, 21, 19, 16, 14, null, 16, 19, 24, null, 21, null, 19],
  [7, 12, 16, 19, 24, 19, 21, 24, 28, 24, 26, 28, 31]
];
function ring(n) {
  if (!ac) return;
  const t = ac.currentTime + .02;
  tone(392, t, .2, BRONZE);
  if (n > 0) PHRASES[n - 1].forEach((p, i) => { if (p != null) tone(note(p), t + .3 + i * .145, .06, GLASS); });
}
function shimmer() {                         // mentre s'escriu el text, i l'acord final
  if (!ac) return;
  const t = ac.currentTime, scale = [24, 26, 28, 31, 33, 36];
  for (let i = 0; i < 20; i++) tone(note(scale[Math.floor(Math.random() * 6)]), t + .5 + i * .13 + Math.random() * .05, .018 + Math.random() * .012, GLASS);
  [0, 7, 12, 16, 19, 24].forEach((p, i) => tone(note(p), t + 3.5 + i * .07, .062, GLASS));
  tone(261.63, t + 3.5, .1, BRONZE);
}

/* ---------- Tocs de campana ---------- */
const hint = $('hint');
let timers = [];
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
function say(txt) {
  hint.classList.add('off');
  if (txt) later(900, () => { if (finaleAt < 0) { hint.textContent = txt; hint.classList.remove('off'); } });
}
function toll() {
  const at = performance.now();
  if (at - lastToll < 300) return;
  lastToll = at;
  wake();
  swingV += (swingV >= 0 ? 1 : -1) * 5.4;
  rings.push({ t: time });
  if (navigator.vibrate) try { navigator.vibrate(22); } catch (e) { /* res */ }
  if (tolls >= 3) { ring(0); return; }
  tolls++;
  ring(tolls);
  nightTo = [0, .42, .78, 1][tolls];
  wins.forEach(w => { if (w.toll === tolls) w.at = time + .22 + w.dist / 300 + w.seed * .22; });
  document.body.classList.add('lit');
  say(['', 'Torna-hi', 'I l\u2019última'][tolls]);
  if (tolls === 3) {
    finaleAt = time + 2.1; camAt = time + 1.1; step = 0;
  }
}
function restart() {
  timers.forEach(clearTimeout); timers = [];
  tolls = 0; finaleAt = -1; camAt = -1; nightTo = 0; rings = [];
  wins.forEach(w => { w.at = null; });
  document.body.classList.remove('lit', 'told', 'done');
  hint.textContent = 'Toca la campana'; hint.classList.remove('off');
}

function finale() {
  if (finaleAt < 0) return;
  const t = time - finaleAt;
  if (step === 0 && t >= 0) { step = 1; shimmer(); }
  if (step === 1 && t >= 3.5) { step = 2; document.body.classList.add('told'); $('wish').focus({ preventScroll: true }); }
  if (step === 2 && t >= 5.5) { step = 3; document.body.classList.add('done'); }
}

/* ---------- Dibuix de cada fotograma ---------- */
function place(force) {
  const p = camAt < 0 ? 0 : ease(clamp((time - camAt) / (calm ? .01 : 3.4)));
  const to = p * LIFT, prev = cam;
  cam = camAt < 0 && cam > .3 ? cam * .9 : to;
  if (!force && Math.abs(prev - cam) < .01) return;
  const near = `translate3d(0,${(cam - LIFT).toFixed(2)}px,0)`, far = `translate3d(0,${(cam * .55 - LIFT).toFixed(2)}px,0)`;
  nearDusk.style.transform = nearNight.style.transform = near;
  farDusk.style.transform = farNight.style.transform = far;
  const b = $('bell'), w = 84 * U;
  b.style.width = w + 'px'; b.style.height = 150 * U + 'px';
  b.style.transform = `translate3d(${(CX - w / 2).toFixed(1)}px,${(H + cam - (APEX + 22) * U).toFixed(1)}px,0)`;
}

function drawBell() {
  const lit = clamp(night * 1.5);
  g.save(); g.translate(0, 0);
  g.beginPath(); g.moveTo(-23.5, -401); g.lineTo(-23.5, -451); g.arc(0, -451, 23.5, Math.PI, 0); g.lineTo(23.5, -401); g.closePath(); g.clip();
  if (lit > 0) { g.globalAlpha = lit * .75; g.drawImage(GLOW, -52, -480, 104, 104); g.drawImage(GLOW, -36, -440, 72, 72); g.globalAlpha = 1; }
  g.translate(0, -BELL_Y - 9); g.rotate(swing);
  g.fillStyle = '#4a3024'; g.beginPath(); g.moveTo(-15, 3); g.lineTo(-11, -9); g.lineTo(11, -9); g.lineTo(15, 3); g.closePath(); g.fill();
  /* batall */
  const cl = clamp(-swing * .9, -.5, .5);
  g.save(); g.rotate(cl * .5); g.strokeStyle = '#3a2a20'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, 43); g.stroke(); g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(0, 44, 3.4, 0, TAU); g.fill(); g.restore();
  const q = g.createLinearGradient(-19, 0, 19, 0);
  q.addColorStop(0, '#a8692c'); q.addColorStop(.28, '#f3cb78'); q.addColorStop(.52, '#d99a42'); q.addColorStop(1, '#7d4a22');
  g.fillStyle = q; g.beginPath();
  g.moveTo(-5, 3); g.quadraticCurveTo(-12, 5, -12.5, 15); g.quadraticCurveTo(-13, 29, -19.5, 38.5);
  g.quadraticCurveTo(0, 43.5, 19.5, 38.5); g.quadraticCurveTo(13, 29, 12.5, 15); g.quadraticCurveTo(12, 5, 5, 3); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(96,54,22,.6)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-12.6, 14.5); g.quadraticCurveTo(0, 18, 12.6, 14.5); g.stroke();
  g.beginPath(); g.moveTo(-16.5, 34); g.quadraticCurveTo(0, 38.5, 16.5, 34); g.stroke();
  g.restore();
}

function drawWindows() {
  const lit = [];
  for (const w of wins) {
    if (w.at == null || time < w.at) continue;
    const k = clamp((time - w.at) / .28);
    lit.push([w, k, k * (1 + (1 - clamp((time - w.at) / .9)) * .9)]);
  }
  for (const [w, k] of lit) {
    if (w.type === 'bulb') continue;
    const x = w.x - w.w / 2, y = w.y - w.h / 2;
    g.globalAlpha = k;
    g.fillStyle = w.seed > .66 ? '#ffd88c' : w.seed > .33 ? '#ffc873' : '#ffe0a3';
    g.beginPath();
    if (w.type === 'arch') { g.moveTo(x, y + w.h); g.lineTo(x, y + w.w / 2); g.arc(w.x, y + w.w / 2, w.w / 2, Math.PI, 0); g.lineTo(x + w.w, y + w.h); }
    else if (w.type === 'round') g.arc(w.x, w.y, w.w / 2, 0, TAU);
    else g.rect(x, y, w.w, w.h);
    g.fill();
    if (w.type === 'rect') {
      g.fillStyle = '#7a4a28'; g.fillRect(w.x - .6, y, 1.2, w.h); g.fillRect(x, y + w.h * .42, w.w, 1.2);
      g.fillStyle = 'rgba(214,96,40,.35)'; g.fillRect(x, y + w.h * .72, w.w, w.h * .28);
    }
  }
  g.globalCompositeOperation = 'lighter';
  for (const [w, k, burst] of lit) {
    const fl = calm ? 1 : 1 + Math.sin(time * (1.3 + w.seed * 2) + w.seed * 40) * .07;
    if (w.type === 'bulb') {
      g.globalAlpha = k * (calm ? .95 : .8 + .2 * Math.sin(time * 2.2 + w.seed * 30)); g.drawImage(SPARK[w.c], w.x - 8, w.y - 6, 16, 16); continue;
    }
    const s = (w.type === 'lamp' ? 46 : 26 + w.h * 2.3) * fl;
    g.globalAlpha = Math.min(1, .8 * burst); g.drawImage(GLOW, w.x - s / 2, w.y - s / 2, s, s);
    if (w.base < 130 && w.type !== 'lamp') { g.globalAlpha = .3 * k; g.drawImage(GLOW, w.x - 32, -w.base - 2, 64, 24); }
    if (w.type === 'lamp') { g.globalAlpha = .75 * k; g.drawImage(GLOW, w.x - 46, -w.base - 10, 92, 34); }
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

function drawSparks(base) {
  if (finaleAt < 0 || time < finaleAt) return;
  const t = time - finaleAt, src = wins.filter(w => w.type !== 'bulb' && w.type !== 'lamp' && Math.abs(CX + w.x * U - W / 2) < W / 2);
  if (!src.length) return;
  if (t > 4.6 && !rings.some(o => time - o.t < 3)) {
    g.drawImage(baked, 0, glowText.top, W, glowText.h);
    if (!calm) {
      g.globalCompositeOperation = 'lighter';
      for (const p of sparks) {
        if (p.k > .24) continue;
        const a = Math.sin(time * (1 + p.k * 7) + p.ph); if (a < .2) continue;
        g.globalAlpha = a * a * .8; g.drawImage(SPARK[p.c], p.tx - p.s * 1.2, p.ty - p.s * 1.2, p.s * 2.4, p.s * 2.4);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    return;
  }
  const full = clamp((t - 2.3) / 1.6);
  if (full > 0 && glowText) {
    g.globalAlpha = full * (.62 + (calm ? 0 : .06 * Math.sin(time * 1.1)));
    g.drawImage(glowText, 0, glowText.top, W, glowText.h);
  }
  g.globalCompositeOperation = 'lighter';
  const bx = CX, by = base - 430 * U;
  for (const p of sparks) {
    const q = calm ? clamp(t / 1.2) : clamp((t - p.d) / p.l);
    if (q <= 0) continue;
    let x = p.tx, y = p.ty, s = p.s, a;
    if (q < 1 && !calm) {
      const w = src[Math.floor(p.from * src.length)], x0 = CX + w.x * U, y0 = base + w.y * U;
      const at = e => { const m = 1 - e, c1x = x0 + p.side, c1y = y0 - (y0 - y) * .35, c2x = x + p.side * .8, c2y = y + H * .12; return [m * m * m * x0 + 3 * m * m * e * c1x + 3 * m * e * e * c2x + e * e * e * x, m * m * m * y0 + 3 * m * m * e * c1y + 3 * m * e * e * c2y + e * e * e * y]; };
      const e = ease(q), z = at(e), tail = at(Math.max(0, e - .045));
      g.globalAlpha = .4 * clamp(q * 8); g.drawImage(SPARK[p.c], tail[0] - s * .7, tail[1] - s * .7, s * 1.4, s * 1.4);
      x = z[0]; y = z[1]; s *= 1.25; a = clamp(q * 8);
    } else {
      a = calm ? q : .8 + .2 * Math.sin(time * (1.2 + p.k * 2.4) + p.ph);
      if (!calm) {
        x += Math.sin(time * .9 + p.ph) * .5; y += Math.cos(time * .8 + p.ph) * .5;
        for (const o of rings) {                  // cada toc fa tremolar les lletres
          const dx = x - bx, dy = y - by, d = Math.hypot(dx, dy) || 1, f = (time - o.t) * 420 * U - d;
          if (f > -40 && f < 120) { const push = Math.exp(-Math.pow((f - 20) / 34, 2)) * 11 * U; x += dx / d * push; y += dy / d * push; s *= 1 + push * .03; }
        }
      }
    }
    g.globalAlpha = a; g.drawImage(SPARK[p.c], x - s, y - s, s * 2, s * 2);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

function draw(dt) {
  const base = H + cam;
  g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);

  /* poble */
  g.setTransform(U * D, 0, 0, U * D, CX * D, base * D);
  if (tolls >= 1 && !calm) for (let i = 0; i < smokes.length; i++) {
    const s = smokes[i];
    for (let j = 0; j < 5; j++) {
      const t = (time * .13 + j / 5 + i * .17) % 1, z = 10 + t * 30;
      g.globalAlpha = Math.sin(t * Math.PI) * .75 * clamp(night * 2);
      g.drawImage(PUFF, s.x + Math.sin(t * 4 + i) * 7 + t * 16 - z / 2, s.y - t * 62 - z / 2, z, z);
    }
  }
  g.globalAlpha = 1;
  if (wins.cords) for (const q of wins.cords) {
    g.beginPath();
    for (let i = 0; i <= 20; i++) { const t = i / 20, x = mix(q[0], q[2], t), y = mix(q[1], q[3], t) + Math.sin(t * Math.PI) * q[4] - 1; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.lineWidth = .9; g.strokeStyle = 'rgba(16,38,42,.75)'; g.stroke();
  }
  drawWindows(); drawBell();

  /* ones de so */
  g.setTransform(D, 0, 0, D, 0, 0);
  rings = rings.filter(o => time - o.t < 4);
  const bx = CX, by = base - 430 * U;
  for (const o of rings) for (let i = 0; i < 3; i++) {
    const t = time - o.t - i * .13; if (t < 0) continue;
    const R = 24 * U + t * 420 * U, a = .5 * (1 - i * .28) * Math.pow(clamp(1 - t / 2.3), 2);
    if (a < .01) continue;
    g.beginPath(); g.arc(bx, by, R, 0, TAU); g.lineWidth = 1.6; g.strokeStyle = `rgba(255,240,208,${a.toFixed(3)})`; g.stroke();
  }
  drawSparks(base);

  /* neu */
  for (const f of flakes) {
    f.y += f.v * dt; f.x += Math.sin(time * .7 + f.w) * 7 * dt - 4 * dt;
    if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
    if (f.x < -6) f.x = W + 5; else if (f.x > W + 6) f.x = -5;
    g.globalAlpha = f.a; g.drawImage(FLAKE, f.x - f.s / 2, f.y - f.s / 2, f.s, f.s);
  }
  g.globalAlpha = 1;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += dt;
  /* pèndol esmorteït */
  if (tolls === 0 && time > nextNudge && !calm) { swingV += 1.5; nextNudge = time + 2.6; }
  for (let i = 0; i < 4; i++) { const h = dt / 4; swingV += (-34 * swing - 1.15 * swingV) * h; swing += swingV * h; }
  const was = night;
  night += (nightTo - night) * (1 - Math.exp(-dt * 1.7));
  if (Math.abs(was - night) > .0004) farNight.style.opacity = nearNight.style.opacity = night.toFixed(3);
  finale();
  place(false);
  draw(dt);
}

/* ---------- Botons ---------- */
document.addEventListener('click', e => { if (!e.target.closest('#end,#mute')) toll(); });
$('again').addEventListener('click', restart);
$('mute').addEventListener('click', () => {
  muted = !muted;
  $('mute').setAttribute('aria-pressed', muted);
  if (ac) out.gain.setTargetAtTime(muted ? 0 : .85, ac.currentTime, .03);
});
function toast(txt) { const t = $('toast'); t.textContent = txt; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2200); }
$('share').addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  if (navigator.share) {
    try { await navigator.share({ title: 'Bon Nadal', text: 'Fes sonar la campana i encén el poble.', url }); } catch (e) { /* ho han tancat */ }
    return;
  }
  try { await navigator.clipboard.writeText(url); toast('Enllaç copiat'); }
  catch (e) { open('https://wa.me/?text=' + encodeURIComponent(url), '_blank', 'noopener'); }
});
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

let wait = 0;
addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth !== W || innerHeight !== H) layout(); }, 160); });

const font = document.fonts && document.fonts.load ? document.fonts.load('100px "Young Serif"', 'Bon Nadal') : Promise.resolve();
Promise.race([font, new Promise(ok => setTimeout(ok, 2500))]).catch(() => {}).then(() => {
  farNight.style.opacity = nearNight.style.opacity = 0;
  layout();
  document.body.classList.add('ready');
  requestAnimationFrame(t => { last = t; frame(t); });
});
})();
