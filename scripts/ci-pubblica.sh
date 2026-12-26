#!/usr/bin/env bash
# Manda un ramo al repo pubblico della CI (Sacrifar/pathfinder-2e-app-ita-ci), dove Actions non consuma minuti.
#
#   bash scripts/ci-pubblica.sh <ref> [nome]
#   ATTENDI=1 bash scripts/ci-pubblica.sh <ref>   (aspetta la fine del run: lanciarlo in background)
#   GIRO=banco ATTENDI=1 bash scripts/ci-pubblica.sh <ref> [nome]   (solo il banco su ci-banco/**)
#   GIRO=copertura RIFERIMENTO=<run verde della CI> bash scripts/ci-pubblica.sh <ref> [nome]   (copertura dei test su copertura/**)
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
MINUTI=100
if [ "${GIRO:-}" = banco ]; then
    BRANCH="ci-banco/${NAME}"
    MINUTI=180
elif [ "${GIRO:-}" = copertura ] || [ "${GIRO:-}" = copertura-prova ]; then
    BRANCH="${GIRO}/${NAME}"
fi

SHA="$(git rev-parse --verify "${REF}^{commit}")"

# Albero senza reference/, costruito in un indice temporaneo (il worktree e l'indice veri non cambiano)
INDEX="$(mktemp)"
trap 'rm -f "$INDEX"' EXIT
GIT_INDEX_FILE="$INDEX" git read-tree "$SHA"
GIT_INDEX_FILE="$INDEX" git rm -r -q --cached -f --ignore-unmatch reference
# Anche le punte storiche (es. #810) contengono il gitlink senza .gitmodules.
if [[ "$(git ls-tree "$SHA" -- lib/dice-so-nice)" == "160000 commit 7e7abbea5167745604ae562fad3ac547b9627efc"* ]]; then
    GIT_INDEX_FILE="$INDEX" git rm -q -f --cached -- lib/dice-so-nice
fi
# Il workflow viene sempre dal ramo di lavoro (CI_BASE), così un ramo vecchio gira con la CI aggiornata
CI_BASE="${CI_BASE:-origin/lavoro/migliorie-6}"
CI_BASE="$(git rev-parse --verify "${CI_BASE}^{commit}")"
GIT_INDEX_FILE="$INDEX" git rm -r -q --cached -f --ignore-unmatch .github/workflows
# MSYS2_ARG_CONV_EXCL: su Git Bash «ref:percorso» verrebbe convertito in un percorso di Windows
WORKFLOWS="$(MSYS2_ARG_CONV_EXCL='*' git rev-parse --verify "${CI_BASE}:.github/workflows")"
GIT_INDEX_FILE="$INDEX" MSYS2_ARG_CONV_EXCL='*' git read-tree --prefix=.github/workflows/ "$WORKFLOWS"
MESSAGGIO="CI di ${NAME} (${SHA:0:9})"
# Anche una punta precedente alla matrice deve poter usare i workflow di CI_BASE.
# Se gli strumenti ci sono già, verifichiamo la versione della punta.
STRUMENTI=originale
if [ "${GIRO:-}" != banco ] && MSYS2_ARG_CONV_EXCL='*' git cat-file -e "${CI_BASE}:scripts/ci-matrice" 2>/dev/null &&
    ! MSYS2_ARG_CONV_EXCL='*' git cat-file -e "${SHA}:scripts/ci-matrice" 2>/dev/null; then
    GIT_INDEX_FILE="$INDEX" git restore --source="$CI_BASE" --staged -- scripts/ci-matrice
    STRUMENTI=innestato
fi
if [ "${GIRO:-}" = banco ]; then
    # Anche la #810, precedente alla matrice, deve poter usare il nuovo formato di avanzamento.
    # Solo l'indice temporaneo riceve gli strumenti. Copioni, piano e confronti restano quelli di REF.
    MSYS2_ARG_CONV_EXCL='*' git cat-file -e "${CI_BASE}:.github/workflows/giro-banco.yml"
    PROGRESSO=originale
    if ! MSYS2_ARG_CONV_EXCL='*' git cat-file -e "${SHA}:scripts/giro-banco" 2>/dev/null; then
        GIT_INDEX_FILE="$INDEX" git restore --source="$CI_BASE" --staged -- scripts/giro-banco src/certificazione/progresso.ts
        PROGRESSO=innestato
    fi
    MESSAGGIO+=$'\n\n'"Banco-Punta: $SHA"
    MESSAGGIO+=$'\n'"Banco-Base: $CI_BASE"
    MESSAGGIO+=$'\n'"Banco-Progresso: $PROGRESSO"
else
    MESSAGGIO+=$'\n\n'"CI-Punta: $SHA"
    MESSAGGIO+=$'\n'"CI-Base: $CI_BASE"
    MESSAGGIO+=$'\n'"CI-Strumenti: $STRUMENTI"
    if [ -n "${RIFERIMENTO:-}" ]; then MESSAGGIO+=$'\n'"Copertura-Riferimento: $RIFERIMENTO"; fi
fi
TREE="$(GIT_INDEX_FILE="$INDEX" git write-tree)"

export GIT_AUTHOR_NAME="pf2e-ci" GIT_AUTHOR_EMAIL="pf2e-ci@users.noreply.github.com"
export GIT_COMMITTER_NAME="pf2e-ci" GIT_COMMITTER_EMAIL="pf2e-ci@users.noreply.github.com"

# Se il ramo pubblico esiste già, il commit nuovo lo segue (push senza --force)
PARENT_ARGS=()
if git ls-remote --exit-code -q "$REMOTE" "refs/heads/${BRANCH}" >/dev/null 2>&1; then
    git fetch -q "$REMOTE" "refs/heads/${BRANCH}"
    PARENT_ARGS=(-p "$(git rev-parse FETCH_HEAD)")
fi

COMMIT="$(git commit-tree "$TREE" "${PARENT_ARGS[@]}" -m "$MESSAGGIO")"
# --force: i rami ci/** sono usa e getta; un invio precedente arrivato dopo il fetch non deve bloccare questo
git push -q --force "$REMOTE" "${COMMIT}:refs/heads/${BRANCH}"
echo "Pubblicato ${REF} (${SHA:0:9}) su ${BRANCH}: la CI parte da sola."

# ATTENDI=1: resta in attesa della fine del run e chiude con il suo esito (0 verde, 1 rosso).
# Da lanciare in background: la fine del comando avvisa chi aspetta, col verde come col rosso.
if [ "${ATTENDI:-0}" = "1" ]; then
    REPO="Sacrifar/pathfinder-2e-app-ita-ci"
    RUN=""
    for _ in $(seq 1 60); do
        RUN="$(gh run list -R "$REPO" -b "$BRANCH" -c "$COMMIT" -L 1 --json databaseId --jq '.[0].databaseId // empty')"
        [ -n "$RUN" ] && break
        sleep 5
    done
    [ -n "$RUN" ] || { echo "Nessun run comparso per ${BRANCH} dopo 5 minuti"; exit 2; }
    # Controllo ogni minuto, fino a 100 minuti per la CI e 180 per il banco. Un run fermo in coda, annullato o
    # fallito all'avvio senza passi rossi chiude comunque il comando, con un esito diverso da «success».
    STATE=""
    for _ in $(seq 1 "$MINUTI"); do
        STATE="$(gh run view "$RUN" -R "$REPO" --json status,conclusion --jq '"\(.status) \(.conclusion)"' 2>/dev/null || echo "errore-gh")"
        case "$STATE" in completed*) break ;; esac
        sleep 60
    done
    URL="$(gh run view "$RUN" -R "$REPO" --json url --jq .url 2>/dev/null || echo "run ${RUN}")"
    if [ "${GIRO:-}" = banco ] && [[ "$STATE" = completed* ]]; then
        ESITO="$(mktemp -d)"
        trap 'rm -f "$INDEX" "$ESITO/esito.json" "$ESITO/riepilogo.txt"; rmdir "$ESITO"' EXIT
        if gh run download "$RUN" -R "$REPO" -n esito-banco -D "$ESITO" && [ -s "$ESITO/riepilogo.txt" ]; then
            cat "$ESITO/riepilogo.txt"
        else
            echo "Esito del lavoro finale non disponibile: ${URL}"
            if [ "$STATE" = "completed success" ]; then exit 2; fi
        fi
    fi
    case "$STATE" in
        "completed success") echo "Esito: VERDE ${URL}"; exit 0 ;;
        completed*)
            echo "Esito: ROSSO (${STATE#completed }) ${URL}"
            gh run view "$RUN" -R "$REPO" --json jobs --jq '.jobs[] | "Job \(.name): \(.conclusion)", (.steps[] | select(.conclusion == "failure") | "Passo rosso: \(.name)")' 2>/dev/null || true
            gh run view "$RUN" -R "$REPO" --log-failed 2>/dev/null | tail -40 || true
            exit 1 ;;
        *) echo "Esito: NESSUNO dopo ${MINUTI} minuti (stato: ${STATE}) ${URL}"; exit 3 ;;
    esac
fi
echo "Esito: gh run list -R Sacrifar/pathfinder-2e-app-ita-ci -b ${BRANCH}"
