import type { Track } from "@/types/music";
import { mulberry32, weightedSampleWithoutReplacement } from "@/lib/prng";

/**
 * Direct port of the web app's `lib/radio.ts` — same similarity/weighting
 * math, same API shape. See that file's comments for the full reasoning;
 * duplicated here rather than imported since mobile and web are separate
 * projects with no shared package (see the mobile README).
 */

const RECENT_REPEAT_WINDOW = 6; // don't replay a track again within this many picks

/** Jaccard-ish overlap between two tag sets, weighted so shared genres count for more than shared moods. */
function similarityScore(seedTags: { genres: string[]; moods: string[] }, candidate: Track): number {
  const candidateGenres = candidate.genres ?? [];
  const candidateMoods = candidate.moods ?? [];
  const genreOverlap = candidateGenres.filter((g) => seedTags.genres.includes(g)).length;
  const moodOverlap = candidateMoods.filter((m) => seedTags.moods.includes(m)).length;
  return genreOverlap * 3 + moodOverlap;
}

interface RadioSeed {
  genres: string[];
  moods: string[];
  /** When radio was started from an artist (or a track), their tracks get a same-artist boost so radio doesn't drift away from the thing you asked for. */
  anchorArtistId?: string;
}

function seedFromTrack(track: Track): RadioSeed {
  return { genres: track.genres ?? [], moods: track.moods ?? [], anchorArtistId: track.artistId };
}

function seedFromArtistTracks(artistTracks: Track[], artistId: string): RadioSeed {
  const genres = new Set<string>();
  const moods = new Set<string>();
  for (const t of artistTracks) {
    (t.genres ?? []).forEach((g) => genres.add(g));
    (t.moods ?? []).forEach((m) => moods.add(m));
  }
  return { genres: [...genres], moods: [...moods], anchorArtistId: artistId };
}

/** Scores + weights the full library against a seed, excluding ids already used. */
function weightCandidates(seed: RadioSeed, library: Record<string, Track>, excludeIds: Set<string>) {
  return Object.values(library)
    .filter((t) => !excludeIds.has(t.id))
    .map((track) => {
      const base = similarityScore(seed, track);
      const artistBoost = track.artistId && track.artistId === seed.anchorArtistId ? 2 : 0;
      return { item: track, weight: base + artistBoost + 1 };
    });
}

/** Builds the first batch of an endless radio queue, seeded from a single track. */
export function buildRadioQueueFromTrack(
  seedTrack: Track,
  library: Record<string, Track>,
  count = 15
): Track[] {
  const seed = seedFromTrack(seedTrack);
  const rng = mulberry32(Date.now() ^ hashLike(seedTrack.id));
  const excluded = new Set([seedTrack.id]);
  const picks = weightedSampleWithoutReplacement(weightCandidates(seed, library, excluded), count - 1, rng);
  return [seedTrack, ...picks];
}

/** Builds the first batch of an endless radio queue, seeded from everything by one artist. */
export function buildRadioQueueFromArtist(
  artistId: string,
  artistTracks: Track[],
  library: Record<string, Track>,
  count = 15
): Track[] {
  const seed = seedFromArtistTracks(artistTracks, artistId);
  const rng = mulberry32(Date.now() ^ hashLike(artistId));
  const excluded = new Set(artistTracks.map((t) => t.id));
  const rest = weightedSampleWithoutReplacement(
    weightCandidates(seed, library, excluded),
    Math.max(0, count - artistTracks.length),
    rng
  );
  return [...artistTracks.slice(0, Math.min(3, artistTracks.length)), ...rest];
}

/**
 * Called as an existing radio queue runs low. Re-derives the seed from
 * whichever tracks have played most recently (so radio "drifts" naturally
 * over a long session instead of looping the same similarity profile
 * forever), and avoids repeating anything from the last few picks.
 */
export function extendRadioQueue(
  recentQueueTrackIds: string[],
  library: Record<string, Track>,
  count = 10
): Track[] {
  const recentTracks = recentQueueTrackIds
    .slice(-5)
    .map((id) => library[id])
    .filter((t): t is Track => !!t);
  if (recentTracks.length === 0) return [];

  const genres = new Set<string>();
  const moods = new Set<string>();
  for (const t of recentTracks) {
    (t.genres ?? []).forEach((g) => genres.add(g));
    (t.moods ?? []).forEach((m) => moods.add(m));
  }
  const seed: RadioSeed = { genres: [...genres], moods: [...moods] };

  const rng = mulberry32(Date.now());
  const excluded = new Set(recentQueueTrackIds.slice(-RECENT_REPEAT_WINDOW));
  return weightedSampleWithoutReplacement(weightCandidates(seed, library, excluded), count, rng);
}

function hashLike(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) hash = (Math.imul(31, hash) + input.charCodeAt(i)) | 0;
  return hash;
}
