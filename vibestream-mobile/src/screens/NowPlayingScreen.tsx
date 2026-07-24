import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Slider from "@react-native-community/slider";
import {
  Heart,
  ListMusic,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CoverArt } from "@/components/CoverArt";
import { usePlayerStore } from "@/store/playerStore";
import { colors, radius, spacing } from "@/lib/theme";
import { formatTime } from "@/lib/utils";
import type { RootStackParamList } from "@/navigation/types";

type Tab = "now-playing" | "lyrics";

export function NowPlayingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const track = usePlayerStore((s) => s.currentTrack());
  const status = usePlayerStore((s) => s.status);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const favorites = usePlayerStore((s) => s.favorites);
  const isRadioMode = usePlayerStore((s) => s.isRadioMode);
  const radioLabel = usePlayerStore((s) => s.radioLabel);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const seek = usePlayerStore((s) => s.seek);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const stopRadio = usePlayerStore((s) => s.stopRadio);

  const [tab, setTab] = useState<Tab>("now-playing");
  const [scrubValue, setScrubValue] = useState<number | null>(null);

  if (!track) {
    return (
      <View style={styles.empty}>
        <ListMusic size={28} color={colors.paperDim} />
        <Text style={styles.emptyText}>Nothing&rsquo;s playing yet — pick a song from Home or Search.</Text>
      </View>
    );
  }

  const isPlaying = status === "playing";
  const isLiked = favorites.includes(track.id);
  const RepeatIcon = repeat === "one" ? Repeat1 : Repeat;
  const displayTime = scrubValue ?? currentTime;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.tabPills}>
          {(["now-playing", "lyrics"] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tabPill, tab === t && styles.tabPillActive]}
            >
              <Text style={[styles.tabPillText, tab === t && styles.tabPillTextActive]}>
                {t === "now-playing" ? "Now Playing" : "Lyrics"}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => navigation.navigate("Queue")} hitSlop={8}>
          <ListMusic size={22} color={colors.paper} />
        </Pressable>
      </View>

      <View style={styles.body}>
        {tab === "now-playing" ? (
          <>
            {isRadioMode && radioLabel && (
              <Pressable onPress={stopRadio} style={styles.radioBadge}>
                <Radio size={13} color={colors.aurum} />
                <Text numberOfLines={1} style={styles.radioBadgeText}>
                  {radioLabel}
                </Text>
                <X size={12} color={colors.paperDim} />
              </Pressable>
            )}
            <CoverArt seed={track.id} imageUrl={track.artworkUrl} size={280} />
            <Text style={styles.title}>{track.title}</Text>
            <Text style={styles.artist}>{track.artist}</Text>
          </>
        ) : (
          <View style={styles.lyricsWrap}>
            <Text style={styles.title}>{track.title}</Text>
            <Text style={styles.lyrics}>{track.lyrics ?? "No lyrics available for this track yet."}</Text>
          </View>
        )}
      </View>

      <View style={styles.transport}>
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={Math.max(duration, 0.01)}
          value={displayTime}
          minimumTrackTintColor={colors.aurum}
          maximumTrackTintColor={colors.hairline}
          thumbTintColor={colors.paper}
          onValueChange={setScrubValue}
          onSlidingComplete={(value) => {
            seek(value);
            setScrubValue(null);
          }}
        />
        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatTime(displayTime)}</Text>
          <Text style={styles.timeText}>{formatTime(duration)}</Text>
        </View>

        <View style={styles.controlsRow}>
          <Pressable onPress={toggleShuffle} hitSlop={10}>
            <Shuffle size={20} color={shuffle ? colors.aurum : colors.paper} />
          </Pressable>
          <Pressable onPress={previous} hitSlop={10}>
            <SkipBack size={26} color={colors.paper} fill={colors.paper} />
          </Pressable>
          <Pressable onPress={togglePlay} style={styles.playButton}>
            {isPlaying ? (
              <Pause size={26} color={colors.ink} fill={colors.ink} />
            ) : (
              <Play size={26} color={colors.ink} fill={colors.ink} style={{ marginLeft: 2 }} />
            )}
          </Pressable>
          <Pressable onPress={() => next()} hitSlop={10}>
            <SkipForward size={26} color={colors.paper} fill={colors.paper} />
          </Pressable>
          <Pressable onPress={cycleRepeat} hitSlop={10}>
            <RepeatIcon size={20} color={repeat !== "off" ? colors.aurum : colors.paper} />
          </Pressable>
        </View>

        <Pressable onPress={() => toggleFavorite(track.id)} style={styles.likeButton} hitSlop={10}>
          <Heart size={22} color={isLiked ? colors.aurum : colors.paperDim} fill={isLiked ? colors.aurum : "none"} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink, paddingTop: spacing.xl },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  tabPills: { flexDirection: "row", backgroundColor: colors.ink2, borderRadius: 999, padding: 4 },
  tabPill: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: 999 },
  tabPillActive: { backgroundColor: colors.aurum },
  tabPillText: { color: colors.paperDim, fontSize: 12, fontWeight: "600" },
  tabPillTextActive: { color: colors.ink },
  body: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xl, gap: spacing.md },
  radioBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.ink2,
    borderRadius: radius.full,
    paddingVertical: 6,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    maxWidth: 260,
  },
  radioBadgeText: { color: colors.paper, fontSize: 12, fontWeight: "500", flexShrink: 1 },
  title: { color: colors.paper, fontSize: 22, fontWeight: "700", textAlign: "center", marginTop: spacing.lg },
  artist: { color: colors.paperDim, fontSize: 15, textAlign: "center" },
  lyricsWrap: { alignItems: "center", gap: spacing.lg },
  lyrics: { color: colors.paperDim, fontSize: 16, lineHeight: 24, textAlign: "center" },
  transport: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
  slider: { width: "100%", height: 32 },
  timeRow: { flexDirection: "row", justifyContent: "space-between", marginTop: -4 },
  timeText: { color: colors.paperDim, fontSize: 11, fontVariant: ["tabular-nums"] },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.aurum,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.aurum,
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  likeButton: { alignItems: "center", marginTop: spacing.lg },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, backgroundColor: colors.ink, padding: spacing.xl },
  emptyText: { color: colors.paperDim, textAlign: "center" },
});
