import { Pressable, StyleSheet, Text, View } from "react-native";
import { Pause, Play } from "lucide-react-native";
import { CoverArt } from "@/components/CoverArt";
import { usePlayerStore } from "@/store/playerStore";
import { colors, radius, spacing } from "@/lib/theme";

const CARD_WIDTH = 152;

export function MediaCard({
  title,
  subtitle,
  coverSeed,
  imageUrl,
  shape = "square",
  playTrackIds,
  onPress,
}: {
  title: string;
  subtitle?: string;
  coverSeed: string;
  imageUrl?: string;
  shape?: "square" | "circle";
  playTrackIds?: string[];
  onPress: () => void;
}) {
  const currentTrack = usePlayerStore((s) => s.currentTrack());
  const status = usePlayerStore((s) => s.status);
  const playTrackInContext = usePlayerStore((s) => s.playTrackInContext);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const isThisPlaying = !!currentTrack && !!playTrackIds?.includes(currentTrack.id) && status === "playing";

  const handlePlay = () => {
    if (!playTrackIds || playTrackIds.length === 0) return;
    if (currentTrack && playTrackIds.includes(currentTrack.id)) {
      togglePlay();
    } else {
      playTrackInContext(playTrackIds[0]!, playTrackIds);
    }
  };

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
      <View>
        <CoverArt seed={coverSeed} imageUrl={imageUrl} shape={shape} icon={shape === "circle" ? "person" : "music"} size={CARD_WIDTH - 24} />
        {playTrackIds && playTrackIds.length > 0 && (
          <Pressable onPress={handlePlay} style={styles.playButton} hitSlop={8}>
            {isThisPlaying ? (
              <Pause size={16} color={colors.ink} fill={colors.ink} />
            ) : (
              <Play size={16} color={colors.ink} fill={colors.ink} style={{ marginLeft: 2 }} />
            )}
          </Pressable>
        )}
      </View>
      <Text numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {subtitle && (
        <Text numberOfLines={1} style={styles.subtitle}>
          {subtitle}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { width: CARD_WIDTH, padding: spacing.sm },
  playButton: {
    position: "absolute",
    bottom: 6,
    right: 6,
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.aurum,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.aurum,
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  title: { color: colors.paper, fontSize: 13, fontWeight: "500", marginTop: spacing.sm },
  subtitle: { color: colors.paperDim, fontSize: 12, marginTop: 2 },
});
