---
name: frontend-orchestrator
description: Coordina lavoro frontend workoutPlanner (refactor, bug fix, nuova feature, QA only, audit di drift del design system) con spec approvata, prova prima del codice e review in due fasi. Usa quando l'utente chiede di sistemare, implementare, rifattorizzare o verificare schermate, componenti o flussi frontend di workoutPlanner.
---

# Frontend orchestrator workoutPlanner — Codex

Leggi subito le [regole comuni](references/core.md) e i [workflow frontend](references/workflows.md). Proposta `C`/`I`/`L`, prova prima del codice, file del task e review in due fasi seguono la [spec](references/spec.md); la destinazione delle prove è in [Dove vanno i test](references/project-context.md#dove-vanno-i-test). Per lavori che toccano anche il backend segui il [passaggio tra stack](references/handoff.md). Questo file aggiunge solo ciò che è specifico di Codex.

## Adapter Codex

- **Istruzioni:** Codex legge AGENTS.md; leggi anche gli AGENTS annidati delle directory coinvolte.
- **Browser:** usa il browser integrato per le normali ispezioni, salvo diversa scelta dell'utente.
- **Delega:** usa la delega esposta dalla sessione, se disponibile e autorizzata, traducendo i [ruoli](references/roles.md) in incarichi con task ID, input, file assegnati, ID della spec, prova rossa o baseline, completamento ed evidenze. Senza delega svolgi i ruoli in sequenza e dichiara l'autoreview.
- **Board:** con la [board](references/observability.md) usa `--provider codex` e registra esplicitamente check, risultati e fallimenti.
- **Modelli:** `inherit`.
