import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability,
  RepeatMode,
} from "react-native-track-player";

let isSetup = false;

/**
 * Configures the native player once per app launch. Idempotent — safe to
 * call from a top-level effect that might re-run in dev (Fast Refresh).
 */
export async function setupTrackPlayer(): Promise<void> {
  if (isSetup) return;

  await TrackPlayer.setupPlayer({
    // A generous buffer keeps playback smooth over spotty mobile networks
    // without the multi-deck crossfade trick the web engine uses — RNTP/
    // native ExoPlayer/AVPlayer handle gapless transitions natively.
    minBuffer: 15,
    maxBuffer: 50,
    playBuffer: 2.5,
  });

  await TrackPlayer.updateOptions({
    android: {
      appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
    },
    capabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SkipToNext,
      Capability.SkipToPrevious,
      Capability.SeekTo,
      Capability.Stop,
    ],
    compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
    progressUpdateEventInterval: 1,
  });

  await TrackPlayer.setRepeatMode(RepeatMode.Off);
  isSetup = true;
}
