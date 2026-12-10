import { getLocales } from "expo-localization";
import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import { SOURCE_LANGUAGE, pickSupportedLanguage } from "@shared/i18n";
import { resources } from "./resources";

const deviceLanguageTags = getLocales().map((locale) => locale.languageTag);

void i18next.use(initReactI18next).init({
  resources,
  lng: pickSupportedLanguage(deviceLanguageTags),
  fallbackLng: SOURCE_LANGUAGE,
  defaultNS: "common",
  // React Native renders plain text: there is no HTML to escape.
  interpolation: { escapeValue: false },
});
