# Board locale e osservabilità

Opzionale: serve per run Standard/Deep con delega a più agenti, dove serve uno stato condiviso di task, dipendenze, ownership e check. Per lavori sequenziali o Quick basta il file del task in `local-notes/tasks/`. Non tenere due board divergenti: con un run attivo il file del task conserva spec e decisioni e collega `state.json` e `report.md`.

Lo [script](../scripts/obs_run.mjs) usa solo moduli integrati di Node >=22 (verificato su macOS con Node 24.18.0; Windows non verificato) e non chiama API di provider. Osserva solo i comandi che passano da lui.

## Comandi

I flag comuni precedono il sottocomando. Dalla root del checkout (anche un worktree); la funzione funziona anche in zsh, dove una variabile con il comando intero non viene divisa in parole:

```sh
REPO=$(git rev-parse --show-toplevel)
R() { node "$REPO/.codex/skills/orchestration-core/scripts/obs_run.mjs" --root "$HOME/.local/state/agent-observability" --project workoutPlanner --repo "$REPO" "$@"; }

R start --workflow bugfix --level standard --max-retries 2 --provider codex
R task --id fix --agent developer-instance-1 --access write --paths 'app/assets/javascripts/screens/archive/**' --criteria reproduced,regression
R transition --task fix --status started
R check --task fix --name typecheck -- npm run typecheck
```

`check` esegue davvero il comando: rispetta i [permessi](core.md#2-principi-valgono-ovunque). Passa sempre root, progetto, repo, livello, budget e provider. `--repo` dev'essere una root Git con almeno un commit; la root dei log è esterna al repository.

| Sottocomando | Effetto |
| --- | --- |
| `start --workflow new-feature\|bugfix\|refactor\|qa-only\|contract-audit\|data-fix\|migration --level quick\|standard\|deep --max-retries 0..2 --provider codex\|claude-code\|manual [--model]` | Un run attivo per progetto, con commit e fingerprint iniziale |
| `task --id --agent --access read\|write [--stack fe\|be\|any] [--paths CSV] [--depends CSV] --criteria CSV` | Un writer richiede percorsi espliciti; un lettore non ne dichiara; `qa-only` e `contract-audit` ammettono solo lettura. `--stack` (predefinito `any`) etichetta il task nel board e nel report per i run cross-stack |
| `transition --task --status started\|passed\|failed\|blocked [--reason]` | Avvio solo con dipendenze Passed e senza conflitti di file; ogni avvio azzera prove e risultato del tentativo |
| `check --task --name [--cwd QA_ROOT] [--timeout s] -- ARGV...` | Esegue argv senza shell implicita, salva output redatto ed exit code; fallimento → failed, budget esaurito o timeout (124) → blocked; oltre 8 MiB → 125; comando inesistente → 127. Rifiuta `true`, `:` e `sh -c` vuoti o banali |
| `result --task --file FILE` | Valida identità, tutti i criteri e check correnti |
| `failure ...` / `decision --task --text` | Diagnosi strutturata (Failure Analyzer) o decisione registrata; non cambiano il budget |
| `resume --task --reason` | Riapre un task bloccato dopo escalation risolta, conservando i tentativi totali |
| `board` / `report [--run]` | Snapshot JSON / report Markdown |
| `finish --status passed\|partial\|failed\|aborted` | Passed richiede tutti i task passati con prove attuali e, per standard/deep, review di un'altra istanza su ogni writer |

## Risultati e review

```json
{
  "task_id": "fix",
  "agent": "developer-instance-1",
  "status": "done",
  "checks": ["typecheck"],
  "criteria": {
    "reproduced": {"outcome": "met", "evidence": "passi prima/dopo nel checkpoint"},
    "regression": {"outcome": "met", "evidence": "check e verifica mirata"}
  },
  "unverified": [],
  "contract_deviations": [],
  "review_of": []
}
```

`done` richiede ogni criterio `met` con evidenza, nessuna parte non verificata e check verdi ancora attuali. Una review è un task `read` che dipende dal task implementato, assegnato a un'altra istanza, con `review_of: ["fix"]`. Può chiudersi senza check registrati: l'evidenza testuale dei criteri basta e il runner fissa il fingerprint del repository al momento del risultato, invalidando la review se il codice cambia dopo. Identità e indipendenza restano dichiarate dall'orchestratore, non attestate dal provider; un JSON coerente non prova la qualità del codice.

## Eventi

`R event --provider manual|codex|claude-code < event.json` registra un evento esplicito (`event` obbligatorio; opzionali task_id, agent, status, message; con `claude-code` usa `hook_event_name` e `agent_id`). Input massimo 64 KiB; salva solo metadati redatti. Non intercetta tool, non modifica task e non decide lo stop nativo: senza un collegamento nativo verificato l'integrazione automatica è Not Run.

## Lock, persistenza e limiti

- La directory `ROOT/PROJECT.lock.d` serializza le scritture dello stesso progetto, check inclusi; un secondo writer fallisce subito senza consumare retry. Un lock orfano si rimuove con `unlock --reason` solo dopo aver verificato i processi: il comando rifiuta host diverso e PID ancora vivi. Non cancellarlo in base all'età.
- `runs/PROJECT/RUN` contiene state.json, events.jsonl, check-*.log e report.md; `current/PROJECT.json` punta al run attivo. Eventi e snapshot non sono transazionali: dopo un'interruzione riconcilia con i file reali.
- Il fingerprint copre i file Git tracked e untracked non ignorati; file ignorati, dipendenze, backend, ambiente e submodule richiedono invalidazione manuale. L'overlap dei percorsi è conservativo sui prefissi glob, non un isolamento del filesystem.
- La redazione copre pattern comuni, non tutti i segreti: evita comandi che li stampano e ispeziona screenshot e trace prima di condividerli. Su Windows timeout e output eccessivo terminano solo il figlio diretto (non verificato).
- Non usare runtime vecchi e nuovi sulla stessa root durante una migrazione.
