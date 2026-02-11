import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';

export async function initializeAds() {}

export function HexaBannerAd() {
  return (
    <View style={styles.bannerPlaceholder}>
      <Text style={styles.placeholderText}>Ad Space (visible in production)</Text>
    </View>
  );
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
  bannerPlaceholder: {
    height: 50,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 12,
  },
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
  watchAdButtonDisabled: {
    backgroundColor: 'rgba(245, 158, 11, 0.4)',
  },
  watchAdText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
});
