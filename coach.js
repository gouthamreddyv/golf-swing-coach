// Check my swing: pick a video, find the body, show one fault on your own picture.
import {track, grab} from './track.js';
import {measure, faults} from './swingcheck.js';
const BALL = [['', 'Not sure'], ['ok', 'Straight'], ['slice', 'Bent right'], ['push', 'Straight right'], ['hook', 'Bent left'], ['pull', 'Straight left'], ['fat', 'Ground first'], ['thin', 'Topped or thin']];
const BA = {slice: ['slice', 'The camera cannot see your clubface. That is most likely what bent it, so check your grip too.'], hook: ['hook', 'The camera cannot see your clubface. That is most likely what bent it, so check your grip too.'], push: ['push', 'It started right and stayed there. Check your aim and ball position first.'], pull: ['pull', 'It started left and stayed there. Check your aim and ball position first.'], fat: ['fat', 'Hitting the ground first'], thin: ['thin', 'Thin shots']};
const F = {
  sway: {s: 'Drifts back', t: 'You drift away from the target', a: 'sway', see: r => `Your hips slide back about ${r(5)} cm going up. Good players move only a few.`, feel: 'Turn inside a barrel: do not bump the back of it.', key: 'Dashed line: where your hips started. Dot: where they went.', d: ['Turn drill', 'home', 4]},
  hang: {s: 'Hangs back', t: 'You hang back at the ball', a: 'hangback', see: () => 'At the ball, too much of you is still behind it.', feel: 'Throwing a ball: step onto your front foot, then throw.', key: 'Dashed line: where your hips started. They should be ahead of it here.', d: ['Step drill', 'drills', 4]},
  stand: {s: 'Stands up', t: 'You stand up through the ball', a: 'standup', see: () => 'Your hips move toward the ball and your body rises.', feel: 'Keep your back pockets on a wall as you turn.', key: 'Dashed line: where your seat started. A gap means you moved off it.', d: ['Wall drill', 'home', 2]},
  finish: {s: 'Finish', t: 'You do not get to your front foot', a: 'finish', see: () => 'Your back heel is still down at the finish.', feel: 'You could walk to the target after the swing.', key: 'Circle: your back foot. Only the toe should be down.', d: ['Finish drill', 'home', 7]}};
const ERR = {
  body: ['I could not see your whole body well', 'Film the whole body, in good light, with nobody else in the picture.'], cut: ['Part of you is outside the picture', 'Stand further back, so there is space above your head and below your feet.'], swing: ['I could not find a full swing in this video', 'Trim it to one full swing, from standing still to the finish. Chips and putts are too small for this check.'],
  start: ['The video starts too late', 'Begin recording before you start the swing.'], cam: ['The camera moved', 'Lean the phone on your bag or a bottle. It has to stay still.'], angle: ['The camera is at an angle', 'Film from straight in front of your chest, or from straight behind your hands.'],
  long: ['This video is too long', 'Trim it to one swing in your Photos app, then try again. 40 seconds is the most, and slow motion counts.'], file: ['This phone could not open that video', 'Try one from your camera, not a download.'], engine: ['The swing check did not load', 'It needs a connection the first time.']};
let ball = '', kept = null;
const past = () => { try { return JSON.parse(localStorage.getItem('checks')) || []; } catch { return []; } };
export function swingPage({el, open, watch, ANS, openMedia, go, still}) {
  if (kept) return kept; // coming back from a drill keeps your result
  const box = el('div', {className: 'chk'}), btn = (t, fn, c = '') => el('button', {textContent: t, onclick: fn, className: c}), P = (t, c = '') => el('p', {textContent: t, className: c}); let run = 0;
  const inp = el('input', {type: 'file', accept: 'video/*', hidden: true, onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) analyse(f); }});
  const fold = (t, a) => el('details', {}, el('summary', {textContent: t}), el('ul', {}, ...a.map(x => el('li', {textContent: x}))));
  const start = () => { delete box.dataset.done; const old = past();
    ball = ''; box.replaceChildren(el('img', {src: still('iron', 1), alt: 'Golfer filmed from the front, whole body in the picture', className: 'heroimg'}), P('Whole body in. Phone still.', 'say'), btn('Choose a video', () => inp.click(), 'go wide'), inp, P('It stays on this phone. The first check downloads about 23 MB.', 'dim'),
      ...(old.length ? [el('section', {}, el('h2', {textContent: 'Past checks'}), ...old.slice(0, 6).map(q => el('div', {className: 'pc1'}, el('span', {textContent: `${new Date(q.d).toLocaleDateString(undefined, {day: 'numeric', month: 'short'})}, from ${q.v == 'front' ? 'the front' : 'behind'}`}), el('b', {className: q.f ? 'bad' : '', textContent: q.f ? F[q.f].s : 'Nothing big'}))))] : []),
      fold('How to film', ['Lean the phone on your bag, waist high.', 'From straight in front, or from behind your hands.', 'Space above your head and below your feet.', 'Slow motion if you can. Start before you move.', 'Trim it to one swing.']), fold('What it can and cannot see', ['It can see: drifting back, hanging back, standing up, and your finish.', 'It cannot see: your clubface, your grip, your swing path, or where you hit it on the face.', 'It has been tested on very few real golfers so far, so treat it as a hint. Your coach comes first.']));
  };
  const fail = (k, f) => box.replaceChildren(el('div', {className: 'cause'}, el('b', {textContent: ERR[k][0]}), P(ERR[k][1])), el('div', {className: 'acts'}, btn('Try another video', () => inp.click(), 'go'), ...(f && !['file', 'engine'].includes(k) ? [btn('Compare it by eye', async () => { await go('check'); openMedia(f); })] : []), btn('How to film', start)), inp);
  async function analyse(file) {
    const me = ++run, bar = el('i'), msg = P('Opening your video…'), url = URL.createObjectURL(file), v = el('video', {muted: true, playsInline: true, preload: 'auto'}); v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    ball = ''; const chips = el('div', {className: 'two'}, ...BALL.slice(1).map(([v, t]) => { const b = btn(t, () => { ball = ball == v ? '' : v; [...chips.children].forEach(x => x.setAttribute('aria-pressed', x == b && !!ball)); }, 'sec'); return b; }));
    msg.setAttribute('aria-live', 'polite'); msg.className = 'say'; box.replaceChildren(msg, el('div', {className: 'pbar', role: 'progressbar'}, bar), el('h2', {textContent: 'While you wait: what did the ball do?'}), chips, el('div', {className: 'acts'}, btn('Stop', () => { run++; start(); })), inp); box.append(v); v.className = 'hid';
    try {
      try { await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 20000); v.src = url; v.load(); }); } catch { throw 'file'; }
      if (v.duration > 41) throw 'long'; msg.textContent = 'Getting the swing check ready…';
      let tr; try { tr = await track(v, k => { if (me != run) throw 'stop'; msg.textContent = 'Looking at your swing…'; bar.style.width = Math.round(k * 100) + '%'; }); } catch (e) { throw e == 'stop' ? e : e?.message == 'duration' ? 'file' : 'engine'; }
      if (me != run) return; const r = measure(tr); if (r.error) throw r.error; if (r.view == 'angle') throw 'angle'; await result(v, tr, r, file);
    } catch (e) { if (me == run && e != 'stop') { if (typeof e != 'string') console.error(e); fail(ERR[e] ? e : 'body', file); } } finally { URL.revokeObjectURL(url); v.remove(); }
  }
  async function result(v, tr, r, file) {
    const fs = faults(r), f = fs[0], q = f && F[f.id], t = f ? f.t : r.T.impact, c = await grab(v, t), x = c.getContext('2d'), k = c.width / tr.w, X = p => { const [a, b] = r.flip(p); return [a * k, b * k]; }, now = f ? {sway: r.P, hang: r.I, stand: r.I, finish: r.E}[f.id] : r.I, u = c.height / 100;
    const M = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], line = (a, b, col, w, dash = []) => { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash); x.lineCap = 'round'; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.setLineDash([]); }, dot = (p, R, col, fill = 1) => { x.beginPath(); x.arc(...p, R, 0, 7); if (fill) { x.fillStyle = col; x.fill(); } x.lineWidth = u * .5; x.strokeStyle = fill ? '#fff' : col; x.stroke(); };
    for (const [a, b] of [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [11, 13], [13, 15], [12, 14], [14, 16]]) line(X(now[a]), X(now[b]), 'rgba(92,224,164,.85)', u * .5);
    if (f && (f.id == 'sway' || f.id == 'hang')) { const h0 = M(r.S, 23, 24), h1 = M(now, 23, 24), top = M(r.S, 11, 12)[1]; line(X([h0[0], top]), X([h0[0], r.S[27][1]]), '#fff', u * .7, [u * 2, u * 1.6]); line(X([h0[0], h1[1]]), X(h1), '#ff8a2a', u * .9); dot(X(h1), u * 1.6, '#ff8a2a'); }
    if (f?.id == 'stand') { const h0 = M(r.S, 23, 24), h1 = M(now, 23, 24), o = r.tor * .28; line(X([h0[0] - o, h0[1] - r.tor * .7]), X([h0[0] - o, r.S[28][1]]), '#fff', u * .7, [u * 2, u * 1.6]); line(X([h0[0] - o, h1[1]]), X([h1[0] - o, h1[1]]), '#ff8a2a', u * .9); dot(X(h1), u * 1.6, '#ff8a2a'); }
    if (f?.id == 'finish') dot(X(now[28]), u * 5, '#ff8a2a', 0);
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', f ? q.t : 'Your swing at the ball'); c.className = 'shot'; const good = r.view == 'front' ? [['sway', 'No big drift back'], ['hang', 'You move onto your front foot'], ...(r.finished ? [['finish', 'You reach your finish']] : [])] : [['stand', 'No clear standing up']];
    const other = r.view == 'front' ? 'behind your hands' : 'the front', ok = good.filter(([i]) => !fs.some(z => z.id == i)), out = [];
    if (f) out.push(c, P(q.key, 'dim'), el('h2', {className: 'h', textContent: q.t}), P(q.see(n => Math.round(f.cm / n) * n)), P(q.feel, 'say'), btn('Watch the ' + q.d[0].toLowerCase(), () => watch(q.d[1], q.d[2]), 'go wide'), btn('How to fix it', () => open('a:' + q.a), 'wide'));
    else out.push(c, el('h2', {className: 'h', textContent: 'Nothing big stands out'}), ...say(), P(`From here it ${r.view == 'front' ? 'checked three things: drifting back, hanging back and your finish' : 'checked one thing: standing up'}. It did not check your swing path, clubface or strike. Film one from ${other} too.`));
    if (f) out.push(...say());
    function say() { if (!BA[ball]) return []; const [id, tx] = BA[ball]; return [el('div', {className: 'cause'}, el('b', {textContent: ANS[id].t}), P(ball == 'fat' || ball == 'thin' ? (f?.id == 'hang' || f?.id == 'sway' || f?.id == 'stand' ? 'This fits what the video shows. Fix the one above first.' : 'The video does not show a clear cause, so work down this list.') : tx), el('div', {className: 'acts'}, btn('See the causes', () => open('a:' + id))))]; }
    if (ok.length) out.push(el('h3', {textContent: 'Looks fine'}), el('ul', {}, ...ok.map(([, t]) => el('li', {textContent: t}))));
    if (r.real) out.push(P('This was filmed at normal speed, so the hit is a bit blurred. Slow motion gives a better answer.', 'dim'));
    out.push(P('A hint, not a verdict. Check two or three swings before you change something.', 'dim'), el('div', {className: 'acts two'}, btn('Check another', () => inp.click()), btn('Compare it by eye', async () => { await go('check'); openMedia(file); }), btn('Past checks', start)), inp);
    try { localStorage.setItem('checks', JSON.stringify([{d: Date.now(), v: r.view, f: f?.id || ''}, ...past()].slice(0, 20))); } catch {}
    box.replaceChildren(...out); box.dataset.done = f ? f.id : 'ok';
  }
  if (window.claude?.use) box.replaceChildren(el('div', {className: 'cause'}, el('b', {textContent: 'Use the phone app for this one'}), P('Finding your body in a video only works in the phone app. Here you can compare your swing with the model by eye.')), el('div', {className: 'acts'}, el('a', {className: 'card', href: 'https://gouthamreddyv.github.io/golf-swing-coach/', target: '_blank', rel: 'noopener', textContent: 'Open the phone app'}), btn('Compare it by eye', () => go('check'))));
  else start(); return kept = box;
}
