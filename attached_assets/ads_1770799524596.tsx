/**
 * AdMob Integration for Hexa Out
 * 
 * This module safely wraps Google Mobile Ads so:
 * - In Expo Go (development): ads are skipped, app doesn't crash
 * - In production (EAS Build): real ads are shown
 * 
 * Place this file at: client/utils/ads.tsx
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';

// --- Ad Unit IDs ---
const AD_UNITS = {
  BANNER: __DEV__
    ? 'ca-app-pub-3940256099942544/2934735716' // Google test banner
    : 'ca-app-pub-4872368743040147/3812286609', // Your real banner
  REWARDED: __DEV__
    ? 'ca-app-pub-3940256099942544/1712485313' // Google test rewarded
    : 'ca-app-pub-4872368743040147/2955997366', // Your real rewarded
};

// --- Try to load native ads module ---
let BannerAd: any = null;
let BannerAdSize: any = null;
let RewardedAd: any = null;
let RewardedAdEventType: any = null;
let AdEventType: any = null;
let mobileAds: any = null;
let isAdsAvailable = false;

try {
  const AdMob = require('react-native-google-mobile-ads');
  BannerAd = AdMob.BannerAd;
  BannerAdSize = AdMob.BannerAdSize;
  RewardedAd = AdMob.RewardedAd;
  RewardedAdEventType = AdMob.RewardedAdEventType;
  AdEventType = AdMob.AdEventType;
  mobileAds = AdMob.default;
  isAdsAvailable = true;
} catch (e) {
  console.log('[Ads] Native ads not available (Expo Go). Ads will work in production build.');
}

// --- Initialize AdMob ---
export async function initializeAds() {
  if (!isAdsAvailable || !mobileAds) return;
  try {
    await mobileAds().initialize();
    console.log('[Ads] AdMob initialized successfully');
  } catch (e) {
    console.log('[Ads] AdMob initialization failed:', e);
  }
}

// --- Banner Ad Component ---
export function HexaBannerAd() {
  if (!isAdsAvailable || !BannerAd) {
    // Placeholder in development
    return (
      <View style={styles.bannerPlaceholder}>
        <Text style={styles.placeholderText}>Ad Space (visible in production)</Text>
      </View>
    );
  }

  return (
    <BannerAd
      unitId={AD_UNITS.BANNER}
      size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      requestOptions={{
        requestNonPersonalizedAdsOnly: true,
      }}
    />
  );
}

// --- Rewarded Ad (Watch ad → earn 5 coins) ---
let rewardedAd: any = null;
let isRewardedLoading = false;

export function loadRewardedAd() {
  if (!isAdsAvailable || !RewardedAd) return;
  if (isRewardedLoading) return;

  isRewardedLoading = true;
  rewardedAd = RewardedAd.createForAdRequest(AD_UNITS.REWARDED, {
    requestNonPersonalizedAdsOnly: true,
  });

  rewardedAd.addAdEventListener(AdEventType.LOADED, () => {
    isRewardedLoading = false;
    console.log('[Ads] Rewarded ad loaded');
  });

  rewardedAd.addAdEventListener(AdEventType.ERROR, (error: any) => {
    isRewardedLoading = false;
    console.log('[Ads] Rewarded ad failed to load:', error);
  });

  rewardedAd.load();
}

export function showRewardedAd(onReward: (amount: number) => void): boolean {
  // In development, simulate the reward
  if (!isAdsAvailable) {
    console.log('[Ads] Dev mode: simulating reward of 5 coins');
    onReward(5);
    return true;
  }

  if (!rewardedAd) {
    loadRewardedAd();
    return false;
  }

  const loaded = rewardedAd.loaded;
  if (!loaded) {
    loadRewardedAd();
    return false;
  }

  // Listen for reward
  rewardedAd.addAdEventListener(
    RewardedAdEventType.EARNED_REWARD,
    (reward: { type: string; amount: number }) => {
      console.log(`[Ads] User earned reward: ${reward.amount} ${reward.type}`);
      onReward(reward.amount); // Should be 5 coins
    }
  );

  // Listen for close to preload next ad
  rewardedAd.addAdEventListener(AdEventType.CLOSED, () => {
    loadRewardedAd(); // Preload next ad
  });

  rewardedAd.show();
  return true;
}

// --- "Watch Ad for Coins" Button Component ---
interface WatchAdButtonProps {
  onReward: (coins: number) => void;
  style?: any;
}

export function WatchAdForCoinsButton({ onReward, style }: WatchAdButtonProps) {
  const [adReady, setAdReady] = React.useState(!isAdsAvailable); // Always "ready" in dev

  React.useEffect(() => {
    loadRewardedAd();
    // Check if ad is loaded periodically
    const interval = setInterval(() => {
      if (rewardedAd?.loaded) {
        setAdReady(true);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handlePress = () => {
    const shown = showRewardedAd((amount) => {
      onReward(amount);
      setAdReady(false);
      // Next ad will preload automatically
    });

    if (!shown) {
      console.log('[Ads] Ad not ready yet');
    }
  };

  return (
    <TouchableOpacity
      style={[styles.watchAdButton, !adReady && styles.watchAdButtonDisabled, style]}
      onPress={handlePress}
      disabled={!adReady}
      activeOpacity={0.7}
    >
      <Text style={styles.watchAdIcon}>🎬</Text>
      <Text style={styles.watchAdText}>
        {adReady ? 'Watch Ad for 5 Coins' : 'Loading Ad...'}
      </Text>
    </TouchableOpacity>
  );
}

// --- Styles ---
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
  watchAdIcon: {
    fontSize: 20,
  },
  watchAdText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
});
