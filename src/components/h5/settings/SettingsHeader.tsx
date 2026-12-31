/** 设置子页通用顶栏：返回、居中标题、右侧占位 */
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";

export function SettingsHeader(props: { title: string; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <header className="rs-page-head">
      <button
        type="button"
        className="rs-page-back"
        aria-label={t("h5.back")}
        onClick={props.onBack}
      >
        <ChevronLeft size={23} strokeWidth={1.8} aria-hidden="true" />
      </button>
      <h1>{props.title}</h1>
      <span className="rs-page-spacer" aria-hidden="true" />
    </header>
  );
}
