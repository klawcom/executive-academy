import { Tabs } from "expo-router";
import { type ColorValue, Pressable } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { Text } from "@/components/ui/Text";
import { setAppColorScheme, useAppColorScheme, useThemeColors } from "@/lib/theme";

function TabIcon({ name, color }: { name: "contents" | "catalog" | "support" | "profile"; color: ColorValue }) {
  if (name === "contents") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="4" width="18" height="14" rx="2" stroke={color} strokeWidth={2} />
        <Path d="M10 8.5L15 11L10 13.5V8.5Z" fill={color} />
        <Path d="M7 21H17" stroke={color} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    );
  }
  if (name === "catalog") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="3" width="8" height="8" rx="1.5" stroke={color} strokeWidth={2} />
        <Rect x="13" y="3" width="8" height="8" rx="1.5" stroke={color} strokeWidth={2} />
        <Rect x="3" y="13" width="8" height="8" rx="1.5" stroke={color} strokeWidth={2} />
        <Rect x="13" y="13" width="8" height="8" rx="1.5" stroke={color} strokeWidth={2} />
      </Svg>
    );
  }
  if (name === "support") {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M21 12C21 16.4183 16.9706 20 12 20C10.4607 20 9.01172 19.6565 7.74467 19.0511L3 20L4.39499 16.28C3.51156 15.0423 3 13.5743 3 12C3 7.58172 7.02944 4 12 4C16.9706 4 21 7.58172 21 12Z"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={2} />
      <Path d="M4 20C4 16.6863 7.58172 14 12 14C16.4183 14 20 16.6863 20 20" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function ThemeHeaderButton() {
  const scheme = useAppColorScheme();
  const colors = useThemeColors();
  const next = scheme === "dark" ? "light" : "dark";
  return (
    <Pressable
      onPress={() => void setAppColorScheme(next)}
      accessibilityLabel="Alternar tema"
      style={{
        marginRight: 14,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.secondary,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "700", color: colors.foreground }}>
        {scheme === "dark" ? "Claro" : "Escuro"}
      </Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const colors = useThemeColors();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.foreground,
        headerRight: () => <ThemeHeaderButton />,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 66,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "700",
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Meus conteúdos",
          tabBarIcon: ({ color }) => <TabIcon name="contents" color={color} />,
        }}
      />
      <Tabs.Screen
        name="catalogo"
        options={{
          title: "Catálogo",
          tabBarIcon: ({ color }) => <TabIcon name="catalog" color={color} />,
        }}
      />
      <Tabs.Screen
        name="suporte"
        options={{
          title: "Suporte",
          tabBarIcon: ({ color }) => <TabIcon name="support" color={color} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color }) => <TabIcon name="profile" color={color} />,
        }}
      />
    </Tabs>
  );
}
