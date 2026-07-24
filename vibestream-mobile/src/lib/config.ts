/**
 * Vibestream's mobile app has no "same origin" concept the way a browser tab
 * does, so it needs to know explicitly where the web app's server (and
 * therefore its /api/upload endpoint and any /uploads/* HLS assets) lives.
 *
 * Set this via an EAS build-time env var (see mobile README, "Environment
 * variables") — never hardcode a production URL here.
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

/** Resolves a possibly-relative URL (e.g. "/uploads/x/master.m3u8") against API_BASE_URL. Absolute URLs pass through unchanged. */
export function resolveMediaUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}
