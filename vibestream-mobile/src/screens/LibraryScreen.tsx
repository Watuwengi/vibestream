import { useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Download, ListMusic, Plus, Upload } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CoverArt } from "@/components/CoverArt";
import { TrackRow } from "@/components/TrackRow";
import { useLibraryStore } from "@/store/libraryStore";
import { usePlayerStore } from "@/store/playerStore";
import { useOfflineStore } from "@/store/offlineStore";
import { colors, radius, spacing } from "@/lib/theme";
import type { ContentStackParamList } from "@/navigation/types";

export function LibraryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ContentStackParamList>>();
  const playlists = useLibraryStore((s) => s.playlists);
  const createPlaylist = useLibraryStore((s) => s.createPlaylist);
  const favorites = usePlayerStore((s) => s.favorites);
  const library = usePlayerStore((s) => s.library);
  const ingestUploadedFile = usePlayerStore((s) => s.ingestUploadedFile);
  const downloaded = useOfflineStore((s) => s.downloaded);

  const playlistList = useMemo(() => Object.values(playlists).sort((a, b) => b.updatedAt - a.updatedAt), [playlists]);

  const downloadedTracks = useMemo(
    () => Object.keys(downloaded).map((id) => library[id]).filter((t): t is NonNullable<typeof t> => !!t),
    [downloaded, library]
  );
  const downloadedIds = downloadedTracks.map((t) => t.id);

  const uploadedTracks = useMemo(
    () => Object.values(library).filter((t) => t.sourceType !== "remote" || t.hlsUrl?.startsWith("/uploads/")),
    [library]
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={downloadedTracks}
      keyExtractor={(t) => t.id}
      renderItem={({ item, index }) => <TrackRow track={item} index={index} contextIds={downloadedIds} />}
      ListHeaderComponent={
        <>
          <View style={styles.headerRow}>
            <Text style={styles.screenTitle}>Your Library</Text>
            <Pressable style={styles.createButton} onPress={() => createPlaylist("New Playlist")}>
              <Plus size={14} color={colors.paper} />
              <Text style={styles.createButtonText}>New</Text>
            </Pressable>
          </View>

          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={playlistList}
            keyExtractor={(p) => p.id}
            ListHeaderComponent={
              <Pressable
                style={styles.likedCard}
                onPress={() => navigation.navigate("Playlist", { playlistId: "liked-songs" })}
              >
                <View style={styles.likedCover}>
                  <ListMusic size={32} color={colors.ink} />
                </View>
                <Text style={styles.title}>Liked Songs</Text>
                <Text style={styles.subtitle}>{favorites.length} songs</Text>
              </Pressable>
            }
            renderItem={({ item }) => (
              <Pressable style={styles.card} onPress={() => navigation.navigate("Playlist", { playlistId: item.id })}>
                <CoverArt seed={item.id} size={128} />
                <Text style={styles.title}>{item.name}</Text>
                <Text style={styles.subtitle}>{item.trackIds.length} songs</Text>
              </Pressable>
            )}
            contentContainerStyle={styles.rail}
          />

          {downloadedTracks.length > 0 && (
            <View style={styles.sectionHeaderRow}>
              <Download size={16} color={colors.aurum} />
              <Text style={styles.sectionTitle}>Downloaded</Text>
            </View>
          )}

          <Pressable style={styles.uploadRow} onPress={() => ingestUploadedFile()}>
            <Upload size={16} color={colors.paper} />
            <Text style={styles.uploadText}>Upload audio ({uploadedTracks.length} in library)</Text>
          </Pressable>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  screenTitle: { color: colors.paper, fontSize: 22, fontWeight: "700" },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.hairline,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  createButtonText: { color: colors.paper, fontSize: 13, fontWeight: "600" },
  rail: { paddingBottom: spacing.lg },
  likedCard: { width: 140, marginRight: spacing.md },
  likedCover: {
    width: 128,
    height: 128,
    borderRadius: radius.lg,
    backgroundColor: colors.aurum,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { width: 140, marginRight: spacing.md },
  title: { color: colors.paper, fontSize: 13, fontWeight: "500", marginTop: spacing.sm },
  subtitle: { color: colors.paperDim, fontSize: 12, marginTop: 2 },
  sectionHeaderRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs, marginBottom: spacing.sm, marginTop: spacing.sm },
  sectionTitle: { color: colors.paper, fontSize: 16, fontWeight: "700" },
  uploadRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.ink2,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.lg,
  },
  uploadText: { color: colors.paper, fontSize: 13, fontWeight: "500" },
});
