import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        sceneStyle: {
          backgroundColor: "transparent",
        },

        tabBarShowLabel: true,
        tabBarActiveTintColor: "#38BDF8",
        tabBarInactiveTintColor: "#94A3B8",

        tabBarLabelStyle: {
          fontFamily: "Poppins_500Medium",
          fontSize: 11,
          marginTop: -2,
        },

        tabBarStyle: {
          position: "absolute",
          bottom: insets.bottom + 8,
          left: 12,
          right: 12,
          marginHorizontal: 12,
          height: 65,
          borderRadius: 22,
          backgroundColor: "rgba(7, 17, 31, 0.80)",
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: "rgba(56, 189, 248, 0.35)",
          elevation: 0,
          paddingTop: 6,
          paddingBottom: 6,
        },
      }}
    >
      <Tabs.Screen
        name="audios"
        options={{
          title: "Áudios",
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="musical-notes-outline"
              size={25}
              color={focused ? "#38BDF8" : "#94A3B8"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="pulse-outline"
              size={32}
              color={focused ? "#38BDF8" : "#94A3B8"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: "Ajustes",
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="settings-outline"
              size={25}
              color={focused ? "#38BDF8" : "#94A3B8"}
            />
          ),
        }}
      />
    </Tabs>
  );
}