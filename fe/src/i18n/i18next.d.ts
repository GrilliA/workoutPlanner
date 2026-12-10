import "i18next";
import type { resources } from "./resources";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    // Italian is the source: a key missing there is a type error.
    resources: (typeof resources)["it"];
  }
}
