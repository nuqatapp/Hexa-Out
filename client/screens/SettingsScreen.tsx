import React, { useCallback, useState } from "react";
import { View, StyleSheet, Switch, Pressable, Linking, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { StarfieldBackground } from "@/components/StarfieldBackground";
import { GlassCard } from "@/components/GlassCard";
import { useProgress } from "@/hooks/useProgress";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getTotalLevelCount } from "@/game/levels";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { progress, updateSettings, resetProgress, refresh } = useProgress();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const soundEnabled = progress?.soundEnabled ?? true;
  const hapticEnabled = progress?.hapticEnabled ?? true;

  const handleSoundToggle = async (value: boolean) => {
    await updateSettings({ soundEnabled: value });
  };

  const handleHapticToggle = async (value: boolean) => {
    await updateSettings({ hapticEnabled: value });
  };

  const handleResetProgress = () => {
    setShowResetConfirm(true);
  };

  const confirmReset = async () => {
    setShowResetConfirm(false);
    await resetProgress();
  };

  const completedCount = progress?.completedLevelIds.length || 0;
  const totalLevels = getTotalLevelCount();
  const currentLevel = Math.min(completedCount + 1, totalLevels);
  const hintsUsed = progress?.hintsUsed || 0;

  if (!progress) {
    return (
      <View style={styles.container}>
        <StarfieldBackground />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StarfieldBackground />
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
          <GlassCard style={styles.card}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Feather name="volume-2" size={20} color="#22D3EE" />
                <ThemedText style={styles.settingLabel}>Sound</ThemedText>
              </View>
              <Switch
                value={soundEnabled}
                onValueChange={handleSoundToggle}
                trackColor={{ false: "rgba(100,116,139,0.5)", true: "#22D3EE" }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Feather name="smartphone" size={20} color="#22D3EE" />
                <ThemedText style={styles.settingLabel}>
                  Haptic Feedback
                </ThemedText>
              </View>
              <Switch
                value={hapticEnabled}
                onValueChange={handleHapticToggle}
                trackColor={{ false: "rgba(100,116,139,0.5)", true: "#22D3EE" }}
                thumbColor="#FFFFFF"
              />
            </View>
          </GlassCard>
        </View>

        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Statistics
          </ThemedText>
          <GlassCard style={styles.card}>
            <View style={styles.statRow}>
              <ThemedText style={styles.statLabel}>Current Level</ThemedText>
              <ThemedText style={styles.statValue}>
                {currentLevel} / {totalLevels}
              </ThemedText>
            </View>
            <View style={styles.divider} />
            <View style={styles.statRow}>
              <ThemedText style={styles.statLabel}>Levels Completed</ThemedText>
              <ThemedText style={styles.statValue}>
                {completedCount}
              </ThemedText>
            </View>
            <View style={styles.divider} />
            <View style={styles.statRow}>
              <ThemedText style={styles.statLabel}>Hints Used</ThemedText>
              <ThemedText style={styles.statValue}>{hintsUsed}</ThemedText>
            </View>
          </GlassCard>
        </View>

        <View style={styles.section}>
          <Pressable
            style={({ pressed }) => [
              styles.resetButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={handleResetProgress}
          >
            <Feather name="trash-2" size={18} color="#EF4444" />
            <ThemedText style={styles.resetText}>
              Reset All Progress
            </ThemedText>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Pressable
            onPress={() => Linking.openURL("https://nuqat.app/hexa-out/privacy-en")}
            style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
          >
            <ThemedText style={styles.privacyLink}>Privacy Policy</ThemedText>
          </Pressable>
          <ThemedText style={styles.footerText}>
            Hexa Out v1.2.1
          </ThemedText>
        </View>
      </View>
      <Modal
        visible={showResetConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ThemedText style={styles.modalTitle}>Reset Progress</ThemedText>
            <ThemedText style={styles.modalMessage}>
              This will delete all your saved progress and start from the beginning. Are you sure?
            </ThemedText>
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, styles.modalCancel]}
                onPress={() => setShowResetConfirm(false)}
              >
                <ThemedText style={styles.modalCancelText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalConfirm]}
                onPress={confirmReset}
              >
                <ThemedText style={styles.modalConfirmText}>Reset</ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: Spacing.lg,
  },
  section: {
    marginBottom: Spacing["2xl"],
  },
  sectionTitle: {
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
    color: "#22D3EE",
  },
  card: {
    padding: 0,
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
    fontSize: 15,
    lineHeight: 24,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    color: "#FFFFFF",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(34, 211, 238, 0.1)",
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
    fontSize: 15,
    lineHeight: 24,
    fontFamily: "Nunito_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  statValue: {
    fontSize: 15,
    lineHeight: 24,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#22D3EE",
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  resetText: {
    fontSize: 15,
    lineHeight: 24,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    color: "#EF4444",
  },
  footer: {
    marginTop: "auto",
    alignItems: "center",
    gap: Spacing.sm,
  },
  privacyLink: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    color: "#22D3EE",
    textDecorationLine: "underline",
  },
  footerText: {
    fontSize: 13,
    lineHeight: 22,
    fontFamily: "Nunito_400Regular",
    color: "rgba(255, 255, 255, 0.4)",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#1E293B",
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
    padding: Spacing["2xl"],
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: Spacing.md,
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 15,
    fontFamily: "Nunito_400Regular",
    color: "rgba(255, 255, 255, 0.7)",
    lineHeight: 22,
    marginBottom: Spacing["2xl"],
    textAlign: "center",
  },
  modalButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  modalButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancel: {
    backgroundColor: "rgba(100, 116, 139, 0.3)",
    borderWidth: 1,
    borderColor: "rgba(100, 116, 139, 0.4)",
  },
  modalCancelText: {
    fontSize: 15,
    fontFamily: "Nunito_600SemiBold",
    fontWeight: "600",
    color: "#FFFFFF",
  },
  modalConfirm: {
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.4)",
  },
  modalConfirmText: {
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
    fontWeight: "700",
    color: "#EF4444",
  },
});
