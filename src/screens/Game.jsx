import { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import OceanScene from '../components/OceanScene.jsx';
import TopBar from '../components/TopBar.jsx';
import WebcamPanel from '../components/WebcamPanel.jsx';
import KelpColaMeter from '../components/KelpColaMeter.jsx';
import SlotMachine from '../components/SlotMachine.jsx';
import MysteryPanel from '../components/MysteryPanel.jsx';
import { useStore } from '../store.js';
import { useWebcam } from '../hooks/useWebcam.js';
import { useGameLoop } from '../hooks/useGameLoop.js';

export default function Game() {
  const pack = useStore((s) => s.selectedPack);
  const name = useStore((s) => s.playerName) || 'LEGEND';
  const timer = useStore((s) => s.timer);
  const goTo = useStore((s) => s.goTo);
  const resetGame = useStore((s) => s.resetGame);

  const webcamRef = useRef(null);
  const webcam = useWebcam();

  const getVideo = useCallback(() => webcamRef.current?.video ?? null, []);
  const game = useGameLoop(getVideo);

  // Stable identity so the memoised TopBar isn't invalidated every render.
  const openLeaderboard = useCallback(() => goTo('leaderboard'), [goTo]);
  // Abandon the run and head back to the Churner to swap in another model.
  // resetGame() clears the half-finished scores so they can't leak into the
  // next run's receipt.
  const backToChurner = useCallback(() => {
    resetGame();
    goTo('churner');
  }, [goTo, resetGame]);

  const [warmup, setWarmup] = useState(false);

  // Reset any prior round state once on mount.
  useEffect(() => {
    resetGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start the game. Real mode waits for the webcam stream; preview mode (no
  // model loaded) starts right away so the whole screen can be explored.
  useEffect(() => {
    if (game.started) return;
    if (game.demo) {
      const t = setTimeout(() => game.begin(), 600);
      return () => clearTimeout(t);
    }
    if (webcam.ready) {
      // brief warm-up so the first prediction isn't cold
      setWarmup(true);
      const t = setTimeout(() => {
        setWarmup(false);
        game.begin();
      }, 500);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webcam.ready, game.started, game.demo]);

  return (
    <div className="relative flex h-full w-full flex-col p-3 md:p-4">
      <OceanScene bubbleCount={16} fishRows={2} jellies={2} />

      {/* gold pass flash */}
      <AnimatePresence>
        {game.flash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-none absolute inset-0 z-30"
            style={{ background: 'radial-gradient(circle, rgba(244,196,48,0.6), transparent 70%)' }}
          />
        )}
      </AnimatePresence>

      <TopBar
        pack={pack}
        passedCount={game.passedCount}
        timer={timer}
        onLeaderboard={openLeaderboard}
        onBack={backToChurner}
      />

      {game.demo && (
        <div className="pointer-events-none absolute left-1/2 top-[70px] z-20 -translate-x-1/2">
          <span className="font-pixel rounded-full bg-black/60 px-4 py-2 text-[8px] text-[var(--patty-gold)] md:text-[9px]">
            👁 PREVIEW MODE — PULL THE LEVER &amp; MATCH THE FACE (NO MODEL LOADED)
          </span>
        </div>
      )}

      <div className="relative z-10 grid flex-1 grid-cols-1 items-center gap-4 py-4 lg:grid-cols-[1fr_auto_1fr]">
        {/* Left: webcam */}
        <WebcamPanel
          webcamRef={webcamRef}
          enabled={webcam.enabled}
          attempt={webcam.attempt}
          onEnable={webcam.enable}
          onUserMedia={webcam.onUserMedia}
          onUserMediaError={webcam.onUserMediaError}
          name={name}
          matched={game.passedCount}
        />

        {/* Center: confidence meter */}
        <div className="flex flex-col items-center justify-center">
          {warmup && (
            <p className="font-pixel glow-cyan mb-3 animate-pulse text-[10px]">WARMING UP MEME-CAM...</p>
          )}
          {/* Reads confidence from the store itself so a 10Hz tick doesn't
              re-render this whole screen. */}
          <KelpColaMeter showPass={game.showPass} active={game.isActive && !game.showPass} />

          {/* Free-pass escape hatch — appears once a round is live, styled as a
              quiet secondary action so it never competes with the lever. */}
          <AnimatePresence>
            {game.isActive && !game.showPass && (
              <motion.button
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={game.skip}
                aria-label="Skip this expression"
                className="font-pixel mt-5 rounded-full px-5 py-3 text-[9px] tracking-widest text-white/55 transition hover:bg-white/10 hover:text-white"
                style={{ border: '1.5px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.04)' }}
              >
                CAN'T POP IT? SKIP →
              </motion.button>
            )}
          </AnimatePresence>

          {/* A denied camera used to fail silently — the hint below never
              changed, so the player sat waiting for a round that could never
              start. Surface it and offer a retry. */}
          {webcam.error && !game.demo ? (
            <div className="mt-4 flex max-w-[260px] flex-col items-center gap-3 text-center">
              <p className="font-pixel glow-red text-[9px] leading-relaxed">
                MEME-CAM BLOCKED
              </p>
              <p className="font-pixel text-[8px] leading-relaxed text-white/45">
                ALLOW CAMERA ACCESS IN YOUR BROWSER, THEN RETRY.
                <span className="mt-1 block text-white/30">({webcam.error})</span>
              </p>
              <button onClick={webcam.enable} className="pill pill-red px-6 py-3 text-sm">
                ↻ RETRY CAMERA
              </button>
            </div>
          ) : (
            !webcam.enabled &&
            !game.demo && (
              <p className="font-pixel mt-4 max-w-[240px] text-center text-[9px] leading-relaxed text-white/45">
                ENABLE MEME-CAM TO START MATCHING
              </p>
            )
          )}
        </div>

        {/* Right: slot machine, or the wildcard mystery panel */}
        {game.isWildcard ? (
          <MysteryPanel
            clue={game.clue}
            isSpinning={game.isSpinning}
            awaitingPull={game.awaitingPull}
            onPull={game.pullLever}
            revealed={game.showPass}
            passedCount={game.passedCount}
          />
        ) : (
          <SlotMachine
            expression={game.expression}
            meme={game.meme}
            isSpinning={game.isSpinning}
            awaitingPull={game.awaitingPull}
            onPull={game.pullLever}
            passedCount={game.passedCount}
          />
        )}
      </div>
    </div>
  );
}
