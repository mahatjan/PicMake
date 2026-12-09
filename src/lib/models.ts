/** 模型目录：内置预设 + 用户自定义；纯函数，不产出界面文案 */
import {
  isPresetModel,
  type CustomModel,
  type ModelId,
  type PresetModelId,
} from "./types";

/** 模型显示名是品牌名，不随语言变化 */
export const MODEL_LABELS: Record<PresetModelId, string> = {
  flare: "Flare",
  sunburst: "Sunburst",
  gpt2: "GPT Image 2",
  gpt26: "GPT Image 2.6",
};

/** 产品默认模型 */
export const DEFAULT_MODEL_ID: PresetModelId = "flare";

/** 显示名：预设用品牌名；自定义用用户填的名字，没填就用 ID；
 *  已经不在列表里的模型（历史记录、自定义被删掉）显示 ID */
export function modelLabel(
  model: ModelId,
  customModels: readonly CustomModel[] = [],
): string {
  if (isPresetModel(model)) return MODEL_LABELS[model];
  const found = customModels.find((item) => item.id === model);
  return found?.name.trim() || model;
}

/** 是否是当前可选的模型：预设，或在自定义列表里 */
export function isKnownModel(
  value: unknown,
  customModels: readonly CustomModel[] = [],
): value is ModelId {
  return (
    typeof value === "string" &&
    (isPresetModel(value) || customModels.some((item) => item.id === value))
  );
}

/** 整理自定义模型列表：丢掉空 ID、与预设同名的条目和重复 ID，名字去首尾空格 */
export function normalizeCustomModels(value: unknown): CustomModel[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const models: CustomModel[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const { id, name } = item as Partial<CustomModel>;
    if (typeof id !== "string") continue;
    const trimmed = id.trim();
    // 预设 id 由内置模型占用，同名条目不生效
    if (!trimmed || isPresetModel(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    models.push({
      id: trimmed,
      name: typeof name === "string" ? name.trim() : "",
    });
  }
  return models;
}

/** 本地偏好中的模型已失效或缺省时沿用产品默认值。 */
export function resolveDefaultModel(
  value: unknown,
  customModels: readonly CustomModel[] = [],
): ModelId {
  return isKnownModel(value, customModels) ? value : DEFAULT_MODEL_ID;
}
