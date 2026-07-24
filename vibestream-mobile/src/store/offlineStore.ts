import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Track } from "@/types/music";
import { deleteOfflineTrack, downloadTrackForOffline } from "@/lib/offlineDownload";
import { createDebouncedAsyncStorage } from "@/lib/debouncedStorage";

interface OfflineState {
  /** trackId -> local file:// URI of the downloaded playlist/audio file. */
  downloaded: Record<string, string>;
  downloadingIds: string[];

  isDownloaded: (trackId: string) => boolean;
  isDownloading: (trackId: string) => boolean;
  downloadTrack: (track: Track) => Promise<void>;
  removeDownload: (trackId: string) => Promise<void>;
}

export const useOfflineStore = create<OfflineState>()(
  persist(
    (set, get) => ({
      downloaded: {},
      downloadingIds: [],

      isDownloaded: (trackId) => trackId in get().downloaded,
      isDownloading: (trackId) => get().downloadingIds.includes(trackId),

      downloadTrack: async (track) => {
        if (get().isDownloaded(track.id) || get().isDownloading(track.id)) return;
        set((state) => ({ downloadingIds: [...state.downloadingIds, track.id] }));
        try {
          const localUri = await downloadTrackForOffline(track);
          set((state) => ({
            downloaded: { ...state.downloaded, [track.id]: localUri },
            downloadingIds: state.downloadingIds.filter((id) => id !== track.id),
          }));
        } catch (error) {
          console.error(`Failed to download "${track.title}":`, error);
          set((state) => ({ downloadingIds: state.downloadingIds.filter((id) => id !== track.id) }));
        }
      },

      removeDownload: async (trackId) => {
        await deleteOfflineTrack(trackId);
        set((state) => {
          const downloaded = { ...state.downloaded };
          delete downloaded[trackId];
          return { downloaded };
        });
      },
    }),
    {
      name: "vibestream-offline-store",
      storage: createJSONStorage(() => createDebouncedAsyncStorage(AsyncStorage)),
    }
  )
);
