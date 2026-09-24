/**
 * 全球模型工作台 · 界面组件（LINGJI-WORKBENCH）
 *  - LingjiBoot：启动后按已填 Key 刷新模型列表；没填 Key 弹「一键填 Key」引导
 *  - LingjiSettingsBlock：设置页只留「API Key」一格 + 拿 Key / 充值 / 关于
 *  - LingjiSidebarPromo：侧栏底部小入口（充值灵极币 / 更多免费工具），不弹窗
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
          onClick={() => openExternal(LINGJI_CONFIG.links.recharge)}
        />
      </ListItem>
      <ListItem
        title={`关于 ${LINGJI_CONFIG.appName} v${LINGJI_CONFIG.appVersion}`}
        subTitle="基于开源项目 NextChat 修改（MIT 许可，© 2023-2025 NextChat）"
      >
        <IconButton
          text="开源地址"
          bordered
          onClick={() => openExternal(LINGJI_CONFIG.links.upstream)}
        />
      </ListItem>
    </List>
  );
}

export function LingjiSidebarPromo(props: { narrow?: boolean }) {
  if (!LINGJI_CONFIG.lockProvider || props.narrow) return null;
  const linkStyle: React.CSSProperties = {
    cursor: "pointer",
    color: "var(--primary)",
    textDecoration: "none",
  };
  return (
    <div
      style={{
        fontSize: 12,
        opacity: 0.85,
        padding: "8px 4px 0",
        display: "flex",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <a style={linkStyle} onClick={() => openExternal(LINGJI_CONFIG.links.recharge)}>
        充值灵极币
      </a>
      <a style={linkStyle} onClick={() => openExternal(LINGJI_CONFIG.links.freeTools)}>
        更多免费工具
      </a>
    </div>
  );
}
