import { createContext, useContext, useEffect, useState } from "react";
import {
  defaultLanguage,
  isLanguage,
  languages,
  localeFor,
  translate,
} from "../../shared/i18n.js";

const LanguageContext = createContext(null);
const LANGUAGE_KEY = "artist-alley-hub-language";

// En språkpreferens per användare. Valet i sessionStorage är bara för gästsidan
// och laddningsvyn; efter inloggning är det serverns kontovärde som gäller.
export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = sessionStorage.getItem(LANGUAGE_KEY);
    return isLanguage(saved) ? saved : defaultLanguage;
  });
  function setLanguage(next) {
    if (!isLanguage(next)) return;
    sessionStorage.setItem(LANGUAGE_KEY, next);
    setLanguageState(next);
  }
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const t = (text) => translate(language, text);
  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t, locale: localeFor(language) }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  return useContext(LanguageContext);
}

export function LanguageSelect({ value, onChange, disabled = false }) {
  const { t, language, setLanguage } = useTranslation();
  return (
    <label className="field language-field">
      <span>{language === "sv" ? "Språk / Language" : t("Språk")}</span>
      <select
        value={value ?? language}
        onChange={(e) => (onChange ?? setLanguage)(e.target.value)}
        disabled={disabled}
      >
        {languages.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
