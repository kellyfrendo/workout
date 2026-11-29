(() => {
  const TOTAL_SECONDS = 1200;
  const RING = 2 * Math.PI * 54;

  const cues = {
    marchForward:
      "March in place while swinging both arms forward in wide, controlled circles.",
    marchBackward:
      "Keep marching and reverse the circles — big, smooth arcs behind you.",
    halfSquats:
      "Sit halfway down with control, then stand tall. No weights — stay smooth.",
    goblet:
      "Hold one dumbbell at your chest. Sit back into a squat, drive through your heels.",
    rows:
      "Hinge at the hips, soft knees. Pull elbows back and squeeze your shoulder blades.",
    bridges:
      "Lie on your back, dumbbell on hips. Drive through heels and squeeze glutes at the top.",
    press:
      "Stand tall, core braced. Press both dumbbells overhead, then lower with control.",
    highKnees:
      "March briskly — knees up, arms pumping. Keep breathing.",
    cooldown:
      "Walk slowly around the room and take deep breaths until your heart rate settles.",
    rest: "Catch your breath. Shake it out. Next move is coming.",
  };

  function work(name, seconds, cue, extras = {}) {
    return { name, seconds, kind: "work", cue, ...extras };
  }

  function rest(seconds, nextName, extras = {}) {
    return {
      name: "Rest",
      seconds,
      kind: "rest",
      cue: cues.rest,
      nextHint: nextName,
      ...extras,
    };
  }

  function buildPlan() {
    const plan = [];

    plan.push(
      work("March + Forward Arm Circles", 60, cues.marchForward, {
        phase: "Warm-up",
      }),
      work("March + Backward Arm Circles", 60, cues.marchBackward, {
        phase: "Warm-up",
      }),
      work("Slow Bodyweight Half-Squats", 60, cues.halfSquats, {
        phase: "Warm-up",
      })
    );

    const strengthMoves = [
      ["Goblet Squats", cues.goblet],
      ["Bent-Over Rows", cues.rows],
      ["Weighted Glute Bridges", cues.bridges],
    ];

    for (let round = 1; round <= 3; round += 1) {
      strengthMoves.forEach(([name, cue], index) => {
        const isLast =
          round === 3 && index === strengthMoves.length - 1;
        plan.push(
          work(name, 45, cue, {
            phase: "Strength",
            round,
            rounds: 3,
          })
        );
        const nextName = isLast
          ? "Standing Overhead Press"
          : index < strengthMoves.length - 1
            ? strengthMoves[index + 1][0]
            : strengthMoves[0][0];
        plan.push(
          rest(15, nextName, {
            phase: "Strength",
            round,
            rounds: 3,
          })
        );
      });
    }

    for (let round = 1; round <= 2; round += 1) {
      plan.push(
        work("Standing Overhead Press", 40, cues.press, {
          phase: "Press",
          round,
          rounds: 2,
        })
      );
      const nextName =
        round === 2 ? "Brisk High-Knee Marches" : "Standing Overhead Press";
      plan.push(
        rest(20, nextName, {
          phase: "Press",
          round,
          rounds: 2,
        })
      );
    }

    for (let round = 1; round <= 3; round += 1) {
      plan.push(
        work("Brisk High-Knee Marches", 40, cues.highKnees, {
          phase: "Cardio",
          round,
          rounds: 3,
        })
      );
      const nextName =
        round === 3 ? "Cool-down Walk" : "Brisk High-Knee Marches";
      plan.push(
        rest(20, nextName, {
          phase: "Cardio",
          round,
          rounds: 3,
        })
      );
    }

    plan.push(
      work("Cool-down Walk", 180, cues.cooldown, {
        phase: "Cool-down",
      })
    );

    return plan;
  }

  const plan = buildPlan();
  const totalCheck = plan.reduce((sum, step) => sum + step.seconds, 0);
  if (totalCheck !== TOTAL_SECONDS) {
    console.error(`Timeline mismatch: ${totalCheck}s (expected ${TOTAL_SECONDS})`);
  }

  const els = {
    phaseBadge: document.getElementById("phaseBadge"),
    phaseLabel: document.getElementById("phaseLabel"),
    exerciseName: document.getElementById("exerciseName"),
    cue: document.getElementById("cue"),
    roundInfo: document.getElementById("roundInfo"),
    kindLabel: document.getElementById("kindLabel"),
    countdown: document.getElementById("countdown"),
    ringProgress: document.getElementById("ringProgress"),
    nextUp: document.getElementById("nextUp"),
    elapsed: document.getElementById("elapsed"),
    remaining: document.getElementById("remaining"),
    progressBar: document.getElementById("progressBar"),
    progressFill: document.getElementById("progressFill"),
    playBtn: document.getElementById("playBtn"),
    skipBtn: document.getElementById("skipBtn"),
    restartBtn: document.getElementById("restartBtn"),
    beepToggle: document.getElementById("beepToggle"),
    doneOverlay: document.getElementById("doneOverlay"),
    doneRestart: document.getElementById("doneRestart"),
  };

  els.ringProgress.style.strokeDasharray = String(RING);

  const state = {
    index: 0,
    remainingInStep: plan[0].seconds,
    elapsed: 0,
    running: false,
    done: false,
    raf: null,
    lastTs: 0,
    audioCtx: null,
  };

  function formatTime(totalSeconds) {
    const s = Math.max(0, Math.ceil(totalSeconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  function ensureAudio() {
    if (!state.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) state.audioCtx = new Ctx();
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }
  }

  function beep() {
    if (!els.beepToggle.checked) return;
    ensureAudio();
    const ctx = state.audioCtx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function currentStep() {
    return plan[state.index];
  }

  function nextStepName() {
    const step = currentStep();
    if (step.nextHint) return step.nextHint;
    const next = plan[state.index + 1];
    return next ? next.name : "Done";
  }

  function render() {
    const step = currentStep();
    const isRest = step.kind === "rest";

    document.body.classList.toggle("is-rest", isRest);
    document.body.classList.toggle("is-running", state.running);

    els.phaseBadge.textContent = step.phase;
    els.phaseLabel.textContent = step.phase;
    els.exerciseName.textContent = step.name;
    els.cue.textContent = step.cue;
    els.kindLabel.textContent = isRest ? "Rest" : "Work";
    els.countdown.textContent = formatTime(state.remainingInStep);
    els.nextUp.textContent = state.done
      ? "Session complete"
      : `Next: ${nextStepName()}`;

    if (step.round && step.rounds) {
      els.roundInfo.hidden = false;
      els.roundInfo.textContent = `Round ${step.round} of ${step.rounds}`;
    } else {
      els.roundInfo.hidden = true;
    }

    const progress = 1 - state.remainingInStep / step.seconds;
    const offset = RING * (1 - Math.min(1, Math.max(0, progress)));
    els.ringProgress.style.strokeDashoffset = String(offset);

    els.elapsed.textContent = formatTime(state.elapsed);
    els.remaining.textContent = formatTime(TOTAL_SECONDS - state.elapsed);
    const pct = (state.elapsed / TOTAL_SECONDS) * 100;
    els.progressFill.style.width = `${pct}%`;
    els.progressBar.setAttribute("aria-valuenow", String(Math.round(state.elapsed)));

    if (state.done) {
      els.playBtn.textContent = "Start";
      els.skipBtn.disabled = true;
      els.doneOverlay.hidden = false;
    } else {
      els.doneOverlay.hidden = true;
      els.playBtn.textContent = state.running
        ? "Pause"
        : state.elapsed > 0
          ? "Resume"
          : "Start";
      els.skipBtn.disabled = false;
    }
  }

  function finish() {
    state.running = false;
    state.done = true;
    state.elapsed = TOTAL_SECONDS;
    state.remainingInStep = 0;
    beep();
    render();
  }

  function advance() {
    if (state.index >= plan.length - 1) {
      finish();
      return;
    }
    state.index += 1;
    state.remainingInStep = plan[state.index].seconds;
    beep();
    render();
  }

  function tick(ts) {
    if (!state.running) return;
    if (!state.lastTs) state.lastTs = ts;
    const delta = (ts - state.lastTs) / 1000;
    state.lastTs = ts;

    state.remainingInStep -= delta;
    state.elapsed = Math.min(TOTAL_SECONDS, state.elapsed + delta);

    while (state.remainingInStep <= 0 && !state.done) {
      const overflow = -state.remainingInStep;
      if (state.index >= plan.length - 1) {
        finish();
        break;
      }
      state.index += 1;
      state.remainingInStep = plan[state.index].seconds - overflow;
      beep();
    }

    render();
    if (state.running && !state.done) {
      state.raf = requestAnimationFrame(tick);
    }
  }

  function start() {
    ensureAudio();
    state.running = true;
    state.lastTs = 0;
    state.raf = requestAnimationFrame(tick);
    render();
  }

  function pause() {
    state.running = false;
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = null;
    state.lastTs = 0;
    render();
  }

  function restart() {
    pause();
    state.index = 0;
    state.remainingInStep = plan[0].seconds;
    state.elapsed = 0;
    state.done = false;
    render();
  }

  function skip() {
    if (state.done) return;
    ensureAudio();
    const leftover = state.remainingInStep;
    state.elapsed = Math.min(TOTAL_SECONDS, state.elapsed + leftover);
    advance();
    if (state.running) {
      state.lastTs = 0;
    }
  }

  els.playBtn.addEventListener("click", () => {
    if (state.done) {
      restart();
      start();
      return;
    }
    if (state.running) pause();
    else start();
  });

  els.skipBtn.addEventListener("click", skip);
  els.restartBtn.addEventListener("click", restart);
  els.doneRestart.addEventListener("click", () => {
    restart();
  });

  // Expose for smoke checks / console
  window.__workoutTimer = {
    plan,
    totalSeconds: totalCheck,
    segmentCount: plan.length,
  };

  render();
})();
