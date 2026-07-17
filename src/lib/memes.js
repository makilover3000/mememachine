/**
 * Meme image system.
 *
 * Real images live in public/packs/{pack}/{expression}_{n}.png (n = 1..5).
 * We probe which numbered files actually exist (via Image() preload) and cache
 * the result. When a pack has NO images for an expression, we fall back to a
 * big emoji so the game always runs, even with an empty assets folder.
 */

export const EXPRESSION_EMOJI = {
  shocked: '😱',
  unimpressed: '😒',
  excited: '🤩',
  angry: '😠',
  neutral: '😐',
};

const MAX_PER_EXPRESSION = 5;

// cache: `${pack}/${expression}` -> string[] of existing paths (may be empty)
const cache = new Map();

function memePath(pack, expression, n) {
  return `/packs/${pack}/${expression}_${n}.png`;
}

function probe(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

/**
 * Returns array of existing image paths for a pack+expression (may be empty).
 * Cached after first probe.
 */
export async function getMemeImages(pack, expression) {
  const key = `${pack}/${expression}`;
  if (cache.has(key)) return cache.get(key);

  const candidates = Array.from({ length: MAX_PER_EXPRESSION }, (_, i) =>
    memePath(pack, expression, i + 1)
  );
  const results = await Promise.all(candidates.map(probe));
  const existing = candidates.filter((_, i) => results[i]);
  cache.set(key, existing);
  return existing;
}

/**
 * Picks a random meme for a pack+expression. Returns a descriptor:
 *   { type: 'image', src } | { type: 'emoji', emoji }
 */
export async function getRandomMeme(pack, expression) {
  const images = await getMemeImages(pack, expression);
  if (images.length > 0) {
    const src = images[Math.floor(Math.random() * images.length)];
    return { type: 'image', src };
  }
  return { type: 'emoji', emoji: EXPRESSION_EMOJI[expression] || '🎴' };
}

/** Synchronous best-effort for spin flicker frames: emoji if unknown. */
export function emojiFor(expression) {
  return EXPRESSION_EMOJI[expression] || '🎴';
}
