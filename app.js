import {fly, SHOT} from './flight.js';
import {makeFeed} from './feed.js';
import {drawRange, drawSide, drawFacePath} from './range.js';
const $ = i => document.getElementById(i);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const CLUBS = {driver: 'Driver', fairway: 'Fairway wood', iron: 'Iron', wedge: 'Wedge'};
const CUE = {
  driver: ['Sweep it up', 'Picture the head sweeping up through the ball.', 'var(--or)'],
  fairway: ['Brush the grass', 'Picture the sole skimming the turf past the ball.', 'var(--gr)'],
  iron: ['Ball, then turf', 'Picture the divot starting in front of the ball.', 'var(--bl)'],
  wedge: ['Turn to the target', 'Picture your shirt buttons facing the target.', 'var(--ye)']};
const VIDS = [
  ['cues', 'One thought per club', 'The only thing to take on the course'],
  ['address', 'Address, through your eyes', 'Lie angle, face aim, ball position'],
  ['motion', 'Body motion', 'Hips and chest: load, return, stack, lead'],
  ['release', 'The release', 'How the hands square and close the face'],
  ['slot', 'The slot', 'Up steeper, down flatter, from behind'],
  ['iron', 'Iron, full swing', 'Every position in slow motion'],
  ['wedge', 'Wedge, full swing', 'Short, controlled, most shaft lean'],
  ['fairway', 'Fairway wood, full swing', 'Off the ground, brushing the grass'],
  ['driver', 'Driver, full swing', 'Wide, level hands, sweeping up'],
  ['compare', 'Impact compared', 'Hands and shaft for three clubs'],
  ['flight', 'Strike and ball flight', 'Where to hit it and why it curves']];
const TX = [
  [1, 'Address', 'Bottom edge square, arms hanging, weight even.'],
  [1.3, 'Takeaway', 'Chest, arms and club move away together.'],
  [2, 'Halfway back', 'Shaft level, toe nearly straight up.'],
  [2.6, 'Wrists set', 'Lead arm level, club standing up. Hips and chest are already starting back.'],
  [3.6, 'Top', 'Lead wrist flat, face matching the back of the glove.'],
  [4.3, 'Into the slot', 'Hips lead, arms fall, the shaft lies flatter. Keep the wrist angle.'],
  [5.4, 'Shaft level, coming down', 'Hands at the trail thigh, clubhead far behind, face still open.'],
  [6.25, 'Release', 'Hands slow and rise, the head overtakes, the lead forearm turns the face square.'],
  [6.93, 'Impact', 'The face is square for an instant.'],
  [7.08, 'Just after impact', 'Arms and shaft come into one straight line.'],
  [7.5, 'Release complete', 'Forearms turn over and the toe points up again.'],
  [8.4, 'Finish', 'Wrists fold and the club swings around you.']];
const BALLPOS = {driver: 'Ball off your lead heel, widest stance. Toe of the club sits slightly up.', fairway: 'Ball just inside your lead heel. Sole flat on the grass.', iron: 'Ball just forward of the middle. Sole flat, toe barely up.', wedge: 'Ball in the middle, narrow stance. Looks open: aim the bottom edge.'};
const STRIKE = {driver: 'Slightly above the centre, with the head moving slightly up. Never touch the ground.', fairway: 'Middle of the face. Brush the grass from the ball onwards.', iron: 'Middle of the face, a few grooves up. Ball first, then a divot on the target side.', wedge: 'Middle of the face, a few grooves up. Ball first, slightly deeper divot. Never scoop.'};
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};

let club = 'iron', tab = 'learn', view = {setup: 'eyes', swing: 'face', ball: 'flight', check: 'face'}, s = 1, lie = 0, aim = 0, face = 0, path = 0, play = 0, hold = false;
let G3 = null, dirty = true, last = [0, 0, 0], p = null, anim = 0, media = null, ghost = {x: 0, y: 0, k: 1, o: .55, flip: 1}, lastTx = '';

const isLab = (t = tab) => t != 'learn' && t != 'watch';
/* ---------- voice, saved notes, picture check: light up only when offered ---------- */
let voice = null, db = null, ask = null;
const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
use('tts').then(t => { voice = t || (window.speechSynthesis ? {speak: x => new Promise(ok => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(x); u.lang = 'en-AU'; u.rate = .95; u.onend = u.onerror = ok; speechSynthesis.speak(u); }), stop: () => speechSynthesis.cancel()} : null); if (isLab()) controls(); });
use('sample').then(async a => { try { if (a && (await a.limits()).images) ask = a; } catch {} if (tab == 'check') controls(); });
use('db').then(d => { db = d; if (!d) return; d.doc('progress/main').onSnapshot(q => { if (q.exists) { done = {...q.data().done}; vids(); } }, () => {}); if (tab == 'check') controls(); });
const say = async t => { if (voice) try { await voice.speak(t, {language: 'en'}); } catch {} };

/* ---------- learn ---------- */
let done = store.get('done', {});
function vids() {
  $('vids').replaceChildren(...VIDS.map(([id, t, d], i) => {
    const w = el('button', {className: 'w', onclick: () => watch(id)}, el('img', {src: `v/${id}.jpg`, alt: '', loading: 'lazy'}), el('span', {}, el('b', {textContent: `${i + 1}. ${t}`}), el('small', {textContent: d})));
    const k = el('button', {className: 'd', textContent: done[id] ? 'Watched ✓' : 'Mark watched', onclick: () => mark(id, !done[id])});
    k.setAttribute('aria-pressed', !!done[id]); return el('div', {}, w, k);
  }));
}
async function mark(id, v) { done = {...done, [id]: v}; store.set('done', done); vids(); if (db) try { await db.doc('progress/main').set({done}); } catch {} }
const feed = makeFeed($('watch'), VIDS, {onWatched: id => mark(id, true), isDone: id => !!done[id]});
let openId = null;
function watch(id) { openId = id; go('watch'); }

/* ---------- one page per club ---------- */
const INFO = {
  driver: {set: ['Ball off your lead heel, on a tee', 'Widest stance, spine tilted slightly away from the target', 'Hands level with the ball', 'Toe of the club sits slightly up'], move: ['Long, wide takeaway, clubhead low', 'Full turn, lead wrist flat', 'Hips start, the club drops flatter behind you', 'Head stays behind the ball at impact'],
    miss: 'Slice: curves hard to the right', why: 'You swing left and the face is open to that path.', fix: 'Swing out toward the right of the target and let the forearms turn over.', vid: 'driver'},
  fairway: {set: ['Ball just inside your lead heel', 'Slightly narrower than the driver', 'Hands slightly ahead', 'Sole flat on the grass'], move: ['Long and wide, clubhead low', 'Take your time at the top', 'Hips start, the club drops flatter', 'Brush the grass at the ball and just after'],
    miss: 'Topped or thin', why: 'You try to lift the ball, so the club is already rising.', fix: 'Trust the loft. Leave a brush mark just past the ball.', vid: 'fairway'},
  iron: {set: ['Ball just forward of the middle', 'Feet about shoulder width', 'Hands just ahead of the ball', 'Sole almost flat, toe barely up'], move: ['Chest, arms and club start together', 'Lead arm level, club upright', 'Hips start, keep the wrist angle', 'Hips ahead and hands ahead at impact'],
    miss: 'Fat: you hit the ground first', why: 'Your chest and hips are still hanging back.', fix: 'Start back to the target before the top. Divot in front of the ball.', vid: 'iron'},
  wedge: {set: ['Ball in the middle', 'Narrow stance', 'Hands slightly ahead', 'Aim the bottom edge, it always looks open'], move: ['Same start, shorter', 'Stop at three quarters', 'Chest and arms come down together', 'Keep turning, hands never stop'],
    miss: 'Thin or chunked', why: 'Your body stops and the wrists scoop.', fix: 'Keep your chest turning until the buttons face the target.', vid: 'wedge'}};
let mine = store.get('mine', {}), page = null;
const saveMine = (k, f, v) => { mine = {...mine, [k]: {...mine[k], [f]: v}}; store.set('mine', mine); if (db) db.doc('notes/' + k).set(mine[k]).catch(() => {}); };
use('db').then(d => { if (d) for (const k of Object.keys(CLUBS)) d.doc('notes/' + k).onSnapshot(q => { if (q.exists && document.activeElement?.closest('#club') == null) { mine = {...mine, [k]: {...q.data()}}; if (page == k) openClub(k, false); else cards(); } }, () => {}); });
const carry = k => Math.round(fly(SHOT[k]).carry / 5) * 5;
function cards() {
  $('cues').replaceChildren(...Object.keys(CUE).map(k => { const c = CUE[k], b = el('button', {onclick: () => openClub(k)}, el('span', {textContent: CLUBS[k]}), el('b', {textContent: c[0]}), el('small', {textContent: mine[k]?.carry ? `My carry: ${mine[k].carry} m` : c[1]})); b.firstChild.style.color = c[2]; return b; }));
}
function openClub(k, scroll = true) {
  page = k; club = k; const c = CUE[k], q = INFO[k], ul = (t, a) => el('div', {}, el('h3', {textContent: t}), el('ul', {}, ...a.map(x => el('li', {textContent: x}))));
  const num = el('input', {id: 'myCarry', type: 'number', inputMode: 'numeric', min: 0, max: 350, value: mine[k]?.carry ?? '', placeholder: String(carry(k)), onchange: e => saveMine(k, 'carry', e.target.value)});
  const note = el('textarea', {id: 'myNote', rows: 3, value: mine[k]?.note ?? '', placeholder: 'What your coach told you, what worked today', oninput: e => saveMine(k, 'note', e.target.value)});
  const lab = (t, v, m) => el('button', {textContent: t, onclick: () => { s = 1; lie = aim = 0; if (v) view[m] = v; go(m); if (v == 'strike') { s = 7; } }});
  const h = el('h1', {textContent: c[0]}); h.style.color = c[2];
  $('club').replaceChildren(el('button', {textContent: '‹ All clubs', onclick: closeClub}), el('p', {textContent: CLUBS[k], className: 'k'}), h, el('p', {textContent: c[1]}),
    el('div', {className: 'acts'}, el('button', {className: 'go', textContent: 'Watch the swing', onclick: () => watch(q.vid)}), lab('Move it in 3D', 'face', 'swing')),
    ul('Set up', q.set), lab('See it through your eyes', 'eyes', 'setup'), ul('Swing', q.move),
    el('div', {}, el('h3', {textContent: 'Where to hit it'}), el('p', {textContent: STRIKE[k]})), lab('See the strike', 'strike', 'ball'),
    el('div', {className: 'miss'}, el('h3', {textContent: 'Common miss'}), el('p', {}, el('b', {textContent: q.miss})), el('p', {textContent: q.why}), el('p', {}, el('b', {textContent: 'Fix: '}), q.fix)), lab('See the ball flight', 'flight', 'ball'),
    el('div', {}, el('h3', {textContent: 'My numbers and notes'}), el('label', {className: 'my'}, el('span', {textContent: 'My carry (metres)'}), num), el('p', {className: 'dim', textContent: `A typical club golfer carries about ${carry(k)} m.`}), el('label', {className: 'my col'}, el('span', {textContent: 'My notes'}), note)));
  $('home').hidden = true; $('club').hidden = false; if (scroll) $('learn').scrollTop = 0;
}
function closeClub() { page = null; $('club').hidden = true; $('home').hidden = false; cards(); $('learn').scrollTop = 0; }
cards();
vids();

/* ---------- 3D stage ---------- */
async function load3d() {
  if (G3) return; const [S, O] = await Promise.all([import('./scene.js'), import('three/addons/controls/OrbitControls.js')]); const {THREE, makeWorld} = S;
  const r = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  $('v').prepend(r.domElement); const w = makeWorld(Object.keys(CLUBS), {shadow: 1024}), cam = new THREE.PerspectiveCamera(30, 1, .03, 40), oc = new O.OrbitControls(cam, r.domElement);
  oc.enablePan = false; oc.minDistance = .2; oc.maxDistance = 10; oc.addEventListener('change', () => dirty = true);
  G3 = {...S, r, w, cam, oc, bg: w.sc.background}; $('load').remove(); new ResizeObserver(() => { size(); }).observe($('v')); size();
  let t0 = 0; r.setAnimationLoop(t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; if (!isLab()) return;
    if (play && !hold) { s = Math.min(10, s + dt * (s > 5.8 && s < 7.8 ? .15 : .38)); const q = $('sl'); if (q) q.value = s; draw(); if (s >= 10) { play = 0; controls(); } }
    if (anim > 0 && anim < 1) { anim = Math.min(1, anim + dt / 2.6); flight(); }
    if (dirty && is3d()) { r.render(w.sc, cam); dirty = false; } });
}
const is3d = () => !(tab == 'ball' && view.ball == 'flight');
function size() { if (!G3) return; const v = $('v'); G3.r.setSize(v.clientWidth, v.clientHeight); setView(); if (!is3d()) flight(); }
const wood = () => club == 'driver' || club == 'fairway';
function shot() { // camera position, target, fov, layers, up
  const V = G3.V, L = G3.LAYERS, all = [0, 1, 2, 3, 4, 5, 7, 8], a = $('v').clientWidth / $('v').clientHeight, w = wood(), cx = p.b.C[0], k = Math.max(1, (w ? 1.05 : .92) / a), z = Math.max(1, 1 / a);
  const m = tab == 'setup' ? view.setup : tab == 'swing' ? view.swing : tab == 'ball' ? 's' + view.ball : view.check == 'face' ? 'face' : 'dtl';
  const f = m == 'hands' ? V.add(p.H, V.mul(p.d, -.02)) : m == 'head' ? V.add(p.head, V.mul(p.t, .04)) : [0, 0, 0];
  const Q = {
    face: [[0, 1.12, 4.9 * k], [0, 1.02, -.3], 30, all], dtl: [[-4.9 * k, 1.3, -.4], [0, 1.05, -.45], 30, all],
    hands: [[f[0] + .15, f[1] + .25, f[2] + 1.15 * z], f, 30, [2, 3]], head: [[f[0] + .25, f[1] + .3, f[2] + .75 * z], f, 30, [4, 3, 7]],
    eye: [[cx * .4, 1.6, -.42], [cx * .4, .4, -.2], 64, all], body: [[0, 1.1, 4.4 * k], [0, 1.0, -.3], 28, [0, 1, 2, 3, 4, 7]],
    eyes: [[cx * .5, 1.52, w ? -.46 : -.36], [cx * .5, 0, w ? -.24 : -.17], 50 * Math.min(1.25, z), all, 1], close: [[w ? -.03 : 0, 1.52, w ? -.46 : -.36], [w ? -.03 : 0, .02, .045], (w ? 15 : 11.5) * z, [3, 4, 7], 1],
    lie: [[-1.3, .15, .035], [0, .055, .03], (w ? 14 : 12) * z, [3, 4, 7]], front: [[cx * .6, 1.05, 4.9 * Math.max(1, .8 / a)], [cx * .6, .88, -.3], 26, all], above: [[cx * .5, 4.4, -.38], [cx * .5, 0, -.37], 22 * z, all, 1],
    sstrike: [[1, .3, .58], [.03, .04, .04], 15 * z, [3, 4, 5, 7]]}[m];
  return {m, f, pos: Q[0], tgt: Q[1], fov: Q[2], ls: Q[3], up: Q[4]};
}
function setView() {
  if (!G3) return; draw(); if (!is3d()) return; const q = shot(), {cam, oc} = G3, eyeView = ['eyes', 'eye'].includes(q.m) || q.m == 'close'; last = q.f; G3.useLayers(cam, q.ls); cam.fov = Math.min(80, q.fov);
  oc.enabled = tab != 'check'; cam.up.set(0, 1, 0); cam.position.set(...q.pos); oc.target.set(...q.tgt); if (q.up) { cam.position.z -= .0; }
  cam.aspect = $('v').clientWidth / $('v').clientHeight; cam.updateProjectionMatrix();
  if (q.m == 'above') cam.position.z += .02; oc.update(); draw(); dirty = true;
}
function draw() {
  if (!G3) return; const {w, V} = G3, g = w.G[club]; for (const k in w.G) w.G[k].g.visible = k == club;
  const m = tab == 'setup' ? view.setup : tab == 'swing' ? view.swing : '', eye = ['eyes', 'close', 'eye'].includes(m), chk = tab == 'check';
  g.cloth.visible = m != 'eye';
  g.trace.head = g.trace.hands = tab == 'swing' && !['eye', 'body'].includes(m); g.headM.visible = !eye; g.arm.forEach(a => a.sl.visible = a.d.visible = m != 'eye'); g.guide.visible = tab == 'setup' && ['front', 'above'].includes(m);
  const st = tab == 'ball'; g.rings.forEach(q => q.visible = st); g.turf.visible = st; g.plane.visible = m == 'dtl';
  const base = club == 'driver' ? 4 : 1.5; p = tab == 'setup' ? g.set(1, {lie: lie + base, aim}) : g.set(s);
  w.sc.background = chk && media ? null : G3.bg; w.sc.children.forEach(o => { if (o.isMesh) o.visible = !(chk && media); }); g.ball.visible = !(chk && media);
  if (G3.oc && ['hands', 'head'].includes(m)) { const f = m == 'hands' ? V.add(p.H, V.mul(p.d, -.02)) : V.add(p.head, V.mul(p.t, .04)), d = V.sub(f, last); if (V.len(d) > 1e-6 && V.len(d) < 1.5) { const D = new G3.THREE.Vector3(...d); G3.cam.position.add(D); G3.oc.target.add(D); last = f; G3.oc.update(); } }
  const c = G3.r.domElement; c.hidden = !is3d(); c.style.opacity = chk && media ? ghost.o : 1; c.style.transform = chk && media ? `translate(${ghost.x}px,${ghost.y}px) scale(${ghost.k * ghost.flip},${ghost.k})` : '';
  words(); dirty = true;
}
function words() {
  const F = $('f'); F.className = '';
  if (tab == 'setup') {
    const l = lie > 2.5 ? ['Toe too high', 'Your hands are too low. The loft tilts left, so shots tend to start left. Raise your hands a little.'] : lie < -2.5 ? ['Heel too high', 'Your hands are too high. The loft tilts right, so shots tend to start right. Let your arms hang.'] : null;
    const a = aim > 2.5 ? ['Face open', 'The bottom edge points right of the target. Turn it back until it sits straight across the line.'] : aim < -2.5 ? ['Face closed', 'The bottom edge points left of the target. Turn it back until it sits straight across the line.'] : null;
    $('n').textContent = CLUBS[club]; F.textContent = [l, a].filter(Boolean).map(q => q[0]).join(', ') || 'This is right'; if (!l && !a) F.className = 'ok'; $('t').textContent = [l, a].filter(Boolean).map(q => q[1]).join(' ') || BALLPOS[club];
  } else if (tab == 'swing' || tab == 'check') {
    const t = TX.filter(q => s >= q[0] - 1e-6).pop(), sq = Math.abs(p.roll) < 5, R = Math.round(p.roll / 5) * 5;
    if (tab == 'swing') { $('n').textContent = t[1]; F.textContent = sq ? 'Face square' : `Face ${R > 0 ? 'open' : 'closed'} about ${Math.abs(R)}° to the arc`; if (sq) F.className = 'ok'; $('t').textContent = t[2];
      if (play && voice && voiceOn && t[1] != lastTx) { hold = true; say(`${t[1]}. ${t[2]}`).finally(() => hold = false); } lastTx = t[1]; }
    else { $('n').textContent = media ? '' : 'Compare your swing'; F.textContent = ''; $('t').textContent = media ? `Model: ${t[1]}. Drag and pinch the model until it sits over you.` : 'Open a video or photo of your swing. It stays on your phone unless you ask Claude about a frame.'; }
  } else if (view.ball == 'strike') { $('n').textContent = CLUBS[club]; F.textContent = CUE[club][0]; F.className = 'ok'; $('t').textContent = STRIKE[club]; }
}
let voiceOn = false;

/* ---------- ball flight ---------- */
function flight() {
  const c = $('c2'), v = $('v'), d = Math.min(2, devicePixelRatio), W = v.clientWidth * d, H = v.clientHeight * d; if (c.width != W || c.height != H) { c.width = W; c.height = H; }
  const x = c.getContext('2d'), k = W / 1080 * (W > H ? .8 : 1.7), f = fly(SHOT[club], face, path), h1 = H * .66, u = anim || 1;
  const cur = f.side - f.startZ, st = f.startZ / f.carry * 57.3, bend = Math.abs(cur) < 3 ? 0 : cur, name = Math.abs(bend) < 1 ? (Math.abs(st) < .8 ? 'Straight' : st > 0 ? 'Push' : 'Pull') : Math.abs(cur) > 16 ? (cur > 0 ? 'Slice' : 'Hook') : cur > 0 ? 'Fade' : 'Draw';
  drawRange(x, [0, 0, W, h1], [{f, col: '#ff8a2a'}], u, {k}); drawFacePath(x, [0, h1 + 4, W * .42, H - h1 - 4], face, path, k * .6); drawSide(x, [W * .42 + 4, h1 + 4, W * .58, H - h1 - 4], [{f, col: '#ff8a2a'}], u, k * .7);
  $('n').textContent = name; $('f').className = name == 'Straight' ? 'ok' : ''; $('f').textContent = `About ${Math.round(f.carry / 5) * 5} m carry${Math.abs(f.side) > 2 ? `, lands ${Math.round(Math.abs(f.side))} m ${f.side > 0 ? 'right' : 'left'}` : ''}`;
  $('t').textContent = `It starts ${Math.abs(st) < 1.2 ? 'close to the target' : st > 0 ? 'right' : 'left'}, near where the face points${bend ? `, then bends ${bend > 0 ? 'right' : 'left'} because the face is ${bend > 0 ? 'open' : 'closed'} to your swing path.` : ', and flies straight because face and path match.'}`;
}

/* ---------- controls ---------- */
const VIEWS = {setup: {eyes: 'Your eyes', close: 'Close-up', lie: 'Behind the ball', front: 'Ball position', above: 'From above'}, swing: {face: 'Front', dtl: 'Behind the hands', hands: 'Hands', head: 'Clubface', eye: 'Your eyes', body: 'Body'}, ball: {flight: 'Ball flight', strike: 'Where to hit it'}, check: {face: 'Filmed from front', dtl: 'Filmed from behind'}};
const chips = (id, o, cur, fn) => $(id).replaceChildren(...Object.entries(o).map(([k, t]) => { const b = el('button', {textContent: t, onclick: () => fn(k)}); b.setAttribute('aria-pressed', k == cur); return b; }));
const slider = (t, min, max, step, val, fn, id) => { const i = el('input', {type: 'range', min, max, step, value: val, oninput: e => fn(+e.target.value)}); if (id) i.id = id; return el('label', {className: 's'}, el('span', {textContent: t}), i); };
const btn = (t, fn, c = '') => el('button', {textContent: t, onclick: fn, className: c});
const listen = () => voice ? [btn('Listen', () => say(`${$('n').textContent}. ${$('f').textContent}. ${$('t').textContent}`))] : [];
const row = (...k) => el('div', {className: 'row'}, ...k);
function controls() {
  chips('clubs', CLUBS, club, k => { club = k; controls(); setView(); if (!is3d()) hit(); }); chips('views', VIEWS[tab], view[tab], k => { view[tab] = k; if (k == 'strike') s = 7; controls(); setView(); if (!is3d()) hit(); });
  const C = $('ctl'); let k = [];
  if (tab == 'setup') k = [slider('Hand height', -12, 12, .5, -lie, v => { lie = -v; draw(); }), slider('Face aim', -14, 14, .5, aim, v => { aim = v; draw(); }), row(btn('Set it right', () => { lie = aim = 0; controls(); draw(); }, 'go'), ...listen())];
  if (tab == 'swing') { const i = el('input', {type: 'range', id: 'sl', min: 1, max: 10, step: .002, value: s, ariaLabel: 'Swing position', oninput: e => { if (play) { play = 0; hold = false; voice?.stop?.(); pb.textContent = 'Play slow'; } s = +e.target.value; draw(); }});
    const pb = btn(play ? 'Pause' : 'Play slow', () => { play = play ? 0 : 1; if (play && s > 9.98) s = 1; if (!play) { hold = false; voice?.stop?.(); } lastTx = ''; controls(); }, 'go'); const vb = btn('Voice', () => { voiceOn = !voiceOn; controls(); }); vb.setAttribute('aria-pressed', voiceOn);
    k = [i, row(pb, ...(voice ? [vb] : []), ...[['Top', 4], ['Slot', 5], ['Shaft level', 6], ['Impact', 7], ['Release', 7.6]].map(([t, q]) => btn(t, () => { play = 0; s = q; controls(); draw(); })))]; }
  if (tab == 'ball') k = view.ball == 'strike' ? [slider('Move the club', 6.5, 7.3, .002, s, v => { s = v; draw(); }), row(btn('Impact', () => { s = 7; controls(); draw(); }, 'go'), ...listen())]
    : [slider('Clubface', -8, 8, .5, face, v => { face = v; anim = 0; flight(); }), slider('Swing path', -8, 8, .5, path, v => { path = v; anim = 0; flight(); }), row(btn('Hit it', hit, 'go'), ...[['Straight', 0, 0], ['Slice', 0, -6], ['Hook', 0, 6], ['Draw', 1.5, 4], ['Fade', -1.5, -4]].map(([t, a, b]) => btn(t, () => { face = a; path = b; controls(); hit(); })), ...listen())];
  if (tab == 'check') k = checkControls();
  C.replaceChildren(...k); if (G3) { G3.r.domElement.hidden = !is3d(); } $('c2').hidden = is3d();
}
function hit() { anim = .001; if (matchMedia('(prefers-reduced-motion:reduce)').matches) anim = 1; flight(); }

/* ---------- check me ---------- */
function openMedia(file) {
  if (!file) return; if (media) { URL.revokeObjectURL(media.src); media.remove(); } const vid = file.type.startsWith('video'); media = el(vid ? 'video' : 'img', {src: URL.createObjectURL(file)});
  if (vid) { media.muted = true; media.playsInline = true; media.setAttribute('playsinline', ''); media.preload = 'auto'; media.onloadedmetadata = () => { controls(); media.currentTime = .01; }; } else media.alt = 'Your swing photo';
  $('v').prepend(media); Object.assign(ghost, {x: 0, y: 0, k: 1}); s = 1; controls(); draw();
}
const log = el('div', {id: 'log'}); let logs = [];
use('db').then(d => d?.collection('checks').orderBy('at', 'desc').limit(10).onSnapshot(q => { logs = q.docs.map(x => x.data()); log.replaceChildren(...(logs.length ? [el('b', {textContent: 'Your past checks'})] : []), ...logs.map(x => el('p', {textContent: `${new Date(x.at).toLocaleDateString()}  ${x.what}\n${x.text}`}))); }, () => {}));
function checkControls() {
  const inp = el('input', {type: 'file', accept: 'video/*,image/*', hidden: true, onchange: e => openMedia(e.target.files[0])}), pick = btn(media ? 'Change video' : 'Open video or photo', () => inp.click(), media ? '' : 'go'), k = [];
  if (media) {
    if (media.tagName == 'VIDEO') { const D = media.duration || 1, i = slider('Your video', 0, D, .001, media.currentTime || 0, v => media.currentTime = v); const step = n => { media.currentTime = Math.max(0, Math.min(D, media.currentTime + n / 30)); i.lastChild.value = media.currentTime; }; k.push(i, row(btn('Back a frame', () => step(-1)), btn('Next frame', () => step(1)))); }
    k.push(slider('Model position', 1, 10, .002, s, v => { s = v; draw(); }), slider('Model strength', 0, 1, .01, ghost.o, v => { ghost.o = v; draw(); }), row(...[['Address', 1], ['Top', 4], ['Slot', 5], ['Shaft level', 6], ['Impact', 7]].map(([t, q]) => btn(t, () => { s = q; controls(); draw(); })), btn('Mirror', () => { ghost.flip *= -1; draw(); })));
  } else k.push(el('p', {textContent: 'Film with the phone at waist height, about four steps away. From the front: face your chest. From behind: stand in line with your hands, looking at the target. Slow motion works best.', style: 'color:var(--dim)'}));
  k.push(row(...(media && ask ? [btn('Ask Claude about this frame', askClaude, 'go')] : []), pick), inp); if (ans) k.push(ansEl); k.push(log); return k;
}
let ans = ''; const ansEl = el('div', {id: 'ans'});
async function askClaude() {
  const W = media.videoWidth || media.naturalWidth, H = media.videoHeight || media.naturalHeight; if (!W) return; const q = Math.min(1, 1200 / Math.max(W, H)), c = el('canvas', {width: W * q, height: H * q}); c.getContext('2d').drawImage(media, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)), t = TX.filter(z => s >= z[0] - 1e-6).pop()[1], what = `${CLUBS[club]}, ${t}, ${view.check == 'face' ? 'from the front' : 'from behind'}`; ans = 'Looking at your frame…'; ansEl.textContent = ans; controls(); ansEl.scrollIntoView({block: 'nearest'});
  try {
    const r = await ask([{role: 'user', content: `You are a careful golf coach looking at one still frame of a club golfer. They say it shows: ${what}. Comment only on what is visible, and only on golf positions, never on the person's looks. If the view, blur or moment makes something impossible to judge, say so. If the frame does not match the stated position, say that first. Do not invent degrees or measurements.\nReply in plain text, no markdown, under 110 words, in exactly this shape:\nLooks good: one or two things.\nFix first: the single most useful change, in simple words.\nThink of: one short picture to keep in mind.\nHow sure: high, medium or low, and why.`}], {images: [blob], modelTier: 'complex', onText: z => { ansEl.textContent = z.text; }});
    ans = r.text; ansEl.textContent = ans; if (db) try { await db.collection('checks').doc(String(Date.now())).set({at: Date.now(), what, text: ans}); } catch {}
  } catch (e) { ans = e?.code == 'rate_limited' ? 'Claude is busy right now. Try again in a minute.' : 'That did not go through. You can still compare with the model on screen.'; ansEl.textContent = ans; }
}
{ const P = new Map(); let d0 = 0, k0 = 1; const v = $('v');
  v.addEventListener('pointerdown', e => { if (tab != 'check' || !media) return; v.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size == 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); k0 = ghost.k; } });
  v.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY]; ghost.x += (n[0] - o[0]) / P.size; ghost.y += (n[1] - o[1]) / P.size; P.set(e.pointerId, n); if (P.size == 2) { const [a, b] = [...P.values()]; ghost.k = Math.max(.3, Math.min(4, k0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / d0)); } draw(); });
  for (const t of ['pointerup', 'pointercancel']) v.addEventListener(t, e => P.delete(e.pointerId));
  v.addEventListener('wheel', e => { if (tab != 'check' || !media) return; e.preventDefault(); ghost.k = Math.max(.3, Math.min(4, ghost.k * Math.exp(-e.deltaY / 600))); draw(); }, {passive: false}); }

/* ---------- navigation ---------- */
const TABS = {learn: 'Clubs', watch: 'Watch', setup: 'Set up', swing: 'Swing', ball: 'Ball', check: 'Check me'};
async function go(t) {
  tab = t; play = 0; hold = false; voice?.stop?.(); $('watch').hidden = t != 'watch'; $('learn').hidden = t != 'learn'; $('lab').hidden = !isLab(t); if (t == 'watch') { feed.open(openId); openId = null; } else feed.close(); if (media) media.hidden = t != 'check';
  chips('nav', TABS, t, q => { if (q == 'learn' && tab == 'learn') closeClub(); go(q); }); if (location.hash.slice(1) != t) history.replaceState(null, '', '#' + t); if (!isLab(t)) return; if (t == 'ball' && view.ball == 'strike') s = 7; controls();
  if (!G3) { try { await load3d(); } catch (e) { $('load').textContent = 'The 3D golfer could not load. Check your connection and reopen this page.'; console.error(e); return; } } size(); controls(); if (!is3d()) hit();
}
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS[h] && h != tab) go(h); });
go(TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'learn'); window.__app = {go, openMedia};

/* ---------- installed phone app: offline copy and install help (only in the home-screen version) ---------- */
if (document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  const box = $('phone'), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone; box.hidden = false;
  const files = VIDS.flatMap(([id]) => [`v/${id}.mp4`, `v/${id}-p.jpg`, `v/${id}.jpg`]), line = el('p', {className: 'dim'});
  const have = async () => { const c = await caches.open('golf-media'); let n = 0; for (const f of files) if (await c.match(f)) n++; return n; };
  const b = el('button', {textContent: 'Save all videos for offline (35 MB)', onclick: async () => {
    b.disabled = true; navigator.storage?.persist?.(); const c = await caches.open('golf-media'); let n = 0;
    try { for (const f of files) { if (!(await c.match(f))) { const x = await fetch(f, {cache: 'no-store'}); if (!x.ok) throw 0; await c.put(f, x); } line.textContent = `Saving ${++n} of ${files.length}`; } line.textContent = 'Saved. Everything now works without signal.'; b.hidden = true; }
    catch { line.textContent = 'Stopped: check your connection, then tap again. It carries on where it left off.'; b.disabled = false; } }});
  have().then(n => { if (n == files.length) { b.hidden = true; line.textContent = 'Saved for offline.'; } }).catch(() => {});
box.replaceChildren(el('h2', {textContent: 'On your phone'}), b, line);
  if (!standalone) installer();
}

/* One Install button at the top. Android opens the phone's own install box; iPhone has no such box, so it shows the two taps. */
function installer() {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), droid = /Android/.test(ua), url = location.origin + location.pathname;
  const inside = droid ? /; wv\)/.test(ua) : ios && !/Safari\//.test(ua); // opened inside another app, which cannot install
  const btn = el('button', {className: 'go', textContent: 'Install app'}), how = el('div', {hidden: true, className: 'how'}), bar = $('install');
  const steps = (...k) => { how.replaceChildren(...k); how.hidden = false; };
  const share = () => { const i = el('span', {className: 'ic'}); i.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>'; return i; };
  const copy = el('button', {textContent: 'Copy link', onclick: async () => { try { await navigator.clipboard.writeText(url); copy.textContent = 'Copied'; } catch { copy.textContent = url; } }});
  btn.onclick = async () => {
    if (window.__install) { const q = window.__install; window.__install = null; q.prompt(); const r = await q.userChoice; if (r.outcome == 'accepted') bar.hidden = true; return; }
    if (inside) return steps(el('p', {textContent: `This page is open inside another app. Open it in ${ios ? 'Safari' : 'Chrome'} first, then tap Install app.`}), el('div', {className: 'acts'}, el('a', {className: 'btn', textContent: ios ? 'Open in Safari' : 'Open in Chrome', href: ios ? 'x-safari-' + url : `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`}), copy));
    if (ios) return steps(el('p', {textContent: 'Apple does not let a button do this, so it takes two taps:'}), el('ol', {}, el('li', {}, 'Tap Share ', share(), ' in the browser bar. If you cannot see it, tap ⋯ first.'), el('li', {}, 'Scroll down and tap ', el('b', {textContent: 'Add to Home Screen'}), ', then Add.')));
    steps(el('p', {textContent: droid ? 'If you installed it already, look for the Golf coach icon on your phone. Otherwise tap the ⋮ menu, then Install app.' : 'Open this page on your phone to install it there.'}), copy);
  };
  addEventListener('appinstalled', () => bar.hidden = true);
  bar.replaceChildren(el('div', {}, el('b', {textContent: 'Put it on your phone'}), el('small', {textContent: 'Own icon, full screen, works offline'})), btn, how); bar.hidden = false;
}
