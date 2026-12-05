// Public API of the catalog module. Outside src/modules/catalog import only from here.
export { catalogRouter } from "./routes";
export { hasUnknownCatalogId, UNKNOWN_CATALOG_EXERCISE } from "./services/catalogAccess";
export { applyCatalogI18n, deriveImageUrlEnd } from "./services/catalogI18n";
export type { CatalogI18nMap } from "./services/catalogI18n";
