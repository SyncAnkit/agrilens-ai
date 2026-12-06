import { useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { lang } = useLanguage();

  const tabs = [
    { icon: "home", label: lang === "hi" ? "होम" : "Home", path: "/" },
    { icon: "history", label: lang === "hi" ? "इतिहास" : "History", path: "/history" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center px-6 pb-4 pt-2 max-w-md md:max-w-xs md:rounded-full md:bottom-6 md:border md:shadow-lg md:pb-2 mx-auto bg-surface/90 backdrop-blur-md border-t border-outline-variant/20 rounded-t-2xl">
      {tabs.map((tab) => {
        const isActive = pathname === tab.path;
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all cursor-pointer ${
              isActive
                ? "bg-primary-container text-white shadow-sm"
                : "text-primary-container/75 hover:bg-surface-container"
            }`}
          >
            <span
              className="material-symbols-outlined text-[20px]"
              style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
            >
              {tab.icon}
            </span>
            <span className="text-xs font-semibold">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
