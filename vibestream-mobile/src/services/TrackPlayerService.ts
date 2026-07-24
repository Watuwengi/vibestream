import TrackPlayer, { Event } from "react-native-track-player";

/**
 * The playback service is the piece that makes lock-screen / notification /
 * Bluetooth / headphone-button controls work: it's registered once, at app
 * boot (see index.js), and keeps running independently of whether the app's
 * React tree is mounted. Every remote event below just delegates straight
 * to TrackPlayer's own queue/transport — the Zustand store (src/store/
 * playerStore.ts) stays in sync by listening to TrackPlayer's events itself,
 * not by this service reaching into React state directly.
 */
export async function PlaybackService(): Promise<void> {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteStop, () => TrackPlayer.stop());
  TrackPlayer.addEventListener(Event.RemoteNext, () => TrackPlayer.skipToNext());
  TrackPlayer.addEventListener(Event.RemotePrevious, () => TrackPlayer.skipToPrevious());
  TrackPlayer.addEventListener(Event.RemoteSeek, ({ position }) => TrackPlayer.seekTo(position));
  TrackPlayer.addEventListener(Event.RemoteDuck, async ({ paused, permanent }) => {
    // Another app (a phone call, another audio app) has ducked/interrupted us.
    if (permanent) {
      await TrackPlayer.pause();
      return;
    }
    if (paused) {
      await TrackPlayer.pause();
    } else {
      await TrackPlayer.play();
    }
  });
}
