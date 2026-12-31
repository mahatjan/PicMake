/** 设置弹窗：纯展示的受控弹层 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import {
  Button,
  Input,
  Modal,
  ModalBackdrop,
  ModalContainer,
  ModalDialog,
  Spinner,
} from "@heroui/react";
import { LOCALE_NAMES } from "../../i18n/resources/locale-names";
import { errorHint } from "../../i18n/errors";
import { fmtBytes } from "../../lib/format";
import {
  MODEL_LABELS,
  normalizeCustomModels,
  resolveDefaultModel,
} from "../../lib/models";
import {
  OUTPUT_FORMAT_LABELS,
  resolveDefaultOutputFormat,
} from "../../lib/params";
import type { ApiProfile, ApiProfilesDraft } from "../../lib/api-profiles";
import { DEFAULT_BASE_URL } from "../../lib/url";
import { LOCALES, type LocalePref } from "../../lib/locale";
import type { ThemePref } from "../../lib/theme";
import type {
  ApiErrorKind,
  CustomModel,
  ModelId,
  OutputFormat,
} from "../../lib/types";
import { Segmented, Switch } from "../controls";

interface TestResult {
  ok: true;
  models: string[];
}
type TestConn = (
  baseUrl: string,
  apiKey: string,
  appendV1: boolean,
) => Promise<TestResult | { ok: false; kind: ApiErrorKind }>;

/** 连接测试的结果：存数据，文案渲染时按当前语言生成 */
type Outcome =
  | { ok: true; models: number; series: boolean }
  | { ok: false; kind: ApiErrorKind };

/* ── 设置弹窗 ── */
export function SettingsModal(props: {
  open: boolean;
  apiProfiles: ApiProfile[];
  activeApiProfileId: string;
  streamEnabled: boolean;
  defaultModel: ModelId;
  defaultOutputFormat: OutputFormat;
  /** 用户自定义模型（全局一份） */
  customModels: CustomModel[];
  videoApiKey: string;
  /** 本机存储统计：记录数、图片数、已用字节（浏览器不支持估算时为 null） */
  storage: { generations: number; images: number; usageBytes: number | null };
  theme: ThemePref;
  onThemeChange: (theme: ThemePref) => void;
  locale: LocalePref;
  onLocaleChange: (locale: LocalePref) => void;
  /** 提交后是否保留创作条内容 */
  keepDraft: boolean;
  onKeepDraftChange: (keep: boolean) => void;
  onTest: TestConn;
  onSave: (
    draft: ApiProfilesDraft,
    videoApiKey: string,
    streamEnabled: boolean,
    defaultModel: ModelId,
    defaultOutputFormat: OutputFormat,
    customModels: CustomModel[],
  ) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  // 弹窗内编辑整份草稿，切换配置保留编辑，关闭时由父级卸载并丢弃。
  const [draft, setDraft] = useState<ApiProfilesDraft>({
    apiProfiles: props.apiProfiles,
    activeApiProfileId: props.activeApiProfileId,
  });
  const activeProfile = draft.apiProfiles.find(
    (profile) => profile.id === draft.activeApiProfileId,
  )!;
  const { baseUrl, apiKey, appendV1 = true } = activeProfile;
  const patchProfile = (
    patch: Partial<
      Pick<ApiProfile, "name" | "baseUrl" | "apiKey" | "appendV1">
    >,
  ) =>
    setDraft((current) => ({
      ...current,
      apiProfiles: current.apiProfiles.map((profile) =>
        profile.id === current.activeApiProfileId
          ? { ...profile, ...patch }
          : profile,
      ),
    }));
  const [videoApiKey, setVideoApiKey] = useState(props.videoApiKey);
  const [streamEnabled, setStreamEnabled] = useState(props.streamEnabled);
  const [defaultModel, setDefaultModel] = useState(props.defaultModel);
  const [defaultOutputFormat, setDefaultOutputFormat] = useState(
    props.defaultOutputFormat,
  );
  // 自定义模型在弹窗内整份编辑；空 ID 与预设同名的条目在保存时丢弃
  const [models, setModels] = useState<CustomModel[]>(props.customModels);
  const usableModels = normalizeCustomModels(models);
  const patchModel = (index: number, patch: Partial<CustomModel>) =>
    setModels((current) =>
      current.map((model, i) => (i === index ? { ...model, ...patch } : model)),
    );
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState<{
    profileId: string;
    baseUrl: string;
    apiKey: string;
    appendV1: boolean;
    outcome: Outcome;
  } | null>(null);
  // 只展示当前地址、Key 和路径设置的测试结果，忽略编辑后返回的过期结果。
  const outcome =
    tested?.profileId === activeProfile.id &&
    tested.baseUrl === baseUrl &&
    tested.apiKey === apiKey &&
    tested.appendV1 === appendV1
      ? tested.outcome
      : null;

  const { generations, images, usageBytes } = props.storage;
  const storageParts = {
    generations: t("count.generations", { count: generations }),
    images: t("count.images", { count: images }),
  };
  const storageText =
    usageBytes == null
      ? t("settings.storage", storageParts)
      : t("settings.storageUsed", {
          ...storageParts,
          size: fmtBytes(usageBytes),
        });
  const resultText = !outcome
    ? null
    : !outcome.ok
      ? errorHint(outcome.kind, t)
      : t(outcome.series ? "settings.testOkWith" : "settings.testOkWithout", {
          count: outcome.models,
        });

  return (
    <Modal
      isOpen={props.open}
      onOpenChange={(o) => {
        if (!o) props.onClose();
      }}
    >
      <ModalBackdrop>
        <ModalContainer placement="center">
          <ModalDialog aria-label={t("settings.title")} className="pm-modal">
            <Modal.CloseTrigger />
            <h3>{t("settings.heading")}</h3>
            <p className="sub">{t("settings.subtitle")}</p>
            <label htmlFor="s-profile">{t("settings.apiProfile")}</label>
            <div className="pm-settings-profiles">
              <select
                id="s-profile"
                value={draft.activeApiProfileId}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    activeApiProfileId: event.target.value,
                  }))
                }
              >
                {draft.apiProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name.trim() || t("settings.defaultProfile")}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="sm"
                isIconOnly
                aria-label={t("settings.addProfile")}
                onPress={() => {
                  const profile: ApiProfile = {
                    id: crypto.randomUUID(),
                    name: t("settings.newProfileName", {
                      index: draft.apiProfiles.length + 1,
                    }),
                    baseUrl: DEFAULT_BASE_URL,
                    apiKey: "",
                    appendV1: true,
                  };
                  setDraft((current) => ({
                    apiProfiles: [...current.apiProfiles, profile],
                    activeApiProfileId: profile.id,
                  }));
                }}
              >
                <Plus size={16} aria-hidden="true" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                isIconOnly
                isDisabled={draft.apiProfiles.length <= 1}
                aria-label={t("settings.deleteProfile")}
                onPress={() =>
                  setDraft((current) => {
                    if (current.apiProfiles.length <= 1) return current;
                    const apiProfiles = current.apiProfiles.filter(
                      (profile) => profile.id !== current.activeApiProfileId,
                    );
                    return {
                      apiProfiles,
                      activeApiProfileId: apiProfiles[0].id,
                    };
                  })
                }
              >
                <Trash2 size={16} aria-hidden="true" />
              </Button>
            </div>
            <p className="pm-hint">{t("settings.profileHint")}</p>
            <label htmlFor="s-profile-name">{t("settings.profileName")}</label>
            <Input
              id="s-profile-name"
              autoComplete="off"
              placeholder={t("settings.defaultProfile")}
              value={activeProfile.name}
              onChange={(event) => patchProfile({ name: event.target.value })}
            />
            <label htmlFor="s-base">{t("settings.baseUrl")}</label>
            <Input
              id="s-base"
              autoComplete="off"
              value={baseUrl}
              onChange={(e) => patchProfile({ baseUrl: e.target.value })}
            />
            <p className="pm-hint">{t("settings.baseUrlHint")}</p>
            <div className="pm-settings-stream">
              <span>{t("settings.appendV1")}</span>
              <Switch
                checked={appendV1}
                onChange={(value) => patchProfile({ appendV1: value })}
                ariaLabel={t("settings.appendV1")}
              />
            </div>
            <p className="pm-hint">{t("settings.appendV1Hint")}</p>
            <label htmlFor="s-key">{t("settings.apiKey")}</label>
            <Input
              id="s-key"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => patchProfile({ apiKey: e.target.value })}
            />
            {resultText && (
              <p className={"pm-tconn" + (outcome?.ok ? " ok" : "")}>
                {resultText}
              </p>
            )}
            <p className="pm-hint">{t("settings.keyHint")}</p>
            <div className="pm-settings-stream">
              <span>{t("settings.streamEnabled")}</span>
              <Switch
                checked={streamEnabled}
                onChange={setStreamEnabled}
                ariaLabel={t("settings.streamEnabled")}
              />
            </div>
            <p className="pm-hint">{t("settings.streamHint")}</p>
            <label htmlFor="s-default-model">
              {t("settings.defaultModel")}
            </label>
            <select
              id="s-default-model"
              className="pm-settings-select"
              // 默认模型被删掉时回落到产品默认值，下拉与保存后的结果一致
              value={resolveDefaultModel(defaultModel, usableModels)}
              aria-describedby="s-default-model-hint"
              onChange={(event) => setDefaultModel(event.target.value)}
            >
              <optgroup label={t("settings.presetModels")}>
                {Object.entries(MODEL_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </optgroup>
              {usableModels.length > 0 && (
                <optgroup label={t("settings.customModels")}>
                  {usableModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name || model.id}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <p id="s-default-model-hint" className="pm-hint">
              {t("settings.defaultModelHint")}
            </p>
            <label>{t("settings.customModels")}</label>
            {models.map((model, index) => (
              <div className="pm-settings-model" key={index}>
                <Input
                  aria-label={t("settings.modelId")}
                  autoComplete="off"
                  placeholder={t("settings.modelIdPlaceholder")}
                  value={model.id}
                  onChange={(event) =>
                    patchModel(index, { id: event.target.value })
                  }
                />
                <Input
                  aria-label={t("settings.modelName")}
                  autoComplete="off"
                  placeholder={t("settings.modelNamePlaceholder")}
                  value={model.name}
                  onChange={(event) =>
                    patchModel(index, { name: event.target.value })
                  }
                />
                <Button
                  variant="secondary"
                  size="sm"
                  isIconOnly
                  aria-label={t("settings.removeModel")}
                  onPress={() =>
                    setModels((current) =>
                      current.filter((_, i) => i !== index),
                    )
                  }
                >
                  <Trash2 size={16} aria-hidden="true" />
                </Button>
              </div>
            ))}
            <Button
              variant="secondary"
              size="sm"
              className="pm-settings-add-model"
              onPress={() =>
                setModels((current) => [...current, { id: "", name: "" }])
              }
            >
              <Plus size={14} aria-hidden="true" />
              {t("settings.addModel")}
            </Button>
            <p className="pm-hint">{t("settings.customModelsHint")}</p>
            <label htmlFor="s-default-output-format">
              {t("settings.defaultOutputFormat")}
            </label>
            <select
              id="s-default-output-format"
              className="pm-settings-select"
              value={defaultOutputFormat}
              aria-describedby="s-default-output-format-hint"
              onChange={(event) =>
                setDefaultOutputFormat(
                  resolveDefaultOutputFormat(event.target.value),
                )
              }
            >
              {Object.entries(OUTPUT_FORMAT_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <p id="s-default-output-format-hint" className="pm-hint">
              {t("settings.defaultOutputFormatHint")}
            </p>
            <div className="pm-settings-stream">
              <span>{t("settings.keepDraft")}</span>
              <Switch
                checked={props.keepDraft}
                onChange={props.onKeepDraftChange}
                ariaLabel={t("settings.keepDraft")}
              />
            </div>
            <p className="pm-hint">{t("settings.keepDraftHint")}</p>
            <label htmlFor="s-video-key">{t("settings.videoKey")}</label>
            <Input
              id="s-video-key"
              autoComplete="off"
              value={videoApiKey}
              onChange={(e) => setVideoApiKey(e.target.value)}
            />
            <p className="pm-hint">{t("settings.videoKeyHint")}</p>
            {/* 外观与语言即时生效、不随「保存」提交，放在连接配置之后：首次打开先看到要填的地址和 Key */}
            <label>{t("settings.appearance")}</label>
            <Segmented
              full
              ariaLabel={t("settings.appearance")}
              options={[
                { value: "light", label: t("settings.themeLight") },
                { value: "dark", label: t("settings.themeDark") },
                { value: "system", label: t("common.followSystem") },
              ]}
              value={props.theme}
              onChange={props.onThemeChange}
            />
            <label>{t("settings.language")}</label>
            <Segmented<LocalePref>
              full
              ariaLabel={t("settings.language")}
              options={[
                { value: "system", label: t("common.followSystem") },
                ...LOCALES.map((locale) => ({
                  value: locale,
                  label: LOCALE_NAMES[locale],
                })),
              ]}
              value={props.locale}
              onChange={props.onLocaleChange}
            />
            <p className="pm-hint">{storageText}</p>
            <div className="pm-mbtns">
              <Button
                variant="secondary"
                isDisabled={testing}
                onPress={() => {
                  setTesting(true);
                  setTested(null);
                  void props.onTest(baseUrl, apiKey, appendV1).then((r) => {
                    setTesting(false);
                    setTested({
                      profileId: activeProfile.id,
                      baseUrl,
                      apiKey,
                      appendV1,
                      outcome: r.ok
                        ? {
                            ok: true,
                            models: r.models.length,
                            series: r.models.some((m) =>
                              m.includes("gpt-image-2.5"),
                            ),
                          }
                        : r,
                    });
                  });
                }}
              >
                {testing ? <Spinner size="sm" /> : t("settings.test")}
              </Button>
              <Button
                variant="primary"
                onPress={() =>
                  props.onSave(
                    draft,
                    videoApiKey,
                    streamEnabled,
                    resolveDefaultModel(defaultModel, usableModels),
                    defaultOutputFormat,
                    usableModels,
                  )
                }
              >
                {t("common.save")}
              </Button>
            </div>
          </ModalDialog>
        </ModalContainer>
      </ModalBackdrop>
    </Modal>
  );
}
