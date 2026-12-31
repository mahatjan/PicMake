/** 设置存储：仅存 localStorage */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_LOCALE_PREF, type LocalePref } from "../lib/locale";
import { DEFAULT_BASE_URL } from "../lib/url";
import { DEFAULT_THEME, type ThemePref } from "../lib/theme";
import {
  DEFAULT_MODEL_ID,
  normalizeCustomModels,
  resolveDefaultModel,
} from "../lib/models";
import { DEFAULT_FORM, resolveDefaultOutputFormat } from "../lib/params";
import type { CustomModel, ModelId, OutputFormat } from "../lib/types";
import {
  apiProfilesPatch,
  restoreApiProfiles,
  type ApiProfilesDraft,
} from "../lib/api-profiles";

interface SettingsState extends ApiProfilesDraft {
  baseUrl: string;
  apiKey: string;
  appendV1: boolean;
  streamEnabled: boolean;
  /** autodl.art 生视频 Token，与生图 Key 分开 */
  videoApiKey: string;
  /** 旧页面视频记录已尝试导入 */
  videoLegacyImported: boolean;
  theme: ThemePref;
  locale: LocalePref;
  /** 提交任务后保留创作条内容（描述、参考图与参数）；默认不保留，提交后草稿复位 */
  keepDraft: boolean;
  /** 首页画廊不自动显示图片，仅按需预览或下载 */
  galleryNoImageMode: boolean;
  defaultModel: ModelId;
  defaultOutputFormat: OutputFormat;
  /** 用户自定义模型（全局一份，所有 API 配置共用） */
  customModels: CustomModel[];
  saveApiProfiles: (
    draft: ApiProfilesDraft,
    videoApiKey: string,
    streamEnabled: boolean,
    defaultModel?: ModelId,
    defaultOutputFormat?: OutputFormat,
    customModels?: CustomModel[],
  ) => boolean;
  setVideoApiKey: (videoApiKey: string) => void;
  setDefaultOutputFormat: (fmt: OutputFormat) => void;
  markVideoLegacyImported: () => void;
  setTheme: (theme: ThemePref) => void;
  setLocale: (locale: LocalePref) => void;
  setKeepDraft: (keepDraft: boolean) => void;
  setGalleryNoImageMode: (galleryNoImageMode: boolean) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...restoreApiProfiles({ baseUrl: DEFAULT_BASE_URL }),
      streamEnabled: true,
      videoApiKey: "",
      videoLegacyImported: false,
      theme: DEFAULT_THEME,
      locale: DEFAULT_LOCALE_PREF,
      keepDraft: false,
      galleryNoImageMode: false,
      defaultModel: DEFAULT_MODEL_ID,
      defaultOutputFormat: DEFAULT_FORM.fmt,
      customModels: [],
      saveApiProfiles: (
        draft,
        videoApiKey,
        streamEnabled,
        defaultModel = get().defaultModel,
        defaultOutputFormat = get().defaultOutputFormat,
        customModels = get().customModels,
      ) => {
        const patch = apiProfilesPatch(draft);
        if (!patch) return false;
        const models = normalizeCustomModels(customModels);
        set({
          ...patch,
          videoApiKey,
          streamEnabled,
          customModels: models,
          defaultModel: resolveDefaultModel(defaultModel, models),
          defaultOutputFormat: resolveDefaultOutputFormat(defaultOutputFormat),
        });
        return true;
      },
      setVideoApiKey: (videoApiKey) => set({ videoApiKey }),
      setDefaultOutputFormat: (fmt) =>
        set({ defaultOutputFormat: resolveDefaultOutputFormat(fmt) }),
      markVideoLegacyImported: () => set({ videoLegacyImported: true }),
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setKeepDraft: (keepDraft) => set({ keepDraft }),
      setGalleryNoImageMode: (galleryNoImageMode) =>
        set({ galleryNoImageMode }),
    }),
    {
      name: "PicMake-settings",
      merge: (persisted, current) => {
        const saved = persisted as Partial<SettingsState> | undefined;
        const customModels = normalizeCustomModels(saved?.customModels);
        return {
          ...current,
          ...saved,
          ...restoreApiProfiles(saved ?? {}),
          galleryNoImageMode: saved?.galleryNoImageMode === true,
          customModels,
          defaultModel: resolveDefaultModel(saved?.defaultModel, customModels),
          defaultOutputFormat: resolveDefaultOutputFormat(
            saved?.defaultOutputFormat,
          ),
        };
      },
    },
  ),
);
