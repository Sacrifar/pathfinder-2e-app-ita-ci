# Revisione #661 — Specializzazione nelle Armi della seconda classe (Classe Doppia)

Branch `claude/fix-qa-specializzazione` (ff4842345), base `lavoro/migliorie-6` a 7c9d8e523. Due commit, 3 file di codice + report.

## Esito

**Approvata. 0 alte, 0 medie, 0 basse.** Due note facoltative in fondo, nessuna bloccante.

## 1) Massimo, non somma: regola

Corretto. Il Player Core lo dice in generale, quindi la lettura del delegato ha una fonte:

- Player Core (`PF 2e - Player Core.txt`, ~riga 30686, «Duplicate Effects»): quando sei soggetto alla stessa cosa più volte si applica una sola istanza, quella di livello o rango più alto. La Specializzazione nelle Armi data da due classi è lo stesso privilegio due volte: vale una sola volta, il valore migliore.
- Stessa logica scritta esplicitamente dove il gioco la ripete: Player Core 2 (~riga 10758 e 10760, alchimia avanzata e fiale versatili da più fonti: «use the highest number [...] rather than adding them together»), e la Classe Doppia stessa per le competenze («use the highest proficiency granted», citata in `secondaryClassView.ts`).
- Il report del delegato dice «nessuna frase esplicita nei .txt»: la frase c'è (Duplicate Effects). Da aggiungere al commento se si vuole, non cambia il codice.

Il massimo è calcolato livello per livello sulle due tabelle (`CLASS_SPEC_LEVELS`), quindi le combinazioni con soglie diverse (Guerriero 7/15 + Guardiano 11/17, incantatore 13 senza Superiore) danno sempre il migliore per quel livello e quel grado. Verificato sul codice: `Math.max` su `calculateWeaponSpecializationBonus` per ciascuna classe, nessuna somma.

## 2) Variante spenta, builder-mode, livello

- Variante spenta: `getActiveSecondaryClassId` restituisce `undefined` senza `variantRules.dualClass`, con seconda classe assente o uguale alla prima → si legge solo `classId`, come prima. `hasClassFeatureOf` passa da `activeSecondClassView` → `secondaryClassModalView` → stesso cancello. Test presenti per entrambi.
- Builder-mode: nulla viene salvato, il bonus si calcola a ogni lettura dal livello del personaggio (`character.level || 1`). Scendere sotto la soglia toglie il bonus, risalire lo rimette. Test 6°→7°→6°.
- Livello: è quello del personaggio per entrambe le classi (Classe Doppia: un solo livello). Corretto.

## 3) Proiezione nella finestra della seconda classe

Nessuna vista costruita su un'altra vista.
- `getWeaponSpecializationDamage` non costruisce viste: legge `classId` e `getActiveSecondaryClassId`. Sulla proiezione (`secondaryClassModalView`: classi scambiate, `variantRules` copiate con lo spread) il secondo id è la prima classe, quindi il valore nella finestra è lo stesso della scheda. Test su entrambi i rami della proiezione: seconda classe incantatrice (`secondaryClassView`, Guerriero + Mago) e non incantatrice (`markProjection` diretto, Mago + Guardiano).
- `fighterWeaponSpecialization.ts` usa `hasClassFeatureOf` → `classViews`, che su una proiezione non chiama `activeSecondClassView` (`isProjection` → `undefined`): risponde solo per la classe della proiezione. Nella finestra del Guerriero come seconda classe `classId` è il Guerriero → vero. Nessuna vista di vista.

## 4) Import `weaponSpecialization → secondaryClassView` e chunk di avvio

Nessun dato nuovo all'avvio (verifica statica).
- `weaponSpecialization` è importato solo da `pf2e-math`, `monkWeapons`, `fighterWeaponSpecialization`, nessuno dei quali è in `main.tsx`/`App.tsx`. `pf2e-math` importa già il barile `../data`.
- `secondaryClassView` era già nella stessa chiusura: lo importano `recalcDefenses.ts` (importato da `characterRecalculator.ts`), `focusCalculator.ts`, `spellSources.ts`. Le sue dipendenze (`spellSlotProgression`, `classMetadata`, `dormantSlots`, `preparedSlots`, `projectionMark`) non fanno letture di dati a livello di modulo nelle righe di import viste.
- Cicli: il delegato ha lanciato `importCycles` e `moduleInitOrder`, verdi.
- **Non lanciato**: `gameDataModuleScan` (suite isolata; anche il delegato non l'ha lanciato). Lo copre `test:guardie`/`test:isolated` al giro del coordinatore.

## 5) Test

Significativi. 13 test in `weaponSpecialization.dualClass.test.ts`, 11 visti rossi prima del fix (elencati nel report, plausibili sul codice di base: i livelli venivano solo da `classId`).
- Coprono: i due ordini del caso QA (Mago + Pistolero, Mago + Guerriero), variante spenta, soglia del builder, Superiore dalla seconda classe, non-cumulo (Guerriero + Guardiano 17° leggendario = +8), classe senza specializzazione (Esemplare), proiezione su entrambi i rami, danno vero del Colpo su personaggio ricalcolato (`getWeaponDamageParts().specialization`, spada lunga e moschetto), e i booleani della finestra del Guerriero.
- Il test «ogni classe col Mago» calcola l'atteso con la stessa funzione sul personaggio a classe singola: è una proprietà (simmetria + massimo), non un valore indipendente, ma i valori assoluti sono fissati dagli altri test. Va bene così.
- Le due attese corrette da +3 a +2 (spada lunga a esperto senza gruppo di maestria) sono coerenti con il QA (1d8+6 = For 4 + 2) e con l'altro ordine delle classi nello stesso test.

## Note facoltative (non rilievi)

- N1: nel commento di `getWeaponSpecializationDamage` si può citare Player Core «Duplicate Effects» come fonte del non-cumulo, al posto di «lettura del delegato» nel report.
- N2: `getMonkWeaponSpecialization` beneficia del fix ma non ha un test Classe Doppia dedicato; passa dallo stesso lettore già testato.
- Lo snapshot K1: aggiornato nel commit c567fe635, vedi la sezione «Aggiunta».

## Aggiunta: snapshot K1 (c567fe635, intervallo 7c9d8e523..05209a1f5)

**Approvato, 0 rilievi.** Il diff testuale (≈3.500 righe tolte) inganna: le chiavi nuove sono inserite in ordine e git allinea male i blocchi. Confronto per chiave (JSON vecchio contro nuovo, script node nello scratchpad):
- chiavi 259 → 282: **23 aggiunte, 0 tolte, 0 cambiate** (confronto `JSON.stringify` per chiave). Il conto del delegato è giusto.
- Tutte le 23 hanno un solo Colpo, il pugno (`0:fist`). Nessuna fixture nuova è un Guerriero come seconda classe sopra il 7°: lo snapshot non mette alla prova il fix della #661 (non era il suo scopo).

Verifica a campione sulle regole (pugno: 1d4 contundente, il modificatore di Forza al danno; Specializzazione +2/+3/+4 da esperto/maestro/leggendario, Superiore ×2; Guerriero 7°/15°, incantatori 13° senza Superiore):

| Fixture | Classe e livello | For | Grado pugno | Atteso | Snapshot |
|---|---|---|---|---|---|
| DC2 | Guerriero + Mago 5° | 19 → +4 | esperto | 1d4+4 (spec. dal 7°) | 1d4+4 ✓ |
| N259 | Guerriero 8° | 10 → +0 | esperto | 1d4+2 | 1d4+2 ✓ |
| Q60 | Guerriero 12° | 20 → +5 | esperto | 1d4+7 | 1d4+7 ✓ |
| TG1 / TG2 | Guerriero 14° | 20 → +5 | maestro (Leggenda delle Armi al 13°) | 1d4+8 (Superiore dal 15°) | 1d4+8 ✓ |
| GC2 | Druido 12° | 16 → +3 | esperto | 1d4+3 (spec. dal 13°) | 1d4+3 ✓ |
| GC1 / TG3 | Chierico 16° | 18 → +4 | esperto | 1d4+6 | 1d4+6 ✓ |
| Q262 | Animista 20° | 19 → +4 | esperto | 1d4+6 (niente Superiore) | 1d4+6 ✓ |

Gli altri (incantatori 5°-8° a For 10, Rianimatore 5°/8°, Evocatore 7°) hanno solo la Forza, coerente con la soglia 13. I gradi del pugno sono quelli salvati nelle fixture, non li ho ricontrollati classe per classe contro le progressioni.

## Comandi eseguiti

- Aggiunta K1: `git show` dei due `strikeDamage.json` nello scratchpad e confronto per chiave con node; letti livello, classi, caratteristiche e gradi del pugno di 7 fixture (`scripts/qa/fixtures/` a 05209a1f5).

- `git fetch` del branch, `git diff 7c9d8e523...origin/claude/fix-qa-specializzazione`, `git show`/`git grep` su `secondaryClassView.ts`, `classFeatureOf.ts`, `weaponSpecialization.ts`, `fighterWeaponSpecialization.ts`, `monkWeapons.ts`, `pf2e-math.ts`, `recalcDefenses.ts`, `characterRecalculator.ts`.
- grep nei manuali .txt («duplicate effects», «more than one source»), lettura di Player Core ~30670-30720.
- Nessun test lanciato (revisione in sola lettura, branch non estratto).

## Da ricontrollare nel browser

- Mago + Pistolero (Cecchino) 9°, Moschetto a pietra focaia: la carta del Colpo mostra «1d6 + 3» di specializzazione come Pistolero + Mago. 1440 e 375, IT.
- Mago + Guerriero 9°, spada lunga: specializzazione +2 come Guerriero + Mago; abbassando al 6° sparisce, risalendo al 7° torna. 1440, IT.
- Mago + Guerriero 9° con la variante Classe Doppia spenta: nessuna specializzazione sul Colpo.
- Mago + Guerriero 9°: finestra del Guerriero (seconda classe), sezione Specializzazione nelle Armi con il bonus +2; stessa cifra della carta del Colpo.
- Guerriero + Guardiano 17°, arma leggendaria: specializzazione +8 sulla carta, non +16.
