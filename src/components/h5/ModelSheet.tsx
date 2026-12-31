/** 选择模型底部弹层：内置模型 + 自定义模型 + 管理模型入口 */
import { useTranslation } from "react-i18next";
import {
  Box,
  Check,
  Layers,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { MODEL_LABELS, isKnownModel } from "../../lib/models";
import type { CustomModel, ModelId, PresetModelId } from "../../lib/types";
import { Sheet } from "./Sheet";

const BUILT_INS: ReadonlyArray<{
  id: PresetModelId;
  Icon: typeof Zap;
  descKey: "flare" | "sunburst" | "gpt2" | "gpt26";
}> = [
  { id: "flare", Icon: Zap, descKey: "flare" },
  { id: "sunburst", Icon: Sun, descKey: "sunburst" },
  { id: "gpt2", Icon: Layers, descKey: "gpt2" },
  { id: "gpt26", Icon: Sparkles, descKey: "gpt26" },
];

export function ModelSheet(props: {
  open: boolean;
  model: ModelId;
  customModels: CustomModel[];
  onSelect: (model: ModelId) => void;
  onManage: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const known = isKnownModel(props.model, props.customModels);
  return (
    <Sheet
      open={props.open}
      title={t("h5.modelSheetTitle")}
      onClose={props.onClose}
      action={
        <button
          type="button"
          className="rs-sheet-action"
          onClick={props.onManage}
        >
          <SlidersHorizontal size={14} aria-hidden="true" />
          {t("h5.manageModels")}
        </button>
      }
    >
      <div
        className="rs-model-list"
        role="listbox"
        aria-label={t("h5.modelSheetTitle")}
      >
        {BUILT_INS.map(({ id, Icon, descKey }) => {
          const selected = props.model === id;
          return (
            <button
              key={id}
              type="button"
              role="option"
              aria-selected={selected}
              className={"rs-model-row" + (selected ? " on" : "")}
              onClick={() => {
                props.onSelect(id);
                props.onClose();
              }}
            >
              <span className="rs-model-ic">
                <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="rs-model-tx">
                <span className="rs-model-name">{MODEL_LABELS[id]}</span>
                <span className="rs-model-desc">
                  {t(`h5.modelDesc.${descKey}`)}
                </span>
              </span>
              <span className={"rs-model-check" + (selected ? " on" : "")}>
                {selected && (
                  <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                )}
              </span>
            </button>
          );
        })}
        {props.customModels.map((model) => {
          const selected = props.model === model.id;
          const label = model.name.trim() || model.id;
          const desc = label !== model.id ? model.id : "";
          return (
            <button
              key={model.id}
              type="button"
              role="option"
              aria-selected={selected}
              className={"rs-model-row" + (selected ? " on" : "")}
              onClick={() => {
                props.onSelect(model.id);
                props.onClose();
              }}
            >
              <span className="rs-model-ic">
                <Box size={18} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="rs-model-tx">
                <span className="rs-model-name">{label}</span>
                {desc && <span className="rs-model-desc">{desc}</span>}
              </span>
              <span className={"rs-model-check" + (selected ? " on" : "")}>
                {selected && (
                  <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                )}
              </span>
            </button>
          );
        })}
        {!known && (
          <button
            type="button"
            role="option"
            aria-selected
            className="rs-model-row on"
            onClick={props.onClose}
          >
            <span className="rs-model-ic">
              <Box size={18} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="rs-model-tx">
              <span className="rs-model-name">{props.model}</span>
              <span className="rs-model-desc">{t("h5.modelDesc.removed")}</span>
            </span>
            <span className="rs-model-check on">
              <Check size={14} strokeWidth={2.6} aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
    </Sheet>
  );
}
