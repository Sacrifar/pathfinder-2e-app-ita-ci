# Lotto A2, effetti dell'armatura con la Forma di Vapore / Corpo d'Aria (sf2-qa1-a2)

## Esito
Fatti i punti 1-4 e due altri effetti dell'armatura trovati con grep (rune di proprietà, regole dell'oggetto armatura) più Mighty Bulwark. Un solo criterio: `isArmorSuppressedByForm` (`acSuppression.ts`). Commit sul branch, nessun push. Esito di `check:delegato --audit`: vedi «Comandi eseguiti».

Testo (Vapor Form, JSON): «It loses any item bonus to AC and all other effects and bonuses from armor, and it uses its proficiency modifier for unarmored defense.» Body of Air usa lo stesso effetto. Le regole Foundry dell'effetto hanno solo la soppressione del bonus di oggetto alla CA (firma già usata dal lotto A). Manuale riletto: Player Core r. 28141-28145 (PF 2e - Player Core.txt), stesso testo.

## File e comportamento
- **1-2. Penalità di prova, Velocità (e rumoroso)**: [inventorArmor.ts](../../src/utils/inventorArmor.ts) `getEffectiveArmorPenalties` (il punto unico già usato da `sheetStats` via `calculateSkills`, DefensePanel, DesktopCharacterLayout, printSheet e `recalcMovementSenses`): con la forma torna 0/0/non rumorosa, come per la forma da battaglia. Nessun altro lettore da toccare.
- **3. Runa resiliente ai TS**: [pf2e-math.ts](../../src/utils/pf2e-math.ts) `calculateSavingThrow`: bonus 0 con la forma. Con il Bonus Progressivo Automatico (ABP) il bonus resiliente è del personaggio, non dell'armatura: non toccato (scelta, da confermare se si vuole diversamente).
- **4. Specializzazione**: [armorSpecialization.ts](../../src/utils/armorSpecialization.ts): lista vuota con la forma (la leggono `recalcDefenses`).
- **5a. Rune di proprietà dell'armatura** (resistenze, es. «Resistente all'Acido»): [recalcDefenses.ts](../../src/utils/recalcDefenses.ts), ignorate con la forma.
- **5b. Regole dell'oggetto armatura** (76 armature con `system.rules`: Hero's Plate, Dragon Turtle Armor, ecc.): [activeRules.ts](../../src/utils/activeRules.ts): lo slot armatura non entra più in `getActiveRules` con la forma. Per evitare ricorsione e un ciclo di import, `getSuppressedAcBonusTypes` è stata spostata in `activeRules.ts` (riesportata da `acSuppression.ts`, nessun import cambia) e legge le regole con l'armatura esclusa (variabile `armorRulesProbe`).
- **5c. Mighty Bulwark** (Guardiano, Rif ignora la Des con armatura «bulwark»): non si applica con la forma (pf2e-math).
- **Rune di proprietà senza resistenza** (decisione del coordinatore): tolte anche quelle. L'unica lettura meccanica oltre alle resistenze è la Fortification letta da [guardianTechniques.ts](../../src/utils/guardianTechniques.ts) (Perfect Protection: DC 12 → 14 con la forma). Shadow/Slick/rune di abilità non hanno oggi alcun effetto calcolato dall'app (lacuna preesistente, non legata a questo lotto): il test verifica che spenta non cambino nulla e che con la forma tutto resti a 0.
- **Scelte dichiarate (decisione del coordinatore)**: ABP non toccato (non viene dall'armatura); privilegi del Guardiano e del Campione che richiedono di indossare un'armatura (Resistenza da Armatura, Sure-Footed, Perfect Protection, Sacrificio del Campione) restano, non sono effetti dell'armatura; Ingombro invariato perché l'armatura è ancora indossata fisicamente. Animal Skin già richiede niente armatura.
- Senza la forma nulla cambia: test di non-regressione.

## Correttivo dopo la revisione (M1, M2, B3, B4, B5)
Base `lavoro/seguiti-finali-2` unita nel branch, `generate:pf2e-data` rilanciato.
- **M1 Mighty Bulwark**: il +4 ai Riflessi viene dal FlatModifier con predicato `armor:trait:bulwark`; `getDerivedToggles` ([situationalToggles.ts](../../src/utils/situationalToggles.ts)) con la forma non produce più `armor:trait:*`, `armor:group:*`, `armor:slug:*` (restano `armor:equipped`, `armor:category:*`, `self:armored`). Test: Guardiano L8, Full Plate, Des +3: spenta +4 al posto della Des, con la forma Rif uguale al Guardiano senza talento e buff +4 assente.
- **M2 specializzazione da talenti**: stessa causa (`armor:group:*`), risolta dallo stesso punto. Test con Armor Specialist (Sentinella) e Unshaken in Iron (Difensore Incrollabile): resistenza al taglio presente spenta, assente con la forma. Osservazione, non toccata: il valore letto è 1 anche con potenza +1 (la formula `1 + @armor.system.runes.potency` non conta la potenza delle regole dei talenti: preesistente, da guardare a parte).
- **B3 costo**: nuovo [armorSuppressionCore.ts](../../src/utils/armorSuppressionCore.ts) (`getSuppressedAcBonusTypes`, `isArmorSuppressedByForm`) legge solo le regole degli effetti attivi (`instantiateEffect`), nessuna seconda `getActiveRules`; senza `activeEffects` esce subito; activeRules controlla prima `armor.rules?.length`. `acSuppression.ts` riesporta, nessun import cambia; nessun ciclo nuovo (importCycles verde).
- **B4 test**: rumoroso su Chain Mail (tratto `noisy`, Forza 16): spenta Furtività −2, con la forma 0 (azzerati anche i valori base e il requisito di Forza, quindi niente riga di penalità nel pannello Difesa); Mighty Bulwark (M1).
- **B5 apex**: [equipmentRules.ts](../../src/utils/equipmentRules.ts) `applyApexItem`: l'armatura indossata con la forma non dà il bonus apex (Breastplate of the Mountain: Cos 10 → 10, spenta 18).

## Ultimo giro (Hellknight, potenza di @armor, wornArmor)
Base unita di nuovo, `generate:pf2e-data` rilanciato. Manuale: Player Core r. 28141-28145 riletto (testo di Vapor Form confermato).
- **Correzione alla riga M1 sopra**: con la forma i toggle derivati tengono `armor:equipped`, `armor:category:*`, `armor:slug:*`, `self:armored`; cadono solo `armor:group:*` e `armor:trait:*`. Lo slug serve ai bonus «while wearing» dei talenti (Hellknight Preferment +1 Intimidire).
- **1. Hellknight**: in [recalcDefenses.ts](../../src/utils/recalcDefenses.ts) con la forma una regola `Resistance` il cui predicato (anche annidato in `or`/`and`) legge `armor:group|slug|trait` è scartata (`predicateReadsArmorSpecifics`): sono specializzazioni d'armatura. Restano le `Resistance` con solo `armor:category` (Resistenza da Armatura del Guardiano: test) e i FlatModifier (il +1 Intimidire passa spenta e accesa: test sul predicato). Armor Specialist e Unshaken in Iron continuano a cadere. Regole con `armor:slug` nei dati: solo Hellknight Preferment (grep). Resistenze Hellknight: 3 spenta (breastplate +1: 2 + 1), 0 con la forma.
- **2. `@actor.wornArmor` / `@armor`** ([formulaEvaluator.ts](../../src/utils/formulaEvaluator.ts)): la potenza vale 0 con la forma (Disarming Intercept non dà +2); il controllo `isArmorSuppressedByForm` gira solo se la potenza è > 0 (la funzione è su ogni formula). Test.
- **3. Difetto preesistente**: il contesto delle formule non aveva `armor` di primo livello, quindi `@armor.system.runes.potency` finiva nel ramo che sostituisce 0 (riga «Formula variable not found»). Ora `armor` = armatura indossata (stessa potenza di `wornArmor`, con ABP = bonus di difesa come `getACItemBonus`). Armor Specialist e Unshaken in Iron con Breastplate +1: resistenza 2 (prima 1), +2: 3, senza runa 1. `@armor.*` è usato solo da 4 file dati (Armor Expertise, Armor Specialist, Unshaken in Iron, Hellknight Preferment); Armor Expertise la calcola `armorSpecialization.ts` con lo stesso valore. Per non creare un ciclo di import `getABPBonuses` è in [abpBonuses.ts](../../src/utils/abpBonuses.ts) (riesportata da pf2e-math).

## Advisor
- **Prima dell'approccio** (consultato): ordine 3 → 2 → 1; un solo valore di potenza nel contesto, controllo della forma solo se potenza > 0; attenzione a ricorsione e ciclo di import (poi: spostato `getABPBonuses` in un modulo foglia); usare solo `armor:group|slug|trait` (non `armor:category`) per scartare le resistenze, con test del Guardiano; scansione ricorsiva del predicato annidato; grep di `@armor.` e `armor:slug` per il raggio d'azione; test stretti a `[2]`; aggiornare commenti e riga M1. Seguito su tutti i punti.
- **Prima di consegnare** (consultato): approccio confermato; chiusi i buchi dei test (Hellknight Plate con predicato annidato → 4; asserzioni ABP vere; +1 Intimidire verificato come buff `skill-intimidation`, non solo come predicato; Disarming Intercept con la regola del JSON; grep degli altri lettori di `Resistance`: solo `recalcDefenses` calcola le regole, gli altri leggono `character.resistances`; `situationalEffects` tratta solo le voci condizionali, e i predicati `armor:*` danno pass/fail); commento di `acSuppression.ts` e riga M1 corretti; esito e conteggi del report allineati.
- **Correzione ABP (revisione del coordinatore)**: con l'Automatic Bonus Progression le rune di potenza sono rimosse (GM Core r. 4353; Foundry `automatic-bonus-progression.ts` le azzera): `@armor` e `@actor.wornArmor.system.runes.potency` valgono 0 con ABP ([formulaEvaluator.ts](../../src/utils/formulaEvaluator.ts)) e la specializzazione ([armorSpecialization.ts](../../src/utils/armorSpecialization.ts)) usa la sola runa (ABP → 0, resistenza 1). Il bonus di difesa ABP resta solo alla CA. Test: Guardiano L11 con ABP, Disarming Intercept +0; Armor Specialist con ABP 1. Effetto collaterale buono: `armorSpecialization.ts` non importa più pf2e-math, quindi due moduli escono da un ciclo di import e ho aggiornato `importCycles.baseline.json` (solo due righe tolte: armorSpecialization e recalcDefenses). `abpBonuses.ts` resta (usato da pf2e-math).
- **Decisione (coordinatore)**: la Resistenza da Armatura del Guardiano (armor:category) resta con la forma: è un privilegio di classe e conta comunque solo la resistenza più alta per tipo, la 8 della forma.
- (superato dalla correzione ABP qui sopra) **Cambio di comportamento visibile senza la forma**: Armor Specialist / Unshaken in Iron / Hellknight con runa di potenza ora danno 1 + potenza (prima 1); `@actor.wornArmor` con ABP vale il bonus di difesa del livello (prima 0 senza runa).

## Test
[armorFormEffects.test.ts](../../src/utils/armorFormEffects.test.ts) (18 test, dati veri: Cinetista L14 con Breastplate +1 potenza +1 resiliente, Forza 10; Guardiano L8 per Mighty Bulwark / Disarming Intercept / Unshaken; Guerriero per Hellknight (Breastplate e Plate), Chain Mail, apex; forma accesa/spenta per tutti i punti e non-regressione; il punto 4 con un Guerriero L14 perché il Cinetista non ha Armor Expertise e spenta la lista è vuota). Verificati con valori non banali (-2 / -5 / +1 TS / resistenza al taglio 2 / acido 5 spenti).

## Comandi eseguiti
- `npm ci`, `npm run generate:pf2e-data`.
- Vitest (3 fork): `armorFormEffects` 18/18; ultimo giro anche formula*, recalcDefenses*, armorSpec*, guardian*, hellknight*, situational*, importCycles (verde): 15 file, 216 test verdi più importCycles 5.
- `npx tsc -b` pulito; eslint sui file toccati pulito.
- `check:delegato --audit`: esito scritto nel messaggio al coordinatore (lanciato sull'ultimo commit di codice; il solo commit del report dopo non lo richiede).

## Da ricontrollare nel browser
- Armor Specialist / Unshaken in Iron / Hellknight Preferment con armatura +1 e forma spenta: resistenza 1 + potenza (2, non più 1); con la forma accesa nessuna resistenza, ma il +1 Intimidire del Hellknight resta.
- Guardiano con Mighty Bulwark e Full Plate: con la forma Riflessi senza +4 e con Des piena; spenta torna il +4.
- Armatura apex indossata (Breastplate of the Mountain): con la forma niente bonus Cos.
- Chain Mail con Forza 16: spenta Furtività −2; con la forma niente −2 e niente riga di penalità nel pannello Difesa.
- Q08 (Cinetista L14) con Breastplate +1 resiliente: accendere Body of Air → Difesa: penalità di prova e Velocità spariscono, Velocità +5 in testata; TS Tempra/Rif/Vol -1; resistenza della runa di proprietà (se presente) sparisce. Spegnere: tutto torna.
- Con un'armatura magica con regole (Hero's Plate): la resistenza mentale compare nella scheda solo a forma spenta.
- Prova di prova (competenze/skill con penalità): la colonna delle abilità a Forza/Destrezza perde il -2 con la forma.

## Non verificato
- Click nel browser, DefensePanel/stampa a schermo (si appoggiano al punto unico, coperto da test sulla funzione).
- Suite completa (solo il coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna.
