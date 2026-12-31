/** Rassam 全屏结果预览：暗色页面，返回、标题、收藏、大图、参数、描述与后续动作（纯展示） */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronLeft,
  Clapperboard,
  Copy,
  Download,
  Film,
  Heart,
  ImagePlus,
  MoreHorizontal,
  Paintbrush,
  Pencil,
  RefreshCw,
  RotateCcw,
  Scan,
  Trash2,
} from "lucide-react";
import { ratioOrSize } from "../../i18n/labels";
import { modelLabel } from "../../lib/models";
import {
  BASE_LABELS,
  OUTPUT_FORMAT_LABELS,
  sizeToPreset,
} from "../../lib/params";
import type { CustomModel } from "../../lib/types";
import type { DisplayGen } from "../../lib/view-models";
import { Sheet } from "./Sheet";

export function ResultView(props: {
  display: DisplayGen;
  customModels: CustomModel[];
  canEdit: boolean;
  onBack: () => void;
  onToggleStar: () => void;
  onTweak: () => void;
  onAgain: () => void;
  onDownload: (imageId: string) => void;
  onCopyPrompt: () => void;
  onUseAsRef: (imageId: string) => void;
  onInpaint: (imageId: string) => void;
  onEdit: (imageId: string) => void;
  onToVideo: (imageId: string) => void;
  onToGif: (imageId: string) => void;
  onDelete: () => void;
  onViewMask?: () => void;
  onAdjustInpaint?: () => void;
}) {
  const { t } = useTranslation();
  const { row, images } = props.display;
  const [index, setIndex] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const image = images[Math.min(index, images.length - 1)] ?? images[0];
  const p = row.params;
  const starred = !!row.starred;
  const title = row.prompt.replace(/\s+/g, " ").trim() || t("h5.untitled");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (moreOpen) setMoreOpen(false);
        else props.onBack();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [props.onBack, moreOpen]);

  const sizeSource = p.sizes
    ? { w: image.width, h: image.height }
    : p.size === "auto"
      ? null
      : p.size;
  const ratio = sizeSource ? ratioOrSize(sizeSource) : t("common.auto");
  const preset = sizeSource ? sizeToPreset(sizeSource) : null;
  const resolution = sizeSource
    ? preset
      ? (BASE_LABELS.find((base) => base.id === preset.base)?.label ??
        `${sizeSource.w} × ${sizeSource.h}`)
      : `${sizeSource.w} × ${sizeSource.h}`
    : t("common.auto");
  const parts = [
    modelLabel(p.model, props.customModels),
    ratio,
    resolution,
    OUTPUT_FORMAT_LABELS[p.outputFormat],
  ];

  const act = (fn: () => void) => () => {
    setMoreOpen(false);
    fn();
  };

  return (
    <section className="rs-res" aria-label={t("gallery.label")}>
      <header className="rs-res-head">
        <button
          type="button"
          className="rs-res-icon-btn"
          aria-label={t("h5.resultBack")}
          onClick={props.onBack}
        >
          <ChevronLeft size={26} strokeWidth={1.7} aria-hidden="true" />
        </button>
        <h1 className="rs-res-title" title={title}>
          {title}
        </h1>
        <button
          type="button"
          className="rs-res-icon-btn"
          aria-label={t("h5.moreActions")}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
        >
          <MoreHorizontal size={22} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={"rs-res-icon-btn" + (starred ? " on" : "")}
          aria-label={starred ? t("history.unstar") : t("history.star")}
          aria-pressed={starred}
          onClick={props.onToggleStar}
        >
          <Heart
            size={21}
            strokeWidth={1.7}
            fill={starred ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </header>

      <div className="rs-res-stage">
        {image?.url ? (
          <img src={image.url} alt={row.prompt} />
        ) : (
          <span className="rs-res-missing">{t("common.unavailable")}</span>
        )}
        {images.length > 1 && (
          <div className="rs-res-dots" role="group">
            {images.map((item, i) => (
              <button
                key={item.id}
                type="button"
                className={"rs-res-dot" + (i === index ? " on" : "")}
                aria-label={t("stage.result", { index: i + 1 })}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="rs-res-body">
        <div className="rs-res-meta">
          {parts.map((part, i) => (
            <span key={i} className="rs-res-meta-part">
              {i > 0 && <i aria-hidden="true" />}
              <span>{part}</span>
            </span>
          ))}
        </div>
        <p className="rs-res-prompt">{row.prompt}</p>
      </div>

      <div className="rs-res-acts">
        <button type="button" className="rs-res-tweak" onClick={props.onTweak}>
          <Pencil size={19} strokeWidth={1.9} aria-hidden="true" />
          {t("bar.tweak")}
        </button>
        <button type="button" className="rs-res-again" onClick={props.onAgain}>
          <RefreshCw size={19} strokeWidth={2} aria-hidden="true" />
          {t("h5.regenerate")}
        </button>
      </div>

      <Sheet
        open={moreOpen}
        title={t("h5.moreActions")}
        onClose={() => setMoreOpen(false)}
      >
        <div className="rs-res-menu">
          <button
            type="button"
            className="rs-res-menu-item"
            onClick={act(() => props.onDownload(image.id))}
          >
            <Download size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("stage.download")}</span>
          </button>
          <button
            type="button"
            className="rs-res-menu-item"
            onClick={act(props.onCopyPrompt)}
          >
            <Copy size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("h5.copyPrompt")}</span>
          </button>
          <button
            type="button"
            className="rs-res-menu-item"
            onClick={act(() => props.onUseAsRef(image.id))}
          >
            <ImagePlus size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("bar.useAsRef")}</span>
          </button>
          {props.canEdit && (
            <button
              type="button"
              className="rs-res-menu-item"
              onClick={act(() => props.onEdit(image.id))}
            >
              <Pencil size={19} strokeWidth={1.7} aria-hidden="true" />
              <span>{t("stage.edit")}</span>
            </button>
          )}
          <button
            type="button"
            className="rs-res-menu-item"
            onClick={act(() => props.onInpaint(image.id))}
          >
            <Paintbrush size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("detail.inpaint")}</span>
          </button>
          <button
            type="button"
            className="rs-res-menu-item"
            onClick={act(() => props.onToVideo(image.id))}
          >
            <Clapperboard size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("detail.toVideo")}</span>
          </button>
          <button
            type="button"
            className="rs-res-menu-item"
            onClick={act(() => props.onToGif(image.id))}
          >
            <Film size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("detail.toGif")}</span>
          </button>
          {props.onViewMask && (
            <button
              type="button"
              className="rs-res-menu-item"
              onClick={act(props.onViewMask)}
            >
              <Scan size={19} strokeWidth={1.7} aria-hidden="true" />
              <span>{t("detail.viewMask")}</span>
            </button>
          )}
          {props.onAdjustInpaint && (
            <button
              type="button"
              className="rs-res-menu-item"
              onClick={act(props.onAdjustInpaint)}
            >
              <RotateCcw size={19} strokeWidth={1.7} aria-hidden="true" />
              <span>{t("detail.adjustInpaint")}</span>
            </button>
          )}
          <div className="rs-res-menu-sep" aria-hidden="true" />
          <button
            type="button"
            className="rs-res-menu-item danger"
            onClick={act(props.onDelete)}
          >
            <Trash2 size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("stage.delete")}</span>
          </button>
        </div>
      </Sheet>
    </section>
  );
}
