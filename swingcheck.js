// Turns body points from track.js into one main fault. No guessing about the clubface: the camera cannot see it.
const med = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; }, lerp = (a, b, k) => a + (b - a) * k;
const at = (F, t) => { let i = F.findIndex(f => f.t >= t); if (i <= 0) return F[i < 0 ? F.length - 1 : 0]; const a = F[i - 1], b = F[i], k = (t - a.t) / (b.t - a.t || 1); return {t, p: a.p.map((q, j) => q.map((x, m) => lerp(x, b.p[j][m], k)))}; };
const M = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1)))) * 57.3; };
const FLIP = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17, 20, 19, 22, 21, 24, 23, 26, 25, 28, 27, 30, 29, 32, 31];
export function measure(track) {
  const r0 = {};
  let F = track.frames; if (F.length < 24) return {error: 'body'};
  // smooth over neighbours so one bad frame cannot create a fault
  F = F.map((f, i) => { const n = F.slice(Math.max(0, i - 1), i + 2); return {t: f.t, p: f.p.map((_, j) => [0, 1, 2].map(m => med(n.map(g => g.p[j][m]))))}; });
  const vis = med(F.flatMap(f => [11, 12, 23, 24, 25, 26, 27, 28].map(j => f.p[j][2]))); if (vis < .5 || track.lost > .45) return {error: 'body'};
  const hands = f => M(f.p, 15, 16), sp = F.map((f, i) => i && f.t - F[i - 1].t > 1e-4 ? D(hands(f), hands(F[i - 1])) / (f.t - F[i - 1].t) : 0);
  // hands high, then low, then high again: that is a swing. Of those, take the one with the fastest hands on the way down.
  const n = F.length, y = i => hands(F[i])[1], tor = med(F.map(f => D(M(f.p, 11, 12), M(f.p, 23, 24)))); if (!tor) return {error: 'body'};
  const before = Array(n), after = Array(n); let m = 1e9; for (let i = 0; i < n; i++) before[i] = m = Math.min(m, y(i)); m = 1e9; for (let i = n - 1; i >= 0; i--) after[i] = m = Math.min(m, y(i));
  let lo = -1, best = 0; for (let i = 2; i < n - 1; i++) { if (y(i) < y(i - 1) || y(i) < y(i + 1)) continue; const dep = Math.min(y(i) - before[i], (y(i) - after[i]) * 1.4); if (dep < tor * .7) continue;
    let v = 0; for (let j = i; j > 0 && F[j].t > F[i].t - (F.at(-1).t - F[0].t) * .2; j--) v = Math.max(v, y(j) - y(j - 1) > 0 ? sp[j] : 0); const q = dep * v; if (q > best) best = q, lo = i; }
  if (lo < 0) return {error: 'swing'};
  let top = lo; for (let i = lo; i >= 0; i--) { if (y(i) < y(top)) top = i; else if (y(top) < y(lo) - tor * .6 && y(i) > y(top) + tor * .4) break; }
  while (top < lo - 1 && y(top + 1) < y(top) + tor * .05) top++;
  let ad = top; for (let i = top; i >= 0; i--) { if (y(i) > y(ad)) ad = i; else if (y(ad) > y(top) + tor * .7 && y(i) < y(ad) - tor * .4) break; }
  if (y(ad) < y(top) + tor * .6) return {error: 'start'};
  let st = ad; for (let i = ad; i < top; i++) if (y(i) > y(ad) - tor * .07) st = i; else break;
  const slow = Math.max(...sp) * .06; let fin = lo; for (let i = lo; i < n; i++) if (y(i) < y(fin)) fin = i; const finished = y(lo) - y(fin) > tor * .7; if (finished) for (let i = fin; i < n && y(i) < y(fin) + tor * .3; i++) { fin = i; if (sp[i] < slow) break; }
  const T = {start: F[st].t, top: F[top].t, impact: F[lo].t, finish: F[fin].t}; const edge = med(F.map(f => Math.min(...[11, 12, 23, 24, 27, 28].map(j => Math.min(f.p[j][0], track.w - f.p[j][0], track.h - f.p[j][1]))))); if (edge < 2) return {error: 'cut'};
  let A = at(F, T.start).p, wide = Math.abs(A[11][0] - A[12][0]) / tor, view = wide > .62 ? 'front' : wide < .46 ? 'back' : 'angle';
  // left-handers: flip the picture so everything below reads as right-handed
  const hd = f => hands(f)[0], hipx = M(A, 23, 24)[0]; const right = view == 'front' ? hd(at(F, T.start + (T.top - T.start) * .55)) < hd(at(F, T.start)) : hd(at(F, T.start)) > hipx;
  const G = right ? F : F.map(f => ({t: f.t, p: FLIP.map(j => [track.w - f.p[j][0], f.p[j][1], f.p[j][2]])}));
const f0 = at(F, T.start).p, drift = t => { const q = at(F, t).p; return Math.min(D(f0[27], q[27]), D(f0[28], q[28])); }; r0.cam = Math.max(drift(T.top), drift(T.impact)) / tor; if (r0.cam > .13) return {error: 'cam', cam: r0.cam}; // one foot is always planted, so if both moved, the camera did
  const S = at(G, T.start).p, P = at(G, T.top).p, I = at(G, T.impact).p, E = at(G, T.finish).p, tall = (Math.max(S[27][1], S[28][1]) - S[0][1]); // nose to ankle, about 150 cm on an average adult in golf posture
  const cm = 140 / tall, hip = p => M(p, 23, 24), sh = p => M(p, 11, 12), late = at(G, T.top + (T.impact - T.top) * .5).p, back = G.filter(f => f.t >= T.start && f.t <= T.top), r = {view, right, T, finished, cm, tor, cam: r0.cam};
  const slowmo = (T.impact - T.top); r.tempo = (T.top - T.start) / (slowmo || 1);
  if (view == 'front') {
    r.sway = Math.max(...back.map(f => hip(S)[0] - hip(f.p)[0])) * cm; r.headBack = (S[0][0] - P[0][0]) * cm; r.dip = (P[0][1] - S[0][1]) * cm;
    r.hipsImpact = (hip(I)[0] - hip(S)[0]) * cm; r.chestImpact = (sh(I)[0] - sh(S)[0]) * cm; r.arm = ang(P[11], P[13], P[15]); r.turn = Math.abs(P[11][0] - P[12][0]) / Math.abs(S[11][0] - S[12][0]);
    if (finished) { r.heel = (S[28][1] - E[28][1]) * cm; r.finishHips = (hip(E)[0] - M(S, 27, 28)[0]) / Math.abs(S[27][0] - S[28][0]); }
  } else if (view == 'back') {
    const sp1 = p => Math.atan2(sh(p)[0] - hip(p)[0], hip(p)[1] - sh(p)[1]) * 57.3; r.spine = sp1(S); r.spineImpact = sp1(I); r.toBall = (hip(I)[0] - hip(S)[0]) * cm; r.rise = (S[0][1] - I[0][1]) * cm; r.headBall = (I[0][0] - S[0][0]) * cm;
    r.reach = (M(S, 15, 16)[0] - sh(S)[0]) * cm; r.arm = ang(P[11], P[13], P[15]);
  }
  r.flip = p => right ? p : [track.w - p[0], p[1]]; r.real = T.impact - T.top < .2; r.S = S; r.P = P; r.I = I; r.E = E; r.F = G; return r;
}

// Each fault: how far past normal it is (1 = clearly there). Limits are wide on purpose, so a small wobble is not called a fault.
export function faults(r) {
  const o = [], add = (id, score, t, cm) => score >= 1 && o.push({id, score, t, cm: Math.round(cm)});
  if (r.view == 'front') {
    add('sway', r.sway / 14.5, r.T.top, r.sway);
    add('hang', r.hipsImpact < 6 ? 1 + (3 - r.hipsImpact - r.chestImpact) / 8 : 0, r.T.impact, r.hipsImpact); // hips not ahead and chest behind
    if (r.finished) add('finish', r.heel < 3 && r.finishHips < .32 ? 1.05 : 0, r.T.finish, r.heel);
  } else if (r.view == 'back') {
    const k = [r.toBall / 9, r.rise / 7, (r.spine - r.spineImpact) / 10].sort((a, b) => b - a); add('stand', k[1], r.T.impact, Math.max(r.toBall, r.rise)); // two of the three signs must agree
  }
  return o.sort((a, b) => b.score - a.score);
}
