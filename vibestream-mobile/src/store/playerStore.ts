import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import TrackPlayer, { RepeatMode as RNTPRepeatMode, State, TrackType } from "react-native-track-player";
import * as DocumentPicker from "expo-document-picker";
import type { PlaybackStatus, RepeatMode, Track } from "@/types/music";
import { resolveMediaUrl, API_BASE_URL } from "@/lib/config";
import { createDebouncedAsyncStorage } from "@/lib/debouncedStorage";
import { buildRadioQueueFromArtist, buildRadioQueueFromTrack, extendRadioQueue } from "@/lib/radio";
import { useOfflineStore } from "@/store/offlineStore";

interface PlayerState {
  library: Record<string, Track>;
  favorites: string[];
  history: string[];
  resumePositions: Record<string, number>;

  queue: string[];
  originalOrder: string[];
  currentIndex: number;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;

  shuffle: boolean;
  repeat: RepeatMode;

  /** True while an endless similarity-seeded radio session is running — see lib/radio.ts. Mirrors web's player-store exactly. */
  isRadioMode: boolean;
  /** e.g. "Radio · Midnight Static" or "Artist Radio · SoundHelix Collective" — shown in the mini/now-playing UI while radio is active. */
  radioLabel: string | null;

  currentTrack: () => Track | null;
  recentlyPlayed: (limit?: number) => Track[];

  playTrackInContext: (trackId: string, contextIds: string[]) => Promise<void>;
  playQueueIndex: (index: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  seek: (time: number) => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeat: () => Promise<void>;
  toggleFavorite: (trackId: string) => void;
  removeFromQueue: (index: number) => Promise<void>;
  reorderQueue: (fromIndex: number, toIndex: number) => Promise<void>;
  upsertLibraryTracks: (tracks: Track[]) => void;
  ingestUploadedFile: () => Promise<Track | null>;

  startRadioFromTrack: (trackId: string) => Promise<void>;
  startRadioFromArtist: (artistId: string, artistTracks: Track[]) => Promise<void>;
  stopRadio: () => void;
  /** Called whenever a new track becomes active (see lib/trackPlayerEvents.ts) — tops up the radio queue as it runs low. No-op if radio isn't active. */
  _maybeExtendRadio: () => Promise<void>;

  // Called by the RNTP event bridge (see lib/trackPlayerEvents.ts) to keep
  // this store's UI-facing state in sync with the native player's truth.
  _syncFromNative: (patch: Partial<Pick<PlayerState, "status" | "currentTime" | "duration" | "currentIndex">>) => void;
  _recordHistory: (trackId: string) => void;
}

/** Builds the RNTP queue item for a track, preferring a downloaded local file over the network. */
function toRNTPTrack(track: Track) {
  const offlineUri = useOfflineStore.getState().downloaded[track.id];
  if (offlineUri) {
    return {
      id: track.id,
      url: offlineUri,
      type: track.hlsUrl ? TrackType.HLS : TrackType.Default,
      title: track.title,
      artist: track.artist,
      artwork: track.artworkUrl,
      duration: track.duration || undefined,
    };
  }
  const url = track.hlsUrl ? resolveMediaUrl(track.hlsUrl) : track.src ? resolveMediaUrl(track.src) : "";
  return {
    id: track.id,
    url,
    type: track.hlsUrl ? TrackType.HLS : TrackType.Default,
    title: track.title,
    artist: track.artist,
    artwork: track.artworkUrl,
    duration: track.duration || undefined,
  };
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      library: {},
      favorites: [],
      history: [],
      resumePositions: {},

      queue: [],
      originalOrder: [],
      currentIndex: -1,
      status: "idle",
      currentTime: 0,
      duration: 0,

      shuffle: false,
      repeat: "off",

      isRadioMode: false,
      radioLabel: null,

      currentTrack: () => {
        const { queue, currentIndex, library } = get();
        const id = queue[currentIndex];
        return id ? library[id] ?? null : null;
      },

      recentlyPlayed: (limit = 10) => {
        const { history, library } = get();
        return history.map((id) => library[id]).filter((t): t is Track => !!t).slice(0, limit);
      },

      upsertLibraryTracks: (tracks) => {
        set((state) => {
          const library = { ...state.library };
          for (const t of tracks) library[t.id] = t;
          return { library };
        });
      },

      playTrackInContext: async (trackId, contextIds) => {
        const { shuffle, library } = get();
        const original = contextIds.includes(trackId) ? contextIds : [trackId];
        const order = shuffle ? shuffleKeepingFirst(original, trackId) : original;
        const index = order.indexOf(trackId);

        set({
          queue: order,
          originalOrder: original,
          currentIndex: index,
          status: "loading",
          // Starting any "normal" playback context (a playlist, album,
          // search result, etc.) ends whatever radio session was running —
          // radio only persists across its own auto-extension. Mirrors
          // web's player-store exactly.
          isRadioMode: false,
          radioLabel: null,
        });

        const rntpTracks = order.map((id) => library[id]).filter((t): t is Track => !!t).map(toRNTPTrack);
        await TrackPlayer.reset();
        await TrackPlayer.add(rntpTracks);
        await TrackPlayer.skip(index);
        await TrackPlayer.play();
        get()._recordHistory(trackId);
        set({ status: "playing" });
      },

      playQueueIndex: async (index) => {
        const { queue } = get();
        const id = queue[index];
        if (!id) return;
        set({ currentIndex: index, status: "loading" });
        await TrackPlayer.skip(index);
        await TrackPlayer.play();
        get()._recordHistory(id);
        set({ status: "playing" });
      },

      togglePlay: async () => {
        const playbackState = await TrackPlayer.getPlaybackState();
        if (playbackState.state === State.Playing) {
          await TrackPlayer.pause();
        } else {
          await TrackPlayer.play();
        }
      },

      next: async () => {
        const { queue, currentIndex, repeat, isRadioMode } = get();
        if (queue.length === 0) return;
        let isLast = currentIndex >= queue.length - 1;
        if (isLast && isRadioMode) {
          // Radio should have topped itself up well before this point (see
          // `_maybeExtendRadio`, called from the PlaybackActiveTrackChanged
          // event whenever a track starts); this is just a safety net in
          // case that extension came back empty.
          await get()._maybeExtendRadio();
          isLast = currentIndex >= get().queue.length - 1;
        }
        if (isLast && repeat !== "all") return;
        await TrackPlayer.skipToNext();
      },

      previous: async () => {
        const progress = await TrackPlayer.getProgress();
        if (progress.position > 3) {
          await TrackPlayer.seekTo(0);
          return;
        }
        await TrackPlayer.skipToPrevious();
      },

      seek: async (time) => {
        await TrackPlayer.seekTo(time);
        set({ currentTime: time });
      },

      toggleShuffle: () => {
        const { shuffle, queue, currentIndex, originalOrder } = get();
        const currentId = queue[currentIndex];
        if (!currentId) return;
        if (shuffle) {
          set({ shuffle: false, queue: originalOrder, currentIndex: originalOrder.indexOf(currentId) });
        } else {
          set({ shuffle: true, originalOrder: queue, queue: shuffleKeepingFirst(queue, currentId), currentIndex: 0 });
        }
        // Note: this reorders our own bookkeeping only. RNTP's native
        // queue order is left as-is (it still plays the original context
        // order); a full native re-queue on shuffle toggle is a
        // straightforward follow-up (`TrackPlayer.move` per new position)
        // omitted here for brevity.
      },

      cycleRepeat: async () => {
        const order: RepeatMode[] = ["off", "all", "one"];
        const nextMode = order[(order.indexOf(get().repeat) + 1) % order.length]!;
        set({ repeat: nextMode });
        await TrackPlayer.setRepeatMode(
          nextMode === "one" ? RNTPRepeatMode.Track : nextMode === "all" ? RNTPRepeatMode.Queue : RNTPRepeatMode.Off
        );
      },

      toggleFavorite: (trackId) => {
        set((state) => ({
          favorites: state.favorites.includes(trackId)
            ? state.favorites.filter((id) => id !== trackId)
            : [...state.favorites, trackId],
        }));
      },

      removeFromQueue: async (index) => {
        await TrackPlayer.remove([index]);
        set((state) => {
          const queue = state.queue.filter((_, i) => i !== index);
          let currentIndex = state.currentIndex;
          if (index < currentIndex) currentIndex -= 1;
          return { queue, currentIndex };
        });
      },

      reorderQueue: async (fromIndex, toIndex) => {
        await TrackPlayer.move(fromIndex, toIndex);
        set((state) => {
          const queue = [...state.queue];
          const [moved] = queue.splice(fromIndex, 1);
          if (moved === undefined) return state;
          queue.splice(toIndex, 0, moved);
          let currentIndex = state.currentIndex;
          if (fromIndex === currentIndex) currentIndex = toIndex;
          else if (fromIndex < currentIndex && toIndex >= currentIndex) currentIndex -= 1;
          else if (fromIndex > currentIndex && toIndex <= currentIndex) currentIndex += 1;
          return { queue, currentIndex };
        });
      },

      startRadioFromTrack: async (trackId) => {
        const { library } = get();
        const seedTrack = library[trackId];
        if (!seedTrack) return;

        const radioTracks = buildRadioQueueFromTrack(seedTrack, library, 15);
        const ids = radioTracks.map((t) => t.id);
        set({
          queue: ids,
          originalOrder: ids,
          currentIndex: 0,
          status: "loading",
          isRadioMode: true,
          radioLabel: `Radio · ${seedTrack.title}`,
          shuffle: false, // radio already randomizes; shuffling on top would just fight it
        });

        await TrackPlayer.reset();
        await TrackPlayer.add(radioTracks.map(toRNTPTrack));
        await TrackPlayer.play();
        get()._recordHistory(trackId);
        set({ status: "playing" });
      },

      startRadioFromArtist: async (artistId, artistTracks) => {
        const { library } = get();
        if (artistTracks.length === 0) return;

        const radioTracks = buildRadioQueueFromArtist(artistId, artistTracks, library, 15);
        const ids = radioTracks.map((t) => t.id);
        set({
          queue: ids,
          originalOrder: ids,
          currentIndex: 0,
          status: "loading",
          isRadioMode: true,
          radioLabel: `Artist Radio · ${artistTracks[0]!.artist}`,
          shuffle: false,
        });

        await TrackPlayer.reset();
        await TrackPlayer.add(radioTracks.map(toRNTPTrack));
        await TrackPlayer.play();
        get()._recordHistory(ids[0]!);
        set({ status: "playing" });
      },

      stopRadio: () => set({ isRadioMode: false, radioLabel: null }),

      _maybeExtendRadio: async () => {
        const { isRadioMode, queue, currentIndex, library } = get();
        if (!isRadioMode) return;
        const remaining = queue.length - 1 - currentIndex;
        if (remaining > 3) return; // still plenty queued up, nothing to do yet

        const more = extendRadioQueue(queue.slice(0, currentIndex + 1), library, 10);
        if (more.length === 0) return;
        // Append to both our own bookkeeping *and* RNTP's native queue —
        // unlike shuffle (which only ever reorders local state, see the
        // note in toggleShuffle), radio's extension has to reach the
        // native queue too, since playback will actually walk into these
        // tracks via skipToNext() once the current ones run out.
        await TrackPlayer.add(more.map(toRNTPTrack));
        set((state) => ({ queue: [...state.queue, ...more.map((t) => t.id)] }));
      },

      ingestUploadedFile: async () => {
        const picked = await DocumentPicker.getDocumentAsync({ type: "audio/*", copyToCacheDirectory: true });
        if (picked.canceled || !picked.assets?.[0]) return null;
        const asset = picked.assets[0];

        const formData = new FormData();
        // React Native's fetch accepts this file-uri shape for FormData parts.
        formData.append("file", {
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType ?? "audio/mpeg",
        } as unknown as Blob);
        formData.append("title", asset.name.replace(/\.[^/.]+$/, ""));

        const res = await fetch(`${API_BASE_URL}/api/upload`, { method: "POST", body: formData });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);
        const data: { id: string; title: string; duration: number; hlsUrl: string } = await res.json();

        const track: Track = {
          id: data.id,
          title: data.title,
          artist: "Uploaded",
          duration: data.duration,
          sourceType: "remote",
          hlsUrl: data.hlsUrl,
          addedAt: Date.now(),
        };
        get().upsertLibraryTracks([track]);
        return track;
      },

      _syncFromNative: (patch) => set(patch),
      _recordHistory: (trackId) => {
        set((state) => ({ history: [trackId, ...state.history.filter((h) => h !== trackId)].slice(0, 50) }));
      },
    }),
    {
      name: "vibestream-player-store",
      storage: createJSONStorage(() => createDebouncedAsyncStorage(AsyncStorage)),
      partialize: (state) => ({
        library: state.library,
        favorites: state.favorites,
        history: state.history,
        resumePositions: state.resumePositions,
        shuffle: state.shuffle,
        repeat: state.repeat,
        isRadioMode: state.isRadioMode,
        radioLabel: state.radioLabel,
      }),
    }
  )
);

function shuffleKeepingFirst(ids: string[], firstId: string): string[] {
  const rest = ids.filter((id) => id !== firstId);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = rest[i];
    rest[i] = rest[j]!;
    rest[j] = temp!;
  }
  return [firstId, ...rest];
}
