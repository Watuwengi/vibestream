import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { Play } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CoverArt } from "@/components/CoverArt";
import { MediaCard } from "@/components/MediaCard";
import { artists, madeForYouPlaylists, newReleases, popularPlaylists } from "@/data/catalog";
import { computeForYouMix } from "@/lib/recommendations";
import { usePlayerStore } from "@/store/playerStore";
import { colors, spacing } from "@/lib/theme";
import type { ContentStackParamList } from "@/navigation/types";

const heroPlaylist = madeForYouPlaylists[0]!;

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ContentStackParamList>>();
  const playTrackInContext = usePlayerStore((s) => s.playTrackInContext);
  const history = usePlayerStore((s) => s.history);
  const favorites = usePlayerStore((s) => s.favorites);
  const library = usePlayerStore((s) => s.library);
  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed(10));

  const yourMix = useMemo(() => computeForYouMix(history, favorites, library, 8), [history, favorites, library]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <CoverArt seed={heroPlaylist.id} size={96} />
        <Text style={styles.heroTitle}>{heroPlaylist.name}</Text>
        <Text style={styles.heroSubtitle}>{heroPlaylist.description}</Text>
        <Pressable
          style={styles.playNowButton}
          onPress={() => playTrackInContext(heroPlaylist.trackIds[0]!, heroPlaylist.trackIds)}
        >
          <Play size={16} color={colors.ink} fill={colors.ink} />
          <Text style={styles.playNowText}>Play now</Text>
        </Pressable>
      </View>

      {recentlyPlayed.length > 0 && (
        <Section title="Recently played">
          {recentlyPlayed.map((track) => (
            <MediaCard
              key={track.id}
              title={track.title}
              subtitle={track.artist}
              coverSeed={track.id}
              playTrackIds={[track.id]}
              onPress={() => track.artistId && navigation.navigate("Artist", { artistId: track.artistId })}
            />
          ))}
        </Section>
      )}

      <Section title="Made for you">
        {yourMix.length > 0 && (
          <MediaCard
            title="Your Mix"
            subtitle="Based on your listening"
            coverSeed="your-mix"
            playTrackIds={yourMix.map((t) => t.id)}
            onPress={() => navigation.navigate("Playlist", { playlistId: "your-mix" })}
          />
        )}
        {madeForYouPlaylists.map((p) => (
          <MediaCard
            key={p.id}
            title={p.name}
            subtitle={p.description}
            coverSeed={p.id}
            playTrackIds={p.trackIds}
            onPress={() => navigation.navigate("Playlist", { playlistId: p.id })}
          />
        ))}
      </Section>

      <Section title="Popular playlists">
        {popularPlaylists.map((p) => (
          <MediaCard
            key={p.id}
            title={p.name}
            subtitle={p.description}
            coverSeed={p.id}
            playTrackIds={p.trackIds}
            onPress={() => navigation.navigate("Playlist", { playlistId: p.id })}
          />
        ))}
      </Section>

      <Section title="New releases">
        {newReleases().map((album) => {
          const artist = artists.find((a) => a.id === album.artistId);
          return (
            <MediaCard
              key={album.id}
              title={album.title}
              subtitle={artist?.name}
              coverSeed={album.id}
              playTrackIds={album.trackIds}
              onPress={() => navigation.navigate("Album", { albumId: album.id })}
            />
          );
        })}
      </Section>

      <Section title="Artists to explore" last>
        {artists.map((artist) => (
          <MediaCard
            key={artist.id}
            title={artist.name}
            subtitle={artist.genres?.join(", ")}
            coverSeed={artist.id}
            shape="circle"
            onPress={() => navigation.navigate("Artist", { artistId: artist.id })}
          />
        ))}
      </Section>
    </ScrollView>
  );
}

function Section({ title, children, last }: { title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <View style={[styles.section, last && { marginBottom: spacing.xl }]}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { paddingTop: spacing.lg },
  hero: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.xl,
    padding: spacing.xl,
    borderRadius: 20,
    backgroundColor: colors.ink2,
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  heroTitle: { color: colors.paper, fontSize: 24, fontWeight: "700", marginTop: spacing.sm },
  heroSubtitle: { color: colors.paperDim, fontSize: 14 },
  playNowButton: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.aurum,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: 999,
  },
  playNowText: { color: colors.ink, fontWeight: "700", fontSize: 14 },
  section: { marginBottom: spacing.lg },
  sectionTitle: { color: colors.paper, fontSize: 17, fontWeight: "700", marginLeft: spacing.md, marginBottom: spacing.sm },
  rail: { paddingHorizontal: spacing.sm },
});
