# Revisione 772, verifica dell'elenco chiuso (punta `241d1da2e`)

PR #772 (`claude/fix-abilita-divinita-dedizioni`). Diff `1742a8791..241d1da2e`, 21 file. Elenco: 20 voci del giro finale. Le voci B (4, 6, 8b, 13, 18) non sono giudicate qui.

## Esito

**Tutte le 13 voci A sono chiuse. Le 3 voci dichiarate false (12, 17, 19) lo sono davvero. Nel diff non ci sono difetti nuovi né alti né medi: solo 1 nota bassa, già dichiarata dal delegato, e 1 cosmetica.**

Metodo: copia temporanea della punta (`git worktree add --detach` nello scratchpad, giunzione a `node_modules`, `generate:pf2e-data`), poi rimossa: prima la giunzione, poi il worktree. Vitest con `maxForks=2`, un comando alla volta.

Base senza guasti: 10 file (`featSkillGrantWalk`, `concessioniCoppie`, `dedizioniAbilita`, `dedizioniGiaAddestrate`, `dedizioniLoreFisse`, `giaAddestratoPianoScheda`, `classDeitySkill`, `wildHunterDedication`, `qaFixtures`, `skillTrainingSorcererDedication.dom`), 3879 verdi e 32 saltati.

## Voci A

Ogni guasto riporta il codice com'era alla punta `1742a8791`, o lo rompe apposta; dopo la prova il file torna com'era.

| Voce | Chiusa | Prova |
|---|---|---|
| 1 due Dedizioni allo stesso livello | sì nel piano e sulle schede nuove; per le schede salvate vedi N1 | `judgingGroup` torna `undefined` → rossi i due ordini Psychic/Harrower (`featSkillGrantWalk.test.ts`, «one replacement, not two»). Il test guarda anche la scheda (Arcana, Fortune-Telling Lore, Occultism) |
| 2 Custom Pack | sì | tolto `applyCustomProficiencies` dalla scheda senza il talento → rosso «Harrower con Occultismo dalla libreria» (`giaAddestratoPianoScheda`) |
| 3 abilità propria letta dalla Lore | sì | ripristinato il vecchio `getOwnSkillChoice` → rossi Lion Blade «Medicine» e «Stealth» (`dedizioniLoreFisse`). Controprova: `allowed` forzato vuoto → rossi Bright Lion, Lion Blade, Magic Warrior e Student of Perfection. Tutte e quattro le Dedizioni con `@ownSkill` hanno il menu col flag `skill` nel JSON (Student of Perfection è il secondo dei due ChoiceSet, ed è letto) |
| 5 casella senza opzioni | sì | tolta la riga `featPlanChoices.ts:548` → rossi Stellar Dancer e Rose Warden (`featSkillGrantWalk`). Sixth Pillar e Hellknight Preferment non hanno un test proprio, ma passano dalla stessa riga generica |
| 7 fixture DD6 | sì | spec e JSON con lo slug `animal-order` → rosso «numeri chiave» (il menu ha 2 voci «Animal», ne vuole 1). `POBvoXifa9HaejAg` è l'Animal Order (`class-features/animal-order.json`) |
| 8a Shelyn, `before` | sì | `rank` al posto di `before` → rosso «two divine skills (Shelyn)». È un test diretto del walker: i dati vengono scritti a mano, come dice la voce |
| 9 `without` del controllore | sì | guasto di produzione: il walker prende la scelta «already» anche senza abilità già addestrata (`featSkillGrantWalk.ts:158`, `|| ctx.picks?.length`). Il caso Summoner nuovo dà rosso (Acrobatics e Arcana «has no box but counts»). Lo stesso guasto col vecchio `without` dà verde: è proprio il buco della voce |
| 10 `withoutRankPick` | sì | `character.ts` della punta vecchia → rossi «grado nella mappa ma nessuna scelta salvata» e «Mantide Rossa: l'alias scala» |
| 11 copie vuote di Hellbreaker | sì | `featSelection.ts` della punta vecchia → rosso «Hellbreaker ripreso…» (`[undefined, undefined]`) |
| 14 memo dopo `rawId` | sì, a lettura | `resetPlanRecalcMemo()` nel `finally` (`dedizioniLoreFisse.test.ts:696`). Il memo è globale (`planRecalc.ts:89`) |
| 15 commento Hellbreaker | sì, a lettura | il JSON dice: due Conoscenze Aggiuntive (Devil e Hellknight) e, se una o entrambe erano già addestrate, una sola Lore a scelta. Il commento nuovo dice questo |
| 16 spazi | sì, a lettura | `featurePlanChoices.ts:193`, `ruleFields.known.ts:223`, riga vuota tolta in `skillTrainingSorcererDedication.dom.test.tsx` |
| 20 Wild Hunter | sì | `loreOrFree` rimesso → rossi «con la Lore di caccia già addestrata non apre nessuna scelta» e la guardia nuova di `dedizioniGiaAddestrate` |

**Regola della voce 20.** Description JSON: «gain the Additional Lore feat for Hunting Lore», senza frase di ripiego, e `rules` vuote. Il manuale `PF 2e - Feybound.txt` dice lo stesso. AoN (agente web-fetch) conferma: `Archetypes.aspx?ID=403`, Feybound p. 30, talento di 8° livello, nessuna clausola «already trained». Anche Additional Lore (`Feats.aspx?ID=5114`, Player Core p. 252) non ha ripiego. `trained('Hunting Lore', { granted: true })` è corretto.

**Guardie nuove** (righe del diff):
- tolta Rose Warden da `EXCLUDED` → la guardia «ogni Dedizione la cui concessione offre una scelta…» va in rosso con `rose warden dedication`. Non è vuota.
- `grantedOutside` in `dedizioniLoreFisse` non l'ho provata con un guasto suo: le Dedizioni che la farebbero scattare oggi fanno scattare anche la guardia sul testo.

## Voci dichiarate false

| Voce | Falsa | Prova |
|---|---|---|
| 12 `loresFromElsewhere` | sì, per la produzione | Sonda: Guerriero 2 Shisk Lorekeeper con Espionage Lore dal retaggio, poi Lion Blade. La scheda e il piano aprono la sostitutiva (`feat-1-grantPick_0`), e scelta conta (Fortune-Telling Lore addestrata). È vero che `calculateDedicationAdditionalChoices(feat, scheda)` chiamata con la Dedizione già sulla scheda restituisce `[]` (con la Lore da Additional Lore restituisce la casella). Però nessun chiamante di produzione lo fa: `featPlanChoices.ts:265` passa la base senza il talento; `needsAdditionalSkillChoice` (`featSkillEffects.ts:498`) non ha chiamanti fuori dai test |
| 17 `after` senza test | sì | tolto `after` a Dual Studies e alla seconda scelta di Shisk → rossi due test di `featSkillGrantWalk.test.ts` («Dual Studies: your skill is trained, expert at 7», «Lorekeeper Shisk heritage… both expert from level 5»). Esistevano già alla base `origin/lavoro/migliorie-6`. Il mio B1 del giro precedente era sbagliato: avevo lanciato solo i 10 file della PR, e questo non c'era |
| 19 obbligo di un caso per ogni chiave di `PROMISED` | sì | `concessioniCoppie.test.ts:278` (alla punta `1742a8791` era la riga 261): `expect([...new Set(cases.map(c => c.feat))].sort()).toEqual(Object.keys(PROMISED).sort())`. Il mio C1 era sbagliato |

## Voce 1: la regola sul testo

La regex `/already trained/i` sulle Dedizioni senza concessione curata tocca **20** Dedizioni, non 21 (sonda su `getFeats()`):
- Alchemist, Barbarian, Bard, Bloodrager, Captivator, Corpse Tender, Guardian, Investigator, Juggler, Kineticist;
- Magus, Marshal, Necromancer, Psychic, Ranger, Rogue, Spellshot, Swashbuckler, Wandering Chef, Wizard.

Schede provate per romperla (Guerriero 2, Archetipo Libero, le due Dedizioni al 2°, in tutti e due gli ordini, caselle riempite dal piano):

| Scheda | Risultato |
|---|---|
| S1 Captivator + Bright Lion (Raggiro) | Captivator vede Bright Lion e ne offre l'esperto; Bright Lion non vede Captivator. Uno solo dei due vede l'altro, in entrambi gli ordini. Prima, con Captivator senza gruppo, si vedevano a vicenda (a lettura del codice, non eseguito su `1742a8791`) |
| S2 Alchemist + Wandering Chef (Artigianato) | una sola sostitutiva (`feat-1-conditionalSkill_0`) in entrambi gli ordini; la scheda addestra Artigianato più la scelta |
| S3 Rogue + Butterfly Blade (Furtività) | gradi coerenti col piano in entrambi gli ordini; nessuna casella doppia |
| S4 come S2, con Artigianato già addestrato dal 1° | due sostitutive, una per Dedizione: corretto |

Nessuna delle quattro schede rompe la regola.

## Righe del diff: difetti nuovi

### N1 (bassa, residuo della voce 1 sulle schede salvate; dichiarato dal delegato, non riprodotto da me)

Una scheda salvata con la sostitutiva di Psychic continua ad addestrarla, anche quando il piano, ora, per Psychic non apre più la casella.

- **Non è una regressione del diff.** Sulla punta `1742a8791` la stessa scheda aveva due caselle e due sostitutive. Ora il piano ne mostra una, ma la scelta salvata sulla prima resta valida sulla scheda.
- **Dove:** `recalcAbilitiesSkills.ts:209` cambia solo il giudizio. La scheda applica le scelte delle Dedizioni senza concessione curata da `getFeatChoiceTrainings` (`featSkillEffects.ts:74`), che non legge quel giudizio.
- **Scheda** (forma del delegato): Psychic elencato per primo, Harrower al 2°, scheda salvata prima di questa punta con una sostitutiva su Psychic. Nella sua tabella, voce 1, il delegato scrive «continua ad addestrarla».
- **Non verificato:** se il valore salvato tenga in vita la casella nel piano, così che il giocatore possa toglierlo.
- **Portata:** serve un GM che tolga il limite delle due Dedizioni, più una scheda salvata così.
- **Correzione possibile:** a parte, se serve. `getFeatChoiceTrainings` dovrebbe ignorare la scelta `conditionalSkill_` di una Dedizione che, giudicata, non ha più la casella.

### C1 (cosmetica): il commento di `judgingGroup` dice «a Dedication whose text gives a replacement», ma la regex prende anche Captivator e Marshal

- **Dove:** `recalcAbilitiesSkills.ts:203-209`.
- Captivator e Marshal dicono «trained … or expert if already trained»: per la logica sono del gruppo 1, non del 2. Con il gruppo 2 l'ordine resta coerente (S1: uno solo vede l'altro), quindi nessun grado è sbagliato.
- **Correzione:** aggiornare il commento, oppure mettere `/instead become trained|skill of your choice/` per il gruppo 2 e `/become an expert/` per l'1.

**Righe controllate senza rilievi:**
- `withoutRankPick` (`character.ts:2501-2515`): spostare gli alias non tocca le schede nuove. Sonda: Rogue 8 con Linguist, Red Mantis Assassin (`redMantisAssassinDedication_0`), Animal Actor (`grantPick_0_0`) e Dandy, tutte le caselle riempite. `migrateCharacter` lascia `choices` e `choiceMap` identici, e anche i gradi dopo il ricalcolo.
- `featSelection.ts:149-150`: il valore predefinito della Lore vale solo per Additional Lore vuota con un `preset`. Le copie che il giocatore sceglie da sé (senza `preset`) non cambiano.
- `featPlanChoices.ts:548`: la casella si salta solo se il menu chiuso è vuoto e non c'è un valore salvato. Il valore salvato la tiene in vita; l'indice delle altre caselle non cambia (`choiceIndex: index`).
- `getOwnSkillChoice`: controllato sopra (voce 3).
- `concessioniCoppie` (`filled`, `check`), `choose.ts`, le guardie nuove: nessun rilievo.

## Report del delegato (letto alla fine)

- Le prove delle voci A e delle false coincidono con le mie.
- «21 Dedizioni» per la voce 1: la mia sonda ne conta 20 (elenco sopra).
- N1 è dichiarato nella riga della voce 1 («continua ad addestrarla»).

## Non verificato

- Nessun controllo nel browser. Suite completa, `tsc -b`, lint e audit non lanciati: vanno nella CI. Ho lanciato i 10 file sopra più `evocatori.activeFeats`, `skillIncreaseOrder`, `choiceMenuLabels` e `PetsPanelEidolonCard` (per la voce 17).
- N1 non riprodotto: è dedotto dal codice e dalla riga del delegato.
- Sixth Pillar e Hellknight Preferment (voce 5) non provati uno per uno.

## Da ricontrollare nel browser

- Guerriero 2, Archetipo Libero, Captivator e Bright Lion al 2°: nel menu di Captivator c'è «Raggiro: esperto» solo dopo aver scelto Raggiro in Bright Lion, e Bright Lion resta «addestrato».

## Aggiunta: punta `ee0e78579` (sopra `241d1da2e`)

`git diff 241d1da2e ee0e78579`: 5 file, prove per le voci false 6b, 12, 17 e 19.

**Codice dell'app: nessun cambio.** In `featSkillGrantWalk.ts:214` e in `loreSources.ts:41` c'è una riga di commento in più ciascuno. Le altre righe nuove sono test (`featSkillGrantWalk.test.ts`, `concessioniCoppie.test.ts`) e il report del delegato.

| Voce | La prova regge | Verifica |
|---|---|---|
| 6b chiave prefissata dell'Oracolo | sì | Test nuovo `featSkillGrantWalk.test.ts:361`: Guerriero 2 con Oracle Dedication e il mistero solo in `oracle-dedication_mystery_0` (Battaglia) → Atletica addestrata. Non è un test vuoto: con il guasto `value = choiceMap.mystery` (`featSkillGrantWalk.ts:215`) Atletica è «untrained» e il test va in rosso. Il commento dice il vero: con `migrateFeatPlanChoices` resa inerte per l'Oracolo il test va in rosso, quindi il valore arriva da lì in `choices[0]` |
| 12 | sì | solo un commento in `loreSources.ts`. Le righe citate (`featSkillGrantWalk.ts:288`, `dedizioniLoreFisse.test.ts:385`, `:420`, `:714`, `:721`) sono quelle giuste. Vale quanto scritto sopra: l'analizzatore chiamato con la Dedizione sulla scheda sbaglia, ma nessun chiamante dell'app lo fa |
| 17 | sì | `featSkillGrantWalk.test.ts:175` (Shisk) e `:214` (Dual Studies): sono i due test che ho visto rossi col guasto |
| 19 | sì | commento a `concessioniCoppie.test.ts:210`; l'asserzione è a `:279` |

Dopo il ripristino: `featSkillGrantWalk.test.ts` e `concessioniCoppie.test.ts` alla punta `ee0e78579`, 41 verdi. La copia temporanea è stata rimossa, prima la giunzione.

ELENCO COMPLETO: 2
