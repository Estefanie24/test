"""Kyrosia v0.3 changes to the Argyria and Game Lab pages, from the user's computer and phone tests.
Run after tools/patch-legacy.py. Safe to re-run (idempotent): each change is skipped when already applied.
Usage (from the kyrosia folder):  python3 tools/patch-legacy-v03.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (old, new) plain replacements, applied once, in order. A change is skipped when `new` is already there
# (or, for deletions, when `old` is gone).
PLAIN = {
    # Computer controls (user request): both games already took some keys and the mouse, but nothing said so
    # and the intro only spoke about tilting the phone. Now a computer (mouse + keyboard) gets its own hints and keys.
    'aether-cauldron/index.html': [
        ('<p class="mute">Keys: left and right arrows tilt, space ignites or shields.</p>',
         '<p class="mute" id="kykeys">Keys: left and right arrows tilt, space ignites or shields.</p>'),
        ("addEventListener('keydown',e=>{if(e.code==='ArrowLeft')tiltSlider=clamp(tiltSlider-.08,-1,1);else if(e.code==='ArrowRight')tiltSlider=clamp(tiltSlider+.08,-1,1);",
         "addEventListener('keydown',e=>{if(e.code==='ArrowLeft'||e.code==='KeyA')tiltSlider=clamp(tiltSlider-.08,-1,1);else if(e.code==='ArrowRight'||e.code==='KeyD')tiltSlider=clamp(tiltSlider+.08,-1,1);else if(e.code==='KeyS'&&!e.repeat){swirl=Math.max(swirl,4);stir()}else if(e.code==='KeyL')$('lvl').onclick();"),
        (" else m='Touch controls: drag the bar to tilt the tray, or tap Enable motion.';",
         " else m=kyDesk?'Computer: arrows or A / D tilt the tray, Space ignites or shields, S stirs, F casts the silver spell. You can also drag the bar with the mouse.':'Touch controls: drag the bar to tilt the tray, or tap Enable motion.';\n"
         " if(kyDesk&&motionState==='waiting'&&!motionOn&&performance.now()-motionT0>2000)m='This computer has no motion sensors: play with the keyboard (arrows, Space, S, F) or the mouse.';"),
        ("$('beg').onclick=async()=>{await enableMotion();reset()};$('touch').onclick=reset;",
         "$('beg').onclick=async()=>{await enableMotion();reset()};$('touch').onclick=reset;\n"
         "// Kyrosia v0.3: computer (mouse and keyboard) detection and hints\n"
         "var kyDesk=matchMedia('(hover: hover) and (pointer: fine)').matches;\n"
         "if(kyDesk){$('touch').textContent='Play with keyboard and mouse';$('kykeys').textContent='Computer keys: arrows or A / D tilt the tray · Space ignites a finished potion or raises the shield · S stirs · F casts the silver spell · L levels the tray. With the mouse: drag the bar to tilt, or draw circles over the cauldron to stir.'}"),
    ],
    'billiards/index.html': [
        (" else m='Aim by tilting the phone, strike by shoving it forward.';",
         " else m=kyDesk?'Computer: move the mouse (or the arrow keys) to aim, hold Space or Hold to strike to set the power, release to shoot. V changes the view, R starts a new rack.':'Aim by tilting the phone, strike by shoving it forward.';"),
        ("addEventListener('keyup',e=>{if(e.code==='Space')release()});",
         "addEventListener('keyup',e=>{if(e.code==='Space')release()});\n"
         "// Kyrosia v0.3: computer controls (fine aim with the arrows, Shift for very fine; V view; R new rack)\n"
         "var kyDesk=matchMedia('(hover: hover) and (pointer: fine)').matches;\n"
         "addEventListener('keydown',e=>{if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();const d=aimDir(),a=Math.atan2(d.y,d.x)+(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?.005:.03);aim.set(cue.x+Math.cos(a),cue.z+Math.sin(a))}else if(e.code==='KeyV'&&!e.repeat)$('view').onclick();else if(e.code==='KeyR'&&!e.repeat)rack()});"),
    ],
    'relaxation-sanctuary/index.html': [
        # more relaxing sounds (user test): five new synthesized soundscapes, made on the device (no files)
        ('            <option value="bowl">🥣 Singing Bowl (Synth)</option>\n',
         '            <option value="bowl">🥣 Singing Bowl (Synth)</option>\n'
         '            <option value="brown">🟤 Deep Calm Noise (Synth)</option>\n'
         '            <option value="stream">🏞️ Forest Stream (Synth)</option>\n'
         '            <option value="wind">🍃 Soft Wind (Synth)</option>\n'
         '            <option value="pad">🎹 Warm Pad (Synth)</option>\n'
         '            <option value="chimes">🎐 Distant Chimes (Synth)</option>\n'),
        ('    else if (choice === "bowl") {\n',
         '    else if (choice === "brown" || choice === "stream" || choice === "wind") {\n'
         '        // Kyrosia v0.3: brown noise (deep), filtered noise with a gentle sweep (stream, wind)\n'
         '        const size = audioCtx.sampleRate * 3, buf = audioCtx.createBuffer(1, size, audioCtx.sampleRate), d = buf.getChannelData(0);\n'
         '        let last = 0;\n'
         '        for (let i = 0; i < size; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = choice === "brown" ? last * 3.5 : w; }\n'
         '        const src = audioCtx.createBufferSource(); src.buffer = buf; src.loop = true;\n'
         '        const f = audioCtx.createBiquadFilter();\n'
         '        f.type = choice === "brown" ? "lowpass" : "bandpass";\n'
         '        f.frequency.setValueAtTime(choice === "brown" ? 500 : choice === "stream" ? 1400 : 600, audioCtx.currentTime);\n'
         '        f.Q.value = choice === "wind" ? 0.7 : 0.9;\n'
         '        const lfo = audioCtx.createOscillator(); lfo.frequency.value = choice === "stream" ? 0.9 : 0.07;\n'
         '        const lg = audioCtx.createGain(); lg.gain.value = choice === "brown" ? 60 : choice === "stream" ? 500 : 350;\n'
         '        lfo.connect(lg); lg.connect(f.frequency);\n'
         '        const g = audioCtx.createGain(); g.gain.value = choice === "stream" ? 0.6 : 1;\n'
         '        src.connect(f); f.connect(g); g.connect(synthGain);\n'
         '        src.start(); lfo.start(); activeNodes.push(src, lfo);\n'
         '    }\n'
         '    else if (choice === "pad") {\n'
         '        [220, 261.63, 329.63, 392].forEach((fq, i) => {\n'
         '            const o = audioCtx.createOscillator(), g = audioCtx.createGain();\n'
         '            o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = fq; o.detune.value = (Math.random() - 0.5) * 8;\n'
         '            const lfo = audioCtx.createOscillator(), lg = audioCtx.createGain();\n'
         '            lfo.frequency.value = 0.05 + i * 0.02; lg.gain.value = 0.08; lfo.connect(lg); lg.connect(g.gain);\n'
         '            g.gain.value = 0.12; o.connect(g); g.connect(synthGain); o.start(); lfo.start(); activeNodes.push(o, lfo);\n'
         '        });\n'
         '    }\n'
         '    else if (choice === "chimes") {\n'
         '        const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];\n'
         '        const ring = () => {\n'
         '            const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;\n'
         '            o.type = "sine"; o.frequency.value = notes[Math.floor(Math.random() * notes.length)];\n'
         '            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);\n'
         '            o.connect(g); g.connect(synthGain); o.start(t); o.stop(t + 3.6);\n'
         '        };\n'
         '        ring();\n'
         '        const id = setInterval(ring, 1800 + Math.random() * 1500);\n'
         '        activeNodes.push({ stop: () => clearInterval(id), disconnect: () => {} });\n'
         '    }\n'
         '    else if (choice === "bowl") {\n'),
        # more sparkles on tap (user test): more of them, in the palette colours, a trail while dragging
        ('    const amount = Math.max(4, Math.min(12, Math.round(4 + intensity * 3)));',
         '    const amount = intensity <= 0 ? 3 : Math.max(10, Math.min(30, Math.round(10 + intensity * 8)));\n'
         '    const tints = ["#79eaff", "#A995E8", "#E9BD65", "#35B8AE", "#ffffff"];'),
        ('        const distance = 40 + Math.random() * 110;',
         '        const distance = 40 + Math.random() * 150;\n'
         '        const tint = tints[Math.floor(Math.random() * tints.length)], size = 5 + Math.random() * 9;\n'
         '        sparkle.style.width = sparkle.style.height = size + "px";\n'
         '        sparkle.style.boxShadow = "0 0 8px 2px " + tint + ", 0 0 22px 6px " + tint + "88";'),
        ('    createSparkles(1.5, x, y);\n});\n',
         '    createSparkles(1.5, x, y);\n});\n'
         '// Kyrosia v0.3: a soft trail of sparkles while the finger or mouse drags on the sanctuary\n'
         'let kyTrailAt = 0, kyDown = false;\n'
         '$("scene").addEventListener("pointerdown", () => { kyDown = true; });\n'
         'addEventListener("pointerup", () => { kyDown = false; });\n'
         '$("scene").addEventListener("pointermove", (e) => {\n'
         '    if (!kyDown || Date.now() - kyTrailAt < 70) return;\n'
         '    kyTrailAt = Date.now();\n'
         '    const r = $("scene").getBoundingClientRect();\n'
         '    createSparkles(0, e.clientX - r.left, e.clientY - r.top);\n'
         '});\n'),
    ],
    'crystal-focus/index.html': [
        # the Chime sounds move into the Pulse card, so the sound can be chosen while holding the orb (user test)
        ('      <button class="nav-btn" data-tab="ambient">Chime</button>\n', ''),
        ('      <!-- Mode 3: Ambient Resonance & Relaxation -->\n'
         '      <section id="ambient-mode" class="mode-section">\n'
         '        <div class="glass-card">\n'
         '          <h3>Ambient Resonance</h3>\n'
         '          <p class="instruction">Calm soundscapes for focused meditation</p>\n'
         '          <div class="ambient-controls">\n'
         '            <button id="toggle-drone" class="ambient-btn">\n'
         '              <span class="icon">✨</span> 432Hz Cosmic Sound\n'
         '            </button>\n'
         '            <button id="toggle-chimes" class="ambient-btn">\n'
         '              <span class="icon">🎐</span> Wind Chimes\n'
         '            </button>\n'
         '          </div>\n'
         '        </div>\n'
         '      </section>\n', ''),
        ('            <span>Mindful Focus Score: <strong id="focus-score">0</strong></span>\n'
         '          </div>\n',
         '            <span>Mindful Focus Score: <strong id="focus-score">0</strong></span>\n'
         '          </div>\n'
         '          <p class="sub-instruction" style="margin-top:14px">Sound while you hold (optional): tap to turn on or off.</p>\n'
         '          <div class="ambient-controls">\n'
         '            <button id="toggle-drone" class="ambient-btn">\n'
         '              <span class="icon">✨</span> 432Hz Cosmic Sound\n'
         '            </button>\n'
         '            <button id="toggle-chimes" class="ambient-btn">\n'
         '              <span class="icon">🎐</span> Wind Chimes\n'
         '            </button>\n'
         '          </div>\n'),
        ('<p>Argyria Midterm Project • Cognitive Wellness Experience</p>', '<p>Kyrosia • Cognitive Wellness Experience</p>'),
    ],
    'rhythm-motion/index.html': [
        ('<div class="eyebrow">Argyria Midterm Game</div>', '<div class="eyebrow">Kyrosia · Wellness game</div>'),
        # pause and resume (phone test request); computer controls (mouse and arrow keys) when there is no tilt sensor
        ('    <section class="game-card">\n',
         '    <div class="ky-controls"><button id="pause-btn" type="button" aria-pressed="false" hidden>⏸ Pause</button><span id="ky-hint"></span></div>\n'
         '    <section class="game-card">\n'),
        ('    #home-btn { z-index:120; text-decoration:none; display:inline-block; }',
         '    #home-btn { z-index:120; text-decoration:none; display:inline-block; }\n'
         '    .ky-controls { display:flex; align-items:center; gap:10px; margin:0 0 8px; min-height:44px; }\n'
         '    #pause-btn { white-space:nowrap; flex:none; min-height:44px; padding:8px 16px; border-radius:12px; border:1px solid rgba(157,245,223,.5); background:rgba(12,16,32,.95); color:#fff; font-weight:700; font-size:.9rem; cursor:pointer; }\n'
         '    #ky-hint { color:#c9cff5; font-size:.75rem; }\n'
         '    body.ky-paused #playfield { filter:grayscale(.6) brightness(.7); }'),
        ('    function handleOrientation(e) {\n      if (e.beta == null && e.gamma == null) return;',
         '    function handleOrientation(e) {\n      if (e.beta == null && e.gamma == null) return;\n      tiltSeen = true;\n      if (paused) return;'),
        ('    function handleMotion(e) {\n      const acc',
         '    function handleMotion(e) {\n      if (paused) return;\n      const acc'),
        ('        let mins = (Date.now() - gameStartTime) / 60000;',
         '        let mins = activeMsNow() / 60000;'),
        ('      document.getElementById("unlock-overlay").style.display = "none";\n    }',
         '      document.getElementById("unlock-overlay").style.display = "none";\n'
         '      activeFrom = Date.now(); pauseBtn.hidden = false;\n'
         '      setTimeout(() => { if (!tiltSeen) hintEl.textContent = "No tilt sensor here: move the light with the mouse or the arrow keys. Space pauses."; }, 2000);\n'
         '    }'),
        ('    document.getElementById("unlock-btn").addEventListener("click", startApp);',
         '    document.getElementById("unlock-btn").addEventListener("click", startApp);\n'
         '    // Kyrosia v0.3: pause/resume, active-time care drop, computer controls\n'
         '    let paused = false, tiltSeen = false, activeMs = 0, activeFrom = null, kyReported = false;\n'
         '    const pauseBtn = document.getElementById("pause-btn"), hintEl = document.getElementById("ky-hint");\n'
         '    function activeMsNow() { return activeMs + (activeFrom ? Date.now() - activeFrom : 0); }\n'
         '    function reportIfDone() { if (!kyReported && activeMsNow() >= 30000 && window.KyrosiaGate) { kyReported = true; KyrosiaGate.recordAction("move", "rhythm-motion"); } }\n'
         '    function setPaused(p) {\n'
         '      paused = p;\n'
         '      if (p) { if (activeFrom) { activeMs += Date.now() - activeFrom; activeFrom = null; } } else activeFrom = Date.now();\n'
         '      pauseBtn.textContent = p ? "▶ Resume" : "⏸ Pause"; pauseBtn.setAttribute("aria-pressed", String(p));\n'
         '      document.body.classList.toggle("ky-paused", p);\n'
         '      caption.textContent = p ? "Paused. Resume when you are ready." : "Gently tilt phone to guide your light";\n'
         '      reportIfDone();\n'
         '    }\n'
         '    pauseBtn.addEventListener("click", () => setPaused(!paused));\n'
         '    setInterval(() => { if (!paused && activeFrom) reportIfDone(); }, 5000);\n'
         '    document.addEventListener("visibilitychange", () => { if (document.hidden && activeFrom && !paused) setPaused(true); });\n'
         '    function moveLight(x, y) {\n'
         '      playerX = Math.max(10, Math.min(90, x)); playerY = Math.max(10, Math.min(90, y));\n'
         '      player.style.left = playerX + "%"; player.style.top = playerY + "%"; checkTargetHit();\n'
         '    }\n'
         '    const field = document.getElementById("playfield");\n'
         '    field.addEventListener("mousemove", (e) => {\n'
         '      if (tiltSeen || paused || !activeFrom) return;\n'
         '      const r = field.getBoundingClientRect();\n'
         '      moveLight((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);\n'
         '    });\n'
         '    document.addEventListener("keydown", (e) => {\n'
         '      if (pauseBtn.hidden) return;\n'
         '      if (e.code === "Space") { e.preventDefault(); setPaused(!paused); return; }\n'
         '      if (tiltSeen || paused) return;\n'
         '      const step = 4, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];\n'
         '      if (k) { e.preventDefault(); moveLight(playerX + k[0], playerY + k[1]); }\n'
         '    });'),
    ],
    'route-lab/index.html': [
        # the floating return button covered the GPS status pill (phone test): it becomes a third menu item,
        # and the empty band at the top of the menu (space for an old background picture) is removed
        ('  <a class="argyria-home" href="../index.html#/wellness">✦ Kyrosia</a>\n', ''),
        ('<span>📡</span>Motion Data</button>\n',
         '<span>📡</span>Motion Data</button>\n    <a class="menu-btn ky-home" href="../index.html#/wellness"><span>✦</span>Kyrosia</a>\n'),
        ('    #mazeWorldsCard, .panel > .maze-card { display:none !important; }\n',
         '    #mazeWorldsCard, .panel > .maze-card { display:none !important; }\n'
         '    .main-menu { padding:10px !important; }\n'
         '    a.menu-btn.ky-home { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; text-decoration:none; font-weight:700; }\n'),
    ],
    'nutrition-quest/index.html': [
        # leftover source markers from the draft text
        (' [cite: 3]', ''), (' [cite: 1]', ''),
        # old branding
        ("The Bio-Alchemist's Challenge &bull; Argyria Midproject", "The Bio-Alchemist's Challenge"),
        ('<footer>Argyria Wellness Center &bull; Nutrition Quest Midterm Project</footer>',
         '<footer>Kyrosia &bull; Nutrition Quest Explorer &bull; Draft nutrition content for professional review</footer>'),
        # the return button scrolls with the page (on the phone it covered the card corner)
        ('.argyria-home{position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:12px;z-index:9999;',
         '.argyria-home{position:static;display:inline-block;margin:calc(env(safe-area-inset-top,0px) + 10px) 0 6px 12px;z-index:1;'),
        # the gyroscope macro-balance step had no real function (phone test) -> removed
        ('<b>Trivia</b> for nutritional literacy, <b>Gyroscope</b> for macro-balancing, and <b>Accelerometer</b>',
         '<b>Trivia</b> for nutritional literacy, and <b>Accelerometer</b>'),
        ('        <div class="sensor-box" id="box-gyro"><span class="sicon">📐</span>Gyroscope<div id="status-gyro" style="font-size:10px;color:var(--dim)">Ready</div></div>\n', ''),
        ("  if (state.shakeCount >= 10 && state.inZoneTime >= 5.0) {", "  if (state.shakeCount >= 10) {"),
        ("    startBalanceLoop();\n", ""),
        ("    <div>📐 <b>Gyroscope Tilt:</b> 5.0s Balance Completed</div>\n", ""),
        ("  $('balanceStatus').textContent = 'Balance Time: 0.0s / 5.0s';\n", ""),
        # privacy: no coordinates on screen; the location only gives the bonus
        ("$('gpsLocationText').textContent = `Lat: ${pos.coords.latitude.toFixed(2)}, Lon: ${pos.coords.longitude.toFixed(2)} (Forage Bonus Active!)`;",
         "$('gpsLocationText').textContent = 'Location found: forage bonus active! (Used only on this device, never shown or saved.)';"),
        # trivia pool in trivia.js: 3 random questions per quest, source shown after answering
        ('<script>\nconst $=id=>document.getElementById(id);', '<script src="trivia.js"></script>\n<script>\nconst $=id=>document.getElementById(id);'),
        ('Question <span id="qNum">1</span>/3</div>\n      </div>',
         'Question <span id="qNum">1</span>/3</div>\n      </div>\n      <p style="font-size:11px;color:var(--dim);margin:0 0 8px;">Draft questions for professional review. The source is shown after each answer.</p>'),
        ("  const qData = TRIVIA_QUESTIONS[state.currentQuizIdx];",
         "  if (state.currentQuizIdx === 0) state.round = drawTrivia(3);\n  const qData = state.round[state.currentQuizIdx];"),
        ("    btn.addEventListener('click', (e) => {\n      const isCorrect",
         "    btn.addEventListener('click', (e) => {\n      if (qData.src) { const s = document.createElement('p'); s.style.cssText = 'font-size:11px;color:var(--dim);margin:6px 0 0'; s.textContent = 'Source: ' + qData.src; container.appendChild(s); }\n      const isCorrect"),
        ("  if (state.currentQuizIdx < TRIVIA_QUESTIONS.length) {", "  if (state.currentQuizIdx < state.round.length) {"),
    ],
}

# (regex, replacement) block changes, applied once with re.S
BLOCKS = {
    'nutrition-quest/index.html': [
        (r'      <h2>Step 3: Gyroscope Macro-Balance</h2>.*?<h2>Step 4: Accelerometer Shake</h2>',
         '      <h2>Step 3: Accelerometer Shake</h2>'),
        (r"const TRIVIA_QUESTIONS = \[\n  \{.*?\n\];\n",
         "// v0.3: the question pool is in trivia.js (window.KY_TRIVIA)\n"
         "const TRIVIA_QUESTIONS = (window.KY_TRIVIA || []).map(x => ({ q: x.q, src: x.src, options: [{ text: x.a, correct: true }, ...x.w.map(w => ({ text: w, correct: false }))] }));\n"
         "let triviaDeck = [];\n"
         "function drawTrivia(n) {\n"
         "  const out = [];\n"
         "  while (out.length < n && TRIVIA_QUESTIONS.length) { if (!triviaDeck.length) triviaDeck = TRIVIA_QUESTIONS.slice().sort(() => Math.random() - 0.5); out.push(triviaDeck.pop()); }\n"
         "  return out.map(q => ({ ...q, options: q.options.slice().sort(() => Math.random() - 0.5) }));\n"
         "}\n"),
        # orientation listener, touch tilt and balance loop were only used by the removed step
        (r"\n  window\.addEventListener\('deviceorientation', e => \{.*?\n  \}\);\n", "\n"),
        (r"\nconst tiltStage = \$\('tiltStage'\);.*?\nfunction updateBallUI\(\) \{.*?\n\}\n", "\n"),
        (r"\nfunction startBalanceLoop\(\) \{.*?\n\}\n", "\n"),
    ],
}


def apply(rel):
    p = ROOT / rel
    s = p.read_text(encoding='utf-8')
    for old, new in PLAIN.get(rel, []):
        if (old in new and new in s) or old not in s:  # already applied
            continue
        s = s.replace(old, new)
    for pat, rep in BLOCKS.get(rel, []):
        s = re.sub(pat, lambda m, r=rep: r, s, count=1, flags=re.S)
    p.write_text(s, encoding='utf-8')
    print('v0.3 patched', rel)


if __name__ == '__main__':
    for rel in sorted(set(PLAIN) | set(BLOCKS)):
        apply(rel)
