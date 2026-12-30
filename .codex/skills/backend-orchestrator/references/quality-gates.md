# Quality gate backend

Valgono i [principi](core.md#2-principi-valgono-ovunque). Scegli il controllo minimo significativo per il livello dichiarato e riusa gli esiti validi finché i file pertinenti non cambiano. Per ogni gate riporta `criterio | evidenza | esito | limite` secondo il [reporting](reporting.md). Un gate non pertinente alla superficie toccata è Not Run con motivo, non Passed.

## Loop di verifica

Sali i gradini in ordine e fermati al primo Failed introdotto dal diff: correggi e riparti da lì. Il bootstrap compila i comandi reali.

1. **Statico.** Controllo di sintassi o compilazione sui file toccati; lettura di route, serializzazione e consumer. Prova solo la sintassi.
2. **Test mirati senza stack.** Unit o test di integrazione leggeri che il progetto esegue senza servizi esterni.
3. **Contratto generato.** Documentazione API generata (OpenAPI/Swagger o equivalente) dallo stack di sviluppo già avviato, per le route modificate.
4. **Scenario API.** Test HTTP reali contro lo stack locale, dopo il pre-flight e il sì dell'utente ([permessi](workflows.md#permessi-dello-stack)).
5. **Staging o produzione.** Mai dall'agente; si riporta come verifica proposta.

**Pre-flight dello scenario API**, ogni voce con evidenza: `sorgente montato da API e worker = questo checkout` · `migrazioni applicate e servizi riavviati` · `servizi a valle locali` · `configurazione di test presente e revisionata` · `nessun altro run sulla stessa fixture`. Una voce non verificata rende lo scenario Blocked, non un'occasione per avviare o riconfigurare servizi.

Senza gradino 4 Passed per un cambiamento di comportamento API, il resoconto dice «NON verificato contro lo stack locale: <motivo>».

## Contratto

Obbligatorio quando cambiano route, parametri, risposte, errori o visibilità. Con una [scheda contratto](handoff.md#scheda-contratto) ogni campo si verifica contro di essa.

1. **Parametri.** Ogni input è dichiarato con tipo, obbligatorietà, valori ammessi e vuoto coerenti; il codice non legge chiavi non dichiarate. Cambi di default, rinomine o rimozioni sono rotture per i client.
2. **Risposte.** Codici reali; serializzazione esplicita; nessun campo interno esposto a ruoli che non lo vedevano; lista vuota e 404 distinti; risposte asincrone documentate come tali.
3. **Errori.** Stato e forma del body coerenti con le guideline del progetto e con i consumer: validazione con errori di campo, permessi con 403, mai 500 per input o stati previsti.
4. **Visibilità.** Pubblica o interna decisa nella scheda; route private non pubblicate per errore.
5. **Documentazione.** Annotazioni API aggiornate secondo la skill o la guideline del progetto.
6. **Consumer.** Client API del frontend, client esterni e webhook: ognuno aggiornato nello scope o elencato come impatto.

## Autorizzazione

Obbligatorio per ogni route toccata, anche Quick.

- Autenticazione prima di qualsiasi lettura; ruoli ammessi espliciti.
- Ownership verificata prima del lookup o con lookup già filtrato per proprietario; risorse di altri rispondono come sconosciute.
- Sessioni speciali (impersonation, deleghe, token API, sessioni parziali) considerate quando esistono.
- Matrice `ruolo | atteso | evidenza` nel file del task per Standard/Deep; ogni ruolo non esercitato è Not Run.

## Dati e transazioni

- Modifiche multi-record in transazione; update parziali che preservano i campi omessi e distinguono false/null/vuoto.
- Query senza N+1 evidenti su liste paginate; filtri e ordinamenti nel database.
- Nessuna scrittura su database di altri servizi senza piano esplicito.

## Asincrono

- Job idempotenti e sicuri da ripetere; stato intermedio visibile via API; errori che non lasciano risorse a metà senza traccia.
- La risposta HTTP non promette lo stato finale; i test attendono la convergenza tramite API, non con sleep fissi.

## Side effect e sicurezza

- Mail, audit, servizi esterni: secondo le regole del progetto, senza dati sensibili nei log.
- Input verso l'esterno (shell, URL di webhook, export) validati contro caratteri di controllo, reti private e formule.
- Niente credenziali, token o body completi nei log o nelle risposte di errore.

## Review prima del commit

Obbligatoria prima di ogni commit, a ogni livello e anche per un commit di sole correzioni o commenti, sui file che entrano nel commit.

1. **Chi rivede.** Un'istanza reviewer che non ha scritto il codice rivede l'esatto insieme di file del commit e il messaggio di commit previsto. Le review fatte durante il lavoro non la sostituiscono se i file sono cambiati dopo. Senza subagent disponibili fai l'autoreview e dichiarala all'utente prima del commit.
2. **Quale reviewer.** Usa `be-precommit-reviewer` (leggero: checklist, pulizia, traduzioni, test e refusi sul solo diff del commit) quando il commit è di livello Quick, contiene solo correzioni o commenti, oppure è il delta dopo una review `be-reviewer` già chiusa OK sugli stessi file. Usa `be-reviewer` per un commit Standard/Deep che non ha ancora avuto una review completa e quando il reviewer leggero risponde ESCALA.
3. **Esito.** Con FIX o BLOCK correggi e chiedi una nuova review sul delta finché il verdetto non è OK. Ciò che il lavoro ha introdotto si corregge subito; ciò che era già presente nei file toccati si propone all'utente con un ID e si tocca solo dopo il suo ok; fuori dai file toccati è un follow-up.
4. **Registra** nel file del task quale reviewer ha rivisto il commit, il verdetto e i finding aperti, e riportalo nel resoconto. Dopo le correzioni ripeti i gradini della [scala](#loop-di-verifica) già eseguiti sui file cambiati.

### Pulizia

Fa parte della review pre-commit, sugli stessi file. Controlli di sintassi e test non bastano: non vedono metodi senza chiamanti, chiavi di traduzione orfane né refusi.

1. **Metodi, helper e classi.** Ogni metodo, helper, servizio, validator e job dei file toccati ha almeno un chiamante. Prima di dichiararlo orfano cerca anche gli usi dinamici: invocazioni per nome, nomi di classe passati come stringa o costruiti a runtime, callback e hook dichiarati per nome, registrazioni del framework.
2. **Parametri e campi serializzati.** Ogni parametro dichiarato è letto dal codice, e ogni campo esposto da una serializzazione toccata ha un valore reale. Rimuovere un parametro o un campo già pubblico è una rottura di contratto: si propone, non si toglie per pulizia.
3. **Traduzioni.** Ogni chiave aggiunta è usata ed esiste in tutte le lingue del progetto; le chiavi rimaste senza uso dopo la modifica si tolgono da tutte. Cerca anche le chiavi composte a runtime prima di dichiararne una orfana.
4. **Notifiche.** Azioni di invio senza chiamanti, template senza azione e anteprime rimaste dopo una rimozione.
5. **Codice morto.** Rami che non si eseguono mai, guardie duplicate, gestioni di errore che non possono scattare, import e costanti non usati.
6. **Test.** Helper, fixture e setup dei test toccati rimasti senza uso; scenari o asserzioni che il diff ha reso duplicati.
7. **Refusi.** Rileggi i commenti aggiunti, i nomi di metodi, parametri e chiavi, le stringhe in tutte le lingue e i messaggi di commit precedenti dello stesso lavoro. Un messaggio già committato che non è più vero si corregge secondo le regole di commit del progetto, senza riscrivere la storia condivisa.
8. **Registra** `file | voce | introdotto/preesistente | azione | esito` nel file del task. Introdotto e preesistente seguono il punto 3 della review.

## Test

Applica le istruzioni del repository: i test nuovi o cambiati si rivedono prima della consegna, le asserzioni vanno nel test che possiede il comportamento, niente test di metodi privati, niente fixture con dati di produzione, niente harness simulati. Se il percorso reale non è esercitabile riporta la lacuna invece di tenere un test più debole.
