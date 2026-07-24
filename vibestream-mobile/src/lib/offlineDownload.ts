import * as FileSystem from "expo-file-system";
import type { Track } from "@/types/music";
import { resolveMediaUrl } from "@/lib/config";

const OFFLINE_ROOT = `${FileSystem.documentDirectory}offline/`;

function parseM3u8Lines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));
}

/** Picks the middle-bitrate rendition URI out of a master playlist — offline downloads don't need the full ABR ladder, just one good-enough quality. */
function pickMediumRenditionUri(masterText: string): string {
  const uris = parseM3u8Lines(masterText);
  if (uris.length === 0) throw new Error("Master playlist has no renditions.");
  return uris[Math.floor((uris.length - 1) / 2)]!;
}

/**
 * Downloads everything needed to play `track` with zero network access,
 * returning a local file:// URI to hand to react-native-track-player.
 *
 * For HLS tracks: fetches the master playlist, picks one rendition (medium
 * bitrate — offline listening doesn't need adaptive switching), and
 * downloads that rendition's playlist + every segment it references into
 * one local folder. Because ffmpeg's segment filenames are already plain
 * relative names within their rendition folder (see the web app's
 * lib/server/ffmpeg.ts), no manifest rewriting is needed — the downloaded
 * playlist keeps working as-is once it and its segments share a directory.
 */
export async function downloadTrackForOffline(track: Track): Promise<string> {
  const dir = `${OFFLINE_ROOT}${track.id}/`;
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

  if (track.hlsUrl) {
    const masterUrl = resolveMediaUrl(track.hlsUrl);
    const masterText = await (await fetch(masterUrl)).text();
    const renditionRelative = pickMediumRenditionUri(masterText);
    const renditionUrl = new URL(renditionRelative, masterUrl).toString();
    const renditionText = await (await fetch(renditionUrl)).text();

    const localPlaylistPath = `${dir}playlist.m3u8`;
    await FileSystem.writeAsStringAsync(localPlaylistPath, renditionText);

    const segmentRelatives = parseM3u8Lines(renditionText);
    for (const segmentRelative of segmentRelatives) {
      const segmentUrl = new URL(segmentRelative, renditionUrl).toString();
      await FileSystem.downloadAsync(segmentUrl, `${dir}${segmentRelative}`);
    }
    return localPlaylistPath;
  }

  if (track.src) {
    const localPath = `${dir}audio${guessExtension(track.src)}`;
    await FileSystem.downloadAsync(resolveMediaUrl(track.src), localPath);
    return localPath;
  }

  throw new Error("Nothing downloadable for this track.");
}

export async function deleteOfflineTrack(trackId: string): Promise<void> {
  await FileSystem.deleteAsync(`${OFFLINE_ROOT}${trackId}/`, { idempotent: true });
}

function guessExtension(url: string): string {
  const match = /\.(mp3|m4a|aac|wav|ogg)(\?|$)/i.exec(url);
  return match ? `.${match[1]}` : ".mp3";
}
