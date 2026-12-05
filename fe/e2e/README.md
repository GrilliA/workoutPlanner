# QA del pannello coach (Playwright)

Test nel browser vero, contro l'API vera e un Postgres di prova. Ogni test racconta quello che fa il coach, come lo direbbe una persona.

```bash
cd fe
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/qa_scratch npm run qa
```

Il database deve esistere ed essere di prova (mai `workout_planner`): Playwright lo migra, carica il catalogo esercizi, avvia l'API sulla 3005 e Vite sulla 5273.

## Come si scrive un test

- **Titolo**: una frase su cosa ottiene il coach. «il coach esce anche quando il server non risponde», non «logout error handling».
- **Passi**: ogni `test.step` è una frase in italiano, al presente, dal punto di vista di chi usa il pannello: «Giulia apre la tab Abbonamento di Marco».
- **Elementi**: cercati come li vede una persona, per ruolo ed etichetta (`getByRole("button", { name: "Salva date" })`, `getByLabel("Fine")`). Una classe CSS solo quando non c'è altro modo, dentro una funzione con un nome che si capisce (`programCard`).
- **Dati**: coach, clienti, abbonamenti e schede si preparano dalle API con `support/qa.ts`, come farebbero le app. Ogni test crea i suoi, così l'ordine non conta.
- **Guasti**: rete lenta, server che non risponde, accesso scaduto si simulano con `page.route`, dentro un passo che dice cosa succede («il server smette di rispondere proprio quando lei esce»).
- **Ogni test difende qualcosa**: prima di aggiungerlo, va fatto girare sul codice senza la correzione e deve fallire. Un test che passa comunque non serve.

## In sospeso

`dettaglio-cliente.spec.ts` ha un `test.fixme`: allungare la scheda in corso revoca quella programmata dopo, anche senza sovrapposizione (`updateAssignmentDates` applica la regola di una nuova assegnazione). Si attiva quando la regola è decisa.
