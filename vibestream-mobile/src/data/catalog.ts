import type { Album, Artist, Playlist, Track } from "@/types/music";

/**
 * Phase 2's browse/discovery surfaces (home rails, artist/album pages,
 * curated playlists) all read from this static catalog. Nothing here is
 * backend-specific — swapping it for a real Supabase fetch later means
 * replacing these arrays with query results; every page and component
 * downstream already consumes plain `Track[]` / `Album[]` / etc.
 *
 * Audio for every track points at SoundHelix's long-standing public demo
 * MP3s so playback works end-to-end with zero backend.
 */

const SOUNDHELIX = (n: number) => `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;

export const artists: Artist[] = [
  {
    id: "artist-soundhelix",
    name: "SoundHelix Collective",
    genres: ["Electronic"],
    bio: "A rotating cast of producers experimenting with modular synthesis and long-form grooves.",
  },
  {
    id: "artist-nomad",
    name: "Nomad Deck",
    genres: ["Indie", "Folk"],
    bio: "Warm, guitar-led indie folk written for long drives and longer nights.",
  },
  {
    id: "artist-lantern",
    name: "Lantern District",
    genres: ["Dream Pop"],
    bio: "Hazy, reverb-soaked dream pop out of a converted warehouse studio.",
  },
  {
    id: "artist-echovalley",
    name: "Echo Valley",
    genres: ["Ambient"],
    bio: "Slow-moving ambient textures built for focus and quiet mornings.",
  },
  {
    id: "artist-crimson",
    name: "Crimson Static",
    genres: ["Rock"],
    bio: "Riff-forward rock with a soft spot for a good key change.",
  },
  {
    id: "artist-velvet",
    name: "Velvet Atlas",
    genres: ["Jazz", "Lo-fi"],
    bio: "Late-night jazz-inflected lo-fi, recorded mostly after midnight.",
  },
];

interface RawTrack {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  trackNumber: number;
  duration: number;
  src: string;
  genres: string[];
  moods: string[];
}

const rawTracks: RawTrack[] = [
  { id: "t-midnight-static", title: "Midnight Static", artistId: "artist-soundhelix", albumId: "album-frequencies", trackNumber: 1, duration: 434, src: SOUNDHELIX(1), genres: ["Electronic"], moods: ["Focus", "Chill"] },
  { id: "t-glass-horizon", title: "Glass Horizon", artistId: "artist-soundhelix", albumId: "album-frequencies", trackNumber: 2, duration: 359, src: SOUNDHELIX(2), genres: ["Electronic"], moods: ["Chill"] },
  { id: "t-low-tide", title: "Low Tide", artistId: "artist-nomad", albumId: "album-coastal", trackNumber: 1, duration: 184, src: SOUNDHELIX(3), genres: ["Indie", "Folk"], moods: ["Chill", "Sad"] },
  { id: "t-analog-bloom", title: "Analog Bloom", artistId: "artist-nomad", albumId: "album-coastal", trackNumber: 2, duration: 273, src: SOUNDHELIX(4), genres: ["Indie", "Folk"], moods: ["Happy"] },
  { id: "t-paper-moon", title: "Paper Moon", artistId: "artist-lantern", albumId: "album-late-signals", trackNumber: 1, duration: 222, src: SOUNDHELIX(5), genres: ["Dream Pop"], moods: ["Chill", "Sad"] },
  { id: "t-static-bloom", title: "Static Bloom", artistId: "artist-lantern", albumId: "album-late-signals", trackNumber: 2, duration: 275, src: SOUNDHELIX(6), genres: ["Dream Pop"], moods: ["Happy"] },
  { id: "t-fog-line", title: "Fog Line", artistId: "artist-echovalley", albumId: "album-wide-open", trackNumber: 1, duration: 260, src: SOUNDHELIX(7), genres: ["Ambient"], moods: ["Focus"] },
  { id: "t-slow-drift", title: "Slow Drift", artistId: "artist-echovalley", albumId: "album-wide-open", trackNumber: 2, duration: 315, src: SOUNDHELIX(8), genres: ["Ambient"], moods: ["Focus", "Chill"] },
  { id: "t-ignition", title: "Ignition", artistId: "artist-crimson", albumId: "album-redline", trackNumber: 1, duration: 267, src: SOUNDHELIX(9), genres: ["Rock"], moods: ["Energetic", "Party"] },
  { id: "t-afterburn", title: "Afterburn", artistId: "artist-crimson", albumId: "album-redline", trackNumber: 2, duration: 285, src: SOUNDHELIX(10), genres: ["Rock"], moods: ["Energetic"] },
  { id: "t-blue-hour", title: "Blue Hour", artistId: "artist-velvet", albumId: "album-nightcap", trackNumber: 1, duration: 434, src: SOUNDHELIX(1), genres: ["Jazz", "Lo-fi"], moods: ["Chill", "Focus"] },
  { id: "t-after-hours-radio", title: "After Hours Radio", artistId: "artist-velvet", albumId: "album-nightcap", trackNumber: 2, duration: 359, src: SOUNDHELIX(2), genres: ["Jazz", "Lo-fi"], moods: ["Chill"] },
];

const albumMeta: { id: string; title: string; artistId: string; releaseYear: number }[] = [
  { id: "album-frequencies", title: "Frequencies Vol. 1", artistId: "artist-soundhelix", releaseYear: 2024 },
  { id: "album-coastal", title: "Coastal", artistId: "artist-nomad", releaseYear: 2025 },
  { id: "album-late-signals", title: "Late Signals", artistId: "artist-lantern", releaseYear: 2025 },
  { id: "album-wide-open", title: "Wide Open", artistId: "artist-echovalley", releaseYear: 2023 },
  { id: "album-redline", title: "Redline", artistId: "artist-crimson", releaseYear: 2026 },
  { id: "album-nightcap", title: "Nightcap", artistId: "artist-velvet", releaseYear: 2026 },
];

export const albums: Album[] = albumMeta.map((meta) => ({
  ...meta,
  trackIds: rawTracks.filter((t) => t.albumId === meta.id).map((t) => t.id),
}));

export const catalogTracks: Track[] = rawTracks.map((t, i) => {
  const album = albumMeta.find((a) => a.id === t.albumId)!;
  const artist = artists.find((a) => a.id === t.artistId)!;
  return {
    id: t.id,
    title: t.title,
    artist: artist.name,
    album: album.title,
    duration: t.duration,
    sourceType: "remote",
    src: t.src,
    artistId: t.artistId,
    albumId: t.albumId,
    trackNumber: t.trackNumber,
    genres: t.genres,
    moods: t.moods,
    addedAt: Date.now() - i * 1000 * 60 * 60 * 20,
    lyrics: "(Instrumental)",
  };
});

function playlist(
  id: string,
  name: string,
  description: string,
  trackIds: string[],
  daysAgo: number
): Playlist {
  const createdAt = Date.now() - daysAgo * 1000 * 60 * 60 * 24;
  return { id, name, description, trackIds, createdAt, updatedAt: createdAt, isUserCreated: false };
}

const byId = (id: string) => rawTracks.find((t) => t.id === id)!.id;

/** "Made for you" — algorithmic-feeling mixes, seeded from genre affinity. */
export const madeForYouPlaylists: Playlist[] = [
  playlist(
    "playlist-daily-mix-1",
    "Daily Mix 1",
    "SoundHelix Collective, Echo Valley and more",
    [byId("t-midnight-static"), byId("t-fog-line"), byId("t-slow-drift"), byId("t-blue-hour")],
    1
  ),
  playlist(
    "playlist-daily-mix-2",
    "Daily Mix 2",
    "Nomad Deck, Lantern District and more",
    [byId("t-low-tide"), byId("t-paper-moon"), byId("t-analog-bloom"), byId("t-static-bloom")],
    1
  ),
  playlist(
    "playlist-discover-weekly",
    "Discover Weekly",
    "Fresh picks based on the starter catalog",
    [byId("t-afterburn"), byId("t-after-hours-radio"), byId("t-glass-horizon"), byId("t-ignition")],
    0
  ),
];

/** "Popular playlists" — broad, genre/mood-themed collections. */
export const popularPlaylists: Playlist[] = [
  playlist(
    "playlist-chill-hits",
    "Chill Hits",
    "Laid-back tracks for slow afternoons",
    [byId("t-low-tide"), byId("t-paper-moon"), byId("t-blue-hour"), byId("t-fog-line"), byId("t-slow-drift")],
    12
  ),
  playlist(
    "playlist-indie-focus",
    "Indie Focus",
    "Guitar-forward indie and folk",
    [byId("t-low-tide"), byId("t-analog-bloom"), byId("t-paper-moon"), byId("t-static-bloom")],
    20
  ),
  playlist(
    "playlist-rock-classics",
    "Rock Classics",
    "Riffs, energy, repeat",
    [byId("t-ignition"), byId("t-afterburn")],
    30
  ),
  playlist(
    "playlist-late-night-jazz",
    "Late Night Jazz",
    "Velvet Atlas and friends, after midnight",
    [byId("t-blue-hour"), byId("t-after-hours-radio")],
    8
  ),
];

export const allCuratedPlaylists: Playlist[] = [...madeForYouPlaylists, ...popularPlaylists];

/** Genre tags shown as tiles on the home page, deep-linking to filtered search results. */
export const genreTags: string[] = [
  "Electronic",
  "Indie",
  "Folk",
  "Dream Pop",
  "Ambient",
  "Rock",
  "Jazz",
  "Lo-fi",
];

/** Mood tags shown as tiles on the home page, deep-linking to filtered search results. */
export const moodTags: string[] = ["Chill", "Focus", "Energetic", "Happy", "Sad", "Party"];

// ---- lookup helpers --------------------------------------------------------

export function getArtist(id: string): Artist | undefined {
  return artists.find((a) => a.id === id);
}

export function getAlbum(id: string): Album | undefined {
  return albums.find((a) => a.id === id);
}

export function tracksForAlbum(albumId: string): Track[] {
  const album = getAlbum(albumId);
  if (!album) return [];
  return album.trackIds
    .map((id) => catalogTracks.find((t) => t.id === id))
    .filter((t): t is Track => !!t)
    .sort((a, b) => (a.trackNumber ?? 0) - (b.trackNumber ?? 0));
}

export function tracksForArtist(artistId: string): Track[] {
  return catalogTracks.filter((t) => t.artistId === artistId);
}

export function albumsForArtist(artistId: string): Album[] {
  return albums.filter((a) => a.artistId === artistId);
}

export function newReleases(): Album[] {
  return [...albums].sort((a, b) => b.releaseYear - a.releaseYear);
}
