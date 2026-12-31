/** 更多设置底部弹层：张数、质量、格式、背景、GIF 参数与保真度 */
import { useTranslation } from "react-i18next";
import {
  DEFAULT_FORM,
  OUTPUT_FORMAT_LABELS,
  isMultiSize,
  type GenForm,
} from "../../lib/params";
import type {
  Background,
  FidelityChoice,
  OutputFormat,
  Quality,
} from "../../lib/types";
import { Sheet } from "./Sheet";

const QUALITIES: ReadonlyArray<Quality> = [
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
];
const FORMATS: ReadonlyArray<OutputFormat> = ["png", "jpeg", "webp", "gif"];
const BACKGROUNDS: ReadonlyArray<Background> = [
  "auto",
  "transparent",
  "opaque",
];
const GIF_FRAMES = [16, 24, 32, 48];
const GIF_DURATIONS = [40, 50, 80, 100];

function withCurrent(options: number[], value: string): number[] {
  const parsed = Number(value);
  return options.includes(parsed) || !Number.isFinite(parsed) || parsed <= 0
    ? options
    : [...options, parsed].sort((a, b) => a - b);
}

export function MoreSheet(props: {
  open: boolean;
  form: GenForm;
  editing: boolean;
  hasSketch: boolean;
  inputFidelity: FidelityChoice;
  onInputFidelity: (value: FidelityChoice) => void;
  onPatch: (patch: Partial<GenForm>) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { form } = props;
  const countLocked = isMultiSize(form);
  const formats =
    form.bg === "transparent"
      ? FORMATS.filter((fmt) => fmt !== "jpeg")
      : FORMATS;
  return (
    <Sheet
      open={props.open}
      title={t("h5.moreTitle")}
      onClose={props.onClose}
      action={
        <button
          type="button"
          className="rs-sheet-action"
          onClick={() =>
            props.onPatch({
              n: DEFAULT_FORM.n,
              quality: DEFAULT_FORM.quality,
              bg: DEFAULT_FORM.bg,
              fmt: DEFAULT_FORM.fmt,
              frames: DEFAULT_FORM.frames,
              frameDuration: DEFAULT_FORM.frameDuration,
            })
          }
        >
          {t("h5.reset")}
        </button>
      }
    >
      <div className="rs-more">
        <p className="rs-sheet-label">{t("h5.count")}</p>
        <div
          className="rs-seg rs-seg--4"
          role="group"
          aria-label={t("h5.count")}
          title={countLocked ? t("params.countLocked") : undefined}
        >
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              className={form.n === n && !countLocked ? "on" : ""}
              aria-pressed={form.n === n && !countLocked}
              disabled={countLocked}
              onClick={() => props.onPatch({ n })}
            >
              {n}
            </button>
          ))}
        </div>
        {countLocked && (
          <p className="rs-sheet-hint">{t("params.countLocked")}</p>
        )}

        <p className="rs-sheet-label">{t("h5.quality")}</p>
        <div
          className="rs-seg rs-seg--5"
          role="group"
          aria-label={t("h5.quality")}
        >
          {QUALITIES.map((id) => (
            <button
              key={id}
              type="button"
              className={form.quality === id ? "on" : ""}
              aria-pressed={form.quality === id}
              onClick={() => props.onPatch({ quality: id })}
            >
              {t(`params.qualityLevel.${id}`)}
            </button>
          ))}
        </div>

        <p className="rs-sheet-label">{t("h5.format")}</p>
        <div
          className="rs-seg rs-seg--4"
          role="group"
          aria-label={t("h5.format")}
        >
          {formats.map((fmt) => (
            <button
              key={fmt}
              type="button"
              className={form.fmt === fmt ? "on" : ""}
              aria-pressed={form.fmt === fmt}
              onClick={() => props.onPatch({ fmt })}
            >
              {OUTPUT_FORMAT_LABELS[fmt]}
            </button>
          ))}
        </div>

        <p className="rs-sheet-label">{t("h5.background")}</p>
        <div
          className="rs-seg rs-seg--3"
          role="group"
          aria-label={t("h5.background")}
        >
          {BACKGROUNDS.map((bg) => (
            <button
              key={bg}
              type="button"
              className={form.bg === bg ? "on" : ""}
              aria-pressed={form.bg === bg}
              onClick={() =>
                props.onPatch(
                  bg === "transparent" && form.fmt === "jpeg"
                    ? { bg, fmt: "png" }
                    : { bg },
                )
              }
            >
              {t(`params.backgroundLevel.${bg}`)}
            </button>
          ))}
        </div>

        {form.fmt === "gif" && (
          <div className="rs-more-gif">
            <p className="rs-sheet-label">{t("h5.gifTitle")}</p>
            <p className="rs-sheet-sublabel">{t("h5.gifFrames")}</p>
            <div
              className="rs-seg rs-seg--4"
              role="group"
              aria-label={t("h5.gifFrames")}
            >
              {withCurrent(GIF_FRAMES, form.frames).map((frames) => (
                <button
                  key={frames}
                  type="button"
                  className={form.frames === String(frames) ? "on" : ""}
                  aria-pressed={form.frames === String(frames)}
                  onClick={() => props.onPatch({ frames: String(frames) })}
                >
                  {frames}
                </button>
              ))}
            </div>
            <p className="rs-sheet-sublabel">{t("h5.gifFrameDuration")}</p>
            <div
              className="rs-seg rs-seg--4"
              role="group"
              aria-label={t("h5.gifFrameDuration")}
            >
              {withCurrent(GIF_DURATIONS, form.frameDuration).map((ms) => (
                <button
                  key={ms}
                  type="button"
                  className={form.frameDuration === String(ms) ? "on" : ""}
                  aria-pressed={form.frameDuration === String(ms)}
                  onClick={() => props.onPatch({ frameDuration: String(ms) })}
                >
                  {ms}
                </button>
              ))}
            </div>
            <p className="rs-sheet-hint">{t("h5.gifDurationHint")}</p>
          </div>
        )}

        {props.editing && (
          <>
            <p className="rs-sheet-label">{t("params.keepOriginal")}</p>
            <div
              className="rs-seg rs-seg--3"
              role="group"
              aria-label={t("params.keepOriginal")}
            >
              {(
                [
                  { value: "auto", label: t("common.auto") },
                  { value: "low", label: t("params.fidelityLow") },
                  { value: "high", label: t("params.fidelityHigh") },
                ] as ReadonlyArray<{ value: FidelityChoice; label: string }>
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={props.inputFidelity === option.value ? "on" : ""}
                  aria-pressed={props.inputFidelity === option.value}
                  onClick={() => props.onInputFidelity(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="rs-sheet-hint">{t("params.fidelityHint")}</p>
            {props.hasSketch && (
              <p className="rs-sheet-hint">{t("params.fidelitySketchHint")}</p>
            )}
          </>
        )}

        <button
          type="button"
          className="rs-primary-btn"
          onClick={props.onClose}
        >
          {t("h5.done")}
        </button>
      </div>
    </Sheet>
  );
}
