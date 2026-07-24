/**
 * All three content tabs (Home, Search, Library) nest a nativestack with
 * this same shape — a tab-specific root screen plus the shared detail
 * screens (Artist/Album/Playlist) every tab can navigate into.
 */
export type ContentStackParamList = {
  Root: undefined;
  Artist: { artistId: string };
  Album: { albumId: string };
  Playlist: { playlistId: string };
};

export type RootTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  LibraryTab: undefined;
  NowPlayingTab: undefined;
};

/**
 * The very top of the navigation tree: the tab bar lives inside "Tabs",
 * with "Queue" presented as a modal over the *entire* app (so it's
 * reachable and looks the same regardless of which tab you opened it
 * from) — mirrors the web app's QueueDrawer, which is similarly mounted
 * once at the app-shell level rather than per-page.
 */
export type RootStackParamList = {
  Tabs: undefined;
  Queue: undefined;
};
