// Spielregeln: dieselben wie in der App (Rumms/Core.swift).
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // hoch, rechts, runter, links

function parseLevel(s) {
  const lines = s.split('/'), W = lines[0].length;
  let x = 0, y = 0;
  const rows = lines.map((l, j) => {
    let w = 0, p = 0;
    [...l].forEach((c, i) => {
      if (c === '#') w |= 1 << i;
      if (c === 'o') { x = i; y = j; p |= 1 << i; }
    });
    return { w, p };
  });
  return { W, rows, x, y };
}
const clone = s => ({ W: s.W, rows: s.rows.map(r => ({ ...r })), x: s.x, y: s.y });

// Rutschen bis zur Wand. Verändert s, liefert die durchfahrenen Felder.
function slide(s, d) {
  const [dx, dy] = DIRS[d], path = [];
  for (;;) {
    const x = s.x + dx, y = s.y + dy;
    if (x < 0 || x >= s.W || y < 0 || y >= s.rows.length || s.rows[y].w >> x & 1) break;
    s.x = x; s.y = y;
    path.push({ x, y, fresh: !(s.rows[y].p >> x & 1) });
    s.rows[y].p |= 1 << x;
  }
  return path;
}

// Eine Einsturzwelle: volle Etagen raus, alles darüber rutscht nach.
// Steht die Figur auf einer vollen Etage, landet sie auf der nächsten darüber
// (sonst darunter) und zerschlägt dort ein Hindernis. null = nichts war voll.
function collapse(s) {
  const all = (1 << s.W) - 1, full = r => (r.w | r.p) === all;
  if (!s.rows.some(full)) return null;
  const gone = [];
  let target = s.rows[s.y];
  if (full(target)) {
    target = null;
    for (let j = s.y - 1; j >= 0 && !target; j--) if (!full(s.rows[j])) target = s.rows[j];
    for (let j = s.y + 1; j < s.rows.length && !target; j++) if (!full(s.rows[j])) target = s.rows[j];
  }
  s.rows.forEach((r, j) => { if (full(r)) gone.push({ row: r, y: j }); });
  s.rows = s.rows.filter(r => !full(r));
  let smash = false;
  if (target) {
    s.y = s.rows.indexOf(target);
    smash = !!(target.w >> s.x & 1);
    target.w &= ~(1 << s.x);
    target.p |= 1 << s.x;
  }
  return { gone, smash };
}
const keyOf = s => s.x + ',' + s.y + s.rows.map(r => '|' + r.w + '.' + r.p).join('');
function solve(start) {
  const seen = new Set([keyOf(start)]), q = [{ s: start, d: -1, up: null }];
  for (let i = 0; i < q.length && q.length < 20000; i++) for (let d = 0; d < 4; d++) {
    const s = clone(q[i].s);
    if (!slide(s, d).length) continue;
    while (s.rows.length && collapse(s));
    const n = { s, d, up: q[i] };
    if (!s.rows.length) { const out = []; for (let k = n; k.up; k = k.up) out.unshift(k.d); return out; }
    const k = keyOf(s);
    if (!seen.has(k)) { seen.add(k); q.push(n); }
  }
  return null;
}
// Kein neues Feld mehr erreichbar: Das sieht man auch als Mensch.
function trapped(start) {
  const q = [clone(start)], seen = new Set([start.y * 8 + start.x]);
  for (let i = 0; i < q.length; i++) for (let d = 0; d < 4; d++) {
    const s = clone(q[i]), path = slide(s, d);
    if (path.some(p => p.fresh)) return false;
    const k = s.y * 8 + s.x;
    if (path.length && !seen.has(k)) { seen.add(k); q.push(s); }
  }
  return start.rows.length > 0;
}

// Lenken mit liegendem Finger wie in der App (Rumms/Steering.swift): Jeder Richtungswechsel ist ein Zug.
class Steering {
  constructor() { this.lift(); this.moved = -1; }
  lift() { this.a = null; this.dir = -1; this.waiting = false; }
  fresh() { if (this.a) { this.a = this.last; this.dir = -1; this.waiting = true; } }
  move(p, t) {
    if (!this.a) { this.a = this.last = this.still = p; this.since = t; return -1; }
    this.last = p;
    if (Math.hypot(p.x - this.still.x, p.y - this.still.y) > 5) {
      const calm = t - this.since;
      if (this.waiting) {
        if (calm < 0.12) { this.still = this.a = p; this.since = t; return -1; }
        this.waiting = false; this.dir = -1; this.a = this.still;
      } else if (calm > 0.22 && this.dir >= 0) { this.dir = -1; this.a = this.still; }
      this.still = p; this.since = t;
    }
    if (this.waiting) return -1;
    const dx = p.x - this.a.x, dy = p.y - this.a.y, far = Math.max(Math.abs(dx), Math.abs(dy)), side = Math.min(Math.abs(dx), Math.abs(dy));
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    if (d === this.dir) { if (far > 3) this.a = p; return -1; }
    if (far < (this.dir < 0 ? 20 : 30) || far < 1.6 * side || t - this.moved < 0.08) return -1;
    this.dir = d; this.a = p; this.moved = t;
    return d;
  }
}

// Zeichnungen, übernommen aus der App (Rumms/Art.swift).
const INK = '#2B1B36', GOLD = '#FFC62B', LINE = '#E9D5BC', STREET = '#43304F', STEEL = '#A8969B';
const LOOKS = [
  { sky: '#FF9DB5', glow: '#FFE0D2', far: '#F38299', paint: '#1877C9', dark: '#0F5899', wall: '#FFF0B8', joint: '#EBD283' },
  { sky: '#18A9A6', glow: '#B4EBD9', far: '#128E8E', paint: '#E93D74', dark: '#B92558', wall: '#FFE9C9', joint: '#E8C898' },
  { sky: '#7CC462', glow: '#DDF3BE', far: '#63AC4B', paint: '#3557E0', dark: '#233DAE', wall: '#E3E9F4', joint: '#BFCBE0' },
  { sky: '#3A3478', glow: '#8E86D6', far: '#2D285F', paint: '#FF7F50', dark: '#D65B2F', wall: '#CFC8EE', joint: '#AAA0D8' },
];
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const dot = (c, x, y, rx, f, ry = rx) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const poly = (c, p, f) => { c.fillStyle = f; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); };

const Art = {
  obstacle(c, kind) {
    c.globalAlpha = 0.18; box(c, 10, 14, 84, 82, 10, INK); c.globalAlpha = 1;
    if (kind === 0) {
      box(c, 6, 8, 88, 80, 8, INK); box(c, 28, 15, 44, 66, 4, '#FFD97A'); box(c, 47, 15, 6, 66, 0, INK); box(c, 28, 42, 44, 6, 0, INK);
      for (const x of [11, 76]) { box(c, x, 15, 13, 66, 3, '#8A6A9C'); for (const y of [26, 42, 58]) box(c, x + 2, y, 9, 4, 1, INK); }
    } else if (kind === 1) {
      box(c, 6, 16, 88, 68, 10, INK); box(c, 12, 22, 76, 56, 6, '#C9D3DB'); dot(c, 41, 50, 23, INK); c.fillStyle = '#8FA2B0';
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.beginPath(); c.moveTo(41, 50); c.arc(41, 50, 19, a, a + 0.8); c.fill(); }
      for (const y of [32, 44, 56, 66]) box(c, 70, y, 13, 5, 2, '#8FA2B0');
    } else if (kind === 2) {
      box(c, 18, 8, 64, 60, 8, INK); box(c, 25, 15, 50, 50, 4, '#9ED7E8'); for (const x of [12, 32, 52, 68]) dot(c, x + 11, 52, 11, '#4FA035', 12);
      box(c, 5, 56, 90, 34, 5, INK); for (let x = 12; x < 88; x += 13) box(c, x, 63, 7, 21, 2, '#D9674E');
    } else {
      box(c, 8, 22, 84, 66, 6, INK); box(c, 16, 40, 68, 41, 3, '#FFD97A');
      for (let i = 0; i < 5; i++) box(c, 5 + i * 18, 10, 18, 32, 8, i % 2 ? '#fff' : '#D93A3A');
      box(c, 5, 8, 90, 16, 5, INK);
    }
  },
  // Klecks auf 100 x 120, Mitte der Kugel bei (50, 74). Die Pupillen schauen in Zugrichtung.
  hero(c, look = [0, 0]) {
    dot(c, 50, 74, 45, '#fff'); dot(c, 50, 74, 40, '#FF8A1F');
    c.save(); c.beginPath(); c.arc(50, 74, 40, 0, 7); c.clip(); c.beginPath(); c.rect(0, 20, 100, 100); c.ellipse(42, 64, 40, 40, 0, 0, 7); c.fillStyle = 'rgba(0,0,0,.14)'; c.fill('evenodd'); c.restore();
    for (const x of [35, 65]) { dot(c, x, 75, 11, '#fff', 12); dot(c, x + 1 + look[0] * 4, 75.5 + look[1] * 4, 6, INK, 6.5); }
    c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(50, 90, 9, 0.25, Math.PI - 0.25); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(50, 48, 32, Math.PI, 0); c.fill(); box(c, 10, 44, 80, 9, 4.5, '#F0A714'); box(c, 44, 12, 12, 34, 5, '#FFE08A');
  },
  bricks(c, cols, u, l) {
    c.fillStyle = l.wall; c.fillRect(0, 0, cols * u, u);
    for (let i = 0; i < cols; i++) {
      c.globalAlpha = 0.45;
      for (const [x, y, w] of [[0.12, 0.2, 0.3], [0.52, 0.44, 0.34], [0.16, 0.7, 0.26]]) if ((i + Math.floor(y * 10)) % 3 !== 1) box(c, (i + x) * u, y * u, w * u, u * 0.1, u * 0.03, l.joint);
      c.globalAlpha = 1; c.fillStyle = l.joint; if (i) c.fillRect(i * u - 1, 0, 2, u);
    }
    c.fillStyle = l.joint; c.fillRect(0, u - 3, cols * u, 3);
  },
  roof(c, w, u, l) {
    const base = u * 0.65;
    for (let i = 0; i < 7; i++) box(c, Math.min(w - 4, w / 6 * i), base - u * 0.26, 4, u * 0.28, 1, STEEL);
    for (const y of [0.26, 0.14]) box(c, 0, base - u * y, w, 3.5, 1, STEEL);
    const x = w * 0.68, t = u * 0.42;
    for (const q of [0.12, 0.74]) box(c, x + t * q, base - u * 0.22, 5, u * 0.24, 1, INK);
    box(c, x, base - u * 0.52, t, u * 0.34, 5, l.paint); box(c, x, base - u * 0.4, t, 4, 0, l.dark);
    poly(c, [[x - 3, base - u * 0.5], [x + t / 2, base - u * 0.64], [x + t + 3, base - u * 0.5]], l.dark);
    box(c, w * 0.16, base - u * 0.62, 4, u * 0.64, 1, INK);
    poly(c, [[w * 0.16 + 4, base - u * 0.62], [w * 0.16 + 4 + u * 0.3, base - u * 0.51], [w * 0.16 + 4, base - u * 0.4]], GOLD);
    c.fillStyle = l.dark; c.fillRect(0, base, w, u * 0.13);
  },
  core(c, w, u, floors) {
    c.fillStyle = '#55425F'; c.fillRect(0, 0, w, floors * u);
    c.globalAlpha = 0.35; c.strokeStyle = STEEL; c.lineWidth = u * 0.05; c.beginPath();
    for (let j = 0; j < floors; j += 2) { const x = w / 3 * (j / 2 % 3), y = j * u; c.moveTo(x, y); c.lineTo(x + w / 3, y + u); c.moveTo(x + w / 3, y); c.lineTo(x, y + u); }
    c.stroke(); c.globalAlpha = 1; c.fillStyle = STEEL;
    for (let j = 0; j <= floors; j++) c.fillRect(0, j * u - u * 0.06, w, u * 0.12);
    for (let i = 0; i < 4; i++) { const q = u * 0.13; c.fillRect(Math.min(w - q, Math.max(0, w / 3 * i - q / 2)), 0, q, floors * u); }
  },
  skyline(c, W, H, f) {
    const hs = [0.45, 0.7, 0.55, 0.95, 0.6, 0.8, 0.5, 0.75], w = W / hs.length;
    hs.forEach((h, i) => {
      const x = i * w, y = H * (1 - h); c.fillStyle = f; c.fillRect(x, y, w + 1, H * h);
      if (i % 3 === 0) poly(c, [[x, y + 1], [x + w / 2, y - H * 0.05], [x + w, y + 1]], f);
      if (i % 3 === 1) c.fillRect(x + w / 2 - 2, y - 16, 4, 18);
    });
  },
};

// Ein Haus mit vier Wänden, jede bringt eine Regel bei.
const WALLS = ['o.../....', '#..o/.#../....', '.#../o##./.#.#/...#', '.#.#/#..o/...#/#..#/..##'];

// Für das Schaufenster-Handy: Es fehlt nur noch ein Zug (x = schon gestrichen). Er löst eine Kette durch die ganze Wand aus,
// danach dreht sich das Haus zur nächsten, immer im Kreis.
const SHOW = ['x#x./xx#./#xx./x#x./o...', '.xx#/.#xx/.x#x/.xx#/...o', '#xx./x#x./xx#./o.../x#x.', '.x#x/.xx#/.#xx/.x#x/...o'];

class Game {
  constructor(root, show, walls) {
    this.show = show; this.walls = walls || (show ? SHOW : WALLS); this.headroom = 150; this.street = 46;
    this.root = root; this.text = JSON.parse(root.dataset.text); this.canvas = root.querySelector('canvas'); this.c = this.canvas.getContext('2d');
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.steer = new Steering(); this.anims = []; this.bits = []; this.calls = []; this.round = 0; this.clock = 0; this.run = 0; this.shake = 0;
    this.hint = root.querySelector('.hint'); this.tiles = [...root.querySelectorAll('.tiles i')];
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    new IntersectionObserver(e => { this.seen = e.at(-1).isIntersecting; this.wake(); }).observe(this.canvas);
    if (show) { this.look = LOOKS[3]; this.load(0, 'again'); return; }
    const cv = this.canvas;
    cv.addEventListener('pointerdown', e => { if (!e.isPrimary) return; root.classList.add('touched'); cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); this.steer.lift(); this.steerTo(e); });
    cv.addEventListener('pointermove', e => { if (e.isPrimary && cv.hasPointerCapture(e.pointerId)) this.steerTo(e); });
    for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => this.steer.lift());
    cv.addEventListener('keydown', e => { const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key); if (d >= 0) { e.preventDefault(); root.classList.remove('touched'); this.swipe(d); } });
    root.querySelector('.again').addEventListener('click', () => { if (this.moves && !this.busy) this.restart(); cv.focus({ preventScroll: true }); });
    root.querySelector('.retry').addEventListener('click', () => { this.restart(); cv.focus({ preventScroll: true }); });
    root.querySelector('.replay').addEventListener('click', () => { this.replay(); cv.focus({ preventScroll: true }); });
    // Auf dem Handy gehört senkrechtes Wischen der Seite, bis das Spiel läuft. Sonst käme man nicht vorbei.
    for (const b of root.querySelectorAll('.go')) b.addEventListener('click', e => { root.classList.add('on'); root.classList.toggle('touched', e.detail > 0); cv.focus({ preventScroll: true }); });
    this.look = LOOKS[0]; this.begin();
  }
  // Was eine Runde ausmacht. Die Daily Challenge (daily.js) ersetzt das durch Punkte, Booster und das genaue Sackgassen-Urteil.
  begin() { this.load(0, 'fresh'); }
  replay() { this.round++; this.look = LOOKS[this.round % LOOKS.length]; this.load(0, 'fresh'); }
  restart() { this.load(this.at, 'again'); }
  crashed(n, chain) { const T = this.text; return chain ? T.chain.replace('#', chain + 1) : T.boom[Math.min(n, 4) - 1]; }
  bumped() {}
  moved() { return trapped(this.s); }          // true = Sackgasse
  cleared() {}
  finished() { this.root.dataset.state = 'won'; }
  steerTo(e) { const d = this.steer.move({ x: e.clientX, y: e.clientY }, e.timeStamp / 1000); if (d >= 0) this.swipe(d); }

  load(at, entry) {
    this.run++; this.anims = []; this.at = at; this.moves = 0; this.queue = -1; this.speed = 1; this.ghost = null; this.fell = 0; this.done = false; this.root.dataset.state = 'play';
    const old = this.s && this.cell && { f: this.floors, w: this.cell * this.s.W, h: this.cell * this.floors };
    this.s = parseLevel(this.walls[at]); this.floors = this.s.rows.length;
    this.walls[at].split('/').forEach((l, j) => [...l].forEach((c, i) => { if (c === 'x') this.s.rows[j].p |= 1 << i; }));
    this.vis = new Map(this.s.rows.map((r, j) => [r, { id: j, f: this.floors - 1 - j, w: r.w, p: [], sy: 1 }]));
    for (const [r, v] of this.vis) for (let i = 0; i < this.s.W; i++) if (r.p >> i & 1) v.p[i] = -9;
    this.hero = { x: this.s.x, f: this.floors - 1 - this.s.y, sx: 1, sy: 1, size: 1, look: [0, 0] };
    this.tiles.forEach((t, i) => t.className = i < at ? 'done' : i === at ? 'now' : '');
    this.paintTextures(); this.say(); this.enter(entry, old, this.run);
  }
  async enter(entry, old, run) {
    this.busy = true; this.steer.fresh(); this.hero.size = 0;
    if (entry === 'turn') {
      await this.tween(this.show ? 1.9 : 0.8, q => { this.ghost = { q: q * q * (3 - 2 * q), old }; });
      this.ghost = null; this.shake = 5;
    } else if (!this.calm.matches) {
      const rows = [...this.vis.values()].reverse(); this.lift = 12;
      rows.forEach(v => { const f = v.f; v.f = f + 12; this.tween(0.14, q => { v.f = f + 12 * (1 - q * q); }, 0.03 * f); });
      await this.tween(0.14 + 0.03 * rows.length, q => { this.lift = entry === 'fresh' ? 12 * (1 - Math.min(1, q * 1.3) ** 2) : 0; }); this.lift = 0;
    }
    if (run !== this.run) return;
    this.tween(0.16, q => { this.hero.size = q < 0.5 ? 2.4 * q : 1.4 - 0.4 * q; });
    this.busy = false; this.idle = this.clock; this.next();
  }
  say() {
    if (this.show) return;
    const t = this.text.hints[this.at];
    this.hint.textContent = Array.isArray(t) ? t[Math.min(this.moves, t.length - 1)] : t;
  }
  // Läuft wie in der App auch bei „Bewegung reduzieren“, dann ohne Wackeln und mit wenig Trümmern.
  async auto(run) {
    await this.wait(0.9); if (run === this.run) this.perform(solve(this.s)[0]);
  }
  next() { if (this.show) { this.auto(this.run); return; } if (this.queue >= 0) { const d = this.queue; this.queue = -1; this.swipe(d); } else this.speed = 1; }
  swipe(d) {
    if (this.root.dataset.state !== 'play' || this.done) return;
    this.root.classList.add('on');
    // Ein Wisch während des Zugs wartet und läuft danach
    if (this.busy) { this.queue = d; this.speed = 1.5; } else this.perform(d);
  }

  async perform(d) {
    const s = this.s, h = this.hero, [dx, dy] = DIRS[d], run = this.run, x0 = s.x, f0 = h.f, rows = [...s.rows];
    h.look = [dx, dy];
    const path = slide(s, d);
    const nr = this.bump = (this.bump || 0) + 1;
    if (!path.length) { this.tween(0.1, q => { if (nr !== this.bump) return; const a = 0.1 * Math.sin(q * Math.PI); h.x = x0 + dx * a; h.f = f0 - dy * a; }); this.bumped(); return; }
    this.busy = true; this.moves++;
    let hit = 0;
    await this.tween((this.show ? 0.09 : 0.018) * path.length, q => {
      const k = q * path.length; h.x = x0 + dx * k; h.f = f0 - dy * k; h.sx = dx ? 1.2 : 0.84; h.sy = dx ? 0.84 : 1.2;
      while (hit < Math.floor(k + 1e-6)) { const p = path[hit++]; if (p.fresh) { this.vis.get(rows[p.y]).p[p.x] = this.clock; this.splash(p.x, f0 - dy * hit); } }
    });
    if (run !== this.run) return;
    this.tween(0.14, q => { const a = 0.22 * (1 - q); h.sx = dx ? 1 - a : 1 + a; h.sy = dx ? 1 + a : 1 - a; });
    for (let chain = 0; s.rows.length; chain++) {
      const w = collapse(s); if (!w) break;
      for (const g of w.gone) this.vis.get(g.row).flash = true;
      await this.wait(0.045); if (run !== this.run) return;
      for (const g of w.gone) { this.shatter(this.vis.get(g.row).f); this.vis.delete(g.row); }
      this.shake = 4 + w.gone.length * 4 + chain * 3; if (this.root.classList.contains('touched')) navigator.vibrate?.(20 + 15 * w.gone.length);
      const n = w.gone.length;
      this.shout(this.crashed(n, chain), 34 + Math.min(n + chain * 2, 5) * 4);
      const left = s.rows.length;
      s.rows.forEach((r, j) => this.fall(this.vis.get(r), left - 1 - j));
      if (!left) {
        const f1 = h.f, last = !this.show && this.at === this.walls.length - 1;
        if (last) { this.shake = 30; for (let j = 0; j < this.floors; j++) this.shatter(j); this.tween(0.32, q => { this.fell = q * q; }); }
        const x1 = h.x, mid = last ? (s.W - 1) / 2 : x1;
        await this.tween(0.2, q => { h.f = f1 * (1 - q * q); h.x = x1 + (mid - x1) * q; });
        await this.tween(0.28, q => { h.f = 0.8 * Math.sin(q * Math.PI); });
        await this.wait(last ? 0.5 : 0.1); if (run !== this.run) return;
        this.done = true; this.cleared();
        if (last) { this.tiles.forEach(t => t.className = 'done'); this.busy = false; this.finished(); } else this.load((this.at + 1) % this.walls.length, 'turn');
        return;
      }
      const f1 = h.f, f2 = left - 1 - s.y;
      await this.tween(0.11, q => { h.f = f1 + (f2 - f1) * q * q; }); if (run !== this.run) return;
      const v = this.vis.get(s.rows[s.y]);
      if (w.smash) { v.w &= ~(1 << s.x); this.chunks(h.x, h.f, 12, [INK, '#FFD97A', '#C9D3DB']); this.shout(this.text.crash, 24, h); this.shake = Math.max(this.shake, 8); }
      if (v.p[s.x] === undefined) v.p[s.x] = this.clock;
      await this.wait(0.04); if (run !== this.run) return;
    }
    s.rows.forEach((r, j) => { this.vis.get(r).f = s.rows.length - 1 - j; }); h.f = s.rows.length - 1 - s.y; h.x = s.x;
    this.busy = false; this.idle = this.clock; this.say();
    if (!this.show && this.moved(path.some(p => p.fresh))) { this.queue = -1; await this.wait(0.35); if (run === this.run && !this.busy) this.root.dataset.state = 'stuck'; return; }
    this.next();
  }
  fall(v, f) { const a = v.f; if (a !== f) this.tween(0.1, q => { v.f = a + (f - a) * q * q; v.sy = q < 1 ? 1 : 0.93; }).then(() => this.tween(0.06, q => { v.sy = 0.93 + 0.07 * q; })); }

  // Zeit und Teilchen
  tween(dur, fn, delay = 0) { this.wake(); return new Promise(res => this.anims.push({ t: -delay, dur, fn, res })); }
  wait(t) { return this.tween(t, () => {}); }
  wake() { if (!this.raf && this.seen !== false) { this.raf = requestAnimationFrame(t => this.frame(t)); } }
  frame(t) {
    const dt = Math.min(1 / 30, Math.max(0, (t - (this.then ?? t)) / 1000)) * this.speed; this.then = t; this.clock += dt; this.raf = 0;
    for (const a of [...this.anims]) { a.t += dt; if (a.t < 0) continue; const q = Math.min(1, a.t / a.dur); a.fn(q); if (q >= 1) { this.anims.splice(this.anims.indexOf(a), 1); a.res(); } }
    for (const l of [this.bits, this.calls]) for (let i = l.length; i--;) if ((l[i].t += dt) > l[i].dur) l.splice(i, 1);
    this.shake = this.calm.matches ? 0 : Math.max(0, this.shake - dt * 150 * Math.max(0.3, this.shake / 20));
    this.draw(); if (this.seen) this.wake(); else this.then = undefined;
  }
  chunks(x, f, n, colors) {
    for (let i = 0; i < n; i++) { const s = 0.12 + Math.random() * 0.22; this.bits.push({ x: x + Math.random() * 0.8 - 0.4, f: f + Math.random() * 0.6 - 0.3, s, h: s * (0.6 + Math.random() * 0.4), vx: Math.random() * 4.4 - 2.2, up: 1 + Math.random() * 5, spin: Math.random() * 16 - 8, c: colors[Math.floor(Math.random() * colors.length)], t: 0, dur: 0.5 + Math.random() * 0.3 }); }
  }
  shatter(f) { const l = this.look; for (let i = 0; i < this.s.W; i++) this.chunks(i, f, this.calm.matches ? 2 : 5, [l.paint, l.dark, l.wall]); }
  splash(x, f) { if (!this.calm.matches) for (let i = 0; i < 2; i++) this.bits.push({ round: true, x, f, s: 0.05 + Math.random() * 0.05, vx: Math.random() * 1.4 - 0.7, vf: Math.random() * 1.4 - 0.7, c: this.look.paint, t: 0, dur: 0.25 }); }
  shout(text, pt, at, color = '#fff') { if (!at) this.calls = this.calls.filter(c => c.at); this.calls.push({ text, pt, color, at: at && { x: at.x, f: at.f }, tilt: Math.random() * 0.18 - 0.09, t: 0, dur: 0.72 }); }

  // Bild
  resize() {
    const b = this.canvas.getBoundingClientRect(), k = Math.min(3, devicePixelRatio || 1); if (b.width < 50) return;
    this.W = this.canvas.clientWidth; this.H = this.canvas.clientHeight; this.k = k; this.canvas.width = Math.round(this.W * k); this.canvas.height = Math.round(this.H * k);
    this.paintTextures(); this.draw();
  }
  tex(w, h, fn) { const n = document.createElement('canvas'); n.width = Math.max(1, Math.ceil(w * this.k)); n.height = Math.max(1, Math.ceil(h * this.k)); const c = n.getContext('2d'); c.scale(this.k, this.k); fn(c); return n; }
  paintTextures() {
    if (!this.W || !this.s) return;
    const { W, H, look } = this; this.ground = this.street < 46 ? this.street : Math.max(46, H * 0.09);
    // Alle vier Wände gleich groß, damit das Haus beim Drehen nicht wächst. Sind die Wände verschieden breit, bekommt jede ihre eigene Größe.
    const n = this.s.W, even = this.walls.every(l => l.split('/')[0].length === n), tall = even ? Math.max(...this.walls.map(l => l.split('/').length)) : this.floors;
    const cell = this.cell = Math.min((W - 44) / n, (H - this.ground - this.headroom) / (tall + 0.75), 84), w = cell * n;
    this.back = this.tex(W, H, c => {
      c.fillStyle = look.sky; c.fillRect(0, 0, W, H); c.globalAlpha = 0.55; dot(c, W * 0.74, H * 0.34, Math.min(W * 0.42, H * 0.3), look.glow); c.globalAlpha = 1;
      c.translate(0, H * 0.5 - this.ground); Art.skyline(c, W, H * 0.5, look.far); c.translate(0, this.ground - H * 0.5);
      c.fillStyle = STREET; c.fillRect(0, H - this.ground, W, this.ground); c.fillStyle = LINE; c.fillRect(0, H - this.ground, W, 7);
    });
    this.brick = this.tex(w, cell, c => Art.bricks(c, n, cell, look));
    this.things = [0, 1, 2, 3].map(i => this.tex(cell * 0.94, cell * 0.94, c => { c.scale(cell * 0.0094, cell * 0.0094); Art.obstacle(c, i); }));
    this.roof = this.tex(w, cell * 0.78, c => Art.roof(c, w, cell, look));
    this.cores = {}; for (const f of new Set(this.walls.map(l => l.split('/').length))) this.cores[f] = this.tex(w, cell * f, c => Art.core(c, w, cell, f));
    this.face = this.tex(w, cell * this.floors, c => { [...this.vis.values()].forEach(v => this.row(c, v, 0, cell * (this.floors - 1 - v.id))); });
  }
  row(c, v, x, y) {
    const u = this.cell, l = this.look; c.drawImage(this.brick, x, y, u * this.s.W, u);
    for (let i = 0; i < this.s.W; i++) {
      if (v.p[i] !== undefined) {
        const t = this.clock - v.p[i], k = t < 0.07 ? 0.3 + 0.82 * t / 0.07 : t < 0.15 ? 1.12 - 0.12 * (t - 0.07) / 0.08 : 1, m = u * (1 - k) / 2;
        c.fillStyle = v.flash ? '#fff' : l.paint; c.fillRect(x + i * u + m, y + m, u * k + 0.5, u * k + 0.5);
        if (!v.flash) { c.fillStyle = l.dark; c.fillRect(x + i * u + m, y + u * 0.91, u * k + 0.5, u * 0.09); }
      }
      if (v.w >> i & 1) c.drawImage(this.things[(i * 3 + v.id * 5) % 4], x + (i + 0.03) * u, y + u * 0.03, u * 0.94, u * 0.94);
    }
  }
  px(x) { return this.W / 2 + (x - (this.s.W - 1) / 2) * this.cell; }
  py(f) { return this.H - this.ground - (f + 0.5) * this.cell; }
  draw() {
    if (!this.back) return;
    const { c, W, H, k, cell: u, hero: h } = this, w = u * this.s.W, left = (W - w) / 2, g = H - this.ground;
    c.setTransform(k, 0, 0, k, 0, 0); c.drawImage(this.back, 0, 0, W, H);
    const a = this.shake; c.translate((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a * 0.7);
    if (this.ghost) this.cuboid(this.ghost, w, g);
    else {
      const up = (this.lift || 0) * u, tall = this.floors * u * (1 - this.fell);
      if (this.fell < 1) { c.drawImage(this.cores[this.floors], left, g - tall - up, w, Math.max(1, tall)); c.drawImage(this.roof, left, g - tall - up - u * 0.78, w, u * 0.78); }
      for (const v of this.vis.values()) { const y = this.py(v.f) + u / 2; c.save(); c.translate(0, y); c.scale(1, v.sy); this.row(c, v, left, -u); c.restore(); }
    }
    if (this.done && !this.show && this.at === this.walls.length - 1) this.rubble(c, u, g);
    if (h.size > 0 && !this.ghost) {
      const z = u * 0.0086 * h.size, bob = this.root.dataset.state === 'won' ? Math.abs(Math.sin(this.clock * 5)) * u * 0.25 + u * 0.55 : 0;
      c.save(); c.translate(this.px(h.x), this.py(h.f) - bob); c.scale(z * h.sx, z * h.sy); c.translate(-50, -74); Art.hero(c, h.look); c.restore();
    }
    this.tip(c, u);
    for (const b of this.bits) {
      const q = b.t / b.dur; c.save();
      if (b.round) dot(c, this.px(b.x + b.vx * q), this.py(b.f + b.vf * q), b.s * u * (1 - q), b.c);
      else { c.translate(this.px(b.x + b.vx * q), this.py(b.f) - b.up * u * q + H * q * q); c.rotate(b.spin * q); c.fillStyle = b.c; c.fillRect(-b.s * u / 2, -b.h * u / 2, b.s * u, b.h * u); }
      c.restore();
    }
    for (const m of this.calls) {
      const z = m.t < 0.08 ? 0.3 + 10 * m.t : m.t < 0.14 ? 1.1 - (m.t - 0.08) / 0.6 : 1, out = Math.max(0, (m.t - 0.5) / 0.22);
      c.save(); c.globalAlpha = 1 - Math.min(1, out); c.font = `900 ${m.pt}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; c.textAlign = 'center';
      const fit = Math.min(1, (W - 50) / c.measureText(m.text).width);
      c.translate(m.at ? this.px(m.at.x) : W / 2, (m.at ? this.py(m.at.f) : H * 0.4) - out * 50); c.rotate(m.tilt); c.scale(z * fit, z * fit);
      c.lineJoin = 'round'; c.lineWidth = m.pt * 0.2; c.strokeStyle = INK; c.strokeText(m.text, 0, 0); c.fillStyle = m.color; c.fillText(m.text, 0, 0); c.restore();
    }
  }
  /// Zeigt in den ersten Wänden die Bewegung vor.
  tip(c, u) {
    if (this.show || this.busy || this.done || this.root.dataset.state !== 'play' || this.at > 1) return;
    if (this.at && this.clock - this.idle < 2.5) return;
    if (this.tipKey !== keyOf(this.s) + this.at) { this.tipKey = keyOf(this.s) + this.at; this.tipDir = solve(this.s)?.[0]; }
    if (this.tipDir === undefined) return;
    const [dx, dy] = DIRS[this.tipDir], t = (this.clock - this.idle) % 1.35, q = Math.min(1, Math.max(0, (t - 0.18) / 0.6)), go = 0.7 + 1.5 * q * q * (3 - 2 * q);
    c.save(); c.globalAlpha = t < 0.18 ? t / 0.18 : t < 0.78 ? 1 : Math.max(0, 1 - (t - 0.78) / 0.2);
    c.translate(this.px(this.hero.x) + dx * go * u, this.py(this.hero.f) + dy * go * u); c.lineWidth = 4; c.strokeStyle = INK; c.lineJoin = 'round';
    c.save(); c.rotate(Math.atan2(dy, dx)); c.translate(u * 0.62, 0); c.beginPath(); for (const p of [[0, 9], [20, 9], [20, 22], [46, 0], [20, -22], [20, -9], [0, -9]]) c.lineTo(...p); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.restore();
    c.beginPath(); c.arc(0, 0, 19, 0, 7); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); c.stroke(); c.restore();
  }
  rubble(c, u, g) {
    const l = this.look, col = [l.paint, l.wall, STEEL, l.dark, l.wall, l.paint];
    for (let i = 0; i < 26; i++) { const lv = i < 11 ? 0 : i < 20 ? 1 : 2, n = [11, 9, 6][lv], j = i - [0, 11, 20][lv]; c.save(); c.translate(this.px(this.hero.x) + (j - (n - 1) / 2) * u * 0.27, g - u * (0.12 + lv * 0.2)); c.rotate(Math.sin(i * 7.3) * 0.6); c.fillStyle = col[(i * 5 + lv) % 6]; c.fillRect(-u * 0.19, -u * 0.13, u * 0.38, u * 0.26); c.restore(); }
  }
  /// Dreht das Haus wie einen echten Quader: Die Ecke zwischen Rohbau und neuer Wand wandert quer durchs Bild.
  cuboid({ q, old }, to, g) {
    const u = this.cell, w = old.w + (to - old.w) * q, co = Math.cos(q * Math.PI / 2), si = Math.sin(q * Math.PI / 2), h = w / 2, tall = old.h + (this.floors * u - old.h) * q, crown = u * 0.78, far = h * 4.5, eye = tall * 0.3, cx = this.W / 2;
    const at = (x, z) => { const m = far / (far + z * co - x * si + h); return { x: cx + (x * co + z * si) * m, m, y: v => g - eye - (v - eye) * m }; };
    const edge = [at(-h, -h), at(h, -h), at(h, h)];
    for (const i of q < 0.5 ? [1, 0] : [0, 1]) {
      const A = edge[i], B = edge[i + 1]; if (B.x - A.x < 0.5) continue;
      this.warp(i ? this.face : this.cores[old.f], A, B, 0, tall, 0.55 * (i ? 1 - q : q)); this.warp(this.roof, A, B, tall, tall + crown, 0);
    }
  }
  warp(img, A, B, lo, hi, shade) {
    const c = this.c, n = Math.ceil(B.x - A.x), u = f => f * B.m / ((1 - f) * A.m + f * B.m);
    for (let i = 0; i < n; i++) {
      const f = i / n, e = Math.min(1, (i + 1) / n), s0 = u(f) * img.width, s1 = u(e) * img.width, y1 = A.y(hi) + (B.y(hi) - A.y(hi)) * f, y0 = A.y(lo) + (B.y(lo) - A.y(lo)) * f;
      c.drawImage(img, s0, 0, Math.max(0.5, Math.min(s1 - s0, img.width - s0)), img.height, A.x + (B.x - A.x) * f, y1, (B.x - A.x) / n + 0.6, y0 - y1);
    }
    if (shade) { c.globalAlpha = shade; poly(c, [[A.x, A.y(lo)], [B.x, B.y(lo)], [B.x, B.y(hi)], [A.x, A.y(hi)]], INK); c.globalAlpha = 1; }
  }
}
const game = document.getElementById('schau') && new Game(document.getElementById('spiel')), show = game && new Game(document.getElementById('schau'), true);

// Die Handys schwingen herein, sobald man bei ihnen ankommt.
const arrive = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); arrive.unobserve(e.target); } }, { threshold: 0.25 });
document.documentElement.classList.add('js'); document.querySelectorAll('.phone').forEach(p => arrive.observe(p));

// Der große Klecks schaut dem Mauszeiger nach.
const eyes = document.getElementById('augen');
if (eyes && matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) addEventListener('pointermove', e => {
  const b = eyes.getBoundingClientRect(), x = e.clientX - b.x - b.width / 2, y = e.clientY - b.y - b.height / 2, l = Math.max(120, Math.hypot(x, y));
  eyes.style.transform = `translate(${x / l * 4}px,${y / l * 4}px)`;
}, { passive: true });
