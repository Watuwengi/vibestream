import type { Track } from "@/types/music";
import { API_BASE_URL } from "@/lib/config";

/**
 * Mirrors the web app's lib/share.ts encoding exactly (same field names,
 * same base64url scheme) so a link generated here opens correctly in the
 * web app's /playlist/import page — sharing works across platforms with
 * zero server involvement, same as the web-to-web case.
 *
 * Mobile only ever *encodes* (to share out); decoding/importing a shared
 * link happens on the web app, which every platform can open.
 */

interface SharedTrackDescriptor {
  i: string;
  t: string;
  a: string;
  d: number;
  s?: string;
  h?: string;
}

export function buildShareUrl(
  playlist: { name: string; description?: string; trackIds: string[] },
  library: Record<string, Track>
): string {
  const allTracks = playlist.trackIds.map((id) => library[id]).filter((t): t is Track => !!t);
  const shareable = allTracks.filter((t) => t.sourceType !== "upload");

  const payload = {
    n: playlist.name,
    ds: playlist.description,
    tr: shareable.map(
      (t): SharedTrackDescriptor => ({
        i: t.id,
        t: t.title,
        a: t.artist,
        d: Math.round(t.duration),
        s: t.src,
        h: t.hlsUrl,
      })
    ),
  };

  const encoded = base64UrlEncode(JSON.stringify(payload));
  return `${API_BASE_URL}/playlist/import?data=${encoded}`;
}

const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/**
 * A dependency-free UTF-8-safe base64url encoder. Deliberately doesn't rely
 * on `btoa` (not guaranteed present on Hermes/React Native — unlike a
 * browser) or Node's `Buffer` (not present on-device at all); `TextEncoder`
 * is the one of these three that's reliably available in modern RN/Hermes.
 */
function base64UrlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!;
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    result += BASE64_CHARS[b0 >> 2];
    result += BASE64_CHARS[((b0 & 0x03) << 4) | (b1 !== undefined ? b1 >> 4 : 0)];
    result += b1 !== undefined ? BASE64_CHARS[((b1 & 0x0f) << 2) | (b2 !== undefined ? b2 >> 6 : 0)] : "";
    result += b2 !== undefined ? BASE64_CHARS[b2 & 0x3f] : "";
  }
  return result.replace(/\+/g, "-").replace(/\//g, "_");
}
