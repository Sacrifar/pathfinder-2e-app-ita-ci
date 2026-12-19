# fix-audit-a: due audit rossi dopo il QA n265

Base `origin/lavoro/migliorie-6` = `61a3a4644`, branch `claude/fix-audit-a`.

## Esito

Nessuno dei due rossi è una regressione del codice dell'app, e nessuno viene dai fix del QA n265. In tutti e due l'effetto passa oggi per un'altra via che l'audit non guarda. Sono cambiate solo le liste note degli audit, più quattro casi di test.

## Cause

### 1. `sceltaTalenti`, C20: «spariti» quattro Dedizioni

- **Commit:** `1da65c5d8` (13/12, «Lore fisse delle Dedizioni e "esperto se lo eri già"»). Provato: a `1da65c5d8~1` la copertura vede tutti e quattro, a `1da65c5d8` nessuno. I sospetti (`a6bde83d7`, `77172c527`, `551737a81`, `75aa89396`) non c'entrano.
- **Meccanismo:** Bright Lion, Lion Blade, Magic Warrior e Student of Perfection hanno ora una concessione curata `up('@ownSkill')` (`src/data/featSkillGrants.ts`), che addestra l'abilità scelta (esperto se lo era già). L'unica regola che aspetta la scelta è l'ActiveEffectLike «addestrato»: toglierla non cambia più niente.
- **Non è la scelta persa:** nel dump i quattro stanno in `nomiAVuoto` senza «(scelta non fatta)».
- **Correzione:** tolti da `KNOWN_PROVEN` con il motivo nel commento (151 → 147 provati, `KNOWN_WAITING` resta 256).
- **Buco chiuso con un test:** C20 toglie regole, non concessioni, quindi per questi quattro non provava più «prima della scelta niente». In `dedizioniLoreFisse.test.ts` quattro casi nuovi: senza scelta nessuna delle due abilità è addestrata, con la seconda opzione solo quella. «Addestrato / esperto» con la prima opzione c'era già.

### 2. `backgroundHeritage`, parte 1: `FlatModifier(initiative)` non visto

- **Commit:** `80c9049ad` (12/12, Ant Kholo ed Escaped from Time) e `6647b5d24` (12/12, Kanchil). Sono **precedenti** a `83dc09f3f`, che è già rosso: la premessa «dopo `83dc09f3f`» non regge.
- **Prove:** verde a `80c9049ad~1`, due chiavi a `80c9049ad`, tre a `6647b5d24` e a `83dc09f3f`.
- **Meccanismo:** il bonus era una spunta, visibile all'audit nel pannello e nei tiri. Ora è un bonus sempre attivo sul selettore `initiative-<statistica>` (Inganno, Occultismo). La superficie `numeri` dell'audit legge l'iniziativa solo con Percezione, dove il bonus non deve esserci.
- **Effetto giusto:** `initiativeStatistic.test.ts` prova su scheda ricalcolata tutte e tre le fonti: bonus con quella statistica, niente con Percezione e Furtività, nessuna spunta.
- **Correzione:** le tre chiavi in `EXCEPTIONS` di `backgroundHeritage.known.ts` con il motivo.

## File cambiati

- `src/audit/sceltaTalenti.known.ts`: quattro nomi fuori da `KNOWN_PROVEN`.
- `src/audit/backgroundHeritage.known.ts`: un'eccezione con tre chiavi.
- `src/utils/dedizioniLoreFisse.test.ts`: quattro casi.

Nessun comportamento dell'app cambia.

## Regole e casi limite

Nessuna regola o numero dell'app cambia, quindi non c'è una tabella da rendere rossa prima di un fix. I quattro casi nuovi erano verdi da subito (coprono ciò che l'audit non vede più). Skill `diagnosing-bugs` non usata: non c'è un difetto di calcolo; le cause sono provate con la corsa dell'audit prima e dopo il commit.

## Comandi eseguiti

Tutti con `--poolOptions.forks.maxForks=2`, uno alla volta.

| Comando | Risultato |
|---|---|
| `AUDIT_FULL=1` sceltaTalenti, `-t copertura`, prima del fix | rosso, 4 spariti (stesso rosso della CI) |
| come sopra a `1da65c5d8~1` / `1da65c5d8` | verde / rosso |
| `AUDIT_FULL=1` backgroundHeritage con `BH_ONLY` sulle tre fonti, a `80c9049ad~1`, `80c9049ad`, `6647b5d24`, `83dc09f3f` | verde, 2 chiavi, 3 chiavi, 3 chiavi |
| `AUDIT_FULL=1` sceltaTalenti, file intero, dopo il fix | verde, 8/8 (436 s) |
| `AUDIT_FULL=1` backgroundHeritage, file intero, dopo il fix | verde, 7/7 (348 s) |
| `vitest run` dedizioniLoreFisse e initiativeStatistic | verde, 188/188 |
| `npx tsc -b`, `npx eslint` sui tre file | puliti |

Una `git bisect` sull'iniziativa tra `83dc09f3f` e `61a3a4644` ha indicato `aa21c355e` (modale dell'alchimista): sbagliato, perché avevo dato per verde l'estremo «buono» senza provarlo. Provando `83dc09f3f` è risultato già rosso.

## NON verificato

- Audit in modalità normale (campione) e `backgroundHeritageParte2.audit.test.ts`: fuori dai due file concessi.
- `sceltaTalentiSelettore.audit.test.ts` e `obsidianEsporta.audit.test.ts`: leggono le due liste ma non `KNOWN_PROVEN` (il primo usa solo `KNOWN_BUGS` e `KNOWN_QI_CASES`; l'esportazione ricava i conteggi delle eccezioni dal file). Controllato con grep, non lanciati.
- Perché i due rossi siano stati visti solo ora.
- Suite completa, `test:guardie`, `check:delegato`, build: li fa la CI.

## Da ricontrollare nel browser

Niente: l'app non cambia.

## Visto di passaggio

Nell'elenco dei rossi (`audit-rossi-qa265.txt`) ce ne sono altri, fuori da questo brief e non toccati: `k10Matrix` (timeout di 240 s), `k16OccorrenzeParte2` (Muscular Exoskeleton, effetti nuovi), `k16OccorrenzeParte4` (Debilitating Strike), `testoIt` (testi nuovi).

I due rossi nascono il 12 e il 13/12. Si vedono solo con `AUDIT_FULL`: la copertura C20 è `it.runIf(FULL)` e nel modo normale `backgroundHeritage` gira su un campione.

## Decisioni

- Iniziativa registrata come eccezione invece di insegnare all'audit le statistiche: `backgroundHeritageLib.ts` è condivisa con la parte 2 e con il giro dei talenti, che qui non si possono lanciare tutti.
- C20: tolti dalla lista dei provati, senza inventare per l'audit una seconda via di prova.
- **Deviazione:** per provare i commit ho fatto checkout staccati (e una `git bisect`) in questo worktree, con l'albero pulito, poi tornato su `claude/fix-audit-a`. Il brief autorizza solo il branch del lotto.

## Lezione nuova

`docs/lezioni/test-tipi-lint.md`: prima di `git bisect run` prova il comando sui due estremi.

## Candidato strumento

`numbers` di `backgroundHeritageLib.ts` misura l'iniziativa solo con Percezione → per ogni buff su `initiative-<statistica>` leggere anche `getInitiativeCheck` con quella statistica. Così le tre eccezioni si potrebbero togliere.

## Advisor

Due consulti.

1. Prima di scegliere. Ha cambiato tre cose: la prova sperimentale del commit per C20 (prima era solo lettura del codice); i quattro casi «prima della scelta niente»; per l'iniziativa l'eccezione registrata al posto della modifica a `backgroundHeritageLib.ts` che avevo in mente.
2. Prima di consegnare. Diagnosi e codice confermati. Ha fatto correggere nel report un'affermazione non verificata (perché i rossi non fossero emersi prima), controllare chi altro legge le due liste, e scrivere la bisezione sbagliata e i checkout staccati.
