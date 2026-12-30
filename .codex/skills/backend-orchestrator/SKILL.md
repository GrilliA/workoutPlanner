---
name: backend-orchestrator
description: Coordina lavoro backend workoutPlanner (bug fix, endpoint o feature, refactor, audit di contratto API, data fix, migrazioni) con spec approvata, prova prima del codice e review in due fasi. Usa quando l'utente chiede di sistemare, implementare, rifattorizzare o verificare API, servizi, job o dati di workoutPlanner.
---

# Backend orchestrator workoutPlanner — Codex

Leggi subito le [regole comuni](references/core.md) e i [workflow backend](references/workflows.md). Proposta `C`/`I`/`L`, prova prima del codice, file del task e review in due fasi seguono la [spec](references/spec.md); la destinazione delle prove è in [Dove vanno i test](references/project-context.md#dove-vanno-i-test). Per lavori che toccano anche il frontend segui il [passaggio tra stack](references/handoff.md). Questo file aggiunge solo ciò che è specifico di Codex.

## Adapter Codex

- **Istruzioni:** Codex legge AGENTS.md; leggi anche gli AGENTS annidati delle directory coinvolte.
- **Delega:** usa la delega esposta dalla sessione, se disponibile e autorizzata, traducendo i [ruoli](references/roles.md) in incarichi secondo il [contratto di assegnazione](references/core.md#contratto-di-ogni-assegnazione). Senza delega svolgi i ruoli in sequenza e dichiara l'autoreview.
- **Comandi lunghi** (scenari API, attese del worker) in background con timeout esplicito; gli scenari seguono pre-flight e permessi dello stack.
- **Board:** con la [board](references/observability.md) usa `--provider codex`.
- **Modelli:** `inherit`.
