import { useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, TextInput, View } from "react-native";
import * as Speech from "expo-speech";
import { useLLM } from "react-native-executorch";
import { pickModel } from "./src/device";
import { recentMessages, saveMessage } from "./src/db";
import { runAgent } from "./src/agent";

const choice = pickModel();
const C = { bg: "#07080B", panel: "#120A0C", red: "#FF2B3A", dim: "#7A2A31", text: "#F2E9EA", muted: "#9C8A8C", ok: "#3DDC84" };

// Ses tonları: sistem sesinin perdesi ve hızıyla oynar.
const VOICES = { Derin: { pitch: 0.6, rate: 0.9 }, Metalik: { pitch: 0.8, rate: 1.05 }, Karizmatik: { pitch: 0.75, rate: 0.85 } };

export default function App() {
  const llm = useLLM({ model: choice.model });
  const [messages, setMessages] = useState(() => recentMessages(30).map((m, i) => ({ ...m, id: "h" + i })));
  const [input, setInput] = useState("");
  const [step, setStep] = useState("BEKLEMEDE");
  const [voice, setVoice] = useState("Derin");
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);

  useEffect(() => () => Speech.stop(), []);

  async function send() {
    const text = input.trim();
    if (!text || busy || !llm.isReady) return;
    setInput("");
    setBusy(true);
    saveMessage("user", text);
    setMessages((m) => [...m, { id: Date.now() + "u", role: "user", content: text }]);
    try {
      const reply = await runAgent((chat) => llm.generate(chat), recentMessages(12), setStep);
      saveMessage("assistant", reply);
      setMessages((m) => [...m, { id: Date.now() + "a", role: "assistant", content: reply }]);
      Speech.speak(reply, { language: "tr-TR", ...VOICES[voice] });
    } catch (e) {
      setMessages((m) => [...m, { id: Date.now() + "e", role: "assistant", content: "Hata: " + e.message }]);
    } finally {
      setBusy(false);
      setStep("BEKLEMEDE");
    }
  }

  const status = llm.error ? "MODEL HATASI" : llm.isReady ? "SİSTEM HAZIR" : `MODEL İNİYOR %${Math.round((llm.downloadProgress || 0) * 100)}`;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" />
      <View style={s.hud}>
        <View style={[s.core, busy && { shadowRadius: 28, borderColor: C.red }]}><View style={s.eye} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.hudLine}>● ÇEVRİMDIŞI</Text>
          <Text style={s.hudLine}>MODEL  {choice.name} · RAM {choice.ramGb.toFixed(1)} GB</Text>
          <Text style={[s.hudLine, { color: llm.isReady ? C.ok : C.red }]}>{status}</Text>
          <Text style={s.hudLine}>GÖREV  {step}</Text>
        </View>
      </View>
      <View style={s.voices}>
        {Object.keys(VOICES).map((v) => (
          <Pressable key={v} onPress={() => setVoice(v)} style={[s.chip, voice === v && s.chipOn]}>
            <Text style={[s.chipText, voice === v && { color: C.text }]}>{v}</Text>
          </Pressable>
        ))}
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => (
            <View style={item.role === "user" ? s.user : s.ai}>
              <Text style={item.role === "user" ? s.userText : s.aiText}>{item.content}</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={s.empty}>Bir hedef ver: “Yarın için not al” ya da “20 dakika sonra hatırlat”.</Text>}
        />
        <View style={s.composer}>
          <TextInput style={s.input} value={input} onChangeText={setInput} placeholder="Komut yaz" placeholderTextColor={C.muted} multiline />
          <Pressable onPress={send} disabled={busy || !llm.isReady} style={[s.send, (busy || !llm.isReady) && { opacity: 0.4 }]}>
            <Text style={s.sendText}>Gönder</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const glow = { shadowColor: C.red, shadowOpacity: 0.9, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 8 };
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  hud: { flexDirection: "row", alignItems: "center", gap: 16, margin: 16, padding: 14, borderWidth: 1, borderColor: C.dim, borderRadius: 14, backgroundColor: C.panel },
  core: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: C.dim, alignItems: "center", justifyContent: "center", ...glow },
  eye: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.red, ...glow },
  hudLine: { color: C.muted, fontSize: 12, letterSpacing: 1, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" },
  voices: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
  chip: { flex: 1, paddingVertical: 8, borderWidth: 1, borderColor: C.dim, borderRadius: 8, alignItems: "center" },
  chipOn: { borderColor: C.red, backgroundColor: "#2A0E12", ...glow },
  chipText: { color: C.muted, fontSize: 13 },
  empty: { color: C.muted, fontSize: 15, lineHeight: 22, marginTop: 24 },
  user: { alignSelf: "flex-end", maxWidth: "82%", backgroundColor: "#2A0E12", borderWidth: 1, borderColor: C.red, borderRadius: 14, padding: 12 },
  userText: { color: C.text, fontSize: 16, lineHeight: 22 },
  ai: { maxWidth: "92%", borderLeftWidth: 2, borderColor: C.red, paddingLeft: 12 },
  aiText: { color: C.text, fontSize: 16, lineHeight: 24 },
  composer: { flexDirection: "row", gap: 8, padding: 12, borderTopWidth: 1, borderColor: C.dim, backgroundColor: C.panel },
  input: { flex: 1, maxHeight: 120, color: C.text, fontSize: 16, padding: 10, borderWidth: 1, borderColor: C.dim, borderRadius: 10 },
  send: { backgroundColor: C.red, borderRadius: 10, paddingHorizontal: 16, justifyContent: "center", ...glow },
  sendText: { color: "#fff", fontWeight: "700" },
});
