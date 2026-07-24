import { useMemo, useState } from "react";
import { Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { Check, Download, Link2, Loader2, Pause, Play } from "lucide-react-native";
import type { RouteProp } from "@react-navigation/native";
import { useRoute } from "@react-navigation/native";
import DraggableFlatList, { type RenderItemParams } from "react-native-draggable-flatlist";
import { CoverArt } from "@/components/CoverArt";
import { TrackRow } from "@/components/TrackRow";
import { allCuratedPlaylists } from "@/data/catalog";
import { computeForYouMix } from "@/lib/recommendations";
import { buildShareUrl } from "@/lib/share";
import { formatTime } from "@/lib/utils";
import { useLibraryStore } from "@/store/libraryStore";
import { usePlayerStore } from "@/store/playerStore";
import { useOfflineStore } from "@/store/offlineStore";
import { colors, radius, spacing } from "@/lib/theme";
import type { ContentStackParamList } from "@/navigation/types";
import type { Track } from "@/types/music";

const LIKED_SONGS_ID = "liked-songs";
const YOUR_MIX_ID = "your-mix";

export function PlaylistScreen() {
  const route = useRoute<RouteProp<ContentStackParamList, "Playlist">>();
  const { playlistId: id } = route.params;
  const isLiked = id === LIKED_SONGS_ID;
  const isYourMix = id === YOUR_MIX_ID;

  const userPlaylist = useLibraryStore((s) => s.playlists[id]);
  const renamePlaylist = useLibraryStore((s) => s.renamePlaylist);
  const reorderQueueInPlaylist = useLibraryStore((s) => s.reorderPlaylistTrack);
  const removeTrackFromPlaylist = useLibraryStore((s) => s.removeTrackFromPlaylist);

  const favorites = usePlayerStore((s) => s.favorites);
  const history = usePlayerStore((s) => s.history);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const library = usePlayerStore((s) => s.library);
  const currentTrack = usePlayerStore((s) => s.currentTrack());
  const status = usePlayerStore((s) => s.status);
  const playTrackInContext = usePlayerStore((s) => s.playTrackInContext);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const downloaded = useOfflineStore((s) => s.downloaded);
  const downloadingIds = useOfflineStore((s) => s.downloadingIds);
  const downloadTrack = useOfflineStore((s) => s.downloadTrack);
  const removeDownload = useOfflineStore((s) => s.removeDownload);

  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const curatedPlaylist = allCuratedPlaylists.find((p) => p.id === id);
  const playlist = userPlaylist ?? curatedPlaylist;

  const yourMixTracks = useMemo(
    () => (isYourMix ? computeForYouMix(history, favorites, library, 20) : []),
    [isYourMix, history, favorites, library]
  );

  const trackIds = useMemo(() => {
    if (isLiked) return favorites;
    if (isYourMix) return yourMixTracks.map((t) => t.id);
    return playlist?.trackIds ?? [];
  }, [isLiked, isYourMix, favorites, yourMixTracks, playlist]);

  const tracks = useMemo(
    () => trackIds.map((tid) => library[tid]).filter((t): t is Track => !!t),
    [trackIds, library]
  );

  if (!isLiked && !isYourMix && !playlist) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>This playlist doesn&rsquo;t exist, or was deleted.</Text>
      </View>
    );
  }

  const title = isLiked ? "Liked Songs" : isYourMix ? "Your Mix" : playlist!.name;
  const canEdit = !isLiked && !isYourMix && !!userPlaylist?.isUserCreated;
  const totalDuration = tracks.reduce((sum, t) => sum + t.duration, 0);
  const isThisPlaying = !!currentTrack && trackIds.includes(currentTrack.id) && status === "playing";

  // Unlike the web app, mobile uploads always go through the server
  // transcode pipeline (see playerStore's ingestUploadedFile) — there's no
  // client-only IndexedDB-blob equivalent on this platform, so every track
  // here is network-addressable and can be downloaded for offline use.
  const downloadableTracks = tracks;
  const allDownloaded = downloadableTracks.length > 0 && downloadableTracks.every((t) => t.id in downloaded);
  const anyDownloading = downloadableTracks.some((t) => downloadingIds.includes(t.id));

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    if (currentTrack && trackIds.includes(currentTrack.id)) togglePlay();
    else playTrackInContext(tracks[0]!.id, trackIds);
  };

  const handleToggleDownloadAll = () => {
    if (allDownloaded) downloadableTracks.forEach((t) => removeDownload(t.id));
    else downloadableTracks.forEach((t) => downloadTrack(t));
  };

  const handleShare = async () => {
    if (!playlist) return;
    const url = buildShareUrl({ name: playlist.name, description: playlist.description, trackIds }, library);
    await Share.share({ message: url, url });
  };

  const commitRename = () => {
    if (userPlaylist) renamePlaylist(userPlaylist.id, nameDraft);
    setRenaming(false);
  };

  const renderRow = ({ item, getIndex, drag }: RenderItemParams<Track>) => {
    const index = getIndex() ?? 0;
    return (
      <TrackRow
        track={item}
        index={index}
        contextIds={trackIds}
        dragHandle={canEdit ? drag : undefined}
        onRemove={
          isLiked
            ? () => toggleFavorite(item.id)
            : canEdit
              ? () => removeTrackFromPlaylist(userPlaylist!.id, item.id)
              : undefined
        }
      />
    );
  };

  const header = (
    <>
      <View style={styles.header}>
        {isLiked ? (
          <View style={[styles.likedCover]}>
            <Play size={48} color={colors.ink} fill={colors.ink} />
          </View>
        ) : (
          <CoverArt seed={isYourMix ? YOUR_MIX_ID : playlist!.id} size={180} />
        )}
        <Text style={styles.kicker}>Playlist</Text>
        {renaming ? (
          <TextInput
            autoFocus
            value={nameDraft}
            onChangeText={setNameDraft}
            onBlur={commitRename}
            onSubmitEditing={commitRename}
            style={styles.titleInput}
          />
        ) : (
          <Pressable
            onPress={() => {
              if (!canEdit) return;
              setNameDraft(title);
              setRenaming(true);
            }}
          >
            <Text style={styles.title}>{title}</Text>
          </Pressable>
        )}
        <Text style={styles.meta}>
          {tracks.length} {tracks.length === 1 ? "song" : "songs"}
          {totalDuration > 0 ? ` · ${formatTime(totalDuration)}` : ""}
        </Text>
      </View>

      <View style={styles.actionRow}>
        {tracks.length > 0 && (
          <Pressable style={styles.playButton} onPress={handlePlayAll}>
            {isThisPlaying ? (
              <Pause size={22} color={colors.ink} fill={colors.ink} />
            ) : (
              <Play size={22} color={colors.ink} fill={colors.ink} style={{ marginLeft: 2 }} />
            )}
          </Pressable>
        )}
        {downloadableTracks.length > 0 && (
          <Pressable
            style={styles.iconButton}
            disabled={anyDownloading}
            onPress={handleToggleDownloadAll}
          >
            {anyDownloading ? (
              <Loader2 size={20} color={colors.paperDim} />
            ) : allDownloaded ? (
              <Check size={20} color={colors.aurum} />
            ) : (
              <Download size={20} color={colors.paperDim} />
            )}
          </Pressable>
        )}
        {!isLiked && !isYourMix && (
          <Pressable
            style={styles.iconButton}
            onPress={() =>
              handleShare().catch(() => Alert.alert("Couldn't share", "Please try again."))
            }
          >
            <Link2 size={20} color={colors.paperDim} />
          </Pressable>
        )}
      </View>
    </>
  );

  if (tracks.length === 0) {
    return (
      <View style={styles.screen}>
        {header}
        <Text style={styles.emptyInline}>
          {isLiked
            ? "Songs you like will appear here."
            : isYourMix
              ? "Play a few songs and your mix will start taking shape."
              : "This playlist is empty."}
        </Text>
      </View>
    );
  }

  return (
    <DraggableFlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={tracks}
      keyExtractor={(t) => t.id}
      renderItem={renderRow}
      ListHeaderComponent={header}
      onDragEnd={({ from, to }) => {
        if (canEdit && userPlaylist) reorderQueueInPlaylist(userPlaylist.id, from, to);
      }}
      activationDistance={canEdit ? 0 : 100000} // effectively disables drag when not editable
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  header: { alignItems: "center", gap: spacing.xs, marginBottom: spacing.md },
  likedCover: {
    width: 180,
    height: 180,
    borderRadius: radius.lg,
    backgroundColor: colors.aurum,
    alignItems: "center",
    justifyContent: "center",
  },
  kicker: { color: colors.paperDim, fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginTop: spacing.md },
  title: { color: colors.paper, fontSize: 24, fontWeight: "700", textAlign: "center" },
  titleInput: {
    color: colors.paper,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.aurum,
    minWidth: 160,
  },
  meta: { color: colors.paperDim, fontSize: 13 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.md },
  playButton: {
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
  iconButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.ink },
  emptyText: { color: colors.paperDim },
  emptyInline: { color: colors.paperDim, textAlign: "center", marginTop: spacing.xl },
});
