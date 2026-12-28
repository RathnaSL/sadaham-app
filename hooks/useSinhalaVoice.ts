import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, Keyboard, Linking } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Audio } from "expo-av";

type Owner = { key: symbol; replaced: () => void };
// Permission activities can temporarily report Android AppState=background.
// Resume only after the system dialog has finished and this app is active.
async function waitForVoiceForeground(current: () => boolean): Promise<boolean> {
  if (!current()) return false;
  if (AppState.currentState === "active") return true;
  return new Promise((resolve) => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") { clearTimeout(timeout); sub.remove(); resolve(current()); }
    });
    const timeout = setTimeout(() => {
      sub.remove(); resolve(current() && AppState.currentState === "active");
    }, 3000);
    // Catch an active event delivered between the initial check and subscription.
    if (AppState.currentState === "active") { clearTimeout(timeout); sub.remove(); resolve(current()); }
  });
}

type Slot = { owner: Owner; recording: Audio.Recording; prepared: boolean; startedAt: number };

// expo-av allows ONE prepared Recording across the entire app, not one per page.
// Both pages import this one module. Every prepare/start/stop/unload is serialized.
export class SinhalaRecorderQueue {
  private tail: Promise<unknown> = Promise.resolve();
  private active: Slot | null = null;
  stage = "පෝලිමේ රැඳී සිටීම";
  private trace(stage: string) { this.stage = stage; console.log("SADAHAM_VOICE_V58", stage); }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation, operation);
    this.tail = result.catch(() => {});
    return result;
  }

  private async unload(slot: Slot) {
    this.trace("පෙර පටිගත කිරීම මුදාහැරීම");
    let released = !slot.prepared;
    try {
      await slot.recording.stopAndUnloadAsync();
      released = true;
    } catch (error) {
      // E_AUDIO_NODATA may reject after unloading (a very short recording).
      const status = await slot.recording.getStatusAsync().catch(() => null);
      released = status ? !status.canRecord : !slot.prepared;
      if (!released) throw error;
    } finally {
      if (released && this.active === slot) {
        this.active = null;
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true }).catch(() => {});
      }
    }
  }

  start(owner: Owner, current: () => boolean, permissionWindow: (open: boolean) => void = () => {}) {
    return this.enqueue(async () => {
      if (!current()) return false;
      if (this.active) {
        if (this.active.owner.key !== owner.key) this.active.owner.replaced();
        await this.unload(this.active);
      }
      if (!current()) return false;
      this.trace("Microphone අවසරය පරීක්ෂා කිරීම");
      permissionWindow(true);
      let permission;
      try {
        // Do not launch the permission activity again when permission is already granted.
        permission = typeof Audio.getPermissionsAsync === "function"
          ? await Audio.getPermissionsAsync() : null;
        if (!current()) return false;
        if (!permission?.granted) {
          // Let Android show its native Allow / Don't allow dialog whenever possible.
          // Only direct the user to Settings after the native request is denied permanently.
          this.trace("Microphone අවසරය ඉල්ලීම");
          permission = await Audio.requestPermissionsAsync();
        }
        console.log("SADAHAM_VOICE_V58", "PERMISSION_RESULT", {
          granted: permission?.granted, status: permission?.status, appState: AppState.currentState,
        });
        if (!current()) { this.trace("පිටුවෙන් ඉවත් වූ නිසා අවසර ඉල්ලීම අවලංගුයි"); return false; }
        if (!await waitForVoiceForeground(current)) {
          if (!current()) return false;
          throw new Error("Microphone අවසර කවුළුව වසා app එකට ආපසු පැමිණ නැවත උත්සාහ කරන්න.");
        }
        if (!permission?.granted) {
          if (permission?.canAskAgain === false) {
            throw new Error("Settings → Apps → Sadaham Sarana → Permissions → Microphone වෙත ගොස් Allow කරන්න.");
          }
          throw new Error("Microphone permission එක Allow කරන්න.");
        }
      } finally { permissionWindow(false); }
      const slot: Slot = { owner, recording: new Audio.Recording(), prepared: false, startedAt: 0 };
      this.active = slot; // Retain the instance BEFORE any prepare/start awaits.
      try {
        this.trace("හඬ පටිගත කිරීම සූදානම් කිරීම");
        await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
        if (!current()) { await this.unload(slot); return false; }
        this.trace("Microphone සූදානම් කිරීම");
        await slot.recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
        slot.prepared = true;
        if (!current()) { await this.unload(slot); return false; }
        this.trace("හඬ පටිගත කිරීම ආරම්භ කිරීම");
        await slot.recording.startAsync();
        slot.startedAt = Date.now();
        if (!current()) { await this.unload(slot); return false; }
        this.trace("හඬ පටිගත වෙමින් පවතී");
        return true;
      } catch (error) {
        if (this.active === slot) await this.unload(slot).catch(() => {});
        throw error;
      }
    });
  }

  stop(owner: Owner) {
    return this.enqueue(async () => {
      const slot = this.active;
      if (!slot || slot.owner.key !== owner.key) return null;
      // Avoid Android E_AUDIO_NODATA for an accidental immediate second tap.
      const remaining = 400 - (Date.now() - slot.startedAt);
      if (slot.startedAt && remaining > 0) await new Promise<void>((resolve) => setTimeout(resolve, remaining));
      await this.unload(slot);
      return slot.recording.getURI();
    });
  }

  cancel(owner: Owner) {
    return this.enqueue(async () => {
      if (this.active?.owner.key === owner.key) await this.unload(this.active);
    });
  }
}

const recorder = new SinhalaRecorderQueue();

function repairText(value: unknown) {
  return String(value ?? "").replace(/(?:<0x[0-9A-Fa-f]{2}>)+/g, (sequence) => {
    try {
      return decodeURIComponent(Array.from(sequence.matchAll(/<0x([0-9A-Fa-f]{2})>/g))
        .map((match) => `%${match[1]}`).join(""));
    } catch { return sequence; }
  }).trim();
}

function voiceMessage(error: any) {
  const message = String(error?.message || "");
  if (/Only one Recording|already.*prepared/i.test(message)) {
    return "කලින් පටිගත කිරීමක් තවම රැඳී තිබෙනවා. App එක සම්පූර්ණයෙන් වසා නැවත විවෘත කරන්න.";
  }
  if (/E_AUDIO_NODATA|no.*audio.*data/i.test(message)) return "තත්පර කිහිපයක් පැහැදිලිව කතා කර නැවත උත්සාහ කරන්න.";
  if (error?.name === "AbortError") return "Voice ඉල්ලීම කල් ඉකුත් වුණා. නැවත උත්සාහ කරන්න.";
  return message || "හඬ හඳුනාගැනීමට නොහැකි විය. නැවත උත්සාහ කරන්න.";
}

type Options = {
  apiBase: string;
  disabled?: boolean;
  onText: (text: string) => void;
  onHold?: (held: boolean) => void;
};

export function useSinhalaVoice(options: Options) {
  const [recording, setRecording] = useState(false);
  const [recordingBusy, setRecordingBusy] = useState(false);
  const navigation = useNavigation();
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const mounted = useRef(false);
  const epoch = useRef(0);
  const busy = useRef(false);
  const permissionPending = useRef(false);
  const recordingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const invalidateRef = useRef<() => void>(() => {});
  const owner = useRef<Owner>({ key: Symbol("SinhalaVoice"), replaced: () => invalidateRef.current() });

  const resetUI = useCallback(() => {
    busy.current = false;
    recordingRef.current = false;
    if (mounted.current) { setRecording(false); setRecordingBusy(false); }
  }, []);

  // Invalidate synchronously so an in-flight prepare cannot later start recording.
  const invalidate = useCallback(() => {
    console.log("SADAHAM_VOICE_V58", "INVALIDATE", { stage: recorder.stage, appState: AppState.currentState });
    epoch.current += 1;
    permissionPending.current = false;
    abortRef.current?.abort();
    abortRef.current = null;
    resetUI();
    optionsRef.current.onHold?.(false);
  }, [resetUI]);
  invalidateRef.current = invalidate;

  const cancelVoice = useCallback(() => {
    invalidate();
    void recorder.cancel(owner.current).catch((error) => console.log("VOICE_CLEANUP_FAILED", error));
  }, [invalidate]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; cancelVoice(); };
  }, [cancelVoice]);

  useEffect(() => {
    // A tap on the visible screen starts voice; do not silently reject it on
    // an initially false focus snapshot. Actual blur still cancels and unloads.
    const removeBlur = navigation.addListener("blur", () => {
      console.log("SADAHAM_VOICE_V58", "NAVIGATION_BLUR");
      cancelVoice();
    });
    const sub = AppState.addEventListener("change", (state) => {
      console.log("SADAHAM_VOICE_V58", "APP_STATE", { state, permissionPending: permissionPending.current });
      // Permission requests can briefly move Android into another Activity.
      // Keep that request alive, but do not prepare/start until foreground resumes.
      // Actual backgrounding during preparation/recording/transcription still cancels.
      if (state === "background" && !permissionPending.current) cancelVoice();
    });
    return () => { removeBlur(); sub.remove(); };
  }, [navigation, cancelVoice]);

  const startRecording = useCallback(async () => {
    console.log("SADAHAM_VOICE_V58", "MIC_PRESS", {
      mounted: mounted.current, busy: busy.current, recording: recordingRef.current,
      disabled: Boolean(optionsRef.current.disabled), appState: AppState.currentState,
    });
    if (busy.current) { Alert.alert("Voice", "කලින් Voice ක්‍රියාව තවම අවසන් වී නැහැ. මොහොතක් රැඳී සිටින්න."); return; }
    if (recordingRef.current) { setRecording(true); return; }
    if (optionsRef.current.disabled) { Alert.alert("Voice", "දැනට ක්‍රියාත්මක කටයුත්ත අවසන් වූ පසු නැවත ඔබන්න."); return; }
    if (!mounted.current) { Alert.alert("Voice", "පිටුව නැවත විවෘත කර උත්සාහ කරන්න."); return; }
    const generation = ++epoch.current;
    const current = () => mounted.current && generation === epoch.current;
    busy.current = true;
    setRecordingBusy(true);
    optionsRef.current.onHold?.(true);
    Keyboard.dismiss();
    const waiting = setTimeout(() => {
      if (current() && busy.current && !recordingRef.current) {
        Alert.alert("Voice", `හඬ ආරම්භයේ ප්‍රමාදයක් තිබෙනවා. නතර වී ඇති පියවර: ${recorder.stage}`);
      }
    }, 10000);
    try {
      const started = await recorder.start(owner.current, current, (open) => {
        if (generation === epoch.current) permissionPending.current = open;
      });
      console.log("SADAHAM_VOICE_V58", "START_RESULT", { started, current: current(), stage: recorder.stage });
      if (started && current()) { recordingRef.current = true; setRecording(true); }
    } catch (error) {
      if (current()) {
        const message = String((error as any)?.message || "");
        if (/Settings → Apps → Sadaham Sarana → Permissions → Microphone/.test(message)) {
          Alert.alert(
            "Microphone අවසරය",
            "Microphone අවසරය කලින් ප්‍රතික්ෂේප කර ඇති නිසා මෙතැනින් Allow කළ නොහැක. App Settings තුළ Microphone අවසරය Allow කර නැවත උත්සාහ කරන්න.",
            [
              { text: "පසුව" },
              { text: "Settings විවෘත කරන්න", onPress: () => { void Linking.openSettings().catch(() => {}); } },
            ],
          );
        } else {
          Alert.alert("Voice", voiceMessage(error));
        }
      }
    } finally {
      clearTimeout(waiting);
      if (current()) {
        busy.current = false;
        setRecordingBusy(false);
        if (!recordingRef.current) optionsRef.current.onHold?.(false);
      }
    }
  }, []);

  const stopRecording = useCallback(async () => {
    if (busy.current || !recordingRef.current) return;
    const generation = epoch.current;
    const current = () => mounted.current && generation === epoch.current;
    busy.current = true;
    setRecordingBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      const uri = await recorder.stop(owner.current);
      if (!current()) return;
      recordingRef.current = false;
      setRecording(false);
      if (!uri) throw new Error("පටිගත හඬක් හමු නොවුණි. නැවත කියන්න.");
      const form = new FormData();
      form.append("file", { uri, name: "sadaham-voice.m4a", type: "audio/m4a" } as any);
      form.append("language", "si-LK");
      const res = await fetch(`${optionsRef.current.apiBase}/api/voice/transcribe`, {
        method: "POST", body: form, headers: { Accept: "application/json" }, signal: controller.signal,
      });
      const raw = await res.text();
      let data: any;
      try { data = JSON.parse(raw); } catch { throw new Error("Voice server response එක කියවීමට නොහැකි විය."); }
      if (!res.ok || data?.ok === false) throw new Error(data?.error || data?.message || "Voice transcription failed.");
      const text = repairText(data?.text || data?.transcript || "");
      if (!text) throw new Error("සිංහල වචන හඳුනාගත නොහැකි විය. නැවත කියන්න.");
      if (current()) optionsRef.current.onText(text);
    } catch (error) {
      if (current()) Alert.alert("Voice", voiceMessage(error));
    } finally {
      clearTimeout(timeout);
      if (current()) {
        // Also retry unload after an SDK error, through the SAME queue.
        await recorder.cancel(owner.current).catch(() => {});
        if (current()) {
          abortRef.current = null;
          resetUI();
          optionsRef.current.onHold?.(false);
        }
      }
    }
  }, [resetUI]);

  return { recording, recordingBusy, startRecording, stopRecording, cancelVoice };
}
