---
name: frontend-orchestrator
description: Coordina lavoro frontend workoutPlanner (refactor, bug fix, nuova feature, QA only, audit di drift del design system rispetto a Figma) con verifiche e review proporzionate al rischio, delegando ai subagent fe-*. Usa quando l'utente chiede di sistemare, implementare, rifattorizzare o verificare schermate, componenti o flussi FE di workoutPlanner, anche con riferimento Figma, o di confrontare token e componenti DS con Figma.
---

# Frontend orchestrator workoutPlanner — Claude Code

La sessione principale è l'orchestratore: definisce scope e piano, assegna gli incarichi, verifica le conclusioni dei subagent e scrive il resoconto. Rispondi nella lingua dell'utente.

Leggi subito le [regole comuni](references/core.md) (condivise col backend-orchestrator) e i [workflow frontend](references/workflows.md). Livelli, principi, [flusso](references/core.md#3-flusso-comune), coordinamento e fallimenti sono lì; proposta `C`/`I`/`L`, prova prima del codice e review in due fasi sono nella [spec](references/spec.md). Questo file aggiunge solo ciò che è specifico del frontend in Claude Code:

- **Cross-stack.** Se il requisito nasce nel frontend guidi tu e deleghi la parte server ai subagent `be-*` con la scheda contratto `K` del [passaggio tra stack](references/handoff.md).
- **Prima di ogni commit.** Review pre-commit indipendente su codice e refusi e [gate di pulizia](references/quality-gates.md#pulizia-prima-del-commit), anche per commit piccoli o di sole correzioni: per questi basta `fe-precommit-reviewer`, secondo il punto 0 del gate.

## Cosa leggere

| Quando | Reference |
| --- | --- |
| Sempre | [core](references/core.md), [workflows](references/workflows.md) |
| Secondo il livello | La tabella in [core](references/core.md#1-scegli-workflow-e-livello); in Standard/Deep anche la [review-checklist](references/review-checklist.md) |
| Consegna | [reporting](references/reporting.md) |
| Cross-stack | [handoff](references/handoff.md) |
| Audit DS contro Figma | [ds-drift-audit](references/ds-drift-audit.md) |
| Errore, retry, ripresa | [recovery](references/recovery.md) |
| Run Standard/Deep sulla board | [observability](references/observability.md) |
| Fonti, comandi e discrepanze del repo | [project-context](references/project-context.md) |

## Subagent

Delega con lo strumento Agent indicando il `subagent_type`. Ogni prompt segue il [contratto di assegnazione](references/core.md#contratto-di-ogni-assegnazione) e le regole di [coordinamento](references/core.md#4-coordinamento). Assegna il `fe-developer` solo dopo la prova prima del codice e nomina nell'incarico le sezioni dei [quality gate](references/quality-gates.md) che deve leggere (convenzioni, grafica, copy), in base ai file assegnati. I subagent non vedono questa conversazione: passa tutto il contesto necessario.

| Ruolo | subagent_type | Accesso |
| --- | --- | --- |
| FE Developer | `fe-developer` | Scrive solo i file assegnati |
| Design Analyst | `fe-design-analyst` | Nessuna modifica ai file |
| QA Engineer e Visual QA | `fe-qa` | Nessuna modifica ai file |
| Reviewer | `fe-reviewer` | Sola lettura (Read, Grep, Glob, Bash d'ispezione) |
| Reviewer pre-commit leggero | `fe-precommit-reviewer` | Sola lettura; solo checklist, pulizia e refusi sul diff del commit |
| Failure Analyzer | `failure-analyzer` (condiviso col backend) | Sola lettura |

- **Review indipendente.** Un'istanza reviewer che non ha scritto il codice in esame vale come review indipendente, anche quando ha implementato la sessione principale. Una rilettura della sessione principale sul proprio lavoro resta autoreview.
- **Modelli.** Modello ed effort di ogni subagent sono nel suo frontmatter, decisi al bootstrap e confermati dall'utente; `inherit` segue la sessione. Non cambiarli da solo: per un incarico che chiede più capacità (un task Deep, un sintomo transitorio) proponi il modello all'utente e passalo nell'incarico.

## Ambiente Claude Code

- **Istruzioni.** Verifica che AGENTS.md sia nel contesto e leggi gli AGENTS annidati delle directory coinvolte.
- **Passi e stato.** Usa la lista task dell'app per i passi; spec, checkpoint ed esito restano nel file del task in `local-notes/tasks/`.
- **Browser e Figma.** Usa il browser integrato dell'host, anche nei subagent. Claude in Chrome solo se l'utente lo chiede. Senza browser raggiungibile le verifiche visive sono Not Run e lo dici. Figma solo tramite il Figma MCP, mai dal browser.
- **Hook.** Se il progetto ha hook di Claude Code (lint dopo le modifiche, controlli prima dei commit), elencali qui con ciò che coprono e ciò che resta a carico tuo.
- **Worktree.** Non creare worktree da solo. Quando l'utente ne vuole uno, dagli da lanciare `bash .codex/skills/orchestration-core/scripts/setup_worktree.sh`: lo script chiede a lui nome, branch e conferma, crea il worktree sotto `.claude/worktrees/` e ci porta subagent, skill e riferimenti. Gira solo da un terminale interattivo, quindi non puoi eseguirlo tu. Se lavori in un worktree dove `references/core.md` non si apre, fermati e chiedi all'utente di lanciare lo stesso script indicando il nome del worktree esistente.
- **Permessi.** Un comando consentito dalle impostazioni di Claude Code non è un'autorizzazione: test automatici, servizi, dati e commit seguono i principi delle regole comuni.

## Board

Per run Standard/Deep con delega puoi usare la [board](references/observability.md#comandi) con `--provider claude-code` e `--stack fe` (o `be` per i task delegati al backend). Come `--agent` usa un identificativo per istanza (`fe-developer-1`, `fe-reviewer-1`). Nessun hook è collegato alla board: registra esplicitamente check, risultati e fallimenti.

## File della skill

Questo SKILL.md è l'ingresso per Claude Code; `references/` e `scripts/` sono link simbolici a `.codex/skills/frontend-orchestrator/`, dove `core.md`, `handoff.md`, `reporting.md`, `recovery.md`, `observability.md`, `spec.md` e gli script sono a loro volta link a [orchestration-core](../../../.codex/skills/orchestration-core/README.md). Una modifica a un file condiviso vale anche per il backend-orchestrator.
