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
const EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp']; // participants may drop any of these

// cache: `${pack}/${expression}` -> string[] of existing paths (may be empty)
const cache = new Map();

function memePaths(pack, expression, n) {
  return EXTENSIONS.map((ext) => `/packs/${pack}/${expression}_${n}.${ext}`);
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

  // For each slot 1..N, probe every extension and keep the first that exists.
  const found = await Promise.all(
    Array.from({ length: MAX_PER_EXPRESSION }, async (_, i) => {
      for (const url of memePaths(pack, expression, i + 1)) {
        // eslint-disable-next-line no-await-in-loop
        if (await probe(url)) return url;
      }
      return null;
    })
  );
  const existing = found.filter(Boolean);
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
