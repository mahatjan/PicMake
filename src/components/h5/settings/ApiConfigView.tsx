/** API 配置页：配置表单、切换/新增/移除配置、测试连接状态（纯展示） */
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import { errorHint } from "../../../i18n/errors";
import type { ApiProfile, ApiProfilesDraft } from "../../../lib/api-profiles";
import { DEFAULT_BASE_URL } from "../../../lib/url";
import type { ApiErrorKind } from "../../../lib/types";
import { Sheet } from "../Sheet";
import { SettingsHeader } from "./SettingsHeader";

export type TestOutcome =
  | { ok: true; models: number; series: boolean }
  | { ok: false; kind: ApiErrorKind };

export type TestConnectionFn = (
  baseUrl: string,
  apiKey: string,
  appendV1: boolean,
) => Promise<
  { ok: true; models: string[] } | { ok: false; kind: ApiErrorKind }
>;

export function ApiConfigView(props: {
  firstRun: boolean;
  profiles: ApiProfile[];
  activeProfileId: string;
  streamEnabled: boolean;
  onTest: TestConnectionFn;
  onSave: (draft: ApiProfilesDraft, streamEnabled: boolean) => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<ApiProfilesDraft>({
    apiProfiles: props.profiles,
    activeApiProfileId: props.activeProfileId,
  });
  const [stream, setStream] = useState(props.streamEnabled);
  const [showKey, setShowKey] = useState(false);
  const [addedNew, setAddedNew] = useState(false);
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const testId = useRef(0);
  const [tested, setTested] = useState<{
    profileId: string;
    baseUrl: string;
    apiKey: string;
    appendV1: boolean;
    outcome: TestOutcome;
  } | null>(null);

  const activeProfile =
    draft.apiProfiles.find(
      (profile) => profile.id === draft.activeApiProfileId,
    ) ?? draft.apiProfiles[0];
  const { baseUrl, apiKey, appendV1 = true } = activeProfile;
  const outcome =
    tested?.profileId === activeProfile.id &&
    tested.baseUrl === baseUrl &&
    tested.apiKey === apiKey &&
    tested.appendV1 === appendV1
      ? tested.outcome
      : null;

  const patchProfile = (
    patch: Partial<
      Pick<ApiProfile, "name" | "baseUrl" | "apiKey" | "appendV1">
    >,
  ) =>
    setDraft((current) => ({
      ...current,
      apiProfiles: current.apiProfiles.map((profile) =>
        profile.id === current.activeApiProfileId
          ? { ...profile, ...patch }
          : profile,
      ),
    }));

  const runTest = () => {
    setTesting(true);
    setTested(null);
    const snapshot = { profileId: activeProfile.id, baseUrl, apiKey, appendV1 };
    const requestId = ++testId.current;
    void props.onTest(baseUrl, apiKey, appendV1).then((result) => {
      if (requestId !== testId.current) return;
      setTesting(false);
      setTested({
        ...snapshot,
        outcome: result.ok
          ? {
              ok: true,
              models: result.models.length,
              series: result.models.some((model) =>
                model.includes("gpt-image-2.5"),
              ),
            }
          : result,
      });
    });
  };

  const addProfile = () => {
    const profile: ApiProfile = {
      id: crypto.randomUUID(),
      name: t("settings.newProfileName", {
        index: draft.apiProfiles.length + 1,
      }),
      baseUrl: DEFAULT_BASE_URL,
      apiKey: "",
      appendV1: true,
    };
    setDraft((current) => ({
      apiProfiles: [...current.apiProfiles, profile],
      activeApiProfileId: profile.id,
    }));
    setAddedNew(true);
    setShowKey(false);
    setProfilesOpen(false);
  };

  const removeProfile = () => {
    setDraft((current) => {
      if (!removeId || current.apiProfiles.length < 2) return current;
      const removingActive = removeId === current.activeApiProfileId;
      const apiProfiles = current.apiProfiles.filter(
        (profile) => profile.id !== removeId,
      );
      return {
        ...current,
        apiProfiles,
        activeApiProfileId: removingActive
          ? apiProfiles[0].id
          : current.activeApiProfileId,
      };
    });
    setRemoveId(null);
  };

  const keyInvalid = outcome?.ok === false && outcome.kind === "auth";
  const needsKey = !apiKey.trim();
  const testLabel = testing
    ? t("h5.testing")
    : outcome
      ? t("h5.retest")
      : t("settings.test");

  return (
    <div className="rs-page">
      <SettingsHeader
        title={t(
          props.firstRun
            ? "settings.heading"
            : addedNew
              ? "settings.addProfile"
              : "settings.apiProfile",
        )}
        onBack={props.onBack}
      />
      <div className="rs-page-body rs-api">
        {props.firstRun || addedNew ? (
          <p className="rs-api-hint">
            {t(props.firstRun ? "h5.apiFirstHint" : "h5.apiNewHint")}
          </p>
        ) : (
          <div className="rs-api-top">
            <h2>{t("h5.apiService")}</h2>
            <button
              type="button"
              className="rs-api-switch"
              onClick={() => setProfilesOpen(true)}
            >
              <Repeat size={17} strokeWidth={1.8} aria-hidden="true" />
              {t("h5.switchProfile")}
            </button>
          </div>
        )}

        <div className="rs-field-group">
          <label htmlFor="rs-api-name">{t("settings.profileName")}</label>
          <div className="rs-field">
            <input
              id="rs-api-name"
              autoComplete="off"
              placeholder={t("settings.defaultProfile")}
              value={activeProfile.name}
              onChange={(event) => patchProfile({ name: event.target.value })}
            />
          </div>
        </div>

        <div className="rs-field-group">
          <label htmlFor="rs-api-base">{t("settings.baseUrl")}</label>
          <div className="rs-field">
            <input
              id="rs-api-base"
              autoComplete="off"
              inputMode="url"
              value={baseUrl}
              onChange={(event) =>
                patchProfile({ baseUrl: event.target.value })
              }
            />
          </div>
        </div>

        <div className="rs-field-group">
          <label htmlFor="rs-api-key">{t("settings.apiKey")}</label>
          <div
            className={"rs-field rs-field--key" + (keyInvalid ? " bad" : "")}
          >
            <input
              id="rs-api-key"
              autoComplete="off"
              type={showKey ? "text" : "password"}
              placeholder={t("h5.pasteApiKey")}
              aria-invalid={keyInvalid}
              value={apiKey}
              onChange={(event) => patchProfile({ apiKey: event.target.value })}
            />
            <button
              type="button"
              className="rs-field-eye"
              aria-label={showKey ? t("h5.hideKey") : t("h5.showKey")}
              aria-pressed={showKey}
              onClick={() => setShowKey((value) => !value)}
            >
              {showKey ? (
                <Eye size={22} strokeWidth={1.7} aria-hidden="true" />
              ) : (
                <EyeOff size={22} strokeWidth={1.7} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {outcome && !outcome.ok ? (
          <p className="rs-api-warn" role="alert">
            <AlertTriangle size={17} strokeWidth={1.8} aria-hidden="true" />
            {errorHint(outcome.kind, t)}
          </p>
        ) : (
          <p className="rs-api-lockhint">
            <Lock size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>{t("h5.keyHint")}</span>
          </p>
        )}

        <div className="rs-api-toggle">
          <span className="rs-api-toggle-tx">
            <b>{t("settings.appendV1")}</b>
            <small>{t("h5.appendV1Hint")}</small>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={appendV1}
            aria-label={t("settings.appendV1")}
            className={"rs-switch" + (appendV1 ? " on" : "")}
            onClick={() => patchProfile({ appendV1: !appendV1 })}
          >
            <i aria-hidden="true" />
          </button>
        </div>

        <div className="rs-set-hr" aria-hidden="true" />

        <div className="rs-api-toggle">
          <span className="rs-api-toggle-tx">
            <b>{t("h5.streamEnabled")}</b>
            <small>{t("h5.streamHint")}</small>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={stream}
            aria-label={t("h5.streamEnabled")}
            className={"rs-switch" + (stream ? " on" : "")}
            onClick={() => setStream((value) => !value)}
          >
            <i aria-hidden="true" />
          </button>
        </div>
        {outcome?.ok && (
          <div className="rs-api-result" role="status">
            <CheckCircle2 size={24} strokeWidth={1.8} aria-hidden="true" />
            <span>
              {t(
                outcome.series
                  ? "settings.testOkWith"
                  : "settings.testOkWithout",
                { count: outcome.models },
              )}
            </span>
          </div>
        )}
      </div>

      <div className="rs-page-foot rs-page-foot--api">
        <button
          type="button"
          className="rs-st-btn-secondary"
          disabled={testing || needsKey}
          aria-busy={testing}
          onClick={runTest}
        >
          {testing && (
            <Loader2 size={16} className="rs-spin" aria-hidden="true" />
          )}
          {testLabel}
        </button>
        <button
          type="button"
          className="rs-st-btn-primary"
          disabled={testing || (needsKey && (props.firstRun || addedNew))}
          onClick={() => props.onSave(draft, stream)}
        >
          {t("h5.saveEnable")}
        </button>
      </div>

      <Sheet
        open={profilesOpen}
        title={t("h5.switchProfile")}
        onClose={() => setProfilesOpen(false)}
        action={
          <button
            type="button"
            className="rs-sheet-action"
            onClick={addProfile}
          >
            <Plus size={14} aria-hidden="true" />
            {t("settings.addProfile")}
          </button>
        }
      >
        <div className="rs-profile-list">
          {draft.apiProfiles.map((profile) => {
            const selected = profile.id === activeProfile.id;
            return (
              <div
                key={profile.id}
                className={"rs-profile-row" + (selected ? " on" : "")}
              >
                <button
                  type="button"
                  className="rs-profile-main"
                  aria-pressed={selected}
                  onClick={() => {
                    setDraft((current) => ({
                      ...current,
                      activeApiProfileId: profile.id,
                    }));
                    setAddedNew(false);
                    setShowKey(false);
                    setProfilesOpen(false);
                  }}
                >
                  <span className="rs-profile-tx">
                    <b>{profile.name.trim() || t("settings.defaultProfile")}</b>
                    <small>{profile.baseUrl}</small>
                  </span>
                  <span className={"rs-model-check" + (selected ? " on" : "")}>
                    {selected && (
                      <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                    )}
                  </span>
                </button>
                {!selected && (
                  <button
                    type="button"
                    className="rs-profile-edit"
                    aria-label={t("h5.editProfile", {
                      name: profile.name.trim() || t("settings.defaultProfile"),
                    })}
                    onClick={() => {
                      setDraft((current) => ({
                        ...current,
                        activeApiProfileId: profile.id,
                      }));
                      setAddedNew(false);
                      setShowKey(false);
                      setProfilesOpen(false);
                    }}
                  >
                    <Pencil size={17} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                )}
                {!selected && draft.apiProfiles.length > 1 && (
                  <button
                    type="button"
                    className="rs-profile-delete"
                    aria-label={t("h5.removeProfileNamed", {
                      name: profile.name.trim() || t("settings.defaultProfile"),
                    })}
                    onClick={() => setRemoveId(profile.id)}
                  >
                    <Trash2 size={17} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Sheet>

      <Sheet
        open={removeId !== null}
        title={t("h5.removeProfile")}
        onClose={() => setRemoveId(null)}
      >
        <p className="rs-sheet-hint">{t("h5.removeProfileDesc")}</p>
        <div className="rs-sheet-btns">
          <button
            type="button"
            className="rs-secondary-btn"
            onClick={() => setRemoveId(null)}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="rs-primary-btn"
            onClick={removeProfile}
          >
            {t("h5.confirmRemove")}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
