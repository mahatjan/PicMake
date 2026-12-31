/** Rassam 参考图预览：暗色全屏、缩略图切换、移除与更换（纯展示） */
import { useEffect, useRef, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Repeat, X } from "lucide-react";
import { inputName } from "../../i18n/labels";
import type { DisplayInput } from "../../lib/view-models";

export function RefPreview(props: {
  images: DisplayInput[];
  currentId: string | null;
  editable: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onReplace: (file: File) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!props.currentId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") props.onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [props.currentId, props.onClose]);

  if (!props.currentId) return null;
  const index = props.images.findIndex((image) => image.id === props.currentId);
  const current = index >= 0 ? props.images[index] : null;
  if (!current) return null;

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) props.onReplace(file);
  };

  return createPortal(
    <div
      className="rs-refp"
      role="dialog"
      aria-modal="true"
      aria-label={t("h5.refTitle")}
    >
      <header className="rs-refp-head">
        <button
          type="button"
          className="rs-refp-icon-btn"
          aria-label={t("common.close")}
          onClick={props.onClose}
        >
          <X size={22} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="rs-refp-title">
          <b>{t("h5.refTitle")}</b>
          <span>
            {t("h5.refIndex", {
              index: index + 1,
              total: props.images.length,
            })}
          </span>
        </div>
      </header>

      <div className="rs-refp-stage">
        {current.url ? (
          <img src={current.url} alt={inputName(current.naming, t)} />
        ) : (
          <span className="rs-refp-missing">{t("common.unavailable")}</span>
        )}
      </div>

      {props.images.length > 1 && (
        <div className="rs-refp-thumbs">
          {props.images.map((image, i) => {
            const selected = image.id === props.currentId;
            return (
              <button
                key={image.id}
                type="button"
                className={"rs-refp-thumb" + (selected ? " on" : "")}
                aria-label={t("h5.refThumb", { index: i + 1 })}
                aria-pressed={selected}
                onClick={() => props.onSelect(image.id)}
              >
                {image.url && (
                  <img src={image.url} alt={inputName(image.naming, t)} />
                )}
              </button>
            );
          })}
        </div>
      )}

      {props.editable && (
        <div className="rs-refp-acts">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={pick}
          />
          <button
            type="button"
            className="rs-refp-remove"
            onClick={() => {
              const others = props.images.filter(
                (image) => image.id !== current.id,
              );
              props.onRemove(current.id);
              if (others.length) {
                props.onSelect(others[Math.min(index, others.length - 1)].id);
              } else {
                props.onClose();
              }
            }}
          >
            {t("h5.removeAction")}
          </button>
          <button
            type="button"
            className="rs-refp-replace"
            onClick={() => fileRef.current?.click()}
          >
            <Repeat size={19} strokeWidth={2} aria-hidden="true" />
            {t("h5.replaceAction")}
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
