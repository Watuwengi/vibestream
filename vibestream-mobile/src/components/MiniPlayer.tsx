import { Pressable, StyleSheet, Text, View } from "react-native";
import { Pause, Play, Radio, X } from "lucide-react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useNavigation } from "@react-navigation/native";
import { CoverArt } from "@/components/CoverArt";
import { usePlayerStore } from "@/store/playerStore";
import { colors, spacing } from "@/lib/theme";

const SWIPE_THRESHOLD = 80;

export function MiniPlayer() {
  const navigation = useNavigation();
  const track = usePlayerStore((s) => s.currentTrack());
  const status = usePlayerStore((s) => s.status);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const isRadioMode = usePlayerStore((s) => s.isRadioMode);
  const radioLabel = usePlayerStore((s) => s.radioLabel);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const stopRadio = usePlayerStore((s) => s.stopRadio);

  const translateX = useSharedValue(0);

  const swipeGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
    })
    .onEnd((e) => {
      if (e.translationX < -SWIPE_THRESHOLD) {
        runOnJS(next)();
      } else if (e.translationX > SWIPE_THRESHOLD) {
        runOnJS(previous)();
      }
      translateX.value = withSpring(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  if (!track) return null;
  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
      <GestureDetector gesture={swipeGesture}>
        <Animated.View style={animatedStyle}>
          <Pressable
            onPress={() => navigation.navigate("NowPlayingTab" as never)}
            style={styles.row}
          >
            <CoverArt seed={track.id} imageUrl={track.artworkUrl} size={40} />
            <View style={styles.meta}>
              <Text numberOfLines={1} style={styles.title}>
                {track.title}
              </Text>
              {isRadioMode && radioLabel ? (
                <View style={styles.radioRow}>
                  <Radio size={10} color={colors.aurum} />
                  <Text numberOfLines={1} style={styles.radioLabel}>
                    {radioLabel}
                  </Text>
                </View>
              ) : (
                <Text numberOfLines={1} style={styles.artist}>
                  {track.artist}
                </Text>
              )}
            </View>
            {isRadioMode && (
              <Pressable onPress={stopRadio} hitSlop={10} style={styles.stopRadioButton}>
                <X size={16} color={colors.paperDim} />
              </Pressable>
            )}
            <Pressable onPress={togglePlay} hitSlop={10} style={styles.playButton}>
              {status === "playing" ? (
                <Pause size={20} color={colors.paper} fill={colors.paper} />
              ) : (
                <Play size={20} color={colors.paper} fill={colors.paper} />
              )}
            </Pressable>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.ink2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  progressTrack: { height: 2, backgroundColor: colors.hairline, width: "100%" },
  progressFill: { height: 2, backgroundColor: colors.aurum },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  meta: { flex: 1, minWidth: 0 },
  title: { color: colors.paper, fontSize: 14, fontWeight: "500" },
  artist: { color: colors.paperDim, fontSize: 12, marginTop: 1 },
  radioRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 },
  radioLabel: { color: colors.aurum, fontSize: 12 },
  stopRadioButton: { padding: spacing.xs },
  playButton: { padding: spacing.xs },
});
