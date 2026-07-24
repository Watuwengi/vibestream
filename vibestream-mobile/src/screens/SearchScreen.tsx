import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Search as SearchIcon, X } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { TrackRow } from "@/components/TrackRow";
import { MediaCard } from "@/components/MediaCard";
import { genreTags, moodTags } from "@/data/catalog";
import { searchCatalog, totalResultCount } from "@/lib/search";
import { useLibraryStore } from "@/store/libraryStore";
import { colors, radius, spacing } from "@/lib/theme";
import type { ContentStackParamList } from "@/navigation/types";

type Tab = "all" | "tracks" | "artists" | "albums" | "playlists";
const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "tracks", label: "Songs" },
  { id: "artists", label: "Artists" },
  { id: "albums", label: "Albums" },
  { id: "playlists", label: "Playlists" },
];

export function SearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ContentStackParamList>>();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");

  const recentSearches = useLibraryStore((s) => s.recentSearches);
  const addRecentSearch = useLibraryStore((s) => s.addRecentSearch);
  const removeRecentSearch = useLibraryStore((s) => s.removeRecentSearch);
  const clearRecentSearches = useLibraryStore((s) => s.clearRecentSearches);
  const userPlaylists = useLibraryStore((s) => s.playlists);

  useEffect(() => {
    const handle = setTimeout(() => setQuery(input), 200);
    return () => clearTimeout(handle);
  }, [input]);

  useEffect(() => {
    if (query.trim().length < 2) return;
    const handle = setTimeout(() => addRecentSearch(query), 600);
    return () => clearTimeout(handle);
  }, [query, addRecentSearch]);

  const results = useMemo(() => searchCatalog(query, Object.values(userPlaylists)), [query, userPlaylists]);
  const count = totalResultCount(results);
  const trimmed = query.trim();

  return (
    <View style={styles.screen}>
      <View style={styles.searchBar}>
        <SearchIcon size={16} color={colors.paperDim} />
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Songs, artists, albums, or playlists"
          placeholderTextColor={colors.paperDim}
          style={styles.input}
        />
        {input.length > 0 && (
          <Pressable onPress={() => setInput("")} hitSlop={8}>
            <X size={16} color={colors.paperDim} />
          </Pressable>
        )}
      </View>

      {!trimmed ? (
        <ScrollView contentContainerStyle={styles.content}>
          {recentSearches.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Recent searches</Text>
                <Pressable onPress={clearRecentSearches}>
                  <Text style={styles.clearAll}>Clear all</Text>
                </Pressable>
              </View>
              <View style={styles.chipWrap}>
                {recentSearches.map((q) => (
                  <View key={q} style={styles.chip}>
                    <Pressable onPress={() => setInput(q)}>
                      <Text style={styles.chipText}>{q}</Text>
                    </Pressable>
                    <Pressable onPress={() => removeRecentSearch(q)} hitSlop={8}>
                      <X size={12} color={colors.paperDim} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          )}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Browse genres</Text>
            <View style={styles.tileWrap}>
              {[...genreTags, ...moodTags].map((tag) => (
                <Pressable key={tag} onPress={() => setInput(tag)} style={styles.tile}>
                  <Text style={styles.tileText}>{tag}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : count === 0 ? (
        <Text style={styles.noResults}>No results for &ldquo;{trimmed}&rdquo;.</Text>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabRow}>
            {TABS.map(({ id, label }) => (
              <Pressable key={id} onPress={() => setTab(id)} style={[styles.tabChip, tab === id && styles.tabChipActive]}>
                <Text style={[styles.tabChipText, tab === id && styles.tabChipTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <FlatList
            contentContainerStyle={styles.content}
            data={tab === "all" || tab === "tracks" ? results.tracks : []}
            keyExtractor={(t) => t.id}
            renderItem={({ item, index }) => (
              <TrackRow track={item} index={index} contextIds={results.tracks.map((t) => t.id)} />
            )}
            ListHeaderComponent={
              tab === "all" ? (
                <>
                  {results.artists.length > 0 && (
                    <HorizontalResultSection title="Artists">
                      {results.artists.map((a) => (
                        <MediaCard
                          key={a.id}
                          title={a.name}
                          coverSeed={a.id}
                          shape="circle"
                          onPress={() => navigation.navigate("Artist", { artistId: a.id })}
                        />
                      ))}
                    </HorizontalResultSection>
                  )}
                  {results.albums.length > 0 && (
                    <HorizontalResultSection title="Albums">
                      {results.albums.map((al) => (
                        <MediaCard
                          key={al.id}
                          title={al.title}
                          coverSeed={al.id}
                          playTrackIds={al.trackIds}
                          onPress={() => navigation.navigate("Album", { albumId: al.id })}
                        />
                      ))}
                    </HorizontalResultSection>
                  )}
                  {results.tracks.length > 0 && <Text style={styles.sectionTitle}>Songs</Text>}
                </>
              ) : null
            }
          />
        </View>
      )}
    </View>
  );
}

function HorizontalResultSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.ink2,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: radius.full,
  },
  input: { flex: 1, color: colors.paper, fontSize: 14 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  section: { marginBottom: spacing.lg },
  sectionHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm },
  sectionTitle: { color: colors.paper, fontSize: 16, fontWeight: "700", marginBottom: spacing.sm },
  clearAll: { color: colors.paperDim, fontSize: 12, fontWeight: "600" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.ink2,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  chipText: { color: colors.paper, fontSize: 13 },
  tileWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tile: { backgroundColor: colors.ink3, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md },
  tileText: { color: colors.paper, fontSize: 13, fontWeight: "600" },
  noResults: { color: colors.paperDim, padding: spacing.md },
  tabRow: { flexGrow: 0, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  tabChip: {
    backgroundColor: colors.ink2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 2,
    borderRadius: radius.full,
    marginRight: spacing.sm,
  },
  tabChipActive: { backgroundColor: colors.paper },
  tabChipText: { color: colors.paperDim, fontSize: 13, fontWeight: "600" },
  tabChipTextActive: { color: colors.ink },
});
