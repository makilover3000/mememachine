import { createClient } from '@supabase/supabase-js';

/**
 * Leaderboard backend.
 *
 * If VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are present, we use a real
 * Supabase project (table `scores`) with real-time subscriptions. Otherwise we
 * transparently fall back to localStorage so the whole game runs with zero
 * config. The public API (submitScore / fetchScores / subscribeScores) is
 * identical either way.
 *
 * Supabase table:
 *   create table scores (
 *     id uuid default gen_random_uuid() primary key,
 *     player_name text not null,
 *     total_score integer not null,
 *     game_mode text not null,
 *     time_seconds integer,
 *     pack text,
 *     created_at timestamp default now()
 *   );
 */

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(URL && KEY);

export const supabase = isSupabaseConfigured ? createClient(URL, KEY) : null;

const LS_KEY = 'mm3000_scores';

// ---- localStorage fallback helpers ----
function lsRead() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  } catch {
    return [];
  }
}
function lsWrite(rows) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(rows));
  } catch {
    /* noop */
  }
}

// simple in-tab pub/sub for the fallback so the leaderboard updates live
const listeners = new Set();
function lsNotify(row) {
  listeners.forEach((cb) => cb(row));
}

// Seed a few Bikini Bottom legends the first time, so the board isn't empty.
function seedIfEmpty() {
  const rows = lsRead();
  if (rows.length) return;
  const seed = [
    { player_name: 'SPONGEBOB', total_score: 10, game_mode: 'speedrun', pack: 'spongebob' },
    { player_name: 'PATRICK', total_score: 8, game_mode: 'freeplay', pack: 'wildcard' },
    { player_name: 'SANDY', total_score: 8, game_mode: 'accuracy', pack: 'monkey' },
    { player_name: 'SQUIDWARD', total_score: 6, game_mode: 'freeplay', pack: 'spongebob' },
    { player_name: 'PLANKTON', total_score: 4, game_mode: 'speedrun', pack: 'wildcard' },
  ].map((r, i) => ({
    id: `seed-${i}`,
    time_seconds: r.game_mode === 'speedrun' ? 20 + i * 4 : null,
    created_at: new Date(Date.now() - (5 - i) * 60000).toISOString(),
    ...r,
  }));
  lsWrite(seed);
}

/**
 * Insert a score. Returns { error }.
 */
export async function submitScore(playerName, totalScore, gameMode, timeSeconds, pack) {
  const row = {
    player_name: playerName || 'ANON',
    total_score: totalScore,
    game_mode: gameMode,
    time_seconds: timeSeconds || null,
    pack: pack || null,
  };

  if (isSupabaseConfigured) {
    const { error } = await supabase.from('scores').insert(row);
    return { error };
  }

  // fallback
  const rows = lsRead();
  const full = { id: `local-${Date.now()}`, created_at: new Date().toISOString(), ...row };
  rows.push(full);
  lsWrite(rows);
  lsNotify(full);
  return { error: null };
}

/**
 * Fetch top scores (desc by total_score). Returns array.
 */
export async function fetchScores(limit = 20) {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('scores')
      .select('*')
      .order('total_score', { ascending: false })
      .limit(limit);
    return data || [];
  }
  seedIfEmpty();
  return lsRead()
    .sort((a, b) => b.total_score - a.total_score)
    .slice(0, limit);
}

/**
 * Subscribe to new scores. Calls onInsert(row) for each new row.
 * Returns an unsubscribe function.
 */
export function subscribeScores(onInsert) {
  if (isSupabaseConfigured) {
    const channel = supabase
      .channel('scores')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'scores' },
        (payload) => onInsert(payload.new)
      )
      .subscribe();
    return () => supabase.removeChannel(channel);
  }
  listeners.add(onInsert);
  return () => listeners.delete(onInsert);
}
