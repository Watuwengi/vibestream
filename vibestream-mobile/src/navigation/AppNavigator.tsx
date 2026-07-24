import type { ComponentType } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { HomeScreen } from "@/screens/HomeScreen";
import { SearchScreen } from "@/screens/SearchScreen";
import { LibraryScreen } from "@/screens/LibraryScreen";
import { NowPlayingScreen } from "@/screens/NowPlayingScreen";
import { ArtistScreen } from "@/screens/ArtistScreen";
import { AlbumScreen } from "@/screens/AlbumScreen";
import { PlaylistScreen } from "@/screens/PlaylistScreen";
import { QueueScreen } from "@/screens/QueueScreen";
import { CustomTabBar } from "@/components/CustomTabBar";
import { colors } from "@/lib/theme";
import type { ContentStackParamList, RootStackParamList, RootTabParamList } from "@/navigation/types";

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();
const ContentStack = createNativeStackNavigator<ContentStackParamList>();

const detailScreenOptions = {
  headerStyle: { backgroundColor: colors.ink2 },
  headerTintColor: colors.paper,
  headerShadowVisible: false,
  headerBackTitle: "Back",
} as const;

/**
 * Home/Search/Library each get their own independent native-stack so
 * pushing into Artist/Album/Playlist keeps that tab's bar item visible
 * and highlighted, and preserves each tab's own back-stack when you
 * switch away and back — standard "one stack per tab" pattern.
 */
function makeContentStackScreen(RootScreen: ComponentType) {
  return function ContentStackScreen() {
    return (
      <ContentStack.Navigator screenOptions={detailScreenOptions}>
        <ContentStack.Screen name="Root" component={RootScreen} options={{ headerShown: false }} />
        <ContentStack.Screen name="Artist" component={ArtistScreen} options={{ title: "" }} />
        <ContentStack.Screen name="Album" component={AlbumScreen} options={{ title: "" }} />
        <ContentStack.Screen name="Playlist" component={PlaylistScreen} options={{ title: "" }} />
      </ContentStack.Navigator>
    );
  };
}

const HomeStackScreen = makeContentStackScreen(HomeScreen);
const SearchStackScreen = makeContentStackScreen(SearchScreen);
const LibraryStackScreen = makeContentStackScreen(LibraryScreen);

function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="HomeTab" component={HomeStackScreen} />
      <Tab.Screen name="SearchTab" component={SearchStackScreen} />
      <Tab.Screen name="LibraryTab" component={LibraryStackScreen} />
      <Tab.Screen name="NowPlayingTab" component={NowPlayingScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="Tabs" component={Tabs} />
      <RootStack.Screen
        name="Queue"
        component={QueueScreen}
        options={{ presentation: "modal" }}
      />
    </RootStack.Navigator>
  );
}
