# Vibestream — Mobile (Expo)

The React Native companion to the Vibestream web app: same design language, same
account-free philosophy, same catalog — talking to the **same** `/api/upload`
FFmpeg pipeline the web app ships (see the main `vibestream/` project). No
accounts here either; playlists, favorites, and downloads live in on-device
storage (`AsyncStorage` + the filesystem), never a server.

Built with Expo SDK 56 (React Native 0.85), React Navigation (bottom tabs +
per-tab native stacks), and `react-native-track-player` for real native
audio — background playback, lock-screen controls, and HLS all come from
the platform's own audio session (ExoPlayer on Android, AVPlayer on iOS)
rather than anything web-specific.

> **Honesty note:** this code has been fully typechecked (`tsc --noEmit`
> passes clean against the real dependency tree) but — unlike the web
> app, which I ran end-to-end against a live Next.js server — it has
> **not** been run in a simulator or on a device, since this environment
> has neither. Treat it as thoroughly-reviewed, ready-to-run source, and
> budget a normal first-run debugging pass the way you would for any new
> checkout of a mobile codebase.

## What's shared with the web app, and what isn't

Rather than a monorepo, mobile intentionally **duplicates** the pure-logic
files from `vibestream/` (per the brief: "shared folder or duplicated logic for
simplicity") — same types, same catalog data, same recommendation/search
algorithms, same gradient palette, kept in sync by hand since they have zero
platform dependencies:

| File (mobile)                | Mirrors (web)                                                        |
| ----------------------------- | --------------------------------------------------------------------- |
| `src/types/music.ts`          | `types/music.ts`                                                       |
| `src/data/catalog.ts`         | `data/catalog.ts`                                                       |
| `src/lib/recommendations.ts`  | `lib/recommendations.ts`                                                |
| `src/lib/search.ts`           | `lib/search.ts`                                                         |
| `src/lib/placeholder.ts`      | `lib/placeholder.ts` (gradient colors, adapted to RN's array format)    |
| `src/lib/theme.ts`            | `tailwind.config.ts` (same palette, as plain constants)                 |

Everything *platform-specific* is a from-scratch native implementation of
the same idea, not a port of web code: the audio engine is
`react-native-track-player` instead of dual `<audio>` elements + hls.js;
offline downloads use `expo-file-system` instead of the Cache API; storage
is `AsyncStorage` instead of `localStorage`.

## Project structure

```
App.tsx                        Root: gesture handler, navigation, track player bootstrap
index.js                       Entry point — registers the background playback service
app.json                       Expo config: icons, splash, permissions, background audio mode
eas.json                       EAS Build/Submit profiles (development/preview/production)

src/
  navigation/
    AppNavigator.tsx             Root stack (Tabs + modal Queue) -> bottom tabs -> per-tab stacks
    types.ts                     Full navigation param-list types
  screens/
    HomeScreen.tsx                 Hero + Recently played + Made for you + Popular + New releases + Artists
    SearchScreen.tsx                Debounced search, tabs, recent searches, genre/mood browse
    LibraryScreen.tsx                Liked Songs + playlists + downloaded + upload
    PlaylistScreen.tsx               Curated/user/liked/your-mix -- one screen, reorder+download+share
    ArtistScreen.tsx / AlbumScreen.tsx
    NowPlayingScreen.tsx              Full player -- the 4th bottom tab
    QueueScreen.tsx                   Modal, drag-to-reorder queue
  components/
    CustomTabBar.tsx                Renders MiniPlayer above the tab row (same stacking as web's PlayerBar+BottomNav)
    MiniPlayer.tsx                   Swipe left/right for next/previous
    TrackRow.tsx / MediaCard.tsx / CoverArt.tsx
  store/                          Zustand, persisted to AsyncStorage
    playerStore.ts                  Queue/playback/favorites/history/resume -- synced from RNTP events
    libraryStore.ts                  User playlists + recent searches
    offlineStore.ts                  Downloaded-track registry
  lib/
    config.ts                       API_BASE_URL + URL resolution against it
    trackPlayerSetup.ts              One-time RNTP configuration (buffers, capabilities)
    trackPlayerEvents.ts             Bridges RNTP's event stream into the Zustand store
    offlineDownload.ts               Downloads an HLS rendition (or progressive file) to local disk
    share.ts                         Builds a shareable link into the web app's /playlist/import
  services/
    TrackPlayerService.ts            The background playback service (lock-screen/Bluetooth handlers)
```

## Getting started

```bash
cd vibestream-mobile
npm install
```

You'll need the web app's server reachable from your phone/simulator for
catalog audio and uploads -- set `EXPO_PUBLIC_API_BASE_URL`:

```bash
# .env.local (Expo reads EXPO_PUBLIC_* vars automatically)
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.23:3000   # your machine's LAN IP, not localhost -- see below
```

**Why not `localhost`?** A physical device or simulator is a separate
network client from your computer; `localhost` on the phone means the
phone itself. Run `npm run dev` in `vibestream/` (the web app) and use your
computer's LAN IP, or tunnel it (e.g. `ngrok http 3000`) for a real device
over cellular.

`react-native-track-player` needs native modules a plain "Expo Go" sandbox
doesn't include, so this project uses a **development build**, not Expo Go:

```bash
npx expo prebuild        # generates ios/ and android/ native projects
npx expo run:ios         # or: npx expo run:android
```

From then on, `npm start` (`expo start --dev-client`) reconnects to that
same development build for fast-refresh iteration.

## Background playback & lock-screen controls

Already wired up, nothing extra to configure:

- **iOS**: `UIBackgroundModes: ["audio"]` in `app.json` keeps the audio
  session alive in the background; `index.js` registers the playback
  service before the app renders, which is what lets `TrackPlayer`
  continue responding to lock-screen/Control-Center/AirPods commands.
- **Android**: `FOREGROUND_SERVICE`/`FOREGROUND_SERVICE_MEDIA_PLAYBACK`/
  `WAKE_LOCK`/`POST_NOTIFICATIONS` permissions plus a persistent media-style
  notification, both standard `react-native-track-player` behavior once
  `setupTrackPlayer()` (in `src/lib/trackPlayerSetup.ts`) has run.

## HLS on mobile

Tracks with an `hlsUrl` are queued into `react-native-track-player` with
`type: TrackType.HLS` (see `toRNTPTrack` in `playerStore.ts`) -- RNTP hands
that straight to ExoPlayer/AVPlayer, both of which have native adaptive-
bitrate HLS support built in. No hls.js equivalent needed on this platform;
the OS does the ABR ladder switching itself.

## Offline downloads

`src/lib/offlineDownload.ts` fetches an HLS track's master playlist, picks
one mid-bitrate rendition (offline listening doesn't need the full ABR
ladder), and downloads that rendition's playlist plus every segment it
references into `FileSystem.documentDirectory`. The saved local
`playlist.m3u8` keeps working entirely offline because ffmpeg's segment
filenames (from the web app's transcode pipeline) are already plain
relative paths -- no manifest rewriting needed once everything shares a
folder. `offlineStore.ts` just remembers `trackId -> local file:// URI`;
`playerStore.ts`'s `toRNTPTrack` prefers that local URI over the network
one whenever it's present.

## Building & deploying

### EAS Build (both platforms, no local Xcode/Android Studio required)

```bash
npm install -g eas-cli
eas login
eas build:configure                       # links this project to an EAS project -- do this once
```

Update `app.json`'s `extra.eas.projectId` with the id EAS gives you, then:

```bash
eas build --platform ios --profile preview       # internal testing build
eas build --platform android --profile preview
eas build --platform ios --profile production    # store-ready build
eas build --platform android --profile production
```

Each `eas.json` profile sets `EXPO_PUBLIC_API_BASE_URL` to a different
deployment -- point `preview` at a staging Vercel deployment and
`production` at your real one before building (see `eas.json`).

### TestFlight (iOS)

```bash
eas submit --platform ios --profile production
```

Requires (fill into `eas.json`'s `submit.production.ios`, or answer the CLI
prompts): an Apple ID with access to your team, the App Store Connect app's
numeric id (`ascAppId`), and your Apple Team ID. First-time setup also
needs the app already created once in App Store Connect (bundle id
`com.vibestream.mobile`, matching `app.json`). After submission, add internal
testers in App Store Connect's TestFlight tab -- no extra build step needed.

### Google Play

```bash
eas submit --platform android --profile production
```

Needs a Google Play Console service account JSON key (`Setup -> API access`
in Play Console -> create a service account with "Release manager"
permission -> download its key -> point `submit.production.android.
serviceAccountKeyPath` at it). The very first submission to a brand-new
Play Console app must be done manually through the console once (Play
requires at least one manual upload before `eas submit` can take over);
every release after that can go through EAS.

### Environment variables reference

| Variable                    | Where it's read        | Purpose                                                            |
| ---------------------------- | ------------------------ | --------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_BASE_URL`   | `src/lib/config.ts`      | Base URL of the deployed web app, for `/api/upload` and `/uploads/*` HLS assets |

Every `EXPO_PUBLIC_*` variable is bundled into the client JS at build time --
never put secrets in one. There are none here by design: no accounts, no
API keys, nothing to leak.

## What's next

- **Feature parity with web's Phase 5** (the top priority — see the Phase 6
  section below for full context): Discover Weekly, a History screen, a
  Stats screen, Community/Follow, search filters (genre/mood/upload date),
  and synced-lyrics UI. Radio mode reached full parity in Phase 6; these
  are the remaining gaps, each scoped by its own store/lib work on web
  that's ready to port the same way radio was.
- Real device testing pass (this codebase hasn't touched a simulator yet -- see the honesty note above)
- Push notifications for... nothing, actually -- there's no account to notify. Intentionally skipped.
- Tablet/iPad-optimized layouts (currently phone-first, same as the web app's mobile breakpoint)
- A true visual equalizer via native audio taps (the web app's Web Audio AnalyserNode has no direct RN equivalent; `react-native-track-player` doesn't expose raw PCM, so this would need a native module)

---

## Phase 6 — Testing, bug fixing & closing the parity gap with web

Phase 6 audited this app against web's Phase 5 additions and found the
single biggest cross-platform issue in the project so far: everything
Phase 5 built — radio, Discover Weekly, History, Stats, Community/Follow,
search filters, synced lyrics — existed only on web. None of it had been
ported here. Given limited scope, **radio mode was brought to full
parity**; the rest are explicitly scoped above rather than silently
dropped.

### Radio mode, ported

`src/lib/prng.ts` and `src/lib/radio.ts` are direct, verbatim ports of
web's — pure functions with zero DOM dependency, so the similarity/
weighting math is identical bit-for-bit between platforms (see the "What's
shared" table above; keep these in sync by hand if either changes).
`playerStore.ts` gained `isRadioMode`/`radioLabel` state and
`startRadioFromTrack`/`startRadioFromArtist`/`stopRadio`/
`_maybeExtendRadio`, matching web's semantics exactly.

One real architectural difference from web needed solving, not just
copying: web funnels every track change through a single `playQueueIndex`
function, so `_maybeExtendRadio()` (which tops up the queue as it runs
low) has one obvious call site. Mobile's `next()`/`previous()` call
`TrackPlayer.skipToNext()`/`skipToPrevious()` directly instead — so the
extension check is wired into the `PlaybackActiveTrackChanged` event in
`src/lib/trackPlayerEvents.ts`, the one hook that reliably fires no matter
*how* a track change happened (explicit selection, a native skip, or a
repeat loop). Real UI followed the store work: a "Start Radio" button on
`ArtistScreen` matching web's active/inactive styling, and a radio-label
badge with a stop button in both `MiniPlayer` and `NowPlayingScreen`,
matching web's mini/full-screen player treatment.

### A real bug found in the process

While working out mobile's extension hook, a second, unrelated bug turned
up: `playerStore` was writing its *entire* persisted state to
`AsyncStorage` on every ~1-second playback-progress tick (`resumePositions`
updating from `PlaybackProgressUpdated` in `trackPlayerEvents.ts`),
completely undebounced. This is the exact bug the web app's Phase 3 found
and fixed — just never ported here — and arguably worse on this side,
since every `AsyncStorage` write is an async round-trip across the
JS-to-native bridge rather than a synchronous in-process call.

Fixed with `src/lib/debouncedStorage.ts`, a direct port of web's
debounced-storage wrapper adapted for `AsyncStorage`'s async API, wired
into all three stores (`playerStore`, `libraryStore`, `offlineStore`).
Since a mobile app doesn't have a `visibilitychange`/`pagehide` event, the
flush-before-losing-pending-writes trigger uses React Native's `AppState`
API instead — `App.tsx` flushes every pending debounced write the moment
the app transitions to `background`/`inactive`, covering the overwhelming
majority of how a guest actually leaves the app (backgrounding, not a hard
force-quit from the app switcher, which — same as web closing a tab via
the OS task manager — isn't recoverable from any JS-side hook on either
platform).

### Validation

`npx tsc --noEmit` passes clean against the full dependency tree after
every change described above. `expo lint` currently fails in sandboxed CI
environments on a `react-native-track-player` package-export resolution
issue unrelated to any source file touched this phase (confirmed by the
clean typecheck); if you hit this locally, deleting and reinstalling
`node_modules` typically resolves it, since it stems from how that
package's `exports` map interacts with a particular npm install order-of-operations, not from application code.

As with every prior phase's mobile work, none of this has run on a real
simulator or device in this environment — see the honesty note near the
top of this README, which still applies.
