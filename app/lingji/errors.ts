/**
 * 全球模型工作台 · 错误翻译（LINGJI-WORKBENCH）
 *
 * 服务端错误体：{ error: { code, message, type } }（9-24 API 窗口契约）
 *   401 unauthorized          → Key 不对或已撤销
 *   402 insufficient_balance  → 灵极币不足，去充值
 *   402 key_limit_exceeded    → 这个 Key 的花费上限到了
 *   429 rate_limited          → 太快了，稍等几秒
 * 返回 null = 不认识，交回 NextChat 原逻辑处理。
 */

import { LINGJI_CONFIG } from "./config";

function parseError(bodyText: string): { code: string; message: string } {
  try {
    const json = JSON.parse(bodyText);
    const err = json?.error ?? json;
    const code = String(err?.code ?? err?.type ?? "").toLowerCase();
    const message = String(err?.message ?? json?.msg ?? "");
    return { code, message };
  } catch {
    return { code: "", message: "" };
  }
}

export function lingjiErrorMessage(
  status: number,
  bodyText: string,
): string | null {
  if (!LINGJI_CONFIG.lockProvider) return null;

  const { code, message } = parseError(bodyText || "");
  const links = LINGJI_CONFIG.links;
  const tail = message ? `\n\n> 服务器原话：${message}${code ? `（${code}）` : ""}` : "";

  const isKeyLimit =
    code.includes("key_limit") || (status === 402 && code.includes("limit"));
  const isBalance =
    code.includes("insufficient") ||
    code.includes("balance") ||
    (status === 402 && !isKeyLimit);
  const isRate =
    code.includes("rate_limit") ||
    code === "rate_limited" ||
    (status === 429 && !isBalance && !isKeyLimit);

  if (status === 401 || code === "unauthorized" || code.includes("invalid_api_key")) {
    return (
      `🔑 **Key 不对或已撤销。**\n\n` +
      `去 [灵极国内站 → 工作台 → API](${links.getKey}) 新建或复制一个 Key，` +
      `回到左下角「设置」里粘贴就行。` +
      tail
    );
  }
  if (isKeyLimit) {
    return (
      `🧯 **这个 Key 的花费上限到了。**\n\n` +
      `[去控制台调高上限](${links.keyLimit})（工作台左栏「API」）。` +
      tail
    );
  }
  if (isBalance) {
    return `💰 **灵极币不足。** [去充值](${links.recharge})，充完回来接着聊。` + tail;
  }
  if (isRate) {
    return `⏳ **太快了，稍等几秒再发。**（非会员同时最多 2 个对话、每分钟 20 次）` + tail;
  }
  if (status === 404 || code.includes("model_not_found")) {
    return (
      `🤔 **这个模型暂时用不了。** 点输入框上方的模型名，换一个试试。` + tail
    );
  }
  if (status === 599 || status === 0) {
    return `📡 **连不上灵极服务器。** 检查一下网络，再发一次。`;
  }
  if (status >= 500) {
    return `🛠️ **灵极服务器开小差了，** 稍等一会儿再发。` + tail;
  }
  return null;
}
