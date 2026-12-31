/** 设置中心容器：投影设置数据、管理子页导航（设置首页 / API 配置 / 模型管理 / 模型表单）并调用 flows */
import { useEffect, useState } from "react";
import { ApiConfigView } from "../components/h5/settings/ApiConfigView";
import { ModelFormView } from "../components/h5/settings/ModelFormView";
import { ModelsView } from "../components/h5/settings/ModelsView";
import { SettingsHomeView } from "../components/h5/settings/SettingsHome";
import {
  saveModelSettings,
  saveSettings,
  setDefaultOutputFormatPreference,
  setKeepDraftPreference,
  testConnection,
} from "../flows/settings";
import { useTheme } from "../hooks/useTheme";
import { MODEL_LABELS, modelLabel, resolveDefaultModel } from "../lib/models";
import type { CustomModel, ModelId } from "../lib/types";
import { useSettings } from "../store/settings";
import { useWorkspace } from "../store/workspace";
import {
  closeSettings,
  openGif,
  openPlayground,
} from "../store/workspace/actions";

type Page = "home" | "api" | "models" | "modelForm";
type ModelFormState = {
  mode: "add" | "edit";
  index: number | null;
  initial: CustomModel;
};

export function SettingsCenter(props: {
  storage: { generations: number; images: number; usageBytes: number | null };
}) {
  const theme = useTheme();
  const open = useWorkspace((s) => s.view.settingsOpen);
  const apiProfiles = useSettings((s) => s.apiProfiles);
  const activeApiProfileId = useSettings((s) => s.activeApiProfileId);
  const streamEnabled = useSettings((s) => s.streamEnabled);
  const defaultModel = useSettings((s) => s.defaultModel);
  const customModels = useSettings((s) => s.customModels);
  const defaultOutputFormat = useSettings((s) => s.defaultOutputFormat);
  const locale = useSettings((s) => s.locale);
  const setLocale = useSettings((s) => s.setLocale);
  const keepDraft = useSettings((s) => s.keepDraft);

  const [page, setPage] = useState<Page>("home");
  const [firstRun, setFirstRun] = useState(false);
  const [pendingModel, setPendingModel] = useState<ModelId>(defaultModel);
  const [modelForm, setModelForm] = useState<ModelFormState | null>(null);

  useEffect(() => {
    if (!open) return;
    const state = useSettings.getState();
    const active =
      state.apiProfiles.find((p) => p.id === state.activeApiProfileId) ??
      state.apiProfiles[0];
    const missingKey = !active || !active.apiKey.trim();
    setFirstRun(missingKey);
    setModelForm(null);
    setPendingModel(state.defaultModel);
    setPage(missingKey ? "api" : "home");
  }, [open]);

  if (!open) return null;

  const activeProfile =
    apiProfiles.find((profile) => profile.id === activeApiProfileId) ??
    apiProfiles[0];

  const openApi = () => {
    setFirstRun(false);
    setPage("api");
  };
  const openModels = () => {
    setPendingModel(useSettings.getState().defaultModel);
    setPage("models");
  };

  if (page === "home") {
    return (
      <SettingsHomeView
        profileName={activeProfile?.name.trim() ?? ""}
        modelName={modelLabel(defaultModel, customModels)}
        defaultOutputFormat={defaultOutputFormat}
        onOutputFormatChange={setDefaultOutputFormatPreference}
        keepDraft={keepDraft}
        onKeepDraftChange={setKeepDraftPreference}
        theme={theme.pref}
        onThemeChange={theme.setPref}
        locale={locale}
        onLocaleChange={setLocale}
        storage={props.storage}
        onOpenApi={openApi}
        onOpenModels={openModels}
        onOpenVideo={() => {
          closeSettings();
          openPlayground();
        }}
        onOpenGif={() => {
          closeSettings();
          openGif();
        }}
        onBack={closeSettings}
      />
    );
  }

  if (page === "api") {
    return (
      <ApiConfigView
        firstRun={firstRun}
        profiles={apiProfiles}
        activeProfileId={activeApiProfileId}
        streamEnabled={streamEnabled}
        onTest={testConnection}
        onSave={(draft, stream) => {
          const state = useSettings.getState();
          saveSettings(
            draft,
            state.videoApiKey,
            stream,
            state.defaultModel,
            state.defaultOutputFormat,
            state.customModels,
          );
        }}
        onBack={() => {
          if (firstRun) closeSettings();
          else setPage("home");
        }}
      />
    );
  }

  if (page === "models") {
    return (
      <ModelsView
        customModels={customModels}
        value={pendingModel}
        onChange={setPendingModel}
        onAddModel={() => {
          setModelForm({
            mode: "add",
            index: null,
            initial: { id: "", name: "" },
          });
          setPage("modelForm");
        }}
        onEditModel={(index) => {
          const model = customModels[index];
          if (!model) return;
          setModelForm({ mode: "edit", index, initial: { ...model } });
          setPage("modelForm");
        }}
        onSave={() => {
          if (saveModelSettings(pendingModel, customModels)) setPage("home");
        }}
        onBack={() => setPage("home")}
      />
    );
  }

  if (page === "modelForm" && modelForm) {
    const editingIndex = modelForm.mode === "edit" ? modelForm.index : null;
    const existingIds = [
      ...Object.keys(MODEL_LABELS),
      ...customModels
        .filter((_, index) => index !== editingIndex)
        .map((model) => model.id),
    ];
    return (
      <ModelFormView
        key={`${modelForm.mode}-${modelForm.index ?? "new"}-${modelForm.initial.id}`}
        mode={modelForm.mode}
        initial={modelForm.initial}
        existingIds={existingIds}
        onSubmit={(model) => {
          const state = useSettings.getState();
          const next =
            editingIndex == null
              ? [...state.customModels, model]
              : state.customModels.map((item, index) =>
                  index === editingIndex ? model : item,
                );
          const nextDefault = resolveDefaultModel(state.defaultModel, next);
          if (saveModelSettings(nextDefault, next)) {
            setPendingModel(resolveDefaultModel(pendingModel, next));
            setModelForm(null);
            setPage("models");
          }
        }}
        onDelete={
          editingIndex == null
            ? undefined
            : () => {
                const state = useSettings.getState();
                const next = state.customModels.filter(
                  (_, index) => index !== editingIndex,
                );
                const nextDefault = resolveDefaultModel(
                  state.defaultModel,
                  next,
                );
                if (saveModelSettings(nextDefault, next)) {
                  setPendingModel(resolveDefaultModel(pendingModel, next));
                  setModelForm(null);
                  setPage("models");
                }
              }
        }
        onBack={() => setPage("models")}
      />
    );
  }

  return null;
}
