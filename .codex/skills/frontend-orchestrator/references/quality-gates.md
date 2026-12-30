# Quality gate

Valgono i [principi della skill](core.md#2-principi-valgono-ovunque). Scegli il controllo minimo significativo per il livello dichiarato e riusa gli esiti validi finché i file pertinenti non cambiano. Per ogni gate riporta criterio, evidenza e limite secondo il [reporting](reporting.md).

Gate da applicare: [convenzioni](#conformità-alle-convenzioni) per codice introdotto o migrato; [grafica](#conformità-grafica) per modifiche UI; [copy e traduzioni](#copy-e-traduzioni) sempre sulla superficie toccata; [pulizia](#pulizia-prima-del-commit) prima di ogni commit. In un lavoro cross-stack i tipi e il metodo del client API si verificano contro la [scheda contratto](handoff.md#scheda-contratto).

## Loop di verifica

Per modifiche UI, prima di consegnare o committare: controlli statici sui file toccati → browser sul flusso → spec qa dell'area (nuove o esistenti) se lo stack locale risponde → [pulizia](#pulizia-prima-del-commit) prima del commit. Un Failed introdotto dal diff si corregge e si riparte dal browser. Senza gate grafico Passed il resoconto dice «NON verificato nel browser: <motivo>» e prima di un commit si seguono le regole di commit del progetto.

## Conformità alle convenzioni

Obbligatorio per il codice introdotto, migrato o rifattorizzato, anche in autoreview; non estende lo scope al legacy estraneo al task. Il mantenimento di codice legacy non è un'esenzione implicita.

1. **Prima di implementare** identifica le prescrizioni applicabili di AGENTS e guideline. Per ogni operazione API dei componenti coinvolti verifica chiamante, metodo tipizzato disponibile e hook proprietario, inclusi Axios, fetch e client diretti già presenti.
2. **API.** Applica le regole di accesso API del progetto (`docs/guidelines/fe.md`): usa gli hook esistenti e i loro stati di loading/error, eliminando lo stato manuale reso duplicato. Se manca il metodo tipizzato, verifica il contratto e aggiungilo nello scope invece di aggirare l'hook.
3. **Eccezioni.** Servono un requisito concreto che l'hook non supporta, il riferimento all'implementazione letta e un commento nel codice secondo la guideline. Interceptor, normalizzazione degli errori o codice preesistente non lo dimostrano da soli. Se preservare il comportamento richiede una deroga o un'espansione dello scope, ottieni prima la decisione dell'utente; non inventare eccezioni in autoreview.
4. **Prima della consegna** cerca nel diff e nei file coinvolti le chiamate dirette residue e verificale contro contratto e hook. Il reviewer controlla le evidenze anche quando il developer propone un'eccezione.
5. **Leggibilità e stato derivato.** Applica la guideline del progetto su leggibilità e stato derivato: chi possiede la normalizzazione, se sorgenti equivalenti espongono lo stesso contratto, se scelta della sorgente, loading/error e rendering sono decisioni distinte. Ternari che le intrecciano o normalizzazioni duplicate non passano; una riformattazione o un helper che nasconde lo stesso intreccio non chiude il rilievo.
6. **Registra** `regola | file/operazione | evidenza | esito` e `file/blocco | proprietario dello stato | esito leggibilità`, con eventuali deroghe e la decisione che le autorizza. Una violazione irrisolta è Failed anche con lint/typecheck Passed.

## Conformità grafica

Obbligatoria per modifiche UI, anche Quick e in autoreview, limitata alla schermata e ai consumer effettivamente interessati.

1. **Riferimento.** Identifica Figma, screenshot dell'utente o schermata approvata e registra route, stato e viewport; senza riferimento usa componenti e convenzioni correnti e dichiaralo. Mappa header, sezioni, contenitori e blocchi adiacenti con i proprietari di spazi, larghezze, tipografia e divisori.
   - Con Figma parti dal nodo richiesto, verifica il frame padre e le varianti collegate nello scope. Registra `frame/nodo e stato | elemento e gruppo di riferimento | allineamento atteso | variante DS e token | verifica`. Leggi in Inspect colori, tipografia, icone e pulsanti del singolo elemento e il testo degli stati vuoti. Indica cosa resta da verificare se un nodo è inaccessibile.
   - Per uno scope trasversale prepara `proprietario | famiglie/route consumer | override locali | incluso/escluso e motivo | verifica`, cercando anche wrapper equivalenti tra le aree del prodotto e i ruoli quando pertinenti. Controlla il CSS che dipende dalla struttura DOM (`:first-child`, posizionamenti assoluti, compensazioni di padding) prima di cambiare markup condiviso.
2. **Migrazioni.** Verifica tutti i blocchi della superficie concordata, non solo quello segnalato. Riusa gli equivalenti condivisi e rimuovi markup e CSS resi ridondanti (border, padding, margin, gap, width, titoli). Un override che annulla spazi, tipografia o pseudo-elementi di un componente condiviso va trattato col punto 6. Non allargare il refactor a schermate estranee.
3. **Browser.** Confronta prima/dopo allo stesso viewport e stato, sulla schermata completa e sul dettaglio: numero, spessore e lunghezza dei divisori (due bordi da 1 px contigui sono un difetto), distanze, allineamento di titoli/controlli/azioni, larghezza del corpo rispetto a header e divisori, altezza del workspace, overflow e scroll. Per misure dubbie leggi rettangoli e stili calcolati, inclusi pseudo-elementi; per una centratura verticale confronta `top + height / 2`. Verifica separatamente lo stile calcolato e il token o la variante DS che lo produce. Se lo screenshot fallisce ma il DOM è accessibile completa comunque misure e stili, registrando cosa resta aperto.
4. **Stati e consumer.** Esercita breakpoint e stati realmente coinvolti: contenuto breve/lungo, cambio sezione, mobile quando il CSS è condiviso. Una modifica a un componente comune richiede consumer rappresentativi delle varianti; distingui quelli controllati da quelli non esercitati. Per un requisito globale verifica che i consumer lo ereditino senza flag per pagina e confronta almeno un consumer già corretto e uno prima escluso; non dichiarare copertura globale con famiglie ancora escluse.
5. **Registra** `criterio | riferimento/atteso | osservato prima/dopo | viewport/stato | esito` con screenshot effettivamente esaminati. Una differenza introdotta o richiesta ma irrisolta è Failed; browser o riferimento non accessibile è Blocked o Not Run. Puoi consegnare il lavoro statico dichiarando incompleta la verifica visiva.
6. **Espressione del CSS.** Le misure provano la fedeltà, non la qualità del CSS: chiudi anche questo criterio prima di segnare Passed il gate, registrando `selettore o proprietà | token, mixin, misura di frame o dubbio | decisione | esito`.
   - *Proprietario.* Un selettore che dipende dalla struttura interna di un componente condiviso (`> label`, `> div`, `::after`…) è un dubbio da riportare prima della consegna, anche se i pixel coincidono. Le opzioni sono una variante sul proprietario o un override locale accettato dall'utente; senza decisione il gate non è Passed e il componente condiviso non si tocca.
   - *Scala.* Margin, gap, padding, raggio, ombra, colore e tipografia usano token o mixin esistenti. Un letterale è ammesso solo se è una misura di frame registrata nel file del task o se il file del task spiega perché il token vicino non va bene; un letterale che riproduce un token si sostituisce subito. Se un mixin tipografico copre la misura, usalo.
   - *Regole residue.* Due regole per lo stesso selettore non passano: tieni quella che produce la misura verificata.
   - *Riga reale.* Elementi che appaiono sulla stessa riga visiva (titolo e azioni) devono condividere il contenitore DOM previsto dal componente proprietario: leggi il genitore di ciascuno. Un allineamento ottenuto con `position`, margini negativi, aree di griglia o attributi di pagina che riposizionano un componente condiviso è Failed anche con rettangoli coincidenti. Non migrare schermate fuori scope; nello scope il criterio resta aperto finché la riga non ha un solo contenitore o l'utente non accetta lo split.

## Copy e traduzioni

Controlla sempre titoli, descrizioni, label, placeholder, azioni, feedback, stati vuoti e conferme della superficie interessata, anche quando il task nasce come modifica di layout. Confrontali con il frame concordato, il comportamento effettivo e il ruolo; non copiare refusi, testo dimostrativo o promesse del design non supportate dal prodotto.

Verifica tutte le lingue del catalogo (it, en): terminologia, grammatica, chiavi mancanti o vuote, testo hardcoded, interpolazioni e plurali. Nel lavoro implementativo autorizzato correggi gli errori chiari nel proprietario più locale, aggiorna tutte le lingue preservando placeholder e markup ed esamina il diff del controllo i18n del progetto. Se una scelta cambia il significato funzionale, segnala il dubbio. In QA Only registra i finding senza modificare l'app.

In chat riporta solo testi errati (anche già corretti) o dubbi; niente elenchi di testi conformi né «copy OK». Copertura ed evidenze restano nel file del task.

## Pulizia prima del commit

Obbligatoria prima di ogni commit, a ogni livello e anche per un commit di sole correzioni o commenti, sui file che entrano nel commit. Lint e typecheck non bastano: non vedono classi di stile orfane, export senza chiamanti né refusi.

0. **Review pre-commit.** Prima di preparare il commit un'istanza reviewer che non ha scritto il codice rivede l'esatto insieme di file del commit, sia sul codice ([checklist strict](review-checklist.md), convenzioni, codice morto) sia sui refusi: commenti, nomi, stringhe in tutte le lingue del catalogo e messaggio di commit previsto. Le review fatte durante il lavoro non la sostituiscono se i file sono cambiati dopo. Con FIX o BLOCK correggi e chiedi una nuova review sul delta finché il verdetto non è OK; i finding su codice preesistente seguono il punto 5. Senza subagent disponibili fai l'autoreview e dichiarala all'utente prima del commit.
   - *Quale reviewer.* Usa `fe-precommit-reviewer` (leggero: checklist, pulizia e refusi sul solo diff del commit) quando il commit è di livello Quick, contiene solo correzioni o commenti, oppure è il delta dopo una review `fe-reviewer` già chiusa OK sugli stessi file. Usa `fe-reviewer` per un commit Standard/Deep che non ha ancora avuto una review completa e quando il reviewer leggero risponde ESCALA. Nel resoconto indica quale dei due ha rivisto il commit.
1. **Classi di stile.** Ogni classe dei moduli di stile toccati è usata dal suo componente. Prima di dichiararla orfana cerca anche accessi dinamici (nomi composti a runtime), altri fogli di stile e il catalogo dei componenti.
2. **Export, tipi e prop.** Ogni export, tipo e prop dei file toccati ha almeno un uso. Controlla anche i default di prop che nessun chiamante sfrutta, i file rimasti senza import dopo uno spostamento e le voci di mappe condivise senza consumer.
3. **Codice morto.** Rami che non si eseguono mai, memoizzazioni senza effetto, guardie duplicate.
4. **Refusi.** Rileggi i commenti aggiunti, i nomi di prop e classi, le stringhe in tutte le lingue e i messaggi di commit precedenti dello stesso lavoro. Un messaggio già committato che non è più vero si corregge secondo le regole di commit del progetto, senza riscrivere la storia condivisa.
5. **Introdotto o preesistente.** Ciò che il lavoro ha introdotto si rimuove subito. Ciò che era già presente nei file toccati si propone all'utente con un ID e si rimuove solo dopo il suo ok; fuori dai file toccati è un follow-up.
6. **Registra** `file | voce | introdotto/preesistente | azione | esito` nel file del task, poi ripeti lint, typecheck e le spec dell'area.

## Scelta dei controlli

- **Codice:** lint sui file modificati con binario e configurazione del repository; typecheck quando il linguaggio lo prevede, confrontando con la baseline se il checkout ha già errori; non indebolire configurazione o tipi. Comandi in [project-context](project-context.md#comandi).
- **Stile/UI:** browser sul flusso quando disponibile, breakpoint effettivi, overflow e stati modificati. Non aggiungere dichiarazioni CSS senza un effetto osservato.
- **Stringhe UI:** il controllo i18n del progetto; se rigenera i cataloghi esamina il diff e preserva le modifiche preesistenti.
- **Componenti e catalogo (es. Storybook):** skill e tool del progetto se disponibili; senza, dichiaralo e usa lettura e browser. Non installare tooling per esporre un tool.
- **Test di integrazione richiesti:** verifica prima i target secondo AGENTS.md e la documentazione dei test del progetto; non dedurre isolamento dai nomi dei comandi.
- **Solo documentazione o configurazione della skill:** parsing, link locali, comandi confrontati con i manifest e diff; niente build o lint dell'app.

Quando un controllo fallisce registra comando, esito e relazione col cambiamento; risolvi le cause introdotte nello scope.
