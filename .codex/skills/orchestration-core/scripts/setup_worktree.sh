#!/usr/bin/env bash
# Crea un worktree sotto .claude/worktrees/ e ci porta le skill personali
# (subagent, SKILL.md, riferimenti), che git non copia perché sono escluse.
#
# Nome, branch e conferma si danno a mano: lo script gira solo da un terminale
# interattivo e non accetta risposte da argomenti, pipe o variabili d'ambiente.
#
# Uso, da qualunque punto del repository:
#   bash <cartella delle skill>/orchestration-core/scripts/setup_worktree.sh
set -euo pipefail

PERSONAL_SKILLS=(orchestration-core frontend-orchestrator backend-orchestrator)

main_checkout() {
  local listed
  listed=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
  (cd "$listed" && pwd -P)
}

# Cartella delle skill relativa alla root del repository, ricavata da dove sta questo script
# (per esempio .codex/skills). Vale anche quando lo script è raggiunto da un collegamento.
skills_dir() {
  local main="$1" script_dir skills_abs
  script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
  skills_abs=$(cd "$script_dir/../.." && pwd -P)
  printf '%s' "${skills_abs#"$main"/}"
}

ask() {
  local prompt="$1" answer
  read -r -p "$prompt" answer
  printf '%s' "$answer"
}

confirm() {
  local answer
  answer=$(ask "$1 [s/N] ")
  [[ "$answer" == "s" || "$answer" == "si" || "$answer" == "sì" ]]
}

# Porta in $2 le skill personali del checkout principale $1.
# Sovrascrive subagent e SKILL.md; non tocca impostazioni e hook già presenti.
prepare_worktree() {
  local main="$1" target="$2" skill entry link skills
  skills=$(skills_dir "$main")

  mkdir -p "$target/.claude/agents" "$target/.claude/skills" "$target/$skills"

  cp "$main"/.claude/agents/*.md "$target/.claude/agents/"
  echo "  subagent copiati"

  for entry in settings.json hooks; do
    if [[ -e "$main/.claude/$entry" && ! -e "$target/.claude/$entry" ]]; then
      cp -R "$main/.claude/$entry" "$target/.claude/$entry"
      echo "  .claude/$entry copiato"
    fi
  done

  for entry in "$main"/.claude/skills/*; do
    skill=$(basename "$entry")
    # Le skill condivise sono collegamenti alla cartella delle skill, che nel worktree è tracciata da git.
    if [[ -L "$entry" ]]; then
      if [[ ! -e "$target/.claude/skills/$skill" && ! -L "$target/.claude/skills/$skill" ]]; then
        ln -s "$(readlink "$entry")" "$target/.claude/skills/$skill"
      fi
      continue
    fi
    [[ -d "$entry" ]] || continue
    mkdir -p "$target/.claude/skills/$skill"
    [[ -e "$entry/SKILL.md" ]] || continue
    cp "$entry/SKILL.md" "$target/.claude/skills/$skill/SKILL.md"
    for link in references scripts; do
      if [[ -L "$main/.claude/skills/$skill/$link" && ! -e "$target/.claude/skills/$skill/$link" ]]; then
        ln -s "$(readlink "$main/.claude/skills/$skill/$link")" "$target/.claude/skills/$skill/$link"
      fi
    done
  done
  echo "  SKILL.md copiati, skill condivise, references e scripts collegati"

  for skill in "${PERSONAL_SKILLS[@]}"; do
    if [[ -e "$main/$skills/$skill" && ! -e "$target/$skills/$skill" ]]; then
      ln -s "$main/$skills/$skill" "$target/$skills/$skill"
      echo "  $skills/$skill collegato al checkout principale"
    fi
  done

  if [[ -e "$main/CLAUDE.local.md" && ! -e "$target/CLAUDE.local.md" ]]; then
    cp "$main/CLAUDE.local.md" "$target/CLAUDE.local.md"
    echo "  CLAUDE.local.md copiato"
  fi

  for skill in frontend-orchestrator backend-orchestrator; do
    if [[ -d "$target/.claude/skills/$skill" && ! -e "$target/.claude/skills/$skill/references/core.md" ]]; then
      echo "ATTENZIONE: i riferimenti di $skill non risolvono in $target" >&2
      return 1
    fi
  done
}

main() {
  if [[ ! -t 0 || ! -t 1 ]]; then
    echo "Questo script chiede nome e conferma a mano: lancialo da un terminale interattivo." >&2
    exit 2
  fi
  if [[ $# -gt 0 ]]; then
    echo "Nessun argomento: nome, branch e conferma si inseriscono alle domande." >&2
    exit 2
  fi

  local main name target branch base current
  main=$(main_checkout)
  current=$(git -C "$main" branch --show-current)

  name=$(ask "Nome del worktree: ")
  if [[ ! "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
    echo "Nome non valido: usa lettere, cifre, punto, trattino e underscore." >&2
    exit 1
  fi
  target="$main/.claude/worktrees/$name"

  if [[ -e "$target" ]]; then
    if ! git -C "$main" worktree list --porcelain | grep -qx "worktree $target"; then
      echo "$target esiste ma non è un worktree di questo repository." >&2
      exit 1
    fi
    echo "Il worktree $name esiste già."
    echo "Aggiorno subagent e SKILL.md e collego i riferimenti mancanti; impostazioni e hook restano come sono."
    confirm "Procedo?" || { echo "Annullato."; exit 0; }
    prepare_worktree "$main" "$target"
    echo "Fatto: $target"
    exit 0
  fi

  branch=$(ask "Branch (invio per '$name'): ")
  branch=${branch:-$name}

  echo
  echo "Percorso: $target"
  if git -C "$main" show-ref --verify --quiet "refs/heads/$branch"; then
    echo "Branch:   $branch (esiste già, lo uso così com'è)"
    confirm "Creo il worktree?" || { echo "Annullato."; exit 0; }
    git -C "$main" worktree add "$target" "$branch"
  else
    base=$(ask "Base del nuovo branch (invio per '$current'): ")
    base=${base:-$current}
    echo "Branch:   $branch (nuovo, da $base)"
    confirm "Creo il worktree e il branch?" || { echo "Annullato."; exit 0; }
    git -C "$main" worktree add -b "$branch" "$target" "$base"
  fi

  prepare_worktree "$main" "$target"
  echo "Fatto: $target"
  echo "Le dipendenze non sono installate: nel worktree serve 'npm ci' prima di lint, typecheck o build."
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
