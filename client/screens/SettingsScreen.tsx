import React, { useState } from "react";
import { View, StyleSheet, Switch, Alert, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useProgress } from "@/hooks/useProgress";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getTotalLevels } from "@/game/levels";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { progress, updateSettings, resetProgress, loading } = useProgress();

  const [soundEnabled, setSoundEnabled] = useState(progress?.soundEnabled ?? true);
  const [hapticEnabled, setHapticEnabled] = useState(progress?.hapticEnabled ?? true);

  const handleSoundToggle = async (value: boolean) => {
    setSoundEnabled(value);
    await updateSettings({ soundEnabled: value });
  };

  const handleHapticToggle = async (value: boolean) => {
    setHapticEnabled(value);
    await updateSettings({ hapticEnabled: value });
  };

  const handleResetProgress = () => {
    Alert.alert(
      "Reset Progress",
      "This will delete all your saved progress and start from the beginning. Are you sure?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await resetProgress();
            setSoundEnabled(true);
            setHapticEnabled(true);
          },
        },
      ]
    );
  };

  const completedCount = progress?.completedLevelIds.length || 0;
  const totalLevels = getTotalLevels();
  const hintsUsed = progress?.hintsUsed || 0;

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Game Settings
          </ThemedText>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Feather name="volume-2" size={20} color={theme.text} />
                <ThemedText style={styles.settingLabel}>Sound</ThemedText>
              </View>
              <Switch
                value={soundEnabled}
                onValueChange={handleSoundToggle}
                trackColor={{ false: theme.border, true: theme.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Feather name="smartphone" size={20} color={theme.text} />
                <ThemedText style={styles.settingLabel}>
                  Haptic Feedback
                </ThemedText>
              </View>
              <Switch
                value={hapticEnabled}
                onValueChange={handleHapticToggle}
                trackColor={{ false: theme.border, true: theme.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Statistics
          </ThemedText>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.statRow}>
              <ThemedText style={styles.statLabel}>Levels Completed</ThemedText>
              <ThemedText style={styles.statValue}>
                {completedCount} / {totalLevels}
              </ThemedText>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.statRow}>
              <ThemedText style={styles.statLabel}>Hints Used</ThemedText>
              <ThemedText style={styles.statValue}>{hintsUsed}</ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Pressable
            style={({ pressed }) => [
              styles.resetButton,
              { backgroundColor: theme.surface, opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={handleResetProgress}
          >
            <Feather name="trash-2" size={18} color={theme.error} />
            <ThemedText style={[styles.resetText, { color: theme.error }]}>
              Reset All Progress
            </ThemedText>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <ThemedText
            style={[styles.footerText, { color: theme.textSecondary }]}
          >
            Hexa Away v1.0.0
          </ThemedText>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  section: {
    marginBottom: Spacing["2xl"],
  },
  sectionTitle: {
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  card: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  settingInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  settingLabel: {
    fontSize: 16,
  },
  divider: {
    height: 1,
    marginLeft: Spacing.lg,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  statLabel: {
    fontSize: 16,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  resetText: {
    fontSize: 16,
    fontWeight: "500",
  },
  footer: {
    marginTop: "auto",
    alignItems: "center",
  },
  footerText: {
    fontSize: 14,
  },
});
