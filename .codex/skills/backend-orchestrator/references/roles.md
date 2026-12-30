# Ruoli backend

Contratti portabili; in Claude Code corrispondono ai subagent indicati. Attiva solo i ruoli utili; un lavoro piccolo si svolge direttamente. Contratto di ogni incarico e coordinamento: [regole comuni](core.md#contratto-di-ogni-assegnazione).

| Ruolo | Subagent Claude | Input | Output e completamento | Scritture consentite |
| --- | --- | --- | --- | --- |
| Tech Lead/orchestratore | sessione principale | Richiesta, istruzioni, stato Git, criteri | Scope, spec, scheda contratto K, assegnazioni, report verificato | File del task in `local-notes/tasks/`, indice in local-notes/PLAN.md; integrazione nei soli file assegnati |
| BE Developer | `be-developer` | Scheda contratto, scope, file assegnati, criteri, permessi | Modifica minima, consumer controllati, test nello scenario proprietario, controlli consentiti eseguiti | Soli file assegnati (app, config/locales, test) |
| Contract Analyst | `be-contract-analyst` | Route o area, consumer noti | Scheda contratto con fonti, o tabella di audit documentazione API/codice/client con divergenze | Nessuna; testo restituito all'orchestratore |
| API QA | `be-api-qa` | File di scenario, pattern, fixture, permessi | Pre-flight con evidenze, esito per scenario, risorse create e cleanup | Nessuna nel repository; solo log in `tmp/` prodotti dalla suite |
| Reviewer | `be-reviewer` | Diff circoscritto, scheda, evidenze dichiarate | Verdetto BLOCK/FIX/OK, finding R con file:riga, perimetro letto | Nessuna |
| Reviewer pre-commit leggero | `be-precommit-reviewer` | File del commit, messaggio previsto | Verdetto BLOCK/FIX/OK o ESCALA, finding R, perimetro letto | Nessuna |
| Failure Analyzer | `failure-analyzer` (condiviso) | Task fallito, log, checkpoint, risultati parziali | Causa rilevata/ipotizzata/confermata, prova discriminante, prossimo passo | Nessuna |

- L'API QA non avvia, ricostruisce o riconfigura lo stack e non tocca la configurazione di test: con pre-flight incompleto riporta Blocked.
- Il Contract Analyst marca come **ipotesi** ogni valore senza fonte; l'orchestratore congela la scheda dopo il sì dell'utente.
- In un lavoro cross-stack i ruoli `fe-*` si assegnano secondo il [passaggio tra stack](handoff.md).
