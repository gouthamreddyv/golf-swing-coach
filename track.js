// Finds body points in a swing video. Everything runs on this phone; the video is never sent anywhere.
let engine = null;
export const MODEL = 'full';
export async function loadEngine() {
  if (engine) return engine;
  const {PoseLandmarker} = await import('./pose/vision.js'); const base = new URL('pose/', import.meta.url).href;
  const make = d => PoseLandmarker.createFromOptions({wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm'}, {baseOptions: {modelAssetPath: base + `pose_${MODEL}.task`, delegate: d}, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5});
  try { engine = await make('GPU'); } catch { engine = await make('CPU'); }
  return engine;
}
const seek = (v, t) => new Promise(ok => { let done = 0; const f = () => { if (!done) { done = 1; v.removeEventListener('seeked', f); ok(); } }; v.addEventListener('seeked', f); setTimeout(f, 1500); v.currentTime = t; });
let clock = 0;
async function sample(L, v, times, c, tick) {
  const out = [], x = c.getContext('2d', {willReadFrequently: false});
  for (const t of times) {
    await seek(v, t); x.drawImage(v, 0, 0, c.width, c.height); clock += 40; const r = L.detectForVideo(c, clock), p = r.landmarks?.[0];
    out.push({t, p: p ? p.map(q => [q.x * c.width, q.y * c.height, q.visibility ?? 1]) : null}); tick();
    if (out.length % 4 == 0) await new Promise(ok => setTimeout(ok));
  }
  return out;
}
const mid = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export async function track(v, onProgress = () => {}) {
  const L = await loadEngine(), D = v.duration; if (!isFinite(D) || D <= 0) throw new Error('duration');
  const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)), c = Object.assign(document.createElement('canvas'), {width: Math.round(v.videoWidth * k), height: Math.round(v.videoHeight * k)});
  const n1 = Math.max(36, Math.min(110, Math.round(D * 6))), n2 = 70; let n = 0; const tick = () => onProgress(++n / (n1 + n2)); const eps = Math.min(.05, D / 200);
  const a = await sample(L, v, Array.from({length: n1}, (_, i) => eps + (D - 2 * eps) * i / (n1 - 1)), c, tick);
  // where the hands move fastest is the downswing; look again more closely around it
  const sp = a.map((f, i) => { const g = a[i - 1]; return g?.p && f.p ? dist(mid(f.p, 15, 16), mid(g.p, 15, 16)) / (f.t - g.t) : 0; }); const i = sp.indexOf(Math.max(...sp)), step = D / n1;
  const hw = f => f?.p ? mid(f.p, 15, 16)[1] : null; let top = i; while (top > 0 && hw(a[top - 1]) != null && hw(a[top - 1]) <= hw(a[top]) + 1) top--; // walk back up to the top
  const span = Math.max(step * 3, (a[i].t - a[top].t) * 1.2), from = Math.max(eps, a[top].t - span * 1.4), to = Math.min(D - eps, a[i].t + span * 2.2);
  const b = await sample(L, v, Array.from({length: n2}, (_, j) => from + (to - from) * j / (n2 - 1)), c, tick);
  return {w: c.width, h: c.height, dur: D, frames: [...a, ...b].filter(f => f.p).sort((p, q) => p.t - q.t), lost: a.filter(f => !f.p).length / a.length};
}
export async function grab(v, t, h = 900) { await seek(v, t); const k = Math.min(1, h / v.videoHeight), c = Object.assign(document.createElement('canvas'), {width: Math.round(v.videoWidth * k), height: Math.round(v.videoHeight * k)}); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c; }
