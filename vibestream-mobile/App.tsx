import { useCallback, useEffect, useState } from "react";
import { AppState, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer, DarkTheme, type Theme } from "@react-navigation/native";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { AppNavigator } from "@/navigation/AppNavigator";
import { setupTrackPlayer } from "@/lib/trackPlayerSetup";
import { useTrackPlayerSync, useResumePositionRestore } from "@/lib/trackPlayerEvents";
import { flushAllDebouncedStorage } from "@/lib/debouncedStorage";
import { usePlayerStore } from "@/store/playerStore";
import { catalogTracks } from "@/data/catalog";
import { colors } from "@/lib/theme";

// Keep the splash screen up until the native player is ready — avoids a
// flash of an unready UI if the guest taps a lock-screen/notification
// control before setupTrackPlayer() has finished.
SplashScreen.preventAutoHideAsync().catch(() => {});

const navigationTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.ink,
    card: colors.ink2,
    border: colors.hairline,
    primary: colors.aurum,
    text: colors.paper,
  },
};

export default function App() {
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const upsertLibraryTracks = usePlayerStore((s) => s.upsertLibraryTracks);

  // Keeps the Zustand store in sync with react-native-track-player's own
  // event stream — see lib/trackPlayerEvents.ts. Must be mounted for the
  // lifetime of the app, so it lives here rather than in any one screen.
  useTrackPlayerSync();
  useResumePositionRestore();

  useEffect(() => {
    setupTrackPlayer()
      .catch((error) => console.warn("Track player setup failed:", error))
      .finally(() => setIsPlayerReady(true));
  }, []);

  // Seed the static catalog once, at the app root — not any one screen —
  // so Home/Search/Library/deep-linked screens all resolve tracks
  // consistently regardless of which one mounts first.
  useEffect(() => {
    upsertLibraryTracks(catalogTracks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Force through any pending debounced AsyncStorage write the moment the
  // app leaves the foreground — the RN equivalent of web's
  // `visibilitychange`/`pagehide` flush. Without this, backgrounding the
  // app (by far the most common way a guest actually "closes" it — most
  // never fully force-quit) within the debounce window would silently
  // lose whatever changed last: a like, a new resume position, a renamed
  // playlist. See lib/debouncedStorage.ts for the full writeup.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "background" || nextState === "inactive") {
        flushAllDebouncedStorage();
      }
    });
    return () => subscription.remove();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (isPlayerReady) await SplashScreen.hideAsync();
  }, [isPlayerReady]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: colors.ink }} onLayout={onLayoutRootView}>
          <StatusBar style="light" />
          <NavigationContainer theme={navigationTheme}>
            <AppNavigator />
          </NavigationContainer>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
