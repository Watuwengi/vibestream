import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { Pause, Play, Radio } from "lucide-react-native";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CoverArt } from "@/components/CoverArt";
import { MediaCard } from "@/components/MediaCard";
import { TrackRow } from "@/components/TrackRow";
import { albumsForArtist, getArtist, tracksForArtist } from "@/data/catalog";
import { usePlayerStore } from "@/store/playerStore";
import { colors, radius, spacing } from "@/lib/theme";
import type { ContentStackParamList } from "@/navigation/types";

export function ArtistScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ContentStackParamList>>();
  const route = useRoute<RouteProp<ContentStackParamList, "Artist">>();
  const artist = getArtist(route.params.artistId);

  const currentTrack = usePlayerStore((s) => s.currentTrack());
  const status = usePlayerStore((s) => s.status);
  const isRadioMode = usePlayerStore((s) => s.isRadioMode);
  const playTrackInContext = usePlayerStore((s) => s.playTrackInContext);
  const startRadioFromArtist = usePlayerStore((s) => s.startRadioFromArtist);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  if (!artist) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>We couldn&rsquo;t find that artist.</Text>
      </View>
    );
  }

  const tracks = tracksForArtist(artist.id);
  const albums = albumsForArtist(artist.id);
  const trackIds = tracks.map((t) => t.id);
  const isThisPlaying = !!currentTrack && trackIds.includes(currentTrack.id) && status === "playing";
  const isArtistRadioActive = isRadioMode && currentTrack?.artistId === artist.id;

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    if (currentTrack && trackIds.includes(currentTrack.id)) togglePlay();
    else playTrackInContext(tracks[0]!.id, trackIds);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <CoverArt seed={artist.id} imageUrl={artist.imageUrl} size={140} shape="circle" icon="person" />
        <Text style={styles.kicker}>Artist</Text>
        <Text style={styles.name}>{artist.name}</Text>
        {artist.genres && artist.genres.length > 0 && (
          <Text style={styles.genres}>{artist.genres.join(" · ")}</Text>
        )}
      </View>

      {tracks.length > 0 && (
        <View style={styles.actionRow}>
          <Pressable style={styles.playButton} onPress={handlePlayAll}>
            {isThisPlaying ? (
              <Pause size={22} color={colors.ink} fill={colors.ink} />
            ) : (
              <Play size={22} color={colors.ink} fill={colors.ink} style={{ marginLeft: 2 }} />
            )}
          </Pressable>
          <Pressable
            style={[styles.radioButton, isArtistRadioActive && styles.radioButtonActive]}
            onPress={() => startRadioFromArtist(artist.id, tracks)}
          >
            <Radio size={16} color={isArtistRadioActive ? colors.aurum : colors.paperDim} />
            <Text style={[styles.radioButtonText, isArtistRadioActive && styles.radioButtonTextActive]}>
              {isArtistRadioActive ? "Radio playing" : "Start Radio"}
            </Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.sectionTitle}>Popular</Text>
      <View style={{ marginBottom: spacing.lg }}>
        {tracks.slice(0, 5).map((track, i) => (
          <TrackRow key={track.id} track={track} index={i} contextIds={trackIds} showArtist={false} />
        ))}
      </View>

      {artist.bio && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>{artist.bio}</Text>
        </View>
      )}

      {albums.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Albums</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {albums.map((album) => (
              <MediaCard
                key={album.id}
                title={album.title}
                subtitle={String(album.releaseYear)}
                coverSeed={album.id}
                playTrackIds={album.trackIds}
                onPress={() => navigation.navigate("Album", { albumId: album.id })}
              />
            ))}
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  header: { alignItems: "center", marginBottom: spacing.lg, gap: spacing.xs },
  kicker: { color: colors.paperDim, fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginTop: spacing.md },
  name: { color: colors.paper, fontSize: 26, fontWeight: "700", textAlign: "center" },
  genres: { color: colors.paperDim, fontSize: 13 },
  playButton: {
    alignSelf: "flex-start",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.aurum,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.aurum,
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  sectionTitle: { color: colors.paper, fontSize: 17, fontWeight: "700", marginBottom: spacing.sm },
  section: { marginBottom: spacing.lg },
  bio: { color: colors.paperDim, fontSize: 14, lineHeight: 21 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.ink },
  emptyText: { color: colors.paperDim },
  actionRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.lg },
  radioButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
  },
  radioButtonActive: { borderColor: colors.aurum },
  radioButtonText: { color: colors.paperDim, fontSize: 14, fontWeight: "500" },
  radioButtonTextActive: { color: colors.aurum },
});
