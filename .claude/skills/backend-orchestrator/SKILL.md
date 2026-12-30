---
name: backend-orchestrator
description: Coordina lavoro backend workoutPlanner (bug fix, endpoint o feature, refactor, audit di contratto API, data fix, migrazioni) con spec approvata, prova prima del codice e review in due fasi, delegando ai subagent be-*. Usa quando l'utente chiede di sistemare, implementare, rifattorizzare o verificare API, servizi, job o dati di workoutPlanner.
---

# Backend orchestrator workoutPlanner — Claude Code

Leggi subito le [regole comuni](references/core.md) (condivise col frontend-orchestrator) e i [workflow backend](references/workflows.md). Per lavori che toccano anche il frontend segui il [passaggio tra stack](references/handoff.md): se il requisito nasce nel backend guidi tu e deleghi la parte client ai subagent `fe-*` con la scheda contratto. Questo file aggiunge solo ciò che è specifico di Claude Code. Questo SKILL.md è l'ingresso per Claude Code; `references/` e `scripts/` sono link simbolici alla skill in `.codex/skills/backend-orchestrator/`.

## Adapter Claude Code

- **Istruzioni.** Verifica che AGENTS.md sia nel contesto e leggi gli AGENTS annidati delle directory coinvolte.
- **Orchestratore.** È la sessione principale: definisce scope, piano e scheda contratto, assegna gli incarichi, verifica le conclusioni dei subagent e scrive il resoconto. Usa la lista task di Claude Code per i passi; spec, schede contratto `K` e checkpoint restano nel file del task in `local-notes/tasks/`, con l'indice in `local-notes/PLAN.md`; proposta, prova prima del codice e review in due fasi seguono la [spec](references/spec.md).
- **Comandi.** Comandi lunghi (scenari `test/api`, attese del worker) in background, con timeout esplicito; non fare polling. Gli scenari API seguono pre-flight e permessi dello stack anche se le impostazioni di Claude Code li consentono.
- **Worktree.** Non creare worktree da solo. Quando l'utente ne vuole uno, dagli da lanciare `bash .codex/skills/orchestration-core/scripts/setup_worktree.sh`: lo script chiede a lui nome, branch e conferma, crea il worktree sotto `.claude/worktrees/` e ci porta subagent, skill e riferimenti. Gira solo da un terminale interattivo, quindi non puoi eseguirlo tu. Se lavori in un worktree dove `references/core.md` non si apre, fermati e chiedi all'utente di lanciare lo stesso script indicando il nome del worktree esistente.
- **Commit.** Prima di ogni commit serve la [review pre-commit](references/quality-gates.md#review-prima-del-commit) indipendente, anche per commit piccoli o di sole correzioni: per questi basta `be-precommit-reviewer`.
- **Hook.** Se il progetto ha hook di Claude Code (controlli prima dei commit), elencali qui con ciò che coprono e ciò che resta a carico tuo.

## Subagent

Delega con lo strumento Agent indicando il `subagent_type`. Ogni prompt segue il [contratto di assegnazione](references/core.md#contratto-di-ogni-assegnazione) e le regole di [coordinamento](references/core.md#4-coordinamento), e include la scheda contratto quando esiste. Nomina nell'incarico al `be-developer` le sezioni dei [quality gate](references/quality-gates.md) che deve leggere (contratto, autorizzazione, dati, asincrono, side effect), in base ai file assegnati. I subagent non vedono questa conversazione: passa tutto il contesto necessario.

| Ruolo | subagent_type | Accesso |
| --- | --- | --- |
| BE Developer | `be-developer` | Scrive solo i file assegnati |
| Contract Analyst | `be-contract-analyst` | Sola lettura |
| API QA | `be-api-qa` | Nessuna modifica ai file; esegue scenari solo se l'incarico lo autorizza |
| Reviewer | `be-reviewer` | Sola lettura (Read, Grep, Glob, Bash d'ispezione) |
| Reviewer pre-commit leggero | `be-precommit-reviewer` | Sola lettura; solo checklist, pulizia, traduzioni, test e refusi sul diff del commit |
| Failure Analyzer | `failure-analyzer` (condiviso col frontend) | Sola lettura |

- **Review indipendente.** Un'istanza reviewer che non ha scritto il codice in esame vale come review indipendente; una rilettura della sessione principale resta autoreview.
- **Modelli.** Modello ed effort di ogni subagent sono nel suo frontmatter, decisi al bootstrap e confermati dall'utente; `inherit` segue la sessione. Non cambiarli da solo: per un incarico che chiede più capacità (un task Deep, un sintomo transitorio) proponi il modello all'utente e passalo nell'incarico.

## Board

Per run Standard/Deep con delega puoi usare la [board](references/observability.md#comandi) con `--provider claude-code` e `--stack be` (o `fe` per i task delegati al frontend). Come `--agent` usa un identificativo per istanza (`be-developer-1`, `be-reviewer-1`). Nessun hook di Claude Code è collegato alla board: registra esplicitamente check, risultati e fallimenti.
