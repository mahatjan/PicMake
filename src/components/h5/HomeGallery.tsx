/** Rassam 首页双列瀑布流：历史作品与进行中任务；纯展示 */
import { useTranslation } from "react-i18next";
import { AlertTriangle, Heart, ImageOff, RotateCw, X } from "lucide-react";
import type { HistoryRow } from "../../db/schema";
import { errorTitle } from "../../i18n/errors";
import { fmtTime } from "../../i18n/format";
import type { GalleryTask } from "../Gallery";

function Ring(props: { percent: number | null }) {
  const radius = 20;
  const length = 2 * Math.PI * radius;
  const percent = props.percent;
  return (
    <svg
      className={"rs-ring" + (percent === null ? " is-spin" : "")}
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <circle className="rs-ring-track" cx="24" cy="24" r={radius} />
      <circle
        className="rs-ring-val"
        cx="24"
        cy="24"
        r={radius}
        strokeDasharray={
          percent === null
            ? `${length * 0.28} ${length}`
            : `${(length * percent) / 100} ${length}`
        }
      />
    </svg>
  );
}

export function HomeGallery(props: {
  rows: HistoryRow[];
  urlOf: (imageId: string) => string | undefined;
  tasks: GalleryTask[];
  noImageMode: boolean;
  onNoImageModeChange: (enabled: boolean) => void;
  onOpen: (id: string) => void;
  onToggleStar: (id: string) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const empty = props.rows.length === 0 && props.tasks.length === 0;
  return (
    <main className="rs-gal" aria-label={t("gallery.label")}>
      <header className="rs-gal-head">
        <div className="rs-gal-heading">
          <h1>{t("gallery.title")}</h1>
          <span>
            {t("gallery.count", {
              count: props.rows.length + props.tasks.length,
            })}
          </span>
        </div>
        <button
          type="button"
          className="rs-gal-mode"
          aria-pressed={props.noImageMode}
          title={t("gallery.noImageModeHint")}
          onClick={() => props.onNoImageModeChange(!props.noImageMode)}
        >
          <ImageOff size={17} aria-hidden="true" />
          {t("gallery.noImageMode")}
        </button>
      </header>
      {empty ? (
        <div className="rs-gal-empty">
          <p>{t("h5.emptyTitle")}</p>
          <span>{t("h5.emptyHint")}</span>
        </div>
      ) : (
        <div className="rs-gal-grid">
          {props.tasks.map((task) => {
            const slots = task.slots;
            const percent =
              slots && slots.length > 0
                ? Math.round(
                    (slots.filter((slot) => slot.status === "done").length /
                      slots.length) *
                      100,
                  )
                : null;
            const status = task.failure
              ? t("gallery.failed")
              : task.saving
                ? t("gallery.saving")
                : slots
                  ? t("bar.genProgress", {
                      done: slots.filter((slot) => slot.status === "done")
                        .length,
                      total: slots.length,
                    })
                  : t("stage.generating");
            return (
              <article
                key={task.id}
                className={
                  "rs-card rs-card--task" + (task.failure ? " is-failed" : "")
                }
                role="status"
                aria-label={
                  task.failure
                    ? t("gallery.failedCard")
                    : t("gallery.generatingCard")
                }
              >
                <div className="rs-card-cover rs-card-cover--gen">
                  {task.failure ? (
                    <span className="rs-gen-fail">
                      <AlertTriangle size={22} aria-hidden="true" />
                      <span>{errorTitle(task.failure, t)}</span>
                    </span>
                  ) : task.partialUrl ? (
                    <>
                      <img
                        src={task.partialUrl}
                        alt=""
                        className="rs-gen-img"
                        decoding="async"
                      />
                      <span className="rs-gen-badge">
                        <Ring percent={percent} />
                      </span>
                    </>
                  ) : (
                    <div className="rs-gen-center">
                      <span className="rs-ring-wrap">
                        <Ring percent={percent} />
                        {percent !== null && <b>{percent}%</b>}
                      </span>
                      <p className="rs-gen-prompt">{task.prompt}</p>
                    </div>
                  )}
                </div>
                <div className="rs-card-foot">
                  <span className="rs-card-title">{status}</span>
                  {task.failure ? (
                    <span className="rs-task-acts">
                      <button
                        type="button"
                        className="rs-task-retry"
                        aria-label={t("gallery.retryTask", {
                          prompt: task.prompt,
                        })}
                        onClick={() => props.onRetry(task.id)}
                      >
                        <RotateCw size={13} aria-hidden="true" />
                        {t("gallery.retry")}
                      </button>
                      <button
                        type="button"
                        className="rs-icon-btn sm"
                        aria-label={t("gallery.dismissTask", {
                          prompt: task.prompt,
                        })}
                        onClick={() => props.onDismiss(task.id)}
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </span>
                  ) : (
                    !task.saving && (
                      <button
                        type="button"
                        className="rs-icon-btn sm"
                        aria-label={t("gallery.cancelTask", {
                          prompt: task.prompt,
                        })}
                        onClick={() => props.onCancel(task.id)}
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    )
                  )}
                </div>
              </article>
            );
          })}
          {props.rows.map((row) => {
            const url = props.noImageMode
              ? undefined
              : props.urlOf(row.imageIds[0]);
            const starred = !!row.starred;
            return (
              <article key={row.id} className="rs-card">
                <button
                  type="button"
                  className="rs-card-cover"
                  aria-label={t("gallery.previewRecord", {
                    prompt: row.prompt,
                  })}
                  onClick={() => props.onOpen(row.id)}
                >
                  {url ? (
                    <img
                      src={url}
                      alt={row.prompt}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="rs-ph" aria-hidden="true" />
                  )}
                </button>
                <div className="rs-card-info">
                  <button
                    type="button"
                    className="rs-card-title rs-card-title-btn"
                    title={row.prompt}
                    onClick={() => props.onOpen(row.id)}
                  >
                    {row.prompt}
                  </button>
                  <span className="rs-card-meta">
                    {t("history.rowMeta", {
                      time: fmtTime(row.createdAt, i18n),
                      images: t("count.images", { count: row.imageIds.length }),
                    })}
                  </span>
                  <button
                    type="button"
                    className={"rs-heart" + (starred ? " on" : "")}
                    aria-label={
                      starred ? t("history.unstar") : t("history.star")
                    }
                    aria-pressed={starred}
                    onClick={() => props.onToggleStar(row.id)}
                  >
                    <Heart
                      size={17}
                      strokeWidth={1.7}
                      fill={starred ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
