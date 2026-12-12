// Care tab: rehabilitation MVP slice, GENERAL-WELLNESS pathway (Role 10). The professionally
// authorised pathway is Phase 3 and is not here. Live feedback runs on the device; camera frames are
// never stored or sent. Video recording is optional, off by default, and gated by three separate
// consents (save / share / cloud — cloud is not available in this build).
import { h, svg, card, toast, pageHeader, downloadBlob, confirmDialog } from '../../core/ui.mjs';
import { ICONS, STATUS_ICON } from '../../core/art.mjs';
import { EXERCISES, LM, evaluateFrame, createSmoother, createRepCounter, createSessionStats } from './feedback.mjs';
import { mediapipeAvailable, createMediaPipeEngine, createSimulatedEngine } from './pose-engine.mjs';

const SESSIONS = 'kyrosia.care.sessions';
const COLORS = { green: '#1F8A5B', yellow: '#E0A419', red: '#C23B3B', unknown: '#9AA1AE' };
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

export async function homeCard(ctx) {
  const { t } = ctx;
  return card(h('div', { class: 'row between' }, h('h2', {}, t('nav.care')), h('a', { href: '#/care' }, t('common.open'))), h('p', { class: 'note' }, t('care.homeLine')));
}

export async function render(main, ctx) {
  const { t } = ctx;
  let state = { exercise: 'side-arm-raise', side: 'left' };
  main.append(pageHeader(t('nav.care'), t('care.sub')));
  main.append(h('div', { class: 'banner' }, h('strong', {}, t('care.draftTitle')), ' ', t('care.draftBody')));
  const body = h('div');
  main.append(body);
  let cleanup = null;

  const showSetup = async () => {
    cleanup?.(); cleanup = null;
    const ack = h('input', { type: 'checkbox', id: 'care-ack' });
    const startCam = h('button', { class: 'btn primary', disabled: true }, svg(ICONS.camera), t('care.startCamera'));
    const startSim = h('button', { class: 'btn', disabled: true }, t('care.startTest'));
    const startHint = h('p', { class: 'start-hint', 'aria-live': 'polite' }, t('care.startHint'));
    ack.addEventListener('change', () => { startCam.disabled = startSim.disabled = !ack.checked; startHint.hidden = ack.checked; });

    const exTiles = h('div', { class: 'grid3' }, Object.keys(EXERCISES).map((id) => {
      const b = h('button', { class: 'tile', 'aria-pressed': String(state.exercise === id) }, svg(ICONS[EX_ICON[id]] ?? ICONS.wave), h('strong', {}, t(`care.ex.${id}`)));
      b.addEventListener('click', () => { state.exercise = id; exTiles.querySelectorAll('.tile').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); howTo.textContent = t(`care.ex.${id}.how`); });
      return b;
    }));
    const howTo = h('p', { class: 'note' }, t(`care.ex.${state.exercise}.how`));
    const sideSel = h('div', { class: 'row', role: 'radiogroup', 'aria-label': t('care.side') }, ['left', 'right'].map((s) => {
      const r = h('input', { type: 'radio', name: 'side', value: s, checked: state.side === s, id: `side-${s}` });
      r.addEventListener('change', () => { state.side = s; });
      return h('label', { class: 'check', for: `side-${s}` }, r, t(`care.side.${s}`));
    }));

    const camConsent = ctx.consent.isGranted('care.camera.live');
    const consentBox = camConsent ? null : h('div', { class: 'banner info' }, h('p', {}, t('consent.care.camera.live.text')),
      h('button', { class: 'btn primary', onclick: async () => { await ctx.consent.set('care.camera.live', true); toast(t('consent.granted')); showSetup(); } }, t('care.allowCamera')));

    startCam.addEventListener('click', async () => {
      if (!ctx.consent.isGranted('care.camera.live')) { toast(t('care.needCameraConsent')); return; }
      if (!(await mediapipeAvailable())) {
        body.replaceChildren(card(h('h2', {}, t('care.modelMissingTitle')), h('p', {}, t('care.modelMissingBody')), h('pre', {}, 'sh tools/fetch-pose-model.sh'),
          h('div', { class: 'row' }, h('button', { class: 'btn', onclick: showSetup }, t('common.back')), h('button', { class: 'btn', onclick: () => runSession('simulated') }, t('care.startTest')))));
        return;
      }
      runSession('camera');
    });
    startSim.addEventListener('click', () => runSession('simulated'));

    body.replaceChildren(...[ // drop the consent box when it is null
      card(h('h2', {}, t('care.safetyTitle')), h('ul', {}, ['care.safety1', 'care.safety2', 'care.safety3', 'care.safety4', 'care.safety5'].map((k) => h('li', {}, t(k)))),
        h('label', { class: 'check', for: 'care-ack' }, ack, t('care.ack'))),
      card(h('h2', {}, t('care.chooseExercise')), exTiles, howTo, h('h3', {}, t('care.side')), sideSel),
      card(h('h2', {}, t('care.legendTitle')), h('div', { class: 'legend' }, ['green', 'yellow', 'red', 'unknown'].map((s) => h('span', {}, h('i', { style: { background: COLORS[s] } }), svg(STATUS_ICON[s]), t(`care.legend.${s}`))))),
      consentBox,
      card(startHint, h('div', { class: 'row' }, startCam, startSim), h('p', { class: 'note' }, t('privacy.camera'))),
      await historyCard(ctx)].filter(Boolean));
  };

  async function runSession(mode) {
    const ex = state.exercise, side = state.side;
    const canvas = h('canvas', { width: 480, height: 640, 'aria-hidden': 'true' });
    const video = h('video', { playsinline: true, muted: true, autoplay: true, style: { display: 'none' } });
    const fb = h('div', { class: 'feedback unknown', role: 'status', 'aria-live': 'polite' }, svg(STATUS_ICON.unknown), h('span', {}, t('cue.stepBack')));
    const repsEl = h('div', { class: 'reps' }, t('care.reps', { n: 0 }));
    const stage = h('div', { class: 'stage' }, video, canvas, repsEl, fb, mode === 'simulated' ? h('div', { class: 'testmode' }, t('care.testMode')) : null);
    const stopBtn = h('button', { class: 'btn danger' }, svg(ICONS.stop), t('care.stop'));
    const recBtn = h('button', { class: 'btn' }, svg(ICONS.record), t('care.record'));
    const recNote = h('p', { class: 'note' });
    if (!ctx.consent.isGranted('care.video.save')) { recBtn.disabled = true; recNote.textContent = t('care.recordNeedsConsent'); }
    body.replaceChildren(card(h('h2', {}, `${t(`care.ex.${ex}`)} · ${t(`care.side.${side}`)}`), stage, h('div', { class: 'row', style: { marginTop: '.8rem' } }, stopBtn, recBtn), recNote));

    let stream = null, engine = null, raf = 0, running = true, recorder = null, chunks = [], recBadge = null;
    const smooth = createSmoother(), reps = createRepCounter(ex), stats = createSessionStats();
    const startedAt = performance.now();
    let lastSpoken = '';

    const end = async (completed) => {
      if (!running) return; running = false;
      cancelAnimationFrame(raf);
      const blobP = recorder && recorder.state !== 'inactive' ? new Promise((r) => { recorder.onstop = () => r(new Blob(chunks, { type: recorder.mimeType || 'video/webm' })); recorder.stop(); }) : Promise.resolve(chunks.length ? new Blob(chunks, { type: 'video/webm' }) : null);
      stream?.getTracks().forEach((tr) => tr.stop());
      engine?.close();
      const blob = await blobP;
      if (completed) await summary({ ex, side, mode, reps: reps.reps, stats: stats.summary(), durationMs: performance.now() - startedAt, blob });
    };
    cleanup = () => { end(false); };
    stopBtn.addEventListener('click', () => end(true));

    recBtn.addEventListener('click', () => {
      if (!ctx.consent.isGranted('care.video.save')) return;
      if (recorder && recorder.state === 'recording') { recorder.stop(); recBtn.textContent = t('care.record'); recBadge?.remove(); return; }
      try {
        chunks = [];
        recorder = new MediaRecorder(canvas.captureStream(24));
        recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        recorder.start(1000);
        recBadge = h('div', { class: 'rec' }, `● ${t('care.recording')}`); stage.append(recBadge);
        recBtn.textContent = t('care.stopRecording');
      } catch { toast(t('care.recordUnsupported')); }
    });

    try {
      if (mode === 'camera') {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        video.srcObject = stream; await video.play();
        fb.lastChild.textContent = t('care.loadingModel');
        engine = await createMediaPipeEngine();
      } else {
        engine = createSimulatedEngine(ex, { side });
      }
    } catch (e) {
      running = false; stream?.getTracks().forEach((tr) => tr.stop());
      body.replaceChildren(card(h('h2', {}, t('care.cameraErrorTitle')), h('p', {}, t(e?.name === 'NotAllowedError' ? 'care.cameraDenied' : 'care.cameraError')), h('button', { class: 'btn', onclick: showSetup }, t('common.back'))));
      return;
    }

    const g = canvas.getContext('2d');
    const loop = (ts) => {
      if (!running) return;
      const W = canvas.width, H = canvas.height;
      let lm = null;
      if (mode === 'camera' && video.readyState >= 2) {
        // cover-fit the camera into the portrait canvas, mirrored like a mirror
        const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh);
        const dw = vw * s, dh = vh * s, dx = (W - dw) / 2, dy = (H - dh) / 2;
        g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(video, dx, dy, dw, dh); g.restore();
        try { lm = engine.detect(video, ts); } catch { lm = null; }
        if (lm) lm = lm.map((p) => ({ x: (W - (dx + p.x * dw)) / W, y: (dy + p.y * dh) / H, visibility: p.visibility ?? 1 }));
      } else if (mode === 'simulated') {
        g.fillStyle = '#111A2E'; g.fillRect(0, 0, W, H);
        lm = engine.detect(null, ts);
      }
      const raw = evaluateFrame(ex, lm, { side });
      const shown = smooth(raw);
      stats.tick(shown.status, ts);
      repsEl.textContent = t('care.reps', { n: reps.update(raw) });
      if (lm) drawSkeleton(g, lm, W, H, COLORS[shown.status], ex, side);
      fb.className = `feedback ${shown.status}`;
      fb.firstChild.innerHTML = STATUS_ICON[shown.status];
      const cue = t(shown.cue);
      if (fb.lastChild.textContent !== cue) fb.lastChild.textContent = cue;
      if (shown.status === 'red' && lastSpoken !== cue && navigator.vibrate) navigator.vibrate(120);
      lastSpoken = shown.status === 'red' ? cue : '';
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function drawSkeleton(g, lm, W, H, color, ex, side) {
    g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = 'rgba(242,241,233,.55)';
    for (const [a, b] of BONES) { const p = lm[a], q = lm[b]; if (!p || !q || (p.visibility ?? 1) < 0.5 || (q.visibility ?? 1) < 0.5) continue; g.beginPath(); g.moveTo(p.x * W, p.y * H); g.lineTo(q.x * W, q.y * H); g.stroke(); }
    // highlight the joints the exercise measures in the feedback colour (AR overlay)
    const S = side === 'left' ? { a: [LM.L_HIP, LM.L_SHOULDER, LM.L_ELBOW, LM.L_WRIST], k: [LM.L_HIP, LM.L_KNEE, LM.L_ANKLE] } : { a: [LM.R_HIP, LM.R_SHOULDER, LM.R_ELBOW, LM.R_WRIST], k: [LM.R_HIP, LM.R_KNEE, LM.R_ANKLE] };
    const chain = ex === 'side-arm-raise' ? S.a : ex === 'mini-squat' ? S.k : [side === 'left' ? LM.L_SHOULDER : LM.R_SHOULDER, ...S.k];
    g.strokeStyle = color; g.lineWidth = 9; g.beginPath();
    chain.forEach((i, n) => { const p = lm[i]; if (!p) return; n ? g.lineTo(p.x * W, p.y * H) : g.moveTo(p.x * W, p.y * H); }); g.stroke();
    g.fillStyle = color; for (const i of chain) { const p = lm[i]; if (p) { g.beginPath(); g.arc(p.x * W, p.y * H, 9, 0, 7); g.fill(); } }
  }

  async function summary({ ex, side, mode, reps, stats, durationMs, blob }) {
    const share = (k) => (stats.totalMs ? Math.round((stats[k] / stats.totalMs) * 100) : 0);
    const id = crypto.randomUUID();
    const date = ctx.today();
    const rec = { id, date, exerciseId: ex, side, mode, reps, durationS: Math.round(durationMs / 1000), share: { green: share('green'), yellow: share('yellow'), red: share('red'), unknown: share('unknown') }, feeling: null, createdAt: new Date().toISOString() };
    const canStore = ctx.consent.isGranted('care.sessions.store') && mode === 'camera';
    if (canStore) await ctx.data.put(SESSIONS, id, rec);
    // Test mode is not a real session: no garden credit, nothing stored.
    if (mode === 'camera' && durationMs > 15000) await ctx.bus.emit('care.session.completed', { id, exerciseId: ex, date });

    const feel = h('div', { class: 'row' }, ['fine', 'tired', 'pain'].map((f) => h('button', { class: 'btn', onclick: async () => {
      if (canStore) { rec.feeling = f; await ctx.data.put(SESSIONS, id, rec); }
      feelOut.textContent = t(`care.feel.${f}.reply`);
      feelOut.className = f === 'pain' ? 'banner' : 'note';
    } }, t(`care.feel.${f}`))));
    const feelOut = h('p', { class: 'note', role: 'status' });

    const videoBox = blob ? h('div', { class: 'banner info' }, h('p', {}, t('care.videoReady')),
      h('div', { class: 'row' },
        h('button', { class: 'btn', disabled: !ctx.consent.isGranted('care.video.save'), onclick: () => downloadBlob(`kyrosia-session-${date}.webm`, blob) }, t('care.videoSave')),
        h('button', { class: 'btn', disabled: !ctx.consent.isGranted('care.video.share'), onclick: async () => {
          const file = new File([blob], `kyrosia-session-${date}.webm`, { type: blob.type });
          if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Kyrosia' }); } catch { /* cancelled */ } } else toast(t('care.shareUnsupported'));
        } }, t('care.videoShare')),
        h('button', { class: 'btn ghost', onclick: (e) => { e.target.closest('.banner').remove(); toast(t('care.videoDiscarded')); } }, t('care.videoDiscard'))),
      !ctx.consent.isGranted('care.video.share') ? h('p', { class: 'note' }, t('care.shareNeedsConsent')) : null,
      h('p', { class: 'note' }, t('care.cloudNotAvailable'))) : null;

    body.replaceChildren(card(h('h2', {}, t('care.summaryTitle')),
      mode === 'simulated' ? h('p', { class: 'chip warn' }, t('care.testModeSummary')) : null,
      h('p', { class: 'stat' }, t('care.reps', { n: reps })),
      h('p', {}, t('care.summaryTime', { s: rec.durationS })),
      h('div', { class: 'legend' }, ['green', 'yellow', 'red', 'unknown'].map((k) => h('span', {}, h('i', { style: { background: COLORS[k] } }), `${t(`care.legend.short.${k}`)}: ${rec.share[k]}%`))),
      h('p', { class: 'note' }, t('care.summaryNeutral')),
      h('h3', {}, t('care.feelTitle')), feel, feelOut,
      !canStore && mode === 'camera' ? h('p', { class: 'note' }, t('care.notStored')) : null,
      videoBox,
      h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: showSetup }, t('common.done')))));
  }

  await showSetup();
  return () => cleanup?.();
}

const EX_ICON = { 'side-arm-raise': 'exArm', 'mini-squat': 'exSquat', 'standing-march': 'exMarch' };

async function historyCard(ctx) {
  const { t } = ctx;
  if (!ctx.consent.isGranted('care.sessions.store')) return card(h('h2', {}, t('care.history')), h('p', { class: 'note' }, t('care.historyOff')));
  const list = (await ctx.data.list(SESSIONS)).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 15);
  return card(h('h2', {}, t('care.history')), list.length ? h('ul', { class: 'list' }, list.map((s) => {
    const del = h('button', { class: 'btn ghost' }, t('common.delete'));
    del.addEventListener('click', async () => { if (await confirmDialog({ title: t('common.deleteQ'), ok: t('common.delete'), cancel: t('common.cancel'), danger: true })) { await ctx.data.delete(SESSIONS, s.id); ctx.rerender(); } });
    return h('li', { class: 'row between' }, h('div', {}, h('strong', {}, `${t.date(s.date)} · ${t(`care.ex.${s.exerciseId}`)}`), h('p', { class: 'note' }, `${t('care.reps', { n: s.reps })} · ${s.durationS}s${s.feeling ? ` · ${t(`care.feel.${s.feeling}`)}` : ''}`)), del);
  })) : h('p', { class: 'note' }, t('care.historyEmpty')), h('p', { class: 'note' }, t('care.recordNote')));
}
