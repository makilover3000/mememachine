import { useEffect, useRef, useState, useCallback } from 'react';
import { gsap } from 'gsap';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import OceanScene from '../components/OceanScene.jsx';
import BackButton from '../components/BackButton.jsx';
import { useStore } from '../store.js';
import { useModel } from '../hooks/useModel.js';
import { machineWhir, modelLoaded, bubblePop } from '../lib/sounds.js';

const STAT_LINES = [
  'CALIBRATING MEME NEURONS...',
  'LOADING SIGMA LEVELS...',
  'COMPRESSING VIBES...',
  'DETECTING DRIP...',
  'ALIGNING CHAKRAS...',
  'BUFFERING RIZZ...',
  'SYNCHRONISING KRABBY PATTY ALGORITHM...',
  'MODEL READY.',
];

const INGREDIENTS = ['🍔', '🧀', '🥬', '🍅', '🥩', '🥪', '🐟', '🥓', '🫓', '🧅'];

export default function Churner() {
  const goTo = useStore((s) => s.goTo);
  const setPlayerName = useStore((s) => s.setPlayerName);
  const loadedModel = useStore((s) => s.model);
  const { loadFromFiles, status, error, reset } = useModel();

  const [phase, setPhase] = useState('idle'); // idle | churning | complete | error
  const [progress, setProgress] = useState(0);
  const [lines, setLines] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [binCount, setBinCount] = useState(0); // # of .bin shards detected
  // Player name, entered once the model loads. Prefilled on a replay so a
  // returning player doesn't retype it.
  const [name, setName] = useState(() => useStore.getState().playerName || '');

  const rootRef = useRef(null);
  const fileInputRef = useRef(null);
  const tlRef = useRef(null);
  const progressTween = useRef(null);
  const lineTimer = useRef(null);
  const ctxRef = useRef(null);

  // --- GSAP machine animation ---
  const startMachineAnim = useCallback(() => {
    // Revert any context left over from a previous churn (e.g. after a retry),
    // otherwise its timelines keep running forever behind the new ones.
    ctxRef.current?.revert();
    ctxRef.current = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1 });
      tl.to('.gear-inner', { rotation: 360, duration: 2, ease: 'none' }, 0);
      tl.to('.gear-outer', { rotation: -360, duration: 3, ease: 'none' }, 0);
      tlRef.current = tl;

      gsap.to('.gauge-needle', {
        rotation: '+=50',
        duration: 0.35,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        transformOrigin: 'bottom center',
      });
      gsap.to('.machine-body', {
        x: '+=3',
        y: '+=2',
        duration: 0.09,
        yoyo: true,
        repeat: -1,
        ease: 'none',
      });
      gsap.to('.steam', {
        opacity: 1,
        y: -22,
        duration: 0.6,
        stagger: 0.25,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
      });
    }, rootRef);
  }, []);

  const stopMachineAnim = useCallback(() => {
    tlRef.current?.kill();
    ctxRef.current?.revert();
    gsap.set('.machine-body', { x: 0, y: 0 });
  }, []);

  const beginChurn = useCallback(
    (loader) => {
      setPhase('churning');
      setLines([]);
      setProgress(0);
      machineWhir.play();
      startMachineAnim();

      // reveal stat lines one at a time
      let i = 0;
      setLines([STAT_LINES[0]]);
      i = 1;
      lineTimer.current = setInterval(() => {
        if (i < STAT_LINES.length - 1) {
          setLines((prev) => [...prev, STAT_LINES[i]]);
          i += 1;
        }
      }, 900);

      // progress: crawl to 92 over 5s (min duration), model resolve finishes it
      const proxy = { v: 0 };
      progressTween.current = gsap.to(proxy, {
        v: 92,
        duration: 5,
        ease: 'none',
        onUpdate: () => setProgress(Math.round(proxy.v)),
      });

      // actually load the model (file upload or dev URL)
      loader();
    },
    [startMachineAnim]
  );

  // react to model status
  useEffect(() => {
    if (phase !== 'churning') return;
    if (status === 'ready') {
      const finish = () => {
        clearInterval(lineTimer.current);
        progressTween.current?.kill();
        const proxy = { v: progress };
        gsap.to(proxy, {
          v: 100,
          duration: 0.5,
          ease: 'power2.out',
          onUpdate: () => setProgress(Math.round(proxy.v)),
          onComplete: () => {
            setLines(STAT_LINES);
            stopMachineAnim();
            machineWhir.stop();
            setPhase('complete');
            modelLoaded.play();
            confetti({
              particleCount: 160,
              spread: 90,
              origin: { y: 0.5 },
              colors: ['#f4c430', '#8b5a2b', '#06d6a0', '#e63946'],
            });
          },
        });
      };
      // ensure min 5s felt duration
      finish();
    } else if (status === 'error') {
      clearInterval(lineTimer.current);
      progressTween.current?.kill();
      stopMachineAnim();
      machineWhir.stop();
      setPhase('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, phase]);

  // cleanup
  useEffect(() => {
    return () => {
      clearInterval(lineTimer.current);
      progressTween.current?.kill();
      tlRef.current?.kill();
      ctxRef.current?.revert();
      machineWhir.stop();
    };
  }, []);

  const handleFiles = (files) => {
    if (!files || files.length === 0) return;
    if (phase === 'churning') return;
    const list = Array.from(files);
    setBinCount(list.filter((f) => f.name.endsWith('.bin')).length);
    beginChurn(() => loadFromFiles(list));
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const retry = () => {
    bubblePop.play();
    reset();
    setPhase('idle');
    setProgress(0);
    setLines([]);
  };

  const goContinue = () => {
    bubblePop.play();
    setPlayerName(name.trim().toUpperCase() || 'LEGEND');
    goTo('game');
  };

  // Replay path: the model is still in the store from the last run, so there's
  // no reason to make the player hunt down and re-drop the same files. Jump
  // straight to name entry. Dropping new files still works for a model swap —
  // which the wildcard pack needs, since it runs on the facilitators' model.
  const useLoadedModel = () => {
    bubblePop.play();
    setProgress(100);
    setLines(STAT_LINES);
    setPhase('complete');
  };

  return (
    <div ref={rootRef} className="relative flex h-full w-full flex-col items-center justify-start">
      <OceanScene bubbleCount={22} fishRows={3} jellies={3} />

      {/* Uploading is mid-flow — a wrong pack pick shouldn't be a dead end. */}
      <BackButton onBack={() => goTo('packSelect')} label="◀ PACKS" />

      <div className="relative z-10 flex w-full flex-col items-center overflow-y-auto px-4 pt-6 pb-24 no-scrollbar" style={{ maxHeight: '100vh' }}>
        <motion.h1
          initial={{ y: -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="font-bubble glow-cyan text-4xl md:text-6xl"
        >
          MEME CHURNER 3000
        </motion.h1>

        {/* Drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => phase !== 'churning' && fileInputRef.current?.click()}
          className="relative mt-5 grid w-[min(520px,86vw)] cursor-pointer place-items-center rounded-3xl py-8 text-center transition"
          style={{
            border: `3px dashed ${dragOver ? '#6fe4ff' : 'rgba(0,180,216,0.55)'}`,
            background: dragOver ? 'rgba(0,180,216,0.10)' : 'rgba(0,180,216,0.03)',
          }}
        >
          {/* Ingredient burst on complete */}
          <AnimatePresence>
            {phase === 'complete' &&
              INGREDIENTS.map((ing, idx) => {
                const angle = (idx / INGREDIENTS.length) * Math.PI * 2;
                return (
                  <motion.span
                    key={ing + idx}
                    className="pointer-events-none absolute text-3xl"
                    initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
                    animate={{
                      x: Math.cos(angle) * 220,
                      y: Math.sin(angle) * 130,
                      opacity: [0, 1, 1, 0.9],
                      scale: [0, 1.2, 1],
                      rotate: 360,
                    }}
                    transition={{ duration: 1.4, delay: idx * 0.04, ease: 'easeOut' }}
                  >
                    {ing}
                  </motion.span>
                );
              })}
          </AnimatePresence>

          <motion.div
            className="grid h-12 w-12 place-items-center rounded-xl bg-[#3b6bd6] text-2xl text-white"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
          >
            ⬇
          </motion.div>
          <p className="font-bubble glow-cyan mt-3 text-xl md:text-2xl">DRAG MODEL FILES HERE</p>
          <p className="font-pixel mt-2 text-[9px] text-white/45">
            model.json + 3 × .bin + class_names.json · OR CLICK
          </p>
          {binCount > 0 && (
            <p
              className={`font-pixel mt-2 text-[9px] ${
                binCount === 3 ? 'text-[var(--algae-green)]' : 'text-[var(--coral-red)]'
              }`}
            >
              {binCount === 3
                ? '✓ 3 / 3 WEIGHT SHARDS DETECTED'
                : `⚠ ${binCount} / 3 WEIGHT SHARDS — NEED ALL 3 .bin FILES`}
            </p>
          )}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".json,.bin"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {/* Machine body */}
        <div className="machine-body metal-panel relative mt-6 w-[min(720px,90vw)] p-5">
          <span className="bolt" style={{ top: 8, left: 8 }} />
          <span className="bolt" style={{ top: 8, right: 8 }} />
          <span className="bolt" style={{ bottom: 8, left: 8 }} />
          <span className="bolt" style={{ bottom: 8, right: 8 }} />

          <div className="flex items-stretch gap-4">
            {/* Gauges + gear */}
            <div className="flex flex-col items-center justify-between gap-3">
              {[0, 1].map((g) => (
                <div
                  key={g}
                  className="relative grid h-14 w-14 place-items-center rounded-full"
                  style={{
                    background: 'radial-gradient(circle at 40% 30%, #e9eef5, #aeb9c8 70%, #6c7789)',
                    boxShadow: 'inset 0 0 6px rgba(0,0,0,0.5), 0 0 6px rgba(0,0,0,0.4)',
                  }}
                >
                  <span
                    className="gauge-needle absolute bottom-1/2 h-5 w-[3px] origin-bottom rounded bg-[#c0392b]"
                    style={{ transform: `rotate(${g ? -20 : 30}deg)` }}
                  />
                  <span className="absolute h-1.5 w-1.5 rounded-full bg-[#333]" />
                </div>
              ))}
            </div>

            <div className="relative grid place-items-center">
              {/* steam */}
              <span className="steam pointer-events-none absolute -top-1 left-2 text-lg opacity-0">💨</span>
              <span className="steam pointer-events-none absolute -top-1 right-2 text-lg opacity-0">💨</span>
              <div
                className="grid h-24 w-24 place-items-center rounded-full"
                style={{ background: '#0c1420', boxShadow: 'inset 0 0 12px rgba(0,0,0,0.8)' }}
              >
                <span className="gear-outer absolute text-5xl opacity-40">⚙️</span>
                <span className="gear-inner text-4xl">⚙️</span>
              </div>
            </div>

            {/* CRT terminal */}
            <div className="crt flex-1 p-3 font-pixel text-[9px] leading-[1.9] md:text-[10px]">
              {(phase === 'idle' ? ['> AWAITING MODEL FILES...'] : lines).map((l, i) => (
                <div key={i}>
                  <span className="opacity-70">›</span> {l}
                </div>
              ))}
              {phase === 'churning' && <span className="inline-block h-3 w-2 animate-pulse bg-[#7dffc0]" />}
            </div>
          </div>

          {/* segmented ticks */}
          <div className="mt-4 flex gap-[3px]">
            {Array.from({ length: 32 }).map((_, i) => (
              <div
                key={i}
                className="h-3 flex-1 rounded-sm"
                style={{
                  background:
                    (i / 32) * 100 <= progress ? 'rgba(6,214,160,0.6)' : 'rgba(255,255,255,0.06)',
                }}
              />
            ))}
          </div>

          {/* Power bar */}
          <div className="mt-3 flex items-center gap-3">
            <span className="font-pixel text-[8px] leading-[1.4] text-[var(--patty-gold)]">
              MEME
              <br />
              POWER
              <br />
              OUT ›
            </span>
            <div
              className="relative h-8 flex-1 overflow-hidden rounded-lg border-2"
              style={{ borderColor: 'var(--patty-gold)', background: '#1a1205' }}
            >
              {/* scaleX, not width — a GSAP tween drives `progress` at ~60Hz */}
              <div
                className="h-full w-full origin-left rounded-md"
                style={{
                  transform: `scaleX(${Math.max(0, Math.min(1, progress / 100))})`,
                  transition: 'transform 200ms linear',
                  willChange: 'transform',
                  background: 'linear-gradient(90deg, #f4c430, #f4a261 55%, #e63946)',
                }}
              />
              <span className="font-pixel absolute inset-0 grid place-items-center text-[10px] text-white drop-shadow">
                {progress}%
              </span>
            </div>
          </div>
        </div>

        {/* Status + action */}
        <div className="mt-6 grid place-items-center">
          {phase === 'complete' && (
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mb-4 flex flex-col items-center gap-4"
            >
              <p className="font-bubble glow-green text-2xl md:text-3xl">MODEL LOADED ✓</p>
              <div className="flex flex-col items-center gap-2">
                <label
                  htmlFor="churner-name"
                  className="font-pixel text-[9px] tracking-widest text-[var(--patty-gold)]"
                >
                  ENTER YOUR MEME NAME
                </label>
                <input
                  id="churner-name"
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 14))}
                  onKeyDown={(e) => e.key === 'Enter' && goContinue()}
                  placeholder="LEGEND"
                  spellCheck={false}
                  autoComplete="off"
                  className="font-pixel w-[240px] rounded-xl bg-black/40 px-4 py-3 text-center text-sm uppercase tracking-widest text-white outline-none focus:ring-2"
                  style={{ border: '2px solid var(--teal-glow)' }}
                />
              </div>
            </motion.div>
          )}
          {phase === 'error' && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-pixel glow-red mb-4 max-w-md text-center text-[10px] leading-relaxed"
            >
              ERROR: MODEL CORRUPTED. RE-UPLOAD FILES.
              {error ? <span className="block mt-2 text-white/40">({error})</span> : null}
            </motion.p>
          )}

          {phase === 'complete' ? (
            <button onClick={goContinue} className="pill pill-green px-10 py-4 text-xl">
              CONTINUE ▶
            </button>
          ) : phase === 'error' ? (
            <button onClick={retry} className="pill pill-red px-10 py-4 text-lg">
              ↻ TRY AGAIN
            </button>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <button
                onClick={() => phase !== 'churning' && fileInputRef.current?.click()}
                disabled={phase === 'churning'}
                className="pill pill-gold px-10 py-4 text-xl"
              >
                {phase === 'churning' ? 'CHURNING...' : '▶ START CHURN'}
              </button>

              {loadedModel && phase === 'idle' && (
                <button
                  onClick={useLoadedModel}
                  className="font-pixel rounded-full px-6 py-3 text-[9px] tracking-widest text-white/60 transition hover:bg-white/10 hover:text-white"
                  style={{
                    border: '1.5px solid rgba(255,255,255,0.18)',
                    background: 'rgba(255,255,255,0.04)',
                  }}
                >
                  ⚡ USE LOADED MODEL ▶
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
