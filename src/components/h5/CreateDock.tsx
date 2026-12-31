/** Rassam 创作区浮层：参考图、描述、模型/尺寸/更多设置 chip 与生成按钮 */
import { useEffect, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  Crop,
  ImagePlus,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import {
  inputName,
  ratioLabel,
  sizeReasonText,
  uploadIssueText,
} from "../../i18n/labels";
import { modelLabel } from "../../lib/models";
import { isCustomActive, isMultiSize, type GenForm } from "../../lib/params";
import { MAX_INPUT_IMAGES } from "../../lib/types";
import type {
  CustomModel,
  FidelityChoice,
  ModelId,
  UploadIssue,
} from "../../lib/types";
import type {
  DisplayGen,
  DisplayInput,
  InpaintBarInfo,
} from "../../lib/view-models";
import { AddRefSheet } from "./AddRefSheet";
import { ModelSheet } from "./ModelSheet";
import { MoreSheet } from "./MoreSheet";
import { SizeSheet } from "./SizeSheet";

export function CreateDock(props: {
  form: GenForm;
  defaultModel: ModelId;
  customModels: CustomModel[];
  customValid: boolean;
  images: DisplayInput[];
  inputFidelity: FidelityChoice;
  reading: boolean;
  uploadIssues: UploadIssue[];
  canReturn: boolean;
  sketchSize: { w: number; h: number } | null;
  inpaint: InpaintBarInfo | null;
  promptRef: RefObject<HTMLTextAreaElement | null>;
  barRef: RefObject<HTMLElement | null>;
  generating: boolean;
  done: DisplayGen | null;
  onPatch: (patch: Partial<GenForm>) => void;
  onGenerate: () => void;
  onCancel: () => void;
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  onPreview: (id: string) => void;
  onOpenSketch: () => void;
  onEditSketch: (id: string) => void;
  onInputFidelity: (value: FidelityChoice) => void;
  onReturn: () => void;
  onAgain: () => void;
  onTweak: () => void;
  onAcceptSize: () => void;
  onManageModels: () => void;
}) {
  const { t } = useTranslation();
  const { form, images, inpaint } = props;
  const [sheet, setSheet] = useState<
    "addRef" | "model" | "size" | "more" | null
  >(null);
  const editing = images.length > 0;
  const atMax = images.length >= MAX_INPUT_IMAGES;
  const usingCustom = isCustomActive(form);
  const draftEmpty = form.prompt.trim() === "" && images.length === 0;
  const showingDone = !!props.done && !props.generating && draftEmpty;
  const promptValue = showingDone ? props.done!.row.prompt : form.prompt;
  const sizeBlocked = !!inpaint?.suggested && !inpaint.accepted;
  const ready = !props.reading && !sizeBlocked && form.prompt.trim().length > 0;
  const ratioText = isMultiSize(form)
    ? t("h5.multiRatioChip", { count: form.ratios.length })
    : usingCustom
      ? `${form.cw}×${form.ch}`
      : ratioLabel(form.ratio, t);

  useEffect(() => {
    const el = props.promptRef.current;
    if (!el || showingDone) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [promptValue, showingDone, props.promptRef]);

  const closeSheet = () => setSheet(null);

  return (
    <>
      <section
        ref={props.barRef}
        className={
          "rs-dock" +
          (editing ? " is-edit" : "") +
          (props.generating ? " is-gen" : "")
        }
        aria-label={t("bar.label")}
      >
        {showingDone && props.done ? (
          <div className="rs-dock-main rs-dock-main--done">
            <button
              type="button"
              className="rs-dock-done-prompt"
              title={t("bar.tweak")}
              onClick={props.onTweak}
            >
              {props.done.row.prompt}
            </button>
          </div>
        ) : (
          <div className="rs-dock-main">
            {props.images.length > 0 && (
              <div className="rs-dock-thumbs">
                {props.images.map((image, index) => (
                  <div className="rs-dock-thumb" key={image.id}>
                    <button
                      type="button"
                      className="rs-dock-thumb-img"
                      aria-label={
                        image.isSketch
                          ? t("input.editSketch", { index: index + 1 })
                          : t("input.preview", { index: index + 1 })
                      }
                      disabled={!image.url}
                      onClick={() =>
                        image.isSketch
                          ? props.onEditSketch(image.id)
                          : props.onPreview(image.id)
                      }
                    >
                      {image.url ? (
                        <img
                          src={image.url}
                          alt={
                            image.isSketch
                              ? t("input.sketchAlt", { index: index + 1 })
                              : inputName(image.naming, t)
                          }
                        />
                      ) : (
                        <span>{t("common.unavailable")}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="rs-dock-thumb-x"
                      aria-label={t("h5.removeRef", { index: index + 1 })}
                      disabled={props.reading}
                      onClick={() => props.onRemove(image.id)}
                    >
                      <X size={13} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="rs-dock-thumb-add"
                  aria-label={t("h5.addRefTitle")}
                  disabled={props.reading || atMax}
                  onClick={() => setSheet("addRef")}
                >
                  <ImagePlus size={20} strokeWidth={1.7} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="rs-dock-clear"
                  disabled={props.reading}
                  onClick={() => {
                    for (const image of props.images) props.onRemove(image.id);
                  }}
                >
                  {t("h5.clearRefs")}
                </button>
              </div>
            )}
            <div className={"rs-dock-input" + (editing ? " is-edit" : "")}>
              {!editing && (
                <button
                  type="button"
                  className="rs-dock-add"
                  aria-label={t("h5.addRefTitle")}
                  disabled={props.reading}
                  onClick={() => setSheet("addRef")}
                >
                  <ImagePlus size={23} strokeWidth={1.7} aria-hidden="true" />
                </button>
              )}
              <textarea
                ref={props.promptRef}
                className="rs-dock-ta"
                aria-label={editing ? t("bar.editLabel") : t("bar.promptLabel")}
                maxLength={32000}
                rows={1}
                value={promptValue}
                placeholder={t("h5.promptPlaceholder")}
                disabled={props.reading}
                onChange={(event) =>
                  props.onPatch({ prompt: event.target.value })
                }
              />
            </div>
          </div>
        )}

        {props.uploadIssues.length > 0 && (
          <p className="rs-dock-msg err" role="alert">
            {props.uploadIssues
              .map((issue) => uploadIssueText(issue, t))
              .join("\n")}
          </p>
        )}
        {inpaint?.suggested && (
          <div className="rs-dock-warn" role="status">
            <span>{t("bar.sizeDiffers")}</span>
            <b>
              {inpaint.tw} × {inpaint.th}
            </b>
            <span className="why">{sizeReasonText(inpaint.reason, t)}</span>
            {inpaint.accepted ? (
              <span className="ok">{t("bar.sizeAccepted")}</span>
            ) : (
              <button type="button" onClick={props.onAcceptSize}>
                {t("bar.acceptSize")}
              </button>
            )}
          </div>
        )}

        <div className="rs-dock-foot">
          <div className="rs-chip-group">
            {props.canReturn && !showingDone && (
              <button
                type="button"
                className="rs-chip rs-chip--return"
                onClick={props.onReturn}
              >
                <RotateCcw size={13} aria-hidden="true" />
                {t("bar.returnToResult")}
              </button>
            )}
            <button
              type="button"
              className="rs-chip rs-chip--model"
              aria-label={t("h5.modelSheetTitle")}
              disabled={showingDone}
              onClick={() => setSheet("model")}
            >
              <Layers size={16} strokeWidth={1.8} aria-hidden="true" />
              <b>
                {showingDone && props.done
                  ? modelLabel(props.done.row.params.model, props.customModels)
                  : modelLabel(form.model, props.customModels)}
              </b>
              <ChevronDown size={12} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="rs-chip"
              aria-label={t("params.ratio")}
              disabled={showingDone}
              onClick={() => setSheet("size")}
            >
              <Crop size={16} strokeWidth={1.8} aria-hidden="true" />
              <b>{ratioText}</b>
            </button>
            <button
              type="button"
              className="rs-chip rs-chip--icon"
              aria-label={t("params.more")}
              disabled={showingDone}
              onClick={() => setSheet("more")}
            >
              <SlidersHorizontal
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>
          </div>
          {props.generating ? (
            <button
              type="button"
              className="rs-dock-btn is-cancel"
              onClick={props.onCancel}
            >
              {t("stage.cancel")}
            </button>
          ) : showingDone ? (
            <button
              type="button"
              className="rs-dock-btn"
              onClick={props.onAgain}
            >
              <Sparkles size={19} strokeWidth={1.8} aria-hidden="true" />
              {t("h5.regenerate")}
            </button>
          ) : (
            <button
              type="button"
              className="rs-dock-btn"
              disabled={!ready}
              onClick={props.onGenerate}
            >
              <Sparkles size={19} strokeWidth={1.8} aria-hidden="true" />
              {t("h5.generate")}
            </button>
          )}
        </div>
      </section>

      <AddRefSheet
        open={sheet === "addRef"}
        reading={props.reading}
        onClose={closeSheet}
        onFiles={props.onFiles}
        onOpenSketch={props.onOpenSketch}
      />
      <ModelSheet
        open={sheet === "model"}
        model={form.model}
        customModels={props.customModels}
        onSelect={(model) => props.onPatch({ model })}
        onManage={() => {
          closeSheet();
          props.onManageModels();
        }}
        onClose={closeSheet}
      />
      <SizeSheet
        open={sheet === "size"}
        form={form}
        multiDisabled={!!inpaint}
        onPatch={props.onPatch}
        onClose={closeSheet}
      />
      <MoreSheet
        open={sheet === "more"}
        form={form}
        editing={editing}
        hasSketch={props.images.some((image) => image.isSketch)}
        inputFidelity={props.inputFidelity}
        onInputFidelity={props.onInputFidelity}
        onPatch={props.onPatch}
        onClose={closeSheet}
      />
    </>
  );
}
