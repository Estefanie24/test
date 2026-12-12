// Pose engines (Role 10). Both return 33 landmarks {x,y,visibility} in normalised image coords.
// 1) MediaPipe Pose Landmarker (Apache-2.0), runs fully on the device. Runtime and model are served
//    from this app's own origin (vendor/mediapipe/). No third-party request happens at runtime.
// 2) Simulated engine: a synthetic moving figure, for testing the feedback UI without a camera or
//    model. It is clearly labelled "Test mode" in the UI and never used silently.

export const MP_BASE = new URL('../../../vendor/mediapipe/', import.meta.url).href;

export async function mediapipeAvailable() {
  try {
    const r = await fetch(`${MP_BASE}pose_landmarker_lite.task`, { method: 'HEAD' });
    const b = await fetch(`${MP_BASE}vision_bundle.mjs`, { method: 'HEAD' });
    return r.ok && b.ok;
  } catch { return false; }
}

export async function createMediaPipeEngine() {
  const vision = await import(`${MP_BASE}vision_bundle.mjs`);
  const fileset = await vision.FilesetResolver.forVisionTasks(`${MP_BASE}wasm`);
  const make = (delegate) => vision.PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: `${MP_BASE}pose_landmarker_lite.task`, delegate },
    runningMode: 'VIDEO', numPoses: 1,
  });
  let lm;
  try { lm = await make('GPU'); } catch { lm = await make('CPU'); }
  let lastTs = -1;
  return {
    kind: 'mediapipe',
    detect(video, tsMs) {
      const ts = Math.max(lastTs + 1, Math.round(tsMs)); lastTs = ts;
      const r = lm.detectForVideo(video, ts);
      return r.landmarks?.[0] ?? null;
    },
    close() { lm.close(); },
  };
}

// ---- simulated figure ----
const rad = (d) => (d * Math.PI) / 180;
function figure({ arm = 10, knee = 178, hip = 178, lean = 0, side = 'left' }) {
  // Sagittal-ish 2D stick figure. knee: knee angle (squat, both legs); hip: hip angle of the active leg
  // (march); arm: shoulder abduction of the active arm; lean: trunk lean in degrees.
  const P = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }));
  const set = (i, x, y) => { P[i] = { x, y, visibility: 0.99 }; };
  const thigh = 0.2, shin = 0.2, trunk = 0.27, upper = 0.15, fore = 0.13;
  const half = rad(180 - knee) / 2;
  const hipY = 0.92 - (thigh + shin) * Math.cos(half);
  const L = rad(lean);
  const shY = hipY - trunk * Math.cos(L), shX = 0.5 + trunk * Math.sin(L);
  set(11, shX - 0.06, shY); set(12, shX + 0.06, shY);
  for (const s of ['left', 'right']) {
    const active = s === side;
    const hx = s === 'left' ? 0.46 : 0.54, sgn = s === 'left' ? -1 : 1;
    const [iHip, iKnee, iAnk, iSh, iEl, iWr] = s === 'left' ? [23, 25, 27, 11, 13, 15] : [24, 26, 28, 12, 14, 16];
    set(iHip, hx, hipY);
    const f = active ? rad(180 - hip) : 0;
    if (f > half) { // marching leg: thigh forward, shin vertical
      const kx = hx + thigh * Math.sin(f), ky = hipY + thigh * Math.cos(f);
      set(iKnee, kx, ky); set(iAnk, kx, ky + shin);
    } else { // standing / squatting leg
      const kx = hx + thigh * Math.sin(half), ky = hipY + thigh * Math.cos(half);
      set(iKnee, kx, ky); set(iAnk, kx - shin * Math.sin(half), ky + shin * Math.cos(half));
    }
    const a = rad(active ? arm : 8);
    const sx = P[iSh].x;
    const ex = sx + sgn * Math.sin(a) * upper, ey = shY + Math.cos(a) * upper;
    set(iEl, ex, ey); set(iWr, ex + sgn * Math.sin(a) * fore, ey + Math.cos(a) * fore);
  }
  set(0, shX, shY - 0.1);
  return P;
}
export const simulatedFigure = figure;

// Scripted motion per exercise: a cycle with one deliberately "too far" rep so red/yellow show up.
export function createSimulatedEngine(exerciseId, { side = 'left', periodMs = 3000 } = {}) {
  const t0 = performance.now();
  return {
    kind: 'simulated',
    detect(_video, tsMs) {
      const t = (tsMs - t0) / periodMs;
      const cycle = Math.floor(t) % 4;
      const ph = (1 - Math.cos((t % 1) * 2 * Math.PI)) / 2; // 0..1..0
      const extra = cycle === 3 ? 1 : 0; // every 4th rep goes past the guide
      if (exerciseId === 'side-arm-raise') return figure({ side, arm: 10 + ph * (80 + extra * 50) });
      if (exerciseId === 'mini-squat') return figure({ side, knee: 178 - ph * (45 + extra * 50) });
      return figure({ side, hip: 178 - ph * (60 + extra * 0), lean: extra * ph * 25 });
    },
    close() {},
  };
}
