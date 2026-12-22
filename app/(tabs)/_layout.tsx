import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTema } from "../../tema";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { cores, tema } = useTema();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: "transparent" },
        tabBarShowLabel: true,
        tabBarActiveTintColor: cores.destaque,
        tabBarInactiveTintColor: cores.textoSecundario,
        tabBarActiveBackgroundColor: cores.abaAtiva,
        tabBarInactiveBackgroundColor: "transparent",
        tabBarHideOnKeyboard: true,
        tabBarItemStyle: {
          borderRadius: 13,
          overflow: "hidden",
          marginHorizontal: 3,
          marginVertical: 1,
        },
        tabBarLabelStyle: {
          fontFamily: "Poppins_600SemiBold",
          fontSize: 11,
          marginTop: -2,
        },
        tabBarStyle: {
          position: "absolute",
          bottom: insets.bottom + 8,
          left: 0,
          right: 0,
          marginHorizontal: 12,
          height: 56,
          borderRadius: 12,
          backgroundColor: cores.barra,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: cores.borda,
          elevation: tema === "claro" ? 5 : 0,
          paddingTop: 3,
          paddingBottom: 3,
          paddingHorizontal: 5,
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
              size={24}
              color={focused ? cores.destaque : cores.textoSecundario}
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
              size={28}
              color={focused ? cores.destaque : cores.textoSecundario}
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
              size={24}
              color={focused ? cores.destaque : cores.textoSecundario}
            />
          ),
        }}
      />
    </Tabs>
  );
}
