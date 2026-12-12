// Rehabilitation live feedback (Role 10), general-wellness pathway only.
// Runs on the device, frame by frame, on pose landmarks (MediaPipe 33-point layout, normalised x/y,
// y grows downward, plus visibility 0..1). No frame, image or landmark is stored.
//
// Colours mean: GREEN = moving within the guide, keep going; YELLOW = adjust (a form cue);
// RED = stop or ease off now (outside the safety guard). Low tracking => UNKNOWN (grey), never red.
// Every status also carries a text cue and an icon so colour is never the only signal.
//
// DRAFT CONTENT: the exercises and every threshold below are placeholders written by a non-clinician.
// They MUST be reviewed by a qualified professional before anyone outside testing uses them.

export const LM = Object.freeze({
  L_SHOULDER: 11, R_SHOULDER: 12, L_ELBOW: 13, R_ELBOW: 14, L_WRIST: 15, R_WRIST: 16,
  L_HIP: 23, R_HIP: 24, L_KNEE: 25, R_KNEE: 26, L_ANKLE: 27, R_ANKLE: 28,
});
export const MIN_VISIBILITY = 0.5;

export function angleDeg(a, b, c) { // angle ABC in degrees
  const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
  const n = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (!n) return NaN;
  return (Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / n))) * 180) / Math.PI;
}
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, visibility: Math.min(a.visibility ?? 1, b.visibility ?? 1) });
// Lean of the trunk from vertical, degrees (0 = upright).
export function trunkLean(lm) {
  const s = mid(lm[LM.L_SHOULDER], lm[LM.R_SHOULDER]);
  const h = mid(lm[LM.L_HIP], lm[LM.R_HIP]);
  const dx = s.x - h.x, dy = h.y - s.y;
  return (Math.atan2(Math.abs(dx), Math.max(1e-6, dy)) * 180) / Math.PI;
}
const visible = (lm, idx) => idx.every((i) => lm[i] && (lm[i].visibility ?? 1) >= MIN_VISIBILITY);
const side = (s) => (s === 'left'
  ? { sh: LM.L_SHOULDER, el: LM.L_ELBOW, wr: LM.L_WRIST, hip: LM.L_HIP, knee: LM.L_KNEE, ank: LM.L_ANKLE }
  : { sh: LM.R_SHOULDER, el: LM.R_ELBOW, wr: LM.R_WRIST, hip: LM.R_HIP, knee: LM.R_KNEE, ank: LM.R_ANKLE });

// Each exercise: needs (landmarks), measure(lm) -> metrics, judge(metrics) -> {status, cue},
// rep: {metric, enter, exit, direction} for the rep counter (hysteresis).
export const EXERCISES = Object.freeze({
  'side-arm-raise': {
    sides: true,
    needs: (s) => [s.sh, s.el, s.wr, s.hip, LM.L_SHOULDER, LM.R_SHOULDER, LM.L_HIP, LM.R_HIP],
    measure: (lm, s) => ({ arm: angleDeg(lm[s.hip], lm[s.sh], lm[s.el]), elbow: angleDeg(lm[s.sh], lm[s.el], lm[s.wr]), lean: trunkLean(lm) }),
    judge: (m) => {
      if (m.lean > 15) return { status: 'red', cue: 'cue.standTall' };
      if (m.arm > 120) return { status: 'red', cue: 'cue.armTooHigh' };
      if (m.arm > 100) return { status: 'yellow', cue: 'cue.armLower' };
      if (m.elbow < 150) return { status: 'yellow', cue: 'cue.armLong' };
      if (m.lean > 8) return { status: 'yellow', cue: 'cue.standTall' };
      return { status: 'green', cue: m.arm >= 70 ? 'cue.niceHeight' : 'cue.keepGoing' };
    },
    rep: { metric: 'arm', enter: 65, exit: 25, direction: 'up' },
  },
  'mini-squat': {
    sides: true,
    needs: (s) => [s.hip, s.knee, s.ank, LM.L_SHOULDER, LM.R_SHOULDER, LM.L_HIP, LM.R_HIP],
    measure: (lm, s) => ({ knee: angleDeg(lm[s.hip], lm[s.knee], lm[s.ank]), lean: trunkLean(lm) }),
    judge: (m) => {
      if (m.knee < 90) return { status: 'red', cue: 'cue.tooDeep' };
      if (m.lean > 50) return { status: 'red', cue: 'cue.chestUp' };
      if (m.knee < 110) return { status: 'yellow', cue: 'cue.noDeeper' };
      if (m.lean > 35) return { status: 'yellow', cue: 'cue.chestUp' };
      return { status: 'green', cue: m.knee <= 150 ? 'cue.niceDepth' : 'cue.keepGoing' };
    },
    rep: { metric: 'knee', enter: 150, exit: 165, direction: 'down' },
  },
  'standing-march': {
    sides: true,
    needs: (s) => [s.sh, s.hip, s.knee, LM.L_SHOULDER, LM.R_SHOULDER, LM.L_HIP, LM.R_HIP],
    measure: (lm, s) => ({ hip: angleDeg(lm[s.sh], lm[s.hip], lm[s.knee]), lean: trunkLean(lm) }),
    judge: (m) => {
      if (m.lean > 20) return { status: 'red', cue: 'cue.holdSupport' };
      if (m.hip < 75) return { status: 'yellow', cue: 'cue.kneeLower' };
      if (m.lean > 12) return { status: 'yellow', cue: 'cue.standTall' };
      return { status: 'green', cue: m.hip <= 135 ? 'cue.niceLift' : 'cue.keepGoing' };
    },
    rep: { metric: 'hip', enter: 135, exit: 160, direction: 'down' },
  },
});

export function evaluateFrame(exerciseId, landmarks, { side: s = 'left' } = {}) {
  const ex = EXERCISES[exerciseId];
  if (!ex) throw new Error(`unknown exercise ${exerciseId}`);
  if (!landmarks || landmarks.length < 29) return { status: 'unknown', cue: 'cue.stepBack', metrics: null };
  const sd = side(s);
  if (!visible(landmarks, ex.needs(sd))) return { status: 'unknown', cue: 'cue.stepBack', metrics: null };
  const metrics = ex.measure(landmarks, sd);
  if (Object.values(metrics).some((v) => !Number.isFinite(v))) return { status: 'unknown', cue: 'cue.stepBack', metrics: null };
  return { ...ex.judge(metrics), metrics };
}

// Smoothing: RED shows immediately (safety first). Other changes need `hold` consecutive frames so
// the colour does not flicker. UNKNOWN needs `hold` frames too.
export function createSmoother({ hold = 3 } = {}) {
  let shown = { status: 'unknown', cue: 'cue.stepBack' };
  let cand = null, count = 0;
  return (r) => {
    if (r.status === 'red') { shown = r; cand = null; count = 0; return shown; }
    if (r.status === shown.status) { shown = r; cand = null; count = 0; return shown; }
    if (cand && cand.status === r.status) count += 1; else { cand = r; count = 1; }
    if (count >= hold) { shown = r; cand = null; count = 0; }
    return shown;
  };
}

// Rep counter with hysteresis. A rep counts only if no RED frame happened during it (a red rep is
// simply not counted; nothing is subtracted and nothing is shown as a failure).
export function createRepCounter(exerciseId) {
  const { rep } = EXERCISES[exerciseId];
  let phase = 'rest', reps = 0, hadRed = false;
  const inWork = (v) => (rep.direction === 'up' ? v >= rep.enter : v <= rep.enter);
  const atRest = (v) => (rep.direction === 'up' ? v <= rep.exit : v >= rep.exit);
  return {
    update(result) {
      if (!result.metrics) return reps;
      const v = result.metrics[rep.metric];
      if (result.status === 'red') hadRed = true;
      if (phase === 'rest' && inWork(v)) phase = 'work';
      else if (phase === 'work' && atRest(v)) { if (!hadRed) reps += 1; phase = 'rest'; hadRed = false; }
      return reps;
    },
    get reps() { return reps; },
  };
}

// Session summary: time share per status. Stored only with consent care.sessions.store.
export function createSessionStats() {
  const ms = { green: 0, yellow: 0, red: 0, unknown: 0 };
  let last = null;
  return {
    tick(status, t) { if (last) ms[last.status] += Math.max(0, Math.min(1000, t - last.t)); last = { status, t }; },
    summary() { const total = Object.values(ms).reduce((a, b) => a + b, 0); return { totalMs: total, ...ms }; },
  };
}
