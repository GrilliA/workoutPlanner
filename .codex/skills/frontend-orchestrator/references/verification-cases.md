# Casi di verifica

Ricava gli scenari prima di implementare, o di iniziare le verifiche in QA Only, dalla richiesta, dal codice coinvolto e dai consumer. La selezione degli scenari non amplia i permessi a test automatici, avvio di servizi o mutazioni dei dati.

## Comportamento utente

Prima di scegliere hook o struttura dello stato descrivi in poche righe il flusso pertinente: ingresso e caricamento, modifica, salvataggio e conferma, errore, annullamento e cambio sezione con modifiche pendenti. Ricava le decisioni da requisiti e convenzioni esistenti; chiarisci solo quelle mancanti che cambiano il comportamento. La riconciliazione di modifiche durante l'invio serve solo se il flusso consente di modificare durante il salvataggio; conserva la rilettura quando il contratto richiede valori normalizzati o stato asincrono del server.

Quando più schermate condividono la stessa trasformazione, scegli una sezione rappresentativa perché esercita struttura e comportamento comuni, non perché è la più semplice. Verificala, anche visivamente se possibile, prima di estendere il modello e registra le varianti di ruolo, dati e layout che richiedono controlli propri.

## Dimensioni da considerare

Usa solo quelle pertinenti al rischio concreto:

- **Valori e confini:** vuoto, assente, valido e non valido; minimo/massimo e valori immediatamente esterni.
- **Stati e transizioni:** ingresso, modifica, conferma, annullamento, errore e ripetizione, inclusa l'uscita dagli stati.
- **Interazioni:** mouse e tastiera, direzioni di navigazione, focus iniziale e finale.
- **Tempo e concorrenza:** azione ripetuta, richiesta in corso, risposta ritardata, refresh o cambio risorsa.
- **Consumer e varianti:** ruoli, permessi, disabled/readOnly e composizioni che attraversano percorsi diversi del codice.
- **Volume dei dati:** molte righe, opzioni o pagine; paginazione, ricerca/filtri, selezione, scroll e reattività. Ricava il volume dal contratto e dal rischio, senza quantità universali.
- **Layout e contenuto:** contenitore stretto, testi lunghi e traduzioni, ritorno a capo, zoom, messaggi di supporto o errore.

Raggruppa le combinazioni equivalenti e verifica separatamente quelle con comportamento diverso. Ogni rischio significativo diventa un comportamento `C`, un invariante `I` o una lacuna `L` della [spec](spec.md#proposta-da-approvare), con la sua verifica nel file del task. Evita matrici esaustive senza un rischio concreto.

## Layout

Individua dove la composizione cede: titolo a capo, azioni che non entrano, colonna alla larghezza minima, menu vicino al bordo. Verifica appena prima e appena dopo questi punti oltre ai breakpoint pertinenti, considerando la larghezza del contenitore e non solo della finestra. Controlla overflow orizzontale, sovrapposizioni, testo tagliato, controlli schiacciati, azioni irraggiungibili e scroll. Tre righe non sono di per sé un difetto; altezza fissa o troncamento non sono la soluzione predefinita.

Con un riferimento Figma ricava già in analisi i criteri per ciascuna variante (raggruppamenti, allineamenti, token) e passali a implementazione, Visual QA e review secondo il [gate grafico](quality-gates.md#conformità-grafica).

## Molti dati

Quando serve una verifica con molti dati prepara scenario e risultato atteso durante il lavoro, ma proponi l'esecuzione a fine lavoro secondo il [resoconto finale](reporting.md#resoconto-finale-per-lutente), salvo autorizzazione già ricevuta. Chiarisci se esistono dati adatti o se vanno creati dall'utente o dall'agente; prima di crearli attendi l'autorizzazione su ambiente, risorse, quantità, operazioni e cleanup. Nel frattempo lo scenario resta Not Run. Una prova con dati simulati non dimostra integrazione o prestazioni reali.

## In review

Aggiorna gli scenari quando emergono nuove condizioni. Il reviewer controlla quelli dichiarati e cerca i casi pertinenti mancanti; in autoreview applica lo stesso controllo e dichiarane il limite. Distingui evidenze statiche e browser e riporta i casi non eseguiti col motivo.
