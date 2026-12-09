import * as Device from "expo-device";
import * as RNE from "react-native-executorch";
import { ExpoResourceFetcher } from "react-native-executorch-expo-resource-fetcher";

RNE.initExecutorch({ resourceFetcher: ExpoResourceFetcher });

function find(registryName, ...constNames) {
  const fn = RNE.models?.llm?.[registryName];
  if (typeof fn === "function") {
    try { return fn(); } catch {}
  }
  for (const n of constNames) if (RNE[n]) return RNE[n];
  return null;
}

export function pickModel() {
  const gb = (Device.totalMemory || 0) / 1024 ** 3;
  const options = [
    gb >= 10 && { name: "Qwen3 4B", model: find("qwen3_4b", "QWEN3_4B_QUANTIZED", "QWEN3_4B") },
    gb >= 6 && { name: "Qwen3 1.7B", model: find("qwen3_1_7b", "QWEN3_1_7B_QUANTIZED", "QWEN3_1_7B") },
    { name: "Qwen3 0.6B", model: find("qwen3_0_6b", "QWEN3_0_6B_QUANTIZED", "QWEN3_0_6B") },
    { name: "Llama 3.2 1B", model: find("llama3_2_1b", "LLAMA3_2_1B_SPINQUANT", "LLAMA3_2_1B") },
  ].filter((o) => o && o.model);
  return { ...options[0], ramGb: gb };
}
