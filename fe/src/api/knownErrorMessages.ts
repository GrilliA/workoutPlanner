// Italian copy for the API `error` strings of the modules that send no `code` yet (programs,
// assignments, catalog and the client lookups of several modules). A translated module answers
// with `{ error, code }` and its copy lives in packages/shared/src/i18n (see i18n.md); this table
// shrinks as the modules move, and it is used only when the interface is in Italian.

const KNOWN_API_ERROR_MESSAGES: Record<string, string> = {
  "name is required": "Inserisci il nome.",
  "Dates overlap another assignment":
    "Le date si sovrappongono a un'altra scheda del cliente: accorciala prima.",
  "Unknown catalog exercise":
    "Un esercizio non è più nel catalogo: ricarica la pagina e sceglilo di nuovo.",
  "Client not found": "Questo cliente non è più collegato a te.",
  "setPrescriptions must have at most 30 sets": "Un esercizio può avere al massimo 30 serie.",
};

/** The Italian copy for an API error string, or null when the string is not known. */
export function translateApiErrorMessage(message: string): string | null {
  return KNOWN_API_ERROR_MESSAGES[message] ?? null;
}
