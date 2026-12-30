# Spec del task e prova prima del codice

Vale per Bug Fix, New Feature/Endpoint e Refactor di entrambi gli stack. QA Only e audit usano solo il file del task e il checkpoint. Dove vanno le prove di ogni stack (repository, progetto QA esterno, scenari API) è nella sezione `## Dove vanno i test` del [contesto progetto](project-context.md), decisa al bootstrap.

## File del task

Ogni task ha un file `local-notes/tasks/<ID>-<slug>.md` (per esempio `FB-4-feedback-email.md`; l'ID è il primo libero nell'indice, un solo ID anche per un task fe+be): spec approvata, schede contratto, checkpoint, evidenze ed esito stanno lì. `local-notes/PLAN.md` è l'indice: una riga per task `ID · titolo · livello · stato · file`. Le sezioni storiche di PLAN.md restano dove sono. Con un run della [board](observability.md) il file del task collega `state.json` e `report.md`; non esiste un altro sistema di stato.

## Percorso

| Livello | Percorso | Cosa cambia |
| --- | --- | --- |
| Quick | Rapido | Proposta e prova in un solo messaggio breve |
| Standard, Deep | Completo | Tutti i passi, file del task obbligatorio |

L'approvazione prima dell'implementazione non si salta: nel rapido basta «procedo?» in coda alla proposta. Se la richiesta contiene già il via esplicito e non ci sono lacune da decidere, il messaggio rapido è informativo e si procede.

**Rapido senza test.** Per un fix circoscritto con esito direttamente osservabile (refuso, colore, etichetta) la verifica può essere un controllo diretto ripetibile: quale schermata aprire e cosa leggere. La proposta dice in una riga modifica, motivo e controllo. Stato asincrono, permessi, contratti API o ordine dei salvataggi richiedono il percorso completo, anche per una sola riga.

## Proposta da approvare

Un unico messaggio in chat, poi salvato nel file del task con le modifiche dell'utente:

1. **Comportamenti** `C1`, `C2`… nella forma «QUANDO <evento o condizione>, il sistema DEVE <risposta osservabile>». Ognuno corrisponde a una verifica.
2. **Invarianti** `I1`, `I2`…, obbligatori per Bug Fix e Refactor: comportamento attuale da preservare e verifica che lo copre (esistente o nuova).
3. **Lacune** `L1`, `L2`…: prima di chiedere l'ok rileggi la proposta e cerca i casi mancanti tra risposte asincrone in ritardo o fuori ordine, errori di rete e retry, doppio click e azioni ripetute, stati vuoto/caricamento/errore, permessi e sessione scaduta, viewport stretti se tocca la UI, più le [dimensioni dello stack](verification-cases.md). Ogni lacuna ha una proposta; decide l'utente. Una lacuna accolta diventa un comportamento collegato (`L1 → C3`).
4. **Architettura**: file, funzioni e hook coinvolti, con un piccolo esempio del codice proposto quando chiarisce la scelta. Cross-stack: schede contratto `K1`… del [passaggio tra stack](handoff.md#scheda-contratto).
5. **Verifiche previste**: per ogni ID tipo e posizione (spec E2E, scenario API, test mirato, browser, controllo diretto) secondo `## Dove vanno i test`; nel rapido senza test solo il controllo e il risultato atteso.

Se due strade sono sensate mostra cosa cambia tra le due e quale sceglieresti in questo progetto, con il motivo. Finché l'utente non decide, `C`, `I` e `L` hanno stato *proposto*; nel file del task registra accanto a ciascuno *approvato* o *scartato*.

## Prova prima del codice

Dopo il via scrivi ed esegui le prove, nei limiti dei permessi dello stack, prima di toccare il codice di produzione:

| Tipo di lavoro | Esito atteso prima del codice |
| --- | --- |
| Bug Fix | La prova fallisce esattamente sul comportamento segnalato |
| New Feature/Endpoint | Le prove falliscono per il motivo giusto (asserzione sul comportamento), non per import, setup, login o selettori |
| Refactor | Baseline verde sul codice attuale |
| Invarianti | Verdi sul codice attuale in ogni caso |

Registra nel file del task, per ogni ID: comando o passi ripetibili, esito, motivo del fallimento. Una prova che fallisce per il motivo sbagliato si corregge prima di procedere. Se la prova non può girare (stack spento, permesso mancante) è Blocked o Not Run col motivo: lo dici e prosegui solo se l'utente lo accetta.

Quando deleghi, l'incarico al developer parte solo dopo la prova rossa (o la baseline verde) e la include: comando, esito e ID coperti.

## Implementazione e stop

Implementa, riesegui le prove nuove e quelle già esistenti dell'area. Se emerge una decisione che cambia un `C`, `I` o `L` approvato fermati, aggiorna il file del task, mostra in chat il delta e chiedi di nuovo l'ok.

## Review in due fasi

1. **Conformità alla spec.** Ogni `C`, `I` e `L` approvato ha la sua verifica Passed (o il controllo diretto concordato); il diff non introduce comportamenti che non sono nella spec.
2. **Qualità.** [Checklist strict](review-checklist.md) e [gate](quality-gates.md) dello stack.

Il verdetto BLOCK/FIX/OK copre entrambe le fasi: un `C` senza evidenza o un comportamento fuori spec è almeno FIX.

## Template

```markdown
# <ID> · <titolo>
Percorso: rapido con prova | rapido senza test | completo · Livello: Quick | Standard | Deep
Tipo: bugfix | feature | refactor · Stack: fe | be | fe+be · Stato: proposta | approvata | in corso | completata | partial

## Contesto
<come funziona oggi; causa del bug se nota>

## Scelta
<strada scelta e perché; alternativa scartata>

## Comportamenti
- C1 QUANDO …, il sistema DEVE …

## Invarianti
- I1 …

## Lacune decise
- L1 <caso> → <decisione dell'utente> (→ C3)

## Architettura
- File: …
- Contratto: K1 (se cross-stack)

## Verifiche
| ID | Dove e comando/passi | Tipo | Prima del codice | Dopo |
| --- | --- | --- | --- | --- |
| C1 | … | E2E / scenario API / browser / diretto | rosso: <motivo> | Passed |

## Note di approvazione
<modifiche chieste dall'utente>

## Checkpoint ed esito
<checkpoint del recupero; a chiusura esito, evidenze principali, limiti aperti>

Misure: orchestratore=<modello>/<effort> · developer=<modello>/<effort> · giri-review=<n> · finding=<n> · block=<n> · checklist=<voci violate, es. 7,17> · pre-commit=<leggero|completo|escala|autoreview>
```

La riga `Misure:` si compila alla chiusura dei task con review, su una sola riga e con queste chiavi: serve a confrontare nel tempo le configurazioni dei subagent. `developer` è `sessione` quando ha implementato l'orchestratore; `giri-review` conta le review del diff fino al verdetto OK, esclusa quella pre-commit; `finding` è il totale dei finding R, `checklist` le voci della checklist citate. Il riepilogo si ottiene con `node .codex/skills/orchestration-core/scripts/task_metrics.mjs local-notes/tasks`.

## Esempio di proposta (percorso completo)

Esempio di forma, non di contenuto: ricava comportamenti e lacune dal codice del task.

> **Percorso: completo**, New Feature Standard: salvataggio di una form di impostazioni.
>
> **Comportamenti**
> - **C1** QUANDO l'utente salva e la richiesta riesce, il sistema DEVE mostrare la conferma e ripristinare lo stato «nessuna modifica».
> - **C2** QUANDO il salvataggio fallisce, il sistema DEVE mantenere i valori inseriti e mostrare l'errore del campo restituito dall'API.
>
> **Invarianti**
> - **I1** Uscire dalla sezione con modifiche non salvate chiede conferma, come oggi.
> - **I2** I ruoli senza permesso di scrittura vedono la form in sola lettura.
>
> **Lacune (decidi tu)**
> - **L1** Doppio clic su Salva durante l'invio? *Proposta: pulsante disabilitato finché la richiesta è in corso, nessun secondo invio.*
> - **L2** Sessione scaduta durante il salvataggio? *Proposta: comportamento globale esistente (redirect al login), senza gestione locale.*
>
> **Architettura**: mutazione con l'hook API proprietario; la form legge solo lo stato di invio e l'errore dell'hook.
>
> **Verifiche previste**: spec E2E dell'area con `page.route` per successo, errore 422 e risposta lenta → C1, C2, L1 (nuove, rosse prima del codice); I1, I2 con la spec esistente.
>
> Stato: C1–C2, I1–I2 e L1–L2 proposti. Approvi?
