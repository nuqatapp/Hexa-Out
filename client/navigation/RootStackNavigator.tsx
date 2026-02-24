import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { HeaderButton } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import HomeScreen from "@/screens/HomeScreen";
import LevelSelectScreen from "@/screens/LevelSelectScreen";
import GameScreen from "@/screens/GameScreen";
import VictoryScreen from "@/screens/VictoryScreen";
import SettingsScreen from "@/screens/SettingsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Home: undefined;
  LevelSelect: undefined;
  Game: { levelId: string };
  Victory: { levelId: string; moveCount: number };
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="LevelSelect"
        component={LevelSelectScreen}
        options={({ navigation }) => ({
          headerTitle: "Select Level",
          headerLeft: () => (
            <HeaderButton onPress={() => navigation.navigate("Home")}>
              <Feather name="arrow-left" size={24} color="#FFFFFF" />
            </HeaderButton>
          ),
        })}
      />
      <Stack.Screen
        name="Game"
        component={GameScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Victory"
        component={VictoryScreen}
        options={{
          headerShown: false,
          presentation: "modal",
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerTitle: "Settings",
          presentation: "modal",
        }}
      />
    </Stack.Navigator>
  );
}
