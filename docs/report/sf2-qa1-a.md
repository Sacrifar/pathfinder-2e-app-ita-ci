# Lotto A, CA e armature (sf2-qa1-a)

## Esito
Fatto, 4 punti su 4, 4 commit sul branch `claude/sf2-qa1-a-a884e3` (nessun push). Resta da eseguire a mano la ricontrollo nel browser (sotto). Esito di `check:delegato --audit`: vedi «Comandi eseguiti».

## File e comportamento

**KO-01, Body of Air / Vapor Form (alta).**
Testo dell'incantesimo Vapor Form (JSON `vapor-form.json`): «It loses any item bonus to AC and all other effects and bonuses from armor, and it uses its proficiency modifier for unarmored defense.» La regola Foundry dell'effetto ha solo l'`AdjustModifier` che sopprime il bonus di oggetto alla CA; quella è la firma usata.
- Nuovo [acSuppression.ts](../../src/utils/acSuppression.ts): `getSuppressedAcBonusTypes` (spostata da sheetStats, riesportata), `isArmorSuppressedByForm`, `getUnarmoredDefenseRank` (grado «unarmored» di `armorProficiencies`, «trained» di ripiego).
- [pf2e-math.ts](../../src/utils/pf2e-math.ts) `calculateACWithABP`: con la forma attiva niente bonus dell'armatura, potenza/ABP, bonus manuale, tetto Des dell'armatura (resta quello di oggetti tipo Bands of Force); competenza = «Senza armatura».
- [sheetStats.ts](../../src/utils/sheetStats.ts) `getAC`: non sottrae più a mano (prima toglieva bonus armatura e potenza dalla competenza dell'armatura); usa il valore già corretto.
- [armorClassBreakdown.ts](../../src/utils/armorClassBreakdown.ts): stessi termini nel dettaglio (grado, tetto, bonus a 0).
- Un solo punto di decisione (`isArmorSuppressedByForm`) per CA a schermo, dettaglio e ricalcolo.
- Decisione di design (cambio di un test esistente): il vecchio test diceva «il cap Des dell'armatura resta (è ancora indossata)». Il testo dice «all other effects ... from armor», quindi il cap cade; ho riscritto quel test (non per ottenere verde: requisito corrente + testo del manuale prevalgono su un'assunzione senza fonte). Se si preferisce tenere il cap, basta togliere un `formOn ? 99 :` in due punti.
- Altre forme/effetti con «unarmored defense»: nella libreria solo Vapor Form / Body of Air ha la soppressione `bonus:type:item` su `ac`; altre forme (Battle Forms) hanno CA propria e non passano da qui. Non trovato altro da trattare.
- F-16: il campo `armorClass` salvato in Q08 è incoerente; la fixture non l'ho toccata (lotto K). Il ricalcolo lo riallinea comunque.

**KO-06, etichette Compendium.** [effectChoiceLabels.ts](../../src/utils/effectChoiceLabels.ts) `valueText`: un valore `Compendium.pf2e.<pack>.Item.<Nome>` mostra il nome (tradotto da `getContentNameIt` per equipment/spell/feat/action/condition; inglese in EN). Valore salvato invariato. Vale per tutti gli effetti (EffectLibraryPicker, GMEffectApplyPopover). Core Cannon IT: «Potenziamento dell'Arma (+1/+2/+3)» (traduzione già in `equipment.it.json`, non ho inventato termini; l'esempio «Potenza dell'arma» del brief non è nel glossario).

**B26, investitura all'equipaggiamento.** Scelta: investire all'equipaggiamento se l'armatura ha il tratto `invested`, avviso se il limite è pieno. Motivo: in PF2e un oggetto investibile si investe indossandolo (10 minuti) e l'app non ha il passaggio «indossata ma non investita» per l'armatura; così le regole che leggono `invested` (Corna delle Piastre Empie) partono subito; al limite l'armatura si indossa lo stesso e compare l'avviso già esistente `gear.investedLimitReachedN`. [InvestToggleLogic.ts](../../src/components/desktop/InvestToggleLogic.ts) `investEquippedArmor`, usata da [DefensePanel.tsx](../../src/components/desktop/DefensePanel.tsx) (equipaggia, acquista) e [GearPanel.tsx](../../src/components/desktop/GearPanel.tsx) (equipaggia, scambia con Difesa). `equipArmorFromInventory` non è cambiata (usata da grantedItems, fixture). Il pulsante manuale resta per disinvestire.

**D01, Scudo da Lancio.** Verificato nel codice: in Equipaggiamento l'unico modo per mettere un oggetto in «Indossato» era il trascinamento col mouse (`draggable={!touchControls}`) o il selettore di posizione, solo `touchControls`. L'adattamento riempie `hasThrowingShieldFitted` con `worn`. Fix: il selettore di posizione ora compare anche su desktop nel dettaglio dell'oggetto ([GearPanel.tsx](../../src/components/desktop/GearPanel.tsx), riga del selettore). Nessun CSS toccato (il selettore usa lo stile base).

## Comandi eseguiti
- `npx vitest run` (3 fork) sui file toccati e vicini: sheetStats, armorClass*, pf2e-math, GearPanel*, InvestToggle*, DefensePanel*, effectSuggestions, impulseEffects*, shieldStats, defenseEquip: 13 file, 189 test verdi.
- Test nuovi: `impulseEffectsL2.test.ts` (KO-01 con ricalcolo da zero, dettaglio, livelli 14/17, e riscrittura del test sul cap), `effectChoiceLabels.test.ts` (KO-06 + tutta la libreria senza `Compendium.`), `InvestEquippedArmor.test.ts` (B26: 4 casi, anche limite), `throwingShield.test.ts` (D01, logica).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run generate:pf2e-data` (worktree nuovo, dati vecchi).
- `check:delegato --base lavoro/seguiti-finali-2 --audit`: vedi riga finale sotto.

## Da ricontrollare nel browser
- Scheda Q08 (Cinetista L14), attivare l'effetto Body of Air con un'armatura indossata: la CA a schermo e il dettaglio armatura (anteprima modale) devono dare 10 + Des + (livello + 4 Esperto) senza bonus armatura/potenza; spegnendo torna come prima; a L17 e L20 sale.
- Difesa → Equipaggia armatura con Piastre Empie: l'armatura risulta già investita e compare il Colpo «Corna»; con 10 oggetti già investiti compare l'avviso e l'armatura è indossata non investita.
- Effetto Core Cannon: le tre opzioni della scelta sono «Potenziamento dell'Arma (+1/+2/+3)» (IT) / «Weapon Potency (+1…)» (EN).
- Equipaggiamento: aprire il dettaglio dello Scudo da Lancio a 1440 px: c'è il selettore «Posizione» con «Indossato»; con Buckler equipaggiato il Colpo «lancio» compare. Controllare che il selettore non sia brutto senza stile desktop (a 1440 e 375).

## Non verificato
- Nessun test di rendering sul selettore del dettaglio su desktop (richiede lo stato di selezione del GearPanel); la guardia tolta è controllata solo a vista.
- Suite completa non eseguita (solo il coordinatore). Il test Q08 con dati veri usa un PG costruito dal piano (Des reale 10 dopo il ricalcolo), non il file JSON della fixture.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i test che fissano `abilityScores` in `build(...)` non valgono dopo `recalculateCharacter` (riparte dal piano): un controllo che segnali override ignorati nelle fixture di test avrebbe evitato 2 giri qui.

---

# Correttivo dopo la revisione (M1, M2, B1, B3-B7; B2 in attesa)

## Esito correttivo
Fatti M1, M2, B1, B3, B4, B5, B6, B7. **B2 non fatto**: tocca almeno 5 file oltre a quelli già toccati (`inventorArmor.ts` penalità di prova/Velocità, `recalcMovementSenses.ts`, `armorSpecialization.ts`, lettori in `sheetStats`/`DefensePanel`, rune resiliente in `pf2e-math.ts`); come da istruzione mi sono fermato e ho chiesto al coordinatore.

**B2 rimandato (ok del coordinatore) al lotto «A2, effetti dell'armatura con la Forma di Vapore»**, 5 punti: (1) penalità di prova e (2) di Velocità dell'armatura in `inventorArmor.ts` / `armorPenalties.ts` e lettori (`sheetStats`, `DefensePanel`, `printSheet`); (3) Velocità in `recalcMovementSenses.ts`; (4) specializzazione dell'armatura in `armorSpecialization.ts` (resistenze lette da `recalcDefenses.ts:332`); (5) runa resiliente ai tiri salvezza in `pf2e-math.ts` (`getArmorRunesFromEquipment`). Punto unico suggerito: `isArmorSuppressedByForm` in `acSuppression.ts`.

## File e comportamento (correttivo)
- **M1**: in `impulseEffectsL2.test.ts` la Des si imposta dopo il ricalcolo (`wornBreastplate`); test con Des 18 sopra il tetto +1 del Breastplate: spenta la CA conta Des +1, con la forma +4; titoli corretti.
- **M2** (decisione del coordinatore, supera quella del 2026-11-17 in `docs/handoff/2026-11-17-strumenti.md:7`): con la forma anche il «Bonus CA» manuale (`customization.bonusAC`) non conta, perché il testo dice «all other effects and bonuses from armor». Codice già in `pf2e-math.ts` e `armorClassBreakdown.ts`; ora coperto da un test (spenta +3, con la forma +0, anche nel dettaglio).
- **B1**: nuova `getAcDexCap` in `pf2e-math.ts`, unica per CA, perdita di Des delle posture (Mountain Stance) e Pelle Animale; test con Breastplate (tetto +1) e Mountain Stance: con la forma la perdita è tutta la Des (−4).
- **B3**: nuovo `CarryPositionSelect.tsx`: il valore del selettore è la sezione dove l'oggetto è elencato (un oggetto solo investito è in «Indossato» e non legge più «Pronto»); per gli investiti «Pronto» e i contenitori sono disabilitati con suggerimento «Disinvesti prima l'oggetto» (la investitura resta e conta nei 10, GM Core r. 12476).
- **B4**: funzione unica `equipAndInvestArmor` (`InvestToggleLogic.ts`) chiamata da DefensePanel (equipaggia, acquista) e GearPanel (equipaggia, scambia); `InvestEquippedArmor.test.ts` la chiama. I gestori sono chiusure interne ai componenti: il test copre la funzione che chiamano, non il click (DOM, lo esegue il coordinatore).
- **B5**: tolta la guardia `touchControls` anche sul dettaglio degli oggetti custom e sul selettore in riga degli oggetti senza dettaglio (GearPanel).
- **B6**: etichetta visibile «Position» / «Posizione» (`gear.carryPositionLabel`, più `gear.carryInvestedHint`), stile desktop in `custom-item-modal.css` (già caricato da GearPanel tramite `CustomItemModal`; regola con ambito `.item-detail-content .item-carry-position`), override mobile in `mobile-character-sheet.css`; test di rendering `CarryPositionSelect.test.tsx` (4 casi). Il test che fallisce senza il fix di D01 è questo: prima il selettore non esisteva su desktop. `throwingShield.test.ts` resta il test della logica.
- **B7**: `MyAllyOffersSection.tsx` usa `effectChoiceOptions` / `effectChoiceTitle` (tolti i due helper locali).

## Comandi eseguiti (correttivo)
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (4 warning react-refresh già presenti in MyAllyOffersSection).
- Vitest (3 fork): impulseEffectsL2 (35), CarryPositionSelect/InvestEquippedArmor/GearPanelGranted*/InvestToggle (33), MyAlly*/effectChoiceLabels/allyOffers/sheetStats/Defense* (87): verdi. I test DOM e l'audit li esegue il coordinatore dopo l'unione.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in `custom-item-modal.css` (stile del dettaglio oggetto, caricato dal GearPanel) e `mobile-character-sheet.css` (override mobile, nel blocco `.mobile-sheet-content` esistente).
- Elementi toccati: `.item-detail-content .item-carry-position`, `.carry-position-field`, `.carry-position-label` (dettaglio dell'oggetto in Equipaggiamento).
- **Misure NON eseguite (nessun browser in questa sessione)**: su desktop il selettore non esisteva, quindi «prima» = assente.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .item-carry-position (dettaglio oggetto) | assente | da misurare | select 100% | da misurare (etichetta sopra, select 100%) |

## Da ricontrollare nel browser (aggiunte)
- Equipaggiamento, dettaglio di un oggetto a 1440 e 375 px: riga «Posizione» con selettore; su mobile etichetta sopra il selettore, non schiacciata.
- Oggetto investito e non indossato: in «Indossato», il selettore legge «Indossato», «Pronto» e i contenitori sono disabilitati.
- Righe dell'elenco per oggetti senza dettaglio o custom: il selettore in riga compare anche su desktop (verificare che non rompa la riga).
- Offerte agli alleati: le scelte con riferimento «Compendium» sono leggibili.

## Ultimo giro (revisione del coordinatore)
- **B3 aggirabile**: `isCarryMoveBlocked` (`inventoryData.ts`) usata da `moveItem` (trascinamento e selettore): un oggetto investito non va in Pronto/contenitore, avviso `gear.carryInvestedHint`; il valore del selettore deriva da `getItemSection` (worn → «Indossato», stowed → contenitore). Test DOM del trascinamento in `GearPanelCarry.test.tsx` (fallirebbe senza il fix).
- **CSS**: le 4 regole (più `.carry-position-hint`) spostate da `custom-item-modal.css` a `desktop.css`, accanto al pulsante di investitura nel blocco Inventario; mobile alzato a `html body .mobile-sheet-content .item-detail-content …` (non dipende dall'ordine di caricamento). Misure 1440/375 ancora da fare nel browser (tabella sopra).
- **Motivo del blocco visibile**: testo `.carry-position-hint` + `aria-describedby` sul selettore, niente `title` sulle `<option>`.
- **Test**: regex `ready selected` corretta; test di rendering B7 (`MyAllyOffersSection.test.tsx`, EN «Weapon Potency (+1)», IT «Potenziamento dell'Arma (+1)», fallisce senza il fix); `GearPanelCarry.test.tsx`: selettore in riga su desktop e trascinamento investito.
- **Dettaglio CA**: `getAcDexCap(character, armorCap?)` ora è usata anche da `armorClassBreakdown.ts` (con il tetto dell'anteprima del modale): un solo calcolo del tetto.
- **Non fatto**: il test DOM del selettore nel dettaglio dello Scudo da Lancio e il click su «Equipaggia armatura» con le Piastre Empie: il DetailModal e DefensePanel richiedono `document`/portali (nessun jsdom nel progetto, `fakeReactRoot` non basta: `document is not defined`). Coperti da `CarryPositionSelect.test.tsx` (selettore), `InvestEquippedArmor.test.ts` (funzione chiamata dai gestori) e dal ricontrollo nel browser.

## Non verificato (correttivo)
- Click reali dei gestori «Equipaggia armatura» e del selettore (DOM); misure CSS; B2 non fatto (in attesa di ok).
