/** Rassam 底部弹层原语：拖柄、标题、关闭按钮、遮罩点击与 Esc 关闭（开合状态由调用方持有） */
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";

export function Sheet(props: {
  open: boolean;
  title: string;
  onClose: () => void;
  /** 标题右侧的操作（如「管理模型」「重置」） */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  useEffect(() => {
    if (!props.open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") props.onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [props.open, props.onClose]);
  if (!props.open) return null;
  return createPortal(
    <div className="rs-sheet-layer">
      <button
        type="button"
        className="rs-sheet-backdrop"
        aria-label={t("common.close")}
        tabIndex={-1}
        onClick={props.onClose}
      />
      <div
        className={"rs-sheet" + (props.className ? " " + props.className : "")}
        role="dialog"
        aria-modal="true"
        aria-label={props.title}
      >
        <div className="rs-sheet-handle" aria-hidden="true" />
        <div className="rs-sheet-head">
          <h2>{props.title}</h2>
          <div className="rs-sheet-head-acts">
            {props.action}
            <button
              type="button"
              className="rs-sheet-close"
              aria-label={t("common.close")}
              onClick={props.onClose}
            >
              <X size={20} strokeWidth={1.9} />
            </button>
          </div>
        </div>
        <div className="rs-sheet-body">{props.children}</div>
      </div>
    </div>,
    document.body,
  );
}
