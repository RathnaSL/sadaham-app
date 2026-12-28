import { Alert, Linking, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import AdBanner from "@/components/AdBanner";

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
      <Image
        source={require("../../assets/images/title-sadaham.png")}
        style={styles.titleImage}
      />

      <View style={styles.imageWrap}>
        <Image
          source={require("../../assets/images/mudra.png")}
          style={styles.image}
        />
      </View>

      <View style={styles.buttonContainer}>
        <MenuButton
          label="O¾ufoaYkd"
          icon="☸"
          buttonStyle={styles.dharmaButton}
          iconStyle={styles.dharmaIcon}
          onPress={() => router.push("/dharma")}
        />

        <MenuButton
          label="iÂú"
          icon="🎙"
          buttonStyle={styles.liveButton}
          iconStyle={styles.liveIcon}
          onPress={() => router.push("/live")}
        />

        <MenuButton
          label="msß;a"
          icon="📿"
          buttonStyle={styles.pirithButton}
          iconStyle={styles.pirithIcon}
          onPress={() => router.push("/pirith")}
        />

        <MenuButton
          label="iydhl"
          icon="🎧"
          buttonStyle={styles.aiButton}
          iconStyle={styles.aiIcon}
          onPress={() => router.push("/assistant")}
        />
        <MenuButton
  label=".d:d"
  icon="🙏"
  buttonStyle={styles.gathaButton}
  iconStyle={styles.gathaIcon}
  onPress={() => router.push("/gatha-assistant")}
/>
        

      </View>
      </ScrollView>
      <View style={{ alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 12, paddingVertical: 2 }}>
        <TouchableOpacity accessibilityRole="link" onPress={() => Linking.openURL("https://smartlankahub.com/sadaham-sarana-privacy-policy/").catch(() => Alert.alert("Privacy Policy", "Unable to open the link."))}>
          <Text style={{ color: "#1556A0", textDecorationLine: "underline", fontSize: 11, paddingVertical: 4 }}>Privacy Policy</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.adContainer}>
        <AdBanner />
      </View>
    </View>
  );
}

function MenuButton({
  label,
  icon,
  buttonStyle,
  iconStyle,
  textStyle,
  onPress,
}: {
  label: string;
  icon: string;
  buttonStyle: object;
  iconStyle: object;
  textStyle?: object;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.button, buttonStyle]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
    >
      <View style={[styles.iconCircle, iconStyle]}>
        <Text style={styles.iconText}>{icon}</Text>
      </View>

      <Text style={[styles.buttonText, textStyle]}>{label}</Text>
      <Text style={styles.chevron} accessible={false}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8DC",
    alignItems: "center",
    paddingHorizontal: 10,
    justifyContent: "flex-start",
    paddingTop: 0,
    // Match the existing absolute tab bar: height 70 + bottom offset 45.
    paddingBottom: 115,
  },

  scroll: {
    flex: 1,
    width: "100%",
  },

  scrollContent: {
    alignItems: "center",
    paddingBottom: 12,
  },

  titleImage: {
    width: 700,
    height: 510,
    resizeMode: "contain",
    marginTop: -150,
    marginBottom: -75,
  },

  imageWrap: {
    width: "100%",
    height: 15,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 55,
  },

  image: {
    width: 560,
    height: 560,
    resizeMode: "contain",
    marginTop: -125,
  },

  buttonContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: -51,
    paddingHorizontal: 10,
  },

  button: {
    width: "100%",
    minHeight: 48,
    borderRadius: 32,
    backgroundColor: "#FFFCF2",
    borderWidth: 1,
    borderColor: "#C79A3C",
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
    paddingVertical: 4,
    paddingLeft: 5,
    paddingRight: 17,
    shadowColor: "#7C5524",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },

  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  iconText: {
    fontSize: 24,
    color: "#FFFFFF",
  },

  dharmaButton: {},
  liveButton: {},
  pirithButton: {},
  aiButton: {},
  gathaButton: {},

  dharmaIcon: { backgroundColor: "#8443A2" },
  liveIcon: { backgroundColor: "#3974B9" },
  pirithIcon: { backgroundColor: "#E5B536" },
  aiIcon: { backgroundColor: "#4E873C" },
  gathaIcon: { backgroundColor: "#965E36" },

  chevron: {
    fontSize: 32,
    color: "#A77B29",
    marginLeft: 10,
  },

  adContainer: {
    width: "100%",
    flexShrink: 0,
    paddingTop: 8,
    paddingBottom: 8,
    alignItems: "center",
    backgroundColor: "#FFF8DC",
  },

  buttonText: {
    fontFamily: "Basuru",
    color: "#493124",
    fontSize: 26,
    flex: 1,
    marginLeft: 15,
    textAlign: "left",
  },
});
