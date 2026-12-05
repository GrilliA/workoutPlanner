// Public API of the clients module. Outside src/features/clients import only from "@features/clients".
export { useClientDetail } from "./api/useClientDetail";
export { ClientFilters } from "./clientFilters";
export { ClientTable } from "./clientTable";
export { ClientTabs } from "./clientTabs";
export {
  CLIENT_FILTER_OPTIONS,
  clientFilterFromSearch,
  filterClients,
  formatClientStatus,
  searchForClientFilter,
} from "./mappers/clientList";
export type { ClientFilter } from "./mappers/clientList";
