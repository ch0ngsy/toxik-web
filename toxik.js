/* Toxik Parties: una màquina d'àcid. Tot es sintetitza al navegador, sense mostres ni serveis externs. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- TX-160: 8 parts, 4 patrons (A-D, un per festa) i un tema de 16 compassos ---------- */
const PARTS = ['BOMBO', 'CAIXA', 'XARLES', 'PLAT', 'TOM', 'ÀCID', 'MENTAL', 'GREU'], KN = ['pit', 'dec', 'lvl', 'fx', 'cut', 'res', 'env', 'drv'];
const KT = { pit: 'TO', dec: 'CAIGUDA', lvl: 'NIVELL', fx: 'ECO', cut: 'TALL', res: 'RESSÒ', env: 'ENVOLUPANT', drv: 'DISTORSIÓ' };
const COL = { toxik: [149, 193, 31], xmas: [255, 138, 36], capdany: [255, 86, 72], mayday: [242, 184, 48] }, FESTA = ['toxik', 'xmas', 'capdany', 'mayday'];
/* bateria: . silenci, o cop, X accent. sintes: semitons 0-24, ! accent, ~ lligat, -- silenci */
const dr = t => [...t].map(c => '.oX'.indexOf(c)), sy = t => t.trim().split(/\s+/).map(c => c === '--' ? { n: -1, a: 0, s: 0 } : { n: parseInt(c, 10), a: +c.includes('!'), s: +c.includes('~') });
const DEF = [
  [dr('X...X...X...X...'), dr('................'), dr('.o.o.o.o.o.o.o.o'), dr('..X...X...X...X.'), dr('................'), sy('0! 0 12~ 0 -- 3 0! 15~ 12 0 -- 10! 0 1~ 0 12!'), sy('-- -- -- -- -- -- 12! -- -- -- -- -- -- -- -- --'), sy('-- -- 0 0 -- -- 0 0 -- -- 0 0 -- -- 0 0')],
  [dr('X...X...X...X...'), dr('....X.......X..o'), dr('oo.ooo.ooo.ooo.o'), dr('..X...X...X...X.'), dr('...o......o..o..'), sy('0! -- 12 1~ 0 0! 13~ 12 -- 0 3! 0 15~ 13 12! 1'), sy('-- -- -- 12 -- -- -- -- -- -- -- 13! -- -- -- --'), sy('-- 0 0 0 -- 0 0 0 -- 0 0 0 -- 0 1 3')],
  [dr('X...X...X...X.oo'), dr('....X..o....X...'), dr('.o.o.o.o.o.o.ooo'), dr('..X...X...X...X.'), dr('o..o..o...o..o.o'), sy('0! 7 0 -- 12!~ 19 0 7 0! -- 10~ 12 -- 22! 19~ 7'), sy('7! -- -- -- -- -- 7 -- -- -- -- -- 10! -- -- --'), sy('-- -- 0 0 -- -- 0 7 -- -- 0 0 -- -- 10 7')],
  [dr('X...X...X...X...'), dr('....X.......X...'), dr('.ooo.ooo.ooo.ooo'), dr('..X...X...X..oX.'), dr('..o..o..o..o..o.'), sy('0! 0 -- 0 24~ 12 0! -- 0 5~ 6! -- 0 18 17~ 12!'), sy('-- -- 0! -- -- 0 -- -- 1! -- -- 0 -- -- 6 --'), sy('-- 0 -- 0 -- 0 -- 0 -- 0 -- 0 -- 5 -- 6')]];
const copy = p => p.map((t, i) => i < 5 ? [...t] : t.map(o => ({ ...o })));
let pats = DEF.map(copy), song = [0, 0, 1, 1, 0, 0, 2, 2, 3, 3, 2, 2, 1, 1, 3, 3], cur = 0, sel = 5, mode = 'pas', brush = 0, mine = false, rec = false, muting = false, tempo = 160;
const mute = Array(8).fill(false);
const kn = (pit, dec, lvl, fx, cut, res, env, drv) => ({ pit, dec, lvl, fx, cut, res, env, drv });
const KD = [kn(.5, .5, .75, 0, 1, .1, .4, .3), kn(.5, .45, .7, .12, .9, .1, .2, .25), kn(.5, .3, .7, 0, 1, .1, 0, 0), kn(.5, .45, .7, 0, 1, .1, 0, .1), kn(.5, .45, .7, .3, .8, .3, .4, .2), kn(.5, .5, .75, .3, .42, .62, .5, .45), kn(.5, .5, .65, .6, .55, .45, .4, .25), kn(.5, .5, .7, 0, .3, .25, .3, .25)];
const K = KD.map(o => ({ ...o })), P = K[5];
let STEP = 60 / tempo / 4;
const col = COL.toxik.map(v => v / 255), colT = [...col], acid = () => pats[cur][5];

/* ---------- So: el mateix motor serveix per tocar en directe i per gravar el WAV ---------- */
const curve = k => { const c = new Float32Array(1024), g = 1 + k * 22; for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * g) / Math.tanh(g); } return c; };
const MIX = [1.0, .5, .17, .16, .42, .34, .2, .42], DEC = [[.13, .75], [.05, .4], [.018, .12], [.05, .5], [.06, .5], [.03, .24], [.05, .8], [.05, .36]];
const span = (i, x) => DEC[i][0] * (DEC[i][1] / DEC[i][0]) ** x, base = (i, k) => i < 5 ? 110 * 2 ** (k.cut * 7.2) : 90 * 2 ** (k.cut * 5), semi = k => Math.round((k.pit - .5) * 24);
function engine(c) {
  const g = (v, to) => { const n = c.createGain(); n.gain.value = v; to && n.connect(to); return n; }, bq = (t, f) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; return b; };
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.attack.value = .003; lim.release.value = .12;
  const pre = c.createGain(), top = c.createWaveShaper(), cv = new Float32Array(4097); pre.gain.value = .25; for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 4, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .23 * Math.tanh((a - .7) / .23)); } top.curve = cv; lim.connect(pre); pre.connect(top); top.connect(c.destination);
  const E = { c, out: g(0, lim) }; E.duck = g(1, E.out);
  const dl = c.createDelay(2), fb = g(.42), hp = bq('highpass', 420), lp = bq('lowpass', 5200); E.dl = dl; E.eco = g(.9, dl); dl.delayTime.value = STEP * 3; dl.connect(hp); hp.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(E.duck);
  E.ch = PARTS.map((_, i) => { const f = bq('lowpass', 15000), sh = c.createWaveShaper(), post = g(1, i === 0 || i === 2 || i === 3 ? E.out : E.duck), snd = g(0, E.eco); let inp = f; sh.oversample = '2x';
    const h = { f, sh, post, snd }; if (i === 5) { h.f2 = bq('lowpass', 800); f.connect(h.f2); h.f2.connect(sh); } else f.connect(sh); h.inp = inp; sh.connect(post); post.connect(snd); return h; });
  const vca = E.vca = g(0); E.ch[5].f2.disconnect(); E.ch[5].f2.connect(vca); vca.connect(E.ch[5].sh);
  E.osc = c.createOscillator(); E.osc.type = 'sawtooth'; E.osc.frequency.value = 55; E.osc.connect(E.ch[5].f); E.osc.start();
  const len = c.sampleRate * .6 | 0, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; E.noise = b;
  K.forEach((_, i) => apply(E, i, true)); return E;
}
function apply(E, i, all) { const k = K[i], h = E.ch[i], t = E.c.currentTime; h.post.gain.setTargetAtTime(MIX[i] * k.lvl / .75 * (mute[i] ? 0 : 1) / (1 + Math.max(0, k.drv - KD[i].drv) * .8), t, .01); h.snd.gain.setTargetAtTime(k.fx, t, .01);
  if (i < 5) { h.f.frequency.setTargetAtTime(base(i, k), t, .01); h.f.Q.setTargetAtTime(k.res * 14, t, .01); } if (all) h.sh.curve = curve(k.drv); }
/* un cop de la part i al temps t; v = 1 normal, 2 accent; n = nota */
function hit(E, i, t, v, n = 0, tie = 0, from = 0) {
  const c = E.c, k = K[i], h = E.ch[i], D = span(i, k.dec), r = 2 ** (semi(k) / 12), amp = v > 1 ? 1 : .62;
  const osc = (type, f, to) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); return o; }, vg = (a, d, to) => { const g = c.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); g.connect(to); return g; };
  const nz = (type, f, q, to, d) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = E.noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(to); s.start(t, Math.random() * .08); s.stop(t + Math.min(d, .5) + .02); };
  if (i > 0 && i < 6 === false || (i > 0 && i < 5 && k.env > 0)) { const b = base(i, k), top = Math.min(15000, b * 2 ** (k.env * 4 + (v > 1 ? .8 : 0))), q = i < 5 ? k.res * 14 : 1 + k.res * 15; h.f.Q.setTargetAtTime(q, t, .004); h.f.frequency.cancelScheduledValues(t); h.f.frequency.setTargetAtTime(top, t, .002); h.f.frequency.setTargetAtTime(b, t + .012, D * .45); }
  if (i === 0) { const g = c.createGain(), o = osc('sine', (90 + k.env * 380) * r, g); g.connect(h.inp); o.frequency.exponentialRampToValueAtTime(58 * r, t + .055); o.frequency.exponentialRampToValueAtTime(41 * r, t + .24);
    g.gain.setValueAtTime(v > 1 ? 1 : .75, t); g.gain.setValueAtTime(v > 1 ? 1 : .75, t + D * .32); g.gain.exponentialRampToValueAtTime(.001, t + D); o.stop(t + D + .02);
    if (!mute[0]) { E.duck.gain.cancelScheduledValues(t); E.duck.gain.setValueAtTime(.34, t); E.duck.gain.linearRampToValueAtTime(1, t + STEP * 1.7); } }
  else if (i === 1) { nz('bandpass', 2100 * r, .7, vg(amp, D, h.inp), D); const o = osc('triangle', 260 * r, vg(amp * .7, D * .5, h.inp)); o.frequency.exponentialRampToValueAtTime(170 * r, t + .04); o.stop(t + D); }
  else if (i === 2) nz('highpass', Math.min(12000, 7600 * r), 1, vg(amp, D, h.inp), D);
  else if (i === 3) { const g = vg(amp, D, h.inp); nz('highpass', Math.min(12000, 6800 * r), 1, g, D); for (const m of [1, 1.483, 1.932]) { const x = c.createGain(); x.gain.value = .07; x.connect(g); osc('square', 3150 * m * r, x).stop(t + D); } }
  else if (i === 4) { const o = osc('sine', 620 * r, vg(amp, D, h.inp)); o.frequency.exponentialRampToValueAtTime(92 * r, t + D * .7); o.stop(t + D + .02); }
  else if (i === 5) { const A = E.vca.gain, glide = !!from, a = v > 1; E.osc.frequency.setTargetAtTime(55 * r * 2 ** (n / 12), t, glide ? .022 : .0008);
    const b = base(5, k), top = Math.min(9500, b * 2 ** (k.env * (2.4 + k.cut * 3.6) + (a ? 1.1 : 0))), q = 2 + k.res * 15 + (a ? 3 : 0);
    for (const f of [h.f, h.f2]) { f.Q.setTargetAtTime(f === h.f ? q : q * .35, t, .004); if (!glide) { f.frequency.cancelScheduledValues(t); f.frequency.setTargetAtTime(top, t, .002); f.frequency.setTargetAtTime(b, t + .012, a ? D * .59 : D); } }
    if (!glide) { A.cancelScheduledValues(t); A.setTargetAtTime(a ? .62 : .42, t, .002); } if (!tie) A.setTargetAtTime(0, t + STEP * .62, .014); }
  else if (i === 6) { const f = 220 * r * 2 ** (n / 12), L = tie ? D * 2 : D, g = vg(amp * .6, L, h.inp), m = c.createGain(); m.gain.setValueAtTime(f * (1 + k.env * 5), t); m.gain.exponentialRampToValueAtTime(f * .05, t + L * .6);
    const o = osc('square', f, g), o2 = osc('sawtooth', f * 1.189, g), w = osc('sine', f * 1.5, m); m.connect(o.frequency); m.connect(o2.frequency); [o, o2, w].forEach(x => x.stop(t + L + .02)); }
  else { const f = 55 * r * 2 ** (n / 12), L = tie ? D * 2 : D, g = vg(amp * .8, L, h.inp); osc('sawtooth', f, g).stop(t + L); osc('sine', f, g).stop(t + L); }
}
function step(E, p, i, t, live) {
  for (let k = 0; k < 8; k++) { let o = p[k][i];
    if (live && rib && sel === k) { o = ribNote(i); if (rec) { p[k][i] = o; own(); } if (k < 5 && rib.x > .75) hit(E, k, t + STEP / 2, 1); }
    if (k < 5) { if (o) hit(E, k, t, o); continue; }
    const pr = p[k][(i + 15) % 16], glide = k === 5 && pr.s && pr.n >= 0; if (o.n >= 0) hit(E, k, t, 1 + o.a, o.n, o.s, glide); else if (glide) E.vca.gain.setTargetAtTime(0, t, .012); }
}
let ac = null, E = null, an = null, buf = null, on = false, t0 = performance.now() / 1000, nextI = 0, timer = 0, nap = 0, rib = null;
const pos = () => ((on && ac ? ac.currentTime - (ac.outputLatency || ac.baseLatency || 0) : performance.now() / 1000) - t0) / STEP;
async function wake() { clearTimeout(nap); if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); E = engine(ac); an = ac.createAnalyser(); an.fftSize = 512; buf = new Float32Array(512); E.out.connect(an); }
  try { await ac.resume(); } catch { return false; } if (ac.state !== 'running') return false; E.out.gain.cancelScheduledValues(ac.currentTime); E.out.gain.setTargetAtTime(.62, ac.currentTime, .004); return true; }
function sleep(ms) { clearTimeout(nap); nap = setTimeout(() => { if (on) return; E.out.gain.cancelScheduledValues(ac.currentTime); E.out.gain.setTargetAtTime(0, ac.currentTime, .03); nap = setTimeout(() => { if (!on) ac.suspend(); }, 220); }, ms); }
function tick() { if (!on) return; while (t0 + nextI * STEP < ac.currentTime + .14) { const t = Math.max(ac.currentTime, t0 + nextI * STEP), i = nextI % 16; if (mode === 'tema' && !i) { cur = song[(nextI / 16) % 16]; tint(); } step(E, pats[cur], i, t, true); nextI++; } }
async function power(v, zero) {
  if (v === on) { if (zero) { t0 = performance.now() / 1000; nextI = 0; } return; }
  if (v) { if (!await wake()) return; if (on) return; on = true; t0 = ac.currentTime + .06 - nextI * STEP; timer = setInterval(tick, 25); if (mode === 'tema') cur = song[Math.floor(nextI / 16) % 16]; tick(); }
  else { const p = Math.max(0, pos()); on = false; clearInterval(timer); nextI = zero ? 0 : Math.ceil(p); t0 = performance.now() / 1000 - (zero ? 0 : p) * STEP; E.vca.gain.cancelScheduledValues(ac.currentTime); E.vca.gain.setTargetAtTime(0, ac.currentTime, .01); sleep(0); }
  root.classList.toggle('sona', on); $$('[data-so]').forEach(b => { b.setAttribute('aria-pressed', on); const l = $('[data-so-text]', b); if (l) l.textContent = on ? b.dataset.off : b.dataset.on; }); paint();
}
function setTempo(v) { v = clamp(Math.round(v), 120, 200); const n = on ? ac.currentTime : performance.now() / 1000, p = (n - t0) / STEP; tempo = v; STEP = 60 / v / 4; t0 = n - p * STEP; if (E) E.dl.delayTime.setTargetAtTime(STEP * 3, ac.currentTime, .05); }
async function live(i, v, n) { if (!await wake()) return; hit(E, i, ac.currentTime + .005, v, n); if (!on) sleep(1600); }
$$('[data-so]').forEach(b => b.addEventListener('click', () => power(!on)));
document.addEventListener('visibilitychange', () => { if (document.hidden && ac) { rib = null; on ? power(false) : sleep(0); } });

/* ---------- El tauler ---------- */
const deck = $('#deck'), keys = {}, NN = ['LA', 'LA#', 'SI', 'DO', 'DO#', 'RE', 'RE#', 'MI', 'FA', 'FA#', 'SOL', 'SOL#'], SC = [0, 1, 3, 5, 6, 7, 8, 10, 12, 13, 15, 17, 19, 20, 22, 24], AB = 'ABCD';
const OCT = [0, 0, 0, 0, 0, 1, 3, 1], name = (n, i = sel) => NN[((n + semi(K[i])) % 12 + 12) % 12] + (OCT[i] + Math.floor((n + semi(K[i]) + 9) / 12));
const synth = () => sel > 4, track = () => pats[cur][sel];
let msg = '', msgT = 0, undo = null, lastN = 0;
const say = (s, quiet) => { msg = s; msgT = performance.now() + 1700; if (!quiet) $('#deck-diu').textContent = s.toLowerCase(); };
function tint() { colT.splice(0, 3, ...COL[FESTA[cur]].map(v => v / 255)); }
function own() { mine = true; undo = null; }
function use(k) { if (mine || mode === 'tema') return; const i = FESTA.indexOf(k); if (i < 0 || i === cur) return; cur = i; tint(); paint(); }
const ribNote = i => { const x = clamp(rib.x * 16 | 0, 0, 15); return sel < 5 ? (rib.x > .5 && i % 2 === 0 ? 2 : 1) : { n: SC[Math.min(15, x + [0, 2, 4, 2][i % 4])], a: +(i % 4 === 0), s: +(i % 4 === 1) }; };
function write(i, o) { pats[cur][sel][i] = o; own(); }
function record(v, n) { if (rec && on) { write(((Math.round(pos()) % 16) + 16) % 16, synth() ? { n, a: v - 1, s: 0 } : v); paint(); } }
function paint() {
  if (!deck) return; const T = track(), lit = (k, v) => keys[k].forEach((b, i) => { const x = +v(i); b.dataset.llum = x; b.setAttribute('aria-pressed', x > 0); });
  lit('step', i => mode === 'tema' ? (song[i] === brush ? 1 : 0) : mode === 'tecles' ? 1 : synth() ? (T[i].n < 0 ? 0 : 1 + T[i].a) : T[i]);
  keys.step.forEach((b, i) => b.setAttribute('aria-label', mode === 'tema' ? `Compàs ${i + 1}: patró ${AB[song[i]]}` : mode === 'tecles' ? `Nota ${name(SC[i])}` : `Pas ${i + 1}: ${synth() ? (T[i].n < 0 ? 'silenci' : name(T[i].n) + (T[i].a ? ', fort' : '') + (T[i].s ? ', lligat' : '')) : ['silenci', 'cop', 'cop fort'][T[i]]}`));
  lit('part', i => muting ? (mute[i] ? 0 : 1) : i === sel ? 2 : 0); lit('pat', i => i === 4 ? (mode === 'tema' ? 2 : 0) : (mode === 'tema' ? brush : cur) === i ? 2 : 0);
  keys.fn[0].dataset.llum = muting ? 2 : 0; keys.fn[1].dataset.llum = mode === 'tecles' ? 2 : 0; keys.fn[0].setAttribute('aria-pressed', muting); keys.fn[1].setAttribute('aria-pressed', mode === 'tecles');
  keys.tr[0].dataset.llum = rec ? 2 : 0; keys.tr[0].setAttribute('aria-pressed', rec); keys.tr[2].dataset.llum = on ? 2 : 0;
}
function sync() { if (!deck) return; $$('[data-k]', deck).forEach(b => { const id = b.dataset.k, t = id === 'tempo', v = t ? (tempo - 120) / 80 : K[sel][id]; b.style.setProperty('--g', (v - .5) * 270 + 'deg'); b.setAttribute('aria-valuenow', t ? tempo : Math.round(v * 100)); b.setAttribute('aria-valuetext', t ? tempo + ' BPM' : id === 'pit' ? semi(K[sel]) + ' semitons' : Math.round(v * 100) + ' %'); }); if (E) apply(E, sel); }
function choose(i) { sel = i; if (i < 5 && mode === 'tecles') mode = 'pas'; sync(); paint(); }
/* silenci > so > fort > lligat (només sintes) > silenci */
const cycle = i => { const o = track()[i]; if (!synth()) return (o + 1) % 3; return o.n < 0 ? { n: lastN, a: 0, s: 0 } : !o.a && !o.s ? { ...o, a: 1 } : o.a && !o.s ? { ...o, a: 0, s: 1 } : { n: -1, a: 0, s: 0 }; };
const tell = i => { const o = track()[i]; say(`PAS ${i + 1} ` + (synth() ? o.n < 0 ? 'SILENCI' : name(o.n) + (o.a ? ' FORT' : o.s ? ' LLIGAT' : '') : ['SILENCI', 'COP', 'FORT'][o]), true); };
function press(i) {
  if (mode === 'tema') { song[i] = brush; mine = true; say(`COMPÀS ${i + 1}: ${AB[brush]}`, true); }
  else if (mode === 'tecles') { lastN = SC[i]; live(sel, 2, SC[i]); record(2, SC[i]); say(name(SC[i]), true); }
  else { write(i, cycle(i)); tell(i); if (!on) { const o = track()[i]; if (synth() ? o.n >= 0 : o) live(sel, synth() ? 1 + o.a : o, synth() ? o.n : 0); } }
  paint();
}
/* ---------- Compartir: tot el tema cap a l'enllaç, i només entra si encaixa exactament ---------- */
const enc = p => p.map(o => (o.n + 1).toString(36) + (o.a + 2 * o.s)).join(''), dec = h => /^(?:[0-9a-p][0-3]){16}$/.test(h) ? h.match(/../g).map(c => { const n = parseInt(c[0], 36) - 1, f = +c[1]; return n < 0 ? { n: -1, a: 0, s: 0 } : { n, a: f & 1, s: f >> 1 }; }) : null;
const pack = () => pats.map(p => p.map((t, i) => i < 5 ? t.map((v, j) => j % 2 ? '' : v * 3 + t[j + 1]).join('') : enc(t)).join('')).join('') + K.map(k => KN.map(n => Math.round(k[n] * 35).toString(36)).join('')).join('') + song.join('') + tempo + (mode === 'tema' ? 1 : 0) + cur;
function unpack(h) {
  if (!/^(?:[0-8]{40}(?:[0-9a-p][0-3]){48}){4}[0-9a-z]{64}[0-3]{16}(?:1[2-9]\d|200)[01][0-3]$/.test(h)) return false;
  let x = 0; const cut = n => h.slice(x, x += n); pats = pats.map(() => DEF[0].map((_, i) => i < 5 ? [...cut(8)].flatMap(c => [c / 3 | 0, c % 3]) : dec(cut(32))));
  K.forEach(k => KN.forEach(n => k[n] = parseInt(cut(1), 36) / 35)); song = [...cut(16)].map(Number); setTempo(+cut(3)); mode = cut(1) === '1' ? 'tema' : 'pas'; cur = +cut(1); return true;
}
/* ---------- WAV: es calcula al mateix mòbil, no puja res enlloc ---------- */
async function wav() {
  const bars = mode === 'tema' ? song : Array(8).fill(cur), T = bars.length * 16 * STEP + 2.2, sr = 44100, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OC(2, Math.ceil(T * sr), sr), e = engine(oc);
  e.out.gain.setValueAtTime(.62, 0); const bar = b => { for (let i = 0; i < 16; i++) step(e, pats[bars[b]], i, .02 + (b * 16 + i) * STEP, false); };
  bars.forEach((_, b) => { if (!b || !oc.suspend) bar(b); else oc.suspend(b * 16 * STEP - .1).then(() => { bar(b); oc.resume(); }); });
  const r = await oc.startRendering(), L = r.getChannelData(0), Rr = r.numberOfChannels > 1 ? r.getChannelData(1) : L, n = L.length, v = new DataView(new ArrayBuffer(44 + n * 4)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i])); const G = pk ? .94 / pk : 1;
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, L[i] * G * 32767, true); v.setInt16(46 + i * 4, Rr[i] * G * 32767, true); } return { blob: new Blob([v], { type: 'audio/wav' }), pk, secs: T };
}
if (deck) {
  for (const t of ['step', 'part', 'pat', 'fn', 'tr']) keys[t] = $$(`[data-t=${t}]`, deck);
  /* tard: amb el dit, espera a aixecar-lo; així desplaçar la pàgina per sobre no esborra res */
  const onKey = (b, f, tard) => { let ptr = false; b.addEventListener('pointerdown', e => { if (e.button || (tard && e.pointerType === 'touch')) return; ptr = true; f(e); }); b.addEventListener('click', () => { if (!ptr) f(null); ptr = false; }); };
  /* passos: tocar canvia l'estat; a la bateria pots arrossegar per pintar; als sintes, amunt i avall canvia la nota */
  let g = null; keys.step.forEach((b, i) => { b.tabIndex = i ? -1 : 0;
    onKey(b, e => { if (!e) return press(i); b.setPointerCapture(e.pointerId); const o = track()[i]; g = { i, y: e.clientY, n: synth() ? (o.n < 0 ? lastN : o.n) : 0, was: synth() ? { ...o } : o, moved: false, id: e.pointerId }; if (mode !== 'pas' || !synth()) press(i); g.v = track()[i]; });
    b.addEventListener('pointermove', e => { if (!g || g.id !== e.pointerId) return; const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-t=step]'), j = el ? keys.step.indexOf(el) : -1;
      if (mode === 'tema' || (mode === 'pas' && !synth())) { if (j >= 0 && j !== g.i) { g.i = j; mode === 'tema' ? press(j) : (write(j, g.v), paint()); } }
      else if (mode === 'tecles') { if (j >= 0 && j !== g.i) { g.i = j; press(j); } }
      else { const d = Math.round((g.y - e.clientY) / 9); if (d || g.moved) { g.moved = true; const n = clamp(g.n + d, 0, 24), o = track()[i]; if (o.n !== n) { write(i, { ...(g.was.n < 0 ? { a: 0, s: 0 } : g.was), n }); lastN = n; tell(i); paint(); if (!on) live(sel, 1, n); } } } });
    b.addEventListener('pointerup', () => { if (g && !g.moved && mode === 'pas' && synth()) press(i); g = null; }); b.addEventListener('pointercancel', () => g = null);
    b.addEventListener('keydown', e => { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key], d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (m) { const j = (i + m + 16) % 16; b.tabIndex = -1; keys.step[j].tabIndex = 0; keys.step[j].focus(); } else if (d && synth() && mode === 'pas') { const o = track()[i]; write(i, { ...o, n: clamp(o.n + d, -1, 24) }); tell(i); paint(); } else return; e.preventDefault(); }); });
  keys.part.forEach((b, i) => onKey(b, () => { if (muting) { mute[i] = !mute[i]; if (E) apply(E, i); say(PARTS[i] + (mute[i] ? ' CALLA' : ' SONA')); return paint(); } choose(i); live(i, 2, i > 4 ? lastN : 0); record(2, lastN); say(PARTS[i]); }));
  keys.pat.forEach((b, i) => onKey(b, () => { if (i === 4) { mode = mode === 'tema' ? 'pas' : 'tema'; brush = cur; mine = true; if (mode === 'tema' && on) cur = song[Math.floor(nextI / 16) % 16]; say(mode === 'tema' ? 'TEMA: 16 COMPASSOS' : 'PATRÓ ' + AB[cur]); } else if (mode === 'tema') { brush = i; say('POSA ' + AB[i] + ' ALS PASSOS'); } else { cur = i; mine = true; say('PATRÓ ' + AB[i]); } tint(); paint(); }, true));
  onKey(keys.tr[0], () => { rec = !rec; say(rec ? on ? 'GRAVANT' : 'REC: PREM PLAY' : 'REC APAGAT'); paint(); }, true); onKey(keys.tr[1], () => { power(false, true); say('STOP'); }, true);
  onKey(keys.fn[0], () => { muting = !muting; say(muting ? 'TOCA QUI HA DE CALLAR' : 'MUTE APAGAT'); paint(); }, true);
  onKey(keys.fn[1], () => { mode = mode === 'tecles' ? 'pas' : 'tecles'; if (mode === 'tecles' && !synth()) choose(5); say(mode === 'tecles' ? 'TOCA LES 16 TECLES' : 'PASSOS'); paint(); }, true);
  onKey(keys.fn[2], () => { if (undo && undo.c === cur && undo.s === sel) { pats[cur][sel] = undo.t; undo = null; say('RECUPERAT'); } else { const u = { c: cur, s: sel, t: track() }; pats[cur][sel] = synth() ? sy('-- '.repeat(16)) : Array(16).fill(0); mine = true; undo = u; say('ESBORRA: DESFER'); } paint(); }, true);
  onKey(keys.fn[3], () => { const R = Math.random, dens = [0, .16, .55, .28, .3][sel]; pats[cur][sel] = Array.from({ length: 16 }, (_, i) => sel === 0 ? (i % 4 === 0 ? 2 : i > 12 && R() < .35 ? 1 : 0) : sel < 5 ? (R() < dens ? 1 + (R() < .35) : 0) : R() < [.2, .72, .45][sel - 5] ? { n: -1, a: 0, s: 0 } : i % 4 === 0 && R() < .6 ? { n: 0, a: 1, s: 0 } : { n: sel === 7 ? SC[R() * 5 | 0] : SC[R() * 16 | 0], a: +(R() < .28), s: +(R() < .26) }); own(); say(PARTS[sel] + ' NOU'); paint(); }, true);
  $$('[data-k]', deck).forEach(b => { const id = b.dataset.k, t = id === 'tempo'; let d = null; const get = () => t ? (tempo - 120) / 80 : K[sel][id];
    const set = v => { v = clamp(v, 0, 1); if (t) setTempo(120 + v * 80); else { K[sel][id] = v; if (E && id === 'drv') E.ch[sel].sh.curve = curve(v); } if (t || sel !== 5 || id !== 'cut') mine = true; sync(); say(t ? `TEMPO ${tempo} BPM` : `${KT[id]} ${id === 'pit' ? (semi(K[sel]) > 0 ? '+' : '') + semi(K[sel]) : Math.round(v * 100)}`, true); };
    b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, v: get() }; });
    b.addEventListener('pointermove', e => { if (d) { const v = d.v + (d.y - e.clientY + (e.clientX - d.x)) / 170; if (Math.hypot(d.y - e.clientY, e.clientX - d.x) > 2) set(v); } }); for (const x of ['pointerup', 'pointercancel']) b.addEventListener(x, () => d = null);
    b.addEventListener('dblclick', () => set(t ? .5 : KD[sel][id])); b.addEventListener('keydown', e => { const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 8, PageDown: -8 }[e.key]; if (!s && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault(); set(e.key === 'Home' ? 0 : e.key === 'End' ? 1 : get() + s * (t ? 1 / 80 : id === 'pit' ? 1 / 24 : .02)); }); });
  const rb = $('#cinta'); let rx = -1; const rm = e => { const r = rb.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, .999); rib = { x }; rb.style.setProperty('--x', x * 100 + '%'); const j = x * 16 | 0; if (!on && j !== rx) live(sel, 1, SC[j]); rx = j; say(synth() ? 'ARPEGI ' + name(SC[j]) : 'REDOBLE', true); };
  rb.addEventListener('pointerdown', e => { rb.setPointerCapture(e.pointerId); rx = -1; rb.classList.add('toca'); rm(e); }); rb.addEventListener('pointermove', e => { if (rib) rm(e); }); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) rb.addEventListener(x, () => { rib = null; rb.classList.remove('toca'); paint(); });
  rb.addEventListener('keydown', e => { const n = e.key >= '1' && e.key <= '9' ? +e.key - 1 : -1; if (n < 0) return; live(sel, 2, SC[n]); record(2, SC[n]); say(synth() ? name(SC[n]) : PARTS[sel], true); });
  deck.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.target.tagName === 'BUTTON' && navigator.vibrate) navigator.vibrate(8); });
  /* pegatina: 13 fotogrames; molla cap al repòs, estirada pel dit, i cada bombo la fa tremolar */
  const pg = $('#pega'), pgi = $('#pega-im'), PR = 3, PF = 12; let pf = PR, pv = 0, pt_ = PR, pd = null, fora = false, shown = -1;
  const peel = v => { fora = v; pt_ = v ? PF : PR; pg.setAttribute('aria-pressed', v); if (v) say('KEEPERS SOUND'); };
  const flap = dt => { if (calm.matches) { pf = pt_; } else for (let n = 0; n < 4; n++) { const h = dt / 4; pv += ((pt_ - pf) * (pd ? 900 : 170) - pv * (pd ? 60 : 9)) * h; pf += pv * h; } pf = clamp(pf, 0, PF); const f = Math.round(pf); if (f !== shown) { shown = f; pgi.style.setProperty('--f', f); } };
  pg.addEventListener('pointerdown', e => { if (e.button) return; pg.setPointerCapture(e.pointerId); pd = { x: e.clientX, y: e.clientY, f: pt_, m: false, w: pg.offsetWidth }; });
  pg.addEventListener('pointermove', e => { if (!pd) return; const d = ((pd.x - e.clientX) + (e.clientY - pd.y)) / 2 / pd.w; if (Math.abs(d) > .03) pd.m = true; pt_ = clamp(pd.f + d * 12, 0, PF); });
  pg.addEventListener('pointerup', () => { if (!pd) return; const m = pd.m; pd = null; peel(m ? pt_ > 7 : !fora); }); pg.addEventListener('pointercancel', () => { if (pd) { pd = null; peel(fora); } });
  pg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); peel(!fora); } });
  /* les imatges del deck es demanen quan s'hi acosta; i quan omple la pantalla, la barra i el menú s'aparten */
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { root.classList.add('prop'); o.disconnect(); } }, { rootMargin: '120% 0px' }).observe(deck);
  new IntersectionObserver(e => { const r = e[0]; root.classList.toggle('tocant', r.intersectionRatio > .8 || r.intersectionRect.height > innerHeight * .7); }, { threshold: [0, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(deck);
  const flash = (b, s, ms = 1900) => { const l = $('span', b), w = b.dataset.txt; l.textContent = s; setTimeout(() => l.textContent = w, ms); };
  $('#comparteix').addEventListener('click', async e => { const b = e.currentTarget, u = location.href.split('#')[0] + '#tema=' + pack(); history.replaceState(null, '', u);
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'El meu tema a la TX-160', url: u }); else { await navigator.clipboard.writeText(u); flash(b, 'Enllaç copiat'); } } catch (x) { if (x.name !== 'AbortError') flash(b, 'Copia l’enllaç de la barra', 2600); } });
  $('#baixa').addEventListener('click', async e => { const b = e.currentTarget; if (b.disabled) return; b.disabled = true; $('span', b).textContent = 'Gravant…'; try { const { blob } = await wav(), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `toxik-tema-${tempo}bpm.wav`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); flash(b, 'Tema gravat'); } catch { flash(b, 'No s’ha pogut gravar'); } b.disabled = false; });
  const h = location.hash, m1 = /^#tema=([0-9a-z]{1,900})$/.exec(h), m2 = /^#linia=([0-9a-z]{32})$/.exec(h); if (m1 && unpack(m1[1])) { mine = true; say('TEMA CARREGAT'); } else if (m2) { const p = dec(m2[1]); if (p) { pats[0][5] = p; mine = true; } } if (mine) { tint(); requestAnimationFrame(() => $('#maquina').scrollIntoView()); }
  sync(); paint();

  /* pantalla: lletra de 5x7 punts, com la de les màquines */
  const F5 = {}; '0:3E5149453E 1:00427F4000 2:4261514946 3:2141454B31 4:1814127F10 5:2745454539 6:3C4A494930 7:0171090503 8:3649494936 9:064949291E A:7E1111117E B:7F49494936 C:3E41414122 D:7F4141221C E:7F49494941 F:7F09090901 G:3E4149497A H:7F0808087F I:00417F4100 J:2040413F01 K:7F08142241 L:7F40404040 M:7F020C027F N:7F0408107F O:3E4141413E P:7F09090906 Q:3E4151215E R:7F09192946 S:4649494931 T:01017F0101 U:3F4040403F V:1F2040201F W:3F4038403F X:6314081463 Y:0708700807 Z:6151494543 -:0808080808 +:08083E0808 #:147F147F14'.split(' ').forEach(s => F5[s[0]] = s.slice(2).match(/../g).map(x => parseInt(x, 16))); F5[':'] = [0, 0x36, 0x36, 0, 0]; F5['.'] = [0, 0x60, 0x60, 0, 0];
  const lcd = $('#lcd'), x2 = lcd.getContext('2d'); const valv = $('.valv', deck); let vo = '', vis2 = false, was = -1, lv = 0, lt = 0, LW = 118, LH = 33;
  const fit = () => { const r = lcd.getBoundingClientRect(); LH = clamp(Math.round(LW * r.height / r.width) || 33, 30, 40); lcd.width = LW; lcd.height = LH; }; fit(); addEventListener('resize', fit);
  const text = (s, x, y) => { for (const ch of s) { const d = ch.normalize('NFD'), f = F5[d[0]]; if (f) f.forEach((c, i) => { for (let j = 0; j < 7; j++) if (c >> j & 1) x2.fillRect(x + i, y + j, 1, 1); }); if (d[1] === '\u0300') { x2.fillRect(x + 1, y - 2, 1, 1); x2.fillRect(x + 2, y - 2 + 0, 1, 1); } if (d[1] === '\u0301') { x2.fillRect(x + 2, y - 2, 2, 1); } x += 6; } return x; };
  new IntersectionObserver(e => { vis2 = e[0].isIntersecting; if (vis2) requestAnimationFrame(ui); if (vis2 && !fora && !mine) setTimeout(() => pv += 26, 900); }).observe(deck);
  let run = false, lf = false; function ui() { if (run) return; run = true; requestAnimationFrame(loop); }
  function loop(t) {
    if (!vis2 || document.hidden) { run = false; return; } requestAnimationFrame(loop);
    const p = pos(), s = ((Math.floor(p) % 16) + 16) % 16, bar = ((Math.floor(p / 16) % 16) + 16) % 16, a = on ? (mode === 'tema' ? bar : s) : -1; if (a !== was) { keys.step.forEach((b, i) => b.classList.toggle('ara', i === a)); was = a; if (rec || mode === 'tema') paint(); if (a >= 0 && !pd && pats[cur][0][s] && !mute[0]) pv += 9 * pats[cur][0][s]; } flap(Math.min(.05, (t - lt) / 1000)); lt = t;
    let l = 0; if (an && ac.state === 'running') { an.getFloatTimeDomainData(buf); for (const v of buf) l = Math.max(l, Math.abs(v)); } lv += (Math.min(1, l) - lv) * (l > lv ? .5 : .08); const va = ((on ? .45 : 0) + (calm.matches ? 0 : .55 * lv)).toFixed(2); if (va !== vo) valv.style.opacity = vo = va;
    if (on && !(lf = !lf)) return;   /* la pantalla, a mig ritme: es una LCD */
    x2.clearRect(0, 0, LW, LH); x2.fillStyle = '#141a02'; if (t < msgT) text(msg.slice(0, 19), 2, 3); else if (!on && !mine) text('PREM PLAY', 2, 3); else { text(mode === 'tema' ? 'TEMA' : AB[cur], 2, 3); text(PARTS[sel], mode === 'tema' ? 32 : 14, 3); text(String(tempo), 99, 3); }
    const T = track(), y0 = LH - 2, h = LH - 15; for (let i = 0; i < 16; i++) { const x = 1 + Math.floor(i * 7.3), hot = i === a; if (hot) x2.fillRect(x, 12, 6, y0 - 11);  x2.fillStyle = hot ? '#b9d63a' : '#141a02';
      if (mode === 'tema') text(AB[song[i]], x, 12 + (h >> 1) - 2); else if (synth()) { const o = T[i]; if (o.n >= 0) { const y = y0 - 2 - Math.round(o.n / 24 * (h - 3)); x2.fillRect(x, y, o.s ? 7 : 5, o.a ? 3 : 1); if (o.a) x2.fillRect(x, y, 5, 3); } else x2.fillRect(x + 2, y0 - 1, 1, 1); }
      else if (T[i]) { const H = T[i] > 1 ? h - 2 : h >> 1; x2.fillRect(x, y0 - H, 5, H); } else x2.fillRect(x + 2, y0 - 1, 1, 1); x2.fillStyle = '#141a02'; }
  }
}

/* Cada festa posa el seu patró quan arriba a pantalla, tret que ja hagis tocat la màquina */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) use(e.target.dataset.linia); }), { rootMargin: '-45% 0px -45% 0px' });
$$('[data-linia]').forEach(e => io.observe(e));

/* ---------- Agenda ---------- */
const day = d => Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5), today = new Date(); let next = null;
$$('.festa').forEach(f => { if (new Date(f.dataset.fi) < today) { f.hidden = true; return; } next = next || f; const n = day(new Date(f.dataset.inici)) - day(today), e = $('.falten', f); if (e) e.textContent = n <= 0 ? 'És avui' : n === 1 ? 'És demà' : 'Falten ' + n + ' dies'; });
const bar = $('#barra-festa'); if (next && bar) { $('b', bar).textContent = next.dataset.curt; $('span', bar).textContent = next.dataset.lloc; const a = $('#barra-entrades'); a.href = $('.entrades', next).href; a.setAttribute('aria-label', 'Entrades per a ' + next.dataset.nom); }
if (!next) { $('#sense').hidden = false; bar && (bar.parentElement.classList.add('sense-festa')); }

/* ---------- Menú, artistes, cartells ---------- */
const menu = $('#menu'); $('#obre-menu').addEventListener('click', () => menu.showModal()); $$('a,button', menu).forEach(a => a.addEventListener('click', () => menu.close()));
const vis = $('#visor'), vimg = $('img', vis); $$('[data-cartell]').forEach(b => b.addEventListener('click', () => { const i = $('img', b); vimg.src = i.src; vimg.alt = i.alt; vis.showModal(); })); vis.addEventListener('click', () => vis.close());

/* ---------- Cable de sala en sala ---------- */
const patch = $('.patch'), cab = $('#cable'), cabF = $('#cable-fons'); let cabL = 0;
function cable() { const b = patch.getBoundingClientRect(), pts = $$('i', patch).map(i => { const r = i.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; });
  let d = 'M' + pts[0]; for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], [X, Y] = pts[i], g = (Y - y) * .95; d += `C${x} ${y + g} ${X} ${Y - g * .15} ${X} ${Y}`; } cab.setAttribute('d', d); cabF.setAttribute('d', d); cabL = cab.getTotalLength(); cab.style.strokeDasharray = cabL; scr(); }
function scr() { root.classList.toggle('passat', scrollY > innerHeight * .9); const r = patch.getBoundingClientRect(); cab.style.strokeDashoffset = calm.matches ? 0 : cabL * (1 - clamp((innerHeight * .72 - r.top) / r.height, 0, 1)); }
addEventListener('scroll', scr, { passive: true }); addEventListener('resize', cable); document.fonts.ready.then(cable); cable();

/* ---------- Camp d'anells: cada anell és un pas de la línia que sona ---------- */
const cv = $('#camp'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
let still = calm.matches;
const pb = $('#pausa'); const setStill = v => { still = v; pb.setAttribute('aria-pressed', v); pb.textContent = v ? 'Activa el moviment' : 'Atura el moviment'; }; setStill(still); pb.addEventListener('click', () => setStill(!still));
if (!gl) return;
const FS = `#version 300 es
precision highp float; uniform vec2 R,uC,uO; uniform float T,uK,uZ,uU,uCut,uRes,uDim,uPos; uniform vec3 uF,uCol; uniform vec4 uP[16]; uniform sampler2D uD,uL; out vec4 o;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
void main(){
 vec2 g=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y); float px=1./(uU*uZ);
 vec2 p=(g-uO*R)*px+uC; vec2 q=p*(1.-uK*.045);
 float acidm=.012+.03*uCut; q.x+=sin(q.y*9.+T*2.1)*acidm*uK*.9;
 vec2 tx=texture(uD,q/2.3+.5).rg; vec2 inb=step(abs(q),vec2(1.14)); float ib=inb.x*inb.y;
 float dA=mix(.25,tx.r,ib), dG=mix(.25,tx.g,ib);
 float dl=texture(uL,p/10.+.5).r; float d=mix(dA,max(dl,.0),smoothstep(.10,.2,dA)*step(.001,dl)); if(dl<.03&&dA>0.) d=dA;
 float fd=max(length(p-uF.xy)-.10,0.); d=mix(d,smin(d,fd,.55),uF.z*step(.0,d));
 float inside=smoothstep(4.,16.,uZ), sp=mix(.142,.0125,inside); float s=max(d,0.)/sp; s-=.35;
 float fi=floor(s); int i=int(mod(fi,16.)); vec4 P=uP[i]; float far=step(16.,fi);
 float ang=atan(p.y-uC.y*inside,p.x-uC.x*inside); float cur=mod(uPos,16.); float age=mod(cur-float(i),16.); float glow=exp(-age*.75)*P.x;
 float n=5.+floor(P.y*22.); float w=sin(ang*n+T*(.25+P.y*.5)*(mod(fi,2.)*2.-1.)); w=sign(w)*pow(abs(w),mix(1.,.32,uRes));
 float amp=P.x*(.05+.27*uCut*(.35+P.y))*(1.+glow*.5); amp=min(amp,.33);
 float x=s-fi-.5-w*amp; float fw=clamp(fwidth(s)*(1.+n*amp*.6),.0,.35);
 float th=mix(.012,.05+.05*P.z,P.x)+glow*.13; float l=1.-smoothstep(th,th+fw*1.6,abs(x));
 float dots=step(.5,fract(ang*(8.+fi*3.)*.9549)); l*=mix(.55*dots,1.,P.x);
 float hatch=P.w*P.x*smoothstep(.55,.75,sin(ang*(60.+fi*12.)))*step(w*amp,s-fi-.5)*.5; 
 float fade=exp(-max(d,0.)*mix(.25,1.5,inside)); 
 vec3 c=vec3(.031,.035,.024); vec3 hot=mix(uCol,vec3(1.,1.,.93),.55*glow*P.z);
 float out1=step(-.35,s)*step(.0,s)*(1.-far)*smoothstep(0.,.004,dA+step(.24,dA));
 c=mix(c,hot,(l*(.62+.38*glow)+hatch*(.25+glow*.6))*fade*out1);
 float a=1.-smoothstep(-px,px,dA), gr=1.-smoothstep(-px,px,dG);
 float eye=1.-smoothstep(.17,.19,min(length(q-vec2(-.215,.085)),length(q-vec2(.205,.085))));
 float note=uP[int(cur)].x*exp(-fract(cur)*1.3);
 vec3 bone=mix(vec3(.957,.961,.918),uCol,eye*note*.95); vec3 m=mix(bone,uCol,gr); c=mix(c,m,a);
 c*=uDim; o=vec4(c,1.); }`;
const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
let pr; try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); } catch (e) { console.warn('Camp no disponible', e); return; }
gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), U = n => gl.getUniformLocation(pr, n), u = {}; for (const n of ['R', 'uC', 'uO', 'T', 'uK', 'uZ', 'uU', 'uCut', 'uRes', 'uDim', 'uPos', 'uF', 'uCol', 'uP', 'uD', 'uL']) u[n] = U(n);
const tex = (k, w, i, f, t, d) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, w, 0, f, t, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
gl.uniform1i(u.uD, 0); gl.uniform1i(u.uL, 1);
// camp.js: tres plans de 16 bits, guardats com a diferències per fila i comprimits
const plans = async () => {
  await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'camp.js'; s.onload = ok; s.onerror = ko; document.head.append(s); });
  const d = new Uint8Array(await new Response(new Blob([b64(CAMP)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); let o = 0;
  const pla = w => { const n = w * w, r = new Uint16Array(n); for (let y = 0, i = 0; y < w; y++) for (let x = 0, a = 0; x < w; x++, i++) r[i] = a = a + (d[o + i] | d[o + n + i] << 8) & 65535; o += 2 * n; return r; };
  const a = pla(448), b = pla(448), f = pla(160), det = new Uint16Array(a.length * 2); a.forEach((v, i) => { det[2 * i] = v; det[2 * i + 1] = b[i]; }); window.CAMP = null; return [det, f];
};

let W = 0, H = 0, dpr = 1, q = Math.min(devicePixelRatio || 1, 2), slow = 0;
const size = () => { W = cv.clientWidth; H = cv.clientHeight; dpr = q; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height); };
addEventListener('resize', size); size();
const hero = $('.entrada'), fin = $('.final'), F = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
let cam = { z: 1, u: 150, o: .4 };
const toP = (x, y) => [(x - .5 * W) / (cam.u * cam.z), (y - cam.o * H) / (cam.u * cam.z)];
hero.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; [F.tx, F.ty] = toP(e.clientX, e.clientY); if (F.z < .05) { F.x = F.tx; F.y = F.ty; } F.tz = 1; });
hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || F.tz) { [F.tx, F.ty] = toP(e.clientX, e.clientY); F.tz = 1; P.cut = clamp(e.clientX / W, .05, 1); sync(); } });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) hero.addEventListener(ev, () => F.tz = 0);
const flat = new Float32Array(64), eio = x => x * x * (3 - 2 * x); let pt = 0, frozen = 0;
function frame(t) {
  requestAnimationFrame(frame); t /= 1000; const dt = Math.min(.1, t - pt); pt = t;
  const y = scrollY, hh = hero.offsetHeight - H, k = hh > 1 ? clamp(y / hh, 0, 1) : +(y > H * .9), fr = fin.getBoundingClientRect().top, end = clamp(1 - fr / H, 0, 1);
  const inFrame = k < 1 || end > 0 || $$('.festa').some(f => { const r = f.getBoundingClientRect(); return r.bottom > 0 && r.top < H; });
  const po = pos(); if (!still || on) frozen = po; const s = ((frozen % 16) + 16) % 16;
  if (!inFrame || document.hidden) return;
  if (dt > .024 && dt < .1) { if (++slow > 40 && q > .8) { q = Math.max(.75, q * .75); slow = 0; size(); } } else slow = Math.max(0, slow - .5);
  for (let i = 0; i < 3; i++) { col[i] += (colT[i] - col[i]) * (1 - Math.exp(-dt * 5)); } root.style.setProperty('--viu', `rgb(${col.map(v => v * 255 | 0)})`);
  F.x += (F.tx - F.x) * Math.min(1, dt * 12); F.y += (F.ty - F.y) * Math.min(1, dt * 12); F.z += (F.tz - F.z) * Math.min(1, dt * 7);
  const z = eio(clamp(k * 1.05, 0, 1)), back = end > 0 && k >= 1; 
  cam.u = Math.min(W * .4, H * .245) * (back ? (W > 859 ? 1.15 : .56) : 1); cam.o = back ? (W > 859 ? .43 : .2) : .385 + z * .115; cam.z = back ? 1 : Math.exp(z * Math.log(26));
  const mo = still && !on ? 0 : 1, cx = 0, cy = back ? 0 : -.19 * Math.min(1, z * 2.2);
  gl.uniform2f(u.R, cv.width, cv.height); gl.uniform2f(u.uC, cx, cy); gl.uniform2f(u.uO, back && W > 859 ? .74 : .5, cam.o); gl.uniform1f(u.T, mo ? t % 600 : 0); gl.uniform1f(u.uK, mo * Math.exp(-(s % 4) * .95) * (on ? 1 : .55));
  gl.uniform1f(u.uZ, cam.z); gl.uniform1f(u.uU, cam.u * dpr); gl.uniform1f(u.uCut, P.cut); gl.uniform1f(u.uRes, P.res); gl.uniform1f(u.uDim, back ? .25 + .75 * end : 1 - .62 * clamp((k - .8) * 5, 0, 1)); gl.uniform1f(u.uPos, s);
  gl.uniform3f(u.uF, F.x, F.y, F.z * (1 - z)); gl.uniform3fv(u.uCol, col); const lin = acid();
  for (let i = 0; i < 16; i++) { const o = lin[i]; flat[i * 4] = o.n < 0 ? 0 : 1; flat[i * 4 + 1] = o.n < 0 ? 0 : o.n / 24; flat[i * 4 + 2] = o.a; flat[i * 4 + 3] = o.s; } gl.uniform4fv(u.uP, flat);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
plans().then(([det, far]) => { tex(0, 448, gl.RG16F, gl.RG, gl.HALF_FLOAT, det); tex(1, 160, gl.R16F, gl.RED, gl.HALF_FLOAT, far); root.classList.add('viu'); size(); requestAnimationFrame(frame); }).catch(() => { cv.hidden = true; });
window.TOXIK = { K, use, power, pack, unpack, wav, get state() { return { on, cur, sel, mode, rec, tempo, song: song.join(''), pat: enc(pats[cur][sel > 4 ? sel : 5]), drum: sel < 5 ? pats[cur][sel].join('') : '', pos: pos(), ac: ac && ac.state }; } };
})();
