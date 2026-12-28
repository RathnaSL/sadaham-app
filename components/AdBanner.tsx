import React from "react";
import { Platform, View } from "react-native";
import { BannerAd, BannerAdSize, TestIds } from "react-native-google-mobile-ads";

// Test inventory only for this testing build, including preview APKs.
export default function AdBanner() {
  if (Platform.OS === "web") return null;
  const bannerId = TestIds.BANNER;

  return (
    <View style={{ width: "100%", minHeight: 60, alignItems: "center", justifyContent: "center" }}>
      <BannerAd
        unitId={bannerId}
        size={BannerAdSize.BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdLoaded={() => console.log("BANNER_LOADED", bannerId)}
        onAdFailedToLoad={(error) => console.log("BANNER_FAILED", bannerId, error)}
      />
    </View>
  );
}