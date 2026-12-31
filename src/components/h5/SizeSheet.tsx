/** 画面尺寸底部弹层：比例、分辨率、自定义尺寸与多比例生成 */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { ratioLabel } from "../../i18n/labels";
import {
  BASE_LABELS,
  MAX_MULTI_RATIOS,
  customOk,
  isCustomActive,
  multiPatch,
  toggleRatioPatch,
  type GenForm,
  type PresetRatio,
  type RatioId,
} from "../../lib/params";
import { SIZE_LIMITS } from "../../lib/size";
import { Sheet } from "./Sheet";

const SHEET_RATIOS: ReadonlyArray<RatioId> = [
  "1:1",
  "3:4",
  "4:3",
  "9:16",
  "16:9",
  "2:3",
  "3:2",
  "auto",
];

function RatioShape(props: { ratio: PresetRatio }) {
  const [rw, rh] = props.ratio.split(":").map(Number);
  const size = 20;
  const width = rw >= rh ? size : (size * rw) / rh;
  const height = rw >= rh ? (size * rh) / rw : size;
  return (
    <span
      className="rs-ratio-shape"
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export function SizeSheet(props: {
  open: boolean;
  form: GenForm;
  multiDisabled: boolean;
  onPatch: (patch: Partial<GenForm>) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { form } = props;
  const [view, setView] = useState<"main" | "custom" | "multi">("main");
  const [cw, setCw] = useState(form.cw);
  const [ch, setCh] = useState(form.ch);
  useEffect(() => {
    if (props.open) setView("main");
  }, [props.open]);
  const usingCustom = isCustomActive(form);
  const customValid = customOk({ cw, ch });
  const title =
    view === "custom"
      ? t("h5.customSize")
      : view === "multi"
        ? t("h5.multiRatio")
        : t("h5.sizeTitle");

  const ratioGrid = (allowAuto: boolean) => {
    const ratios = allowAuto
      ? SHEET_RATIOS
      : SHEET_RATIOS.filter((id): id is PresetRatio => id !== "auto");
    const full = form.multi && form.ratios.length >= MAX_MULTI_RATIOS;
    return (
      <div
        className="rs-ratio-grid"
        role="group"
        aria-label={t("params.ratio")}
      >
        {ratios.map((id) => {
          const preset = id !== "auto";
          const on = form.multi
            ? preset && form.ratios.includes(id)
            : !usingCustom && form.ratio === id;
          const disabled =
            (form.multi && !preset) ||
            (form.multi && !on && full) ||
            (view === "main" &&
              id === "auto" &&
              props.multiDisabled &&
              form.multi);
          return (
            <button
              key={id}
              type="button"
              className={"rs-ratio-btn" + (on ? " on" : "")}
              aria-pressed={on}
              disabled={disabled}
              onClick={() => {
                if (!preset) {
                  props.onPatch({ ratio: "auto", cw: "", ch: "" });
                  return;
                }
                if (form.multi) {
                  const patch = toggleRatioPatch(form, id);
                  if (patch) props.onPatch(patch);
                } else {
                  props.onPatch({ ratio: id, cw: "", ch: "" });
                }
              }}
            >
              {preset ? (
                <RatioShape ratio={id} />
              ) : (
                <span
                  className="rs-ratio-shape rs-ratio-shape--auto"
                  aria-hidden="true"
                />
              )}
              <span>{ratioLabel(id, t)}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <Sheet open={props.open} title={title} onClose={props.onClose}>
      {view === "main" && (
        <div className="rs-size-main">
          {ratioGrid(true)}
          <p className="rs-sheet-label">{t("h5.resolution")}</p>
          <div
            className="rs-seg rs-seg--3"
            role="group"
            aria-label={t("h5.resolution")}
          >
            {BASE_LABELS.map((base) => {
              const disabled =
                !form.multi && (form.ratio === "auto" || usingCustom);
              return (
                <button
                  key={base.id}
                  type="button"
                  className={form.base === base.id ? "on" : ""}
                  aria-pressed={form.base === base.id}
                  disabled={disabled}
                  onClick={() => props.onPatch({ base: base.id })}
                >
                  {base.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="rs-size-link"
            onClick={() => {
              setCw(form.cw);
              setCh(form.ch);
              setView("custom");
            }}
          >
            <span>{t("h5.customSize")}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <div className="rs-size-row">
            <button
              type="button"
              className="rs-size-row-tx"
              onClick={() => {
                if (form.multi) setView("multi");
                else if (!props.multiDisabled) {
                  props.onPatch(multiPatch(form, true));
                  setView("multi");
                }
              }}
              disabled={props.multiDisabled}
            >
              <span>{t("h5.multiRatio")}</span>
              <small>{t("h5.multiRatioHint", { max: MAX_MULTI_RATIOS })}</small>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={form.multi}
              aria-label={t("h5.multiRatio")}
              className={"rs-switch" + (form.multi ? " on" : "")}
              disabled={props.multiDisabled}
              onClick={() => {
                if (form.multi) {
                  props.onPatch(multiPatch(form, false));
                } else {
                  props.onPatch(multiPatch(form, true));
                  setView("multi");
                }
              }}
            >
              <i aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            className="rs-primary-btn"
            onClick={props.onClose}
          >
            {t("h5.confirm")}
          </button>
        </div>
      )}

      {view === "custom" && (
        <div className="rs-size-main">
          <div className="rs-custom-wh">
            <label>
              <span>{t("h5.customWidth")}</span>
              <input
                type="number"
                inputMode="numeric"
                min={256}
                max={3840}
                step={16}
                placeholder="1024"
                aria-label={t("params.customWidth")}
                aria-invalid={!customValid}
                value={cw}
                onChange={(event) => setCw(event.target.value)}
              />
            </label>
            <i aria-hidden="true">×</i>
            <label>
              <span>{t("h5.customHeight")}</span>
              <input
                type="number"
                inputMode="numeric"
                min={256}
                max={3840}
                step={16}
                placeholder="1360"
                aria-label={t("params.customHeight")}
                aria-invalid={!customValid}
                value={ch}
                onChange={(event) => setCh(event.target.value)}
              />
            </label>
          </div>
          <p className="rs-sheet-hint">
            {t("params.sizeHint", {
              long: SIZE_LIMITS.long,
              short: SIZE_LIMITS.short,
            })}
          </p>
          <button
            type="button"
            className="rs-primary-btn"
            disabled={!customValid}
            onClick={() => {
              props.onPatch({
                ...(form.multi ? multiPatch(form, false) : {}),
                cw,
                ch,
              });
              props.onClose();
            }}
          >
            {t("h5.confirm")}
          </button>
        </div>
      )}

      {view === "multi" && (
        <div className="rs-size-main">
          <p className="rs-sheet-hint rs-sheet-hint--top">
            {t("h5.multiRatioPick")}
          </p>
          {ratioGrid(false)}
          <p className="rs-multi-count" role="status">
            {t("h5.multiRatioCountLabel", {
              count: form.ratios.length,
              max: MAX_MULTI_RATIOS,
            })}
          </p>
          <p className="rs-sheet-hint">{t("h5.multiRatioNote")}</p>
          <div className="rs-sheet-btns">
            <button
              type="button"
              className="rs-secondary-btn"
              onClick={() => {
                props.onPatch(multiPatch(form, false));
                props.onClose();
              }}
            >
              {t("h5.closeMulti")}
            </button>
            <button
              type="button"
              className="rs-primary-btn"
              onClick={props.onClose}
            >
              {t("h5.useMulti")}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
