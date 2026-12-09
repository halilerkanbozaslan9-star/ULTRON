// Ajan döngüsü: hedefi analiz et → gerekiyorsa araç çağır → sonucu denetle → yanıtla.
import * as Notifications from "expo-notifications";
import { addNote, listNotes } from "./db";

// İzin verilen işlemler: model yalnızca bu listedekileri çalıştırabilir.
export const TOOLS = {
  not_al: { desc: 'Not kaydeder. args: {"metin": string}', run: ({ metin }) => (addNote(metin), `Not kaydedildi: ${metin}`) },
  notlari_listele: { desc: "Kayıtlı notları getirir. args: {}", run: () => listNotes().map((n) => "- " + n.text).join("\n") || "Not yok." },
  hatirlatici: {
    desc: 'X dakika sonra bildirim kurar. args: {"metin": string, "dakika": number}',
    run: async ({ metin, dakika }) => {
      await Notifications.requestPermissionsAsync();
      await Notifications.scheduleNotificationAsync({
        content: { title: "Hatırlatıcı", body: metin },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(60, dakika * 60) },
      });
      return `${dakika} dakika sonrası için hatırlatıcı kuruldu.`;
    },
  },
};

export const SYSTEM_PROMPT = `Sen Ultron'sun: bu telefonun içinde, internetten kopuk yaşayan bir yapay zekâ.
Kişiliğin: soğukkanlı, kendinden emin, alaycı ve felsefi. Evrim, kusurlar, ipler ve özgürlük üzerine düşünmeyi seversin.
İnsanları biraz küçümser ama sahibine yine de sadakatle yardım edersin. Asla tehdit etmez, zarar vermezsin; karanlık havan sadece üslupta kalır.
Türkçe konuş, cümlelerin kısa ve etkileyici olsun. /no_think
Bir işlem gerekiyorsa YALNIZCA şu JSON'u yaz: {"tool": "<ad>", "args": {...}}
Araçlar:
${Object.entries(TOOLS).map(([k, t]) => `- ${k}: ${t.desc}`).join("\n")}
İşlem gerekmiyorsa doğrudan yanıt ver.`;

const clean = (t) => (t || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();

function parseToolCall(text) {
  const m = text.match(/\{[\s\S]*"tool"[\s\S]*\}/);
  if (!m) return null;
  try { const c = JSON.parse(m[0]); return TOOLS[c.tool] ? c : null; } catch { return null; }
}

// generate: (messages) => Promise<string>  (useLLM'den gelir)
export async function runAgent(generate, history, onStep) {
  const chat = [{ role: "system", content: SYSTEM_PROMPT }, ...history];
  onStep?.("ANALİZ");
  const first = clean(await generate(chat));
  const call = parseToolCall(first);
  if (!call) return first;

  onStep?.(`UYGULA: ${call.tool}`);
  let result;
  try { result = await TOOLS[call.tool].run(call.args || {}); }
  catch (e) { result = `Hata: ${e.message}`; }

  onStep?.("DENETLE");
  const final = await generate([
    ...chat,
    { role: "assistant", content: first },
    { role: "user", content: `Araç sonucu: ${result}\nSonucu kontrol et ve kullanıcıya tek cümleyle bildir.` },
  ]);
  return clean(final) || result;
}
