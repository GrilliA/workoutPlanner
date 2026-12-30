# Report

Consegna concisa nella lingua dell'utente, con file cliccabili. Non esporre segreti, sessioni, header auth o dati personali nelle evidenze.

## Resoconto finale per l'utente

Alla fine di ogni lavoro scrivi in chat un resoconto autonomo e in linguaggio semplice, comprensibile senza aprire il file del task né rileggere gli aggiornamenti precedenti. Usa nomi tecnici, comandi e file solo quando aiutano a capire o verificare. Proporzionato al lavoro, copre:

- **Cosa è stato fatto:** modifiche ed effetto concreto; per analisi o QA Only, cosa è stato esaminato e i rilievi emersi.
- **Flusso verificato:** percorso utente esercitato e risultato osservato, inclusi i casi limite significativi (es. apri menu → scegli protocollo → esci con Tab → focus sul campo indirizzo). Se il flusso è stato solo letto nel codice, dichiaralo; se non c'è un flusso utente, dillo.
- **Test e controlli:** cosa è stato eseguito e con quale esito, distinguendo test automatici, verifiche di runtime (browser, scenari API contro lo stack) e controlli statici (che non dimostrano il funzionamento del flusso).
- **Limiti o cose aperte:** verifiche pertinenti non eseguite o bloccate col motivo, problemi residui, prossimo controllo utile. Non presentare un caso previsto come verificato né un salvataggio non eseguito come riuscito.

Per i task con spec aggiungi la **conformità alla spec**, una riga per ogni ID approvato:

```text
| ID | Verifica | Prima del codice | Esito |
| C1 | <spec, scenario, passi o controllo diretto> | rosso: <motivo> | Passed |
| I1 | … | verde | Passed |
| L1 → C3 | … | rosso: <motivo> | Passed |

Prove esistenti dell'area rieseguite: <comando> → <esito>
Fuori dalla spec: nessuna modifica (oppure elenco)
Qualità: verdetto <BLOCK|FIX|OK>, finding aperti
Diff: <N> file, +<A> / −<B>
```

Nel rapido senza test basta una riga: modifica, controllo, esito osservato.

Quando la verifica di runtime prevista dalla [scala dello stack](quality-gates.md#loop-di-verifica) non è Passed scrivi in chiaro «NON verificato <nel browser | contro lo stack locale>: <motivo>», anche nel recap. Vale anche prima di un commit: segui le regole di commit del progetto (AGENTS.md o guideline) e chiedi se committare comunque.

Matrici complete e log restano nel file del task o nella board, collegati solo se utili. Per copy e traduzioni segnala solo errori trovati o dubbi, non elenchi di testi conformi.

Se il lavoro tocca superfici sensibili al volume dei dati e lo scenario non è coperto, chiudi proponendo una verifica concreta con molti dati: cosa verificare, volume, perché, ambiente, risorse e cleanup. Formula una sola domanda (dati esistenti, preparati dall'utente o creati dall'agente); la mancanza di risposta non autorizza nulla.

## Stati

| Stato | Significato |
| --- | --- |
| Passed | Criterio verificato con l'evidenza indicata |
| Failed | Controllo eseguito con esito contrario; distingui difetto introdotto e preesistente |
| Blocked | Manca accesso, dato o prerequisito; indica cosa consente di proseguire |
| Not Run | Controllo non eseguito (non richiesto, non autorizzato, fuori scope) |

Per risultati articolati usa `criterio | stato | comando/passi e risultato | limite/prossima verifica` e dividi i criteri verificati solo in parte. Per una modifica semplice bastano 2–3 righe.

Un finding include gravità, file/riga o schermata, passi, atteso/osservato, ruolo/viewport se rilevanti e impatto. Una review senza finding vale solo per lo scope e le prove lette.

Tieni separati, quando rilevanti: configurazione valida, dipendenze installate, server raggiungibile, sessione autenticata, scenari verificati, confronto visivo/accessibilità e caricamento agenti. Il parsing non prova il caricamento della skill; build e mock non provano il servizio reale.

## Durante il lavoro

Gli errori bloccanti si comunicano subito, non nel report finale, con la scheda del [protocollo di recupero](recovery.md#rilevamento-e-comunicazione). Indica l'intervento richiesto all'utente solo se serve.

## Riaperture

Quando riprendi un'attività già dichiarata conclusa, registra nel suo file del task una breve causa: difetto, requisito nuovo, semplificazione, copertura iniziale incompleta o approfondimento. Collega l'evidenza e indica quale controllo o decisione va aggiornato. Un ampliamento richiesto non conta come errore.
