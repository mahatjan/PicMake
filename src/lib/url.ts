/** API 地址归一化：按配置补全 /v1，并清理尾斜杠。 */

export const DEFAULT_BASE_URL = "https://www.97api.com";

export function normalizeBaseUrl(input: string, appendV1 = true): string {
  const u = (input.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
  if (!appendV1 || /\/v\d+$/.test(u)) return u;
  return u + "/v1";
}

export function apiUrl(baseUrl: string, path: string, appendV1 = true): string {
  return normalizeBaseUrl(baseUrl, appendV1) + path;
}
