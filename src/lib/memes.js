/**
 * Meme image system.
 *
 * Real images live in public/packs/{pack}/ and are probed (via Image() preload)
 * to find which actually exist. When a pack has NO images for an expression, we
 * fall back to a big emoji so the game always runs, even with an empty folder.
 *
 * Naming is deliberately FORGIVING. The documented pattern is
 * `{expression}_{n}.{ext}` (what the monkey pack uses), but people drop files in
 * straight from a sticker exporter — the spongebob pack arrived as `angry11.webp`
 * — and a whole pack silently degrading to emoji because of a missing underscore
 * is a terrible failure mode. So each slot tries several stem spellings.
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

// Accepted filename stems for slot `n`, most-canonical first. `angry_1` is the
// documented form; the rest cover what real sticker exports actually look like.
const STEM_PATTERNS = [
  (e, n) => `${e}_${n}`, // angry_1  <- documented (monkey pack)
  (e, n) => `${e}${n}`, // angry1
  (e, n) => `${e}_0${n}`, // angry_01
  (e, n) => `${e}${n}${n}`, // angry11 <- spongebob pack
  (e, n) => (n === 1 ? `${e}` : null), // angry    (single image, slot 1 only)
];

// cache: `${pack}/${expression}` -> string[] of existing paths (may be empty)
const cache = new Map();

// A pack is named consistently throughout, so the stem pattern only has to be
// discovered once (worst case 20 probes) and every other expression in that pack
// reuses it. Without this, an unusual naming scheme costs those 20 probes five
// times over.
const packPattern = new Map(); // pack -> stem fn

function urlFor(pack, stem, ext) {
  // Filenames may contain spaces (e.g. "will smith.jpg") — encode the basename
  // only, never the slashes.
  return `/packs/${pack}/${encodeURIComponent(stem)}.${ext}`;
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
 *
 * Slots are walked in order and we STOP at the first gap. The old version fired
 * every slot x every extension unconditionally — ~80 failed requests per pack,
 * which buried real errors in a wall of 404s. Once slot 1 resolves we also lock
 * in the stem pattern it matched, so slot 2 costs 4 probes instead of 20.
 */
export async function getMemeImages(pack, expression) {
  const key = `${pack}/${expression}`;
  if (cache.has(key)) return cache.get(key);

  // Try this pack's known pattern first; fall back to the full list if it turns
  // up nothing (a pack with genuinely mixed naming).
  const known = packPattern.get(pack);

  const findSlot = async (n, patterns) => {
    for (const pattern of patterns) {
      const stem = pattern(expression, n);
      if (!stem) continue;
      for (const ext of EXTENSIONS) {
        const url = urlFor(pack, stem, ext);
        // eslint-disable-next-line no-await-in-loop
        if (await probe(url)) return { url, pattern };
      }
    }
    return null;
  };

  const existing = [];
  let first = known ? await findSlot(1, [known]) : null;
  if (!first) first = await findSlot(1, STEM_PATTERNS);

  if (first) {
    packPattern.set(pack, first.pattern);
    existing.push(first.url);

    // Slots are consecutive — stop at the first gap rather than probing all 5.
    for (let n = 2; n <= MAX_PER_EXPRESSION; n += 1) {
      // eslint-disable-next-line no-await-in-loop
      const next = await findSlot(n, [first.pattern]);
      if (!next) break;
      existing.push(next.url);
    }
  }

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
