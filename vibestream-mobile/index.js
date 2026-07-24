import { registerRootComponent } from "expo";
import TrackPlayer from "react-native-track-player";
import App from "./App";
import { PlaybackService } from "./src/services/TrackPlayerService";

// Must be called at module scope, before the app renders — this is how
// react-native-track-player keeps a playback session alive as an Android
// foreground service / iOS background audio session even when the app's
// JS/UI is backgrounded. See src/services/TrackPlayerService.ts.
TrackPlayer.registerPlaybackService(() => PlaybackService);

registerRootComponent(App);
