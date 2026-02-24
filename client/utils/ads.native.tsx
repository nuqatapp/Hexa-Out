import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';

const AD_UNITS = {
  BANNER: __DEV__
    ? 'ca-app-pub-3940256099942544/2934735716'
    : 'ca-app-pub-4872368743040147/3812286609',
  REWARDED: __DEV__
    ? 'ca-app-pub-3940256099942544/1712485313'
    : 'ca-app-pub-4872368743040147/2955997366',
};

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
}

export async function initializeAds() {
  if (!isAdsAvailable || !mobileAds) return;
  try {
    await mobileAds().initialize();
  } catch (e) {
  }
}

export function HexaBannerAd() {
  if (!isAdsAvailable || !BannerAd) {
    return null;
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

let rewardedAd: any = null;
let isRewardedLoading = false;
let rewardListenerUnsub: (() => void) | null = null;
let closedListenerUnsub: (() => void) | null = null;

function cleanupRewardedListeners() {
  if (rewardListenerUnsub) {
    rewardListenerUnsub();
    rewardListenerUnsub = null;
  }
  if (closedListenerUnsub) {
    closedListenerUnsub();
    closedListenerUnsub = null;
  }
}

export function loadRewardedAd() {
  if (!isAdsAvailable || !RewardedAd) return;
  if (isRewardedLoading) return;

  cleanupRewardedListeners();

  isRewardedLoading = true;
  rewardedAd = RewardedAd.createForAdRequest(AD_UNITS.REWARDED, {
    requestNonPersonalizedAdsOnly: true,
  });

  const loadedUnsub = rewardedAd.addAdEventListener(AdEventType.LOADED, () => {
    isRewardedLoading = false;
    loadedUnsub();
  });

  const errorUnsub = rewardedAd.addAdEventListener(AdEventType.ERROR, () => {
    isRewardedLoading = false;
    errorUnsub();
  });

  rewardedAd.load();
}

export function showRewardedAd(onReward: (amount: number) => void): boolean {
  if (!isAdsAvailable) {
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

  cleanupRewardedListeners();

  let rewarded = false;

  rewardListenerUnsub = rewardedAd.addAdEventListener(
    RewardedAdEventType.EARNED_REWARD,
    (reward: { type: string; amount: number }) => {
      if (!rewarded) {
        rewarded = true;
        onReward(reward.amount);
      }
    }
  );

  closedListenerUnsub = rewardedAd.addAdEventListener(AdEventType.CLOSED, () => {
    cleanupRewardedListeners();
    loadRewardedAd();
  });

  rewardedAd.show();
  return true;
}

interface WatchAdButtonProps {
  onReward: (coins: number) => void;
  style?: any;
}

export function WatchAdForCoinsButton({ onReward, style }: WatchAdButtonProps) {
  const [adReady, setAdReady] = React.useState(!isAdsAvailable);

  React.useEffect(() => {
    if (!isAdsAvailable) return;

    loadRewardedAd();
    const interval = setInterval(() => {
      if (rewardedAd?.loaded) {
        setAdReady(true);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!adReady) {
    return null;
  }

  const handlePress = () => {
    const shown = showRewardedAd((amount) => {
      onReward(amount);
      setAdReady(false);
    });

    if (!shown) {
      setAdReady(false);
    }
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
