// Full-screen lesson feed: swipe up for the next video. One <video> element is moved between slides,
// because phones allow sound on a later video only if it is the same element the person already tapped.
export function makeFeed(root, vids, {onWatched, isDone}) {
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  let at = -1, on = false, sound = true, repeat = false, slow = false, timer = 0, dragging = false, userPaused = false;
  const video = el('video', {playsInline: true, preload: 'auto'}); video.setAttribute('playsinline', '');
  const list = el('div', {className: 'list', tabIndex: 0, ariaLabel: 'Lesson videos, swipe up for the next one'});
  const slides = vids.map(([id, t], i) => el('section', {ariaLabel: `${i + 1}. ${t}`}, el('img', {src: `v/${id}-p.jpg`, alt: '', loading: i < 2 ? 'eager' : 'lazy'})));
  list.append(...slides);
  const line = el('i'), bar = el('div', {className: 'line'}, line), msg = el('button', {className: 'msg', hidden: true}), count = el('span', {className: 'count'});
  const seek = el('input', {type: 'range', min: 0, max: 1, step: .001, value: 0, ariaLabel: 'Position in the video'});
  const bPlay = el('button', {textContent: 'Pause'}), bSound = el('button', {textContent: 'Sound'}), bSlow = el('button', {textContent: 'Half speed'}), bRep = el('button', {textContent: 'Repeat'});
  const panel = el('div', {className: 'panel'}, seek, el('div', {className: 'row'}, bPlay, bSound, bSlow, bRep));
  root.replaceChildren(list, count, msg, bar, panel);
  const show = keep => { root.classList.add('show'); clearTimeout(timer); if (!keep) timer = setTimeout(() => { if (!video.paused && !dragging) root.classList.remove('show'); }, 2600); };
  const paint = () => { bPlay.textContent = video.paused ? 'Play' : 'Pause'; bSound.setAttribute('aria-pressed', !video.muted); bSlow.setAttribute('aria-pressed', slow); bRep.setAttribute('aria-pressed', repeat); };
  const say = (t, fn) => { msg.hidden = !t; msg.textContent = t || ''; msg.onclick = fn || null; };
  async function play() {
    userPaused = false; video.muted = !sound; video.playbackRate = slow ? .5 : 1;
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
    if (i == at || !on) return; at = i; video.pause(); const id = vids[i][0]; video.classList.remove('on'); slides[i].append(video); count.textContent = `${i + 1} of ${vids.length}${isDone(id) ? '  ✓' : ''}`; line.style.width = 0; seek.value = 0; say(''); clearTimeout(timer); root.classList.remove('show'); trim(i);
    const slowNet = setTimeout(() => { if (at == i) say('Loading…'); }, 700);
    try { const src = await load(i); clearTimeout(slowNet); if (at != i) return; say(''); video.src = src; if (on) play(); if (i + 1 < vids.length) load(i + 1).catch(() => {}); }
    catch { clearTimeout(slowNet); if (at == i) failed(); }
  }
  // whole file in memory: seeking then works whatever the server supports; the next lesson is fetched early
  const cache = new Map();
  const load = i => {
    const id = vids[i][0];
    if (!cache.has(id)) { const q = fetch(`v/${id}.mp4`).then(x => { if (!x.ok) throw new Error(x.status); return x.blob(); }).then(b => URL.createObjectURL(b.type ? b : new Blob([b], {type: 'video/mp4'}))); q.catch(() => cache.delete(id)); cache.set(id, q); }
    return cache.get(id);
  };
  const trim = i => { for (const [id, q] of cache) if (Math.abs(vids.findIndex(v => v[0] == id) - i) > 2) { cache.delete(id); q.then(URL.revokeObjectURL, () => {}); } };
  const goTo = (i, smooth = true) => { i = Math.max(0, Math.min(vids.length - 1, i)); list.scrollTo({top: slides[i].offsetTop, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant'}); };
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) activate(slides.indexOf(e.target)); }, {root: list, threshold: .65}); slides.forEach(s => io.observe(s));
  const toggle = () => { if (video.paused) play().then(() => show()); else { userPaused = true; video.pause(); show(true); } };
  list.addEventListener('click', () => { if (video.muted && sound && !video.paused) unmute(); else toggle(); });
  video.addEventListener('playing', () => { video.classList.add('on'); paint(); }); video.addEventListener('pause', paint);
  video.addEventListener('timeupdate', () => { const q = video.currentTime / (video.duration || 1); line.style.width = q * 100 + '%'; if (!dragging) seek.value = q; if (q > .9) { const id = vids[at][0]; if (!isDone(id)) { onWatched(id); count.textContent = `${at + 1} of ${vids.length}  ✓`; } } });
  video.addEventListener('ended', () => { if (repeat || at == vids.length - 1) { if (repeat) { video.currentTime = 0; play(); } else show(true); } else goTo(at + 1); });
  video.addEventListener('error', () => { if (video.getAttribute('src')) { cache.delete(vids[at][0]); failed(); } });
  bPlay.onclick = toggle; bSound.onclick = () => { sound = video.muted; video.muted = !sound; say(''); paint(); show(); }; bSlow.onclick = () => { slow = !slow; video.playbackRate = slow ? .5 : 1; paint(); show(); }; bRep.onclick = () => { repeat = !repeat; paint(); show(); };
  seek.oninput = () => { dragging = true; if (video.duration) video.currentTime = seek.value * video.duration; show(true); }; seek.onchange = () => { dragging = false; show(); };
  list.addEventListener('keydown', e => { const k = {ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1}[e.key]; if (k) { e.preventDefault(); goTo(at + k); } else if (e.key == ' ') { e.preventDefault(); toggle(); } });
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) video.pause(); else if (!userPaused && video.getAttribute('src')) play(); });
  new ResizeObserver(() => { if (on && at >= 0) goTo(at, false); }).observe(list);
  paint();
  return {
    open(id) { on = true; const i = id ? vids.findIndex(v => v[0] == id) : Math.max(0, at); if (i == at) { if (video.getAttribute('src')) play(); } else { goTo(i, false); activate(i); } },
    close() { on = false; video.pause(); }
  };
}
