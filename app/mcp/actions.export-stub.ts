// LINGJI-WORKBENCH: 静态导出（桌面版）专用的 MCP 占位实现。
// 上游 app/mcp/actions.ts 是 "use server" 的 Server Actions，Next 14 静态导出不支持，
// 会直接报「Server Actions are not supported with static export」导致桌面包打不出来。
// next.config.mjs 只在 BUILD_MODE=export 时用本文件替换 actions.ts；MCP 在桌面版本来就用不了。
import type {
  McpConfigData,
  McpRequestMessage,
  ServerConfig,
  ServerStatusResponse,
} from "./types";

export async function getClientsStatus(): Promise<
  Record<string, ServerStatusResponse>
> {
  return {};
}
export async function getClientTools(_clientId: string) {
  return null;
}
export async function getAvailableClientsCount() {
  return 0;
}
export async function getAllTools() {
  return [] as any[];
}
export async function initializeMcpSystem() {
  return undefined;
}
export async function addMcpServer(_clientId: string, _config: ServerConfig) {
  throw new Error("MCP is not available in the desktop build");
}
export async function pauseMcpServer(_clientId: string) {
  throw new Error("MCP is not available in the desktop build");
}
export async function resumeMcpServer(_clientId: string): Promise<void> {
  throw new Error("MCP is not available in the desktop build");
}
export async function removeMcpServer(_clientId: string) {
  throw new Error("MCP is not available in the desktop build");
}
export async function restartAllClients() {
  throw new Error("MCP is not available in the desktop build");
}
export async function executeMcpAction(
  _clientId: string,
  _request: McpRequestMessage,
): Promise<any> {
  throw new Error("MCP is not available in the desktop build");
}
export async function getMcpConfigFromFile(): Promise<McpConfigData> {
  return { mcpServers: {} } as McpConfigData;
}
export async function isMcpEnabled() {
  return false;
}
