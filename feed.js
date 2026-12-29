import {vurl} from './chapters.js';
// Full-screen lesson feed: swipe up for the next video. One <video> element is moved between slides,
// because phones allow sound on a later video only if it is the same element the person already tapped.
export function makeFeed(root, vids, {onWatched, isDone}) {
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  let part = 0, e0 = 0, end = 0, leave = null, from = 0, at = -1, on = false, sound = true, repeat = false, rate = 1, dragging = false, userPaused = false;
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
  const bBack = el('button', {className: 'bk', textContent: '‹ Back', hidden: true, onclick: () => leave?.()}), stage = el('div', {className: 'stage'}, list, count, msg);
  stage.append(bBack); root.replaceChildren(stage, bar, panel);
  const paint = () => { bPlay.innerHTML = video.paused ? IC.play : IC.pause; bPlay.ariaLabel = video.paused ? 'Play' : 'Pause'; bSound.innerHTML = video.muted ? IC.off : IC.on; bSound.ariaLabel = video.muted ? 'Turn sound on' : 'Turn sound off'; speeds.forEach(b => b.setAttribute('aria-pressed', +b.value == rate)); bRep.setAttribute('aria-pressed', repeat); };
  const say = (t, fn) => { msg.hidden = !t; msg.textContent = t || ''; msg.onclick = fn || null; };
  async function play() {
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
  async function activate(i) {
    if (i == at || !on) return; if (at >= 0 && end && !from) end = 0; at = i; video.pause(); const id = vids[i][0]; video.classList.remove('on'); slides[i].append(video); count.textContent = `${i + 1} of ${vids.length}${isDone(id) ? '  ✓' : ''}`; line.style.width = 0; seek.value = 0; say(''); trim(i);
    const slowNet = setTimeout(() => { if (at == i) say('Loading…'); }, 700);
    try { const src = await load(i); clearTimeout(slowNet); if (at != i) return; say(''); video.src = src; video.playbackRate = rate; if (from) { const t = from; from = 0; video.addEventListener('loadedmetadata', () => { video.currentTime = t; }, {once: true}); } if (on) play(); if (i + 1 < vids.length) load(i + 1).catch(() => {}); }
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
  video.addEventListener('timeupdate', () => { if (end && video.currentTime >= end - .12 && video.currentTime < end + 1.5) { const a0 = part; end = 0; video.pause(); say('Watch it again', () => { say(''); end = e0; video.currentTime = a0; play(); }); } const q = video.currentTime / (video.duration || 1); line.style.width = q * 100 + '%'; if (!dragging) seek.value = q; if (q > .9) { const id = vids[at][0]; if (!isDone(id)) { onWatched(id); count.textContent = `${at + 1} of ${vids.length}  ✓`; } } });
  video.addEventListener('ended', () => { if (repeat || at == vids.length - 1) { if (repeat) { video.currentTime = 0; play(); } } else goTo(at + 1); });
  video.addEventListener('error', () => { if (video.getAttribute('src')) { cache.delete(vids[at][0]); failed(); } });
  bPlay.onclick = toggle; bSound.onclick = () => { sound = video.muted; video.muted = !sound; say(''); paint(); }; bRep.onclick = () => { repeat = !repeat; paint(); };
  seek.oninput = () => { dragging = true; if (video.duration) video.currentTime = seek.value * video.duration; }; seek.onchange = () => { dragging = false; };
  list.addEventListener('keydown', e => { const k = {ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1}[e.key]; if (k) { e.preventDefault(); goTo(at + k); } else if (e.key == ' ') { e.preventDefault(); toggle(); } });
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) video.pause(); else if (!userPaused && video.getAttribute('src')) play(); });
  new ResizeObserver(() => { if (on && at >= 0) goTo(at, false); }).observe(list);
  paint();
  return {
    open(id, t = 0, e = 0, bk = null) { on = true; from = t; part = t; end = e0 = e; leave = bk; bBack.hidden = !bk; const i = id ? vids.findIndex(v => v[0] == id) : Math.max(0, at); if (i == at) { if (t) { video.currentTime = t; from = 0; } if (video.getAttribute('src')) play(); } else { goTo(i, false); activate(i); } },
    close() { on = false; video.pause(); }
  };
}
