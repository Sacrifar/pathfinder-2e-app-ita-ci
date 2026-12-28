# sf2-slug-wizard-witch: wizardSimpleFeats.ts + wizardSpellbook.ts + witchSimpleFeats.ts a slug + _id

## Esito
- `wizardSimpleFeats.ts` (28 casi `featSlugOnly`), `wizardSpellbook.ts` (1, compreso l'id finto `reclaim-spell-id`), `witchSimpleFeats.ts` (24) sono a 0: righe tolte da `featSlugOnly.known.ts`. Tolte anche le tre righe di `featSlugUnknown.known.ts` (`fae-familiar`, `reclaim-spell-id`, `improved-familiar`: 1+1+1 → 0). Nessun'altra riga toccata.
- Rilevatori su `characterHasEffectiveFeatId` (alias `hasEffectiveFeat`) o `featIdMatches`: slug e Foundry `_id`, stessi filtri di prima (`getEffectiveFeats`). Nessun `_id` scritto a mano (prima c'erano per spellbook-prodigy, advanced-school-spell, knowledge-is-power-wizard, archwizard's-might, spell-mastery, FCivW0HZhm7PoxrC).

## Cosa e' cambiato
- **Mago** (`wizardSimpleFeats.ts`): 28 rilevatori (27 talenti di classe + Arcane Breadth, talento d'archetipo Mago). Slug dai dati (`archwizard's-might`…). `hasWizardFeat(character, featId)` e `getArcaneBreadthCount` ora via `featIdMatches`. `getWizardFeats`, `getWizardFeatsByLevel` e `hasWizardFeat` avevano l'id di classe scritto a mano (`'RwjIZzIxzPpUglnK'`): verificato che `getClassIdByName('Wizard')` vale proprio quell'id (quindi il conteggio «(N)» e «Hai N talento/i di classe» di `WizardModal` era giusto), ora usano `getClassIdByName('Wizard')` come richiede AGENTS.md; nessun cambio di comportamento (test aggiunto).
- **Rimosso, nessun talento nei dati**: `hasFaeFamiliar` (`fae-familiar` non esiste nei dati Remaster; nessun chiamante).
- **Doppioni tolti (fonte unica = modulo usato dall'app)**: da `wizardSimpleFeats.ts` `hasSpellMasteryFeat` e `hasReclaimSpellFeat` (vivono in `wizardSpellbook.ts`: `hasSpellMastery` usato da `WizardModal`), `hasBondConservation` (vive in `wizardBond.ts`, usato da `wizardBond`), `hasIrresistibleMagic` (vive in `wizardSpellshape.ts`, usato da `SpellsPanel`): nessuno dei quattro aveva chiamanti. Da `wizardSpellbook.ts` `hasSpellbookProdigy` (l'app usa quello di `wizardSimpleFeats.ts` in `WizardModal`; il duplicato era chiamato solo da `incantatori.activeFeats.test.ts`, import spostato). `hasReclaimSpell` di `wizardSpellbook.ts` resta (con gate livello 20; unico, solo il test lo chiama) con lo slug vero e senza `reclaim-spell-id`.
- **Strega** (`witchSimpleFeats.ts`): 22 rilevatori su `hasEffectiveFeat`; altri 12 (`isFeat`, slug senza apostrofi) gia' ok per slug e `_id`: provati con slug vero e `_id` letti dai dati. `hasImprovedFamiliar`: cercava `improved-familiar`, che non esiste (il talento e' `improved-familiar-witch`, sia nel rilevatore sia in `isFamiliarFeat`): corretto. `isSpiritFamiliarFeat` non ha piu' l'`_id` scritto a mano (`featIdMatches`). `spirit-familiar` NON e' uno slug dei dati (`getFeatById` → undefined, verificato): era gia' accettato (e coperto da `witchSimpleFeats.slug.test`) e l'ho lasciato com'era, con il commento corretto. Contatori delle Lezioni via `featIdMatches`. `isHexFeat`/`isFamiliarFeat`/`isCraftingFeat` via `featIdMatches`.
- **Doppione tolto**: `isLessonFeat` di `witchSimpleFeats.ts` (nessun chiamante; l'app usa quello di `witchSpells.ts`, che gia' risolve slug e `_id`).

**Omonimi tenuti di proposito** (stesso nome, talenti diversi): `hasKnowledgeIsPower` (Mago: `knowledge-is-power-wizard`; Magus: `magusSimpleFeats.ts`) e `hasSpiritFamiliar` (Strega: `spirit-familiar-witch`; Animista: `animistSimpleFeats.ts`).

## Chiamanti ed effetti (controllati)
- Mago: `WizardModal` (`hasSpellMastery` → carta «Spell Mastery» con il numero di incantesimi padroneggiati, `hasSpellbookProdigy`, `hasArchwizardsMight`, `hasAdvancedSchoolSpell`, `getWizardFeatCount`); `classSpellExtras.ts`: `hasArchwizardsMight` → secondo slot di 10° rango (descrizione: «You gain an additional 10th-rank spell slot»: coerente, livello ≥ 19).
- Strega: `WitchModal` (`hasCackle`, `hasCauldron`, `hasWitchsArmaments`, `hasHexFocus`, `hasSplitHex`, `hasHexMaster`, `hasSpiritFamiliar`), `classSpellExtras.ts`: `hasPatronsTruth` → secondo slot di 10° rango (liv. 20, descrizione coerente), `RestModal` (`getFocusAfterRefocus`/Hex Focus: «Whenever you Refocus, completely refill your focus pool»: coerente), `situationalEffects.ts` (`getWildNailsDamage`).
- Per le schede salvate per slug (dopo `migrateFeatIds`) tutto questo funzionava gia': la novita' e' solo il riconoscimento per `_id`. Nessun numero della scheda cambia per schede gia' migrate.

## Badge e testi dei modali confrontati con le descrizioni
- Spellbook Prodigy, Archwizard's Might (slot di 10° rango extra), Hex Focus (Refocus riempie la riserva), Split Hex («reduce its rank by 2», secondo bersaglio), Cackle: coerenti.
- **LACUNA DI REGOLA, non corretta (decisione di design)**: Spell Mastery (liv. 20) dice «Select any four spells of 9th rank or lower that are in your spellbook; each of a different rank … automatically prepared … and you gain an extra spell slot for each spell». In `wizardSpellbook.ts` `getSpellMasterySpells` prende invece gli incantesimi *firma* del Mago (`getSignatureSpells`, un altro concetto) e li mette tra i preparati in automatico; nessun modulo aggiunge i 4 slot extra (verificato con grep su tutto `src`: `spell-mastery`/`hasSpellMastery` compaiono solo in `wizardSpellbook.ts`, `WizardModal`, test). La carta «Padronanza incantesimi» mostra `signatureSpells.length`, che non e' il numero di incantesimi padroneggiati scelti. Da decidere: scelta dei 4 incantesimi (uno per rango diverso) + 4 slot extra.
- **Corretto**: `witch.hexMasterDescription` diceva «Puoi lanciare due malefici per round»; la descrizione di Hex Master dice che non sei piu' limitato a un solo malefico per turno e che Risata Sguaiata (Cackle) sostiene tutti i malefici attivi con durata sostenuta. Aggiornati EN e IT (termine italiano come nel progetto: «Risata Sguaiata», «Sostenere»). La funzione `canCastTwoHexesPerRound` (nome e commento «two hexes per round», nessun chiamante) non e' stata toccata.

## Test
- `wizardSimpleFeats.featId.test.ts` (nuovo): 28 rilevatori dalla tabella del sorgente, `_id` dai dati → true, slug → true, assente/altro → false, sopra livello e archetipo inattivo → false; copertura dei talenti di classe del Mago letta dalle cartelle dei dati (`_id` dei JSON in `feats/class/wizard`: ogni talento ha un rilevatore o e' in un elenco esplicito di quelli senza o letti altrove); doppioni assenti; `hasSpellMastery`/`hasReclaimSpell` (livello 20, slug e `_id`, niente `reclaim-spell-id`); `hasWizardFeat`/`getWizardFeats`/`getWizardFeatsByLevel`/`getWizardFeatCount` (id di classe da `getClassIdByName`, slug e `_id` nel parametro e nella voce, altra classe → 0); Arcane Breadth. 36 test verdi.
- `witchSimpleFeats.featId.test.ts` (nuovo): 22 rilevatori dalla tabella + 12 su `isFeat` (slug vero e `_id` presi dai dati cercando il talento Witch con quello slug senza apostrofi); Improved Familiar (`improved-familiar` non esiste, `improved-familiar-witch` si); Spirit Familiar (`_id`, slug, vecchio slug; non quello dell'Animista); contatori Lezioni con slug e `_id`; predicati; `isLessonFeat` assente. 41 test verdi (con i parametrici).
- «Rosso prima»: non rieseguito sul vecchio codice; e' l'audit `featSlugOnly` (53 casi dichiarati → 0) e `featSlugUnknown` (3 → 0).

## Comandi eseguiti (2 worker, un comando alla volta)
- `npx vitest run --maxWorkers=2`: 11 file (i due featId, witchSimpleFeats.slug, witchArmaments, classSimpleFeats.activeFeats.d/e, incantatori.activeFeats, classArchetypeDedication, classIdChecks, importCycles, rawFeatsReads.audit) 235/235 verdi; altri 7 file (witchSpells, witchHexSlug, wizardBond, wizardSpellshape, wizardThesisTools, wizardUnifiedTheory, archetypeLabels) 76/76 verdi.
- `npx vitest run --config vitest.audit.config.ts --maxWorkers=2 --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file, 40/40 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e audit completo (limite risorse). Browser: solo due stringhe i18n (descrizione di Hex Master nel modale della Strega).

## Da ricontrollare nel browser
- Scheda Strega con Hex Master (livello 20): il testo della sezione mostra la nuova descrizione (EN/IT), senza overflow a 375 px.

## Correttivo (revisione: 1 media, 1 bassa)
- **MEDIA, base non contenuta**: unito `lavoro/seguiti-finali-2` nel branch (merge). Unico conflitto: `wizardSimpleFeats.ts` (`hasWizardFeat`): tenuta la guardia della base `!!character.classId && character.classId === wizardClassId` con `getClassIdByName('Wizard')` e, in piu', il confronto del talento via `featIdMatches` (slug o `_id`). `getWizardFeats` e `getWizardFeatsByLevel` gia' allineati alla base. I due `*.known.ts` si sono uniti senza conflitto: righe della base intatte, nessuna riga wizard/witch (le tre mie erano gia' tolte).
- **BASSA**: `situationalToggleCoverage.audit.test.ts`, motivo di `bond-conservation|spellshape`: il rimando a `wizardSimpleFeats.ts` e' tolto (`hasBondConservation` vive solo in `wizardBond.ts`). Gli altri rimandi a `wizardSimpleFeats.ts`/`witchSimpleFeats.ts` (`nonlethal-spell`, `split-hex`, `sympathetic-strike`) restano validi: quei rilevatori esistono ancora.
- Verifiche dopo il merge (2 worker, un comando alla volta): 9 file Mago/Strega (i due featId, witchSimpleFeats.slug, witchArmaments, classSimpleFeats.activeFeats.e, incantatori.activeFeats, wizardBond, wizardSpellshape, witchSpells) 157/157; `archetypeDedicationsSlugId`, `situationalToggleCoverage.audit`, `importCycles`, `rawFeatsReads.audit` 38/38; audit `featSlugOnly` + `featSlugUnknown` (maxForks=2) 40/40; `tsc -b` pulito.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un controllo sui letterali di 16 caratteri accanto a `classId` troverebbe gli id di classe scritti a mano (qui erano 3 in `wizardSimpleFeats.ts`; `getClassIdByName` e' la via giusta); gli altri `*SimpleFeats` non sono stati scansionati per questo schema.
- Decisione di design aperta: Spell Mastery (vedi sopra).
- Lezione nuova: nessuna.
