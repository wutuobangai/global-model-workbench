/**
 * 全球模型工作台 · 唯一配置入口（LINGJI-WORKBENCH）
 *
 * 所有「灵极」相关的地址、模型兜底列表、推广链接、文案开关都集中在这里。
 * 服务端契约变了（地址 / 模型 id / 错误码），只改这一个文件。
 *
 * 路径拼接（沿用 NextChat OpenAI 客户端逻辑）：
 *   最终请求 = LINGJI_CONFIG.apiBase + "/" + OpenaiPath.xxx
 *   对话：https://wutuobangai.com/api/open/v1/chat/completions
 *   模型：https://wutuobangai.com/api/open/v1/models
 */

import tauriConfig from "../../src-tauri/tauri.conf.json";

export interface LingjiFallbackModel {
  id: string; // 服务端模型 id（请求体里的 model 字段）
  label: string; // 界面显示名
  vendor: string; // 厂商（仅展示/排序用）
}

const UTM = "utm_source=global-workbench&utm_medium=app";

export const LINGJI_CONFIG = {
  /** 总开关：true = 锁定灵极为唯一提供商，隐藏其他提供商/地址输入等入口 */
  lockProvider: true,

  appName: "全球模型工作台",
  appSlogan: "一个 Key，一键切换全球模型",
  appVersion: tauriConfig.package.version,

  /** 模型列表里的「提供商」名（非 NextChat 内置枚举，路由会落到 OpenAI 兼容客户端） */
  providerName: "灵极",
  providerId: "lingji",

  /** OpenAI 兼容 base，不带 /v1；NextChat 自己拼 v1/chat/completions、v1/models */
  apiBase: "https://wutuobangai.com/api/open",

  /** 每个请求附带的客户端标识头（服务端 CORS 已允许） */
  clientHeaderName: "X-Lingji-Client",
  clientHeaderValue: `global-workbench/${tauriConfig.package.version}`,

  /**
   * Key 格式：ljk_ + 40 位。这里放宽成 ljk_ + 至少 16 位字母数字/下划线/短横线，
   * 防止服务端改长度把人挡住；只放 ASCII，是因为桌面版请求头走 Rust，非 ASCII 会直接请求失败
   */
  keyPrefix: "ljk_",
  keyPattern: /^ljk_[A-Za-z0-9_-]{16,}$/,

  /** 首次打开默认选中的模型（必须在 fallbackModels 里） */
  defaultModel: "deepseek-v4-pro",

  // 能看图的模型（API 窗口 9-24 按线上 chat/service.js supportsVision 给出；不按名字猜）
  // 不在名单里的模型传图会被服务端 400，所以客户端直接隐藏传图按钮。
  visionModels: [
    "claude-opus-5",
    "claude-sonnet-5",
    "gpt-5.6-sol",
    "gpt-5.6-terra",
    "gpt-5.6-luna",
    "grok-4.6",
    "deepseek-v4-flash-vision-exp",
    "qwen3.5-plus",
    "doubao-seed-2-0-pro-260215",
    "kimi-k2.5",
  ] as string[],

  /** /v1/models 拉不到（没填 Key / 断网 / 接口没上线）时用的兜底列表 · 9-24 API 窗口契约 */
  fallbackModels: [
    { id: "claude-opus-5", label: "Claude Opus 5", vendor: "Anthropic" },
    { id: "claude-sonnet-5", label: "Claude Sonnet 5", vendor: "Anthropic" },
    { id: "gpt-5.6-sol", label: "GPT-5.6 Sol", vendor: "OpenAI" },
    { id: "gpt-5.6-terra", label: "GPT-5.6 Terra", vendor: "OpenAI" },
    { id: "gpt-5.6-luna", label: "GPT-5.6 Luna", vendor: "OpenAI" },
    { id: "grok-4.6", label: "Grok 4.6", vendor: "xAI" },
    { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", vendor: "DeepSeek" },
    {
      id: "deepseek-v4-flash-vision-exp",
      label: "DeepSeek V4 Flash Vision",
      vendor: "DeepSeek",
    },
    { id: "qwen3.5-plus", label: "通义千问 3.5 Plus", vendor: "阿里" },
    { id: "glm-5.1", label: "GLM-5.1", vendor: "智谱" },
    {
      id: "doubao-seed-2-0-pro-260215",
      label: "豆包 Seed 2.0 Pro",
      vendor: "字节",
    },
    { id: "kimi-k2.5", label: "Kimi K2.5", vendor: "月之暗面" },
    { id: "MiniMax-M2.7", label: "MiniMax M2.7", vendor: "MiniMax" },
  ] as LingjiFallbackModel[],

  /** 外链（全部带 utm） */
  links: {
    /** 一键填 Key 引导：去国内站拿 Key */
    getKey: `https://wutuobangai.com/?${UTM}&utm_campaign=get-key`,
    /** 充值灵极币 */
    recharge: `https://wutuobangai.com/subscribe.html?${UTM}&utm_campaign=recharge`,
    /** Key 花费上限到了 → 控制台（左栏 API）调上限 */
    keyLimit: `https://wutuobangai.com/workspace.html?${UTM}&utm_campaign=key-limit`,
    /** 更多免费工具（海外站知识库） */
    freeTools: `https://wutuobangai.top/knowledge.html?${UTM}&utm_campaign=free-tools`,
    /** 上游开源项目（MIT 署名） */
    upstream: "https://github.com/ChatGPTNextWeb/NextChat",
  },

  /** 界面默认语言（用户没手动选过语言时生效） */
  defaultLang: "cn" as const,
};

/** 打开外部链接：桌面版走系统浏览器（Tauri shell.open），网页版 window.open */
export function openExternal(url: string) {
  try {
    const shell = (window as any)?.__TAURI__?.shell;
    if (shell?.open) {
      shell.open(url);
      return;
    }
  } catch (e) {
    console.error("[Lingji] shell.open failed", e);
  }
  window.open(url, "_blank", "noopener,noreferrer");
}
