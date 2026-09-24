/**
 * 全球模型工作台 · 模型列表（LINGJI-WORKBENCH）
 *
 * 优先从 GET {apiBase}/v1/models 实时拉（OpenAI 标准 {object:"list",data:[{id,type}]}）；
 * 拉不到（没填 Key / 断网 / 接口未上线 / 返回空）就用 LINGJI_CONFIG.fallbackModels。
 */

import type { LLMModel } from "../client/api";
import { LINGJI_CONFIG } from "./config";

const provider = () => ({
  id: LINGJI_CONFIG.providerId,
  providerName: LINGJI_CONFIG.providerName,
  providerType: "openai",
  sorted: 1,
});

const labelMap = () =>
  new Map(LINGJI_CONFIG.fallbackModels.map((m) => [m.id, m.label]));

/** 兜底列表 → NextChat 的 LLMModel 结构 */
export function lingjiFallbackModels(): LLMModel[] {
  return LINGJI_CONFIG.fallbackModels.map((m, i) => ({
    name: m.id,
    displayName: m.label,
    available: true,
    sorted: 1000 + i,
    provider: provider(),
  }));
}

/** 实时拉模型；任何失败都返回兜底列表（不抛错） */
export async function fetchLingjiModels(
  url: string,
  headers: Record<string, string>,
  fetchImpl: (url: string, init?: RequestInit) => Promise<Response>,
): Promise<LLMModel[]> {
  try {
    const res = await fetchImpl(url, { method: "GET", headers });
    if (!res.ok) {
      console.warn("[Lingji Models] status", res.status, "→ fallback");
      return lingjiFallbackModels();
    }
    const json = (await res.json()) as {
      data?: Array<{ id?: string; type?: string }>;
    };
    const labels = labelMap();
    const live = (json?.data ?? [])
      .filter((m) => !!m?.id && (m.type === undefined || m.type === "chat"))
      .map((m, i) => ({
        name: m.id as string,
        displayName: labels.get(m.id as string) ?? (m.id as string),
        available: true,
        sorted: 1000 + i,
        provider: provider(),
      }));
    if (live.length === 0) return lingjiFallbackModels();
    console.log("[Lingji Models] live", live.length);
    return live;
  } catch (e) {
    console.warn("[Lingji Models] fetch failed → fallback", e);
    return lingjiFallbackModels();
  }
}
