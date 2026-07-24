/**
 * A tiny seeded PRNG (mulberry32) and weighted-sampling helpers.
 *
 * Direct port of the web app's `lib/prng.ts` — pure functions with zero
 * DOM/browser dependency, so the mobile and web apps share the exact same
 * radio/recommendation math bit-for-bit. Keep the two in sync by hand if
 * either changes; there's no shared package between the two projects (see
 * the mobile README's "What's shared" table).
 *
 * Why not just `Math.random()`: Discover Weekly needs to be *stable for
 * the week* (reload the app Tuesday and Thursday, get the same mix) but
 * *different from last week* — that means seeding off something like the
 * ISO week number rather than true randomness. Radio mode wants the
 * opposite property (fresh variety every time you start it), so it seeds
 * off `Date.now()` instead. Same underlying generator, different seed
 * strategy per caller.
 */

/** Deterministic 32-bit PRNG. Same seed always produces the same sequence. */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hashes an arbitrary string to a 32-bit int, for turning e.g. "2026-W29" into a PRNG seed. */
export function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (Math.imul(31, hash) + input.charCodeAt(i)) | 0;
  }
  return hash;
}

/** The current ISO-8601 week, e.g. "2026-W29" — stable all week, changes every Monday. */
export function currentIsoWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

/**
 * Weighted sampling *without* replacement, using a supplied RNG. Items with
 * higher weight are more likely to be picked earlier, but every item with
 * weight > 0 has a nonzero chance — unlike a plain top-N-by-score sort,
 * which always returns the exact same tracks in the exact same order.
 * That variety is the whole point of using this over a simpler sort for
 * anything the guest will see repeatedly (Discover Weekly, Radio mode).
 */
export function weightedSampleWithoutReplacement<T>(
  items: { item: T; weight: number }[],
  count: number,
  rng: () => number
): T[] {
  const pool = items.filter((i) => i.weight > 0).map((i) => ({ ...i }));
  const picked: T[] = [];

  while (picked.length < count && pool.length > 0) {
    const totalWeight = pool.reduce((sum, i) => sum + i.weight, 0);
    if (totalWeight <= 0) break;
    let roll = rng() * totalWeight;
    let index = 0;
    for (; index < pool.length; index++) {
      roll -= pool[index]!.weight;
      if (roll <= 0) break;
    }
    const chosenIndex = Math.min(index, pool.length - 1);
    picked.push(pool[chosenIndex]!.item);
    pool.splice(chosenIndex, 1);
  }
  return picked;
}
