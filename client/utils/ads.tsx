import React from 'react';
import { View, Pressable, StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';

export async function initializeAds() {}

export function HexaBannerAd() {
  return null;
}

export function loadRewardedAd() {}

export function showRewardedAd(onReward: (amount: number) => void): boolean {
  onReward(5);
  return true;
}

interface WatchAdButtonProps {
  onReward: (coins: number) => void;
  style?: any;
}

export function WatchAdForCoinsButton({ onReward, style }: WatchAdButtonProps) {
  const handlePress = () => {
    onReward(5);
  };

  return (
    <Pressable
      style={[styles.watchAdButton, style]}
      onPress={handlePress}
    >
      <Feather name="film" size={20} color="#0F172A" />
      <Text style={styles.watchAdText}>Watch Ad for 5 Coins</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  watchAdButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  watchAdText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
});
