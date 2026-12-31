/** 设置首页：连接与模型入口、创作偏好、通用与存储用量（纯展示） */
import { useTranslation } from "react-i18next";
import {
  ChevronRight,
  Clapperboard,
  Database,
  Film,
  KeyRound,
  Layers,
} from "lucide-react";
import { LOCALE_NAMES } from "../../../i18n/resources/locale-names";
import { fmtBytes } from "../../../lib/format";
import { LOCALES, type LocalePref } from "../../../lib/locale";
import { OUTPUT_FORMAT_LABELS } from "../../../lib/params";
import type { ThemePref } from "../../../lib/theme";
import type { OutputFormat } from "../../../lib/types";
import { SettingsHeader } from "./SettingsHeader";

export function SettingsHomeView(props: {
  profileName: string;
  modelName: string;
  defaultOutputFormat: OutputFormat;
  onOutputFormatChange: (fmt: OutputFormat) => void;
  keepDraft: boolean;
  onKeepDraftChange: (keep: boolean) => void;
  theme: ThemePref;
  onThemeChange: (theme: ThemePref) => void;
  locale: LocalePref;
  onLocaleChange: (locale: LocalePref) => void;
  storage: { generations: number; images: number; usageBytes: number | null };
  onOpenApi: () => void;
  onOpenModels: () => void;
  onOpenVideo: () => void;
  onOpenGif: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const { generations, images, usageBytes } = props.storage;
  return (
    <div className="rs-page">
      <SettingsHeader title={t("settings.title")} onBack={props.onBack} />
      <div className="rs-page-body rs-set">
        <p className="rs-set-section">{t("h5.settingsSectionConnection")}</p>
        <div className="rs-set-card">
          <button
            type="button"
            className="rs-set-row"
            onClick={props.onOpenApi}
          >
            <span className="rs-set-ic">
              <KeyRound size={22} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="rs-set-tx">
              <b>{t("settings.apiProfile")}</b>
              <small>{props.profileName || t("settings.defaultProfile")}</small>
            </span>
            <ChevronRight size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="rs-set-row"
            onClick={props.onOpenModels}
          >
            <span className="rs-set-ic">
              <Layers size={22} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="rs-set-tx">
              <b>{t("h5.settingsModels")}</b>
              <small>{props.modelName}</small>
            </span>
            <ChevronRight size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <p className="rs-set-section rs-set-section--gap">
          {t("h5.settingsSectionPrefs")}
        </p>
        <p className="rs-set-label">{t("h5.settingsDefaultFormat")}</p>
        <div
          className="rs-choice rs-choice--4"
          role="group"
          aria-label={t("h5.settingsDefaultFormat")}
        >
          {(
            Object.entries(OUTPUT_FORMAT_LABELS) as Array<
              [OutputFormat, string]
            >
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={props.defaultOutputFormat === id ? "on" : ""}
              aria-pressed={props.defaultOutputFormat === id}
              onClick={() => props.onOutputFormatChange(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="rs-set-toggle">
          <span className="rs-set-toggle-tx">
            <b>{t("h5.settingsKeepDraft")}</b>
            <small>{t("h5.settingsKeepDraftHint")}</small>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={props.keepDraft}
            aria-label={t("h5.settingsKeepDraft")}
            className={"rs-switch" + (props.keepDraft ? " on" : "")}
            onClick={() => props.onKeepDraftChange(!props.keepDraft)}
          >
            <i aria-hidden="true" />
          </button>
        </div>

        <div className="rs-set-hr" aria-hidden="true" />
        <p className="rs-set-section">{t("h5.settingsSectionGeneral")}</p>
        <div className="rs-set-inline">
          <span>{t("settings.appearance")}</span>
          <div
            className="rs-choice rs-choice--3"
            role="group"
            aria-label={t("settings.appearance")}
          >
            {(
              [
                { value: "light", label: t("settings.themeLight") },
                { value: "dark", label: t("settings.themeDark") },
                { value: "system", label: t("common.followSystem") },
              ] as ReadonlyArray<{ value: ThemePref; label: string }>
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                className={props.theme === option.value ? "on" : ""}
                aria-pressed={props.theme === option.value}
                onClick={() => props.onThemeChange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="rs-set-inline">
          <span>{t("settings.language")}</span>
          <div
            className="rs-choice rs-choice--3"
            role="group"
            aria-label={t("settings.language")}
          >
            {LOCALES.map((locale) => (
              <button
                key={locale}
                type="button"
                className={props.locale === locale ? "on" : ""}
                aria-pressed={props.locale === locale}
                onClick={() => props.onLocaleChange(locale)}
              >
                {LOCALE_NAMES[locale]}
              </button>
            ))}
            <button
              type="button"
              className={props.locale === "system" ? "on" : ""}
              aria-pressed={props.locale === "system"}
              onClick={() => props.onLocaleChange("system")}
            >
              {t("common.followSystem")}
            </button>
          </div>
        </div>

        <div className="rs-set-hr" aria-hidden="true" />
        <div className="rs-set-storage">
          <Database size={18} strokeWidth={1.7} aria-hidden="true" />
          <span>
            {t("h5.storageLabel")} ·{" "}
            {t("h5.storageGenerations", { count: generations })}
            {t("h5.storageSeparator")}
            {t("h5.storageImages", { count: images })}
          </span>
          {usageBytes != null && <b>{fmtBytes(usageBytes)}</b>}
        </div>

        <p className="rs-set-section rs-set-section--gap">
          {t("h5.moreFeatures")}
        </p>
        <div className="rs-set-card">
          <button
            type="button"
            className="rs-set-row"
            onClick={props.onOpenVideo}
          >
            <span className="rs-set-ic">
              <Clapperboard size={18} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="rs-set-tx">
              <b>{t("nav.video")}</b>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="rs-set-row"
            onClick={props.onOpenGif}
          >
            <span className="rs-set-ic">
              <Film size={18} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="rs-set-tx">
              <b>{t("nav.gif")}</b>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
