# Ruoli e delega

Sono contratti portabili tra provider: in Claude Code corrispondono ai subagent elencati nello SKILL.md, altrove si traducono in incarichi. Attiva solo i ruoli utili; un lavoro piccolo si svolge direttamente. Senza delega disponibile o autorizzata esegui i ruoli in sequenza e dichiara l'autoreview.

| Ruolo | Input | Output e completamento | Scritture consentite | Strumenti |
| --- | --- | --- | --- | --- |
| Tech Lead/orchestratore | Richiesta, istruzioni, stato Git e criteri | Scope, piano, assegnazioni e report con evidenze verificate | File del task in `local-notes/tasks/`, indice in local-notes/PLAN.md e documenti concordati; integrazione nei soli file assegnati | Terminale, ricerca, delega disponibile, browser se pertinente |
| FE Developer | Contratti, scope, file assegnati e criteri | Modifica minima, consumer controllati, static checks pertinenti e limiti | Soli file applicativi assegnati | Ricerca, terminale, skill locali pertinenti |
| Design Analyst | Frame accessibile, schermata e codice corrente | Misure, stati/varianti, mapping componenti/token e divergenze; osservato distinto da ipotizzato | Nessun sorgente app o file Figma; note nel percorso assegnato | Figma (con prerequisiti), lettura codice, browser |
| QA Engineer | Passi, atteso, target/ruolo e permessi | Riproduzione prima/dopo o finding riproducibili | Nessun sorgente app; harness/test solo se autorizzati e nei percorsi assegnati | Browser integrato; Playwright/runner solo con scope esplicito |
| Visual QA/accessibilità | Viewport/stati, criteri, Figma se disponibile | Evidenze di layout, overflow, focus/tastiera, label/semantica, differenze misurate | Nessun sorgente app o Figma | Browser integrato, Figma in lettura |
| Failure Analyzer | Task fallito, log/checkpoint e risultati parziali | Causa rilevata/ipotizzata/confermata, prova discriminante, prossimo passo | Nessuna | Lettura evidenze e ricerca mirata |
| Reviewer | Diff circoscritto, contratti/chiamanti ed evidenze | Finding con gravità, file/riga, impatto e riproduzione, oppure nessun finding nel perimetro letto | Nessuna: sola lettura | Lettura diff, ricerca, terminale per ispezione |
| Reviewer pre-commit leggero | File del commit e messaggio previsto | Verdetto BLOCK/FIX/OK o ESCALA, finding e perimetro letto | Nessuna: sola lettura | Lettura diff, ricerca, terminale per ispezione |

Il QA non muta servizi condivisi in base alla sola ownership dei file: prima di scritture reali verifica ambiente, account/ruolo, risorse, operazione e cleanup autorizzati.

## Assegnazioni

Contratto di ogni incarico e regole di coordinamento sono nelle [regole comuni](core.md#contratto-di-ogni-assegnazione). Il Failure Analyzer è condiviso con il backend (`failure-analyzer`): indica lo stack nell'incarico.
