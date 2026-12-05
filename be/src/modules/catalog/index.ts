// Public API of the catalog module. Outside src/modules/catalog import only from here.
export { catalogRouter } from "./routes";
export { applyCatalogI18n, deriveImageUrlEnd } from "./services/catalogI18n";
export type { CatalogI18nMap } from "./services/catalogI18n";
