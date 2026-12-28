import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useIsFocused } from "@react-navigation/native";
import { AppState, Platform } from "react-native";
import { completeAdAction, preloadAdBreak, setAdHold, showAdAtBreak } from "../services/adBreaks";

// Each modal owns its short closing window; the frequency counter is app-wide.
export function useAdBreak(blocked = false) {
  const focused = useIsFocused();
  const owner = useRef(Symbol("screen"));
  const manualOwner = useRef(Symbol("media"));
  const pending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadline = useRef(0);
  const transitioning = useRef(false);
  const focusedRef = useRef(focused);
  focusedRef.current = focused;

  const cancel = useCallback(() => {
    pending.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const onDismiss = useCallback(() => {
    if (!pending.current) return;
    const inWindow = Date.now() <= deadline.current;
    cancel();
    if (inWindow && focusedRef.current && AppState.currentState === "active") {
      void showAdAtBreak();
    }
  }, [cancel]);

  const complete = useCallback((modal = false) => {
    cancel();
    completeAdAction();
    pending.current = true;
    deadline.current = Date.now() + 1800;
    // iOS uses the native modal's onDismiss. Android has no equivalent callback.
    if (!modal || Platform.OS !== "ios") timer.current = setTimeout(onDismiss, 450);
  }, [cancel, onDismiss]);

  const hold = useCallback((value: boolean) => {
    if (value) cancel();
    setAdHold(manualOwner.current, value);
  }, [cancel]);

  const transition = useCallback(async (next: () => void | Promise<void>, everyTwoActions = false) => {
    if (transitioning.current) return;
    transitioning.current = true;
    cancel();
    completeAdAction();
    try {
      await showAdAtBreak(everyTwoActions);
      // Do not unexpectedly open a PDF/video while the app is in the background.
      if (focusedRef.current && AppState.currentState === "active") await next();
    } finally { transitioning.current = false; }
  }, [cancel]);

  useLayoutEffect(() => {
    setAdHold(owner.current, focused && blocked);
    if (!focused) cancel();
    return () => setAdHold(owner.current, false);
  }, [focused, blocked, cancel]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") cancel();
    });
    return () => {
      sub.remove(); cancel();
      setAdHold(owner.current, false);
      setAdHold(manualOwner.current, false);
    };
  }, [cancel]);

  return { cancel, complete, onDismiss, hold, transition, preload: preloadAdBreak };
}
