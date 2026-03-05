import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';

const AD_UNITS = {
  BANNER: __DEV__
    ? 'ca-app-pub-3940256099942544/2934735716'
    : Platform.OS === 'ios'
      ? 'ca-app-pub-4872368743040147/3812286609'
      : 'ca-app-pub-4872368743040147/3599160465',
  REWARDED: __DEV__
    ? 'ca-app-pub-3940256099942544/1712485313'
    : Platform.OS === 'ios'
      ? 'ca-app-pub-4872368743040147/2955997366'
      : 'ca-app-pub-4872368743040147/7090373400',
};

let BannerAd: any = null;
let BannerAdSize: any = null;
let RewardedAd: any = null;
let RewardedAdEventType: any = null;
let AdEventType: any = null;
let mobileAds: any = null;
let isAdsAvailable = false;
let adsInitialized = false;

try {
  const AdMob = require('react-native-google-mobile-ads');
  BannerAd = AdMob.BannerAd;
  BannerAdSize = AdMob.BannerAdSize;
  RewardedAd = AdMob.RewardedAd;
  RewardedAdEventType = AdMob.RewardedAdEventType;
  AdEventType = AdMob.AdEventType;
  mobileAds = AdMob.default;
  isAdsAvailable = true;
} catch (_) {
}

export async function initializeAds() {
  if (!isAdsAvailable || !mobileAds) return;
  try {
    await mobileAds().initialize();
    adsInitialized = true;
  } catch (_) {
    isAdsAvailable = false;
  }
}

class AdErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {}

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function BannerAdInner() {
  const [failed, setFailed] = React.useState(false);

  if (failed) return null;

  return (
    <BannerAd
      unitId={AD_UNITS.BANNER}
      size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      requestOptions={{
        requestNonPersonalizedAdsOnly: true,
      }}
      onAdFailedToLoad={() => setFailed(true)}
    />
  );
}

export function HexaBannerAd() {
  if (!isAdsAvailable || !adsInitialized || !BannerAd) {
    return null;
  }

  return (
    <AdErrorBoundary>
      <BannerAdInner />
    </AdErrorBoundary>
  );
}

let rewardedAd: any = null;
let isRewardedLoading = false;
let rewardedAdLoaded = false;
let rewardListenerUnsub: (() => void) | null = null;
let closedListenerUnsub: (() => void) | null = null;
let loadedListenerUnsub: (() => void) | null = null;
let errorListenerUnsub: (() => void) | null = null;

function cleanupAllListeners() {
  if (rewardListenerUnsub) {
    try { rewardListenerUnsub(); } catch (_) {}
    rewardListenerUnsub = null;
  }
  if (closedListenerUnsub) {
    try { closedListenerUnsub(); } catch (_) {}
    closedListenerUnsub = null;
  }
  if (loadedListenerUnsub) {
    try { loadedListenerUnsub(); } catch (_) {}
    loadedListenerUnsub = null;
  }
  if (errorListenerUnsub) {
    try { errorListenerUnsub(); } catch (_) {}
    errorListenerUnsub = null;
  }
}

export function loadRewardedAd() {
  if (!isAdsAvailable || !adsInitialized || !RewardedAd) return;
  if (isRewardedLoading) return;

  try {
    cleanupAllListeners();
    rewardedAdLoaded = false;

    isRewardedLoading = true;
    rewardedAd = RewardedAd.createForAdRequest(AD_UNITS.REWARDED, {
      requestNonPersonalizedAdsOnly: true,
    });

    loadedListenerUnsub = rewardedAd.addAdEventListener(AdEventType.LOADED, () => {
      isRewardedLoading = false;
      rewardedAdLoaded = true;
      if (loadedListenerUnsub) {
        try { loadedListenerUnsub(); } catch (_) {}
        loadedListenerUnsub = null;
      }
    });

    errorListenerUnsub = rewardedAd.addAdEventListener(AdEventType.ERROR, () => {
      isRewardedLoading = false;
      rewardedAdLoaded = false;
      rewardedAd = null;
      if (errorListenerUnsub) {
        try { errorListenerUnsub(); } catch (_) {}
        errorListenerUnsub = null;
      }
    });

    rewardedAd.load();
  } catch (_) {
    isRewardedLoading = false;
    rewardedAdLoaded = false;
    rewardedAd = null;
  }
}

export function showRewardedAd(onReward: (amount: number) => void): boolean {
  if (!isAdsAvailable || !adsInitialized) {
    return false;
  }

  if (!rewardedAd || !rewardedAdLoaded) {
    loadRewardedAd();
    return false;
  }

  try {
    cleanupAllListeners();

    let rewarded = false;

    rewardListenerUnsub = rewardedAd.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      (reward: { type: string; amount: number }) => {
        if (!rewarded) {
          rewarded = true;
          try { onReward(reward.amount); } catch (_) {}
        }
      }
    );

    closedListenerUnsub = rewardedAd.addAdEventListener(AdEventType.CLOSED, () => {
      cleanupAllListeners();
      rewardedAdLoaded = false;
      rewardedAd = null;
      loadRewardedAd();
    });

    rewardedAd.show();
    return true;
  } catch (_) {
    cleanupAllListeners();
    rewardedAdLoaded = false;
    rewardedAd = null;
    return false;
  }
}

interface WatchAdButtonProps {
  onReward: (coins: number) => void;
  style?: any;
}

export function WatchAdForCoinsButton({ onReward, style }: WatchAdButtonProps) {
  const [adReady, setAdReady] = React.useState(false);

  React.useEffect(() => {
    if (!isAdsAvailable || !adsInitialized) return;

    loadRewardedAd();
    const interval = setInterval(() => {
      try {
        if (rewardedAdLoaded) {
          setAdReady(true);
        }
      } catch (_) {}
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!adReady) {
    return null;
  }

  const handlePress = () => {
    try {
      const shown = showRewardedAd((amount) => {
        onReward(amount);
        setAdReady(false);
      });

      if (!shown) {
        setAdReady(false);
      }
    } catch (_) {
      setAdReady(false);
    }
  };

  return (
    <AdErrorBoundary>
      <Pressable
        style={[styles.watchAdButton, style]}
        onPress={handlePress}
      >
        <Feather name="film" size={20} color="#0F172A" />
        <Text style={styles.watchAdText}>Watch Ad for 5 Coins</Text>
      </Pressable>
    </AdErrorBoundary>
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
