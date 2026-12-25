# Seconda classe (Dual Class), PR 6: gradi, PF, abilità iniziali, talenti di abilità e aumenti del Ladro

## Esito
Fatto. Con la Classe Doppia accesa la seconda classe conta come la prima per:
- gradi e competenze iniziali e a ogni livello (tiri salvezza, Percezione, armature, difesa senza armatura, armi): per ogni statistica vale il grado più alto delle due classi;
- PF per livello: solo il valore più alto;
- CD di classe: la seconda classe ha la sua CD, con il suo grado e la sua caratteristica chiave;
- abilità iniziali: quelle automatiche di entrambe le classi, più il numero maggiore di abilità aggiuntive;
- talenti di abilità e aumenti di abilità: ai livelli di entrambe le classi, uno solo per livello (il Ladro come seconda classe dà talento e aumento anche ai livelli dispari).

La regola (GMG pp. 192-193): si prende tutto da ogni classe tranne PF e abilità iniziali. Per ogni statistica vale il grado più alto. I PF sono solo quelli più alti. Per le abilità iniziali valgono quelle automatiche di entrambe le classi più il numero maggiore di aggiuntive. Il Ladro dà il talento di abilità e l'aumento in più ai livelli in cui l'altra classe non li dà. Con la variante spenta resta solo la prima classe, e le scelte fatte per la seconda restano salvate (invariante del builder).

La PR sta **sopra la #638** (PR 5), che sta sopra #633, #628, #625 e #623: va unita dopo di loro.

## File e comportamento
### Gradi, PF e CD (commit 29311eef6)
- `src/utils/secondClassStats.ts` (nuovo):
  - `withSecondClass(character, step, merge)`, l'involucro unico. Esegue un passo del ricalcolo anche sulla vista della seconda classe (`secondaryClassModalView`) e fonde i due risultati col grado più alto. Su una proiezione esce subito, così non ricorre;
  - le fusioni `mergeSavesAndPerception`, `mergeArmorProficiencies` (lista più `armorClass.proficiency`) e `mergeWeaponProficiencies`;
  - `secondClassDCEntries`: aggiunge a `classDCs` la voce della seconda classe, con `classType` uguale al nome inglese della classe e `dedicated: true`. La caratteristica chiave si ricava con `resolveClassKeyAbility` sulla vista.
- `src/utils/characterRecalculator.ts`: tiri salvezza e Percezione, armature e armi passano da `withSecondClass`; dopo la CD di classe si aggiunge `secondClassDCEntries`.
- `src/utils/recalcDefenses.ts` (`recalculateHP`): PF per livello = massimo delle due classi, se la seconda è attiva.
- `src/utils/qaFixtures.test.ts`: il controllo dei PF delle fixture usa il massimo delle due classi per le fixture DC.
- Fixture `DC1`, `DC2` e `DC3` rigenerate: cambiano solo PF, tiri salvezza, Percezione e `classDCs`.

### Abilità iniziali, talenti di abilità e aumenti (secondo commit)
- `src/utils/levelingSchedule.ts`:
  - nuovo `getCharacterSkillIncreaseLevels(character)`, l'unica fonte dei livelli degli aumenti di abilità del personaggio: unione ordinata dei livelli delle due classi. Lo usano il piano (`levelSections.ts`), la stampa (`printLevels.ts`) e il ricalcolo (`recalcAbilitiesSkills.ts`);
  - `getAllFeatSlotsUpToLevel`: slot di talento di abilità anche ai livelli della seconda classe attiva, uno solo per livello.
- `src/utils/secondClassSkills.ts` (nuovo):
  - `getSecondClassTrainedSkills(character)`: le abilità che la seconda classe addestra gratis, calcolate sulla sua vista con le stesse funzioni della prima. Sono le abilità fisse, la scelta di livello 1, la specializzazione (racket, stile, metodologia…), la stirpe, l'epiteto e Warrior of Legend;
  - `getAdditionalStartingSkills(character)`: il numero maggiore di abilità aggiuntive delle due classi (il Vendicatore conta 3).
- `src/utils/skillTrainingSlots.ts`: le abilità della seconda classe entrano tra quelle concesse dalla classe (quindi anche nel conteggio delle sovrapposizioni con il background). Gli slot aggiuntivi vengono da `getAdditionalStartingSkills`.
- `src/utils/recalcAbilitiesSkills.ts`: addestra le abilità della seconda classe.
- `src/types/character.ts`: campo nuovo `secondaryClassSkillChoice`, la scelta di abilità di livello 1 della seconda classe (Guerriero: Acrobazia o Atletica).
- `src/utils/secondaryClassView.ts`: nella vista le due scelte di abilità si scambiano, come classi e specializzazioni; `fromProjection` le rimette al loro posto.
- `src/utils/featurePlanChoices.ts`: riga del piano `second-class-skill` sotto la riga della seconda classe, con l'etichetta già esistente `builder.classSkillChoice` («Abilità di classe (scegline una)»).
- `src/utils/characterSelections.ts` (`applySecondaryClassSelection`): cambiando la seconda classe, la sua scelta di abilità si azzera, come la sua specializzazione.
- Abilità fisse che non passano dalla lista delle abilità normali, anche dalla seconda classe:
  - Lore fissa della classe (`classLore`: Comandante, Conoscenze della Guerra, col suo grado per livello): `getSecondClassLore` in `secondClassSkills.ts`, grado da `classLoreRank` (estratto da `resolveLoreSkills` in `ancestryBackgroundEffects.ts`, stessa regola per le due classi);
  - abilità della divinità del Chierico e del Campione: `hasClassOrActiveSecondClass` in `recalcAbilitiesSkills.ts`.
- `src/components/desktop/SkillTrainingModal.tsx`: le abilità della seconda classe contano tra quelle già concesse (come specializzazione e stirpe), quindi non si offrono e restano addestrate all'applicazione.
- `src/utils/featSlotUsage.ts` (`isSecondClassOnlySkillFeat`, dentro la regola unica `isInactiveArchetypeFeat`): con la Classe Doppia spenta, un talento di abilità scelto a un livello in cui solo la seconda classe dà il talento (Guerriero + Ladro, livello 3) resta nella lista ma non conta, come il talento dello slot della seconda classe; riaccesa torna. Nella scheda Talenti la nota è «Inattivo: Classe Doppia disattivata» (`FeatsPanel.tsx`). `characterHasFeatId` (`featIdMatch.ts`) passa anche le classi alla regola, così i rilevatori lo vedono spento.
- `src/utils/secondClassStats.ts` (`refreshSecondClassDCAbility`) e `characterRecalculator.ts`: dopo il passo degli incantesimi della seconda classe si riallinea la caratteristica della sua CD. Lo Psichico non ha opzioni di caratteristica chiave nei dati e la prende dal suo blocco di incantesimi; al primo ricalcolo il blocco della seconda classe nasce dopo il passo della CD, e la voce prendeva la spinta di classe della prima classe (Guerriero + Psichico: Forza, poi Intelligenza al ricalcolo successivo). Si riallinea solo la caratteristica: il grado può essere stato alzato dai talenti nel frattempo. L'ha trovato il test esistente `projectionMark.test.ts` («una finestra che non cambia nulla lascia il personaggio identico»).
- Fixture `DC2` (Arcano addestrato dal Mago) e `DC3` (Intimidire e Occultismo dalla stirpe aberrante) rigenerate; `DC1` non cambia (Religione era già addestrata).
- Fixture `SS3` (Mago + Stregone aberrante, livello 8, arrivata con `lavoro/migliorie-6`) rigenerata dopo l'unione: con le regole di questa PR prende Intimidire e Occultismo dalla stirpe aberrante, Tempra esperta (Robustezza Magica dello Stregone al 5) e la CD dello Stregone (`dedicated`). Test mirati (fixture, due guardie, `secondClassSkills`, `secondClassStats`): 5 file, 2725 verdi, 30 saltati.

## Comandi eseguiti (con risultato)
- `npx tsc -p tsconfig.json --noEmit`: pulito.
- `npx eslint` su tutti i file toccati: pulito, a parte un avviso preesistente (`FeatsPanel.tsx:145`, dipendenze di `useMemo`).
- Area finale, dopo le correzioni dell'advisor: `featSlot*`, `featIdMatch`, `FeatsPanel*`, `innateSpellSources`, `ancestryBackgroundEffects*`, `lore*`, `recalc*`, `skill*`, `secondClass*`, `secondaryClass*`, `projectionMark`, `qaFixtures`, `levelSections*`, `characterRecalculator*`, `freeArchetype*`, `archetype*`, `SkillTraining*`, `skillTraining*`, `commander*`, `cleric*`, `champion*`, `levelingSchedule`, `printLevels`, `featurePlanChoices*`, `characterSelections`, `ClassModalHost*`: 80 file, 3366 verdi, 30 saltati.
- `npx vitest run` (`maxForks=2`):
  - `secondClassStats.test.ts` (23) e `secondClassSkills.test.ts` (13), nuovi: verdi;
  - fixture rigenerate con `QA_FIXTURES_WRITE=1`, poi ricontrollate: 2425 verdi, 30 saltati;
  - fixture (`qaFixtures.test.ts`) dopo il primo commit: 2425 verdi;
  - area, dopo l'ultima correzione: `levelSections*`, `skillTrainingOverLimit`, `characterRecalculator*`, `characterSelections`, `featurePlanChoices*`, `levelingSchedule`, `printLevels`, `projectionMark`, `qaFixtures`, `secondClass*`, `secondaryClass*`, `skillTraining*`, `SkillTraining*`, `ClassModalHost*`, `classDC*`, `psychic*`: 28 file, 2732 verdi, 30 saltati (già presenti in `qaFixtures`);
  - abilità, stampa e Ladro: `skill*`, `recalc*`, `classTrainedSkills`, `specializationSkills`, `bloodlineSkills`, `Skill*`, `print/*`, `print*`, `rogue*`, `levelUp*`, `MobileCharacterSheet*`: 39 file, 438 verdi.
- `audit:effects`, suite completa e build: non lanciati in locale (CI).
- test:guardie: vedi in fondo.

## Checklist
1. Test rosso prima del fix: sì (sezione sotto).
2. Stringhe in entrambe le lingue: nessuna stringa nuova (la riga del piano riusa `builder.classSkillChoice`).
3. Nomi inglesi nell'interfaccia: no.
4. Slug e `_id`: n.a. (classi per nome con `getClassIdByName`).
5. Livello: gradi, slot e aumenti seguono il livello; nulla si cancella (variante spenta: gli aumenti dei livelli solo del Ladro restano salvati e tornano a contare riaccendendola, test).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: si salva solo `secondaryClassSkillChoice`; gradi, PF, CD, abilità e calendario si ricalcolano.
8. Desktop e mobile: stesso piano (`buildLevelSections`, `getFeaturePlanChoices`) e stesso ricalcolo.
9. Doppia applicazione: un grado ottenuto da tutte e due le classi conta una volta (massimo, non somma); i livelli dei talenti e degli aumenti sono un'unione, uno per livello (test fino al 20).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: GMG pp. 192-193 (esempio Chierico/Ranger riprodotto nel test).
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (elenco sopra).
15. Tutte le strade dello stesso dato: ricalcolo, piano, stampa, conteggio degli slot di addestramento, segnalazione delle scelte oltre il limite, cambio della seconda classe, variante spenta e riaccesa, i due ordini delle classi.
16. Collisioni: la voce della CD della seconda classe ha `classType` col nome della classe e `dedicated: true`, come le CD delle Dedizioni; la scelta di abilità della seconda classe ha un campo suo e non tocca `classSkillChoice`.

## Test visti rossi prima del fix
- Senza le fusioni di `withSecondClass`: 19 test su 22 di `secondClassStats.test.ts` (l'oracolo: personaggio doppio = massimo dei due personaggi a classe singola, nei due ordini).
- Senza il massimo dei PF: il test dei PF Mago + Barbaro. Senza `secondClassDCEntries`: il test della CD del Ladro.
- Senza la seconda classe in `getSecondClassTrainedSkills`, `getAdditionalStartingSkills` e `activeSecondClass` (segnaposto temporanei, poi tolti): 8 test su 9 di `secondClassSkills.test.ts`. Resta verde il controllo al negativo («la scelta della prima classe resta della prima»).
- Con segnaposti temporanei (poi tolti, grep `PROVAROSSO` vuoto): senza `getSecondClassLore` il test della Lore del Comandante; senza la seconda classe in `hasClassOrActiveSecondClass` il test dell'abilità della divinità; senza `isSecondClassOnlySkillFeat` il test del talento di abilità del livello 3; senza le abilità della seconda classe in `getSpecializationGrants` il test della sovrapposizione Chierico + Campione.
- Senza `refreshSecondClassDCAbility` (segnaposto temporaneo, poi tolto): «Guerriero + Psichico: la CD dello Psichico…» (`'str'` invece di `'int'`) e, prima della correzione, il test esistente di `projectionMark.test.ts` su Guerriero + Psichico.

## Da ricontrollare nel browser
Ogni riga va fatta a 1440 e a 375 px, in IT e in EN.
1. **Fixture `DC2-guerriero-mago-L5.json` (Guerriero + Mago), scheda.** Atteso: due CD di classe, quella del Guerriero (Forza) e quella del Mago (addestrato, Intelligenza); Arcano addestrato (abilità fissa del Mago); PF 68 (10 per livello del Guerriero, il Mago non li cambia). Spenta la Classe Doppia: la CD del Mago e Arcano spariscono, i PF restano 68.
1a. **Fixture `DC1-mago-chierico-L5.json` (Mago + Chierico), scheda.** Atteso: PF 58 (8 per livello del Chierico); spenta la Classe Doppia scendono a 48 (6 del Mago); nessun tiro salvezza e non la Percezione salgono spegnendo la variante; CD del Chierico con Saggezza.
1b. **Personaggio nuovo Guerriero + Psichico (Classe Doppia accesa).** Atteso: la CD dello Psichico usa Intelligenza o Carisma (secondo la mente subconscia), mai la Forza, già subito dopo la scelta della seconda classe.
2. **Stessa fixture, piano livello 1.** Atteso: sotto la riga della seconda classe nessuna riga «Abilità di classe (scegline una)» (il Mago non ha scelte); con le classi invertite (Mago + Guerriero, scegliendo il Guerriero come seconda classe) la riga c'è, con Acrobazia e Atletica; scelta Atletica, nella scheda Atletica è addestrata.
3. **Personaggio nuovo Guerriero + Ladro (racket Ladro) livello 6.** Atteso: talento di abilità a ogni livello da 1 a 6 (uno per livello); aumento di abilità a ogni livello da 2 a 6 (il Guerriero li ha solo ai livelli 3 e 5); nella finestra dell'addestramento iniziale 7 abilità aggiuntive (+ Int), Furtività e Latrocinio già addestrate.
4. **Stesso personaggio, Classe Doppia spenta.** Atteso: talenti di abilità solo ai livelli pari; aumenti solo ai livelli 3 e 5; un aumento già scelto al livello 2, 4 o 6 resta salvato ma non conta; le abilità iniziali scelte oltre le 3 + Int del Guerriero sono segnalate oltre il limite; riaccesa, tutto torna.
4b. **Stesso personaggio, Classe Doppia accesa, talento di abilità scelto al livello 3; poi variante spenta.** Atteso: il talento resta al livello 3 come riga senza slot; nella scheda Talenti è segnato «Inattivo: Classe Doppia disattivata» (EN «Inactive: Dual Class is off»); riaccesa, torna nello slot del livello 3 e la nota sparisce.
4c. **Personaggio nuovo Guerriero + Comandante livello 7.** Atteso: Conoscenze della Guerra (Warfare Lore) maestro; spenta la variante sparisce.
4d. **Personaggio nuovo Guerriero + Chierico (dottrina a scelta) con una divinità.** Atteso: l'abilità della divinità addestrata; spenta la variante torna non addestrata (se nessun'altra fonte la dà).
5. **Stampa, pagina dei livelli, Guerriero + Ladro.** Atteso: gli aumenti di abilità ai livelli del Ladro compaiono.

## Decisioni e limiti (per il coordinatore)
- **Miglioramenti di grado dei tiri salvezza** (`saveDegreeUpgrades`, privilegi tipo Evasione o Volontà Ferrea della seconda classe): alla PR 7, insieme agli altri privilegi.
- **Sistemi che leggono la CD di classe** (per esempio le CD dei privilegi della seconda classe): alla PR 7.
- **Sovrapposizioni:** un'abilità automatica di tutte e due le classi, o della seconda classe e del background, dà uno slot di sovrapposizione come già succedeva tra classe e background (`getTrainingGrants` le include). Il GMG non lo dice in modo esplicito: è la lettura coerente con la regola generale delle sovrapposizioni.
- **Variante spenta:** gli aumenti di abilità ai livelli solo del Ladro restano salvati ma non contano; il talento di abilità di un livello solo del Ladro diventa una riga senza slot ed è inattivo (non conta) finché la variante non torna. Un talento di abilità rimasto senza slot dopo un **cambio di classe** resta invece attivo, come prima: la regola nuova vale solo quando la seconda classe salvata dà il talento a quel livello.
- **Lore delle apparizioni dell'Animista come seconda classe** (`getApparitionLoreProficiencies` guarda solo la prima classe): è un privilegio, va alla PR 7 con gli altri.
- **Strade della pagina che declassano le abilità** (`CharacterSheetPage.tsx`, riduzione dell'Intelligenza): usano solo le abilità della prima classe per proteggere quelle concesse, ma finiscono con `recalculateCharacter`, che ricostruisce le abilità da zero con anche quelle della seconda classe: nessun effetto visibile, non toccate.
- **Codice morto, preesistente:** `calculateMaxHP` / `ensureValidHP` in `pf2e-math.ts` non sono usati dal ricalcolo; non toccati.

## Lezioni / candidati
Nessuna lezione nuova.

## Advisor
1. Prima di scrivere (sul disegno dell'involucro `withSecondClass` e dell'oracolo dei gradi): seguito.
2. Prima di dichiarare finito. Cambiato:
   - grep dei lettori rimasti sulla sola prima classe: trovati e corretti la Lore fissa della classe, l'abilità della divinità del Chierico e del Campione, la finestra dell'addestramento; dichiarate le Lore delle apparizioni (PR 7) e le strade della pagina che finiscono col ricalcolo;
   - test nuovi per Lore, divinità e sovrapposizione Chierico + Campione (la sovrapposizione era affermata e non provata);
   - talento di abilità di un livello solo del Ladro con la variante spenta: ora inattivo con la regola unica, invece di restare attivo senza slot;
   - ricetta 1 del browser rifatta con attesi che cambiano davvero con la seconda classe (la Volontà del Guerriero al livello 5 è già esperta);
   - il campo nuovo `secondaryClassSkillChoice` è dove è `secondaryClassSpecializationId`, tranne i talenti concessi dalla specializzazione e le fixture (non servono).

test:guardie (su 264f051c5, con #633, #638 e `lavoro/migliorie-6` 4d74a5749 dentro, checkout pulito): tutta verde in 447 s (principale 82 file, 4715 verdi e 30 saltati; audit 12 file, 160; isolati 2 file, 7). `check:delegato` senza `--audit`: ESITO VERDE (`tsc -b` 0 errori, fixture QA verdi, chiavi i18n allineate, dati intatti).
