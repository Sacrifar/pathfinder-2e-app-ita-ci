# SR4a: distanze in metri nell'interfaccia italiana (B432)

Decisione utente 2026-11-15: in italiano le distanze sono in metri (5 ft = 1,5 m, virgola decimale), mai «ft»/«piedi»; l'inglese resta in feet.

## Stato: PARZIALE (punti 1 e 3 chiusi, punto 2 largamente fatto, con un residuo elencato sotto)

## Cosa è stato fatto

**Helper unico** [src/utils/formatDistance.ts](../../src/utils/formatDistance.ts) (+ test `formatDistance.test.ts`): `formatDistance(feet, language)` (it «1,5 m», en «5 ft»), `distanceNumber`, `distanceUnit`, `feetToMeters`, e `convertFeetInItalianText` (rete di sicurezza per testi IT già scritti in piedi: «30 ft», «10 o 15 ft», «da 5 a 10 ft», forme doppie «9 m (30 ft)» / «9 m / 30 ft» → solo metri; non tocca «i piedi» anatomici).

**Punto 1, `src/i18n/it.ts`**: tutte le stringhe con «N ft» e le forme doppie convertite (eidolon.surgeSpeed, champion.auraDescription, alchemist.*, ranger.terrain.journey.*, situational…favored-terrain-plains, barbarian.blastHint.spirits-wrath, weapons.rangerReminder.hamstringing-strike, necromancer.*, commander.*, kineticistReminder.*, impulse.situationalVolley, weapons.rangeLine, customOriginUi.ancestryPreview). Le etichette-unità `unit.ft`, `champion.feet`, `monk.feet`, `monk.ft`, `runesmith.feet`, `impulse.feetShort`, `alchemist.feet`, `effects.feet` valgono «m» in italiano e non sono più usate nei componenti (i punti d'uso passano da `formatDistance`). I segnaposto con numeri (necromancer.overburdening/skeletalExtension/overwhelmingHarm, weapons.rangeLine, ancestryPreview) ricevono il numero già convertito (`distanceNumber`), l'unità sta nel testo («m» in IT, «ft» in EN).

**Punto 2, punti d'uso con numero in piedi** (ora `formatDistance(x, language)`): TopBar, StatsHeader, MobileCharacterSheet (velocità, sensi), ChampionModal, AlchemistModal, ImpulsePanel, MonkModal, PetsPanel (velocità, portata, sensi eidolon via `formatEidolonSense(..., language)`), WeaponsPanel (incremento gittata, due punti), RunesmithModal, NecromancerModal, ClassCompanionPanel, DefensePanel, EquipmentBrowser, GearPanel, ArmorOptionsModal, AncestryBrowser, SwashbucklerArchetypeModal, WerecreatureArchetypeModal, ThaumaturgeModal, effectDescribe (modificatori e BaseSpeed), spellText (gittata/area/«120 feet»), pf2e-loader e pf2eAnnotationParser (`@Template`), fighterStrikeModifiers, graveSpellEffects, magusFeatEffects, pets.ts (scentSense generato e tutte le stringhe `*It` / seconda lingua dei compagni).

**Punto 2, tabelle di testi IT lunghi** (convertite al punto d'uso con `convertFeetInItalianText`, senza riscrivere i testi sorgente): `FOUNDRY_SPEC_DESCRIPTIONS_IT` (classSpecializations, embedResolver, wizardArcaneSchool, wizardArcaneThesis), `KINETICIST_GATE_*` (kineticistPlanChoices), `THAUMATURGE_IMPLEMENT_BENEFITS_IT` (getImplementBenefitText), `heritageDescriptionsIt` e `ancestryDescriptionsIt` (data/index.ts), `CLASS_FEATURE_DESCRIPTIONS_IT` (getClassFeatureDescriptionIt). I testi grezzi in quei file contengono ancora «ft»: la conversione avviene in uscita. Convertiti a mano: translations.ts (18 frasi), weaponCriticalSpecialization, pf2e-loader (famiglio), weaponRunes, classSpecializations, RageToggle, CommanderModal, SwashbucklerArchetypeModal.

**Punto 3, InventorModal**: tipi di danno del mortaio (lancio) e degli attacchi del costrutto ora via `runeDamageTypeLabel`; velocità e gittata del costrutto in metri.

## Test
- Nuovi: `src/utils/formatDistance.test.ts` (5→«1,5 m», 30→«9 m», EN «30 ft», elenchi/intervalli/forme doppie), `src/utils/italianMetersSr4a.test.tsx` (it.ts senza `\d ft`/`\d piedi`, etichette-unità, descrizioni IT convertite, sensi eidolon, render IT/EN del costrutto Inventore).
- Aggiornati per la nuova decisione: `spellText.test.ts`, `spellTextMini3a.test.ts`, `pf2eAnnotationParser.test.ts`, `pf2e-loader.stripHtml.test.ts` (aspettavano «ft» in italiano), `ContentBrowser.test.ts` (aggiunto caso IT).
- Eseguiti: i 38 file di test che citano «ft» + i nuovi: verdi dopo l'aggiornamento di cui sopra. `npx tsc -b` 0 errori. `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE (53 file).
- NON eseguita la suite completa (la fa il coordinatore).

## Residuo (da dare a un lotto SR4b)
Stringhe italiane ancora con «N ft» nei sorgenti (stimate a occhio, più EN che IT nell'elenco grezzo; vanno aperte una per una): `src/utils/exemplarEpithets.ts` (~12 `descriptionIt`), `src/data/eidolonTemplates.ts` (~9 righe IT), `src/utils/witchPatron.ts` (~11 `descriptionIt`), `src/utils/exemplarIkons.ts`, `src/utils/clericReminders.ts`, `src/utils/monkStances.ts`, `src/utils/wizardSpellshape.ts`, `src/utils/kineticistBlast.ts`, `src/utils/inventorInnovation.ts`, `src/utils/graveSpellEffects.ts` (altre righe `it:`), `src/utils/psychicAmpData.ts`, `src/utils/oracleCurseEffects.ts`, `src/utils/necromancerThralls.ts` + `necromancerThrallModel.ts` + `necromancerSimpleFeats.ts`, `src/data/runesmithRunes.ts`, `src/data/armorRunes.ts`, `src/data/weaponRunes.ts` (descrizioni EN-only, solo se hanno campo IT), `src/utils/thaumaturgeImplement.ts`, e le singole righe di sorcererEvolutions, runesmithFamiliar, rogueDebilitations, gunslingerWay, guardianTaunt, fighterStanceSystem, druidGaps, championBlessingSystem, barbarianTotems, animistApparitions, alchemistPoisons/Elixirs/Bombs, inventorLightMortar, ActionsPanel. In pets.ts restano solo righe EN (`description:` con «ft»). Per questi file l'alternativa più economica è chiamare `convertFeetInItalianText` nel punto che sceglie il campo `*It`.
In `src/data/i18n/*.json` NON toccato (lotto separato, come da brief).

## Casi dubbi
- **Campi di inserimento dati** (Custom Pack / oggetti / ascendenze): `customItem.range` «Portata (ft)», `customItem.speedFeet` «Velocità (ft)», `customPackUi.range` «Raggio (ft)», `customEffect.speedValue` «Velocità (piedi o land)», `customOriginUi.speed` «Velocità (piedi)» sono input numerici che salvano piedi: lasciati con «ft»/«piedi» perché cambiare l'unità richiede conversione bidirezionale dei valori salvati. Decisione utente: lasciare così o convertire anche l'input (m ⇄ ft)?
- **Tooltip di scomposizione della velocità** (`StatTooltip` del TopBar/StatsHeader): mostra i modificatori come numeri semplici (in piedi) accanto al totale ora in metri. Da allineare insieme agli altri breakdown.
- **Formule «Tratti i primi 5 ft di terreno…»** e testi con intervalli: la rete di sicurezza converte ogni numero di «5 a 10 ft» / «10 o 15 ft»; elenchi con virgola («10, 15 o 20 ft») non sono riconosciuti (resta il solo ultimo numero convertito): l'unica frase così trovata (thaumaturgeImplementBenefitsIt, dimensione del fumo) è stata scritta a mano come «(3, 4,5 o 6 m)».
- Nei testi dei privilegi la conversione di valori non multipli di 5 dà decimali (es. 25 ft → 7,5 m, 3 ft → 0,9 m): coerente col rapporto 0,3.
- Nomi propri/anatomia («i piedi» di Rock Dwarf, Tripkee, Faun) NON convertiti: sono parti del corpo, non distanze.

## Da ricontrollare nel browser
- Scheda in italiano, barra superiore e tab Difesa: velocità «7,5 m», sensi «Scurovisione (18 m)» (desktop 1440 e mobile 375).
- Tab Armi: riga gittata «Incremento di gittata 9 m (max 27 m)» in IT, «30 ft (max 90 ft)» in EN.
- Modale Inventore (costrutto e mortaio): velocità del costrutto in metri, tipi di danno in italiano.
- Browser incantesimi in IT: gittata e area in metri (es. «36 m», «esplosione di 6 m»).
