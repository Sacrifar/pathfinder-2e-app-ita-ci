# Fix formule N1-N4 (lotto controlli L5)

Branch di lavoro: `claude/fix-formule-9ec782` (base `test/controlli-audit` 3315a4cb). Coordinatore: "Coordinamento progetto illimitato".

## Esito
- **N1, N2, N3, N4 corretti**: gli `it.fails` di `src/audit/formulas.audit.test.ts` sono ora `it` verdi.
- Baseline `src/audit/formulas.baseline.json` riscritta con `AUDIT_UPDATE_BASELINE=1`: da `{malformed-extraction 32, unresolved-arithmetic 5, unresolved-max 26, unresolved-ternary 17, heighten-unparsed 1}` a `{heighten-unparsed 1}` (voluto, Purging Toxins). WHY aggiornato: tolte le 4 voci ormai a zero.
- **Punto 3 (Flagello) fatto**: voce Bane/Flail con stato nuovo `voluto` e motivo "Decisione utente 2026-11-13…"; `_commento` della whitelist aggiornato. Il coordinatore ("Coordinamento progetto illimitato") ha autorizzato esplicitamente di aggiungere lo stato `voluto` e di modificare `src/data/i18n/nomiDuplicati.test.ts` (solo lista degli stati ammessi + aspettativa Flagello = unica voce non legacy, stato `voluto`). Test: `nomiDuplicati.test.ts` 10/10.
- **Da segnalare**: `docs/GLOSSARIO-IT.md` riga 182 descrive gli stati della whitelist (`bug-candidato`…) e non nomina `voluto`: non toccato, da aggiornare a cura del coordinatore.

## Cosa è cambiato (`src/utils/pf2e-math.ts`)
- `simplifyFoundryFormula`: `ternary(...)` e `max/min(...)` sono dentro il ciclo di passate (da 6 a 12), che risolve prima l'argomento più interno: ternary annidati (N1) e `max(a, floor(...))` (N2) si riducono in più passate. `max/min` accettano aritmetica semplice per lato (`max(8,0-4)`, `max(2,-4*2+2)`) e lati negativi. Tolte le parentesi attorno a un numero nudo dopo `, ( * / + -` e non seguite da `d<n>` (`2*(2)` → `2*2`, `max(1,(0))` → `max(1,0)`), N3. `@actor.system.abilities.<x>.mod` è sostituito come `@actor.abilities.<x>.mod` (Binds That Tie).
- `extractDamageFromDescription`: la chiusura di `@Damage[...]` si trova contando le parentesi quadre (prima `[^\]]+` si fermava alla prima `]`); i gruppi `[tipo]` sono tolti dall'interno verso l'esterno (prima si tagliava da `[` a fine), e `(1)` diventa `1` (N4). Effetto collaterale voluto: `2d6[fire]+1` ora tiene il `+1` (prima lo perdeva).

## Giro 2 (revisione opus, 3 minori)
1. `evalArithmetic` normalizza i segni (`--`→`+`, `+-`→`-`): togliere le parentesi a un negativo dopo un `-` dava `5--1` (SyntaxError, formula mai risolta). Prova: `(@actor.level-(@actor.abilities.str.mod))d6` a L5 con For 8 → `6d6`.
2. `extractDamageFromDescription`: la scansione per profondità si ferma al prossimo `@<Nome>[` o `<`; per il tag rotto ricade sul vecchio comportamento (fino alla prima `]` se c'è prima dello stop). Prova: `@Damage[1d6[fire] testo @Damage[2d6[cold]]` → `['1d6','2d6']`, mai HTML.
3. Testo su Rotten Slurry corretto (sotto). Il caso `(2)` a inizio stringa non è toccato (seguito annotato dal coordinatore).

## Prove
- `src/audit/formulas.audit.test.ts` N1-N4 verdi (valori attesi già scritti dal L5).
- Nuovi test in `src/utils/pf2e-math.test.ts`: ternary a due e tre livelli (rami vero e falso), `max(3,floor(...))` a L4/L10/L11, `max(1,-1)`, Spike Skin L1/L20 (2 / 14), Roar Mimicry L1/L20 (8d6 / 16d6), `min`, `2*(For)` = 4 (anche con `system.`), `@Damage[(1[splash])[cold]]` → `1`, più tipi e `|options`.

## Comandi e risultati
- `npx vitest run src/utils/pf2e-math.test.ts` → 18/18.
- `npx vitest run src/utils/impulseRollModifiers.test.ts penaltyStacking.test.ts damageBreakdown.test.ts spellRollModifiers.test.ts` → 4 file, 166/166 (include il property test del cumulo).
- `npx vitest run src/audit/formulas.audit.test.ts --config vitest.audit.config.ts` → 14/14.
- `npx tsc -b` pulito; `npx eslint` sui 3 file toccati pulito.

## Raggiungibilità dall'interfaccia (senza browser)
- `ImpulsePanel.tsx:546`: raggiungibile. Le parti d'impulso nascono da `extractImpulseDamageParts` (parser proprio, non toccato) e poi passano da `simplifyFoundryFormula`: Spike Skin (N2) prima restava `max(2,-4*2+2)`, ora `2` / `14`.
- `SpellsPanel.tsx:880`: raggiungibile per gli incantesimi senza `damage` nei dati con `@Damage` nella descrizione (usa `extractDamageFromDescription` + `simplifyFoundryFormula`); non verificato quali incantesimi reali cadano in questo ramo.
- N1/N3/N4 colpiscono per lo più talenti/azioni/bombe: non risultano percorsi UI che li mostrano oggi (non verificato).

## Rotten Slurry
Nessun refuso nel dato: `rotten-slurry.json` riga 15 è bilanciato (verifica del coordinatore, giro 2). Il finding `malformed-extraction` di Rotten Slurry era lo stesso difetto N4 (estrazione di `(…[splash])[tipo]`) e sparisce con la nuova estrazione. Dati ed errata non toccati, nessun errata necessario.

## Da ricontrollare nel browser
- Scheda di un Cineticista con Spike Skin: la card dell'impulso mostra danni `2` a L1 e `14` a L20 (non più la formula grezza).

## Non verificato
Suite completa, `validate:data`, browser (da brief).

## Decisioni richieste
Nessuna aperta. Solo il rimando al glossario (sopra).
