import { albums, artists, allCuratedPlaylists, catalogTracks } from "@/data/catalog";
import type { Album, Artist, Playlist, Track } from "@/types/music";

export interface SearchResults {
  tracks: Track[];
  artists: Artist[];
  albums: Album[];
  playlists: Playlist[];
}

const normalize = (s: string) => s.trim().toLowerCase();

/**
 * A simple, fast substring search over the static catalog. Good enough for
 * a client-side demo catalog; swapping in full-text search (e.g. Postgres
 * `tsvector` via Supabase) later is a drop-in replacement for this function
 * — every caller just awaits/uses a `SearchResults` shape.
 */
export function searchCatalog(query: string, extraPlaylists: Playlist[] = []): SearchResults {
  const q = normalize(query);
  if (!q) return { tracks: [], artists: [], albums: [], playlists: [] };

  return {
    tracks: catalogTracks.filter(
      (t) => normalize(t.title).includes(q) || normalize(t.artist).includes(q)
    ),
    artists: artists.filter((a) => normalize(a.name).includes(q)),
    albums: albums.filter((a) => normalize(a.title).includes(q)),
    playlists: [...allCuratedPlaylists, ...extraPlaylists].filter(
      (p) => normalize(p.name).includes(q) || normalize(p.description ?? "").includes(q)
    ),
  };
}

export function totalResultCount(results: SearchResults): number {
  return (
    results.tracks.length + results.artists.length + results.albums.length + results.playlists.length
  );
}
