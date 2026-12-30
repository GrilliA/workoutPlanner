# Casi di verifica backend

Ricava gli scenari prima di implementare, o prima di un audit, dalla richiesta, dal contratto e dai consumer. La selezione degli scenari non amplia i permessi di esecuzione ([permessi dello stack](workflows.md#permessi-dello-stack)).

## Dimensioni da considerare

Usa solo quelle pertinenti al rischio concreto:

- **Ruoli e ownership:** ogni ruolo ammesso e almeno un ruolo negato vicino (stesso cliente senza permesso, altro cliente, sessioni speciali); risorsa di altri clienti risposta come sconosciuta.
- **Parametri:** omesso, `null`, `false`, vuoto, valido, non valido, fuori `values`; minimo e massimo e valori appena fuori; chiavi non dichiarate ignorate.
- **Input ostili:** a capo e caratteri di controllo nei nomi che raggiungono shell o servizi, formule nei campi esportati, URL verso loopback o reti private.
- **Stati e transizioni:** creazione, attivazione dal worker, modifica, disabilitazione, cancellazione; ripetizione della stessa richiesta; transizione rifiutata che lascia lo stato invariato.
- **Asincrono e concorrenza:** risposta prima del worker, job ripetuto, richieste concorrenti sulla stessa risorsa, worker lento o fallito.
- **Dipendenze esterne:** servizio a valle non disponibile o lento (servizi esterni del progetto): errore dichiarato, nessuna risorsa a metà.
- **Volume:** liste lunghe, paginazione, filtri e ordinamento; operazioni bulk con elementi parzialmente validi.
- **Consumer:** campi letti dal FE e dai client esterni, vecchi path ancora in uso, tipi del client API.

Raggruppa le combinazioni equivalenti e verifica separatamente quelle con percorsi di codice diversi. Ogni rischio significativo diventa un comportamento `C`, un invariante `I` o una lacuna `L` della [spec](spec.md#proposta-da-approvare), con il gradino della scala che lo verifica nel file del task.

## Copertura esistente

Prima di scrivere un nuovo scenario leggi l'indice dei test esistenti (vedi [Dove vanno i test](project-context.md#dove-vanno-i-test)): estendi il file che possiede il comportamento, mantieni la descrizione del README allineata e non duplicare scenari.

## Molti dati

Come nel frontend: scenario e risultato atteso si preparano durante il lavoro, l'esecuzione si propone a fine lavoro con ambiente, quantità, risorse e cleanup, salvo autorizzazione già ricevuta. Dati simulati non provano prestazioni reali.

## In review

Il reviewer controlla gli scenari dichiarati e cerca i casi pertinenti mancanti, in particolare ruoli negati e input ostili; distingue evidenze statiche, test senza stack e scenari API e riporta quelli non eseguiti col motivo.
