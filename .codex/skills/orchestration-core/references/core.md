# Regole comuni degli orchestratori workoutPlanner

Valgono per [frontend-orchestrator](../../frontend-orchestrator/SKILL.md) e [backend-orchestrator](../../backend-orchestrator/SKILL.md) e per tutti i provider; adapter (Codex o Claude Code) e stack sono nello SKILL.md che ti ha portato qui. Leggi questo file dal percorso `references/` della skill dello stack: i link a `workflows.md`, `quality-gates.md`, `verification-cases.md`, `review-checklist.md`, `roles.md` e `project-context.md` puntano ai file di quello stack. Leggi anche [AGENTS.md](../../../../AGENTS.md), gli AGENTS delle directory coinvolte e il [contesto progetto](project-context.md): è un indice di fonti, non sostituisce il codice attuale. Rispondi nella lingua dell'utente.

## 1. Scegli workflow e livello

Workflow, criteri dei livelli, strumenti e permessi propri dello stack sono in [workflows.md](workflows.md). Scegli il livello dal rischio effettivo e dichiaralo; carica solo ciò che serve:

| Livello | Percorso | Leggi anche |
| --- | --- | --- |
| Quick | Rapido | [Spec](spec.md#percorso) (percorso rapido), sezioni pertinenti dei [quality gate](quality-gates.md) |
| Standard | Completo | [Spec](spec.md), [casi di verifica](verification-cases.md), gate, [ruoli](roles.md) se deleghi |
| Deep | Completo | Come Standard, più consumer, ruoli e ambienti coinvolti e review indipendente |

La complessità scoperta durante il lavoro alza livello e percorso, mai il contrario; non cambiare livello a lavoro fatto per aggirare un gate.

Se la richiesta tocca anche l'altro stack (un endpoint per una schermata, un consumer FE di un contratto che cambia, un campo che il FE deve mostrare) applica il [passaggio tra stack](handoff.md) prima di implementare.

## 2. Principi (valgono ovunque)

- **Esiti onesti.** Ogni criterio è Passed, Failed, Blocked o Not Run ([definizioni](reporting.md#stati)). Un controllo non eseguito, un comando banale (`true`, log vuoti) o controlli statici verdi (lint, typecheck, controlli di sintassi) non rendono Passed un criterio funzionale, di contratto, grafico o di convenzione.
- **Permessi.** Creare o eseguire test automatici (anche temporanei), installare tooling, configurare MCP, avviare o mutare servizi condivisi, creare dati, applicare migrazioni, fare commit/push/deploy richiedono una richiesta esplicita dell'utente, salvo le eccezioni dei [permessi dello stack](workflows.md#permessi-dello-stack). Bootstrap, QA o audit in sola lettura e richieste di implementazione non la implicano: prosegui col lavoro autorizzato e riporta Not Run.
- **Strumenti.** Usa gli strumenti indicati dall'adapter del provider (SKILL.md) e dallo stack, salvo diversa scelta dell'utente; senza lo strumento la verifica corrispondente è Not Run. Non avviare servizi per soddisfare un gate.
- **Scope.** Lavora nel checkout corrente preservando le modifiche locali. Spiega e fai approvare ogni espansione oltre i file concordati (route, hook o helper condivisi, contratti API, ownership dei dati, schema, refactor più ampi).
- **Review.** È indipendente solo se svolta da un'altra istanza agente reale; altrimenti è autoreview e va dichiarata. Standard/Deep senza review indipendente chiudono *partial*. Ogni review, anche l'autoreview di un Quick, procede in [due fasi](spec.md#review-in-due-fasi) (conformità alla spec, poi qualità con la [checklist strict](review-checklist.md)) e chiude con verdetto BLOCK/FIX/OK. Con BLOCK o FIX non si consegna come completato: correggi e ripeti la review, oppure riporta i finding R aperti e lascia decidere l'utente. Quando l'utente corregge una forma che la checklist non copre, proponi una nuova voce con fonte.
- **Tentativi.** Dopo due tentativi falliti dello stesso approccio registra le evidenze e cambia strategia; massimo due retry per lo stesso impedimento, poi escalation ([recupero](recovery.md)).
- **Riuso.** Prima di creare hook, helper, operation, validator o componenti cerca equivalenti e leggine implementazione e consumer. Riusa le skill locali indicate in [workflows.md](workflows.md); le skill personali sono opzionali: verificane la disponibilità.

## 3. Flusso comune

Il dettaglio di proposta, prova e review è in [spec](spec.md); ogni task ha il suo file `local-notes/tasks/<ID>-<slug>.md` e una riga di indice in `local-notes/PLAN.md`.

1. **Comprendi.** Ricava requisiti da richiesta, codice e convenzioni e spiega come funziona oggi. Chiedi solo ciò che cambia il comportamento; se ci sono due strade sensate mostra la differenza e quale sceglieresti.
2. **Proponi e fai approvare.** Comportamenti `C`, invarianti `I`, lacune `L`, architettura e verifiche previste, ricavando i casi da [verification-cases](verification-cases.md). Nel rapido un messaggio breve basta. Dopo l'ok salva la spec nel file del task; quando la aggiorni mostra in chat il delta, non solo il link.
3. **Prova prima del codice.** Rosso per il motivo giusto (bug, feature) o baseline verde (refactor, invarianti), nei limiti dei [permessi dello stack](workflows.md#permessi-dello-stack); nel rapido senza test il controllo diretto concordato.
4. **Implementa per incrementi.** Se più punti condividono la stessa trasformazione, completa e verifica prima una sezione rappresentativa. Una decisione che cambia `C`, `I` o `L` ferma il lavoro fino a una nuova approvazione.
5. **Verifica e rivedi.** Applica i [gate](quality-gates.md) pertinenti e chiudi il loop secondo la [scala dello stack](quality-gates.md#loop-di-verifica): per ogni Failed introdotto dal diff correggi la causa e riparti dal primo gradino fallito, entro il limite dei Tentativi. Poi la review in due fasi. Consegna o committa solo con i criteri Passed oppure con i Failed/Blocked residui dichiarati.
6. **Consegna** con il [resoconto finale](reporting.md#resoconto-finale-per-lutente) e la tabella di conformità. Alla chiusura riduci il file del task a esito, evidenze principali, limiti aperti e riga [`Misure:`](spec.md#template) e aggiorna lo stato nella riga di indice.

QA Only e audit saltano i passi 2–4: derivano i casi, registrano checkpoint e risultati nel file del task e consegnano.

## 4. Coordinamento

Delega solo con gli strumenti che il provider espone in questa sessione (vedi l'adapter nello SKILL.md), con job delimitati e ownership esplicita secondo i [ruoli](roles.md); senza delega svolgi i ruoli in sequenza e dichiara l'autoreview. Non creare chat utente per simulare subagent e non imporre modelli diversi da quelli configurati.

### Contratto di ogni assegnazione

Fornisci: task ID, stack, job delimitato, input e criteri, dipendenze (inclusa la [scheda contratto](handoff.md#scheda-contratto) se esiste), percorsi leggibili e scrivibili, permessi a test/browser/stack/dati, condizione di completamento e checkpoint nel file del task. Per un developer includi gli ID della spec da soddisfare e la prova rossa o la baseline già registrata. Il report di ritorno segue il formato indicato nella definizione del ruolo. Per un developer è una riga per ogni ID della spec assegnato (`ID | esito | evidenza | limite`), seguita da file modificati, scostamenti e criteri non verificati: resta breve, ma non omette ciò che serve alla review o al [recupero](recovery.md). Per reviewer e analyzer esplicita «sola lettura, nessuna modifica».

- Non assegnare modifiche concorrenti sullo stesso file: il filesystem è condiviso e l'ownership non isola. Due writer contemporanei sono ammessi solo nel caso previsto dal [passaggio tra stack](handoff.md#ordine-e-parallelismo).
- Attendi la fine del worker prima della review del suo diff.
- Verifica direttamente la conclusione principale di ogni report prima di usarla per altre decisioni.
- Reviewer e Failure Analyzer non modificano il diff: l'orchestratore registra le loro conclusioni dopo averle verificate.
- Usa gli ID delle istanze reali; due etichette per lo stesso agente non fanno una review indipendente.

Per run Standard/Deep con delega puoi usare la [board locale](observability.md); per lavori sequenziali o Quick basta il file del task. Un lavoro su entrambi gli stack usa un solo run e un solo file del task.

## 5. Fallimenti

Al primo errore che impedisce un incarico avvisa subito in chat (agente/task, stato, evidenza, lavoro parziale, impatto, prossimo passo), salva il checkpoint nel file del task, sospendi solo le attività dipendenti e continua quelle indipendenti autorizzate. Ripresa, arresto e riassegnazione seguono il [protocollo di recupero](recovery.md).
