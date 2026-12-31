/** Rassam 首页顶栏：品牌标志、历史入口、设置菜单 */
import { useTranslation } from "react-i18next";
import { History, Menu } from "lucide-react";

export function HomeHeader(props: {
  onHistory: () => void;
  onSettings: () => void;
}) {
  const { t } = useTranslation();
  return (
    <header className="rs-nav">
      <div className="rs-brand">
        <svg
          className="rs-logo"
          viewBox="0 0 34 34"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2.83333 30.8333V2.83334H17.1333C24.0333 2.83334 27.8333 6.43334 27.8333 12.1333C27.8333 16.4333 25.5333 19.2333 21.8333 20.4333L29.8333 30.8333H20.3333L13.7333 21.6333H10.9333V30.8333H2.83333ZM15.3333 5.33334C14.5333 10.0333 13.2333 11.3333 8.43333 12.2333C13.2333 13.1333 14.5333 14.4333 15.3333 19.1333C16.2333 14.4333 17.5333 13.1333 22.2333 12.2333C17.5333 11.3333 16.2333 10.0333 15.3333 5.33334Z"
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
          />
        </svg>
        <span className="rs-brand-name">Rassam</span>
      </div>
      <div className="rs-nav-acts">
        <button
          type="button"
          className="rs-icon-btn"
          aria-label={t("nav.history")}
          onClick={props.onHistory}
        >
          <History size={23} strokeWidth={1.7} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="rs-icon-btn"
          aria-label={t("nav.settings")}
          onClick={props.onSettings}
        >
          <Menu size={23} strokeWidth={1.9} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
