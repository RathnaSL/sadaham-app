import { AppState, Keyboard, Platform } from "react-native";
import { AdBreakPolicy } from "./adBreakPolicy";

// Only the official test interstitial ID is used, even in a release build.
// A LOADED event NEVER displays an ad. Only a fresh, explicit break can do so.
const policy = new AdBreakPolicy(Date.now());
const holds = new Set<symbol>();
let ad: any = null;
let ready = false;
let loading = false;
let showing = false;
let loadedAt = 0;
let active = AppState.currentState === "active";
let keyboard = false;
let finish: (() => void) | null = null;
let runtimeUsers = 0;
let disposeRuntime: (() => void) | null = null;

export function setAdHold(owner: symbol, blocked: boolean) {
  if (blocked) holds.add(owner); else holds.delete(owner);
}

export function preloadAdBreak() {
  if (!ad || ready || loading || showing || !active) return;
  loading = true;
  try { ad.load(); } catch (error) {
    loading = false;
    console.log("SADAHAM_AD_LOAD_FAILED", error);
  }
}

export function completeAdAction() { policy.complete(); preloadAdBreak(); }

export function showAdAtBreak(everyTwoActions = false): Promise<void> {
  if (!ad || !active || keyboard || holds.size || showing || !policy.eligible(Date.now(), everyTwoActions)) {
    return Promise.resolve();
  }
  if (!ready || Date.now() - loadedAt > 55 * 60 * 1000) {
    ready = false;
    preloadAdBreak();
    return Promise.resolve(); // No waiting for an ad, and no late display on load.
  }
  showing = true;
  ready = false;
  return new Promise<void>((resolve) => {
    finish = resolve;
    try {
      Promise.resolve(ad.show()).catch((error: unknown) => {
        console.log("SADAHAM_AD_SHOW_FAILED", error);
        showing = false;
        finish?.(); finish = null;
        preloadAdBreak();
      });
    } catch (error) {
      showing = false;
      finish?.(); finish = null;
      preloadAdBreak();
    }
  });
}

export function startAdRuntime() {
  runtimeUsers += 1;
  if (runtimeUsers === 1 && Platform.OS !== "web") {
    const listeners: Array<() => void> = [];
    const subscriptions: Array<{ remove: () => void }> = [];
    let disposed = false;
    active = AppState.currentState === "active";
    subscriptions.push(AppState.addEventListener("change", (state) => {
      active = state === "active";
      // Returning to the app only preloads. It never triggers a display.
      if (active) preloadAdBreak();
    }));
    subscriptions.push(Keyboard.addListener("keyboardDidShow", () => { keyboard = true; }));
    subscriptions.push(Keyboard.addListener("keyboardDidHide", () => { keyboard = false; }));
    try {
      // Native SDK is not imported on web.
      const sdk = require("react-native-google-mobile-ads");
      const mobileAds = sdk.default;
      void mobileAds().initialize().then(() => {
        if (disposed) return;
        ad = sdk.InterstitialAd.createForAdRequest(sdk.TestIds.INTERSTITIAL, {
          requestNonPersonalizedAdsOnly: true,
        });
        listeners.push(ad.addAdEventListener(sdk.AdEventType.LOADED, () => {
          loading = false; ready = true; loadedAt = Date.now();
          console.log("SADAHAM_AD_READY");
        }));
        listeners.push(ad.addAdEventListener(sdk.AdEventType.OPENED, () => {
          policy.shown(Date.now());
          console.log("SADAHAM_AD_OPENED");
        }));
        listeners.push(ad.addAdEventListener(sdk.AdEventType.ERROR, (error: unknown) => {
          ready = false; loading = false; showing = false;
          finish?.(); finish = null;
          console.log("SADAHAM_AD_FAILED", error);
        }));
        listeners.push(ad.addAdEventListener(sdk.AdEventType.CLOSED, () => {
          ready = false; showing = false;
          finish?.(); finish = null;
          preloadAdBreak();
        }));
        preloadAdBreak();
      }).catch((error: unknown) => console.log("SADAHAM_AD_INIT_FAILED", error));
    } catch (error) {
      console.log("SADAHAM_AD_SDK_UNAVAILABLE", error);
    }
    disposeRuntime = () => {
      disposed = true;
      listeners.forEach((unsubscribe) => unsubscribe());
      subscriptions.forEach((subscription) => subscription.remove());
      ready = false; loading = false; showing = false; ad = null;
      finish?.(); finish = null;
    };
  }
  return () => {
    runtimeUsers = Math.max(0, runtimeUsers - 1);
    if (!runtimeUsers) { disposeRuntime?.(); disposeRuntime = null; }
  };
}
