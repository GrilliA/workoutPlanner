# Workflow backend

Si applica dopo le [regole comuni](core.md). Qui ci sono solo scelte e permessi propri del backend. Ogni workflow applica [casi di verifica](verification-cases.md), [gate](quality-gates.md) e [report](reporting.md).

| Richiesta | Workflow | Board `--workflow` |
| --- | --- | --- |
| Correggere un errore riproducibile (anche da un error tracker) | [Bug Fix](#bug-fix) | `bugfix` |
| Nuovo endpoint, parametro, campo, job o notifica | [Endpoint/Feature](#endpointfeature) | `new-feature` |
| Semplificare senza cambiare contratto né dati | [Refactor](#refactor) | `refactor` |
| Confrontare documentazione API, codice e client FE | [Audit contratto](#audit-contratto) | `contract-audit` |
| Correggere dati esistenti | [Data fix](#data-fix) | `data-fix` |
| Cambiare lo schema del database del progetto | [Migrazione](#migrazione) | `migration` |

## Livelli

| Livello | Quando |
| --- | --- |
| Quick | Una route o un servizio senza cambio di contratto, ruoli o dati; traduzioni |
| Standard | Cambio di contratto (parametri, risposta, errori), nuovo endpoint interno, job, notifiche, consumer FE da aggiornare |
| Deep | Auth e ruoli; API pubblica o client esterni; migrazioni; pagamenti; input che arrivano a shell, rete o webhook; operazioni bulk |

Il bootstrap adatta gli esempi ai sottosistemi reali del progetto.

## Permessi dello stack

Da decidere nell'intervista del bootstrap e registrare qui con la data. Default proposto:

- **Scrivere test fa parte dell'implementazione**, prova rossa inclusa, secondo le istruzioni del repository.
- **Eseguire test senza stack è consentito** e si ripete senza chiedere.
- **Eseguire scenari contro servizi condivisi richiede un sì** per il task, dopo il [pre-flight](quality-gates.md#loop-di-verifica); il sì copre le ripetizioni degli stessi file nello stesso task.
- Avviare o riavviare lo stack, applicare migrazioni ed eseguire script su un database restano su richiesta esplicita.

## Strumenti e skill locali

- Terminale per lettura, controlli statici e test consentiti; HTTP solo verso lo stack locale già avviato.
- Skill locali del progetto: nessuna.

## Prova prima del codice

Segue la [spec](spec.md#prova-prima-del-codice) con la destinazione in [Dove vanno i test](project-context.md#dove-vanno-i-test). Bug Fix: la prova fallisce sul comportamento segnalato; Endpoint/Feature: fallisce sull'asserzione del contratto (scheda `K`), non su setup o fixture; Refactor: test esistenti verdi prima della modifica.

## Bug Fix

Checkpoint: passi di riproduzione, richiesta e risposta osservate (senza body sensibili), ipotesi aperte.

1. Riproduci con la stessa richiesta, ruolo e dati, o ricostruisci il percorso da log ed error tracker. Senza accesso distingui fatti e ipotesi e continua l'analisi statica.
2. Leggi route, autenticazione, servizi, modelli e job coinvolti; delimita invarianti e consumer (FE, client esterni, worker).
3. Scrivi la [prova rossa](#prova-prima-del-codice) nel test che possiede il comportamento. Poi correggi la causa con la modifica minima: niente errori silenziati, fallback che mascherano dati mancanti o 200 al posto di un errore dichiarato.
4. Ripeti la riproduzione e i casi correlati secondo la [scala](quality-gates.md#loop-di-verifica). Nel report separa «fix implementato» da «riproduzione dal vivo verificata».

## Endpoint/Feature

1. Scrivi o aggiorna la [scheda contratto](handoff.md#scheda-contratto) e falla approvare prima di implementare; con un consumer FE il lavoro è cross-stack.
2. Individua route, servizi, serializzazione e job esistenti da riusare; scegli la visibilità dalla scheda, non dal nome.
3. Implementa nei file concordati: parametri dichiarati, ruoli prima del lookup, serializzazione esplicita, traduzioni, documentazione API.
4. Verifica secondo la scala e confronta l'esito con ogni campo della scheda.

## Refactor

Input: area, obiettivo strutturale, comportamento e contratto da preservare. La scheda del contratto esistente fa da invariante: ogni differenza osservata in risposta, errori, ruoli o side effect è Failed. Niente cambi di schema, dati o job nello stesso diff.

## Audit contratto

Sola lettura. Per l'area richiesta confronta per ogni route: dichiarazione, serializzazione effettiva, risposte reali se lo stack è disponibile, metodo e tipi del client FE. Riporta `route | campo | documentazione | codice | client FE | divergenza | gravità`. Le correzioni scelte dall'utente diventano Endpoint/Feature o Refactor.

## Data fix

Lo script si prepara, l'esecuzione spetta all'utente o a un'autorizzazione esplicita su operazione e target. Preferisci metodi del dominio a SQL diretto, rendi lo script idempotente, con dry run evidente e verifica finale. Mai su produzione dall'agente.

## Migrazione

Sempre Deep, solo sul database del progetto, con scope esplicito su migrazione, ambiente e momento di applicazione. Reversibile quando possibile, default e indici considerati, compatibile con il codice in esecuzione durante il deploy, schema aggiornato con la procedura del repository.
