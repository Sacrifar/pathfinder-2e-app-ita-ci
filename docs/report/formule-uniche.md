# Formule ripetute raccolte in funzioni uniche

## Esito

Fatto, sul ramo `claude/formule-uniche` (base `ab5794b43` = `79b3ab57f` + `ec7d1312b`). Nessun numero della scheda o della stampa cambia.

| Commit | Contenuto |
|---|---|
| `eceb50dfb` | modificatore di caratteristica |
| `7a5974e77` | limiti d'Ingombro e penalità dell'armatura |
| `dd2c6542e` | bonus di competenza e CD degli incantesimi |
| `069a09838` | grado più alto con slot e grado automatico |
| `155feb4c5` | correttivo: copie rimaste, guardia allargata, rimandi a codice tolto |

Unito con la variante «Competenza senza livello» (`63cec2d97`) sul ramo `claude/formule-e-variante`: i numeri cambiano solo a variante accesa, come descritto in [difetti-4a-codex.md](difetti-4a-codex.md).

## File e comportamento

| Conto | Funzione unica | Che cosa la usa ora |
|---|---|---|
| (punteggio − 10) / 2 | `getAbilityModifier`, `abilityModifier.ts` (nuovo) | 43 file; `pf2e-math.ts` la riesporta |
| Grado + livello | `getProficiencyBonusForRank` e `calculateProficiencyBonusWithVariant`, `proficiencyBonus.ts` (nuovo) | `spellStats`, `innateSpellStats`, `assuredKnowledge`, `formulaEvaluator`, `pets`, `inventorConstruct`, `inventorLightMortar`, `classProficiency`, `barbarianRageBlasts`, `recalcEffects`, `proficiencyTicks`, `trickMagicItem`, `petAreaDamage` (Soffio di Fuoco del drago da cavalcatura); `pf2e-math.ts` riesporta l'enum e la seconda funzione |
| CD degli incantesimi | `getSpellcastingStats` (già esistente) | `getMagusSpellDC` (Spellstrike) ed Eldritch Shot, che la rifacevano |
| Grado più alto con slot | `getMaxSlotRank`, `spellRanks.ts` (nuovo) | `sacredSpells`, `sorcererEvolutions`, `wizardBond`, `wizardThesisTools`, `WizardThesisPanels`, `sheetTabs`, `summonSources` (blocco di classe e di archetipo), `summonRules`, `staves`, `spellsPanelState` (repertorio di dedizione), `prereqValidator` (requisiti di incantesimo), `classSpellExtras` (grado degli slot vincolati) |
| Metà livello per eccesso | `getAutoHeightenRank`, `spellRanks.ts` | `SpellsPanel`, `SpellshapeBars`, `eldritchShotStrike`, `magusSpellstrikeStrike`, `psychicAmps`, `oracleChoices`, `sorcererBloodlineSpells`, `summonSources`, `druidWildShape`, `battleFormState`, `necromancerThralls`, `alchemistElixirs`, `weaponChoiceEffects`, `hellknightOrderBenefits` (due punti), `deepLore`, `runesmithRunes`, `clericReminders`, `allyOffers`, `MyAllyOffersSection`, `eidolonFeats` (Rinforzare Eidolon), `foundryCreatureToGMMonster` (trucchetti delle creature) |
| Penalità dell'armatura indossata | `getEquippedArmorPenalties`, `inventorArmor.ts` (nuova) | scheda, stampa, CD difensive, `DefensePanel`, `recalcMovementSenses`, `investigatorVials`, `MobileSheetControls` e `battleFormView` (solo la penalità «hindering») |
| Limiti d'Ingombro | `getBulkStatus` (già esistente) | `GearPanel` |

I tre file nuovi non hanno import di valore: si importano ovunque senza creare cicli.

**Tolti perché senza chiamanti** (test, audit e banco compresi): `bulkCalculator.ts`, blocco commentato di `DefensePanel`, `getInvestigatorIntMod`, `_getProficiencyBonus` (`DesktopCharacterLayout`), `calculateProficiencyBonus` e `calculateAttackBonusWithABP` (`pf2e-math`), `getEidolonProficiencyBonus`. `getHighestCastableRank` è sostituita da `getMaxSlotRank`.

**Una differenza fuori dai numeri:** se l'armatura indossata non si riesce a leggere, `DefensePanel`, `recalcMovementSenses`, `investigatorVials`, la scheda sul telefono e le forme di battaglia ora usano penalità 0, come già facevano scheda e stampa; prima l'errore si propagava.

### Chiamate a cui mancava l'argomento della variante «competenza senza livello» (elenco chiuso)

**Chiuso il 23/12** con [difetti-4a-codex.md](difetti-4a-codex.md). Le chiamate della tabella ora passano la variante a `getProficiencyBonusForRank`. I numeri di riga sono quelli dell'inventario originale. La guardia `proficiencyBonus.scan.test.ts` ammette solo l'uscita anticipata di `proficiencyTicks.ts`.

| Chiamata | Numeri interessati |
|---|---|
| `spellStats.ts:68`, `getSpellcastingStats` | attacco e CD degli incantesimi; corregge anche Spellstrike ed Eldritch Shot |
| `innateSpellStats.ts:129` | attacco e CD degli incantesimi innati |
| `assuredKnowledge.ts:50` | risultato di Assured Knowledge |
| `formulaEvaluator.ts:441`, `classDCTotalOf` | CD di classe dentro le formule |
| `data/pets.ts:1059`, `petCheck` | Percezione, salvezze e abilità di compagni ed eidolon |
| `data/pets.ts:1474`, `:1511`, `computeAnimalCompanionCombat` | attacco e CA del compagno animale |
| `data/pets.ts:1704`, `:1775`, `computeEidolonCombat` | attacco e CA dell'eidolon |
| `inventorConstruct.ts:220`, `calculateConstructStats` | tutti i numeri del costrutto |
| `inventorLightMortar.ts:50` (e il ripiego `:45`) | Tempra e Riflessi del mortaio |
| `trickMagicItem.ts:90` | solo il ripiego, quando manca il totale dell'abilità |
| `petAreaDamage.ts:155`, `companionAreas` | CD del Soffio di Fuoco del drago da cavalcatura (Fumo, livello 8, Cos +4: 24 a variante spenta, 16 con la variante; prima 24 in entrambi i casi) |

- In `pets.ts` i chiamanti passano la variante insieme al livello.
- `proficiencyTicks.ts:17` non la passa di proposito: con la variante il chiamante è già uscito.
- Il ripiego senza grado di `alchemistPoisons.ts` usa ora `proficiencyLevel`, come gli altri bonus senza grado ordinario.

### Che cosa non è stato unito

- `studiousCapacity.ts` e il conto di `SpellsPanel` sul grado massimo: contano anche un grado con zero slot.
- `CraftingPanel` (grado + metà livello): è il difetto 3.3. Con la variante usa la funzione comune, passandole mezzo livello.
- Regole diverse: `getTrickCastStats` e `mythicProficiencyBonus` (livello da `proficiencyLevel`), Eclectic Skill, `highestSlotRank` di `prereqValidator` (guarda tutte le fonti), `maxCastableRank`, le tabelle degli slot e i dadi di danno a metà livello.
- §2.7, §2.8 e §2.10 dell'inventario: rimandati.
- Trovati nella ricerca finale del correttivo e lasciati, col motivo:
  - `gmCheatCounteract.ts:34`: il minimo è 0, non 1, e un livello non intero è un errore;
  - `itemBattleFormDefs.ts:37`: metà del livello dell'oggetto, non del personaggio;
  - `animistApparitionCasting.ts:41`, `clericBattleCreed.ts:25`, `spellSlotProgression.ts`: tabelle degli slot per livello, col loro tetto;
  - `innateSpellSources*.ts`, `GMCheatSheet.tsx:99`: elenchi di livelli scritti come dati;
  - `sheetTabs.ts:73`, `summonSources.ts:346`, `signatureSpellRules.ts:38`: elencano i gradi con slot, non il più alto.

Altri lettori controllati: tutti i chiamanti delle funzioni tolte o spostate, con `git grep` su `src/`.

## Comandi eseguiti

- **Fotografia dei numeri prima e dopo** (sonda fuori dal repo): 22 personaggi, ciascuno con e senza variante e con punteggi originali e dispari; ricalcolo, funzioni dei moduli toccati, cinque pagine di stampa, scheda disegnata con tutte le linguette. 64.202 voci. Dopo i punti 1-3: 0 diverse. Dopo il punto 4: 13 diverse, tutte `getMaxSpellRank` chiamata dalla sonda con un numero al posto del personaggio (prima `NaN`, ora 1); nell'app riceve sempre un personaggio.
- Test pertinenti: 195 file, 3510 test, verdi (139 s, `maxForks=2`).
- `importCycles.test.ts` dopo il punto 3: verde, nessun ciclo nuovo; dopo il punto 4 rientra in test:guardie.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati nei punti 3 e 4: 0 errori. `git diff --check`: pulito.
- **Sonda delle formule** (fuori dal repo), per le strade che i 22 personaggi non toccano: formule vecchie riscritte a mano contro le funzioni nuove, livelli 1-20 per tutti i gradi, sette forme di slot, CD di Eldritch Shot e Spellstrike con condizioni, bonus e variante. 3.242 confronti, tutti uguali.
- test:guardie: esito verde in 726 s (114 file di test).

**Correttivo:**

- Sonda uguale lanciata sul codice di `826a090b8` e sul nuovo: 69.563 voci, 0 diverse. Comprende:
  - 1.039 schede ricalcolate dai personaggi del kit QA (livello proprio, 9 e 20): slot vincolati, bastoni, repertorio di classe e di dedizione (solo 11 voci);
  - 278 talenti con requisiti di incantesimo su 178 incantatori;
  - rune, Eternal Bane e Blessing, Rinforzare Eidolon e tutte le offerte agli alleati ai livelli 1-20; trucchetti delle creature dal livello -1 al 28;
  - drago da cavalcatura ai livelli 1-20, con e senza variante, addestrato ed esperto;
  - le 5 armature «hindering» e altri 4 casi (due pesanti senza il tratto, nessuna armatura, armatura inesistente), con sei personalizzazioni a mano, su scheda del telefono e forme di battaglia.
- Test pertinenti: 191 file, 3628 test, verdi (`maxForks=2`), `importCycles` compreso. `npx tsc -b`: pulito. `npx eslint` sui 15 file di codice toccati: 0 errori. `git diff --check`: pulito.
- `test:guardie` non ripetuto. `foundryCreatureToGMMonster.test.ts` e `monsterRowsItScan.test.ts` non lanciati: caricano tutto l'indice delle creature e girano solo con `test:isolated`, in CI.

## Checklist

1. Test rosso prima del fix: sì, la guardia (vedi sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: n.a., nessun rilevatore toccato.
5. Livello: sì, personaggi di livello basso e alto nella fotografia.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati non salvati: n.a., nessun campo nuovo.
8. Desktop e mobile: la fotografia disegna la scheda desktop; quella mobile non è stata disegnata (vedi «Non verificato»).
9. Doppia applicazione: n.a., nessun effetto nuovo.
10. Il report dice quello che fa il codice: sì, elenchi ricavati dal diff e da `git grep`.
11. Regola dal manuale: n.a., nessuna regola cambia.
12. Giro di critica: sì; ricontrollati i casi limite (grado mancante, livello mancante, grado con zero slot).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, 195 file trovati per nome e con grep.
15. Tutte le strade dello stesso dato: sì, fino a scheda desktop e stampa.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

`src/utils/abilityModifier.scan.test.ts` › «la formula non torna nel codice dell'app: usa getAbilityModifier»: rosso prima del punto 2, con `GearPanel.tsx:114` e `bulkCalculator.ts:146`; verde dopo. È in `scripts/test-guardie.mjs`. Gli altri punti non correggono difetti: la prova è la fotografia.

Nel correttivo la guardia vede anche `/ 2 - 5` e `/ 2) - 5`, ignora commenti e stringhe e ha una lista chiusa di eccezioni col motivo, oggi vuota (una voce che non serve più la fa fallire). Vista rossa con un file di prova, poi tolto: segnalate le due copie, non il commento né la stringa.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente di specifico: nessun aspetto e nessun numero cambia.

## Non verificato

- Suite completa, banco, audit e build: vanno in CI, li lancia il coordinatore.
- Scheda mobile non disegnata nella fotografia (nel correttivo solo il riquadro del profilo, con la Velocità); le funzioni che legge sono le stesse.
- Eldritch Shot, mente cosciente dello Psichico, Divine Access, Arcane Evolution, Sacred Spells e raffiche dell'Ira: nessuno dei 22 personaggi li ha. Le loro formule sono provate dalla sonda, non da una scheda disegnata.

## Decisioni richieste

Nessuna.

## Candidato strumento

Nessuno. La guardia sulle chiamate a `getProficiencyBonusForRank` senza la variante, proposta qui, esiste: `proficiencyBonus.scan.test.ts`.
