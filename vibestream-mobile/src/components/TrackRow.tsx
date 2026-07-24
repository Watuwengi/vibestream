import { Pressable, StyleSheet, Text, View } from "react-native";
import { Heart, Pause, Play, X } from "lucide-react-native";
import { CoverArt } from "@/components/CoverArt";
import { usePlayerStore } from "@/store/playerStore";
import { colors, radius, spacing } from "@/lib/theme";
import { formatTime } from "@/lib/utils";
import type { Track } from "@/types/music";

export function TrackRow({
  track,
  index,
  contextIds,
  showArtist = true,
  onRemove,
  dragHandle,
}: {
  track: Track;
  index: number;
  contextIds: string[];
  showArtist?: boolean;
  /** Present only inside an editable context (a user playlist, or Liked Songs) — renders a trailing remove action. */
  onRemove?: () => void;
  /** Long-press-to-drag handler from a DraggableFlatList `renderItem`, forwarded onto the whole row. */
  dragHandle?: () => void;
}) {
  const currentTrack = usePlayerStore((s) => s.currentTrack());
  const status = usePlayerStore((s) => s.status);
  const favorites = usePlayerStore((s) => s.favorites);
  const playTrackInContext = usePlayerStore((s) => s.playTrackInContext);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);

  const isCurrent = currentTrack?.id === track.id;
  const isPlaying = isCurrent && status === "playing";
  const isLiked = favorites.includes(track.id);

  const handlePress = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrackInContext(track.id, contextIds);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={dragHandle}
      style={({ pressed }) => [styles.row, isCurrent && styles.rowActive, pressed && styles.rowPressed]}
    >
      <View style={styles.indexWrap}>
        {isCurrent ? (
          isPlaying ? (
            <Pause size={14} color={colors.aurum} fill={colors.aurum} />
          ) : (
            <Play size={14} color={colors.aurum} fill={colors.aurum} />
          )
        ) : (
          <Text style={styles.indexText}>{index + 1}</Text>
        )}
      </View>

      <CoverArt seed={track.id} imageUrl={track.artworkUrl} size={44} />

      <View style={styles.meta}>
        <Text numberOfLines={1} style={[styles.title, isCurrent && styles.titleActive]}>
          {track.title}
        </Text>
        {showArtist && (
          <Text numberOfLines={1} style={styles.artist}>
            {track.artist}
          </Text>
        )}
      </View>

      <Text style={styles.duration}>{formatTime(track.duration)}</Text>

      <Pressable hitSlop={10} onPress={() => toggleFavorite(track.id)}>
        <Heart size={17} color={isLiked ? colors.aurum : colors.paperDim} fill={isLiked ? colors.aurum : "none"} />
      </Pressable>

      {onRemove && (
        <Pressable hitSlop={10} onPress={onRemove} style={{ marginLeft: spacing.xs }}>
          <X size={16} color={colors.paperDim} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  rowActive: { backgroundColor: colors.ink3 },
  rowPressed: { backgroundColor: colors.ink3, opacity: 0.85 },
  indexWrap: { width: 20, alignItems: "center" },
  indexText: { color: colors.paperDim, fontSize: 13 },
  meta: { flex: 1, minWidth: 0 },
  title: { color: colors.paper, fontSize: 14, fontWeight: "500" },
  titleActive: { color: colors.aurum },
  artist: { color: colors.paperDim, fontSize: 12, marginTop: 2 },
  duration: { color: colors.paperDim, fontSize: 12, fontVariant: ["tabular-nums"] },
});
