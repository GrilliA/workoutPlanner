import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import { SOURCE_LANGUAGE, pickSupportedLanguage } from "@shared/i18n";
import { resources } from "./resources";

const language = pickSupportedLanguage(navigator.languages);

void i18next.use(initReactI18next).init({
  resources,
  lng: language,
  fallbackLng: SOURCE_LANGUAGE,
  defaultNS: "common",
  // React already escapes text; escaping here would show "&amp;" in the UI.
  interpolation: { escapeValue: false },
});

document.documentElement.lang = language;
