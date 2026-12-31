/** 设置流程：保存配置、测试连接（调用 API 与 toast 在这里） */
import { toast } from "@heroui/react";
import { testConnection as requestModels } from "../api/client";
import { t } from "../i18n";
import { useSettings } from "../store/settings";
import {
  applyGenerationDefaults,
  closeSettings,
} from "../store/workspace/actions";
import type { ApiProfilesDraft } from "../lib/api-profiles";
import type { CustomModel, ModelId, OutputFormat } from "../lib/types";

/** 保存设置（有 apiKey 即视为已引导，启动弹窗由它决定） */
export function saveSettings(
  draft: ApiProfilesDraft,
  videoApiKey: string,
  streamEnabled: boolean,
  defaultModel: ModelId = useSettings.getState().defaultModel,
  defaultOutputFormat: OutputFormat = useSettings.getState()
    .defaultOutputFormat,
  customModels: CustomModel[] = useSettings.getState().customModels,
) {
  const settings = useSettings.getState();
  if (
    !settings.saveApiProfiles(
      draft,
      videoApiKey,
      streamEnabled,
      defaultModel,
      defaultOutputFormat,
      customModels,
    )
  )
    return;
  applyGenerationDefaults(defaultModel, defaultOutputFormat);
  closeSettings();
  toast(t("toast.settingsSaved"));
}

/** 设置页即时修改默认输出格式：同步更新空白创作条，不关闭设置 */
export function setDefaultOutputFormatPreference(fmt: OutputFormat) {
  useSettings.getState().setDefaultOutputFormat(fmt);
  const s = useSettings.getState();
  applyGenerationDefaults(s.defaultModel, s.defaultOutputFormat);
}

/** 设置页即时修改提交后保留草稿 */
export function setKeepDraftPreference(keepDraft: boolean) {
  useSettings.getState().setKeepDraft(keepDraft);
}

/** 保存默认模型与自定义模型：不关闭设置，供模型管理页使用 */
export function saveModelSettings(
  defaultModel: ModelId,
  customModels: CustomModel[],
): boolean {
  const s = useSettings.getState();
  const ok = s.saveApiProfiles(
    { apiProfiles: s.apiProfiles, activeApiProfileId: s.activeApiProfileId },
    s.videoApiKey,
    s.streamEnabled,
    defaultModel,
    s.defaultOutputFormat,
    customModels,
  );
  if (!ok) return false;
  applyGenerationDefaults(defaultModel, s.defaultOutputFormat);
  toast(t("toast.settingsSaved"));
  return true;
}

export async function testConnection(
  baseUrl: string,
  apiKey: string,
  appendV1 = true,
) {
  const result = await requestModels({ baseUrl, apiKey, appendV1 });
  return result.ok ? result : { ok: false as const, kind: result.error.kind };
}
