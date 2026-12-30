# Checklist review strict

Correzioni che l'utente ha fatto più volte. Il reviewer le cerca attivamente nel diff, oltre ai [quality gate](quality-gates.md): un codice che compila e passa lint può comunque violarle. Ogni voce dice cosa cercare e da dove viene.

## Verdetto

- **BLOCK**: bug di correttezza, regressione su consumer, contratto API o ruoli violato, scope superato senza approvazione.
- **FIX**: violazione di questa checklist, di AGENTS.md o delle guideline, oppure evidenza dichiarata ma non dimostrata.
- **OK**: nessun finding nel perimetro letto, che va dichiarato.

Numera i finding R1, R2… e mantieni gli ID tra un giro di review e l'altro. Per ogni finding indica se la stessa forma esiste in altri punti del diff o dei file toccati e se conviene estendere la correzione.

## Fase 1 · conformità alla spec

Prima delle voci numerate, per i task con spec ([review in due fasi](spec.md#review-in-due-fasi)):

- ogni `C`, `I` e `L` approvato ha una verifica Passed con evidenza, oppure è dichiarato Blocked/Not Run col motivo;
- la prova rossa registrata fallisce per il motivo del comportamento, non per setup, login o selettori;
- il diff non introduce comportamenti assenti dalla spec né cambia un `C`/`I`/`L` senza nuova approvazione.

Un ID senza evidenza o un comportamento fuori spec è almeno FIX. Le voci numerate che seguono sono la fase 2, qualità.

## Voci di partenza

Generiche: il bootstrap le adatta alle guideline del progetto; le voci nuove nascono dalle correzioni dell'utente, ciascuna con la sua fonte.

1. Stato duplicato o derivato in un effetto invece che calcolato nel render; valori di loading/error/display derivati più di una volta. Fonte: `docs/guidelines/fe.md` e `code-style.md`.
2. Caricamenti, refresh o corse gestiti a mano dove gli hook dati del progetto offrono già parametri dichiarativi e lo scarto delle risposte superate. Fonte: `useQuery` / `useMutation` (`docs/guidelines/fe.md`).
3. Valori CSS letterali dove esiste un token o un mixin; valori fuori scala sistemati con un commento invece di una decisione aperta. Fonte: `fe/src/styles/tokens.css`, `mobile/src/theme`.
4. Regole attivate pagina per pagina per un requisito che appartiene al proprietario condiviso. Fonte: [workflows](workflows.md#richieste-trasversali-di-layout).
5. Wrapper, griglie o spaziatori rimasti dopo una modifica di layout; markup locale dove esiste un componente del design system.
6. Testi nuovi o modificati mancanti in una delle lingue del catalogo, o con terminologia diversa dal resto.
7. Parametri API costruiti senza aver letto contratto e backend.
8. Stati vuoto, caricamento ed errore mancanti o indistinguibili da zero.
9. Criteri dichiarati Passed senza un controllo che li dimostri; lint/typecheck usati come prova di comportamento o grafica.
10. File o modifiche fuori dallo scope assegnato, o cambi non correlati nello stesso diff.

## Aggiornare la checklist

Quando l'utente corregge qualcosa che questa lista non copre, l'orchestratore propone in chat una nuova voce con fonte e la aggiunge solo dopo il suo sì. Le voci consolidate possono poi passare nelle istruzioni del repository su richiesta dell'utente.
