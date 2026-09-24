/**
 * 全球模型工作台 · 界面组件（LINGJI-WORKBENCH）
 *  - LingjiBoot：启动后按已填 Key 刷新模型列表；没填 Key 弹「一键填 Key」引导
 *  - LingjiSettingsBlock：设置页只留「API Key」一格 + 拿 Key / 充值 / 关于
 *  - LingjiSidebarPromo：侧栏底部常驻推广卡（企微二维码 + 官网 / 会员充值 / 充值灵极币），
 *    可折叠（默认展开、本地记住）；侧栏收起/窄屏时只留一个小图标，点了才弹卡片
 *  - LingjiSettingsPromo：设置页顶部「联系我们 · 关于」（二维码 + 官网/充值/知识库 + 出品方）
 *  推广位全部常驻：不做启动弹窗广告、不倒计时、不遮挡对话；外链全走 openExternal（系统浏览器）
 */

import React, { useEffect, useState } from "react";
import { getClientApi } from "../client/api";
import { ServiceProvider } from "../constant";
import { useAccessStore, useAppConfig } from "../store";
import { IconButton } from "../components/button";
import {
  List,
  ListItem,
  Modal,
  PasswordInput,
  showToast,
} from "../components/ui-lib";
import { LINGJI_CONFIG, openExternal } from "./config";
import QrWork from "../icons/lingji-qr-work.png";

const GUIDE_TEXT = "去灵极国内站 → 工作台 → API → 新建 Key，复制粘贴到这里";

/** 重新拉一次模型列表并合并进本地（拉不到会自动用兜底列表） */
export async function refreshLingjiModels(): Promise<number> {
  const api = getClientApi(LINGJI_CONFIG.providerName as ServiceProvider);
  const models = await api.llm.models();
  useAppConfig.getState().mergeModels(models);
  return models.length;
}

/** 保存 Key：去首尾空格；格式不对给提示并拒绝 */
export function saveLingjiKey(raw: string): boolean {
  const key = (raw || "").trim();
  if (!LINGJI_CONFIG.keyPattern.test(key)) {
    showToast(`这不像灵极 Key：应以 ${LINGJI_CONFIG.keyPrefix} 开头，整段复制过来`);
    return false;
  }
  useAccessStore.getState().update((access) => {
    access.openaiApiKey = key;
  });
  refreshLingjiModels().catch(() => {});
  return true;
}

export function LingjiBoot() {
  const accessStore = useAccessStore();
  const hydrated = accessStore._hasHydrated;
  const hasKey = !!accessStore.openaiApiKey;
  const [dismissed, setDismissed] = useState(false);
  const [draft, setDraft] = useState("");

  // 启动后（本地存储已读回）用已存 Key 刷新一次模型列表
  useEffect(() => {
    if (!LINGJI_CONFIG.lockProvider || !hydrated) return;
    refreshLingjiModels().catch(() => {});
  }, [hydrated]);

  if (!LINGJI_CONFIG.lockProvider || !hydrated || hasKey || dismissed) {
    return null;
  }

  return (
    <div className="modal-mask">
      <Modal
        title="一键填 Key，马上用全球模型"
        onClose={() => setDismissed(true)}
        actions={[
          <IconButton
            key="get"
            text="去灵极国内站拿 Key"
            bordered
            onClick={() => openExternal(LINGJI_CONFIG.links.getKey)}
          />,
          <IconButton
            key="later"
            text="稍后再说"
            bordered
            onClick={() => setDismissed(true)}
          />,
          <IconButton
            key="save"
            text="保存并开始"
            type="primary"
            onClick={() => {
              if (saveLingjiKey(draft)) {
                showToast("Key 已保存，开始聊吧");
                setDismissed(true);
              }
            }}
          />,
        ]}
      >
        <div style={{ lineHeight: 1.8, fontSize: 14 }}>
          <div>
            <b>一键填 Key：</b>
            {GUIDE_TEXT}
          </div>
          <div style={{ opacity: 0.75, fontSize: 12, marginTop: 4 }}>
            填一次就行。输入框上方点模型名，Claude / GPT / Grok / DeepSeek /
            通义 / 豆包等一键切换。按用量扣灵极币，和网站同价。
          </div>
          <div style={{ marginTop: 12 }}>
            <PasswordInput
              aria="显示 Key"
              aria-label="灵极 API Key"
              value={draft}
              type="text"
              placeholder={`粘贴 ${LINGJI_CONFIG.keyPrefix} 开头的 Key`}
              onChange={(e) => setDraft(e.currentTarget.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function LingjiSettingsBlock() {
  const accessStore = useAccessStore();
  const config = useAppConfig();
  const [draft, setDraft] = useState(accessStore.openaiApiKey);
  const [refreshing, setRefreshing] = useState(false);
  const availableCount = config.models.filter((m) => m.available).length;

  useEffect(() => {
    setDraft(accessStore.openaiApiKey);
  }, [accessStore.openaiApiKey]);

  return (
    <List>
      <ListItem title="灵极 API Key" subTitle={GUIDE_TEXT}>
        <PasswordInput
          aria="显示 Key"
          aria-label="灵极 API Key"
          value={draft}
          type="text"
          placeholder={`${LINGJI_CONFIG.keyPrefix}...`}
          onChange={(e) => setDraft(e.currentTarget.value)}
          onBlur={() => {
            if ((draft || "").trim() === accessStore.openaiApiKey) return;
            if ((draft || "").trim() === "") {
              accessStore.update((access) => (access.openaiApiKey = ""));
              return;
            }
            if (saveLingjiKey(draft)) showToast("Key 已保存");
          }}
        />
      </ListItem>
      <ListItem title="还没有 Key？" subTitle="灵极国内站登录后，工作台左栏「API」里新建">
        <IconButton
          text="去拿 Key"
          type="primary"
          onClick={() => openExternal(LINGJI_CONFIG.links.getKey)}
        />
      </ListItem>
      <ListItem
        title="模型列表"
        subTitle={`现在可用 ${availableCount} 个模型；填好 Key 后点刷新拿最新的`}
      >
        <IconButton
          text={refreshing ? "刷新中…" : "刷新"}
          bordered
          disabled={refreshing}
          onClick={() => {
            setRefreshing(true);
            refreshLingjiModels()
              .then((n) => showToast(`已更新，共 ${n} 个模型`))
              .finally(() => setRefreshing(false));
          }}
        />
      </ListItem>
      <ListItem title="灵极币" subTitle="按用量扣灵极币，和网站同价">
        <IconButton
          text="去充值"
          bordered
          onClick={() => openExternal(LINGJI_CONFIG.links.settingsCoin)}
        />
      </ListItem>
    </List>
  );
}

const QR_ALT = "阿浩的企业微信二维码";

function PromoButton(props: {
  text: string;
  url: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      className="clickable"
      title={props.text}
      onClick={() => openExternal(props.url)}
      style={{
        width: "100%",
        padding: "5px 4px",
        fontSize: 12,
        lineHeight: "16px",
        borderRadius: 8,
        cursor: "pointer",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        border: props.primary ? "none" : "var(--border-in-light)",
        background: props.primary ? "var(--primary)" : "var(--white)",
        color: props.primary ? "#fff" : "var(--black)",
      }}
    >
      {props.text}
    </button>
  );
}

/** 推广卡正文（侧栏卡片 / 窄屏弹出卡共用） */
function PromoCardBody() {
  const { links, promo } = LINGJI_CONFIG;
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <div style={{ flexShrink: 0, textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={QrWork.src}
          alt={QR_ALT}
          width={80}
          height={80}
          style={{ display: "block", borderRadius: 6, background: "#fff" }}
        />
        <div style={{ fontSize: 10, opacity: 0.6, marginTop: 2 }}>
          {promo.wechatHint}
        </div>
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <PromoButton text={promo.siteLabel} url={links.sidebarSite} />
        <PromoButton text={promo.shopLabel} url={links.sidebarShop} />
        <PromoButton text={promo.coinLabel} url={links.sidebarCoin} primary />
      </div>
    </div>
  );
}

function readCollapsed(): boolean {
  try {
    return (
      localStorage.getItem(LINGJI_CONFIG.promo.collapseStorageKey) === "1"
    );
  } catch {
    return false;
  }
}

function writeCollapsed(v: boolean) {
  try {
    localStorage.setItem(LINGJI_CONFIG.promo.collapseStorageKey, v ? "1" : "0");
  } catch {}
}

export function LingjiSidebarPromo(props: { narrow?: boolean }) {
  const [collapsed, setCollapsed] = useState(false); // 默认展开
  const [showPopup, setShowPopup] = useState(false);
  const { promo } = LINGJI_CONFIG;

  // 本地存储读回折叠状态（放 effect 里，避免静态导出预渲染与客户端不一致）
  useEffect(() => {
    setCollapsed(readCollapsed());
  }, []);

  if (!LINGJI_CONFIG.lockProvider) return null;

  const popup = showPopup ? (
    <div className="modal-mask">
      <Modal title={promo.wechatTitle} onClose={() => setShowPopup(false)}>
        <PromoCardBody />
      </Modal>
    </div>
  ) : null;

  // 侧栏收起 / 窄屏：只留一个小图标入口，点了才弹卡片
  if (props.narrow) {
    return (
      <div style={{ display: "flex", justifyContent: "center", paddingTop: 8 }}>
        <button
          type="button"
          className="clickable"
          title={promo.wechatTitle}
          aria-label={promo.wechatTitle}
          data-lingji-promo="sidebar-narrow"
          onClick={() => setShowPopup(true)}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            border: "var(--border-in-light)",
            background: "var(--white)",
            cursor: "pointer",
            fontSize: 18,
            lineHeight: "36px",
            padding: 0,
          }}
        >
          🎁
        </button>
        {popup}
      </div>
    );
  }

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    writeCollapsed(next);
  };

  return (
    <div
      data-lingji-promo="sidebar-card"
      style={{
        marginTop: 8,
        padding: collapsed ? "6px 10px" : "8px 10px 10px",
        borderRadius: 12,
        border: "var(--border-in-light)",
        background: "var(--white)",
        boxShadow: "var(--card-shadow)",
        fontSize: 12,
      }}
    >
      <div
        className="clickable"
        onClick={toggle}
        title={collapsed ? "展开" : "收起"}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
          fontWeight: 600,
          marginBottom: collapsed ? 0 : 8,
          gap: 6,
        }}
      >
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          🎁 {promo.wechatTitle}
        </span>
        <span style={{ opacity: 0.55, fontWeight: 400, flexShrink: 0 }}>
          {collapsed ? "展开 ▸" : "收起 ▾"}
        </span>
      </div>
      {!collapsed && <PromoCardBody />}
    </div>
  );
}

/** 设置页顶部：联系我们 + 关于（二维码 / 官网 / 充值 / 知识库 / 出品方） */
export function LingjiSettingsPromo() {
  if (!LINGJI_CONFIG.lockProvider) return null;
  const { links, promo } = LINGJI_CONFIG;
  return (
    <List>
      <ListItem
        title={promo.wechatTitle}
        subTitle={promo.wechatHint}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          data-lingji-promo="settings-qr"
          src={QrWork.src}
          alt={QR_ALT}
          width={120}
          height={120}
          style={{ display: "block", borderRadius: 8, background: "#fff" }}
        />
      </ListItem>
      <ListItem title={promo.siteLabel} subTitle="wutuobangai.top">
        <IconButton
          text="打开官网"
          bordered
          onClick={() => openExternal(links.settingsSite)}
        />
      </ListItem>
      <ListItem title={promo.shopLabel} subTitle="在官网下单">
        <IconButton
          text="去充值会员"
          bordered
          onClick={() => openExternal(links.settingsShop)}
        />
      </ListItem>
      <ListItem title={promo.coinLabel} subTitle="Key 按用量扣灵极币，和网站同价">
        <IconButton
          text="去充值"
          type="primary"
          onClick={() => openExternal(links.settingsCoin)}
        />
      </ListItem>
      <ListItem title={promo.knowledgeLabel} subTitle="更多免费工具和教程">
        <IconButton
          text="去看看"
          bordered
          onClick={() => openExternal(links.settingsKnowledge)}
        />
      </ListItem>
      <ListItem
        title={`关于 ${LINGJI_CONFIG.appName} v${LINGJI_CONFIG.appVersion}`}
        subTitle={`${promo.madeBy} · 基于开源项目 NextChat 修改（MIT 许可，© 2023-2025 NextChat）`}
      >
        <IconButton
          text="开源地址"
          bordered
          onClick={() => openExternal(links.upstream)}
        />
      </ListItem>
    </List>
  );
}
