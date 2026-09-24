// LINGJI-WORKBENCH: 灵极定制逻辑的离线单测（不发任何真实网络请求）
import { readFileSync } from "fs";
import { join } from "path";
import {
  LINGJI_CONFIG,
  lingjiWelcomePromoMarkdown,
} from "../app/lingji/config";
import { lingjiErrorMessage } from "../app/lingji/errors";
import {
  fetchLingjiModels,
  lingjiFallbackModels,
} from "../app/lingji/models";
import { DEFAULT_MODELS } from "../app/constant";
import { collectModelsWithDefaultModel } from "../app/utils/model";

const body = (code: string, message = "x") =>
  JSON.stringify({ error: { code, message, type: "error" } });

const fakeRes = (status: number, json: any) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(json),
  }) as unknown as Response;

describe("lingji config", () => {
  test("base url + OpenAI paths join to the open API endpoints", () => {
    expect([LINGJI_CONFIG.apiBase, "v1/chat/completions"].join("/")).toBe(
      "https://wutuobangai.com/api/open/v1/chat/completions",
    );
    expect([LINGJI_CONFIG.apiBase, "v1/models"].join("/")).toBe(
      "https://wutuobangai.com/api/open/v1/models",
    );
  });
  test("default model is in fallback list; key pattern", () => {
    expect(
      LINGJI_CONFIG.fallbackModels.some(
        (m) => m.id === LINGJI_CONFIG.defaultModel,
      ),
    ).toBe(true);
    expect(LINGJI_CONFIG.keyPattern.test("ljk_" + "a".repeat(40))).toBe(true);
    expect(LINGJI_CONFIG.keyPattern.test("sk-" + "a".repeat(40))).toBe(false);
  });
  test("all links carry utm_source=global-workbench (except upstream)", () => {
    const { upstream, ...rest } = LINGJI_CONFIG.links;
    Object.values(rest).forEach((u) =>
      expect(u).toContain("utm_source=global-workbench"),
    );
  });
});

describe("lingji promo links (0.1.1)", () => {
  test("every promo link carries full utm (source/medium/campaign/content)", () => {
    const { upstream, ...rest } = LINGJI_CONFIG.links;
    const entries = Object.entries(rest);
    expect(entries.length).toBeGreaterThanOrEqual(12);
    const contents = new Set<string>();
    entries.forEach(([key, u]) => {
      const url = new URL(u);
      expect(url.protocol).toBe("https:");
      expect(url.searchParams.get("utm_source")).toBe("global-workbench");
      expect(url.searchParams.get("utm_medium")).toBe("app");
      expect(url.searchParams.get("utm_campaign")).toBe("global-workbench-v010");
      const c = url.searchParams.get("utm_content") || "";
      expect(c).not.toBe("");
      expect(contents.has(c)).toBe(false); // 每个位置 utm_content 唯一，方便分渠道统计
      contents.add(c);
      if (key.startsWith("sidebar")) expect(c.startsWith("sidebar-")).toBe(true);
      if (key.startsWith("welcome")) expect(c.startsWith("welcome-")).toBe(true);
      if (key.startsWith("settings")) expect(c.startsWith("settings-")).toBe(true);
    });
    expect(LINGJI_CONFIG.links.sidebarSite).toContain("https://wutuobangai.top/?");
    expect(LINGJI_CONFIG.links.sidebarShop).toContain("https://wutuobangai.top/?");
    expect(LINGJI_CONFIG.links.sidebarCoin).toContain(
      "https://wutuobangai.com/subscribe.html?",
    );
    expect(LINGJI_CONFIG.links.welcomeKnowledge).toContain(
      "https://wutuobangai.top/knowledge.html?",
    );
    const md = lingjiWelcomePromoMarkdown();
    expect(md).toContain(LINGJI_CONFIG.links.welcomeCoin);
    expect(md).toContain(LINGJI_CONFIG.links.welcomeKnowledge);
  });

  test("promo components do not hardcode any http(s) url", () => {
    const src = readFileSync(
      join(process.cwd(), "app/lingji/components.tsx"),
      "utf8",
    );
    expect(src).not.toMatch(/https?:\/\//);
  });
});

describe("lingjiErrorMessage", () => {
  test("401 → key wrong", () => {
    expect(lingjiErrorMessage(401, body("unauthorized"))).toContain(
      "Key 不对或已撤销",
    );
  });
  test("402 insufficient_balance → recharge link", () => {
    const m = lingjiErrorMessage(402, body("insufficient_balance"))!;
    expect(m).toContain("灵极币不足");
    expect(m).toContain(LINGJI_CONFIG.links.recharge);
  });
  test("402 key_limit_exceeded → key limit link", () => {
    const m = lingjiErrorMessage(402, body("key_limit_exceeded"))!;
    expect(m).toContain("花费上限");
    expect(m).toContain(LINGJI_CONFIG.links.keyLimit);
  });
  test("429 rate_limited → slow down", () => {
    expect(lingjiErrorMessage(429, body("rate_limited"))).toContain("太快了");
  });
  test("429 with insufficient code → balance wins", () => {
    expect(lingjiErrorMessage(429, body("insufficient_quota"))).toContain(
      "灵极币不足",
    );
  });
  test("network failure (599) and non-json body", () => {
    expect(lingjiErrorMessage(599, "")).toContain("连不上");
    expect(lingjiErrorMessage(500, "<html>")).toContain("开小差");
  });
  test("unknown 400 → null (fall back to upstream display)", () => {
    expect(lingjiErrorMessage(400, body("bad_request"))).toBeNull();
  });
});

describe("lingji models", () => {
  test("DEFAULT_MODELS is the lingji fallback list", () => {
    expect(DEFAULT_MODELS.map((m) => m.name)).toEqual(
      LINGJI_CONFIG.fallbackModels.map((m) => m.id),
    );
    const all = collectModelsWithDefaultModel(DEFAULT_MODELS, "", "");
    expect(all.find((m) => m.name === "claude-opus-5")?.displayName).toBe(
      "Claude Opus 5",
    );
    expect(all.every((m) => m.provider?.providerName === "灵极")).toBe(true);
  });
  test("live /v1/models → only chat models, labels mapped", async () => {
    const models = await fetchLingjiModels("u", {}, () =>
      Promise.resolve(
        fakeRes(200, {
          object: "list",
          data: [
            { id: "grok-4.6", object: "model", type: "chat" },
            { id: "grok-image-2.0", object: "model", type: "image" },
            { id: "new-model-x", object: "model", type: "chat" },
          ],
        }),
      ),
    );
    expect(models.map((m) => m.name)).toEqual(["grok-4.6", "new-model-x"]);
    expect(models[0].displayName).toBe("Grok 4.6");
    expect(models[1].displayName).toBe("new-model-x");
  });
  test("401 / throw / empty → fallback list", async () => {
    const n = lingjiFallbackModels().length;
    expect(
      (await fetchLingjiModels("u", {}, () => Promise.resolve(fakeRes(401, {}))))
        .length,
    ).toBe(n);
    expect(
      (await fetchLingjiModels("u", {}, () => Promise.reject(new Error("net"))))
        .length,
    ).toBe(n);
    expect(
      (
        await fetchLingjiModels("u", {}, () =>
          Promise.resolve(fakeRes(200, { data: [] })),
        )
      ).length,
    ).toBe(n);
  });
});

describe("ChatGPTApi.path (real client code)", () => {
  test("chat + models endpoints resolve to lingji base, ignoring settings", async () => {
    const { ChatGPTApi } = await import("../app/client/platforms/openai");
    const api = new ChatGPTApi();
    expect(api.path("v1/chat/completions")).toBe(
      "https://wutuobangai.com/api/open/v1/chat/completions",
    );
    expect(api.path("v1/models")).toBe(
      "https://wutuobangai.com/api/open/v1/models",
    );
  });
});
