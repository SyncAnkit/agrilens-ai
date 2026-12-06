import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function Header({ showBack = false, title = "AgriLens AI", onBack }) {
  const navigate = useNavigate();
  const { lang, toggleLang } = useLanguage();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-4 md:px-8 h-14 max-w-md md:max-w-5xl mx-auto bg-surface/95 backdrop-blur-md border-b border-outline-variant/20">
      <div className="flex items-center gap-2">
        {showBack && (
          <button
            onClick={onBack || (() => navigate("/"))}
            className="hover:bg-surface-container p-2 rounded-full transition-colors"
            aria-label="Go back"
          >
            <span className="material-symbols-outlined text-primary">arrow_back</span>
          </button>
        )}
        <span
          className="material-symbols-outlined text-primary"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          eco
        </span>
        <h1 className="font-headline font-bold text-[18px] tracking-tight text-primary">
          {title}
        </h1>
      </div>

      <button
        onClick={toggleLang}
        className="text-primary font-body font-semibold text-xs border border-primary/25 bg-surface-container-low hover:bg-surface-container px-3 py-1.5 rounded-full transition-colors cursor-pointer"
        title="Switch Language"
      >
        <span className={lang === "en" ? "underline font-bold" : "opacity-60"}>EN</span>
        {" | "}
        <span className={lang === "hi" ? "underline font-bold" : "opacity-60"}>हिंदी</span>
      </button>
    </header>
  );
}
