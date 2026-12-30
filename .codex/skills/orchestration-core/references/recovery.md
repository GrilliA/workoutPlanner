# Fallimenti, intervento e ripresa

Vale per orchestratore, ruoli e workflow, anche senza subagent, durante una sessione attiva: non garantisce notifiche a chat interrotta. I permessi dei [principi](core.md#2-principi-valgono-ovunque) restano validi anche durante il recupero.

## Rilevamento e comunicazione

Segui gli incarichi attivi senza polling continuo. Appena un errore impedisce di completare un incarico, informa l'utente nella chat principale prima di altri tentativi. Distingui errore del lavoro, crash/interruzione e mancata risposta: un comando fallito non significa che l'agente sia terminato, e la sola durata non prova un fallimento.

```text
Agente/task: QA / verifica filtri
Stato: Blocked — sessione di login scaduta
Evidenza: reindirizzamento al login; screenshot <percorso, se disponibile>
Completato: analisi e controlli statici
Non verificato: filtri e paginazione
Modifiche parziali: nessuna / <file e attività ancora in corso>
Tentativi: <numero e risultato>
Impatto: verifica filtri e chiusura del task sospese
Prossimo passo: <recupero autonomo oppure intervento preciso richiesto>
Ripresa: <checkpoint e prossimo controllo>
```

Distingui lo stato operativo dell'agente dall'esito dei controlli; un risultato parziale non è Passed. Escludi credenziali e dati personali.

## Contenimento, retry ed escalation

- Ferma solo le attività che dipendono dal risultato mancante; continua quelle indipendenti autorizzate senza chiudere il flusso come verificato.
- Per errori recuperabili applica solo correzioni nello scope, senza chiedere nuove approvazioni.
- Per lo stesso impedimento sono ammessi il primo tentativo e al massimo due retry, anche cambiando agente, modello o strategia: il conteggio non si azzera. Dopo due fallimenti dello stesso approccio cambialo e aggiorna il file del task.
- Al limite blocca task e dipendenti, conserva prove e analisi (causa rilevata, ipotizzata o confermata, con una verifica discriminante) e presenta un'escalation concreta. L'escalation non autorizza modelli più costosi né scope più ampio.
- Accesso mancante, target ambiguo, decisione di prodotto o ampliamento di scope richiedono l'intervento dell'utente e non consumano retry. Il tempo trascorso non è consenso.

## Checkpoint

Salva nel file del task in `local-notes/tasks/` (o nello state.json della [board](observability.md), collegato dal file del task, per i run coordinati) dopo un fallimento, prima di un passaggio di ownership e dopo il recupero:

- task, ruolo, agente, stato operativo e dipendenze sospese;
- scope, file assegnati e file modificati, con la base necessaria a riconoscere modifiche successive;
- ultimo passo completato con prove, risultati parziali e controlli non eseguiti;
- errore, tentativi, strategia successiva e intervento pendente;
- processi ancora attivi e prossimo passo sicuro.

Prove voluminose vanno in una destinazione temporanea autorizzata, collegata dal file del task. Se non puoi salvare su file riporta il checkpoint in chat e dichiaralo. Non creare un secondo sistema di stato.

## Intervento dalla chat

Supporta richieste come «Mostrami errore e tentativi», «Ferma il QA», «Usa queste nuove istruzioni», «Riassegna il lavoro», «Riprendi dal controllo fallito», usando i controlli realmente disponibili. Per arrestare o riassegnare interrompi l'incarico e verifica che abbia cessato le scritture e che i suoi processi siano terminati prima di trasferire i file; se non puoi accertarlo, non assegnare scritture concorrenti. Non terminare servizi condivisi o processi estranei.

## Ripresa verificata

1. Rileggi checkpoint, istruzioni attuali e ultima indicazione dell'utente; controlla stato reale, diff e risultati parziali, senza rollback automatici.
2. Conserva il lavoro valido distinguendolo da modifiche estranee o incomplete; risolvi i conflitti di ownership prima di nuove scritture.
3. Riparti dall'ultimo passo sicuro. Riusa le verifiche riuscite solo se input e file non sono cambiati; ripeti il controllo fallito quando autorizzato.
4. Verifica la rimozione dell'impedimento prima di riattivare le dipendenze e aggiorna checkpoint e chat.
