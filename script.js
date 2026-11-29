/* THE DEAD CHANNEL EXCHANGE — Station 17
   config · state · signal · art · tube renderer · dial · sound · story · wiring */
(() => {
'use strict';

/* ---------- Config ---------- */
const CFG = {
  home: '/',                       // Station 17 Landing / Homepage
  min: 2, max: 5, start: 2.35, target: 3.17, dead: 4.04,
  tolerance: 0.015, holdMs: 1400, pad: 22
};
const FRAGMENT = '…if you can hear this, open the switchboard log. I wrote the last connection after we went dark.';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => motionQuery.matches;
const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/* ---------- State ---------- */
const FLOW = ['INITIAL','RECEIVER_ACTIVE','TUNING','SIGNAL_RECOVERED','LOG_DISCOVERED','ANOMALY_UNLOCKED','FINAL_TRANSMISSION','RETURN_AVAILABLE'];
const STAGE_OF = [1, 2, 2, 3, 3, 4, 5, 6];
const game = {
  state: 'INITIAL', scene: 'cold', freq: CFG.start,
  clueFound: false, path: [], tapeDone: false, secrets: new Set(),
  listeners: [],
  at(name) { return FLOW.indexOf(this.state) >= FLOW.indexOf(name); },
  advance(next) {                              // strictly one step forward
    if (FLOW.indexOf(next) !== FLOW.indexOf(this.state) + 1) return false;
    this.state = next; this.listeners.forEach(fn => fn()); return true;
  }
};

/* ---------- Signal model (pure) ---------- */
const signalAt = f => {
  const d = Math.abs(f - CFG.target);
  if (d <= CFG.tolerance) return 1;
  return clamp(0.04 + 0.2 * Math.max(0, 1 - d / 1.9) + 0.7 * Math.exp(-((d / 0.24) ** 2)), 0.04, 0.95);
};
const strength = () => {
  if (game.state === 'INITIAL') return 0;
  if (game.state === 'RECEIVER_ACTIVE') return 0.04;
  return game.at('LOG_DISCOVERED') ? 1 : signalAt(game.freq);
};
const describe = s => s === 0 ? 'No carrier' : s < .2 ? 'Static' : s < .45 ? 'Faint carrier tone' : s < .75 ? 'Signal resolving' : s < 1 ? 'Nearly locked' : 'Carrier Locked';
const garble = (text, amount) => Array.from(text, (c, i) => c === ' ' || ((i * 73 + 29) % 101) / 101 < amount ? c : '·').join('');

/* ---------- Procedural art: Moon and Earth, rendered once, no image files ---------- */
function makeNoise(seed) {
  const r = seeded(seed), G = 64, grid = Float32Array.from({ length: G * G }, r);
  const at = (x, y) => grid[((y & 63) * G) + (x & 63)];
  const smooth = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
  };
  return (x, y) => smooth(x, y) * .55 + smooth(x * 2.1, y * 2.1) * .27 + smooth(x * 4.3, y * 4.3) * .13 + smooth(x * 9, y * 9) * .05;
}
function sphere(size, shade) {
  const c = make(size, size), ctx = c.getContext('2d'), img = ctx.createImageData(size, size), d = img.data, R = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (x - R + .5) / R, ny = (y - R + .5) / R, q = nx * nx + ny * ny;
    if (q > 1) continue;
    const nz = Math.sqrt(1 - q), i = (y * size + x) * 4;
    const [r, g, b] = shade(nx, ny, nz);
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
    d[i + 3] = clamp((1 - Math.sqrt(q)) * R, 0, 1) * 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
function makeMoon(size) {
  const n = makeNoise(11), fine = makeNoise(29), r = seeded(1969);
  const craters = Array.from({ length: 90 }, (_, i) => {
    const a = r() * 6.283, q = Math.sqrt(r()) * .94;
    return [Math.cos(a) * q, Math.sin(a) * q, i < 6 ? .08 + r() * .07 : .012 + r() * r() * .06];
  });
  return sphere(size, (x, y, z) => {
    const u = x / (z + .55), v = y / (z + .55);
    let tone = .74 + (fine(u * 11 + 7, v * 11 + 3) - .5) * .34;
    tone -= clamp((n(u * 2.5 + 5, v * 2.5 + 9) - .47) * 3.4, 0, 1) * .28;        // maria
    for (const [cx, cy, cr] of craters) {
      const dx = x - cx, dy = y - cy;
      if (dx > cr * 1.5 || dx < -cr * 1.5 || dy > cr * 1.5 || dy < -cr * 1.5) continue;
      const t = Math.sqrt(dx * dx + dy * dy) / cr;
      if (t < 1) tone += (dx + dy) / cr * .1 * t - .035;                         // lit far wall
      else if (t < 1.4) tone += (1.4 - t) * .2 * -(dx + dy) / (cr * 1.6);
    }
    const light = clamp((-x * .58 - y * .36 + z * .73) * 1.12, 0, 1) * .94 + .06;
    const k = clamp(tone * light * (.8 + .2 * z), 0, 1) * 255;
    return [k, k * .955, k * .86];
  });
}
function makeEarth(size) {
  const land = makeNoise(53), cloud = makeNoise(97);
  return sphere(size, (x, y, z) => {
    const u = Math.atan2(x, z) * 2.1 + 3, v = Math.asin(clamp(y, -1, 1)) * 2.1 + 6;
    const isLand = land(u * 1.25, v * 1.25) > .535;
    const c = clamp((cloud(u * 1.5 + v * .5, v * 3.4) - .5) * 3.2, 0, 1);
    let col = isLand ? [104, 104, 84] : [42, 46, 44];
    col = col.map((k, i) => lerp(k, [214, 207, 190][i], c * .8));
    const light = clamp((x * .62 - y * .45 + z * .5) * 1.25, 0, 1) * .95 + .05;
    const rim = (1 - z) ** 3 * 90 * clamp(light * 1.6, 0, 1);
    return [col[0] * light + rim, col[1] * light + rim * .98, col[2] * light + rim * .9];
  });
}

/* ---------- The tube renderer ---------- */
const ORDER = ['operator', 'lost', 'return'];
const NAMES = { operator: 'Operator', lost: 'Lost Destination', return: 'Return Channel' };

const tube = (() => {
  const canvas = $('screen'), ctx = canvas.getContext('2d');
  let W = 0, H = 0, raf = 0, last = 0, clock = 0;
  let shown = 0, sceneAt = 0, speakUntil = 0, tugUntil = 0, dead = false;
  let moon = null, earth = null, geo = null;
  const segmentAt = [];
  const grain = [0, 1, 2].map(k => {
    const c = make(190, 190), g = c.getContext('2d'), img = g.createImageData(190, 190), r = seeded(101 + k);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r() ** 1.7 * 255;
      img.data[i] = v; img.data[i + 1] = v * .96; img.data[i + 2] = v * .86; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  });
  const stars = (() => { const r = seeded(404); return Array.from({ length: 90 }, () => [r(), r(), r()]); })();

  /* positions for the switchboard cordboard jacks */
  function layout() {
    const tall = H > W * .95, m = Math.min(W, H);
    if (!tall && W < 520) {
      const r = H * .2, m2 = H * .12;
      const P = {
        operator: [W * .22, H * .65],
        lost:     [W * .50, H * .42],
        return:   [W * .78, H * .65],
        idle:     [W * .50, H * .78]
      };
      return {
        E: { x: W * .25, y: H * .8, r },
        M: { x: W * .75, y: H * .3, r: m2 }, P, tall
      };
    }
    const E = tall ? { x: W * .2, y: H * .84, r: Math.min(W * .3, H * .18) } : { x: W * .17, y: H * .74, r: m * .25 };
    const M = tall ? { x: W * .76, y: H * .31, r: Math.min(W * .15, H * .1) } : { x: W * .85, y: H * .38, r: m * .125 };
    const P = tall ? {
      operator: [W * .28, H * .38],
      lost:     [W * .72, H * .50],
      return:   [W * .32, H * .66],
      idle:     [W * .70, H * .78]
    } : {
      operator: [W * .24, H * .60],
      lost:     [W * .50, H * .38],
      return:   [W * .76, H * .60],
      idle:     [W * .50, H * .76]
    };
    return { E, M, P, tall };
  }
  function placeNodes() {
    if (!geo) return;
    document.querySelectorAll('.node').forEach(b => {
      const key = b.dataset.node;
      if (!geo.P[key]) return;
      const [x, y] = geo.P[key];
      b.style.left = x + 'px'; b.style.top = y + 'px';
      const up = !geo.tall && W >= 520 && (key === 'lost' || key === 'operator');
      b.classList.toggle('up', up);
    });
  }

  function disc(img, x, y, r, alpha = 1) {
    if (!img || alpha <= 0) return;
    ctx.globalAlpha = alpha; ctx.drawImage(img, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }
  function halo(x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, r * .92, x, y, r * 1.7);
    g.addColorStop(0, `rgba(241,230,214,${a})`); g.addColorStop(1, 'rgba(241,230,214,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4);
  }
  function starfield(t, alpha) {
    ctx.fillStyle = '#f1e6d6';
    stars.forEach(([x, y, k], i) => {
      ctx.globalAlpha = alpha * (.2 + k * .6) * (i % 9 ? 1 : .65 + .35 * Math.sin(t / 900 + i));
      ctx.fillRect(x * W, y * H, k > .86 ? 1.8 : 1, k > .86 ? 1.8 : 1);
    });
    ctx.globalAlpha = 1;
  }
  function snow(t, alpha) {
    if (alpha <= .005) return;
    const tile = grain[((t / 70) | 0) % 3], ox = calm() ? 0 : -((t * 7.3) % 190), oy = calm() ? 0 : -((t * 3.1) % 190);
    ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'screen';
    for (let x = ox; x < W; x += 190) for (let y = oy; y < H; y += 190) ctx.drawImage(tile, x, y);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function trace(t, y, amp, s, alpha) {
    ctx.beginPath();
    const tile = (t / 45) | 0;
    for (let x = 0; x <= W; x += 3) {
      const env = Math.sin(Math.PI * x / W);
      const jag = Math.sin(x * 12.9898 + tile * 78.233) * 43758.5453;
      const noise = (jag - Math.floor(jag) - .5) * 2 * (1 - s) ** 1.6;
      const wave = Math.sin(x * .052 - t * .005) * Math.sin(x * .0087 + t * .0007) * s;
      const py = y + (wave + noise) * amp * env;
      x ? ctx.lineTo(x, py) : ctx.moveTo(x, py);
    }
    ctx.strokeStyle = '#9dff7a';
    ctx.globalAlpha = alpha * .22; ctx.lineWidth = 6; ctx.stroke();
    ctx.globalAlpha = alpha; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function tornMoon(t, cx, cy, r, s) {
    if (!moon) return;
    const strips = 56, src = moon.width / strips, dst = r * 2 / strips, mess = (1 - s) ** 1.4;
    halo(cx, cy, r, .13 * s * s);
    ctx.globalAlpha = clamp(.04 + s ** 1.8, 0, 1);
    for (let i = 0; i < strips; i++) {
      const off = (Math.sin(i * .72 + t * .006) * .6 + Math.sin(i * 2.9 - t * .011) * .4) * mess * r * .85;
      ctx.drawImage(moon, 0, i * src, moon.width, src, cx - r + off, cy - r + i * dst, r * 2, dst + .6);
    }
    ctx.globalAlpha = 1;
  }

  const painters = {
    cold(t) {
      const tall = H > W * .95;
      const r = tall ? W * .3 : Math.min(H * .36, W * .21);
      const x = tall ? W * .8 : W * .76, y = tall ? H * .2 : H * .48;
      starfield(t, .8);
      const pull = t < tugUntil ? Math.sin(Math.PI * (1 - (tugUntil - t) / 1600)) : 0;
      halo(x, y, r, .05 + pull * .1);
      disc(moon, x, y, r, (tall ? .24 : .5) + pull * .4);
      snow(t, .05 + pull * .12);
      if (pull > .05) trace(t, H * .955, H * .028, .5, pull * .7);
    },
    tune(t) {
      const s = shown, tall = H > W * .95;
      const r = tall ? Math.min(W * .37, H * .26) : Math.min(H * .33, W * .24);
      const cy = H * (tall ? .39 : .42);
      starfield(t, s * s * .7);
      if (dead) {
        ctx.strokeStyle = '#ff5c61'; ctx.setLineDash([3, 9]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(W / 2, cy, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      } else tornMoon(t, W / 2, cy, r, s);
      snow(t, .5 * (1 - s) ** 1.5 + .025);
      trace(t, cy, H * .15, s, .3 + (1 - s) * .5);
    },
    log(t) { starfield(t, .3); disc(moon, W * .9, H * .22, Math.min(W, H) * .2, .22); },
    orbit(t) {
      const { E, M, P } = geo;
      starfield(t, .6);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(157,255,122,.08)'; ctx.beginPath();
      for (let k = 1; k < 9; k++) { const rr = E.r + k * Math.max(W, H) * .11; ctx.moveTo(E.x + rr, E.y); ctx.arc(E.x, E.y, rr, 0, 7); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(113,100,93,.35)';
      [['operator', .46], ['lost', .5], ['return', .5]].forEach(([n, squash]) => {
        if (!P[n]) return;
        const a = Math.hypot(P[n][0] - E.x, P[n][1] - E.y), tilt = Math.atan2(P[n][1] - E.y, P[n][0] - E.x);
        ctx.beginPath(); ctx.ellipse(E.x, E.y, a, a * squash, tilt, 0, 7); ctx.stroke();
      });
      halo(E.x, E.y, E.r, .16); disc(earth, E.x, E.y, E.r);
      halo(M.x, M.y, M.r, .1); disc(moon, M.x, M.y, M.r);

      // Guided connection traces between jacks
      ctx.setLineDash([5, 8]); ctx.strokeStyle = 'rgba(201,190,174,.35)'; ctx.lineWidth = 1.2; ctx.beginPath();
      ['operator', 'lost', 'return'].forEach((n, i) => {
        const [x, y] = P[n]; i ? ctx.lineTo(x + 5, y + 7) : ctx.moveTo(x + 5, y + 7);
      });
      ctx.stroke(); ctx.setLineDash([]);

      // Active patched copper cords
      for (let i = 1; i < game.path.length; i++) {
        const a = P[ORDER[i - 1]], b = P[ORDER[i]], k = calm() ? 1 : clamp((t - segmentAt[i]) / 800, 0, 1);
        const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k);
        ctx.strokeStyle = '#ff5c61'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(x, y);
        ctx.globalAlpha = .24; ctx.lineWidth = 9; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 2.4; ctx.stroke();
      }
      if (game.path.length === ORDER.length && !calm()) {
        const p = (t / 650) % 2, i = Math.floor(p), a = P[ORDER[i]], b = P[ORDER[i + 1]];
        if (a && b) {
          ctx.fillStyle = '#f1e6d6'; ctx.beginPath(); ctx.arc(lerp(a[0], b[0], p - i), lerp(a[1], b[1], p - i), 4, 0, 7); ctx.fill();
        }
      }
    },
    final(t) {
      const r = Math.min(W, H) * .43, grow = calm() ? 1 : clamp((t - sceneAt) / 30000, 0, 1);
      starfield(t, .8);
      halo(W / 2, H * .5, r * (1 + grow * .08), .09);
      disc(moon, W / 2, H * .5, r * (1 + grow * .08), .26);
      const talking = t < speakUntil;
      trace(t, H * .93, H * (talking ? .045 : .008), talking ? .72 : 1, talking ? .9 : .35);
      snow(t, .035);
    },
    home(t) {
      const tall = H > W * .95, rise = calm() ? 1 : 1 - (1 - clamp((t - sceneAt) / 2600, 0, 1)) ** 3;
      const r = tall ? W * .82 : Math.max(W * .4, H * .7);
      const cy = H + r * .56 - (rise - 1) * H * .3;
      starfield(t, .9);
      disc(moon, W * .84, H * .2, Math.min(W, H) * .07, .9);
      halo(W / 2, cy, r, .2); disc(earth, W / 2, cy, r);
      const bx = W / 2, by = cy - r * .86;
      const beam = ctx.createLinearGradient(0, by, 0, 0);
      beam.addColorStop(0, `rgba(255,92,97,${.5 * rise})`); beam.addColorStop(1, 'rgba(255,92,97,0)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(bx - 3, by); ctx.lineTo(bx - 26, 0); ctx.lineTo(bx + 26, 0); ctx.lineTo(bx + 3, by); ctx.fill();
      for (let k = 0; k < 3; k++) {
        const p = calm() ? (k + 1) / 4 : (t / 2600 + k / 3) % 1;
        ctx.strokeStyle = `rgba(157,255,122,${(1 - p) * .65 * rise})`; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(bx, by, 8 + p * W * .22, 3 + p * W * .055, 0, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = '#f1e6d6'; ctx.beginPath(); ctx.arc(bx, by, 4, 0, 7); ctx.fill();
    }
  };

  function paint(t) {
    if (!W || !geo) return;
    ctx.clearRect(0, 0, W, H);
    painters[game.scene](t);
  }
  const live = () => !document.hidden && !calm() && game.scene !== 'log';
  function frame(t) {
    raf = 0; if (!live()) return;
    clock = t;
    if (t - last >= 32) { last = t; shown += (strength() - shown) * .2; paint(t); }
    raf = requestAnimationFrame(frame);
  }
  function refresh() {
    if (live()) { if (!raf) raf = requestAnimationFrame(frame); }
    else { cancelAnimationFrame(raf); raf = 0; shown = strength(); paint(clock); }
  }
  return {
    refresh,
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.6);
      W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      geo = layout(); placeNodes(); shown = strength(); paint(clock); refresh();
    },
    scene() { sceneAt = performance.now(); clock = sceneAt; refresh(); paint(clock); },
    segment(i) { segmentAt[i] = performance.now(); refresh(); if (!live()) paint(clock); },
    speak(ms) { speakUntil = performance.now() + ms; },
    tug() { tugUntil = performance.now() + 1600; },
    dead(v) { dead = v; if (!live()) paint(clock); },
    art() {
      moon = makeMoon(440); refresh(); paint(clock);
      setTimeout(() => { earth = makeEarth(480); paint(clock); }, 60);
    }
  };
})();

/* ---------- The tuning scale ---------- */
function drawDial() {
  const canvas = $('dialCanvas'), w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const x = f => CFG.pad + (f - CFG.min) / (CFG.max - CFG.min) * (w - CFG.pad * 2);
  const wide = w > 560, base = Math.round(h * .55);
  const wx = x(CFG.target), wy = h * .48, wr = clamp(w * .052, 24, 52), tallness = clamp(h * .5 / wr, .75, 1.5);
  const rnd = seeded(707);
  const mono = "'IBM Plex Mono', ui-monospace, monospace", serif = "'Instrument Serif', Georgia, serif", ink = '#22191c', red = '#9e2a2f';

  const glass = ctx.createLinearGradient(0, 0, 0, h);
  glass.addColorStop(0, '#bfb398'); glass.addColorStop(.45, '#ded3b8'); glass.addColorStop(1, '#ab9c7f');
  ctx.fillStyle = glass; ctx.fillRect(0, 0, w, h);

  const layer = make(canvas.width, canvas.height), p = layer.getContext('2d');
  p.setTransform(dpr, 0, 0, dpr, 0, 0);
  p.fillStyle = ink; p.textAlign = 'center';
  p.fillRect(CFG.pad, base, w - CFG.pad * 2, 1.2);
  for (let i = 0; i <= 60; i++) {
    const f = CFG.min + i * .05, major = i % 10 === 0, mid = i % 2 === 0;
    const len = (major ? .24 : mid ? .15 : .08) * h;
    p.globalAlpha = .65 + rnd() * .35;
    p.fillRect(x(f) - (major ? 1 : .5), base - len, major ? 2 : 1, len);
    if (major && (wide || i % 20 === 0)) {
      p.font = `500 ${wide ? 14 : 12}px ${mono}`;
      p.fillText(f.toFixed(1), x(f), base - h * .24 - 5);
    }
  }
  p.globalAlpha = 1;
  const names = w > 780
    ? [['Trunk A', 2.28], ['Relay 17', 2.74], ['Carrier', CFG.target], ['Perimeter', 3.62], ['Command', 4.5], ['Air Alert', 4.84]]
    : [['Trunk A', 2.3], ['Carrier', CFG.target], ['Command', 4.7]];
  p.font = `${wide ? 17 : 14}px ${serif}`;
  names.forEach(([n, f]) => p.fillText(n, x(f), base + Math.min(22, h * .24)));
  p.strokeStyle = red; p.lineWidth = 1.7;
  const dx = x(CFG.dead);
  p.beginPath(); p.moveTo(dx - 5, base + 7); p.lineTo(dx + 5, base + 21); p.moveTo(dx + 5, base + 7); p.lineTo(dx - 4, base + 22); p.stroke();

  // Rub marks where hands repeatedly tuned to 3.17 MHz
  const passes = [[0, 0, 1, .8], [-.4, .2, .72, .55], [.36, -.18, .68, .5], [.14, .45, .6, .42], [-.16, -.45, .55, .36]];
  const dab = (target, ox, oy, r, stops) => {
    target.save(); target.translate(wx + ox * wr, wy + oy * wr); target.rotate(-.18); target.scale(1, tallness);
    const g = target.createRadialGradient(0, 0, 0, 0, 0, r);
    stops.forEach(([at, c]) => g.addColorStop(at, c));
    target.fillStyle = g; target.beginPath(); target.arc(0, 0, r, 0, 7); target.fill(); target.restore();
  };
  p.globalCompositeOperation = 'destination-out';
  passes.forEach(([ox, oy, k, a]) => dab(p, ox, oy, wr * k * 1.05, [[0, `rgba(0,0,0,${a})`], [.55, `rgba(0,0,0,${a * .7})`], [1, 'rgba(0,0,0,0)']]));
  ctx.drawImage(layer, 0, 0, w, h);

  const worn = (px, py) => Math.hypot(px - wx, (py - wy) / tallness) < wr;
  for (let i = 0; i < w * 2.6; i++) {
    const px = rnd() * w, py = rnd() * h;
    if (worn(px, py)) continue;
    ctx.fillStyle = rnd() > .4 ? 'rgba(61,48,28,.26)' : 'rgba(255,248,226,.32)';
    ctx.fillRect(px, py, 1 + rnd(), 1);
  }
  ctx.lineWidth = .7;
  for (let i = 0; i < w / 13; i++) {
    const px = rnd() * w, py = rnd() * h, len = 6 + rnd() * 34, slope = (rnd() - .5) * 13;
    if (worn(px, py) || worn(px + len, py + slope)) continue;
    ctx.strokeStyle = i % 3 ? 'rgba(54,42,24,.28)' : 'rgba(255,250,232,.55)';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + len, py + slope); ctx.stroke();
  }
  [[-1.02, .25], [.98, -.1], [-.62, .8]].forEach(([ox, oy]) => dab(ctx, ox, oy, wr * .62, [[0, 'rgba(94,70,36,.18)'], [1, 'rgba(94,70,36,0)']]));
  passes.forEach(([ox, oy, k, a]) => dab(ctx, ox, oy, wr * k, [[0, `rgba(251,244,224,${a * .55})`], [.6, `rgba(246,237,212,${a * .27})`], [1, 'rgba(246,237,212,0)']]));

  ctx.fillStyle = red; ctx.textAlign = 'center'; ctx.font = `italic ${wide ? 18 : 14}px ${serif}`;
  ctx.save(); ctx.translate(clamp(wx + 26, 64, w - 64), h - 5); ctx.rotate(-.025); ctx.fillText('operator line', 0, 0); ctx.restore();
  placeNeedle();
}
function placeNeedle(f = game.freq) {
  const w = $('dialCanvas').clientWidth;
  $('needle').style.transform = `translateX(${CFG.pad + (f - CFG.min) / (CFG.max - CFG.min) * (w - CFG.pad * 2)}px)`;
}

/* ---------- Optional sound: strictly OFF by default, created only upon user action ---------- */
const sound = (() => {
  let ac, hiss, tone, osc, on = false;
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > .9993 ? 1 : .3);
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const band = ac.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = .6;
    hiss = ac.createGain(); tone = ac.createGain(); hiss.gain.value = tone.gain.value = 0;
    src.connect(band).connect(hiss).connect(ac.destination);
    osc = ac.createOscillator(); osc.connect(tone).connect(ac.destination);
    src.start(); osc.start();
  }
  function update() {
    if (!ac || !on) return;
    const s = strength(), t = ac.currentTime, quiet = game.at('LOG_DISCOVERED');
    hiss.gain.setTargetAtTime(game.state === 'INITIAL' ? .008 : quiet ? .012 : .1 * (1 - s) + .007, t, .08);
    tone.gain.setTargetAtTime(quiet ? .008 : .028 * s * s, t, .15);
    osc.frequency.setTargetAtTime(quiet ? 98 : 220 + (game.freq - CFG.target) * 260, t, .06);
  }
  function blip(freq, length, level = .06, type = 'sine') {
    if (!ac || !on) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.001, t + length);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + length);
  }
  return {
    update, blip,
    clunk() { blip(74, .13, .2, 'triangle'); },
    toggle() {
      try { if (!ac) build(); on = !on; on ? ac.resume().then(update) : ac.suspend(); } catch { on = false; }
      return on;
    },
    visibility() { if (ac && on) document.hidden ? ac.suspend() : ac.resume(); }
  };
})();

/* ---------- Voice of the station ---------- */
const announce = text => { $('announce').textContent = text; };
let typing = 0;
function telex(text, quiet) {
  clearInterval(typing);
  if (!quiet) announce(text);
  if (calm()) { $('telex').textContent = text; return; }
  let n = 0;
  typing = setInterval(() => {
    n += 2; $('telex').textContent = text.slice(0, n);
    if (n >= text.length) clearInterval(typing);
  }, 24);
}

/* ---------- Scenes: always on the same glass ---------- */
const SCENES = ['cold', 'tune', 'log', 'orbit', 'final', 'home'];
function setScene(name) {
  game.scene = name; document.body.dataset.scene = name;
  $('tube').classList.remove('proofed', 'holding');
  SCENES.forEach(n => { $('sc-' + n).hidden = n !== name; });
  $('slip').hidden = true;
  const t = $('tube'); t.classList.remove('switching'); void t.offsetWidth; t.classList.add('switching');
  $('errTag').hidden = name === 'cold';
  tube.scene(); sound.update();
}
function renderProgress() {
  const now = STAGE_OF[FLOW.indexOf(game.state)];
  document.body.dataset.state = game.state;
  document.querySelectorAll('.stages li').forEach(li => {
    const n = +li.dataset.stage;
    li.classList.toggle('done', n < now);
    n === now ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current');
  });
}
game.listeners.push(renderProgress);

/* Physical key action */
function setKey(label, action, red) {
  const key = $('key');
  $('keyLabel').textContent = label;
  key.disabled = !action; key.onclick = action ? () => { sound.clunk(); action(); } : null;
  key.classList.toggle('red', !!red);
}

/* ---------- Hidden records ---------- */
const SECRETS = {
  dead: ['The Dead Channel', 'On 4.04 MHz, a faint whisper emerges: “Four, zero, four. Nobody is filed under this number. I keep the channel open anyway, in case somebody arrives here by mistake.”'],
  clock: ['The Stopped Station Clock', 'Stopped at 03:17:09 UTC. Mains power cut at 02:50. Pencilled on the brass bezel: “Somebody is still calling. Nobody is answering.”'],
  sheet: ['Relief Inspection Discovery', 'Report filed 15 November 1976: “The cordboard was left powered on emergency battery reserve. Scrawled across the blotter: home home home.”']
};
let slipReturn = null;
function discover(key, silent) {
  const isNew = !game.secrets.has(key);
  game.secrets.add(key);
  $('secretCount').textContent = `Hidden records ${game.secrets.size} / 3`;
  if (silent) { if (isNew) telex(`Hidden record filed. ${game.secrets.size} of 3 found.`, true); return; }
  $('slipTitle').textContent = SECRETS[key][0];
  $('slipText').textContent = SECRETS[key][1];
  if ($('slip').hidden) slipReturn = document.activeElement;
  $('slip').hidden = false;
  announce(SECRETS[key].join('. '));
  $('slipClose').focus({ preventScroll: true });
}
function closeSlip() { $('slip').hidden = true; slipReturn?.focus?.({ preventScroll: true }); }

/* ---------- 1. Wake ---------- */
function wake() {
  if (!game.advance('RECEIVER_ACTIVE')) return;
  clearInterval(tugTimer); $('dial').classList.remove('tugging'); placeNeedle();
  document.body.classList.add('powered');
  setKey('Warming tubes…');
  setScene('tune');
  $('bandWord').textContent = 'Valves warming';
  telex('Receiver initialized. Line: Station 17 crossbar. Signal integrity: 04%.');
  renderSignal();
  setTimeout(() => {
    game.advance('TUNING');
    ['tuner', 'stepDown', 'stepUp'].forEach(id => { $(id).disabled = false; });
    $('knob').classList.remove('off');
    setKey('Searching for carrier…');
    $('voice').textContent = 'Drag the dial or turn the knob.';
    renderSignal();
    $('tuner').focus({ preventScroll: true });
    armHint();
  }, calm() ? 250 : 2300);
}

/* ---------- 2. Tune ---------- */
let holdTimer = 0, deadTimer = 0, hintTimer = 0, previous = signalAt(CFG.start), lastBand = '';
function armHint() {
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { if (game.state === 'TUNING') telex('Look at the dial. Someone has worn one place smooth around 3.17.'); }, 18000);
}
function renderSignal() {
  const s = strength(), pct = Math.round(s * 100);
  $('sigPct').textContent = String(pct).padStart(2, '0') + '%';
  $('meterNeedle').style.transform = `rotate(${-52 + s * 104}deg)`;
  $('freqOut').textContent = $('bigFreq').textContent = game.freq.toFixed(2);
  $('knobCap').style.transform = `rotate(${(game.freq - 3.5) * 240}deg)`;
  $('tuner').setAttribute('aria-valuetext', `${game.freq.toFixed(2)} megahertz, signal ${pct} percent, ${describe(s).toLowerCase()}`);
  if (game.state === 'TUNING') $('bandWord').textContent = describe(s);
  placeNeedle(); tube.refresh(); sound.update();
}
function stopHold() { clearTimeout(holdTimer); $('tube').classList.remove('holding'); }
function tune(value) {
  if (game.state !== 'TUNING') return;
  const f = Math.round(clamp(value, CFG.min, CFG.max) * 100) / 100;
  if (f === game.freq) return;
  game.freq = f; $('tuner').value = f;
  clearTimeout(deadTimer); stopHold(); armHint();
  const dead = Math.abs(f - CFG.dead) < .006, onTarget = Math.abs(f - CFG.target) <= CFG.tolerance;
  tube.dead(dead); renderSignal();
  const s = signalAt(f);
  const trend = s > previous + .001 ? 'Warmer. Keep tuning.' : s < previous - .001 ? 'Carrier fading. Adjust opposite.' : '';
  previous = s;
  $('voice').textContent = dead ? 'someone is here too. hold still.' : s > .3 ? garble(FRAGMENT, clamp((s - .3) * .95, 0, .62)) : '';
  if (dead) { $('bandWord').textContent = 'Struck-out channel'; deadTimer = setTimeout(() => discover('dead'), 1000); }
  const message = onTarget ? 'Carrier found on 3.17. Hold steady.' : trend;
  if (message && message !== $('telex').dataset.msg) { $('telex').dataset.msg = message; telex(message, true); }
  const band = onTarget ? 'Carrier found on 3.17. Hold steady.' : s > .75 ? 'Very close.' : s > .45 ? 'Signal resolving.' : '';
  if (band !== lastBand) { lastBand = band; if (band) announce(band); }
  if (onTarget) { $('tube').classList.add('holding'); holdTimer = setTimeout(recover, CFG.holdMs); }
}
function recover() {
  stopHold(); clearTimeout(hintTimer);
  if (!game.advance('SIGNAL_RECOVERED')) return;
  game.freq = CFG.target; $('tuner').value = CFG.target;
  ['tuner', 'stepDown', 'stepUp'].forEach(id => { $(id).disabled = true; });
  $('knob').classList.add('off');
  renderSignal();
  $('bandWord').textContent = 'Locked on 3.17 MHz';
  $('voice').textContent = '“' + FRAGMENT + '”';
  telex('Carrier signal recovered on 3.17 MHz. The voice asks to inspect the switchboard log.', true);
  announce('Signal recovered. ' + FRAGMENT);
  [440, 660].forEach((f, i) => setTimeout(() => sound.blip(f, .5), i * 170));
  setKey('Open switchboard log', openLog);
  $('key').focus({ preventScroll: true });
}

/* ---------- 3. Operator switchboard log & red lamp ---------- */
const lampCells = new Set();
function openLog() {
  if (!game.advance('LOG_DISCOVERED')) return;
  setScene('log');
  telex('The last shift entry looks empty. It isn’t.');
  setKey('Sweep red inspection lamp', revealClue);
  $('paper').focus({ preventScroll: true });
  setTimeout(() => {
    const paper = $('paper');
    if (!game.clueFound && !$('sheetFront').hidden && paper.scrollTop === 0) paper.scrollTo({ top: paper.scrollHeight, behavior: calm() ? 'auto' : 'smooth' });
  }, 2200);
}
function moveLamp(e) {
  const field = $('lampfield');
  if (game.clueFound) return;
  const r = field.getBoundingClientRect(), x = clamp(e.clientX - r.left, 0, r.width), y = clamp(e.clientY - r.top, 0, r.height);
  field.style.setProperty('--lx', x + 'px'); field.style.setProperty('--ly', y + 'px');
  field.classList.add('touched');
  for (let i = 0; i < 8; i++) if (Math.abs((i + .5) * r.width / 8 - x) < 44) lampCells.add(i);
  if (lampCells.size >= 7) setTimeout(revealClue, 700);
}
function revealClue() {
  if (game.clueFound || game.state !== 'LOG_DISCOVERED') return;
  game.clueFound = true;
  $('lampfield').classList.add('revealed');
  $('hiddenNote').removeAttribute('aria-hidden');
  $('hiddenNote').scrollIntoView({ block: 'nearest' });
  telex('Patch sequence: Operator → Lost Destination → Return Channel.', true);
  announce('Hidden writing: ' + $('hiddenNote').textContent);
  sound.blip(330, .7);
  setKey('Open cordboard patch bay', openOrbit);
}

/* ---------- 4. Patch routing across three channels ---------- */
function openOrbit() {
  if (!game.advance('ANOMALY_UNLOCKED')) return;
  setScene('orbit');
  telex('Reconstruct the broken circuit across the three channels.');
  setKey('Patch cords into switchboard jacks');
  $('orbitTitle').focus({ preventScroll: true });
}
function pick(button) {
  const node = button.dataset.node;
  if (game.state !== 'ANOMALY_UNLOCKED' || game.path.length === ORDER.length || game.path.includes(node)) return;
  
  if (node === 'idle' || node !== ORDER[game.path.length]) {
    if (node === 'idle') {
      $('orbitMsg').textContent = 'Trunk 04 is severed. No carrier voltage on this line.';
    } else if (game.path.length === 0) {
      $('orbitMsg').textContent = 'Signal loop broken: You must connect the Operator line first.';
    } else if (game.path.length === 1) {
      $('orbitMsg').textContent = 'Bridging failed: You must connect the Lost Destination before opening the Return Channel.';
    } else {
      $('orbitMsg').textContent = `Out of sequence: Connect ${NAMES[ORDER[game.path.length]]} next.`;
    }
    button.classList.remove('wrong'); void button.offsetWidth; button.classList.add('wrong');
    sound.blip(130, .25, .09, 'triangle');
    return;
  }
  
  game.path.push(node);
  const n = game.path.length;
  button.setAttribute('aria-pressed', 'true'); button.querySelector('span').dataset.n = n;
  if (n > 1) tube.segment(n - 1); else tube.refresh();
  sound.blip(360 + n * 110, .4);
  
  if (n === 1) {
    $('orbitMsg').textContent = 'Operator channel bridged. Next: connect the Lost Destination.';
  } else if (n === 2) {
    $('orbitMsg').textContent = 'Lost Destination bridged. Next: connect the Return Channel.';
  } else {
    $('orbitMsg').textContent = 'All three channels reconnected. Switchboard circuit bridged.';
  }
  
  if (n === 3) setTimeout(() => {
    $('proof').hidden = false;
    $('tube').classList.add('proofed');
    $('nodes').inert = true;
    telex('The patch closed 27 minutes after the station went dark. The carrier link is active.', true);
    announce('The connection closed at 03:17:09, 27 minutes and 9 seconds after the station shut down.');
    setKey('Play recorded transmission', openFinal, true);
    $('key').focus({ preventScroll: true });
  }, calm() ? 0 : 900);
}

/* ---------- 5. The last unanswered call (transmission) ---------- */
let tapeTimers = [];
const lines = () => [...document.querySelectorAll('#transcript p')];
function openFinal() {
  if (!game.advance('FINAL_TRANSMISSION')) return;
  setScene('final');
  telex('Reel tape playback running. Somebody is still calling.', true);
  $('finalTitle').focus({ preventScroll: true });
  if (calm()) return finishTape();
  setKey('Show complete transcript', finishTape);
  let at = 900;
  lines().forEach((p, i, all) => {
    const length = 1100 + p.textContent.length * 34;
    tapeTimers.push(setTimeout(() => {
      all.slice(0, i).forEach(q => q.classList.add('past'));
      p.classList.add('shown'); tube.speak(length - 600);
      if (i < all.length - 1) sound.blip(160 + i * 9, .6, .03);
    }, at));
    at += length;
  });
  tapeTimers.push(setTimeout(finishTape, at));
}
function finishTape() {
  if (game.tapeDone) return;
  game.tapeDone = true;
  tapeTimers.forEach(clearTimeout);
  lines().forEach(p => p.classList.add('shown'));
  telex('End of transmission. Return channel beacon is ready.', true);
  announce($('transcript').textContent.replace(/\s+/g, ' '));
  setKey('Engage return channel', beacon, true);
  $('key').focus({ preventScroll: true });
}
function beacon() {
  if (!game.advance('RETURN_AVAILABLE')) return;
  setScene('home');
  telex('Return channel locked. Go home.', true);
  announce('Return route confirmed. Use Return to main station.');
  [294, 440, 587].forEach((f, i) => setTimeout(() => sound.blip(f, 1.2), i * 260));
  $('key').hidden = true; $('homeKey').hidden = false;
  $('homeKey').focus({ preventScroll: true });
}

/* ---------- Wiring ---------- */
let tugTimer = 0;
function tugNeedle() {
  if (game.state !== 'INITIAL' || document.hidden || calm()) return;
  $('dial').classList.add('tugging'); tube.tug(); placeNeedle(2.86);
  setTimeout(() => { if (game.state === 'INITIAL') placeNeedle(); }, 1100);
}

function init() {
  let path = location.pathname + location.search;
  try { path = decodeURI(path); } catch { /* keep raw form */ }
  if (path.length > 120) path = path.slice(0, 117) + '…';
  $('reqPath').textContent = $('routeFrom').textContent = path;
  document.querySelectorAll('[data-home]').forEach(a => a.setAttribute('href', CFG.home));

  // Helpful nearest parent suggestion for nested missing paths
  const cleanSegs = path.split('?')[0].split('/').filter(Boolean);
  if (cleanSegs.length > 1) {
    const parentRoute = '/' + cleanSegs.slice(0, -1).join('/');
    $('guessLink').href = parentRoute;
    $('guessLink').textContent = parentRoute;
    $('guessWrap').hidden = false;
    $('altRouteLink').href = parentRoute;
    $('altRouteLink').textContent = parentRoute;
    $('altRouteWrap').hidden = false;
  }

  const NS = 'http://www.w3.org/2000/svg';
  const tick = (parent, cx, cy, r1, r2, deg) => {
    const l = document.createElementNS(NS, 'line'), a = (deg - 90) * Math.PI / 180;
    [['x1', cx + r1 * Math.cos(a)], ['y1', cy + r1 * Math.sin(a)], ['x2', cx + r2 * Math.cos(a)], ['y2', cy + r2 * Math.sin(a)]]
      .forEach(([k, v]) => l.setAttribute(k, v));
    $(parent).appendChild(l);
  };
  for (let i = 0; i < 12; i++) tick('clockTicks', 50, 50, 32, 38, i * 30);
  for (let i = 0; i <= 10; i++) tick('meterTicks', 80, 90, 61, 68, -52 + i * 10.4);

  setKey('Power up receiver', wake);
  renderProgress();

  $('tuner').addEventListener('input', e => tune(+e.target.value));
  $('tuner').addEventListener('keydown', e => {
    const jump = { PageUp: .1, PageDown: -.1 }[e.key];
    if (jump) { e.preventDefault(); tune(game.freq + jump); }
  });
  $('stepDown').addEventListener('click', () => tune(game.freq - .01));
  $('stepUp').addEventListener('click', () => tune(game.freq + .01));

  const knob = $('knob'); let drag = null;
  const angle = e => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  knob.addEventListener('pointerdown', e => { if (game.state === 'TUNING') { knob.setPointerCapture(e.pointerId); drag = { a: angle(e), f: game.freq }; } });
  knob.addEventListener('pointermove', e => {
    if (!drag) return;
    const a = angle(e);
    drag.f = clamp(drag.f + (((a - drag.a + 540) % 360) - 180) / 240, CFG.min, CFG.max);
    drag.a = a; tune(drag.f);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => knob.addEventListener(n, () => { drag = null; }));

  const field = $('lampfield');
  field.addEventListener('pointerdown', e => { field.setPointerCapture(e.pointerId); moveLamp(e); });
  field.addEventListener('pointermove', moveLamp);

  document.querySelectorAll('[data-flip]').forEach(b => b.addEventListener('click', () => {
    const toBack = $('sheetBack').hidden;
    $('sheetBack').hidden = !toBack; $('sheetFront').hidden = toBack;
    $('paper').scrollTop = 0;
    if (toBack) { discover('sheet', true); announce($('sheetBack').textContent.replace(/\s+/g, ' ')); }
    (toBack ? $('sheetBack') : $('sheetFront')).querySelector('[data-flip]').focus({ preventScroll: true });
  }));

  document.querySelectorAll('.node').forEach(b => b.addEventListener('click', () => pick(b)));
  $('restartBtn').addEventListener('click', () => location.reload());
  $('clockBtn').addEventListener('click', () => discover('clock'));
  $('slipClose').addEventListener('click', closeSlip);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('slip').hidden) closeSlip(); });
  $('soundBtn').addEventListener('click', e => {
    const on = sound.toggle();
    $('soundLabel').textContent = on ? 'Sound on' : 'Sound off';
    e.currentTarget.setAttribute('aria-pressed', on);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopHold();
    tube.refresh(); sound.visibility();
  });
  motionQuery.addEventListener?.('change', () => tube.refresh());

  let pending = 0;
  const redraw = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => { tube.resize(); drawDial(); }); };
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(redraw); ro.observe($('tube')); ro.observe($('dial')); }
  else addEventListener('resize', redraw);
  redraw();

  setTimeout(() => tube.art(), 40);
  setTimeout(tugNeedle, 4200);
  tugTimer = setInterval(tugNeedle, 7500);
}
init();
})();
