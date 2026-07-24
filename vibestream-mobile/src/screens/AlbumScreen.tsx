import { FlatList, StyleSheet, Text, View, Pressable } from "react-native";
import { Pause, Play } from "lucide-react-native";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CoverArt } from "@/components/CoverArt";
import { TrackRow } from "@/components/TrackRow";
import { getAlbum, getArtist, tracksForAlbum } from "@/data/catalog";
import { usePlayerStore } from "@/store/playerStore";
import { colors, spacing } from "@/lib/theme";
import { formatTime } from "@/lib/utils";
import type { ContentStackParamList } from "@/navigation/types";

export function AlbumScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ContentStackParamList>>();
  const route = useRoute<RouteProp<ContentStackParamList, "Album">>();
  const album = getAlbum(route.params.albumId);

  const currentTrack = usePlayerStore((s) => s.currentTrack());
  const status = usePlayerStore((s) => s.status);
  const playTrackInContext = usePlayerStore((s) => s.playTrackInContext);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  if (!album) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>We couldn&rsquo;t find that album.</Text>
      </View>
    );
  }

  const artist = getArtist(album.artistId);
  const tracks = tracksForAlbum(album.id);
  const trackIds = tracks.map((t) => t.id);
  const totalDuration = tracks.reduce((sum, t) => sum + t.duration, 0);
  const isThisPlaying = !!currentTrack && trackIds.includes(currentTrack.id) && status === "playing";

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    if (currentTrack && trackIds.includes(currentTrack.id)) togglePlay();
    else playTrackInContext(tracks[0]!.id, trackIds);
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={tracks}
      keyExtractor={(t) => t.id}
      renderItem={({ item, index }) => (
        <TrackRow track={item} index={index} contextIds={trackIds} showArtist={false} />
      )}
      ListHeaderComponent={
        <>
          <View style={styles.header}>
            <CoverArt seed={album.id} imageUrl={album.artworkUrl} size={160} />
            <Text style={styles.kicker}>Album</Text>
            <Text style={styles.title}>{album.title}</Text>
            <Pressable onPress={() => artist && navigation.navigate("Artist", { artistId: artist.id })}>
              <Text style={styles.meta}>
                {artist?.name ? `${artist.name} · ` : ""}
                {album.releaseYear} · {tracks.length} songs
                {totalDuration > 0 ? ` · ${formatTime(totalDuration)}` : ""}
              </Text>
            </Pressable>
          </View>

          {tracks.length > 0 && (
            <Pressable style={styles.playButton} onPress={handlePlayAll}>
              {isThisPlaying ? (
                <Pause size={22} color={colors.ink} fill={colors.ink} />
              ) : (
                <Play size={22} color={colors.ink} fill={colors.ink} style={{ marginLeft: 2 }} />
              )}
            </Pressable>
          )}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  header: { alignItems: "center", marginBottom: spacing.lg, gap: spacing.xs },
  kicker: { color: colors.paperDim, fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginTop: spacing.md },
  title: { color: colors.paper, fontSize: 24, fontWeight: "700", textAlign: "center" },
  meta: { color: colors.paperDim, fontSize: 13, textAlign: "center" },
  playButton: {
    alignSelf: "flex-start",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.aurum,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
    shadowColor: colors.aurum,
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.ink },
  emptyText: { color: colors.paperDim },
});
