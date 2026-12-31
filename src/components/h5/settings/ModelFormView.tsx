/** 添加 / 编辑自定义模型页：模型 ID、显示名称、列表预览与删除确认（纯展示） */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Box, Trash2 } from "lucide-react";
import type { CustomModel } from "../../../lib/types";
import { Sheet } from "../Sheet";
import { SettingsHeader } from "./SettingsHeader";

export function ModelFormView(props: {
  mode: "add" | "edit";
  initial: CustomModel;
  /** 已被占用、不能再用的 ID（预设 ID + 其他自定义模型） */
  existingIds: string[];
  onSubmit: (model: CustomModel) => void;
  onDelete?: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [id, setId] = useState(props.initial.id);
  const [name, setName] = useState(props.initial.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const trimmed = id.trim();
  const duplicate = trimmed !== "" && props.existingIds.includes(trimmed);
  const invalid = trimmed === "" || duplicate;
  const label = name.trim() || trimmed;
  const displayForConfirm = name.trim() || trimmed;
  return (
    <div className="rs-page">
      <SettingsHeader
        title={
          props.mode === "add" ? t("settings.addModel") : t("h5.editModel")
        }
        onBack={props.onBack}
      />
      <div className="rs-page-body rs-modelform">
        <p className="rs-models-hint">{t("h5.modelFormHint")}</p>

        <div className="rs-field-group">
          <label htmlFor="rs-model-id">{t("settings.modelId")}</label>
          <div className={"rs-field" + (duplicate ? " bad" : "")}>
            <input
              id="rs-model-id"
              autoComplete="off"
              placeholder={t("settings.modelIdPlaceholder")}
              aria-invalid={duplicate}
              value={id}
              onChange={(event) => setId(event.target.value)}
            />
          </div>
          {duplicate ? (
            <p className="rs-api-warn" role="alert">
              <AlertTriangle size={17} strokeWidth={1.8} aria-hidden="true" />
              {t("h5.duplicateModelId")}
            </p>
          ) : (
            <p className="rs-sheet-hint">{t("h5.modelIdHint")}</p>
          )}
        </div>

        <div className="rs-field-group">
          <label htmlFor="rs-model-name">{t("h5.modelName")}</label>
          <div className="rs-field">
            <input
              id="rs-model-name"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <p className="rs-sheet-hint">{t("h5.modelNameHint")}</p>
        </div>

        <div className="rs-field-group">
          <p className="rs-field-label">{t("h5.modelPreviewLabel")}</p>
          <div className="rs-st-preview">
            <span className="rs-model-ic">
              <Box size={18} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="rs-st-radio-tx">
              <b>{label || t("settings.modelNamePlaceholder")}</b>
              {trimmed && <small>{trimmed}</small>}
            </span>
          </div>
        </div>

        {props.mode === "edit" && props.onDelete && (
          <button
            type="button"
            className="rs-st-delete"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={17} strokeWidth={1.8} aria-hidden="true" />
            {t("h5.deleteModel")}
          </button>
        )}
      </div>

      <div className="rs-page-foot">
        <button
          type="button"
          className="rs-st-btn-primary"
          disabled={invalid}
          onClick={() => props.onSubmit({ id: trimmed, name: name.trim() })}
        >
          {props.mode === "add" ? t("settings.addModel") : t("h5.saveChanges")}
        </button>
      </div>

      <Sheet
        open={confirmDelete}
        title={t("h5.deleteModelTitle")}
        onClose={() => setConfirmDelete(false)}
      >
        <p className="rs-sheet-hint">
          {t("h5.deleteModelDesc", { name: displayForConfirm })}
        </p>
        <div className="rs-sheet-btns">
          <button
            type="button"
            className="rs-secondary-btn"
            onClick={() => setConfirmDelete(false)}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="rs-primary-btn"
            onClick={() => {
              setConfirmDelete(false);
              props.onDelete?.();
            }}
          >
            {t("h5.confirmDelete")}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
