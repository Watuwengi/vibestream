import { useEffect } from "react";
import TrackPlayer, { Event, State, useTrackPlayerEvents } from "react-native-track-player";
import { usePlayerStore } from "@/store/playerStore";

const SUBSCRIBED_EVENTS = [
  Event.PlaybackState,
  Event.PlaybackProgressUpdated,
  Event.PlaybackActiveTrackChanged,
  Event.PlaybackQueueEnded,
  Event.PlaybackError,
];

/**
 * The native player is the source of truth for "what's actually playing";
 * this hook is the only place that reaches into RNTP's event stream and
 * pushes updates into the store, so every screen can just read Zustand
 * state reactively without touching TrackPlayer directly.
 */
export function useTrackPlayerSync() {
  const syncFromNative = usePlayerStore((s) => s._syncFromNative);

  useTrackPlayerEvents(SUBSCRIBED_EVENTS, async (event) => {
    if (event.type === Event.PlaybackState) {
      syncFromNative({
        status: event.state === State.Playing ? "playing" : event.state === State.Paused ? "paused" : event.state === State.Buffering || event.state === State.Loading ? "loading" : "idle",
      });
    }

    if (event.type === Event.PlaybackProgressUpdated) {
      syncFromNative({ currentTime: event.position, duration: event.duration });
      // Throttled resume-position save (event fires ~once/sec per setup).
      const state = usePlayerStore.getState();
      const trackId = state.queue[state.currentIndex];
      if (trackId && event.position > 1) {
        usePlayerStore.setState((s) => ({
          resumePositions: { ...s.resumePositions, [trackId]: event.position },
        }));
      }
    }

    if (event.type === Event.PlaybackActiveTrackChanged) {
      const activeIndex = await TrackPlayer.getActiveTrackIndex();
      if (typeof activeIndex === "number") {
        syncFromNative({ currentIndex: activeIndex });
        const trackId = usePlayerStore.getState().queue[activeIndex];
        if (trackId) usePlayerStore.getState()._recordHistory(trackId);
        // The one reliable place to catch "a track just started," covering
        // playTrackInContext, playQueueIndex, and RNTP's own
        // skipToNext()/skipToPrevious() alike — see _maybeExtendRadio's
        // own comments for why this tops up the queue as it runs low.
        await usePlayerStore.getState()._maybeExtendRadio();
      }
    }

    if (event.type === Event.PlaybackQueueEnded) {
      syncFromNative({ status: "paused" });
    }

    if (event.type === Event.PlaybackError) {
      syncFromNative({ status: "error" });
    }
  });
}

/** Applies a track's saved resume position once it becomes active, if any. Call alongside useTrackPlayerSync(). */
export function useResumePositionRestore() {
  useEffect(() => {
    const subscription = TrackPlayer.addEventListener(Event.PlaybackActiveTrackChanged, async () => {
      const state = usePlayerStore.getState();
      const trackId = state.queue[state.currentIndex];
      const savedPosition = trackId ? state.resumePositions[trackId] : undefined;
      if (savedPosition && savedPosition > 3) {
        await TrackPlayer.seekTo(savedPosition);
      }
    });
    return () => subscription.remove();
  }, []);
}
