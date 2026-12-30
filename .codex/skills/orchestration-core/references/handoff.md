# Passaggio tra stack e scheda contratto

Si applica quando un lavoro richiede modifiche o verifiche sia nel frontend sia nel backend, oppure quando un lato consuma un contratto che l'altro sta cambiando. Il contratto tra i due lati è la [scheda](#scheda-contratto): nessuno dei due deduce la forma dell'API leggendo l'implementazione dell'altro durante il lavoro.

## Chi guida

- Guida l'orchestratore dello stack da cui nasce il requisito: schermata, flusso o componente → frontend; endpoint, worker, dato, mail o integrazione → backend. Una schermata che richiede un contratto nuovo o modificato resta guidata dal frontend: la scheda `K` la scrive comunque il backend (be-contract-analyst). Guida il backend solo se non c'è una schermata o un flusso che origina il requisito. Il livello del task è il più alto tra quelli dei due stack.
- Un solo orchestratore, un solo run della [board](observability.md) e un solo file del task. L'altro stack entra come incarichi ai suoi ruoli (`fe-*` o `be-*`) con le sue regole: chi guida legge `workflows.md`, `quality-gates.md` e `review-checklist.md` dell'altra skill per gli incarichi che le assegna. Non avviare un secondo orchestratore.
- Ogni incarico ha lo stack dichiarato (`--stack fe|be` sulla board, ID `FE-1`, `BE-1`… dentro il file del task); il file del task ha un solo ID.

## Ordine e parallelismo

1. **Contratto.** Il backend (be-contract-analyst o l'orchestratore) scrive la scheda Kn. Per un contratto esistente la ricava dal codice; per uno nuovo o modificato la propone e l'utente la approva prima dell'implementazione. Stato: `bozza` → `congelata`.
2. **Backend.** Implementa e verifica contro la scheda congelata, secondo la scala BE.
3. **Frontend.** Aggiorna metodo e tipi del client API, hook e UI contro la stessa scheda, secondo la scala FE.

Con la scheda congelata i passi 2 e 3 possono procedere in parallelo: al massimo due writer, uno per stack, con percorsi dichiarati e disgiunti (la board rifiuta l'overlap). Finché il task BE non è Passed, le verifiche FE end-to-end (browser, QA esterno) sul nuovo contratto restano Blocked; quelle statiche no.

## Scheda contratto

Nel file del task, una scheda per endpoint o messaggio, con ID stabili (K1, K2…; `C` indica i comportamenti della [spec](spec.md)):

```markdown
### Contratto K1 — POST /api/<risorsa> — congelata

| Campo | Valore | Fonte |
| --- | --- | --- |
| Montaggio e visibilità | pubblico / `hidden: true` / `internal/<caller>` | file:riga |
| Autenticazione e ruoli | ruoli ammessi e negati, sessioni speciali (impersonation, deleghe) se esistono | file:riga |
| Parametri | nome, tipo, obbligatorio, valori ammessi, default, vuoto | file:riga |
| Risposta OK | stato, entity e campi esposti, forma della lista vuota | file:riga |
| Errori | stato → forma del body (`message`, errori di campo) | file:riga |
| Semantica | sincrono / job (classe, coda) / quando lo stato è finale; idempotenza | file:riga |
| Side effect | mail, audit, servizi esterni, dati in altri database | file:riga |
| Consumer | metodo del client API FE e tipi, hook e schermate; client esterni noti | file:riga |
| Evidenze | test o scenari API, documentazione API generata, controlli eseguiti; ciò che è fuori perimetro come Not Run col motivo | comando ed esito |
```

- Ogni valore ha una fonte (file:riga, comando) oppure è marcato **ipotesi**. Non dedurre forma o permessi dal nome di route, helper o campo.
- Il path si ricava dalla definizione effettiva delle route (prefissi, mount, namespace che la racchiudono davvero), mai dal nome del file o della classe.
- Una modifica dopo il congelamento riapre la scheda (stato `modificata`, delta esplicito), invalida le verifiche dei task che la usano e si comunica in chat a entrambi i lati.
- I finding di review citano l'ID e il campo della scheda (es. «K1/Errori»).
- La scheda è uno strumento del task, non documentazione: documentazione API e codice restano le fonti del comportamento finito. A chiusura si riduce all'esito come il resto del file del task.

## Divergenze

In analisi e audit ogni divergenza è una riga `campo | server | documentazione API | client FE | gravità`; una colonna fuori perimetro vale `Not Run`. Gravità: **BLOCK** se rompe un client esterno, un controllo di ruolo o un contratto pubblico; **FIX** se i due lati si contraddicono o la scheda non è rispettata; **Nota** per rischi di deriva senza contraddizione attuale (valori duplicati, vincoli solo UI).

## Review per lato

- **be-reviewer:** codice server contro la scheda (parametri dichiarati, ruoli, errori, serializzazione, documentazione API) e scenari API dichiarati.
- **fe-reviewer:** tipi e metodo del client API e consumer contro la scheda: nessun campo letto che la risposta non espone, errori gestiti secondo le linee guida del progetto, stati vuoto/errore distinti.
- Una divergenza tra scheda e uno dei lati è FIX; diventa BLOCK se rompe un client esterno, un controllo di ruolo o un contratto pubblico.
