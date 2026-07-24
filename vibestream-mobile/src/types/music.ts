/**
 * Core domain types for Vibestream.
 *
 * Kept deliberately storage-agnostic: a Track can point at a remote HLS
 * manifest (`hlsUrl`), a plain progressive file (`src`), or a user-uploaded
 * blob living in IndexedDB (`sourceType: "upload"`, resolved to an object
 * URL at playback time). The player doesn't need to know which — it just
 * asks for a playable URL.
 */

export type TrackSourceType = "remote" | "upload";

export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  /** Cover art URL. For uploads this is derived from embedded tags or a placeholder. */
  artworkUrl?: string;
  /** Duration in seconds. May be 0 until metadata loads for uploads. */
  duration: number;
  sourceType: TrackSourceType;
  /** Progressive audio URL (mp3/aac/etc) for remote tracks. */
  src?: string;
  /** Adaptive-bitrate manifest for remote tracks, preferred over `src` when present. */
  hlsUrl?: string;
  /** Key into the IndexedDB blob store for uploaded tracks. */
  blobKey?: string;
  addedAt: number;
  /**
   * Plain-text lyrics, shown in the full-screen player's lyrics tab.
   * Phase 1 renders this statically; time-synced (LRC-style) highlighting
   * is a natural Phase 2 addition once tracks carry timestamped lines.
   */
  lyrics?: string;

  // ---- catalog relations (Phase 2) --------------------------------------
  /** Links back to an Artist in the catalog, when this track belongs to one. */
  artistId?: string;
  /** Links back to an Album in the catalog, when this track belongs to one. */
  albumId?: string;
  /** Track number within its album, for album track-list ordering. */
  trackNumber?: number;
  genres?: string[];
  moods?: string[];
}

export type RepeatMode = "off" | "all" | "one";

export type StreamQuality = "auto" | "low" | "medium" | "high";

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
  /** True for playlists the guest created themselves (editable/deletable). Curated catalog playlists are read-only. */
  isUserCreated: boolean;
  description?: string;
  coverUrl?: string;
}

export interface Artist {
  id: string;
  name: string;
  imageUrl?: string;
  bio?: string;
  genres?: string[];
}

export interface Album {
  id: string;
  title: string;
  artistId: string;
  artworkUrl?: string;
  releaseYear: number;
  trackIds: string[];
}

/** Playback engine status, distinct from the "should be playing" intent. */
export type PlaybackStatus = "idle" | "loading" | "playing" | "paused" | "error";
