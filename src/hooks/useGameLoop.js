import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { useStore } from '../store.js';
import { predict } from '../lib/tf.js';
import { getRandomMeme } from '../lib/memes.js';
import { powerCharging, memeUnlocked, coinBurst, slotSpin, slotLock } from '../lib/sounds.js';

const PASS_THRESHOLD = 0.9;
const ACCURACY_LOCK = 0.5;
const SPIN_MS = 1500;
const TIMEOUT_MS = 15000;
const TICK_MS = 100;

const EXPRESSIONS = 5;

/**
 * Owns the full game round lifecycle: slot spins, the 100ms prediction loop,
 * hold-to-match / accuracy-lock scoring, celebration effects, and advancing
 * through all 5 expressions. `getVideo` returns the current webcam video element.
 */
export function useGameLoop(getVideo) {
  const model = useStore((s) => s.model);
  const pack = useStore((s) => s.selectedPack);
  const mode = useStore((s) => s.gameMode);
  const classNames = useStore((s) => s.classNames);
  const recordScore = useStore((s) => s.recordScore);
  const setCurrentExpressionIndex = useStore((s) => s.setCurrentExpressionIndex);
  const setCurrentMeme = useStore((s) => s.setCurrentMeme);
  const goTo = useStore((s) => s.goTo);

  const [exprIndex, setExprIndex] = useState(0);
  const [confidence, setConfidence] = useState(0);
  const [meme, setMeme] = useState(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [flash, setFlash] = useState(false);
  const [passedCount, setPassedCount] = useState(0);
  const [started, setStarted] = useState(false);
  const [awaitingPull, setAwaitingPull] = useState(false); // lever UP, waiting for pull

  // refs mirror state for the async loop
  const activeRef = useRef(false);
  const holdingRef = useRef(false);
  const exprRef = useRef(0);
  const lockedRef = useRef(false);
  const awaitingRef = useRef(false);
  const loopId = useRef(null);
  const spinTimer = useRef(null);
  const advanceTimer = useRef(null);
  const roundStart = useRef(0);
  const chargingRef = useRef(false);
  const finishedRef = useRef(false);
  const simConfRef = useRef(0); // preview mode: simulated confidence when no model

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

  // --- advance / finish ---
  const finishGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    activeRef.current = false;
    clearTimers();
    stopCharge();
    setTimeout(() => goTo('score'), 300);
  }, [goTo]);

  // forward declare startRound via ref so callbacks can use it
  const startRoundRef = useRef(() => {});

  const advance = useCallback(() => {
    const next = exprRef.current + 1;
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
    let conf = 0;
    if (model && video) {
      const probs = await predict(model, video);
      if (probs) conf = probs[exprRef.current] ?? 0;
    } else {
      // preview mode: simulate confidence — ramps up while holding, decays otherwise
      let c = simConfRef.current;
      c += holdingRef.current ? 0.05 + Math.random() * 0.035 : -0.06;
      c = Math.max(0, Math.min(1, c));
      simConfRef.current = c;
      conf = c;
    }
    if (!activeRef.current) return;
    setConfidence(conf);

    // power charge SFX while rising and held
    if (holdingRef.current && conf > 0.5 && !chargingRef.current) {
      chargingRef.current = true;
      powerCharging.play();
    } else if ((!holdingRef.current || conf <= 0.5) && chargingRef.current) {
      stopCharge();
    }

    if (mode === 'accuracy') {
      if (holdingRef.current && !lockedRef.current && conf >= ACCURACY_LOCK) {
        lockedRef.current = true;
        lockReading(conf);
        return;
      }
    } else {
      // speedrun / freeplay
      if (holdingRef.current && conf >= PASS_THRESHOLD) {
        handlePass(conf);
        return;
      }
      // 15s no pass -> re-spin new meme, no penalty
      if (Date.now() - roundStart.current > TIMEOUT_MS) {
        reSpin();
        return;
      }
    }

    loopId.current = setTimeout(tick, TICK_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, mode, getVideo]);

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

  const lockReading = useCallback(
    (conf) => {
      activeRef.current = false;
      setIsActive(false);
      clearTimeout(loopId.current);
      stopCharge();
      setConfidence(conf);
      const passed = conf >= PASS_THRESHOLD;
      recordScore({ expression: classNames[exprRef.current], confidence: conf, passed });
      if (passed) {
        setPassedCount((c) => c + 1);
        celebrate();
      } else {
        slotLock.play();
      }
      advanceTimer.current = setTimeout(
        () => {
          setShowPass(false);
          advance();
        },
        passed ? 2000 : 1300
      );
    },
    [advance, celebrate, classNames, recordScore]
  );

  const reSpin = useCallback(async () => {
    activeRef.current = false;
    setIsActive(false);
    clearTimeout(loopId.current);
    setIsSpinning(true);
    slotSpin.play();
    const m = await getRandomMeme(pack, classNames[exprRef.current]);
    setMeme(m);
    setCurrentMeme(m.type === 'image' ? m.src : null);
    spinTimer.current = setTimeout(() => {
      slotLock.play();
      setIsSpinning(false);
      setConfidence(0);
      simConfRef.current = 0;
      roundStart.current = Date.now();
      activeRef.current = true;
      setIsActive(true);
      loopId.current = setTimeout(tick, TICK_MS);
    }, SPIN_MS);
  }, [pack, classNames, setCurrentMeme, tick]);

  // Arm a new round: reset state and raise the lever. The reel stays empty and
  // the confidence bar is inactive until the player pulls the lever.
  const startRound = useCallback(
    (i) => {
      clearTimers();
      exprRef.current = i;
      lockedRef.current = false;
      setExprIndex(i);
      setCurrentExpressionIndex(i);
      setConfidence(0);
      simConfRef.current = 0;
      setShowPass(false);
      setIsSpinning(false);
      setIsActive(false);
      activeRef.current = false;
      setMeme(null);
      setCurrentMeme(null);
      awaitingRef.current = true;
      setAwaitingPull(true);
    },
    [setCurrentExpressionIndex, setCurrentMeme]
  );

  startRoundRef.current = startRound;

  // Player pulled the lever: spin the reel, slam onto a random meme for the
  // current expression, then activate the round + confidence bar.
  const pullLever = useCallback(async () => {
    if (!awaitingRef.current) return;
    awaitingRef.current = false;
    setAwaitingPull(false);
    setIsSpinning(true);
    slotSpin.play();

    const m = await getRandomMeme(pack, classNames[exprRef.current]);
    setMeme(m);
    setCurrentMeme(m.type === 'image' ? m.src : null);

    spinTimer.current = setTimeout(() => {
      slotLock.play();
      setIsSpinning(false);
      setConfidence(0);
      simConfRef.current = 0;
      roundStart.current = Date.now();
      activeRef.current = true;
      setIsActive(true);
      loopId.current = setTimeout(tick, TICK_MS);
    }, SPIN_MS);
  }, [pack, classNames, setCurrentMeme, tick]);

  // public: called once webcam is ready
  const begin = useCallback(() => {
    if (started) return;
    setStarted(true);
    finishedRef.current = false;
    setPassedCount(0);
    startRound(0);
  }, [started, startRound]);

  // hold handlers
  const holdStart = useCallback(() => {
    holdingRef.current = true;
    setIsHolding(true);
  }, []);
  const holdEnd = useCallback(() => {
    holdingRef.current = false;
    setIsHolding(false);
    stopCharge();
  }, []);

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
    confidence,
    meme,
    isSpinning,
    isActive,
    isHolding,
    showPass,
    flash,
    passedCount,
    started,
    demo,
    awaitingPull,
    begin,
    pullLever,
    holdStart,
    holdEnd,
  };
}
