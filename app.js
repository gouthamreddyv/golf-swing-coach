import {fly, SHOT} from './flight.js';
import {makeFeed} from './feed.js';
import {swingPage} from './coach.js';
import {CATS, PAGES, ANS, SEE, search} from './content.js';
import {ASQ} from './asquith.js';
import {CH, MB, vurl} from './chapters.js';
import {drawRange, drawSide, drawFacePath} from './range.js';
const $ = i => document.getElementById(i);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const CLUBS = {driver: 'Driver', fairway: 'Fairway wood', iron: 'Iron', wedge: 'Wedge'};
const CUE = {
  driver: ['Sweep it up', 'Picture the head sweeping up through the ball.', 'var(--or)'],
  fairway: ['Brush the grass', 'Picture the sole skimming the turf past the ball.', 'var(--gr)'],
  iron: ['Ball, then turf', 'Picture the divot starting in front of the ball.', 'var(--bl)'],
  wedge: ['Turn to the target', 'Picture your shirt buttons facing the target.', 'var(--ye)']};
const GROUPS = {home: 'At home', short: 'Chip, pitch, sand', putting: 'Putting', lies: 'Slopes and bad lies', works: 'What really works', today: 'Before you play', range: 'Driving range', miss: 'Fix my miss', grip: 'Grip, glove and tee', clubs: 'Learn the swing', body: 'Body', course: 'Play smarter'};
const VIDS = [ // id, title, line, group. The feed plays them in this order.
  ['truth', 'What really works', 'Five things that hold up, and tips to skip', 'works'],
  ['warmup', 'Warm up before you play', 'Seven moves and why each one matters', 'today'],
  ['range', 'Use the driving range', 'A 50-ball plan, mats, and taking it to the course', 'range'],
  ['drills', 'Range drills', 'One drill for each miss', 'range'],
  ['home', 'Golf at home', 'Grip, posture, turn, slow swings, putting', 'home'],
  ['chip', 'Chip and pitch', 'Setup, which club, how far back', 'short'],
  ['sand', 'Sand and bounce', 'More bounce or less, and out of the sand', 'short'],
  ['putt', 'Putting', 'Setup, stroke, slopes, start line', 'putting'],
  ['lies', 'Different lies', 'Slopes, rough, bare ground, divots', 'lies'],
  ['miss', 'Fix my miss', 'Slice, hook, pull, push, fat, thin, low, high', 'miss'],
  ['grip', 'Grip and glove', 'Knuckles, and what glove wear tells you', 'grip'],
  ['tee', 'Tee height', 'What it changes, club by club', 'grip'],
  ['design', 'How your clubs work', 'Loft, curve, bounce, and how to use them', 'clubs'],
  ['cues', 'One thought per club', 'The only thing to take on the course', 'clubs'],
  ['address', 'Address, through your eyes', 'Lie angle, face aim, ball position', 'clubs'],
  ['motion', 'Body motion', 'Hips and chest: load, return, stack, lead', 'clubs'],
  ['release', 'The release', 'How the hands square and close the face', 'clubs'],
  ['slot', 'The slot', 'Up steeper, down flatter, from behind', 'clubs'],
  ['iron', 'Iron, full swing', 'Every position in slow motion', 'clubs'],
  ['wedge', 'Wedge, full swing', 'Short, controlled, most shaft lean', 'clubs'],
  ['fairway', 'Fairway wood, full swing', 'Off the ground, brushing the grass', 'clubs'],
  ['driver', 'Driver, full swing', 'Wide, level hands, sweeping up', 'clubs'],
  ['compare', 'Impact compared', 'Hands and shaft for three clubs', 'clubs'],
  ['flight', 'Strike and ball flight', 'Where to hit it and why it curves', 'clubs'],
  ['injury', 'What causes golf injuries', 'Back, shoulder, elbows, wrist', 'body'],
  ['speed', 'Hand speed', 'Five exercises and a weekly plan', 'body'],
  ['smart', 'Miss in the right place', 'Where to aim, and why', 'course']];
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
const vrow = id => { const [, t, d] = VIDS.find(v => v[0] == id);
  const w = el('button', {className: 'w', onclick: () => watch(id)}, el('img', {src: `v/${id}.jpg`, alt: '', loading: 'lazy'}), el('span', {}, el('b', {textContent: t}), el('small', {textContent: `${d}${CH[id] ? '. ' + mins(CH[id].n) : ''}`})));
  const k = el('button', {className: 'd', textContent: done[id] ? 'Watched ✓' : 'Mark watched', onclick: () => mark(id, !done[id])}); k.setAttribute('aria-pressed', !!done[id]); return el('div', {}, w, k); };
const mins = n => n < 100 ? `${Math.round(n / 5) * 5} seconds` : `${Math.floor(n / 60)} min ${String(Math.round(n % 60 / 5) * 5).padStart(2, '0')}`;
function vids() { document.querySelectorAll('.vlist').forEach(b => b.replaceChildren(...b.dataset.ids.split(' ').map(vrow))); }
const vlist = ids => { const b = el('div', {className: 'vlist'}); b.dataset.ids = ids.join(' '); b.replaceChildren(...ids.map(vrow)); return b; };
async function mark(id, v) { done = {...done, [id]: v}; store.set('done', done); vids(); if (db) try { await db.doc('progress/main').set({done}); } catch {} }
const feed = makeFeed($('watch'), VIDS, {onWatched: id => mark(id, true), isDone: id => !!done[id]});
let openId = null, openAt = 0;
let fromPage = false, openEnd = 0;
function watch(id, ch) { openId = id; openAt = ch ? (CH[id]?.at[ch] ?? 0) : 0; openEnd = ch != null && CH[id] ? CH[id].at[ch + 1] ?? 0 : 0; if (tab == 'learn') { scrolls[cur || 'home'] = $('learn').scrollTop; fromPage = true; history.pushState({pg: cur}, '', '#watch'); } go('watch'); }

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
use('db').then(d => { if (d) for (const k of Object.keys(CLUBS)) d.doc('notes/' + k).onSnapshot(q => { if (q.exists && document.activeElement?.closest('#club') == null) { mine = {...mine, [k]: {...q.data()}}; if (page == k) renderClub(k); else cards(); } }, () => {}); });
const carry = k => Math.round(fly(SHOT[k]).carry / 5) * 5;
function cards() {
  document.querySelectorAll('.cues').forEach(box => box.replaceChildren(...Object.keys(CUE).map(k => { const c = CUE[k], b = el('button', {onclick: () => openClub(k)}, el('span', {textContent: CLUBS[k]}), el('b', {textContent: c[0]}), el('small', {textContent: mine[k]?.carry ? `My carry: ${mine[k].carry} m` : c[1]})); b.firstChild.style.color = c[2]; return b; })));
}
function openClub(k, scroll = true) {
  if (scroll) return open('club:' + k);
  renderClub(k);
}
function renderClub(k) {
  page = k; club = k; const c = CUE[k], q = INFO[k], ul = (t, a) => el('div', {}, el('h3', {textContent: t}), el('ul', {}, ...a.map(x => el('li', {textContent: x}))));
  const num = el('input', {id: 'myCarry', type: 'number', inputMode: 'numeric', min: 0, max: 350, value: mine[k]?.carry ?? '', placeholder: String(carry(k)), onchange: e => saveMine(k, 'carry', e.target.value)});
  const note = el('textarea', {id: 'myNote', rows: 3, value: mine[k]?.note ?? '', placeholder: 'What your coach told you, what worked today', oninput: e => saveMine(k, 'note', e.target.value)});
  const lab = (t, v, m) => el('button', {textContent: t, onclick: () => { s = 1; lie = aim = 0; if (v) view[m] = v; go(m); if (v == 'strike') { s = 7; } }});
  const h = el('h1', {textContent: c[0]}); h.style.color = c[2];
  $('club').replaceChildren(back(), el('p', {textContent: CLUBS[k], className: 'k'}), h, el('p', {textContent: c[1]}),
    el('div', {className: 'acts'}, el('button', {className: 'go', textContent: 'Watch the swing', onclick: () => watch(q.vid)}), lab('Move it in 3D', 'face', 'swing')),
    ul('Set up', q.set), lab('See it through your eyes', 'eyes', 'setup'), ul('Swing', q.move),
    el('div', {}, el('h3', {textContent: 'Where to hit it'}), el('p', {textContent: STRIKE[k]})), lab('See the strike', 'strike', 'ball'),
    el('div', {className: 'miss'}, el('h3', {textContent: 'Common miss'}), el('p', {}, el('b', {textContent: q.miss})), el('p', {textContent: q.why}), el('p', {}, el('b', {textContent: 'Fix: '}), q.fix)), lab('See the ball flight', 'flight', 'ball'),
    el('div', {}, el('h3', {textContent: 'My numbers and notes'}), el('label', {className: 'my'}, el('span', {textContent: 'My carry (metres)'}), num), el('p', {className: 'dim', textContent: `A typical club golfer carries about ${carry(k)} m.`}), el('label', {className: 'my col'}, el('span', {textContent: 'My notes'}), note)));
}

/* ---------- pages: every category, answer and course hole opens in the same place ---------- */
const go2 = (t, fn, c = '') => el('button', {textContent: t, onclick: fn, className: c});
const back = () => go2('‹ Back', () => history.state?.pg ? history.back() : show(null), 'bk');
const list = (tag, a) => el(tag, {}, ...a.map(x => el('li', {textContent: x})));
const play$ = (t, id, ch) => go2(t, () => watch(id, ch), 'go');
let cur = null; const scrolls = {};
function open(id) { scrolls[cur || 'home'] = $('learn').scrollTop; history.pushState({pg: id}, '', '#learn'); if (tab != 'learn') go('learn'); show(id); $('learn').scrollTop = 0; }
addEventListener('popstate', e => { const id = e.state?.pg || null; if (tab != 'learn') go('learn'); show(id); $('learn').scrollTop = scrolls[id || 'home'] || 0; });
function show(id) {
  setTimeout(() => { const h = $('club').querySelector('h1'); document.title = (id && h ? h.textContent + ' | ' : '') + 'Golf swing coach'; if (id && h) { h.tabIndex = -1; h.focus({preventScroll: true}); } });
  cur = id; page = null; $('home').hidden = !!id; $('club').hidden = !id; if (!id) { cards(); vids(); return; }
  const [k, x] = id.split(':'); if (k == 'club') renderClub(x); else if (k == 'a') answer(x); else if (k == 'hole') hole(+x); else if (k == 'asquith') asquith(); else if (k == 'videos') allVideos(); else if (k == 'clubs') clubsPage(); else if (k == 'all') allAnswers(); else if (k == 'check') $('club').replaceChildren(back(), ...title('Check my swing', 'Finds the one thing to fix first.'), swingPage({el, open, watch, ANS, openMedia, go})); else category(k);
}
const title = (t, d) => [el('h1', {textContent: t}), ...(d ? [el('p', {className: 'dim', textContent: d})] : [])];
const aCard = id => { const e = ANS[id]; return go2('', () => open(e.g == 'asquith' ? 'asquith' : 'a:' + id), 'card'); };
const ansCard = id => { const e = ANS[id], b = aCard(id); b.append(el('b', {textContent: e.t}), el('small', {textContent: e.a})); return b; };
function category(id) {
  const q = PAGES[id], out = [back(), ...title(q.t, q.d)];
  if (q.list) out.push(el('div', {className: 'grid'}, ...q.list.map(a => { const b = aCard(a); b.append(el('b', {textContent: ANS[a].t.replace('Glove: ', 'Glove ')})); return b; })));
  for (const c of q.s) {
    const box = el('section', {}, el('h2', {textContent: c.h})); if (c.p) c.p.forEach(t => box.append(el('p', {textContent: t}))); if (c.ol) box.append(list('ol', c.ol)); if (c.ul) box.append(list('ul', c.ul));
    if (c.table) box.append(c.tick ? ticks(c) : el('div', {className: 'tab'}, ...c.table.map(([a, b, v, ch]) => el('button', {onclick: () => watch(v, ch)}, el('span', {textContent: a}), el('b', {textContent: b})))));
    if (c.steps) box.append(...c.steps.map(([t, doit, why, v, ch], i) => el('div', {className: 'cause y'}, el('b', {textContent: `${i + 1}. ${t}`}), el('p', {textContent: doit}), el('p', {className: 'dim', textContent: why}), el('div', {className: 'acts'}, go2('Watch', () => watch(v, ch))))));
    if (c.myth) box.append(...c.myth.map(([t, x]) => el('div', {className: 'cause'}, el('b', {className: 'no', textContent: t}), el('p', {textContent: x}))));
    if (c.ext) box.append(...c.ext.map(([t, x, href]) => el('a', {className: 'card', href, target: '_blank', rel: 'noopener'}, el('b', {textContent: t}), el('small', {textContent: x}))));
    if (c.guide) box.append(go2('', () => open('asquith'), 'card')), box.lastChild.append(el('b', {textContent: 'Asquith Golf Club'}), el('small', {textContent: '18 holes, par 70. Trouble, plan and better miss for each hole.'}));
    const acts = el('div', {className: 'acts'}); if (c.go) acts.append(play$(...c.go)); if (c.to) acts.append(go2(c.to[0], () => open(c.to[1]))); if (acts.children.length) box.append(acts); out.push(box);
  }
  out.push(el('section', {}, el('h2', {textContent: 'Videos'}), vlist(q.v))); $('club').replaceChildren(...out);
}
function ticks(c) { // a session you can tick off; it clears itself the next day
  const day = new Date().toDateString(); let st = store.get('tick-' + c.tick, {}); if (st.day != day) st = {day, on: {}};
  return el('div', {className: 'tab'}, ...c.table.map(([a, b], i) => { const x = el('button', {onclick: () => { st.on[i] = !st.on[i]; store.set('tick-' + c.tick, st); x.setAttribute('aria-pressed', !!st.on[i]); m.textContent = st.on[i] ? '✓' : ''; }}), m = el('i', {textContent: st.on[i] ? '✓' : ''}); x.className = 'tk'; x.setAttribute('aria-pressed', !!st.on[i]); x.append(m, el('span', {textContent: a}), el('b', {textContent: b})); return x; }));
}
function ansBody(id) {
  const e = ANS[id], acts = el('div', {className: 'acts'}), k = [el('p', {textContent: e.a}), ...(e.pic ? [el('p', {className: 'pic'}, el('i', {textContent: 'Picture it'}), e.pic)] : [])]; if (e.c) k.push(acts, causes(id)); if (e.now) k.push(el('h3', {textContent: e.g == 'miss' ? 'Try now' : 'Do this'}), list('ul', e.now)); if (e.fix) k.push(el('h3', {textContent: 'At the range'}), list('ul', e.fix));
  if (e.ask) k.push(el('h3', {textContent: 'Ask yourself'}), el('p', {textContent: e.ask}));
  if (e.pain) k.push(el('p', {className: 'dim', textContent: SEE}));
  if (e.club) acts.append(go2(`Open ${CLUBS[e.club].toLowerCase()} page`, () => open('club:' + e.club))); if (e.v) acts.prepend(play$('Watch this part', ...e.v)); if (e.v2) acts.append(go2(e.v2[0], () => watch(e.v2[1], e.v2[2]))); if (e.g == 'asquith') acts.append(go2('Open the course guide', () => open('asquith'), 'go')); if (!e.c) k.push(acts); return k;
}
// possible causes, tested one at a time; results stay on this phone
let tried = store.get('tried', {});
function causes(id) {
  let full = false; const box = el('div', {className: 'causes'}), draw = () => {
    const T = tried[id] || {}, all = ANS[id].c.map((c, i) => [c, i]), next = all.find(([, i]) => !T[i])?.[1], good = all.some(([, i]) => T[i] == 'y');
    const card = ([[why, check, fix], i]) => { const st = T[i], set = v => { tried = {...tried, [id]: {...T, [i]: st == v ? '' : v}}; store.set('tried', tried); draw(); };
      const b = (t, v) => { const x = go2(t, () => set(v)); x.setAttribute('aria-pressed', st == v); return x; };
      return el('div', {className: 'cause ' + (st || '')}, el('b', {textContent: why}), el('p', {}, el('i', {textContent: 'Check  '}), check), el('p', {}, el('i', {textContent: 'Try  '}), fix), el('div', {className: 'acts'}, b('Helped', 'y'), b(st ? 'No change' : 'No, next', 'n'))); };
    const n = all.length, open1 = next == null ? [] : [card(all[next])], rest = all.filter(([, i]) => i != next).sort((x, y) => ({y: 0, n: 2}[T[x[1]]] ?? 1) - ({y: 0, n: 2}[T[y[1]]] ?? 1));
    const more = go2(full ? 'Show one at a time' : `See all ${n} causes`, () => { full = !full; draw(); }), won = all.filter(([, i]) => T[i] == 'y');
    box.replaceChildren(el('h3', {textContent: next == null ? 'You have tried them all' : `Check this first`}), ...(next == null ? [el('p', {className: 'dim', textContent: good ? 'Something helped. Keep doing it.' : ANS[id].pain ? 'None of these changed it, so it may not be golf. Rest it and get it looked at.' : 'None of these changed it. Film your swing, or ask your coach to look.'})] : []), ...open1, ...(full || next == null ? rest.map(card) : won.map(card)), more);
  }; draw(); return box;
}
function answer(id) { const e = ANS[id]; $('club').replaceChildren(back(), ...title(e.t), ...ansBody(id), ...(e.g == 'check' ? [go2('Check my swing', () => open('check'))] : []), ...(PAGES[e.g] ? [go2(`More in ${PAGES[e.g].t}`, () => open(e.g))] : [])); }
function clubsPage() { const c = el('div', {className: 'cues'}); $('club').replaceChildren(back(), ...title('Learn the swing', 'Tap a club for everything you need.'), c, el('section', {}, el('h2', {textContent: 'Videos'}), vlist(VIDS.filter(v => v[3] == 'clubs').map(v => v[0]))),
  el('section', {}, el('h2', {textContent: 'Ten minutes, three times a week'}), list('ol', ['Watch one video twice. First follow the hands, then the clubface.', 'Copy it with ten very slow swings, no ball, in front of a mirror or window.', 'Film two swings: one from the front, one from behind your hands, phone at waist height.', 'Compare them in Check me. Fix one thing only, for the whole week.']))); cards(); }
function allAnswers() { const T = {...Object.fromEntries(CATS.map(c => [c[0], c[1]])), clubs: 'Learn the swing'}; $('club').replaceChildren(back(), ...title('All answers'), ...Object.entries(T).map(([g, t]) => [t, Object.keys(ANS).filter(a => ANS[a].g == g)]).filter(q => q[1].length).map(([t, ids]) => el('section', {}, el('h2', {textContent: t}), el('div', {className: 'grid'}, ...ids.map(a => { const b = aCard(a); b.append(el('b', {textContent: ANS[a].t})); return b; }))))); }
function allVideos() { $('club').replaceChildren(back(), ...title(`All ${VIDS.length} videos`), ...Object.entries(GROUPS).map(([g, t]) => el('section', {}, el('h2', {textContent: t}), vlist(VIDS.filter(v => v[3] == g).map(v => v[0]))))); }

/* ---------- course guide ---------- */
let tee = store.get('tee', 'm'), scores = store.get('asq', {});
function asquith() {
  const pick = el('div', {className: 'acts'}, ...[['m', 'Blue tees'], ['w', 'White tees']].map(([k, t]) => { const b = go2(t, () => { tee = k; store.set('tee', k); asquith(); }); b.setAttribute('aria-pressed', tee == k); return b; }));
  const tot = ASQ.reduce((a, h) => a + h[tee], 0), n = Object.values(scores).filter(Boolean).length, over = ASQ.reduce((a, h, i) => a + (scores[i] ? scores[i] - h.p : 0), 0);
  $('club').replaceChildren(back(), ...title('Asquith Golf Club', `Par 70, ${tot} m. Tree-lined and not long, so straight beats far.`), pick,
    el('section', {}, el('h2', {textContent: 'How to score here'}), list('ul', ['Six par 3s: these decide your score. Middle of the green, one more club.', 'Water matters on 3, 4, 5, 6, 7, 11, 13 and 15.', 'Drivable-looking holes, 2 and 11: position first, not power.', 'Give yourself a bogey on 4, 7, 11 and 18, the four hardest. Take the pars elsewhere.', 'Sand is mostly short of the greens. Being short is the common mistake.'])),
    el('section', {}, el('h2', {textContent: 'Hole by hole'}), el('div', {className: 'holes'}, ...ASQ.map((h, i) => { const b = go2('', () => open('hole:' + i)); b.innerHTML = `<b>${i + 1}</b><span>Par ${h.p}</span><small>${h[tee]} m</small>`; if (scores[i]) b.append(el('i', {textContent: scores[i]})); return b; }))),
    ...(n ? [el('p', {textContent: `Your round: ${n} holes, ${over > 0 ? over + ' over par' : over < 0 ? -over + ' under par' : 'level par'}.`}), go2('Clear scores', () => { scores = {}; store.set('asq', scores); asquith(); })] : []),
    el('p', {className: 'dim', textContent: 'Distances are from the published scorecard. Bunkers, ponds and hole shapes come from OpenStreetMap, © OpenStreetMap contributors, and may be out of date. Slopes and trees are not shown. Trust what you see on the day.'}));
}
function hole(i) {
  const h = ASQ[i], L = h.l, y1 = L.at(-1)[1], all = [...L, ...h.b, ...h.a.flat()], x0 = Math.min(-45, ...all.map(q => q[0] - 15)), x1 = Math.max(45, ...all.map(q => q[0] + 15)), top = y1 - 34, H = 34 - y1 + 26, W = Math.max(x1 - x0, H * .62), X = (x0 + x1) / 2 - W / 2;
  const pts = a => a.map(q => q.join()).join(' '), left = (a, b, c) => 0, bend = L.length > 2;
  const len = L.slice(1).reduce((a, q, j) => a + Math.hypot(q[0] - L[j][0], q[1] - L[j][1]), 0), marks = []; if (h.p > 3) for (const m of [100, 150, 200]) { let r = m; for (let j = L.length - 1; j > 0; j--) { const d = Math.hypot(L[j][0] - L[j - 1][0], L[j][1] - L[j - 1][1]); if (r <= d) { marks.push([L[j][0] + (L[j - 1][0] - L[j][0]) * r / d, L[j][1] + (L[j - 1][1] - L[j][1]) * r / d, m]); break; } r -= d; } }
  const f = H / 30, map = el('div', {className: 'map'});
  map.innerHTML = `<svg viewBox="${X} ${top} ${W} ${H}" role="img" aria-label="Map of hole ${i + 1}"><rect x="${X}" y="${top}" width="${W}" height="${H}" fill="#1f4a38"/><polyline points="${pts(L)}" fill="none" stroke="#3f8a5c" stroke-width="${h.p == 3 ? 16 : 34}" stroke-linecap="round" stroke-linejoin="round"/>${h.a.map(a => `<polygon points="${pts(a)}" fill="#3a8fd8"/>`).join('')}<circle cx="${L.at(-1)[0]}" cy="${y1}" r="13" fill="#7fdc9b"/>${h.b.map(q => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="6.5" ry="5" fill="#f0dca6"/>`).join('')}<polyline points="${pts(L)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${f * .1}" stroke-dasharray="${f * .35} ${f * .35}"/>${marks.map(m => `<circle cx="${m[0]}" cy="${m[1]}" r="${f * .22}" fill="#fff"/><text x="${m[0] + f * .5}" y="${m[1] + f * .3}" font-size="${f * .9}" fill="#fff" font-weight="700" font-family="Inter,sans-serif">${m[2]}</text>`).join('')}<path d="M${L.at(-1)[0]} ${y1}v${-f * 1.6}l${f * .9} ${f * .4}l${-f * .9} ${f * .4}" fill="#ff5d5d" stroke="#fff" stroke-width="${f * .1}"/><rect x="${-f * .4}" y="${-f * .3}" width="${f * .8}" height="${f * .6}" rx="${f * .1}" fill="#fff"/></svg>`;
  const usual = store.get('usual', ''), row$ = (t, x, c = '') => el('div', {className: 'hr ' + c}, el('b', {textContent: t}), el('p', {textContent: x}));
  const note = el('textarea', {rows: 2, ariaLabel: 'My note for this hole', placeholder: 'My note: club I hit, where I ended up', value: store.get('asqn', {})[i] || '', oninput: e => { const n = store.get('asqn', {}); n[i] = e.target.value; store.set('asqn', n); }});
  const sv = el('b', {className: 'sv'}), setS = v => { scores = {...scores, [i]: v}; store.set('asq', scores); sv.textContent = v || '–'; }; sv.textContent = scores[i] || '–'; sv.setAttribute('aria-live', 'polite');
  const sb = (t, l, fn) => { const b = go2(t, fn); b.ariaLabel = l; return b; }, sc = el('div', {className: 'acts sc'}, el('span', {textContent: 'My score'}), sb('−', 'One less', () => setS(Math.max(1, (scores[i] || h.p + 1) - 1))), sv, sb('+', 'One more', () => setS(scores[i] ? Math.min(20, scores[i] + 1) : h.p)));
  const club$ = clubFor(h), nav = el('div', {className: 'acts'}, ...(i ? [go2(`‹ Hole ${i}`, () => swap(i - 1))] : []), ...(i < 17 ? [go2(`Hole ${i + 2} ›`, () => swap(i + 1), 'go')] : []));
  $('club').replaceChildren(back(), el('h1', {textContent: `Hole ${i + 1}`}), el('p', {className: 'dim', textContent: `Par ${h.p}. ${h[tee]} m. Index ${h.si}, where 1 is hardest.`}), el('p', {textContent: h.n[0]}), row$('Plan', h.n[2]), row$('Better miss', h.n[3], 'ok'), row$('Trouble', h.n[1]), map, el('p', {className: 'dim key', textContent: 'White dots: metres left to the green. Yellow: sand. Blue: water. The tee may be further back than drawn.'}), ...(club$ ? [row$('With your numbers', club$)] : []), sc, note, nav);
}
const swap = i => { history.replaceState({pg: 'hole:' + i}, '', '#learn'); show('hole:' + i); $('learn').scrollTop = 0; };
function clubFor(h) { // uses the carry distances typed in on the club pages
  const have = Object.keys(CLUBS).filter(k => mine[k]?.carry > 0).map(k => [k, +mine[k].carry]).sort((a, b) => b[1] - a[1]); if (!have.length) return ''; const d = h[tee];
  if (h.p == 3) { const c = have.filter(q => q[1] >= d - 5).pop(); if (c && c[1] > d + 20) return `None of your saved clubs fits ${d} m. Pick the one that carries to the middle of the green.`; return c ? `Your ${CLUBS[c[0]].toLowerCase()} carries ${c[1]} m. The card says ${d} m.` : `Your longest carry is ${have[0][1]} m and this is ${d} m. Play for the front, chip on.`; }
  const name = CLUBS[have[0][0]].toLowerCase(), carry = have[0][1], rest = d - carry; if (rest <= 0) return ''; const r5 = Math.round(rest / 5) * 5, L = h.l, seg = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  let left = rest, spot = L[0], turn = 0; for (let j = L.length - 1; j > 0; j--) { const D = seg(L[j], L[j - 1]); if (left <= D) { spot = [L[j][0] + (L[j - 1][0] - L[j][0]) * left / D, L[j][1] + (L[j - 1][1] - L[j][1]) * left / D]; break; } left -= D; } // where it lands, measured back from the green
  if (L.length > 2) { let b = 0; for (let j = L.length - 1; j > 1; j--) { b += seg(L[j], L[j - 1]); const u = [L[j][0] - L[j - 1][0], L[j][1] - L[j - 1][1]], v = [L[j - 1][0] - L[j - 2][0], L[j - 1][1] - L[j - 2][1]], bendA = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) * 57.3; if (bendA > 18) turn = Math.max(turn, b); } }
  const close = q => Math.hypot(q[0] - spot[0], q[1] - spot[1]) < 24, wet = h.a.some(z => z.some(close)), sand = h.b.some(close), past = turn > rest + 12;
  const warn = [past ? `the hole bends about ${Math.round((d - turn) / 5) * 5} m from the tee` : '', wet ? 'water is close to where it lands' : '', sand ? 'sand is close to where it lands' : ''].filter(Boolean);
  return warn.length ? `A good ${name} leaves about ${r5} m, but ${warn.join(' and ')}. Think about a shorter club, and go with the plan above.` : `A good ${name} leaves about ${r5} m. The plan above comes first.`;
}

/* ---------- home: search box and categories ---------- */
const PAIN = PAGES.body.list, box = $('q'), res = $('res');
function find() {
  const q = box.value.trim(); $('qx').hidden = !q; $('hub').hidden = !!q; res.hidden = !q; if (!q) return res.replaceChildren();
  const r = search(q), hn = /\b(?:hole\s*)?(\d{1,2})(?:st|nd|rd|th)?\b/.exec(q), k = [];
  if (/asquith/i.test(q) && hn && +hn[1] >= 1 && +hn[1] <= 18) k.push(go2('', () => open('hole:' + (hn[1] - 1)), 'card')), k[0].append(el('b', {textContent: `Asquith, hole ${+hn[1]}`}), el('small', {textContent: ASQ[hn[1] - 1].n[2]}));
  if (r[0]?.id == 'bodymap') k.push(el('h2', {textContent: 'Where does it hurt?'}), el('div', {className: 'grid'}, ...PAIN.map(a => { const b = aCard(a); b.append(el('b', {textContent: ANS[a].t})); return b; })));
  else if (r.length) { k.push(el('div', {className: 'best'}, el('h2', {textContent: ANS[r[0].id].t}), ...ansBody(r[0].id))); if (r.length > 1) k.push(el('h3', {textContent: 'Or did you mean'}), ...r.slice(1).map(x => ansCard(x.id))); }
  else if (!k.length && q.length > 2) k.push(el('p', {textContent: 'I do not have an answer for that yet. Try what the ball does, or where it hurts. For example: "goes right", "hits the ground first", "sore elbow".'}), go2('See all misses', () => open('miss')));
  if (askT && q.length > 5) k.push(claudeBox(q)); res.replaceChildren(...k);
}
let askT = null; use('sample').then(a => { askT = a; if (a && box.value) find(); });
function claudeBox(q) {
  const out = el('div', {className: 'best', hidden: true, style: 'white-space:pre-wrap'}), b = go2('Ask Claude about this', async () => { b.disabled = true; out.hidden = false; out.textContent = 'Thinking…';
    try { const r = await askT([{role: 'user', content: `You are a careful golf coach inside a lesson app. A right-handed club golfer typed: "${q}". Answer in plain text under 90 words: two or three things that might be causing it, how to check each, and one change to try first. If it is about pain, stick to golf causes and changes, do not diagnose, and say to stop if it is sharp, numb or getting worse. If it is not about golf, say so kindly.`}], {onText: z => out.textContent = z.text}); out.textContent = r.text; } catch { out.textContent = 'That did not go through. Try again in a minute.'; } b.disabled = false; });
  return el('div', {}, b, out);
}
box.oninput = find; $('qx').onclick = () => { box.value = ''; find(); box.focus(); }; $('qf').onsubmit = e => { e.preventDefault(); box.blur(); };
$('eg').replaceChildren(...['Keeps going right', 'Hitting the ground first', 'Going wrong right now', 'New to golf', 'Lower back is sore'].map(t => go2(t, () => { box.value = t; find(); $('learn').scrollTop = 0; })));
$('cats').replaceChildren(...CATS.map(([id, t, d, c, v]) => { const b = go2('', () => open(id), 'cat'); b.style.setProperty('--c', c); b.dataset.c = id; b.append(el('img', {src: `v/${v}.jpg`, alt: ''}), el('span', {}, el('b', {textContent: t}), el('small', {textContent: d}))); return b; }));
$('allv').textContent = `All ${VIDS.length} videos`; $('allv').onclick = () => open('videos'); $('allv').after(el('button', {className: 'wide', style: 'margin-top:8px', textContent: `All ${Object.keys(ANS).length} answers`, onclick: () => open('all')}));
cards();

/* ---------- 3D stage ---------- */
async function load3d() {
  if (G3) return; const [S, O] = await Promise.all([import('./scene.js'), import('three/addons/controls/OrbitControls.js')]); const {THREE, makeWorld} = S;
  const r = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  $('v').prepend(r.domElement); const w = makeWorld(Object.keys(CLUBS), {shadow: 1024}), cam = new THREE.PerspectiveCamera(30, 1, .03, 40), oc = new O.OrbitControls(cam, r.domElement);
  oc.enablePan = false; oc.minDistance = .2; oc.maxDistance = 10; oc.addEventListener('change', () => dirty = true);
  G3 = {...S, r, w, cam, oc, bg: w.sc.background}; $('load').remove(); new ResizeObserver(() => { size(); }).observe($('v')); size();
  let t0 = 0; r.setAnimationLoop(t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; if (!isLab()) return;
    if (play && !hold) { s = Math.min(10, s + dt * (s > 5.8 && s < 7.8 ? .15 : .38) * pace); const q = $('sl'); if (q) q.value = s; draw(); if (s >= 10) { play = 0; controls(); } }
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
    if (tab == 'swing') { $('n').textContent = t[1]; F.textContent = sq ? 'Face square' : s < 7 ? 'Face turned with your swing. That is normal' : 'Face turning over. That is normal'; F.className = 'ok'; $('t').textContent = t[2];
      if (play && voice && voiceOn && t[1] != lastTx) { hold = true; say(`${t[1]}. ${t[2]}`).finally(() => hold = false); } lastTx = t[1]; }
    else { $('n').textContent = media ? '' : 'Compare your swing'; F.textContent = ''; $('t').textContent = media ? `Model: ${t[1]}. Drag and pinch the model until it sits over you.` : 'Open a video or photo of your swing. It stays on your phone unless you ask Claude about a frame.'; }
  } else if (view.ball == 'strike') { $('n').textContent = CLUBS[club]; F.textContent = CUE[club][0]; F.className = 'ok'; $('t').textContent = STRIKE[club]; }
}
let voiceOn = false, pace = 1;

/* ---------- ball flight ---------- */
// your saved carry changes the ball speed until a straight shot carries that far
const myShots = {}; function myShot(k) { const c = +mine[k]?.carry; if (!(c > 30 && c < 340)) return SHOT[k]; if (myShots[k]?.c == c) return myShots[k].s; const sp = Object.keys(SHOT[k]).find(q => /^(v|speed|ball|bs|v0)$/.test(q)); if (!sp) return SHOT[k]; let lo = .3, hi = 1.8; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; fly({...SHOT[k], [sp]: SHOT[k][sp] * m}).carry < c ? lo = m : hi = m; } return (myShots[k] = {c, s: {...SHOT[k], [sp]: SHOT[k][sp] * lo}}).s; }
function flight() {
  const c = $('c2'), v = $('v'), d = Math.min(2, devicePixelRatio), W = v.clientWidth * d, H = v.clientHeight * d; if (c.width != W || c.height != H) { c.width = W; c.height = H; }
  const x = c.getContext('2d'), k = W / 1080 * (W > H ? .8 : 1.7), f = fly(myShot(club), face, path), h1 = H * .66, u = anim || 1;
  const st = f.startZ / f.carry * 57.3, gap = face - path, bend = Math.abs(gap) < .5 ? 0 : gap, name = !bend ? (Math.abs(st) < .8 ? 'Straight' : st > 0 ? 'Push' : 'Pull') : Math.abs(gap) > 4.4 ? (gap > 0 ? 'Slice' : 'Hook') : gap > 0 ? 'Fade' : 'Draw';
  drawRange(x, [0, 0, W, h1], [{f, col: '#ff8a2a'}], u, {k}); drawFacePath(x, [0, h1 + 4, W * .42, H - h1 - 4], face, path, k * .6); drawSide(x, [W * .42 + 4, h1 + 4, W * .58, H - h1 - 4], [{f, col: '#ff8a2a'}], u, k * .7);
  $('n').textContent = name; $('f').className = name == 'Straight' ? 'ok' : ''; $('f').textContent = `About ${Math.round(f.carry / 5) * 5} m carry${Math.abs(f.side) > 2 ? `, lands ${Math.round(Math.abs(f.side))} m ${f.side > 0 ? 'right' : 'left'}` : ''}`;
  $('t').textContent = `It starts ${Math.abs(st) < .6 ? 'at the target' : (Math.abs(st) < 2 ? 'slightly ' : '') + (st > 0 ? 'right' : 'left')}, mostly where the face points${bend ? `, then bends ${bend > 0 ? 'right' : 'left'} because the face is ${bend > 0 ? 'open' : 'closed'} to your swing path.` : ', and flies straight because face and path match.'}`;
}

/* ---------- controls ---------- */
const VIEWS = {setup: {eyes: 'Your eyes', close: 'Close-up', lie: 'Behind the ball', front: 'Ball position', above: 'From above'}, swing: {face: 'Front', dtl: 'Behind the hands', hands: 'Hands', head: 'Clubface', eye: 'Your eyes', body: 'Body'}, ball: {flight: 'Ball flight', strike: 'Where to hit it'}, check: {face: 'Filmed from front', dtl: 'Filmed from behind'}};
const chips = (id, o, cur, fn) => $(id).replaceChildren(...Object.entries(o).map(([k, t]) => { const b = el('button', {textContent: t, onclick: () => fn(k)}); b.setAttribute('aria-pressed', k == cur); return b; }));
const slider = (t, min, max, step, val, fn, id) => { const i = el('input', {type: 'range', min, max, step, value: val, oninput: e => fn(+e.target.value)}); if (id) i.id = id; return el('label', {className: 's'}, el('span', {textContent: t}), i); };
const btn = (t, fn, c = '') => el('button', {textContent: t, onclick: fn, className: c});
const listen = () => voice ? [btn('Listen', () => say(`${$('n').textContent}. ${$('f').textContent}. ${$('t').textContent}`))] : [];
const row = (...k) => el('div', {className: 'row'}, ...k);
const DRAW = {driver: 2.5, fairway: 2.5, iron: 1.5, wedge: .5}; // face that brings a draw back to the target
function controls() {
  chips('clubs', CLUBS, club, k => { club = k; controls(); setView(); if (!is3d()) hit(); }); chips('views', VIEWS[tab], view[tab], k => { view[tab] = k; if (k == 'strike') s = 7; controls(); setView(); hints(); if (!is3d()) hit(); });
  const C = $('ctl'); let k = [];
  if (tab == 'setup') k = [slider('Hand height', -12, 12, .5, -lie, v => { lie = -v; draw(); }), slider('Face aim', -14, 14, .5, aim, v => { aim = v; draw(); }), row(btn('Set it right', () => { lie = aim = 0; controls(); draw(); }, 'go'), ...listen())];
  if (tab == 'swing') { const i = el('input', {type: 'range', id: 'sl', min: 1, max: 10, step: .002, value: s, ariaLabel: 'Swing position', oninput: e => { if (play) { play = 0; hold = false; voice?.stop?.(); pb.textContent = 'Play'; } s = +e.target.value; draw(); }});
    const pb = btn(play ? 'Pause' : 'Play', () => { play = play ? 0 : 1; if (play && s > 9.98) s = 1; if (!play) { hold = false; voice?.stop?.(); } lastTx = ''; controls(); }, 'go'); const vb = btn('Voice', () => { voiceOn = !voiceOn; controls(); }); vb.setAttribute('aria-pressed', voiceOn);
    const sp = [[.5, 'Slower'], [1, 'Slow'], [3, 'Faster']].map(([v, t]) => { const b = btn(t, () => { pace = v; controls(); }); b.setAttribute('aria-pressed', pace == v); return b; });
    k = [i, row(pb, ...sp, ...(voice ? [vb] : [])), row( ...[['Top', 4], ['Slot', 5], ['Shaft level', 6], ['Impact', 7], ['Release', 7.6]].map(([t, q]) => btn(t, () => { play = 0; s = q; controls(); draw(); })))]; }
  if (tab == 'ball') k = view.ball == 'strike' ? [slider('Move the club', 6.5, 7.3, .002, s, v => { s = v; draw(); }), row(btn('Impact', () => { s = 7; controls(); draw(); }, 'go'), ...listen())]
    : [slider('Clubface', -8, 8, .5, face, v => { face = v; anim = 0; flight(); }), slider('Swing path', -8, 8, .5, path, v => { path = v; anim = 0; flight(); }), row(btn('Hit it', hit, 'go'), ...[['Straight', 0, 0], ['Slice', 0, -6], ['Hook', 0, 6], ['Draw', DRAW[club], 4], ['Fade', -DRAW[club], -4]].map(([t, a, b]) => btn(t, () => { face = a; path = b; controls(); hit(); })), ...listen())];
  if (tab == 'check') k = checkControls();
  C.replaceChildren(...k); if (G3) { G3.r.domElement.hidden = !is3d(); } $('c2').hidden = is3d();
}
function hit() { anim = .001; if (matchMedia('(prefers-reduced-motion:reduce)').matches) anim = 1; flight(); }

/* ---------- check me ---------- */
function openMedia(file) {
  if (!file) return; if (media) { URL.revokeObjectURL(media.src); media.remove(); } const vid = file.type.startsWith('video'); media = el(vid ? 'video' : 'img', {src: URL.createObjectURL(file)});
  if (vid) { media.muted = true; media.playsInline = true; media.setAttribute('playsinline', ''); media.preload = 'auto'; media.onloadedmetadata = () => { controls(); media.currentTime = .01; }; } else media.alt = 'Your swing photo';
  $('v').prepend(media); Object.assign(ghost, {x: 0, y: 0, k: 1}); s = 1; controls(); draw(); hints();
}
const log = el('div', {id: 'log'}); let logs = [];
use('db').then(d => d?.collection('checks').orderBy('at', 'desc').limit(10).onSnapshot(q => { logs = q.docs.map(x => x.data()); log.replaceChildren(...(logs.length ? [el('b', {textContent: 'Your past checks'})] : []), ...logs.map(x => el('p', {textContent: `${new Date(x.at).toLocaleDateString()}  ${x.what}\n${x.text}`}))); }, () => {}));
function checkControls() {
  const inp = el('input', {type: 'file', accept: 'video/*,image/*', hidden: true, onchange: e => openMedia(e.target.files[0])}), pick = btn(media ? 'Change video' : 'Open video or photo', () => inp.click(), media ? '' : 'go'), k = [];
  if (media) {
    if (media.tagName == 'VIDEO') { const D = media.duration || 1, i = slider('Your video', 0, D, .001, media.currentTime || 0, v => media.currentTime = v); const step = n => { media.currentTime = Math.max(0, Math.min(D, media.currentTime + n / 30)); i.lastChild.value = media.currentTime; }; k.push(i, row(btn('Back a frame', () => step(-1)), btn('Next frame', () => step(1)))); }
    k.push(slider('Model position', 1, 10, .002, s, v => { s = v; draw(); }), slider('Model strength', 0, 1, .01, ghost.o, v => { ghost.o = v; draw(); }), row(...[['Address', 1], ['Top', 4], ['Slot', 5], ['Shaft level', 6], ['Impact', 7]].map(([t, q]) => btn(t, () => { s = q; controls(); draw(); })), btn('Mirror', () => { ghost.flip *= -1; draw(); })));
  } else k.push(el('p', {textContent: 'Film with the phone at waist height, about four steps away. From the front: face your chest. From behind: stand in line with your hands, looking at the target. Slow motion works best.', style: 'color:var(--dim)'}));
  if (!window.claude?.use) k.push(row(btn('Find my main fault', () => open('check')))); k.push( row(...(media && ask ? [btn('Ask Claude about this frame', askClaude, 'go')] : []), pick), inp); if (ans) k.push(ansEl); k.push(log); return k;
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

/* ---------- picture hints: shown until the first touch, then remembered ---------- */
const hand = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11V4.8a1.6 1.6 0 0 1 3.2 0V10m0 0a1.5 1.5 0 0 1 3 0v1m0-.4a1.5 1.5 0 0 1 3 0v4.6A5.8 5.8 0 0 1 12.400 21c-2.300 0-3.500-1-4.700-2.900L5.200 14a1.500 1.500 0 0 1 2.500-1.600L9 14"/></svg>', pinch = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 10l7-7m0 0h-5m5 0v5M10 14l-7 7m0 0h5m-5 0v-5"/></svg>';
const HINTS = {watch: [['up', hand, 'Swipe up for next'], ['tap', hand, 'Tap to pause']], model: [['side', hand, 'Drag to turn'], ['pin', pinch, 'Pinch to zoom']], check: [['side', hand, 'Drag the model'], ['pin', pinch, 'Pinch to fit you']]};
function hint(kind, host, force) {
  document.querySelectorAll('.hint').forEach(x => x.remove()); if (!kind || (!force && store.get('hint', {})[kind])) return;
  const h = el('div', {className: 'hint'}, ...HINTS[kind].map(([c, i, t]) => { const d = el('div', {className: c}); d.innerHTML = i; d.append(el('span', {textContent: t})); return d; })); host.append(h);
  const off = () => { host.removeEventListener('pointerdown', off, true); store.set('hint', {...store.get('hint', {}), [kind]: 1}); h.style.opacity = 0; setTimeout(() => h.remove(), 300); }; host.addEventListener('pointerdown', off, true); setTimeout(off, force ? 5000 : 3500);
}
const hintKind = () => tab == 'watch' ? 'watch' : tab == 'check' ? (media ? 'check' : null) : tab == 'learn' || !is3d() ? null : 'model';
const helpBtn = go2('How to move it', () => hint(hintKind(), $('v'), true)); helpBtn.id = 'help'; $('v').append(helpBtn);
const hints = () => { const k = hintKind(); helpBtn.hidden = !k || k == 'watch'; hint(k, k == 'watch' ? $('watch').querySelector('.stage') : $('v')); };

/* ---------- navigation ---------- */
const TABS = {learn: 'Home', watch: 'Watch', setup: 'Set up', swing: 'Swing', ball: 'Ball', check: 'Check me'};
async function go(t) {
  if (t != 'watch') fromPage = false;
  tab = t; play = 0; hold = false; voice?.stop?.(); $('watch').hidden = t != 'watch'; $('learn').hidden = t != 'learn'; $('lab').hidden = !isLab(t); if (t == 'watch') { feed.open(openId, openAt, openEnd, fromPage ? () => history.back() : null); openId = null; openAt = openEnd = 0; } else feed.close(); if (media) media.hidden = t != 'check';
  chips('nav', TABS, t, q => { if (q == 'learn' && tab == 'learn' && cur) { history.pushState(null, '', '#learn'); show(null); $('learn').scrollTop = 0; } go(q); }); if (location.hash.slice(1) != t) history[t != 'learn' && location.hash.slice(1) == 'learn' ? 'pushState' : 'replaceState'](t == 'learn' && cur ? {pg: cur} : null, '', '#' + t); if (!isLab(t)) return hints(); if (t == 'ball' && view.ball == 'strike') s = 7; controls();
  if (!G3) { try { await load3d(); } catch (e) { $('load').textContent = 'The 3D golfer could not load. Check your connection and reopen this page.'; console.error(e); return; } } size(); controls(); hints(); if (!is3d()) hit();
}
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS[h] && h != tab) go(h); });
go(TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'learn'); window.__app = {go, openMedia};

/* ---------- installed phone app: offline copy and install help (only in the home-screen version) ---------- */
if (document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator) {
  // new content: the service worker fetches it quietly; this bar lets you switch to it
  let touched = false; addEventListener('pointerdown', () => touched = true, {once: true, capture: true}); // nothing started yet: update by itself
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (!touched) return location.reload(); const b = go2('New content is ready. Tap to update', () => location.reload(), 'go'); b.id = 'upd'; if (!$('upd')) document.body.prepend(b); });
  const box = $('phone'), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone; box.hidden = false;
  const line = el('p', {className: 'dim'}), parts = id => [`v/${id}.mp4`, `v/${id}-p.jpg`, `v/${id}.jpg`];
  const missing = async () => { const c = await caches.open('golf-media'), out = []; for (const [id] of VIDS) for (const f of parts(id)) if (!(await c.match(vurl(f)))) out.push(f); return out; };
  const label = async () => { const m = await missing(), v = m.filter(f => f.endsWith('.mp4')), mb = v.reduce((a, f) => a + (MB[f.slice(2, -4)] || 3), 0); b.hidden = !m.length; b.textContent = v.length ? `Save ${v.length == VIDS.length ? 'all' : v.length} ${v.length == 1 ? 'video' : 'videos'} for offline (${Math.ceil(mb)} MB)` : 'Finish saving pictures'; line.textContent = m.length ? 'Text, search and the course guide already work without signal.' : 'Saved. Everything works without signal.'; };
  const b = el('button', {textContent: 'Save videos for offline', onclick: async () => {
    b.disabled = true; navigator.storage?.persist?.(); const c = await caches.open('golf-media'), m = await missing(); let n = 0;
    try { for (const f of m) { line.textContent = `Saving ${++n} of ${m.length}`; const x = await fetch(vurl(f), {cache: 'no-store'}); if (!x.ok) throw 0; await c.put(vurl(f), x); } await label(); }
    catch { line.textContent = 'Stopped: check your connection, then tap again. It carries on where it left off.'; } b.disabled = false; }});
  label().catch(() => {});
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
