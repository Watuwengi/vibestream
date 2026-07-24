import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Playlist } from "@/types/music";
import { makeId } from "@/lib/utils";
import { createDebouncedAsyncStorage } from "@/lib/debouncedStorage";

const MAX_RECENT_SEARCHES = 10;

interface LibraryState {
  playlists: Record<string, Playlist>;
  recentSearches: string[];

  createPlaylist: (name: string) => Playlist;
  deletePlaylist: (id: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTrack: (playlistId: string, fromIndex: number, toIndex: number) => void;

  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set) => ({
      playlists: {},
      recentSearches: [],

      createPlaylist: (name) => {
        const now = Date.now();
        const playlist: Playlist = {
          id: makeId("playlist"),
          name: name.trim() || "New Playlist",
          trackIds: [],
          createdAt: now,
          updatedAt: now,
          isUserCreated: true,
        };
        set((state) => ({ playlists: { ...state.playlists, [playlist.id]: playlist } }));
        return playlist;
      },

      deletePlaylist: (id) => {
        set((state) => {
          const playlists = { ...state.playlists };
          delete playlists[id];
          return { playlists };
        });
      },

      renamePlaylist: (id, name) => {
        set((state) => {
          const existing = state.playlists[id];
          if (!existing) return state;
          return {
            playlists: {
              ...state.playlists,
              [id]: { ...existing, name: name.trim() || existing.name, updatedAt: Date.now() },
            },
          };
        });
      },

      addTrackToPlaylist: (playlistId, trackId) => {
        set((state) => {
          const existing = state.playlists[playlistId];
          if (!existing || existing.trackIds.includes(trackId)) return state;
          return {
            playlists: {
              ...state.playlists,
              [playlistId]: { ...existing, trackIds: [...existing.trackIds, trackId], updatedAt: Date.now() },
            },
          };
        });
      },

      removeTrackFromPlaylist: (playlistId, trackId) => {
        set((state) => {
          const existing = state.playlists[playlistId];
          if (!existing) return state;
          return {
            playlists: {
              ...state.playlists,
              [playlistId]: {
                ...existing,
                trackIds: existing.trackIds.filter((id) => id !== trackId),
                updatedAt: Date.now(),
              },
            },
          };
        });
      },

      reorderPlaylistTrack: (playlistId, fromIndex, toIndex) => {
        set((state) => {
          const existing = state.playlists[playlistId];
          if (!existing) return state;
          const trackIds = [...existing.trackIds];
          const [moved] = trackIds.splice(fromIndex, 1);
          if (moved === undefined) return state;
          trackIds.splice(toIndex, 0, moved);
          return {
            playlists: { ...state.playlists, [playlistId]: { ...existing, trackIds, updatedAt: Date.now() } },
          };
        });
      },

      addRecentSearch: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        set((state) => {
          const withoutDupe = state.recentSearches.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
          return { recentSearches: [trimmed, ...withoutDupe].slice(0, MAX_RECENT_SEARCHES) };
        });
      },

      removeRecentSearch: (query) => {
        set((state) => ({ recentSearches: state.recentSearches.filter((q) => q !== query) }));
      },

      clearRecentSearches: () => set({ recentSearches: [] }),
    }),
    {
      name: "vibestream-library-store",
      storage: createJSONStorage(() => createDebouncedAsyncStorage(AsyncStorage)),
    }
  )
);
