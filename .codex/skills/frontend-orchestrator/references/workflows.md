# Workflow frontend

Si applica dopo le [regole comuni](core.md). Qui ci sono solo scelte e permessi propri del frontend. Ogni workflow applica [casi di verifica](verification-cases.md), [gate](quality-gates.md) e [report](reporting.md).

| Richiesta | Workflow | Board `--workflow` |
| --- | --- | --- |
| Correggere un errore riproducibile | [Bug Fix](#bug-fix) | `bugfix` |
| Aggiungere comportamento o una schermata | [New Feature](#new-feature) | `new-feature` |
| Allineare un componente esistente al DS o a Figma | [New Feature](#new-feature) con invarianti obbligatori: i cambi visivi sono `C`, il resto `I` | `new-feature` |
| Semplificare struttura preservando il comportamento | [Refactor](#refactor) | `refactor` |
| Verificare senza modificare l'app | [QA Only](#qa-only) | `qa-only` |
| Confrontare design system e Figma, cercare valori fuori token | [Audit drift DS](ds-drift-audit.md) | `qa-only` |

Se servono un endpoint nuovo, un campo in più o un contratto diverso, il lavoro è cross-stack: [passaggio tra stack](handoff.md) con il backend-orchestrator.

## Livelli

| Livello | Quando |
| --- | --- |
| Quick | Modifica locale e circoscritta (copy, stile, un componente) |
| Standard | Flusso o più componenti collegati |
| Deep | Componenti condivisi, auth/ruoli, contratti o stato delicati |

## Permessi dello stack

- **qa.** Senza ulteriore richiesta puoi scrivere o aggiornare spec Playwright in `fe/e2e` ed eseguirle contro lo stack locale già avviato ([dettagli](#qa-playwright)): come prova rossa o baseline prima del codice ([spec](spec.md#prova-prima-del-codice)) e dopo una verifica nel browser Passed. Il database deve essere di prova (`qa_scratch`): Playwright avvia da solo API e Vite. Non autorizza mutazioni di dati condivisi né aggiornamento di baseline visive.
- Nessun'altra eccezione ai permessi comuni: test Storybook, interaction test e runner automatici restano su richiesta esplicita.

## Strumenti e skill locali

- Per le ispezioni usa il browser indicato dall'adapter (SKILL.md), salvo diversa scelta dell'utente; senza browser le verifiche visive sono Not Run.
- Figma solo tramite il Figma MCP e la sua skill prerequisito; senza accesso al disegno la conformità visiva è non verificata.
- Skill locali del progetto: nessuna. Le parti di una skill che chiedono test automatici o tool non disponibili cedono alla regola sui test automatici, salvo richiesta esplicita.

## Richieste trasversali di layout

Identifica prima il proprietario condiviso e censisci consumer e override locali: un requisito globale va nel default condiviso, rimuovendo le attivazioni per pagina rese inutili. Uno screenshot localizza il problema ma non restringe uno scope globale già concordato.

## Prova prima del codice

Segue la [spec](spec.md#prova-prima-del-codice) con la destinazione in [Dove vanno i test](project-context.md#dove-vanno-i-test):

- **Bug Fix:** una spec qa che riproduce il sintomo e fallisce sull'asserzione del comportamento segnalato; con lo stack spento, la riproduzione nel browser con passi e misure.
- **New Feature:** spec dei comportamenti `C` che falliscono sull'asserzione, non su login, route o selettori mancanti. Layout e aspetto si verificano dopo con il [gate grafico](quality-gates.md#conformità-grafica), non con prove scritte prima.
- **Refactor:** spec esistenti dell'area verdi sul codice attuale, oppure la baseline browser registrata.
- **Allineamento visivo:** baseline di stili calcolati e screenshot sulle schermate dei consumer, rossa sui `C` visivi e verde sugli `I`; la spec qa serve solo per comportamenti, non per misure grafiche.

Selettori per ruolo, label e testo (`getByRole`, `getByLabel`), mai classi CSS. Risposte lente, errori e risposte fuori ordine si simulano con `page.route`. La prova la scrive l'orchestratore o un `fe-developer` assegnato ai file qa; `fe-qa` la esegue e riporta esito e motivo.

## Bug Fix

Input: sintomo, passi, atteso/osservato, ruolo e ambiente. Checkpoint: passi di riproduzione, evidenze prima/dopo, ipotesi ancora da verificare.

1. Già nella fase di comprensione riproduci in sola lettura con gli stessi passi, se il browser è disponibile; dopo l'approvazione trasforma la riproduzione nella [prova rossa](#prova-prima-del-codice). Raccogli evidenze di UI, console e network senza payload sensibili. Senza accesso o dati distingui fatti e ipotesi, spiega il blocco e continua l'analisi statica: non inventare una riproduzione.
2. Leggi causa, chiamanti, API e ownership dello stato; delimita impatto e invarianti da preservare.
3. Correggi la causa con la modifica minima. Niente errori silenziati, fallback che mascherano dati mancanti o refactor opportunistici; un'espansione oltre file o contratti concordati si spiega e si fa approvare prima.
4. Riesegui la prova rossa, gli invarianti e i casi correlati (cambio risorsa, richiesta ritardata, refresh), senza provocare mutazioni condivise fuori scope.

Completamento: causa spiegata e comportamento corretto nei casi verificati. Il report separa «fix implementato» da «riproduzione dal vivo verificata» se quest'ultima è bloccata.

## New Feature

Input: comportamento, criteri di accettazione, scope, viewport, contratti API e Figma se previsto. Checkpoint: criteri completati, modifiche parziali, verifiche mancanti.

1. Chiarisci solo i requisiti non ricavabili da codice e fonti: ruoli, stati, permessi, dati mancanti, azioni reali. Considera happy path, loading/error/empty, validazioni, doppio invio e refresh dove pertinenti.
2. Con un riferimento Figma accessibile leggi frame, varianti, misure e token prima di implementare (delega a `fe-design-analyst` se Standard/Deep). Conserva le operazioni necessarie se il mockup le omette e segnala contraddizioni.
3. Individua componenti, API e proprietario dello stato; leggi le guideline del progetto per form e pagine. Niente astrazioni o dipendenze speculative.
4. Implementa nei confini concordati con tipi API espliciti, hook esistenti e traduzioni. Rispetta le regole di accessibilità delle guideline del progetto e riporta i limiti.
5. Verifica viewport, overflow, focus, tastiera e semantica nativa. Senza riferimento mobile o disegno accessibile attesti usabilità nei viewport verificati, non fedeltà a un design assente.

Completamento: criteri implementati e verificati per quanto autorizzato; i criteri Not Run o Blocked sono espliciti nel report.

## Refactor

Input: area, obiettivo strutturale, file consentiti e comportamento da preservare. Checkpoint: baseline, invarianti, diff parziale.

1. Leggi implementazione, consumer, contratti API, store e AGENTS locali; cerca riusi prima di estrarre hook, helper o componenti. Registra gli invarianti osservabili (props, callback/payload, permessi, navigazione, stati) e l'inventario del [gate di conformità](quality-gates.md#conformità-alle-convenzioni), comprese le chiamate API legacy dei componenti migrati.
2. Registra la [baseline verde](#prova-prima-del-codice) distinguendo le anomalie pregresse: spec esistenti dell'area, lettura dei contratti, controlli statici e browser mirato quando accessibile.
3. Implementa a piccoli passi nei file concordati. Cambi funzionali, migrazioni TS, dipendenze o spostamenti di ownership non sono impliciti.
4. Ripeti baseline e stati pertinenti; per TS/TSX confronta le diagnostiche di typecheck con la baseline.
5. Il reviewer, o l'autoreview, verifica il gate di conformità contro prescrizioni e implementazioni effettive, senza assumere valide le eccezioni del developer; le anomalie preesistenti si segnalano a parte.

Completamento: obiettivo raggiunto e invarianti preservati nei casi verificati; nessuna attestazione globale di equivalenza basata sul solo typecheck.

## QA Only

Input: pagina o flusso, atteso, target, ruolo, viewport e perimetro. Non si corregge l'app. Checkpoint: target/ruolo, passi completati, criteri non verificati, senza segreti o dati personali; la ripresa non autorizza test automatici o modifiche.

1. Verifica target e sessione correnti: URL e account di vecchi piani non sono riutilizzabili di default. Azioni che modificano dati condivisi richiedono ambiente, ruolo, risorse, operazioni e cleanup autorizzati.
2. Esercita solo gli stati autorizzati: navigazione, filtri, form non inviati, empty/loading/error, refresh, tastiera.
3. Ogni finding ha gravità, passi, atteso/osservato, ruolo/viewport e prove. Distingui errori attesi negli scenari negativi da regressioni e terze parti; non conservare header auth, cookie o dati personali.
4. L'assenza di finding vale solo nel perimetro verificato; un controllo statico non prova integrazione backend o accessibilità completa.

### QA Playwright

Struttura, dati e regole sono in `fe/e2e/README.md`. Secondo i [permessi dello stack](#permessi-dello-stack), dopo una verifica manuale Passed trasformala in spec senza chiedere di nuovo:

1. Cerca prima le spec dell'area sotto `fe/e2e/` e aggiornale. Dati e accessi da `fe/e2e/support/qa.ts`.
2. Simula errori e risposte rare con `page.route`; niente salvataggi, importazioni o cancellazioni di dati condivisi senza autorizzazione.
3. Esegui solo i file toccati o l'area (`npm run qa -- e2e/<area>.spec.ts`) con Node 22. Senza Postgres locale la spec resta scritta ma Not Run.
4. Una spec che fallisce per un difetto dell'app è un finding, non una spec da ammorbidire; non aggiornare baseline per far passare un errore.

In QA Only le spec qa sono l'unica scrittura ammessa. Non stampare i valori di `.env`. Riporta separatamente spec scritte, eseguite e passate; i mock con `page.route` provano solo il comportamento simulato.
