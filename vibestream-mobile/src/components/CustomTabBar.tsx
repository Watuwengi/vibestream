import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Home, ListMusic, Search, PlayCircle } from "lucide-react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { MiniPlayer } from "@/components/MiniPlayer";
import { colors, spacing } from "@/lib/theme";

const TAB_ICONS = {
  HomeTab: Home,
  SearchTab: Search,
  LibraryTab: ListMusic,
  NowPlayingTab: PlayCircle,
} as const;

const TAB_LABELS = {
  HomeTab: "Home",
  SearchTab: "Search",
  LibraryTab: "Library",
  NowPlayingTab: "Now Playing",
} as const;

export function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingBottom: insets.bottom }]}>
      <MiniPlayer />
      <View style={styles.tabRow}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const Icon = TAB_ICONS[route.name as keyof typeof TAB_ICONS];
          const label = TAB_LABELS[route.name as keyof typeof TAB_LABELS];

          return (
            <Pressable
              key={route.key}
              onPress={() => {
                const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={styles.tabButton}
            >
              <Icon size={22} color={isFocused ? colors.aurum : colors.paperDim} />
              <Text style={[styles.tabLabel, isFocused && { color: colors.aurum }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.ink2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  tabRow: {
    flexDirection: "row",
    paddingTop: spacing.sm,
  },
  tabButton: { flex: 1, alignItems: "center", gap: 3, paddingBottom: spacing.xs },
  tabLabel: { fontSize: 10, color: colors.paperDim, fontWeight: "500" },
});
