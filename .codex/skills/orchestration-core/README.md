# Orchestration core

Regole e runtime condivisi da frontend-orchestrator e backend-orchestrator, generati da fullstack-team-bootstrapper. Non è una skill (nessun SKILL.md): le skill di stack collegano questi file con link simbolici nelle proprie `references/` e `scripts/`, così i link relativi risolvono sui file dello stack.

| File | Ruolo |
| --- | --- |
| [references/core.md](references/core.md) | Principi, livelli, flusso, contratto di assegnazione, fallimenti |
| [references/spec.md](references/spec.md) | File del task, spec C/I/L, prova prima del codice, review in due fasi |
| [references/handoff.md](references/handoff.md) | Lavoro cross-stack e scheda contratto API (K) |
| [references/reporting.md](references/reporting.md) | Stati, resoconto finale con conformità alla spec, riaperture |
| [references/recovery.md](references/recovery.md) | Fallimenti, retry, checkpoint, ripresa |
| [references/observability.md](references/observability.md) | Board locale |
| [scripts/obs_run.mjs](scripts/obs_run.mjs) | Runtime della board (Node >=22, solo moduli integrati) |
| [scripts/task_metrics.mjs](scripts/task_metrics.mjs) | Riepilogo delle righe `Misure:` dei task per configurazione dei subagent |
| [scripts/setup_worktree.sh](scripts/setup_worktree.sh) | Crea o aggiorna un worktree con subagent, skill e riferimenti; interattivo, lo lancia l'utente |

## Interfaccia richiesta a ogni stack

Ogni skill di stack fornisce in `references/`, con questi nomi: `project-context.md` (fonti, comandi, discrepanze e `## Dove vanno i test`), `workflows.md` (workflow, livelli, `## Permessi dello stack`, strumenti), `quality-gates.md` (con `## Loop di verifica`), `verification-cases.md`, `review-checklist.md` (verdetto BLOCK/FIX/OK e fase 1 di conformità), `roles.md`.

Per aggiungere un file condiviso: crealo qui e aggiungi il link simbolico in ogni skill di stack (`ln -s ../../orchestration-core/references/<file> references/<file>`).
