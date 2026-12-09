// Telefonun RAM'ine bakıp çalışabilecek en büyük modeli seçer.
// Model adları kütüphane sürümüne göre değişebilir: node_modules/react-native-executorch içindeki listeyle kontrol et.
import * as Device from "expo-device";
import { models } from "react-native-executorch";

export function pickModel() {
  const gb = (Device.totalMemory || 0) / 1024 ** 3;
  if (gb >= 10) return { name: "Qwen3 4B", ramGb: gb, model: models.llm.qwen3_4b() };
  if (gb >= 6) return { name: "Qwen3 1.7B", ramGb: gb, model: models.llm.qwen3_1_7b() };
  return { name: "Qwen3 0.6B", ramGb: gb, model: models.llm.qwen3_0_6b() };
}
