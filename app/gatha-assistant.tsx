import { useSinhalaVoice } from "../hooks/useSinhalaVoice";
import { useAdBreak } from "../hooks/useAdBreak";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Keyboard,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import AdBanner from "../components/AdBanner";

const API_BASE = "https://sadaham-backend-production.up.railway.app";

const GATHA_LIST = [
  "බුද්ධ වන්දනා ගාථා",
  "තෙරුවන් වන්දනා ගාථා",
  "සත්බුදු වන්දනා ගාථා",
  "බෝධි වන්දනා ගාථා",
  "තිසරණ ගාථා",
  "පන්සිල්",
  "වජිරාසන වන්දනා",
  "රහතන් වහන්සේලා වන්දනා",
  "සාරිපුත්ත මහරහතන් වන්දනා",
  "මහාමොග්ගල්ලාන මහරහතන් වන්දනා",
  "මහා කස්සප මහරහතන් වන්දනා",
  "ආනන්ද මහරහතන් වන්දනා",
  "අංගුලිමාල මහරහතන් වන්දනා",
  "මිහිඳු මහරහතන් වන්දනා",
  "ධාතු වන්දනා",
  "ත්‍රිවිධ චේතිය වන්දනා",
  "උතුම් සම්බුද්ධ පූජාව",
  "පිරිත් දේශනය",
  "ධම්මචක්කප්පවත්තන සූත්‍රය",
  "නමස්කාරය",
  "බුදු ගුණ සිහි කිරීම",
  "දහම් වැඳීම",
  "සඟුන් වැඳීම",
  "චෛත්‍ය වන්දනාව",
  "බුද්ධ පූජා ආරාධනාව",
  "පහන් පූජාව",
  "සුවඳ දුම් පූජාව",
  "මල් පූජාව",
  "පැන් පූජාව",
  "ආහාර පූජාව",
  "ගිලන්පස පූජාව",
  "දැහැත් පූජාව",
  "සියල්ල එකවිට පූජා කිරීම",
  "වට්ටක පිරිත",
  "මෝර පිරිත",
  "අංගුලිමාල පිරිත",
  "රතන සූත්‍රය",
  "ජය පිරිත",
  "සීවලී පිරිත",
  "අටවිසි පිරිත",
  "විදුලි පහන් පූජාව",
  "සියලු පහන් ආලෝක පූජාව",
  "කොඩි පූජාව",
  "අෂ්ටපාන පූජාව",
  "චතුමධුර පූජාව",
  "බෙහෙත් ඖෂධ පූජාව",
  "බෝධියට පහන් පූජාව",
  "බෝධියට සුවඳ දුම් පූජාව",
  "බෝධියට මල් පූජාව",
  "බෝධියට කොඩි පූජාව",
  "බෝධියට අෂ්ටපාන පූජාව",
  "බෝධියට චතුමධුර පූජාව",
  "බෝධියට දැහැත් පූජාව",
  "බෝධියට සුවඳ පැන් පූජාව",
];


export default function GathaAssistantScreen() {
  const params = useLocalSearchParams<{ question?: string | string[] }>();
  const selectedQuestion = Array.isArray(params.question) ? params.question[0] : params.question;
  const [question, setQuestion] = useState(selectedQuestion || "");
  useEffect(() => {
    if (selectedQuestion) setQuestion(selectedQuestion);
  }, [selectedQuestion]);
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<{ title: string; url: string }[]>([]);
  const [isWebAnswer, setIsWebAnswer] = useState(false);
  const [title, setTitle] = useState("");
  const [gatha, setGatha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resultVisible, setResultVisible] = useState(false);
  const [listVisible, setListVisible] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);
  const successfulResult = useRef(false);
  const voiceHoldRef = useRef<(held: boolean) => void>(() => {});
  const inputTopRef = useRef(0);
  const { recording, recordingBusy, startRecording, stopRecording } = useSinhalaVoice({
    apiBase: API_BASE,
    disabled: loading || resultVisible || listVisible,
    onText: (text) => { setQuestion(text); setError(""); },
    onHold: (held) => voiceHoldRef.current(held),
  });
  const adBreak = useAdBreak(loading || resultVisible || listVisible || recording || recordingBusy);
  voiceHoldRef.current = adBreak.hold;
  const closeResult = () => {
    if (successfulResult.current) {
      successfulResult.current = false;
      adBreak.complete(true);
    }
    setResultVisible(false);
  };

  const askGathaAssistant = async (selectedQuestion?: string) => {
    const text = (selectedQuestion ?? question).trim();
    if (!text || loading || recording || recordingBusy) return;
    Keyboard.dismiss();
    adBreak.cancel();
    successfulResult.current = false;

    if (selectedQuestion) setQuestion(selectedQuestion);
    setListVisible(false);
    setLoading(true);
    setError("");
    setAnswer("");
    setSources([]);
    setIsWebAnswer(false);
    setTitle("");
    setGatha("");

    try {
      const response = await fetch(`${API_BASE}/api/ai/gatha`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: text }),
      });

      const data = await response.json();

      if (!response.ok || data?.ok === false) {
        throw new Error(data?.message || data?.error || "ගාථාව සොයාගැනීමට නොහැකි විය.");
      }

      setTitle(data?.title || data?.gathaTitle || "");
      setGatha(data?.text || data?.gatha || data?.pali || "");
      const details = [data?.meaning, data?.explanation]
        .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
        .join("\n\n");
      setAnswer(data?.answer || data?.reply || details ||
        "පිළිතුර ලැබුණා. නමුත් විස්තරයක් නොලැබුණි.");
      const sourceList = Array.isArray(data?.sources) ? data.sources :
        [{ title: data?.source, url: data?.sourceUrl }];
      setSources(sourceList.flatMap((source: { title?: string; url?: string } | null) => {
        const url = source?.url;
        return typeof url === "string" && /^https:\/\//i.test(url)
          ? [{ title: source?.title || url, url }] : [];
      }));
      setIsWebAnswer(data?.verificationStatus === "google_search_grounded");
      successfulResult.current = true;
      setResultVisible(true);
    } catch (e: any) {
      setError(
        e?.message ||
          "AI ගාථා සහායකයට සම්බන්ධ වීමට නොහැකි විය. නැවත උත්සාහ කරන්න."
      );
    } finally {
      setLoading(false);
    }
  };

  const GATHA_SECTION_HEADINGS = [
    "ආළවක සුත්තං", "ආලවක සුත්තං", "ආළවක සූත්‍රය", "ආලවක සූත්‍රය",
    "චන්ද පරිත්තං", "චන්ද පිරිත", "ඛන්ධ පරිත්තං", "ඛන්ධ පිරිත",
    "අංගුලිමාල පරිත්තං", "අංගුලිමාල පිරිත", "මෛත්‍රී භාවනාව", "මෙත්තා භාවනාව", "පුණ්‍යානුමෝදනාව",
  ];

  const renderGathaWithHeadings = (value: string) => {
    const lines = value.split(/\r?\n/);
    return lines.map((line, index) => {
      const cleanLine = line.trim();
      const isHeading = GATHA_SECTION_HEADINGS.some((heading) => cleanLine === heading);
      if (isHeading) {
        return <Text key={`heading-${index}`} style={styles.inlineSectionHeading}>{line}{"\n"}</Text>;
      }
      return <Text key={`line-${index}`}>{line}{index < lines.length - 1 ? "\n" : ""}</Text>;
    });
  };

  const clearAll = () => {
    if (loading || recording || recordingBusy) return;
    Keyboard.dismiss();
    adBreak.cancel();
    successfulResult.current = false;
    setQuestion("");
    setAnswer("");
    setSources([]);
    setIsWebAnswer(false);
    setTitle("");
    setGatha("");
    setError("");
    setResultVisible(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 24}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>.d:d iy msß;a</Text>
            <Text style={styles.subtitle}>
              ඔබට අවශ්‍ය ගාථාව හෝ පිරිත ලියන්න හෝ සිංහලෙන් කියන්න
            </Text>
          </View>
        </View>

        <View style={styles.inputCard} onLayout={(event) => { inputTopRef.current = event.nativeEvent.layout.y; }}>
          <TouchableOpacity
            style={styles.listButton}
            onPress={() => setListVisible(true)}
            disabled={loading || recording || recordingBusy}
          >
            <Text style={styles.listButtonText}>📖 ඔබට අවශ්‍ය ගාථා පිරිත් සොයන්න</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            value={question}
            onChangeText={setQuestion}
            placeholder="ගාථාව හෝ පිරිත මෙතැන ලියන්න..."
            placeholderTextColor="#777777"
            multiline
            scrollEnabled
            textAlignVertical="top"
            editable={!loading && !recording && !recordingBusy}
            onFocus={() => {
              adBreak.cancel();
              scrollRef.current?.scrollTo({ y: Math.max(0, inputTopRef.current - 16), animated: true });
            }}
            accessibilityLabel="අවශ්‍ය ගාථාව හෝ පිරිත ලියන්න"
          />

          <TouchableOpacity
            style={[styles.voiceButton, recording && styles.voiceRecording, (loading || recordingBusy) && styles.voiceDisabled]}
            onPress={recording ? stopRecording : startRecording}
            disabled={loading || recordingBusy}
            accessibilityRole="button"
            accessibilityLabel={recording ? "හඬ පටිගත කිරීම නවත්වන්න" : "සිංහලෙන් කියන්න"}
          >
            {recordingBusy ? <ActivityIndicator color="#FFFFFF" /> : null}
            {!recording && !recordingBusy ? (
              <Image source={require("../assets/images/voice.png")} style={styles.voiceIcon} />
            ) : null}
            <Text style={styles.voiceText}>
              {recordingBusy ? "රැඳී සිටින්න..." : recording ? "⏹ නවත්වන්න" : "සිංහලෙන් කියන්න"}
            </Text>
          </TouchableOpacity>
          <Text style={styles.voiceHint}>
            {recording ? "දැන් කතා කරන්න. අවසන් වූ පසු මයික් බොත්තම නැවත ඔබන්න."
              : "හඬින් කියන දේ ඉහත කොටුවට ලියවෙයි. අවශ්‍ය නම් වෙනස් කර සොයන්න."}
          </Text>

          <TouchableOpacity
            style={[styles.askButton, loading && styles.disabledButton]}
            onPress={() => askGathaAssistant()}
            disabled={loading || recording || recordingBusy}
          >
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.askText}> රැඳී සිටින්න...</Text>
              </View>
            ) : (
              <Text style={styles.askText}>🙏 ගාථාව සොයන්න</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.clearButton} onPress={clearAll} disabled={loading || recording || recordingBusy}>
            <Text style={styles.clearText}>ඉවත් කරන්න</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bannerWrap}>
          <AdBanner />
        </View>

        {!!error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Modal
          visible={listVisible}
          animationType="slide"
          onRequestClose={() => setListVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setListVisible(false)}
              >
                <Text style={styles.modalCloseText}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.modalHeaderTitle}>ගාථා සොයන්න</Text>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator
            >
              <Text style={styles.listIntro}>
                ඔබට අවශ්‍ය ගාථාව ඉදිරියේ ඇති “බලන්න” බොත්තම ඔබන්න.
              </Text>

              {GATHA_LIST.map((item, index) => (
                <View key={`${item}-${index}`} style={styles.gathaListRow}>
                  <Text style={styles.gathaListName}>{item}</Text>
                  <TouchableOpacity
                    style={styles.viewGathaButton}
                    onPress={() => askGathaAssistant(`${item} දෙන්න`)}
                    disabled={loading || recording || recordingBusy}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.viewGathaButtonText}>බලන්න</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ))}

              <View style={styles.listBannerWrap}>
                <AdBanner />
              </View>
            </ScrollView>

          </View>
        </Modal>

        <Modal
          visible={resultVisible}
          animationType="slide"
          onRequestClose={closeResult}
          onDismiss={adBreak.onDismiss}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={closeResult}
              >
                <Text style={styles.modalCloseText}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.modalHeaderTitle}>ගාථා ප්‍රතිඵලය</Text>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalContent}
              showsVerticalScrollIndicator
              nestedScrollEnabled
            >
              {!!title && <Text style={styles.resultTitle}>{title}</Text>}

              {!!gatha && (
                <View style={styles.gathaBox}>
                  <Text style={styles.gathaLabel}>ගාථාව / පිරිත් පාඨය</Text>
                  <Text style={styles.gathaText} selectable>
                    {renderGathaWithHeadings(gatha)}
                    {"\n"}
                    <Text style={styles.gathaEndGuard}>END</Text>
                  </Text>
                </View>
              )}

              {!!answer && (
                <View style={styles.answerBox}>
                  <Text style={styles.answerLabel}>{isWebAnswer ? "Gemini වෙබ් පිළිතුර" : "සිංහල තේරුම සහ විස්තරය"}</Text>
                  <Text style={styles.answerText}>{answer}</Text>
                </View>
              )}

              {sources.length > 0 && <View style={styles.answerBox}>
                <Text style={styles.answerLabel}>මූලාශ්‍ර</Text>
                {sources.map(({ title, url }, index) => (
                  <Text
                    key={`${url}-${index}`}
                    accessibilityRole="link"
                    style={styles.sourceLink}
                    onPress={() => { void Linking.openURL(url).catch(() => {
                      Alert.alert("මූලාශ්‍රය", "සබැඳිය විවෘත කිරීමට නොහැකි විය.");
                    }); }}
                  >
                    {title}
                  </Text>
                ))}
              </View>}

            </ScrollView>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  sourceLink: { color: "#1565C0", fontSize: 16, paddingVertical: 8, textDecorationLine: "underline" },
  voiceButton: { backgroundColor: "#1565C0", minHeight: 52, borderRadius: 14,
    padding: 12, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  voiceRecording: { backgroundColor: "#C62828" },
  voiceDisabled: { opacity: 0.55 },
  voiceIcon: { width: 34, height: 34, resizeMode: "contain", borderRadius: 17 },
  voiceText: { color: "#FFFFFF", fontSize: 21, fontWeight: "bold", textAlign: "center", flexShrink: 1 },
  voiceHint: { color: "#555555", fontSize: 14, lineHeight: 21, marginBottom: 14 },


  modalContainer: {
    flex: 1,
    backgroundColor: "#FFF8DC",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "android" ? 18 : 50,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "#FFFFFF",
    elevation: 4,
  },
  modalCloseButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#6A1B9A",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  modalCloseText: {
    color: "#FFFFFF",
    fontSize: 36,
    lineHeight: 39,
    fontWeight: "bold",
  },
  modalHeaderTitle: {
    flex: 1,
    color: "#6A1B9A",
    fontSize: 22,
    fontWeight: "900",
  },
  modalScroll: {
    flex: 1,
  },
  modalContent: {
    padding: 18,
    paddingBottom: 120,
    flexGrow: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#FFF8DC",
  },
  content: {
    padding: 18,
    paddingBottom: 180,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 18,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#6A1B9A",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 36,
    lineHeight: 39,
    fontWeight: "bold",
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontFamily: "Basuru",
    color: "#d32f2f",
    fontSize: 40,
  },
  subtitle: {
    color: "#555555",
    fontSize: 14,
    marginTop: 4,
  },
  exampleBox: {
    backgroundColor: "#F3E5F5",
    borderRadius: 16,
    padding: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#D1A7DA",
  },
  exampleTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "#6A1B9A",
    marginBottom: 7,
  },
  exampleText: {
    fontSize: 15,
    lineHeight: 24,
    color: "#333333",
  },
  inputCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    elevation: 4,
    marginBottom: 18,
  },
  input: {
    minHeight: 115,
    borderWidth: 1,
    borderColor: "#CCCCCC",
    borderRadius: 14,
    padding: 14,
    fontSize: 18,
    color: "#111111",
    backgroundColor: "#FFFFFF",
    marginBottom: 14,
  },

  listButton: {
    backgroundColor: "#2E7D32",
    minHeight: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  listButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
  },
  bannerWrap: {
    width: "100%",
    alignItems: "center",
    marginBottom: 16,
  },
  listContent: {
    padding: 16,
    paddingBottom: 120,
  },
  listIntro: {
    fontSize: 15,
    lineHeight: 23,
    color: "#555555",
    marginBottom: 14,
    textAlign: "center",
  },
  gathaListRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E0D5B5",
    elevation: 2,
  },
  gathaListName: {
    flex: 1,
    color: "#222222",
    fontSize: 17,
    lineHeight: 25,
    fontWeight: "700",
    paddingRight: 10,
  },
  viewGathaButton: {
    minWidth: 82,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "#6A1B9A",
    alignItems: "center",
    justifyContent: "center",
  },
  viewGathaButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  listBannerWrap: {
    width: "100%",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 24,
  },

  askButton: {
    backgroundColor: "#6A1B9A",
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  disabledButton: {
    opacity: 0.7,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  askText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
  },
  clearButton: {
    backgroundColor: "#A9A9A9",
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  clearText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  errorBox: {
    backgroundColor: "#FFEBEE",
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#EF9A9A",
  },
  errorText: {
    color: "#B71C1C",
    fontSize: 16,
    lineHeight: 23,
  },
  resultCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 17,
    elevation: 4,
  },
  resultTitle: {
    color: "#6A1B9A",
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 15,
  },
  gathaBox: {
    backgroundColor: "#FFF8E1",
    borderRadius: 14,
    padding: 15,
    paddingBottom: 24,
    marginBottom: 14,
    flexShrink: 0,
  },
  gathaLabel: {
    color: "#8D6E00",
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 10,
  },
  gathaText: {
    color: "#222222",
    fontSize: 18,
    lineHeight: 30,
    flexShrink: 0,
    includeFontPadding: true,
  },
  inlineSectionHeading: {
    color: "#6A1B9A",
    fontWeight: "900",
    textDecorationLine: "underline",
    textDecorationStyle: "solid",
  },
  gathaEndGuard: {
    color: "transparent",
    fontSize: 18,
    lineHeight: 30,
  },
  answerBox: {
    backgroundColor: "#F1F8E9",
    borderRadius: 14,
    padding: 15,
  },
  answerLabel: {
    color: "#2E7D32",
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 9,
  },
  answerText: {
    color: "#222222",
    fontSize: 17,
    lineHeight: 27,
  },
  note: {
    marginTop: 14,
    color: "#777777",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
});
