import React from "react";
import { View, StyleSheet, Image, Platform, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ThemedText } from "@/components/ThemedText";
import { HexButton } from "@/components/HexButton";
import { IconButton } from "@/components/IconButton";
import { StarfieldBackground } from "@/components/StarfieldBackground";
import { GlassCard } from "@/components/GlassCard";
import { CircularProgress } from "@/components/CircularProgress";
import { useProgress } from "@/hooks/useProgress";
import { Spacing } from "@/constants/theme";
import { getTotalLevelCount } from "@/game/levels";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { progress, loading, refresh, addCoins } = useProgress();

  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [refresh])
  );

  const completedCount = progress?.completedLevelIds.length || 0;
  const totalLevels = getTotalLevelCount();

  const handlePlay = () => {
    navigation.navigate("LevelSelect");
  };

  const handleSettings = () => {
    navigation.navigate("Settings");
  };

  return (
    <View style={styles.container}>
      <StarfieldBackground />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + Spacing["2xl"],
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        <GlassCard style={styles.mainCard}>
          <View style={styles.logoContainer}>
            <Image
              source={require("../../assets/images/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={styles.titleContainer}>
            <ThemedText style={styles.titlePart}>Hexa</ThemedText>
            <ThemedText style={styles.titlePartAccent}>Out</ThemedText>
          </View>

          <View style={styles.progressContainer}>
            <CircularProgress 
              current={completedCount + 1} 
              total={totalLevels}
              size={140}
              strokeWidth={6}
            />
          </View>

          <View style={styles.playContainer}>
            <HexButton 
              label="Play" 
              subLabel="Tap to Start"
              onPress={handlePlay} 
              size={70} 
            />
          </View>
        </GlassCard>

        <View style={styles.footer}>
          <Pressable
            onPress={async () => { await addCoins(100); await refresh(); }}
            style={{ backgroundColor: "rgba(34,211,238,0.2)", borderRadius: 12, paddingVertical: 8, paddingHorizontal: 16, borderWidth: 1, borderColor: "rgba(34,211,238,0.5)" }}
          >
            <ThemedText style={{ color: "#22D3EE", fontFamily: "Nunito_700Bold", fontSize: 14 }}>+100 Coins (Test)</ThemedText>
          </Pressable>
          <View style={styles.settingsButton}>
            <IconButton icon="settings" onPress={handleSettings} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  mainCard: {
    flex: 1,
    marginTop: Spacing["3xl"],
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing["2xl"],
    alignItems: "center",
  },
  logoContainer: {
    marginTop: -60,
    marginBottom: Spacing.md,
    ...Platform.select({
      web: {
        filter: "drop-shadow(0 0 20px rgba(34, 211, 238, 0.5))",
      },
      default: {
        shadowColor: "#22D3EE",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
      },
    }),
  },
  logo: {
    width: 120,
    height: 120,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  titlePart: {
    fontSize: 30,
    lineHeight: 46,
    fontFamily: "Nunito_800ExtraBold",
    fontWeight: "800",
    color: "#FFFFFF",
  },
  titlePartAccent: {
    fontSize: 30,
    lineHeight: 46,
    fontFamily: "Nunito_800ExtraBold",
    fontWeight: "800",
    color: "#22D3EE",
    marginLeft: 8,
  },
  progressContainer: {
    marginVertical: Spacing["3xl"],
  },
  playContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  settingsButton: {
    backgroundColor: "rgba(30, 41, 59, 0.7)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
    borderRadius: 30,
    padding: 4,
  },
});
