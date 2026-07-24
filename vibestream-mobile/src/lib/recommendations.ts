import type { Track } from "@/types/music";

/**
 * A deliberately simple "Made for you" recommender: tally how often each
 * genre/mood tag appears across the guest's recent history + liked songs,
 * then score every other catalog track by how many of its tags overlap
 * with those top affinities. No server, no account, no ML — just enough
 * signal, computed client-side from data that's already in localStorage,
 * to make the homepage feel personalized after a few plays.
 *
 * Swapping this for a real recommendation service later is a drop-in
 * replacement: it still just needs to return `Track[]`.
 */
export function computeForYouMix(
  historyTrackIds: string[],
  favoriteTrackIds: string[],
  library: Record<string, Track>,
  limit = 10
): Track[] {
  const seedIds = [...new Set([...historyTrackIds, ...favoriteTrackIds])];
  const seedTracks = seedIds.map((id) => library[id]).filter((t): t is Track => !!t);

  const tagWeight = new Map<string, number>();
  for (const track of seedTracks) {
    for (const tag of [...(track.genres ?? []), ...(track.moods ?? [])]) {
      tagWeight.set(tag, (tagWeight.get(tag) ?? 0) + 1);
    }
  }

  // No listening signal yet (brand-new guest) — nothing to personalize.
  if (tagWeight.size === 0) return [];

  const alreadySeeded = new Set(seedIds);
  const candidates = Object.values(library).filter((t) => !alreadySeeded.has(t.id));

  const scored = candidates
    .map((track) => {
      const tags = [...(track.genres ?? []), ...(track.moods ?? [])];
      const score = tags.reduce((sum, tag) => sum + (tagWeight.get(tag) ?? 0), 0);
      return { track, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.track);
}
