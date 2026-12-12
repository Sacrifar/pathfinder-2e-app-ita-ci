#!/usr/bin/env bash
# Manda un ramo al repo pubblico della CI (Sacrifar/pathfinder-2e-app-ita-ci), dove Actions non consuma minuti.
#
#   bash scripts/ci-pubblica.sh <ref> [nome]
#   es.  bash scripts/ci-pubblica.sh origin/claude/fix-innati-7
#        bash scripts/ci-pubblica.sh origin/lavoro/migliorie-6 lavoro
#
# Il repo pubblico riceve solo l'albero dei file, senza la storia e senza reference/ (app di terzi, non distribuibile),
# in un commit con autore anonimo sul ramo ci/<nome>. Il push su ci/** avvia la CI (.github/workflows/ci.yml).
# Esito: gh run list -R Sacrifar/pathfinder-2e-app-ita-ci -b ci/<nome>
set -euo pipefail

REF="${1:?uso: bash scripts/ci-pubblica.sh <ref> [nome]}"
NAME="${2:-${REF#origin/}}"
NAME="${NAME#claude/}"
REMOTE="https://github.com/Sacrifar/pathfinder-2e-app-ita-ci.git"
BRANCH="ci/${NAME}"

SHA="$(git rev-parse --verify "${REF}^{commit}")"

# Albero senza reference/, costruito in un indice temporaneo (il worktree e l'indice veri non cambiano)
INDEX="$(mktemp)"
trap 'rm -f "$INDEX"' EXIT
GIT_INDEX_FILE="$INDEX" git read-tree "$SHA"
GIT_INDEX_FILE="$INDEX" git rm -r -q --cached --ignore-unmatch reference
TREE="$(GIT_INDEX_FILE="$INDEX" git write-tree)"

export GIT_AUTHOR_NAME="pf2e-ci" GIT_AUTHOR_EMAIL="pf2e-ci@users.noreply.github.com"
export GIT_COMMITTER_NAME="pf2e-ci" GIT_COMMITTER_EMAIL="pf2e-ci@users.noreply.github.com"

# Se il ramo pubblico esiste già, il commit nuovo lo segue (push senza --force)
PARENT_ARGS=()
if git ls-remote --exit-code -q "$REMOTE" "refs/heads/${BRANCH}" >/dev/null 2>&1; then
    git fetch -q "$REMOTE" "refs/heads/${BRANCH}"
    PARENT_ARGS=(-p "$(git rev-parse FETCH_HEAD)")
fi

COMMIT="$(git commit-tree "$TREE" "${PARENT_ARGS[@]}" -m "CI di ${NAME} (${SHA:0:9})")"
git push -q "$REMOTE" "${COMMIT}:refs/heads/${BRANCH}"
echo "Pubblicato ${REF} (${SHA:0:9}) su ${BRANCH}: la CI parte da sola."
echo "Esito: gh run list -R Sacrifar/pathfinder-2e-app-ita-ci -b ${BRANCH}"
