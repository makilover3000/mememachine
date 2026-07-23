/**
 * Wildcard "mystery mode" data.
 *
 * The wildcard pack runs on a model the facilitators trained on their own meme
 * poses — its 5 classes are the MEMES themselves (drake, will smith, ...), NOT
 * emotions. The player never sees the meme up front, only a text CLUE inside the
 * screen, and must figure out which pose to strike. The moment the model is 90%
 * sure, the meme photo is revealed as the reward.
 *
 * Clues live in public/packs/wildcard/clues.json — a flat array, one entry per
 * round:
 *   [
 *     { "clue": "duo pose, drake", "class": "drake",
 *       "image": "drake.jpg", "focus": "center", "name": "Iceman" },
 *     ...5 total
 *   ]
 *   - clue  : the text shown inside the black screen (the only hint).
 *   - class : which model class this round scores. Matched by NAME (see
 *             resolveClassIndex) so row order does not matter.
 *   - image : reveal file in packs/wildcard/ (optional — emoji fallback if absent).
 *   - focus : optional CSS object-position for the reveal crop, e.g. "center 30%".
 *   - name  : short punchline label flashed on the reveal. Never used for matching.
 *
 * If `class` is missing or unmatchable we fall back to row order (row N = the
 * model's Nth class). The file itself is optional too: without it we generate a
 * generic mystery round per class so wildcard still plays.
 */

let cache; // undefined = not fetched, null = no file, array = raw rows

/** Fetch the raw clue rows (flat array, or a { rounds: [...] } wrapper). */
export async function getClues() {
  if (cache !== undefined) return cache;
  try {
    const res = await fetch('/packs/wildcard/clues.json', { cache: 'no-cache' });
    if (!res.ok) {
      cache = null;
      return null;
    }
    const data = await res.json();
    const rows = Array.isArray(data) ? data : Array.isArray(data?.rounds) ? data.rounds : null;
    cache = rows && rows.length ? rows : null;
  } catch {
    cache = null;
  }
  return cache;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalizeClue(row, i) {
  return {
    text: row.clue || `Guess mystery meme #${i + 1}`,
    // encodeURIComponent because filenames legitimately contain spaces
    // ("will smith.jpg") — an unencoded space makes the reveal 404 silently.
    image: row.image ? `/packs/wildcard/${encodeURIComponent(row.image)}` : null,
    focus: row.focus || 'center',
    name: row.name || `MEME ${i + 1}`,
  };
}

/** Loose name compare: "will smith" == "will_smith" == "WillSmith". */
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Map each clue row to the model class it scores, BY NAME.
 *
 * Positional mapping is a silent-failure trap: if the facilitators' export lists
 * its classes in a different order than clues.json, the player strikes the Drake
 * pose while the meter reads a different class and the round just never passes.
 * Matching on the class name removes the ordering dependency entirely.
 *
 * All-or-nothing: a partial match (some rows by name, some by position) could
 * point two rows at the same class, which is worse than either scheme alone. So
 * if any row fails to resolve we fall back to pure positional and warn with the
 * model's real class list, which is the one thing needed to fix the JSON.
 */
function resolveClassIndices(rows, classNames) {
  const byName = rows.map((row) => classNames.findIndex((c) => norm(c) === norm(row.class)));

  if (byName.every((i) => i >= 0)) return byName;

  console.warn(
    '[wildcard] Falling back to clues.json row order — could not match every "class" by name.\n' +
      `  model class_names : ${JSON.stringify(classNames)}\n` +
      `  clues.json classes: ${JSON.stringify(rows.map((r) => r.class ?? null))}\n` +
      '  Set each row\'s "class" to its exact class name to make order irrelevant.'
  );
  return rows.map((_, i) => i);
}

/**
 * Build the shuffled wildcard round order.
 * Returns [{ classIndex, clue }]:
 *   classIndex : which model class this round reads confidence from.
 *   clue       : { text, image, name }
 */
export async function buildWildcardRounds(classNames) {
  const rows = await getClues();
  const count = classNames.length || 5;

  let rounds;
  if (rows) {
    const indices = resolveClassIndices(rows, classNames);
    rounds = rows.map((row, i) => ({
      classIndex: indices[i],
      clue: normalizeClue(row, i),
    }));
  } else {
    // No file -> one generic mystery round per class so it still plays.
    rounds = Array.from({ length: count }, (_, i) => ({
      classIndex: i,
      clue: normalizeClue({}, i),
    }));
  }

  return shuffle(rounds);
}
