/**
 * Deterministically maps any id/string to one of a curated set of gradient
 * pairs from the Vibestream palette — same palette and hashing as the web
 * app's lib/placeholder.ts, adapted to return a color array instead of a
 * CSS string since React Native's LinearGradient wants `colors: string[]`
 * rather than a `linear-gradient(...)` expression.
 */
const GRADIENT_PAIRS: [string, string][] = [
  ["#E8B74B", "#7C3F2E"], // aurum -> ember
  ["#7C6CF0", "#2C2350"], // violet -> deep indigo
  ["#4B9E8E", "#0F2E2A"], // teal -> pine
  ["#E5484D", "#3A0E12"], // danger red -> maroon
  ["#F5CE7A", "#5B4A1E"], // bright aurum -> bronze
  ["#5A7FE0", "#131B3A"], // blue -> midnight
  ["#C97BD1", "#3A1E42"], // orchid -> plum
  ["#8AA872", "#1E2E14"], // sage -> moss
];

export function gradientColorsFor(id: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return GRADIENT_PAIRS[hash % GRADIENT_PAIRS.length]!;
}
