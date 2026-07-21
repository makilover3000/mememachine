import { memo, useMemo } from 'react';
import BubbleBackground from './BubbleBackground.jsx';

const FISH = ['🐟', '🐠', '🐡'];

/**
 * Full-screen underwater scene wrapper: ocean gradient + caustics + bubbles +
 * drifting jellyfish + swimming fish rows + a seaweed/coral/shell sand strip.
 * Place as the first child of every screen (position: absolute, behind content).
 */
function OceanScene({ bubbleCount = 26, fishRows = 2, jellies = 3 }) {
  const fish = useMemo(
    () =>
      Array.from({ length: fishRows }).map(() => ({
        top: 10 + Math.random() * 60,
        duration: 16 + Math.random() * 16,
        delay: -Math.random() * 20,
        emoji: FISH[Math.floor(Math.random() * FISH.length)],
        size: 22 + Math.random() * 16,
        reverse: Math.random() > 0.5, // some swim right->left instead
      })),
    [fishRows]
  );

  const jelly = useMemo(
    () =>
      Array.from({ length: jellies }).map(() => ({
        left: Math.random() * 92,
        top: 12 + Math.random() * 55,
        delay: -Math.random() * 6,
        size: 26 + Math.random() * 22,
      })),
    [jellies]
  );

  return (
    <div className="ocean-bg caustics absolute inset-0 overflow-hidden" aria-hidden>
      <BubbleBackground count={bubbleCount} />

      {/* Jellyfish */}
      {jelly.map((j, i) => (
        <span
          key={`j${i}`}
          className="jelly absolute"
          style={{
            left: `${j.left}%`,
            top: `${j.top}%`,
            fontSize: `${j.size}px`,
            animationDelay: `${j.delay}s`,
          }}
        >
          🪼
        </span>
      ))}

      {/* Swimming fish */}
      {fish.map((f, i) => (
        <span
          key={`f${i}`}
          className={`fish ${f.reverse ? 'fish-rev' : ''}`}
          style={{
            top: `${f.top}%`,
            fontSize: `${f.size}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        >
          {f.emoji}
        </span>
      ))}

      {/* Sand + seaweed / coral / shell strip */}
      <div className="absolute bottom-0 left-0 right-0 h-[16vh]">
        <svg
          className="absolute bottom-0 left-0 w-full"
          height="120"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
        >
          <path
            d="M0,60 C240,20 480,90 720,60 C960,30 1200,80 1440,50 L1440,120 L0,120 Z"
            fill="#0b1b2c"
          />
          <path
            d="M0,80 C240,55 480,100 720,80 C960,60 1200,95 1440,75 L1440,120 L0,120 Z"
            fill="#08131f"
          />
        </svg>
        <div className="absolute bottom-2 left-0 right-0 flex items-end justify-between px-[4%] text-2xl md:text-3xl">
          <span className="seaweed">🌿</span>
          <span className="seaweed" style={{ animationDelay: '0.6s' }}>
            🌱
          </span>
          <span>🪸</span>
          <span className="text-xl opacity-80">🐚</span>
          <span className="seaweed" style={{ animationDelay: '1.1s' }}>
            🌿
          </span>
          <span className="seaweed" style={{ animationDelay: '0.3s' }}>
            🌱
          </span>
          <span>🪸</span>
        </div>
      </div>
    </div>
  );
}

// The whole scene is CSS-animated and prop-stable — never re-render it because
// something else on the screen changed.
export default memo(OceanScene);
