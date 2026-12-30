# SF2 livello dello slot nelle sotto-scelte (B598, B599)

## Esito
Fatto. Branch `lavoro/sf2-livello-slot` (da `lavoro/seguiti-finali-2`). Commit: B598 `d8974780c`, B599 nel commit successivo. Niente push.

## File e comportamento
- **B598** `src/utils/featPlanChoices.ts`: baseline (`recalculateForPlan`), `factsLevel` (predicati dei ChoiceSet) e `baselineFacts` (opzioni a rango, Aldori) usano ora il livello dello slot (`entry.level`, minimo 1) invece di `Math.max(character.level, entry.level)`. Coerente con B597 (limite dei talenti offerti: rinominato `featSlotLevel` per non collidere con il nuovo `slotLevel`). Il talento resta sempre in `feats` (invariante builder): sotto lo slot cambia solo la build contro cui si giudicano le opzioni.
- **B599** livello dei talenti concessi = livello di chi li concede:
  - `druidGaps.ts`: Order Explorer concede il talento dell'ordine con il livello della voce Order Explorer; Shield Block e Voice of Nature (privilegi di 1° livello) restano a 1. Le voci già salvate a livello 1 vengono riallineate (una volta, idempotente).
  - `commanderSimpleFeats.ts`: Lengthy Diversion (da Deceptive Tactics) e Battle Medicine (da Officer's Medical Training) prendono il livello della voce genitore; Shield Block (privilegio) resta 1; riallineamento delle voci vecchie.
  - `rogueEldritchTrickster.ts`: **nessuna modifica**. La Dedizione viene dal racket, privilegio di 1° livello scelto alla creazione («anche senza il prerequisito di livello»); a 1 resta giusto. Alzarlo a 2 (livello del talento) la nasconderebbe ai filtri `f.level <= character.level` a livello 1. Test aggiunto che fissa il comportamento.
- Frase della `description` (Eldritch Trickster): «You gain that archetype's dedication feat as a bonus feat even though you don't meet its level prerequisite».

Altri `level: 1` fissi con grant simile (solo elenco, nessuna correzione): `backgroundSkillFeat`, `oracleMysteryFeat` (talento di abilità del background/mistero, 1°), `barbarianFuryFeat` (istinto, 1°), `clericDomainSystem:821` (Cloistered Cleric, 1°), `exemplarImmanence`/`thaumaturgeImplement` (Shield Block, privilegio), `fighterWarriorOfLegend:46` (Diehard: da verificare il livello di Warrior of Legend), `wizardThesisTools:126` e `featurePlanChoices:190`, `wizardUnifiedTheory:42` (tesi del mago, 1°), `originGrants` (heritage/background, 1°). Tutti privilegi o scelte di 1° livello, quindi corretti; l'unico da controllare è Warrior of Legend.

## Correttivo dopo la revisione (pf2e-reviewer)
- **Difetto alto**: con B599 la voce concessa (`source:'bonus'` + `grantedBy`, slotType 'skill'/'class') sta al livello del genitore, quindi poteva occupare uno slot vero di quel livello (Commander L2: Lengthy Diversion nello slot di abilità del 2; druido: talento dell'ordine in uno slot extra di classe). Convenzione già esistente: le voci concesse (bonus+grantedBy, specializzazione) sono righe libere in `levelSections`/`printLevels`, non occupano slot. Corretto in un punto solo: nuovo `src/utils/featSlotUsage.ts` (`occupiesFeatSlot`: false per `specialization:*` e per `source:'bonus'` con `grantedBy`; le dediche d'archetipo di classe hanno `source:'class'` e restano negli slot) usato da `featSlotRows.ts` (righe del piano e stampa), `featSelection.ts` (`usesSlot`, quindi `findOpenSlotFeatIndex` e sostituzione nello slot) e `customSlotRemoval.ts` (`findFeatInExtraSlot`).
- **Bassa**: `featPlanChoices.ts` `featSlotLevel` usa `slotLevel` normalizzato (niente NaN se `entry.level` manca).
- Test `featSlotUsage.test.ts` (4): Commander L2 con Deceptive Tactics → slot di abilità del 2 vuoto, `findOpenSlotFeatIndex` undefined; il talento scelto lì compare nella sua riga anche se la voce concessa viene prima; druido con Order Explorer in uno slot extra di classe → le righe di classe sono [talento scelto, Order Explorer] e `findFeatInExtraSlot` trova Order Explorer. Falliti 4/4 senza il fix, verdi dopo.
- Effetto collaterale voluto: altre voci concesse con `slotType` (Fury dell'istinto, Domain Initiate del Cloistered Cleric, Shield Block, Leap, Diehard) non occupano più uno slot dello stesso tipo/livello, coerente con la riga libera che già mostrano. 41 file / 403 test verdi sui file collegati.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/featPlanChoices` : 14 file, 95 test verdi (nuovo `featPlanChoices.test.ts`: fallito prima del fix, verde dopo).
- `npx vitest run druidGaps commanderSimpleFeats rogueEldritchTrickster commanderFixes` : 33 test verdi (i test B599 druido/comandante falliti prima).
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi messaggio al coordinatore.

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Nessuna (niente browser da brief).

## Non verificato
- Il test B598 usa Aldori Duelist Dedication (scelta a rango); Skill Training/Assurance non dipendono dal rango oltre il baseline `requireUntrained`, ora anch'esso al livello dello slot ma senza test dedicato.
- Le sotto-scelte di talento dei tre casi B599 non esistono (Shield Block, Lengthy Diversion, Battle Medicine, Order Explorer's feat senza ChoiceSet di talento): il test verifica il livello della voce concessa, che è ciò che limita la sotto-scelta.
- Warrior of Legend (livello del privilegio) non controllato.

## «Svuota» e le voci concesse (branch `lavoro/sf2-svuota-slot`, da `lavoro/seguiti-finali-2`)
- Difetto basso preesistente: `summarizeClearSlot` (clearFeatSlotConfirm.ts) e `clearFeatSlotType` (featSelection.ts) filtravano solo `f.slotType === slotType`, quindi la conferma «Svuota» del picker abilità di un Comandante contava e nominava Lengthy Diversion (concesso, senza slot) e `clearFeatSlotType` lo rimuoveva.
- Correzione: stesso `occupiesFeatSlot` (featSlotUsage.ts). Il riepilogo e la rimozione prendono solo i talenti che occupano lo slot; i talenti concessi dai talenti rimossi (`bonus` + `grantedBy`) vengono ancora tolti e contati per il flag Dedizione (tolta la condizione `slotType !== slotType` dal calcolo dei bonus, che ora non si sovrappone più ai talenti di slot). Con solo voci concesse nel tipo di slot non c'è nulla da svuotare (null).
- Test in `clearFeatSlotConfirm.test.ts` (3): Comandante L4 con Deceptive Tactics e Assurance (abilità, L2): il riepilogo elenca solo Assurance; `clearFeatSlotType('skill')` toglie Assurance e lascia Lengthy Diversion e Deceptive Tactics; con la sola Lengthy Diversion il riepilogo è 0 e la rimozione null. Senza il fix falliscono il primo e il terzo; il secondo (rimozione) passava già, perché il ricalcolo rigenera Lengthy Diversion: l'effetto visibile del difetto era la conferma sbagliata (conteggio e nomi) e il «nulla da svuotare» non riconosciuto.
- Verificato: 4 file / 44 test verdi (clearFeatSlotConfirm, featSelection, featSlotUsage, FeatBrowserDedicationFollowUp).

## «Svuota» secondo correttivo (branch `lavoro/sf2-svuota-2`, da `lavoro/sf2-svuota-slot`)
Due difetti trovati dalla revisione sul fix precedente.
1. (media) `removedIds` conteneva i `featId` salvati: per una scelta appena fatta è il rawId, mentre le concessioni di `applyGrantedFeats` hanno `grantedBy` = slug. Dedica scelta + «Svuota» subito lasciava il talento concesso orfano e fuori da riepilogo e flag Dedizione.
2. (bassa) Le concessioni di secondo livello (A → B → C) non venivano più tolte.
- Correzione: nuovo `collectGrantedFeats(feats, roots)` in `featSelection.ts` (esportato), usato da `clearFeatSlotType` e da `summarizeClearSlot`: parte dagli alias (slug + rawId, via `featAliases`) dei talenti nello slot e ripete fino a punto fisso, aggiungendo gli alias di ogni talento concesso trovato. Le radici non vengono mai restituite (nessun doppio conteggio). Selezione identica in rimozione e riepilogo.
- Test (4, `clearFeatSlotConfirm.test.ts`, nuovo describe «Clear: concessioni con grantedBy slug o a catena»): Multitalented salvato col rawId con Wizard Dedication `grantedBy` slug → riepilogo con flag Dedizione e rimozione di entrambi; stesso caso con featId slug (verde); catena a → b → c-dedication: conteggio 1, flag Dedizione, rimossi tutti e tre, resta solo il talento di classe; talento concesso da un talento fuori dallo slot svuotato resta. I primi due casi rossi (rawId e catena) fallivano prima del fix.
- Verificato: `clearFeatSlotConfirm` + `featSelection` 26 test verdi; `npx tsc -b` e `npx eslint` sui file toccati puliti.
- Da ricontrollare nel browser: nessuna (niente browser da brief). Non verificato: suite completa.
- Lezione nuova: docs/lezioni/qa-browser-5.md — `grantedBy` vs `featId` (alias slug/rawId e chiusura transitiva).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: grant `ensure*` con `level: 1` fisso → un test di scansione che per ogni voce con `grantedBy` confronti `level` col livello della fonte.
