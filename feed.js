import {CH, vurl, still} from './chapters.js';
import {PARTS} from './parts.js';
// Lesson player. It plays one part, or one whole video, then stops and asks. It never runs on by itself. Swipe up for the next video. One <video> element is moved between slides,
// because phones allow sound on a later video only if it is the same element the person already tapped.
export function makeFeed(root, vids, {onWatched, isDone, onAll}) {
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  let ch = null, leave = null, home = '', stopped = false, at = -1, on = false, sound = true, repeat = false, rate = 1, dragging = false, userPaused = false;
  const video = el('video', {playsInline: true, preload: 'auto'}); video.setAttribute('playsinline', '');
  const list = el('div', {className: 'list', tabIndex: 0, ariaLabel: 'Lesson videos, swipe up for the next one'});
  const slides = vids.map(([id, t], i) => el('section', {ariaLabel: `${i + 1}. ${t}`}, el('img', {src: `v/${id}-p.jpg`, alt: '', loading: i < 2 ? 'eager' : 'lazy'})));
  list.append(...slides);
  const line = el('i'), bar = el('div', {className: 'line'}, line), msg = el('button', {className: 'msg', hidden: true}), count = el('span', {className: 'count'});
  const seek = el('input', {type: 'range', min: 0, max: 1, step: .001, value: 0, ariaLabel: 'Position in the video'});
  const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {play: svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'), pause: svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>'), on: svg('<path d="M4 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/><path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>'), off: svg('<path d="M4 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>')};
  const bPlay = el('button', {className: 'go ico'}), bSound = el('button', {className: 'ico'}), bRep = el('button', {textContent: 'Repeat'});
  const speeds = [[.25, '¼×'], [.5, '½×'], [1, '1×'], [2, '2×']].map(([v, t]) => el('button', {textContent: t, ariaLabel: `Speed ${v}`, value: v, onclick: () => { rate = v; video.playbackRate = v; paint(); if (video.paused) play(); }}));
  const panel = el('div', {className: 'panel'}, el('div', {className: 'r1'}, bPlay, seek, bSound), el('div', {className: 'r2'}, ...speeds, bRep));
  const bBack = el('button', {className: 'bk', ariaLabel: 'Back', onclick: () => leave?.()}), name = el('b'), sub = el('small'), bParts = el('button', {textContent: 'Parts', className: 'pts', onclick: () => sheet.hidden ? showParts() : hideParts()});
  bBack.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const card = el('div', {className: 'fin', hidden: true}), sheet = el('div', {className: 'sheet', hidden: true}), stage = el('div', {className: 'stage'}, list, count, msg, card, sheet);
  root.replaceChildren(el('div', {className: 'vbar'}, bBack, el('span', {}, name, sub), bParts), stage, bar, panel);
  // the stretch being played: one part, or the whole video
  const id = () => vids[at][0], A = () => ch == null ? 0 : CH[id()].at[ch], B = () => ch == null ? video.duration || CH[id()].n : CH[id()].at[ch + 1] ?? (video.duration || CH[id()].n);
  const title = () => { name.textContent = ch == null ? vids[at][1] : PARTS[id()][ch]; sub.textContent = ch == null ? 'Whole video' : `${vids[at][1]}, part ${ch + 1} of ${CH[id()].at.length}`; count.hidden = ch != null; };
  const b = (t, fn, c = '') => el('button', {textContent: t, onclick: fn, className: c});
  function finish() {
    if (repeat) { video.currentTime = A(); return play(); }
    stopped = userPaused = true; video.pause(); say(''); const n = CH[id()].at.length, nx = ch != null && ch + 1 < n ? ch + 1 : null, nv = at + 1 < vids.length ? at + 1 : null;
    card.replaceChildren(el('b', {textContent: 'Finished'}), b('Watch again', () => start(ch), 'go'), ...(nx != null ? [b(`Next part: ${PARTS[id()][nx]}`, () => start(nx))] : []), ...(ch != null ? [b('Whole video', () => start(null))] : nv != null ? [b(`Next video: ${vids[nv][1]}`, () => { hide(); goTo(nv, false); activate(nv); })] : []), b(`Back to ${home}`, () => leave?.())); card.hidden = false;
  }
  const hide = () => { card.hidden = sheet.hidden = true; stopped = false; bParts.setAttribute('aria-expanded', false); };
  function start(c) { hide(); ch = c; title(); video.currentTime = A(); line.style.width = 0; seek.value = 0; play(); }
  function showParts() {
    video.pause(); userPaused = true; const n = CH[id()], len = i => Math.round((n.at[i + 1] ?? n.n) - n.at[i]);
    sheet.replaceChildren(el('b', {textContent: vids[at][1]}), b(`Play the whole video, ${n.n} seconds`, () => start(null), 'go'), ...PARTS[id()].map((t, i) => { const x = el('button', {className: 'pt', onclick: () => start(i)}, el('img', {src: still(id(), i), alt: ''}), el('span', {}, el('b', {textContent: t}), el('small', {textContent: `${len(i)} seconds`}))); if (i == ch) x.setAttribute('aria-current', 'true'); return x; }), b('All videos', () => onAll()));
    sheet.hidden = false; sheet.scrollTop = 0; bParts.setAttribute('aria-expanded', true);
  }
  function hideParts() { sheet.hidden = true; bParts.setAttribute('aria-expanded', false); if (!stopped) play(); }
  const paint = () => { bPlay.innerHTML = video.paused ? IC.play : IC.pause; bPlay.ariaLabel = video.paused ? 'Play' : 'Pause'; bSound.innerHTML = video.muted ? IC.off : IC.on; bSound.ariaLabel = video.muted ? 'Turn sound on' : 'Turn sound off'; speeds.forEach(b => b.setAttribute('aria-pressed', +b.value == rate)); bRep.setAttribute('aria-pressed', repeat); };
  const say = (t, fn) => { msg.hidden = !t; msg.textContent = t || ''; msg.onclick = fn || null; };
  async function play() {
    if (stopped) { card.hidden = true; stopped = false; video.currentTime = A(); }
    userPaused = false; video.muted = !sound; video.playbackRate = rate;
    try { await video.play(); if (sound) say(''); }
    catch (e) {
      if (e.name != 'NotAllowedError' || !on) return;
      video.muted = true; try { await video.play(); say('Tap for sound', unmute); } catch { say('Tap to play', () => { say(''); play(); }); }
    }
    paint();
  }
  const failed = () => say('Could not load. Tap to retry', () => { const i = at; at = -1; activate(i); });
  const unmute = () => { sound = true; video.muted = false; say(''); if (video.paused) play(); paint(); };
  async function activate(i, c = null) {
    if (i == at || !on) return; hide(); at = i; ch = c; title(); video.pause(); const id = vids[i][0]; video.classList.remove('on'); slides[i].append(video); count.textContent = `${i + 1} of ${vids.length}${isDone(id) ? '  ✓' : ''}`; line.style.width = 0; seek.value = 0; say(''); trim(i);
    const slowNet = setTimeout(() => { if (at == i) say('Loading…'); }, 700);
    try { const src = await load(i); clearTimeout(slowNet); if (at != i) return; say(''); video.src = src; video.playbackRate = rate; video.addEventListener('loadedmetadata', () => { if (at == i && A()) video.currentTime = A(); }, {once: true}); if (on && sheet.hidden) play(); if (i + 1 < vids.length) load(i + 1).catch(() => {}); }
    catch { clearTimeout(slowNet); if (at == i) failed(); }
  }
  // whole file in memory: seeking then works whatever the server supports; the next lesson is fetched early
  const cache = new Map();
  const load = i => {
    const id = vids[i][0];
    if (!cache.has(id)) { const q = fetch(vurl(`v/${id}.mp4`)).then(x => { if (!x.ok) throw new Error(x.status); return x.blob(); }).then(b => URL.createObjectURL(b.type ? b : new Blob([b], {type: 'video/mp4'}))); q.catch(() => cache.delete(id)); cache.set(id, q); }
    return cache.get(id);
  };
  const trim = i => { for (const [id, q] of cache) if (Math.abs(vids.findIndex(v => v[0] == id) - i) > 2) { cache.delete(id); q.then(URL.revokeObjectURL, () => {}); } };
  const goTo = (i, smooth = true) => { i = Math.max(0, Math.min(vids.length - 1, i)); list.scrollTo({top: slides[i].offsetTop, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant'}); };
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) activate(slides.indexOf(e.target)); }, {root: list, threshold: .65}); slides.forEach(s => io.observe(s));
  const toggle = () => { if (video.paused) { say(''); play(); } else { userPaused = true; video.pause(); } };
  list.addEventListener('click', () => { if (video.muted && sound && !video.paused) unmute(); else toggle(); });
  video.addEventListener('playing', () => { video.classList.add('on'); paint(); }); video.addEventListener('pause', paint);
  const tick = () => { if (at < 0 || stopped) return; const a = A(), z = B(), q = Math.max(0, Math.min(1, (video.currentTime - a) / (z - a || 1))); line.style.width = q * 100 + '%'; if (!dragging) seek.value = q; if (ch != null && !dragging && !video.paused && video.currentTime >= z - .08) finish(); };
  // checked on every frame while playing, so a part stops before the next one starts talking
  const frames = () => { tick(); if (!video.paused) requestAnimationFrame(frames); }; video.addEventListener('play', () => requestAnimationFrame(frames));
  video.addEventListener('timeupdate', () => { tick(); if (video.currentTime / (video.duration || 1e9) > .9 && !isDone(id())) { onWatched(id()); count.textContent = `${at + 1} of ${vids.length}  ✓`; } });
  video.addEventListener('ended', () => { if (!stopped) finish(); });
  video.addEventListener('error', () => { if (video.getAttribute('src')) { cache.delete(vids[at][0]); failed(); } });
  bPlay.onclick = toggle; bSound.onclick = () => { sound = video.muted; video.muted = !sound; say(''); paint(); }; bRep.onclick = () => { repeat = !repeat; paint(); };
  seek.oninput = () => { dragging = true; if (!video.duration) return; if (stopped) { card.hidden = true; stopped = false; } video.currentTime = Math.min(A() + seek.value * (B() - A()), B() - .15); }; seek.onchange = () => { dragging = false; };
  list.addEventListener('keydown', e => { const k = {ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1}[e.key]; if (k) { e.preventDefault(); goTo(at + k); } else if (e.key == ' ') { e.preventDefault(); toggle(); } });
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) video.pause(); else if (!userPaused && video.getAttribute('src')) play(); });
  new ResizeObserver(() => { if (on && at >= 0) goTo(at, false); }).observe(list);
  paint();
  return {
    // c: a part number, or null for the whole video. back: where to go after it, and its name.
    open(id, c, back, label) { on = true; leave = back; home = label; const i = id ? vids.findIndex(v => v[0] == id) : Math.max(0, at); if (i == at) { hide(); ch = c; title(); if (video.getAttribute('src') && video.readyState) start(c); } else { goTo(i, false); activate(i, c); } },
    close() { on = false; video.pause(); hide(); }
  };
}
