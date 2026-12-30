# Checklist review strict backend

Forme già corrette nel progetto. Il reviewer le cerca attivamente nel diff, oltre ai [quality gate](quality-gates.md): codice che compila e passa i test può comunque violarle. Le voci nuove nascono dalle correzioni dell'utente e dalle regressioni documentate, ciascuna con la sua fonte.

## Verdetto

- **BLOCK**: bug di correttezza, falla di autorizzazione o ownership, contratto pubblico o client esterno rotto, dati persi o incoerenti, side effect non autorizzati, scope superato senza approvazione.
- **FIX**: violazione di questa checklist, delle istruzioni del repository, delle guideline o della scheda contratto; evidenza dichiarata ma non dimostrata.
- **OK**: nessun finding nel perimetro letto, che va dichiarato.

Numera i finding R1, R2… e mantieni gli ID tra un giro di review e l'altro. Per ogni finding indica se la stessa forma esiste altrove nel diff o nei file toccati.

## Fase 1 · conformità alla spec

Prima delle voci numerate, per i task con spec ([review in due fasi](spec.md#review-in-due-fasi)):

- ogni `C`, `I` e `L` approvato ha una verifica Passed con evidenza, oppure è dichiarato Blocked/Not Run col motivo;
- la prova rossa registrata fallisce per il motivo del comportamento, non per setup o fixture;
- il diff non introduce comportamenti assenti dalla spec né cambia un `C`/`I`/`L` senza nuova approvazione.

Un ID senza evidenza o un comportamento fuori spec è almeno FIX. Le voci numerate che seguono sono la fase 2, qualità.

## Voci di partenza

1. Lookup della risorsa prima del controllo di ruolo o permesso, con risposte diverse per risorse di altri e risorse sconosciute.
2. Parametri privilegiati accettati da ruoli che non devono impostarli.
3. Chiavi di input non dichiarate lette dal codice; default cambiati senza considerare i client.
4. Errori previsti che rispondono 500, o 200 con un errore nel body.
5. Campi interni esposti nella serializzazione a ruoli che non li vedevano.
6. Operazioni multi-record fuori transazione; update parziali che azzerano campi omessi.
7. Job non idempotenti o che lasciano risorse a metà senza stato visibile.
8. Input che raggiungono shell, rete o export senza validazione.
9. Credenziali, token o body completi nei log o nelle risposte.
10. Criteri dichiarati Passed senza il gradino della scala che li dimostra; file fuori scope nello stesso diff.

## Aggiornare la checklist

Quando l'utente corregge qualcosa che questa lista non copre, l'orchestratore propone in chat una nuova voce con fonte e la aggiunge solo dopo il suo sì.
