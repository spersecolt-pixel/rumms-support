// Daily Challenge im Browser: dieselben Wände, Punkte und Sackgassen wie in der App
// (Content.swift, GameModel.swift, Core.swift). Zeichnen und Rutschen erledigt spiel.js.
// Sprache: die erste aus der Liste des Browsers, die es hier gibt, sonst Englisch.
const DE = /^de/i.test((navigator.languages?.length ? navigator.languages : [navigator.language]).find(l => /^(de|en)/i.test(l)) || ''), tr = (en, de) => DE ? de : en, num = n => n.toLocaleString(DE ? 'de-DE' : 'en-US');
const LINK = 'https://rumms.nils-koehler.com/daily-challenge';

// Nummer des Kalendertags wie in der App: Tage seit dem 1.1.2001, nach dem Kalender des Geräts.
const dayOf = d => (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2001, 0, 1)) / 864e5;
function dailyWalls(day) {
  const M = (1n << 64n) - 1n; let seed = BigInt(day) * 0x9E3779B97F4A7C15n & M;
  const roll = n => {
    seed = seed + 0x9E3779B97F4A7C15n & M;
    let z = seed; z = (z ^ z >> 30n) * 0xBF58476D1CE4E5B9n & M; z = (z ^ z >> 27n) * 0x94D049BB133111EBn & M;
    return Number((z ^ z >> 31n) % BigInt(n));
  };
  const used = new Set();
  return [0, 1, 2, 3, 4].map(i => {
    const lo = 0.26 + 0.13 * i, fit = POOL.filter(l => l.diff >= lo && l.diff < lo + 0.14 && !used.has(l.map)), l = fit[roll(fit.length)];
    used.add(l.map); return l;
  });
}

const Points = {
  floors: (n, chain) => 10 * n * n * (chain + 1), bonus: [0, 0, 15, 25], maxTimes: 5, full: 4, slack: 3, unit: 10,
  charge(b, stars) {
    if (b.times >= this.maxTimes) return b;
    const c = b.charge + Math.max(0, stars - 1);
    return c < this.full ? { times: b.times, charge: c } : { times: b.times + 1, charge: b.times + 1 === this.maxTimes ? 0 : c - this.full };
  },
  slip: b => ({ times: b.charge > 0 ? b.times : Math.max(1, b.times - 1), charge: 0 }),
  stars(moves, par) { return moves <= par ? 3 : moves <= par + this.slack ? 2 : 1; },
  chance(moves, par) { return moves < par ? [3, par - moves] : moves < par + this.slack ? [2, par + this.slack - moves] : [1, 0]; },
};

// Wie steht es um die Wand? Reihenfolge = Aussichtslosigkeit.
const ALIVE = 0, DOOMED = 1, HOPELESS = 2, TRAPPED = 3, FROZEN = 4;
const step = (s, d) => { const t = clone(s), path = slide(t, d); let waves = 0; if (path.length) while (t.rows.length && collapse(t)) waves++; return { t, path, waves }; };
const plight = s => !s.rows.length ? ALIVE : [0, 1, 2, 3].every(d => !slide(clone(s), d).length) ? FROZEN : trapped(s) ? TRAPPED : ALIVE;
function stops(s) {   // Haltepunkte, die ohne neues Streichen erreichbar sind
  const q = [s], seen = new Set([s.y * 8 + s.x]);
  for (let i = 0; i < q.length; i++) for (let d = 0; d < 4; d++) {
    const { t, path } = step(q[i], d), k = t.y * 8 + t.x;
    if (path.length && !path.some(p => p.fresh) && !seen.has(k)) { seen.add(k); q.push(t); }
  }
  return seen.size;
}
// Rechnet in kleinen Häppchen, damit das Bild nicht ruckelt.
let sliceEnd = 0;
const breathe = () => performance.now() > sliceEnd ? new Promise(r => setTimeout(() => { sliceEnd = performance.now() + 10; r(); })) : null;
async function deadEnd(start) {
  const seen = new Set([keyOf(start)]), q = [start];
  for (let i = 0; i < q.length; i++) {
    if (q.length > 60000) return false;   // unbekannt: im Zweifel für den Spieler
    if (!(i & 31)) await breathe();
    for (let d = 0; d < 4; d++) {
      const { t, path } = step(q[i], d); if (!path.length) continue;
      if (!t.rows.length) return false;
      const k = keyOf(t); if (!seen.has(k)) { seen.add(k); q.push(t); }
    }
  }
  return true;
}
async function canDrop(start) {
  const seen = new Set([keyOf(start)]), q = [start];
  for (let i = 0; i < q.length; i++) {
    if (q.length > 20000) return true;
    if (!(i & 31)) await breathe();
    for (let d = 0; d < 4; d++) {
      const { t, path, waves } = step(q[i], d); if (waves) return true;
      const k = keyOf(t); if (path.length && !seen.has(k)) { seen.add(k); q.push(t); }
    }
  }
  return false;
}
async function fateOf(s) { return await deadEnd(s) ? Math.max(plight(s), await canDrop(s) ? DOOMED : HOPELESS) : ALIVE; }

// Genau die Regel der App (Insight in Core.swift, Wunsch von Nils, 30.12.2026, 22:36). Nur gemeinsam ändern.
// Schluss erst, wenn die Wand sicher verloren ist und man es merken kann. Nie, solange sie noch zu schaffen ist.
class Insight {
  constructor() { this.fate = ALIVE; this.vain = this.epoch = this.since = this.spent = 0; this.plain = false; }
  get tries() { return this.fate === ALIVE ? 0 : this.vain - this.since; }
  get over() { return [false, this.tries >= 4, this.tries >= 2 || this.spent >= 5, this.tries >= (this.plain ? 1 : 2) || this.spent >= 5, true][this.fate]; }
  get pause() { return [null, null, 3, this.plain ? 1.2 : 2, 0][this.fate]; }
  moved(s, fresh) {
    if (fresh) { this.vain = this.since = 0; this.epoch++; } else this.vain++;
    if (this.fate >= HOPELESS) this.spent++;
    this.settle(plight(s), this.vain, s);
  }
  learned(f, vain, epoch) { this.settle(f, epoch === this.epoch ? vain : 0); }
  settle(f, v, s) {
    if (this.fate === ALIVE && f > ALIVE) this.since = v;
    this.fate = Math.max(this.fate, f);
    if (s && this.fate === TRAPPED) this.plain = stops(s) <= 2;
  }
}

// Bestwert des Tages, nur in diesem Browser. Ohne Speicher (privates Fenster) geht es trotzdem.
const memo = {
  get() { try { return JSON.parse(localStorage.getItem('rumms-daily')) || {}; } catch { return {}; } },
  set(o) { try { localStorage.setItem('rumms-daily', JSON.stringify({ ...this.get(), ...o })); } catch {} },
};

const PRACTICE = ['o.../....', '...#/..##/o...'];
class Daily extends Game {
  constructor(root) {
    super(root, false, PRACTICE);
    this.look = LOOKS[3];   // immer der Look der App, nie eine Saison
    this.headroom = 106; this.street = 24; this.ready = true; this.paintTextures(); this.hud();
  }
  $(s) { return this.root.querySelector(s); }
  begin() { this.practice = true; this.boost = { times: 1, charge: 0 }; this.score = this.base = 0; this.root.dataset.mode = 'menu'; this.load(0, 'again'); }
  learn() { this.practice = true; this.walls = PRACTICE; this.root.dataset.mode = 'practice'; this.load(0, 'fresh'); }
  challenge() {
    this.practice = false; this.root.dataset.mode = 'daily'; 
    this.day = dayOf(new Date()); this.levels = dailyWalls(this.day); this.walls = this.levels.map(l => l.map);
    this.score = 0; this.boost = { times: 1, charge: 0 }; this.load(0, 'fresh');
  }
  replay() { this.challenge(); }
  get best() { const m = memo.get(); return m.day === this.day ? m.best || 0 : this.kept?.day === this.day ? this.kept.best : 0; }

  load(at, entry) {
    if (entry !== 'again') { this.fails = this.restarts = 0; this.base = this.score; }
    this.score = this.base; this.insight = new Insight(); this.ending = false; this.$('.again').classList.remove('nudge');
    super.load(at, entry); this.hud(); if (!this.practice) this.think();
  }
  restart() { if (this.root.dataset.state !== 'stuck') { this.restarts++; this.boost = Points.slip(this.boost); } this.load(this.at, 'again'); }
  swipe(d) { if (!this.ending && this.root.dataset.mode !== 'menu') super.swipe(d); }
  say() { if (this.practice) super.say(); }
  tip(c, u) { if (this.practice && this.root.dataset.mode !== 'menu') super.tip(c, u); }

  crashed(n, chain) {
    const word = super.crashed(n, chain); if (this.practice) return word;
    const old = this.score, plus = Points.floors(n, chain) * this.boost.times * Points.unit; this.score += plus; this.hud();
    if (this.best && old <= this.best && this.score > this.best) return tr('New record!', 'Neuer Rekord!');
    return `${word} +${num(plus)}`;
  }
  cleared() {
    if (this.practice) return;
    const stars = Points.stars(this.moves, this.levels[this.at].par), bonus = Points.bonus[stars] * this.boost.times * Points.unit; this.score += bonus;
    if (!this.fails && !this.restarts) this.boost = Points.charge(this.boost, stars);
    if (stars > 1 && this.at < 4) this.shout(`${stars === 3 ? tr('Perfect!', 'Perfekt!') : tr('Strong!', 'Stark!')} +${num(bonus)}`, 44, null, stars === 3 ? GOLD : '#fff');
  }
  finished() {
    if (this.practice) { explain(() => this.challenge()); return; }   // Nach der Übung: erst wie es Punkte gibt, dann los
    const old = this.best, s = this.score, best = Math.max(old, s);
    this.kept = { day: this.day, best }; memo.set(this.kept); this.hud(); preparePhoto(best);
    this.$('.total').textContent = tr(`${num(s)} points`, `${num(s)} Punkte`);
    this.$('.verdict').textContent = !old ? tr('Set for today!', 'Vorgelegt für heute!') : s > old ? tr(`New best! +${num(s - old)}`, `Neuer Bestwert! +${num(s - old)}`) : tr(`${num(old - s + 1)} short of today's best`, `Noch ${num(old - s + 1)} bis zum Bestwert`);
    super.finished(); this.root.style.setProperty('--rise', this.$('.panel').offsetHeight - this.ground + 'px');
  }

  // Sackgasse
  bumped() { if (this.practice || this.insight.fate === ALIVE) return; this.insight.moved(this.s, false); if (!this.check()) this.think(); }
  moved(fresh) {
    if (this.practice) { if (!solve(this.s)) { const run = this.run; this.ending = true; this.wait(0.6).then(() => { if (run === this.run) this.load(this.at, 'again'); }); } return false; }
    this.insight.moved(this.s, fresh); if (fresh) this.$('.again').classList.remove('nudge');
    this.hud(); if (!this.check()) this.think();
    return false;
  }
  check() { if (this.insight.over && !this.ending) this.giveUp(); return this.ending; }
  async think() {
    const run = this.run, s = clone(this.s), { vain, epoch } = this.insight, nr = this.asked = (this.asked || 0) + 1, t0 = performance.now(), live = () => run === this.run && !this.ending && !this.done;
    const fate = await fateOf(s); if (!live()) return;
    // Das Urteil gilt auch, wenn inzwischen weitergezogen wurde: Verloren bleibt verloren
    this.insight.learned(fate, vain, epoch); if (this.check() || nr !== this.asked || fate === ALIVE) return;
    const p = this.insight.pause;
    setTimeout(() => { if (!live() || nr !== this.asked || this.busy || guide.open) return; if (p === null) this.$('.again').classList.add('nudge'); else this.giveUp(); }, p === null ? 4000 : Math.max(0, p * 1000 - (performance.now() - t0)));
  }
  async giveUp() {
    this.ending = true; this.queue = -1; const run = this.run, h = this.hero;
    while (this.busy) { await this.wait(0.05); if (run !== this.run) return; }
    if (this.done) return;
    const x = this.s.x; await this.tween(0.3, q => { h.x = x + (this.calm.matches ? 0 : 0.09 * Math.sin(q * Math.PI * 4) * (1 - q)); }); if (run !== this.run) return;
    this.boost = Points.slip(this.boost); this.fails++;
    const n = this.s.rows.length;
    this.$('.left').textContent = n === 1 ? tr('Just 1 floor to go.', 'Nur noch 1 Etage hat gefehlt.') : n === 2 ? tr('Just 2 floors to go.', 'Nur noch 2 Etagen haben gefehlt.') : tr("This wall can't be cleared anymore.", 'Diese Wand ist so nicht mehr zu schaffen.');
    this.root.dataset.state = 'stuck'; this.hud();
  }

  hud() {
    if (!this.ready || this.practice) return;
    const [stars, left] = Points.chance(this.moves, this.levels[this.at].par), b = this.boost, best = this.best;
    this.$('.score').textContent = num(this.score);
    this.$('.sub').textContent = !best ? tr('First run today', 'Erster Versuch heute') : this.score > best ? tr('New record!', 'Neuer Rekord!') : tr(`Best today ${num(best)}`, `Heute ${num(best)}`);
    this.$('.stars').innerHTML = [1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}">★</i>`).join('') + (left ? `<b>${left}</b>` : '');
    this.$('.stars').setAttribute('aria-label', left ? tr(`${stars} stars possible for ${left} more moves`, `${stars} Sterne möglich, noch ${left} Züge lang`) : tr('1 star', '1 Stern'));
    this.$('.boost').innerHTML = `<b class="${b.times > 1 ? 'on' : ''}">×${b.times}</b>` + (b.times < Points.maxTimes ? `<span>${[0, 1, 2, 3].map(i => `<i class="${i < b.charge ? 'on' : ''}"></i>`).join('')}</span>` : '');
    this.$('.boost').setAttribute('aria-label', `Booster ×${b.times}`);
  }
}

// Texte in der Sprache des Geräts: ein Link für alle.
document.documentElement.lang = DE ? 'de' : 'en';
for (const e of document.querySelectorAll('[data-de]')) if (DE) e.textContent = e.dataset.de;
for (const e of document.querySelectorAll('[data-href-de]')) if (DE) e.href = e.dataset.hrefDe;
for (const e of document.querySelectorAll('[data-label-de]')) if (DE) e.setAttribute('aria-label', e.dataset.labelDe);
if (DE) document.title = 'Rumms Daily Challenge: jeden Tag fünf neue Wände';
const root = document.getElementById('daily');
root.dataset.text = JSON.stringify({
  hints: [[tr("Hi, I'm Klecks! Drag to the right.", 'Hi, ich bin Klecks! Zieh nach rechts.'), tr('Floor full, floor falls! Now left.', 'Etage voll, Etage fällt! Jetzt nach links.')], [tr('I slide until something stops me. Paint every floor!', 'Ich rutsche, bis mich etwas stoppt. Mach jede Etage bunt!')]],
  boom: ['Rumms!', tr('Double Rumms!', 'Doppel-Rumms!'), tr('Triple Rumms!', 'Dreifach-Rumms!'), 'Mega-Rumms!'], chain: tr('Chain ×#!', 'Kette ×#!'), crash: tr('Crash!', 'Krach!'),
});
const daily = new Daily(root), $ = s => root.querySelector(s);
$('.date').textContent = new Date().toLocaleDateString(DE ? 'de-DE' : 'en-US', { day: 'numeric', month: 'long' });
const old = memo.get();
if (old.day === dayOf(new Date()) && old.best) { $('.mine').hidden = false; $('.mine').textContent = tr(`Your best today: ${num(old.best)}`, `Dein Bestwert heute: ${num(old.best)}`); }
$('.play').addEventListener('click', () => { daily.challenge(); daily.canvas.focus({ preventScroll: true }); });
$('.howto').addEventListener('click', () => { daily.learn(); daily.canvas.focus({ preventScroll: true }); });
$('.skip').addEventListener('click', () => { daily.challenge(); daily.canvas.focus({ preventScroll: true }); });

// Wie es viele Punkte gibt. Die Zahlen stehen in Points und müssen dazu passen.
const guide = document.getElementById('punkte');
let after = null;
function explain(then) {
  after = then || null; guide.querySelector('.ok').textContent = then ? tr('Let’s go', 'Los geht’s') : tr('Got it', 'Alles klar');
  if (!guide.open) guide.showModal(); guide.scrollTop = 0;
}
guide.addEventListener('close', () => { const then = after; after = null; if (then) { then(); daily.canvas.focus({ preventScroll: true }); } else if (daily.root.dataset.mode === 'daily' && daily.root.dataset.state === 'play' && !daily.practice) daily.think(); });   // Die Bedenkzeit läuft erst nach dem Lesen weiter
guide.addEventListener('click', e => { if (e.target === guide || e.target.closest('.ok')) guide.close(); });
for (const b of root.querySelectorAll('.tips, .rate')) b.addEventListener('click', () => explain());   // auch über die Sterne im Spiel

// Das geteilte Bild, 1080 × 1350, wie in der App (Share.swift). Gezeichnet, sobald die Punkte feststehen: Das Teilen-Menü darf auf nichts warten.
const logo = new Image(); logo.src = document.querySelector('nav img').src;
let photo = null, photoUrl = '';
function drawCard(points) {
  const n = document.createElement('canvas'); n.width = 1080; n.height = 1350;
  const c = n.getContext('2d'), l = LOOKS[3], font = (w, px) => { c.font = `${w} ${px}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; };
  const text = (t, x, y, w, px, f, max) => { font(w, px); if (max) px = Math.min(px, px * max / c.measureText(t).width); font(w, px); c.fillStyle = f; c.fillText(t, x, y); };
  c.scale(3, 3); c.fillStyle = l.sky; c.fillRect(0, 0, 360, 352); c.globalAlpha = 0.55; dot(c, 205, 190, 150, l.glow); c.globalAlpha = 1;
  c.save(); c.translate(0, 202); Art.skyline(c, 360, 150, l.far); c.restore();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  text('Daily Challenge', 180, 42, 900, 22, '#fff'); text(new Date().toLocaleDateString(DE ? 'de-DE' : 'en-US', { day: 'numeric', month: 'long' }), 180, 65, 800, 16, '#fff'); text(num(points), 180, 134, 900, 70, '#fff', 320);
  const word = tr('points', 'Punkte'); font(900, 20); const w = c.measureText(word).width + 32; box(c, 180 - w / 2, 148, w, 34, 17, GOLD); text(word, 180, 172, 900, 20, INK);
  // Trümmerhaufen: drei Lagen, nach oben schmaler
  const cols = [l.paint, l.wall, l.dark, '#55425F', '#A8969B'], noise = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, z = 0.75;
  c.save(); c.translate(180, 352); c.scale(z, z);
  for (let r = 0; r < 3; r++) { const m = 9 - r * 2, W = 270 * (0.86 - 0.24 * r); for (let i = 0; i < m; i++) { const id = i * 13 + r * 57, e = 30 + 20 * noise(id, 1); c.save(); c.translate(-W / 2 + W * (i + 0.5) / m, -12 - r * 24); c.rotate((-28 + 56 * noise(id, 2)) * Math.PI / 180); box(c, -e / 2, -e * 0.38, e, e * 0.76, 3, cols[(i * 2 + r) % 5]); c.restore(); } }
  c.translate(-52, -62 - 124.8); c.scale(1.04, 1.04); Art.hero(c); c.restore();
  c.fillStyle = STREET; c.fillRect(0, 352, 360, 98); c.fillStyle = LINE; c.fillRect(0, 352, 360, 6);
  if (logo.complete && logo.naturalWidth) { c.save(); c.beginPath(); c.roundRect(20, 371, 66, 66, 15); c.clip(); c.drawImage(logo, 20, 371, 66, 66); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(21.25, 372.25, 63.5, 63.5, 14); c.stroke(); }
  c.textAlign = 'left'; text('Rumms', 100, 402, 900, 28, '#fff'); text(tr('Can you beat me?', 'Kannst du mich schlagen?'), 100, 426, 800, 18, GOLD, 240);
  return n;
}
function preparePhoto(points) {
  photo = null;
  drawCard(points).toBlob(b => { if (!b) return; photo = new File([b], 'rumms-daily.png', { type: 'image/png' }); URL.revokeObjectURL(photoUrl); photoUrl = URL.createObjectURL(b); }, 'image/png');
}

// Teilen: das Menü des Geräts mit Bild, Text und Link. Wo es das nicht gibt, ein kleines eigenes.
const sheet = document.getElementById('teilen');
$('.share').addEventListener('click', async () => {
  const words = tr(`I scored ${num(daily.best)} points in today's Rumms Daily Challenge. Can you beat me?`, `Ich habe heute ${num(daily.best)} Punkte in der Rumms Daily Challenge. Kannst du mich schlagen?`), text = words + '\n' + LINK;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) try {
    // Der Link steckt im Text, wie in der App: Als eigenes Feld lassen ihn manche Apps neben einem Bild weg
    await navigator.share(photo && navigator.canShare?.({ files: [photo] }) ? { files: [photo], text } : { text: words, url: LINK }); return;
  } catch (e) { if (e.name === 'AbortError') return; }
  const all = encodeURIComponent(text), copy = sheet.querySelector('.copy'), img = sheet.querySelector('img'), save = sheet.querySelector('.save');
  img.hidden = save.hidden = !photo; if (photo) { img.src = photoUrl; save.href = photoUrl; }
  sheet.querySelector('.wa').href = 'https://wa.me/?text=' + all;
  sheet.querySelector('.mail').href = 'mailto:?subject=' + encodeURIComponent('Rumms Daily Challenge') + '&body=' + all;
  copy.textContent = tr('Copy text and link', 'Text und Link kopieren');
  copy.onclick = async () => { try { await navigator.clipboard.writeText(text); copy.textContent = tr('Copied!', 'Kopiert!'); } catch { prompt(tr('Copy this:', 'Zum Kopieren:'), words + ' ' + LINK); } };
  sheet.showModal();
});
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.zu')) sheet.close(); });
