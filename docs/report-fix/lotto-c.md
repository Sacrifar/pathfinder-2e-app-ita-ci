# Lotto C: scelte di abilità descritte solo nel testo

Test: `src/utils/skillChoiceFeatsLotC.test.ts` (10 test verdi) + `featSkillGrantWalk.test.ts` e `advancedMulticlassFeats.test.ts` ancora verdi. `npx tsc -b` pulito, eslint senza errori sui file toccati, `check:delegato -- --shared` VERDE.

## Punto 1: "addestrato in X (o altra abilità se già addestrato)": implementato
Meccanismo già esistente: `src/data/featSkillGrants.ts` (`trained(X, { already: { atLeast: 1, pick: FREE_SKILL } })`, come Witch/Gunslinger Dedication e Old-Blood Vishkanya). Nessun codice nuovo: aggiunte 7 voci.
- Bouncy Goblin (Acrobatics), Adroit Manipulation (Thievery), Innocuous, Harmless Doll, Round Ears, Childlike Plant (Deception). Frasi: "You gain the trained proficiency rank in Acrobatics (or another skill of your choice, if you were already trained in Acrobatics)", analoghe; Childlike Plant: "You become trained in Deception (or another skill if you're already trained in Deception)".
- Hellknight Preferment (liv 6): "You gain expert proficiency rank in Intimidation (or in another skill in which you're trained of your choice, if you were already an expert in Intimidation)". Voce `expert('Intimidation', { already: { atLeast: 2, pick: { options: 'trained', rank: 'expert' } } })` (come Sixth Pillar Dedication).
Prova (test): non addestrato → addestrato, nessuno slot; già addestrato (seconda copia dello stesso talento, che lo addestra la prima) → uno slot di scelta, la scelta (Survival) risulta addestrata; senza "già addestrato" la scelta salvata non si applica. Hellknight: Ranger (Survival addestrata), due copie liv 8: Intimidation esperta, Survival esperta; a livello 7 l'effetto sparisce (Survival solo addestrata, Intimidation no) e le scelte restano su `feats[]`; a 8 tornano.
Limiti: lo slot libero elenca tutte le abilità, compresa quella già addestrata (stesso comportamento degli altri `grantPick`; filtrarla richiede un edit in `featPlanChoices.ts`, fuori area). La regola Foundry (ActiveEffectLike) di questi talenti viene scavalcata dalla tabella (`getFeatSkillGrantByName` fa `continue`): risultato identico. I test di "già addestrato" usano una seconda copia del talento perché `recalculateCharacter` ricostruisce le abilità da zero e una skill increase non è visibile al walker alla stessa altezza.

## Punto 2: scelta di abilità: implementato
`FEAT_SUPPLEMENT_RULES` (ChoiceSet con opzioni `PF2E.Skill.<Nome>`, localizzate dai label Foundry già gestiti), prompt `'Choose'` (tradotto "builder.choice").
- Bestiary Scholar: "choose one of the following skills in which you have attained master proficiency: Arcana, Crafting, Nature, Occultism, or Religion." → 5 opzioni.
- Masterful Obfuscation: "choose one skill with the Recall Knowledge action in which you have attained master proficiency." → Arcana, Crafting, Medicine, Nature, Occultism, Religion, Society (non Lore: non è un'abilità fissa).
- Consult the Spirits: "Choose Nature, Occultism, or Religion when you select this feat" + "You can select this feat multiple times, each time picking a different skill" → 3 opzioni; nuova chiave di regola `distinctAcrossCopies` (`featChoiceParsing.ts` → `FeatChoice.distinctOwnerFeatId`; `featChoiceOptions.ts` esclude le scelte delle altre copie). La scelta salvata della copia resta visibile.
Prova: le opzioni esatte per i tre; per Consult the Spirits la seconda copia offre solo le due abilità non scelte, la prima mantiene la propria.
Non modellato: il requisito "master" nell'abilità scelta non è filtrato (è un prerequisito del talento); la scelta è solo registrata, nessuna competenza concessa (non c'è nulla da concedere: il talento sfrutta il rango già posseduto).

## Punto 3: solo verifica (nessuna implementazione)
Controllati per nome, slug e `_id` in `src/` (esclusi pf2e/) e in `docs/audit/overrides`. Nessuno aggiunto alla whitelist, perché NON gestiti.
- **Magical Knowledge** (`yOybxBkebeeuHWuy`, regole vuote): "Increase your proficiency rank in one of Arcana, Nature, Occultism, or Religion from expert to master and in another from trained to expert. You gain a skill feat associated with each of the skills you chose." Il codice (`thaumaturgeArchetype.ts`, modale) rileva solo la presenza del talento: né scelta delle due abilità né aumenti di rango né i due talenti di abilità. Buco reale, 2-3 scelte.
- **Adept Storyteller** (`Lj39KxIDs7irpOHs`, regole vuote): "You gain two Performance skill feats of 7th level or lower that you meet the prerequisites for" (+ i Recall Knowledge valgono per i prerequisiti di Performance). Nessuna gestione (override audit: stato B). Buco reale: due talenti di abilità Performance a scelta.
- **Elemental Overlap** (`mIL5Qw3mBgvNggZ0`, regole vuote): "Gain a composite impulse feat that includes your kinetic element... The feat's level must be lower than the level at which you selected Elemental Overlap... can select this feat more than once, choosing a different impulse feat each time." Gestione assente nella scelta; area cineta (`kineticist.json` override).
- **Holy Bloom** (`p6TGLeRmYINvbLNW`, regola `ActorTraits` holy non letta) / **Holy Flower** (`C0lm4rtptGdRbLem`, regole vuote): scelta del dominio libertà/zelo, incantesimo di dominio iniziale/avanzato, focus pool, competenza di lancio; Holy Flower: "the advanced domain spell from the domain you chose with Holy Bloom". Nessuna gestione (override rose-warden: Holy Flower B, Holy Bloom D). Rientra nell'area incantesimi/domini (lotto B), non toccata.
- **Malleable Mental Forge** (`PccekOihIbRWdDky`, regole vuote): "you can choose any two weapon traits from the Mental Forge feat to place on your weapon for 24 hours": scelta giornaliera di tratti, nessuna gestione (override mind-smith: presente). Più vicina a un promemoria/scelta giornaliera (area lotto D/mind smith).
Proposta: un lotto successivo per Magical Knowledge + Adept Storyteller (scelte di abilità/talenti di abilità), uno per Holy Bloom/Flower col lotto B.

## Da ricontrollare nel browser
- Scheda con Bouncy Goblin (Swashbuckler, Acrobatics già addestrata) a livello 1 (1440 e 375 px): nella voce del talento compare una scelta di abilità libera; con Guerriero senza Acrobatics: nessuna scelta e Acrobatics addestrata.
- Hellknight Preferment a 6+ con Intimidation già esperta: scelta di un'altra abilità addestrata.
- Bestiary Scholar / Masterful Obfuscation / Consult the Spirits (due copie): menu con nomi italiani delle abilità; la seconda copia di Consult the Spirits non offre la prima scelta.
- Il testo del prompt "Choose" in italiano ("Scelta").

## Baseline
`tsc -b` pulito al momento della chiusura. Nessun rosso altrui incontrato.
