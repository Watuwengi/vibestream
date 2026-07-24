import { Pressable, StyleSheet, Text, View } from "react-native";
import { GripVertical, ListMusic, Pause, Play, X } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import DraggableFlatList, { type RenderItemParams } from "react-native-draggable-flatlist";
import { CoverArt } from "@/components/CoverArt";
import { usePlayerStore } from "@/store/playerStore";
import { colors, radius, spacing } from "@/lib/theme";
import { formatTime } from "@/lib/utils";
import type { RootStackParamList } from "@/navigation/types";
import type { Track } from "@/types/music";

export function QueueScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queue = usePlayerStore((s) => s.queue);
  const library = usePlayerStore((s) => s.library);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const status = usePlayerStore((s) => s.status);
  const playQueueIndex = usePlayerStore((s) => s.playQueueIndex);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);

  const tracks = queue.map((id) => library[id]).filter((t): t is Track => !!t);

  const renderRow = ({ item, getIndex, drag }: RenderItemParams<Track>) => {
    const index = getIndex() ?? 0;
    const isCurrent = index === currentIndex;
    return (
      <Pressable
        onLongPress={drag}
        onPress={() => playQueueIndex(index)}
        style={[styles.row, isCurrent && styles.rowActive]}
      >
        <GripVertical size={16} color={colors.paperDim} />
        <CoverArt seed={item.id} imageUrl={item.artworkUrl} size={40} />
        <View style={styles.meta}>
          <Text numberOfLines={1} style={[styles.title, isCurrent && styles.titleActive]}>
            {item.title}
          </Text>
          <Text numberOfLines={1} style={styles.artist}>
            {item.artist}
          </Text>
        </View>
        {isCurrent && (status === "playing" ? <Pause size={16} color={colors.aurum} /> : <Play size={16} color={colors.aurum} />)}
        <Text style={styles.duration}>{formatTime(item.duration)}</Text>
        <Pressable hitSlop={10} onPress={() => removeFromQueue(index)}>
          <X size={16} color={colors.paperDim} />
        </Pressable>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Queue</Text>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <X size={22} color={colors.paper} />
        </Pressable>
      </View>

      {tracks.length === 0 ? (
        <View style={styles.empty}>
          <ListMusic size={28} color={colors.paperDim} />
          <Text style={styles.emptyText}>Nothing queued. Play something to start a queue.</Text>
        </View>
      ) : (
        <DraggableFlatList
          data={tracks}
          keyExtractor={(t) => t.id}
          renderItem={renderRow}
          onDragEnd={({ from, to }) => reorderQueue(from, to)}
          contentContainerStyle={styles.content}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink2 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  headerTitle: { color: colors.paper, fontSize: 16, fontWeight: "700" },
  content: { padding: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  rowActive: { backgroundColor: colors.ink3 },
  meta: { flex: 1, minWidth: 0 },
  title: { color: colors.paper, fontSize: 14 },
  titleActive: { color: colors.aurum },
  artist: { color: colors.paperDim, fontSize: 12, marginTop: 2 },
  duration: { color: colors.paperDim, fontSize: 11 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  emptyText: { color: colors.paperDim, textAlign: "center" },
});
