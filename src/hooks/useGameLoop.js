import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { useStore } from '../store.js';
import { predict } from '../lib/tf.js';
import { getRandomMeme } from '../lib/memes.js';
import { buildWildcardRounds } from '../lib/wildcard.js';
import { powerCharging, memeUnlocked, coinBurst, slotSpin, slotLock } from '../lib/sounds.js';

const PASS_THRESHOLD = 0.9;
const PASS_STREAK = 3; // consecutive ticks >=90% before an auto-pass fires (~300ms)
const SPIN_MS = 1500;
const TICK_MS = 100;
const SKIP_PENALTY_S = 20; // seconds added to the SCORED time per skipped round

const EXPRESSIONS = 5;

/**
 * Owns the full game round lifecycle: slot spins, the 100ms prediction loop,
 * hold-to-match scoring, the stopwatch, celebration effects, and advancing
 * through all 5 expressions. `getVideo` returns the current webcam video element.
 *
 * Scoring has no ceiling: the final score is a function of timing + accuracy,
 *   score = round( (Σ confidence% over the passes) × (60 / scoredSeconds) )
 * where scoredSeconds = elapsed + 20s per skipped round. Computed once when the
 * last expression is cleared.
 */
export function useGameLoop(getVideo) {
  const model = useStore((s) => s.model);
  const pack = useStore((s) => s.selectedPack);
  const classNames = useStore((s) => s.classNames);
  const recordScore = useStore((s) => s.recordScore);
  // Confidence lives in the store, not local state, so a 10Hz tick doesn't
  // re-render every component under Game. See store.js.
  const setConfidence = useStore((s) => s.setConfidence);
  const setCurrentExpressionIndex = useStore((s) => s.setCurrentExpressionIndex);
  const setCurrentMeme = useStore((s) => s.setCurrentMeme);
  const setTimer = useStore((s) => s.setTimer);
  const setFinalScore = useStore((s) => s.setFinalScore);
  const goTo = useStore((s) => s.goTo);

  const isWildcard = pack === 'wildcard';

  const [exprIndex, setExprIndex] = useState(0);
  const [meme, setMeme] = useState(null);
  const [clue, setClue] = useState(null); // wildcard: current round's clue
  const [isSpinning, setIsSpinning] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [flash, setFlash] = useState(false);
  const [passedCount, setPassedCount] = useState(0);
  const [started, setStarted] = useState(false);
  const [awaitingPull, setAwaitingPull] = useState(false); // lever UP, waiting for pull

  // refs mirror state for the async loop
  const activeRef = useRef(false);
  const passStreakRef = useRef(0); // consecutive ticks at/above the pass threshold
  const exprRef = useRef(0); // CLASS index (position in classNames) of current round
  const roundRef = useRef(0); // round number 0..EXPRESSIONS-1
  const orderRef = useRef(null); // [{ classIndex, clue }] round plan (wildcard) or null
  const awaitingRef = useRef(false);
  const loopId = useRef(null);
  const spinTimer = useRef(null);
  const advanceTimer = useRef(null);
  const chargingRef = useRef(false);
  const finishedRef = useRef(false);
  const simConfRef = useRef(0); // preview mode: simulated confidence when no model
  const lastConfRef = useRef(0); // last real reading, held when the camera drops

  // stopwatch refs — runs only while the camera is active, from first pull to finish
  const swStartedRef = useRef(false);
  const swRunStartRef = useRef(null); // ms timestamp of the current running segment, or null when paused
  const swAccumRef = useRef(0); // accumulated ms across paused segments

  const demo = !model; // no model loaded -> preview mode

  const expression = classNames[exprIndex] || classNames[0];

  const clearTimers = () => {
    clearTimeout(loopId.current);
    clearTimeout(spinTimer.current);
    clearTimeout(advanceTimer.current);
    loopId.current = null;
  };

  const stopCharge = () => {
    if (chargingRef.current) {
      chargingRef.current = false;
      powerCharging.stop();
    }
  };

  // --- stopwatch ---
  // Active when the webcam is streaming (or always, in preview mode).
  const isCamActive = useCallback(() => {
    if (!useStore.getState().model) return true; // preview: no camera gating
    const v = getVideo?.();
    return !!v && v.readyState >= 2 && !v.paused;
  }, [getVideo]);

  const elapsedSeconds = () => {
    const running = swRunStartRef.current != null ? Date.now() - swRunStartRef.current : 0;
    return (swAccumRef.current + running) / 1000;
  };

  const flushStopwatch = () => {
    if (swRunStartRef.current != null) {
      swAccumRef.current += Date.now() - swRunStartRef.current;
      swRunStartRef.current = null;
    }
  };

  // --- advance / finish ---
  const finishGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    activeRef.current = false;
    clearTimers();
    stopCharge();
    flushStopwatch();

    // No ceiling: score rewards both accuracy and speed.
    const seconds = Math.max(1, elapsedSeconds());
    const results = useStore.getState().scores;
    const sumConfPct = results
      .filter((r) => r.passed)
      .reduce((sum, r) => sum + r.confidence * 100, 0);

    // Skipping used to be the optimal strategy: fewer passes finish sooner, and
    // the 60/seconds multiplier paid for the time saved several times over. Each
    // skip now costs more clock than it saves, so a clean run always wins.
    // The penalty applies to the SCORE only — the time shown on the receipt and
    // the leaderboard stays the real stopwatch reading.
    const skipped = results.filter((r) => r.skipped).length;
    const scoredSeconds = Math.max(1, seconds + skipped * SKIP_PENALTY_S);

    const score = Math.round(sumConfPct * (60 / scoredSeconds));
    setFinalScore(score);
    setTimer(Math.round(seconds));

    setTimeout(() => goTo('score'), 300);
  }, [goTo, setFinalScore, setTimer]);

  // forward declare startRound via ref so callbacks can use it
  const startRoundRef = useRef(() => {});

  const advance = useCallback(() => {
    const next = roundRef.current + 1;
    if (next >= EXPRESSIONS) {
      finishGame();
    } else {
      startRoundRef.current(next);
    }
  }, [finishGame]);

  // --- prediction loop ---
  const tick = useCallback(async () => {
    if (!activeRef.current) return;
    const video = getVideo?.();
    let conf = lastConfRef.current;

    if (model) {
      if (video && video.readyState >= 2) {
        try {
          const probs = await predict(model, video);
          if (probs) conf = probs[exprRef.current] ?? 0;
          lastConfRef.current = conf;
        } catch {
          // A WebGL/TF hiccup must never kill the self-scheduling loop — hold the
          // last reading and keep ticking so the round stays alive.
          conf = lastConfRef.current;
        }
      } else {
        // Camera off / not detected mid-round: hold, don't fake a climb and don't
        // advance the pass streak. The stopwatch is paused in parallel.
        conf = lastConfRef.current;
      }
    } else {
      // preview mode (no model): auto-climb so the flow still demos itself
      let c = simConfRef.current + 0.03 + Math.random() * 0.03;
      c = Math.max(0, Math.min(1, c));
      simConfRef.current = c;
      conf = c;
    }

    if (!activeRef.current) return;
    setConfidence(conf);

    // power charge SFX as the model's confidence climbs
    if (conf > 0.5 && !chargingRef.current) {
      chargingRef.current = true;
      powerCharging.play();
    } else if (conf <= 0.5 && chargingRef.current) {
      stopCharge();
    }

    // Auto-scoring: the meter fills straight from the model, so a round passes
    // on its own once the model is >=90% confident for a few frames. The short
    // sustain (PASS_STREAK) keeps one jittery frame from firing a false pass. The
    // streak only advances on a live camera reading (guarded above).
    const liveReading = !model || (video && video.readyState >= 2);
    if (liveReading && conf >= PASS_THRESHOLD) {
      passStreakRef.current += 1;
    } else if (liveReading) {
      passStreakRef.current = 0;
    }

    // Auto-pass at 90%. There is deliberately NO timeout here: once the reel
    // lands, that meme stays put until the player either hits the threshold or
    // taps skip. An earlier 15s re-spin interrupted players mid-pose — it reset
    // the meter and pass streak and replayed the spin, usually landing on the
    // very same image — so the round now simply runs until it's resolved.
    if (passStreakRef.current >= PASS_STREAK) {
      handlePass(conf);
      return;
    }

    loopId.current = setTimeout(tick, TICK_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, getVideo]);

  const celebrate = useCallback(() => {
    setShowPass(true);
    setFlash(true);
    memeUnlocked.play();
    coinBurst.play();
    confetti({
      particleCount: 120,
      spread: 75,
      startVelocity: 45,
      origin: { x: 0.5, y: 0.55 },
      colors: ['#f4c430', '#ffe07a', '#e6a817', '#fff2b0'],
      shapes: ['circle'],
      scalar: 1.1,
    });
    setTimeout(() => setFlash(false), 350);
  }, []);

  const handlePass = useCallback(
    (conf) => {
      activeRef.current = false;
      setIsActive(false);
      clearTimeout(loopId.current);
      stopCharge();
      setConfidence(conf);
      recordScore({ expression: classNames[exprRef.current], confidence: conf, passed: true });
      setPassedCount((c) => c + 1);
      celebrate();
      advanceTimer.current = setTimeout(() => {
        setShowPass(false);
        advance();
      }, 2000);
    },
    [advance, celebrate, classNames, recordScore]
  );

  // Free pass: the player can't pop the meter, so bail on this expression with
  // no penalty. Record it as skipped (scores nothing, doesn't count as matched)
  // and advance immediately — no confetti, no delay.
  const skipRound = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    setIsActive(false);
    clearTimeout(loopId.current);
    clearTimeout(advanceTimer.current);
    stopCharge();
    setConfidence(0);
    slotLock.play();
    recordScore({
      expression: classNames[exprRef.current],
      confidence: 0,
      passed: false,
      skipped: true,
    });
    advance();
  }, [advance, classNames, recordScore, setConfidence]);

  // Load a random meme for the current round (normal packs) or resolve the
  // wildcard clue's reveal image. Returns the descriptor and syncs it to state.
  const loadRoundMeme = useCallback(async () => {
    if (isWildcard) {
      const plan = orderRef.current?.[roundRef.current];
      const src = plan?.clue?.image || null;
      const m = src
        ? { type: 'image', src }
        : { type: 'emoji', emoji: plan?.clue?.hints?.[0] || '❓' };
      setMeme(m);
      setCurrentMeme(src);
      return m;
    }
    const m = await getRandomMeme(pack, classNames[exprRef.current]);
    setMeme(m);
    setCurrentMeme(m.type === 'image' ? m.src : null);
    return m;
  }, [isWildcard, pack, classNames, setCurrentMeme]);

  // Common "reel lands, round goes live" transition shared by pull + re-spin.
  const armLiveRound = useCallback(() => {
    slotLock.play();
    setIsSpinning(false);
    setConfidence(0);
    simConfRef.current = 0;
    lastConfRef.current = 0;
    passStreakRef.current = 0;
    activeRef.current = true;
    setIsActive(true);
    loopId.current = setTimeout(tick, TICK_MS);
  }, [setConfidence, tick]);

  // Arm a new round: reset state and raise the lever. The reel stays empty and
  // the confidence bar is inactive until the player pulls the lever.
  const startRound = useCallback(
    (roundNum) => {
      clearTimers();
      roundRef.current = roundNum;
      const classIndex = orderRef.current
        ? orderRef.current[roundNum].classIndex
        : roundNum; // normal packs: class order == round order
      exprRef.current = classIndex;
      setExprIndex(classIndex);
      setCurrentExpressionIndex(classIndex);
      setClue(orderRef.current?.[roundNum]?.clue || null);
      setConfidence(0);
      simConfRef.current = 0;
      lastConfRef.current = 0;
      passStreakRef.current = 0;
      setShowPass(false);
      setIsSpinning(false);
      setIsActive(false);
      activeRef.current = false;
      setMeme(null);
      setCurrentMeme(null);
      awaitingRef.current = true;
      setAwaitingPull(true);
    },
    [setCurrentExpressionIndex, setCurrentMeme, setConfidence]
  );

  startRoundRef.current = startRound;

  // Player pulled the lever: spin the reel, slam onto the meme for the current
  // round, then activate the round + confidence bar. Also starts the stopwatch
  // on the very first pull.
  const pullLever = useCallback(async () => {
    if (!awaitingRef.current) return;
    awaitingRef.current = false;
    setAwaitingPull(false);

    if (!swStartedRef.current) {
      swStartedRef.current = true;
      if (isCamActive()) swRunStartRef.current = Date.now();
    }

    setIsSpinning(true);
    slotSpin.play();
    await loadRoundMeme();
    spinTimer.current = setTimeout(armLiveRound, SPIN_MS);
  }, [isCamActive, loadRoundMeme, armLiveRound]);

  // public: called once webcam is ready
  const begin = useCallback(async () => {
    if (started) return;
    setStarted(true);
    finishedRef.current = false;
    setPassedCount(0);
    // Build the round plan. Wildcard shuffles a mystery clue per class; normal
    // packs walk the 5 classes in order (orderRef stays null).
    orderRef.current = isWildcard ? await buildWildcardRounds(classNames) : null;
    startRound(0);
  }, [started, startRound, isWildcard, classNames]);

  // stopwatch driver — accrues time only while the camera is active
  useEffect(() => {
    const id = setInterval(() => {
      if (!swStartedRef.current || finishedRef.current) return;
      const active = isCamActive();
      const now = Date.now();
      if (active && swRunStartRef.current == null) {
        swRunStartRef.current = now; // resume
      } else if (!active && swRunStartRef.current != null) {
        swAccumRef.current += now - swRunStartRef.current; // pause
        swRunStartRef.current = null;
      }
      const ms = swAccumRef.current + (swRunStartRef.current != null ? now - swRunStartRef.current : 0);
      setTimer(Math.floor(ms / 1000));
    }, 200);
    return () => clearInterval(id);
  }, [isCamActive, setTimer]);

  // cleanup on unmount
  useEffect(() => {
    return () => {
      activeRef.current = false;
      clearTimers();
      stopCharge();
    };
  }, []);

  return {
    exprIndex,
    expression,
    meme,
    clue,
    isWildcard,
    isSpinning,
    isActive,
    showPass,
    flash,
    passedCount,
    started,
    demo,
    awaitingPull,
    begin,
    pullLever,
    skip: skipRound,
  };
}
