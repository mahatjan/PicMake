/** 模型管理页：默认生图模型（内置 + 自定义）与自定义模型入口（纯展示） */
import { useTranslation } from "react-i18next";
import {
  Box,
  Check,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { MODEL_LABELS } from "../../../lib/models";
import type { CustomModel, ModelId, PresetModelId } from "../../../lib/types";
import { SettingsHeader } from "./SettingsHeader";

const BUILT_INS: ReadonlyArray<{ id: PresetModelId; Icon: typeof Zap }> = [
  { id: "flare", Icon: Zap },
  { id: "sunburst", Icon: Sun },
  { id: "gpt2", Icon: Layers },
  { id: "gpt26", Icon: Sparkles },
];

export function ModelsView(props: {
  customModels: CustomModel[];
  value: ModelId;
  onChange: (model: ModelId) => void;
  onAddModel: () => void;
  onEditModel: (index: number) => void;
  onSave: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const knownCustom = props.customModels.some(
    (model) => model.id === props.value,
  );
  const presetSelected = BUILT_INS.some((model) => model.id === props.value);
  return (
    <div className="rs-page">
      <SettingsHeader title={t("h5.settingsModels")} onBack={props.onBack} />
      <div className="rs-page-body rs-models">
        <h2 className="rs-models-title">{t("settings.defaultModel")}</h2>
        <p className="rs-models-hint">{t("h5.defaultModelHint")}</p>

        <p className="rs-set-section">{t("settings.presetModels")}</p>
        <div
          className="rs-st-radio-list"
          role="radiogroup"
          aria-label={t("settings.presetModels")}
        >
          {BUILT_INS.map(({ id, Icon }) => {
            const on = props.value === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                className={"rs-st-radio-row" + (on ? " on" : "")}
                onClick={() => props.onChange(id)}
              >
                <span className="rs-model-ic">
                  <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="rs-st-radio-name">{MODEL_LABELS[id]}</span>
                <span className={"rs-st-radio" + (on ? " on" : "")}>
                  {on && (
                    <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rs-models-customhead">
          <p className="rs-set-section">{t("settings.customModels")}</p>
          <button
            type="button"
            className="rs-models-add"
            onClick={props.onAddModel}
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            {t("settings.addModel")}
          </button>
        </div>
        {props.customModels.length > 0 && (
          <div
            className="rs-st-radio-list"
            role="radiogroup"
            aria-label={t("settings.customModels")}
          >
            {props.customModels.map((model, index) => {
              const on = props.value === model.id;
              const label = model.name.trim() || model.id;
              return (
                <div
                  key={model.id}
                  className={
                    "rs-st-radio-row rs-st-custom-row" + (on ? " on" : "")
                  }
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className="rs-st-radio-main"
                    onClick={() => props.onChange(model.id)}
                  >
                    <span className="rs-model-ic">
                      <Box size={18} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <span className="rs-st-radio-tx">
                      <b>{label}</b>
                      <small>{model.id}</small>
                    </span>
                    <span className={"rs-st-radio" + (on ? " on" : "")}>
                      {on && (
                        <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="rs-st-edit"
                    aria-label={t("h5.editModel")}
                    onClick={() => props.onEditModel(index)}
                  >
                    <Pencil size={17} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {!presetSelected && !knownCustom && props.value !== "" && (
          <p className="rs-models-hint">{t("params.modelRemoved")}</p>
        )}
        <p className="rs-models-note">{t("h5.customModelsNote")}</p>
      </div>
      <div className="rs-page-foot">
        <button
          type="button"
          className="rs-st-btn-primary"
          onClick={props.onSave}
        >
          {t("h5.saveDefaultModel")}
        </button>
      </div>
    </div>
  );
}
