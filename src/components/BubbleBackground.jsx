import { memo, useMemo } from 'react';

/**
 * Renders a field of CSS-animated bubbles floating from bottom to top.
 * Pure CSS animation (see .bubble / floatUp in index.css).
 */
function BubbleBackground({ count = 26 }) {
  const bubbles = useMemo(
    () =>
      Array.from({ length: count }).map(() => {
        const size = 8 + Math.random() * 32; // 8px - 40px
        return {
          size,
          left: Math.random() * 100, // %
          duration: 4 + Math.random() * 8, // 4s - 12s
          delay: Math.random() * 8, // 0s - 8s
        };
      }),
    [count]
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {bubbles.map((b, i) => (
        <span
          key={i}
          className="bubble"
          style={{
            width: `${b.size}px`,
            height: `${b.size}px`,
            left: `${b.left}%`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export default memo(BubbleBackground);
