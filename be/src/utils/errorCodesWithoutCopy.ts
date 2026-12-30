import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiErrorBody } from "./commonErrors";

// Read by tests only: the apps translate `code`, and a code without copy shows the English `error`.
const LOCALES_DIRECTORY = join(__dirname, "../../../packages/shared/src/i18n/locales");

export const TRANSLATED_LANGUAGES = ["it", "en"] as const;

type TranslationTree = { [key: string]: string | TranslationTree };

function readErrorCopy(language: string): TranslationTree {
  const file = join(LOCALES_DIRECTORY, language, "errors.json");
  return JSON.parse(readFileSync(file, "utf8")) as TranslationTree;
}

function hasCopy(copy: TranslationTree, code: string): boolean {
  let node: string | TranslationTree | undefined = copy;

  for (const segment of code.split(".")) {
    if (node === undefined || typeof node === "string") {
      return false;
    }
    node = node[segment];
  }

  return typeof node === "string";
}

/** The codes of these error bodies, for `errorCodesWithoutCopy`. */
export function codesOf(errors: Readonly<Record<string, ApiErrorBody>>): string[] {
  return Object.values(errors).map((body) => body.code);
}

/** The `codes` that have no copy in `language`. */
export function errorCodesWithoutCopy(codes: readonly string[], language: string): string[] {
  const copy = readErrorCopy(language);
  return codes.filter((code) => !hasCopy(copy, code));
}
