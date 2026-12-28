# Rapporto workflow: lotto 4c, talenti attivi

Il workflow ha migrato i lettori grezzi di `character.feats` a `getActiveFeats` / `getEffectiveFeats` per 7 gruppi su 8. Ogni gruppo ha avuto una migrazione, una revisione e, se serviva, un correttivo con seconda revisione. Il gruppo «livello» è fallito (nessun branch, nessun commit).

Branch di base di tutto il lavoro: `lavoro/seguiti-finali-2`. I branch `-correttivo` contengono già la migrazione del gruppo (verificato con il diff dalla base): si unisce solo il correttivo.

## Esito

### Riepilogo per gruppo

| Gruppo | Branch da unire | Commit | File migrati | Letture a getActiveFeats | Letture a getEffectiveFeats | Lasciate sul grezzo | Rilievi della revisione e loro esito |
|---|---|---|---|---|---|---|---|
| monk | `lavoro/sf2-4c-monk` | `283e9bd41d05e284506a32653ca5dfa014427085` | 7 file sorgente (monkFlurry, monkKiPool, monkStances, monkStrikeAlterations, monkWeapons, fistStrike, qiSpellDamageTypes) | 5 | 37 | 0 | nessun rilievo |
| gunslinger-fighter | `lavoro/sf2-4c-gunslinger-fighter-correttivo` | `ae8feaf83` (migrazione `03e36d5bb`) | 6 file sorgente (gunslingerWay, fighterCombatFlexibility, fighterStanceSystem, fighterStrikeModifiers, fighterWarriorOfLegend, fighterWeaponSpecialization) | 3 (più le deduplicazioni `ownedFeatKeys` e `owned` dopo il correttivo) | 33 | 3 punti marcati (`hadMirrored`, `kept` in syncTemporaryFeats; `let feats` e `featsSame` di Warrior of Legend) | 1 MEDIA corretta nel correttivo; 1 BASSA aperta (dichiarazione del delegato disallineata al codice, rimando a sezione inesistente nel report) |
| archetipi | `lavoro/sf2-4c-archetipi` | `2f9a10d55` | 7 file sorgente (ghostArchetype, psychicArchetype, thaumaturgeArchetype, werecreatureArchetype, gunslingerArchetype, swashbucklerArchetype, thaumaturgeImplement) | 5 | 32 | 1 (`ensureThaumaturgeShieldBlock`) | nessun rilievo |
| investigatore | `lavoro/sf2-4c-investigatore-correttivo` | `55a1509a5` (migrazione `116ccc4bb6f5695abfa4070010b0d53ab59e7a8d`) | 8 file sorgente (investigatorDeviseStratagem, investigatorMethodology, investigatorPursueALead, investigatorVials, swashbucklerPanache, swashbucklerStrike, inventorActionDamage, inventorWeapon) | 1 (`owns()` in inventorActionDamage) | 41 | 0 | 1 MEDIA gestita nel correttivo con scelta diversa dal suggerimento (vedi Rilievi); 1 BASSA aperta (report, riga sull'esito di check:delegato) |
| incantatori | `lavoro/sf2-4c-incantatori-correttivo` | `582d88907` (migrazione `d38035f41`) | 18 file sorgente (wizard x6, sorcerer x3, witch x2, oracle x4, magusSpellcasting, bloodlineSkills, magicalKnowledge) | 15 (più i 2 controlli di possesso del correttivo) | 8 | 5 gruppi di letture marcate (rigenerazione/indice/scelta salvata) | 1 BASSA corretta nel correttivo; 1 BASSA aperta (Familiar concesso duplicato quando Archetipo Gratuito viene acceso) |
| evocatori | `lavoro/sf2-4c-evocatori` | `51984485a` | 17 file sorgente (psychicAmps, psychicConsciousMind, summonerEidolon, summonerSpells, eidolonFeats, kineticistBlast, kineticistDedicationElements, kineticistReminders, necromancerThralls, runesmithFamiliar, runesmithInvocations, runeWard, geomancerAttunement, mindSmithWeapon, companionStage, animalCompanion, leshyFamiliar) | 8 | 13 | 2 (`getWidespreadFeatSlots`, `setWidespreadFascination`) | nessun rilievo |
| generali | `lavoro/sf2-4c-generali-correttivo` | `82ae25f44` (migrazione `53b07e990`) | 27 file sorgente (assuredKnowledge, bardComposition, bardFeatEffects, bardSkills, bardicLore, captivatorFeats, commanderTactics, craftingSlots, eldritchArcherFeats, eldritchShotStrike, enigmasKnowledge, esotericPolymath, facelessTrickster, guardianTaunt, lingeringComposition, multifariousMuse, rangerHuntPrey, rogueDebilitations, rogueEldritchTrickster, rogueRacket, rogueSneakAttack, studiousCapacity, trueHypercognition, ultimatePolymath, versatilePerformance, versatileSignature, vishkanyaVenom) | 9 | 25 | 1 (`ensureEldritchTricksterDedication`) | 2 BASSE corrette nel correttivo (due test aggiunti); seconda revisione senza rilievi |
| livello | nessuno (gruppo fallito) | nessuno | nessuno | - | - | - | nessuna migrazione, nessuna revisione |

### Test, importCycles, check:delegato

| Gruppo | Test | importCycles | check:delegato |
|---|---|---|---|
| monk | 16 file verdi (273 test), nuovo `monk.activeFeats.test.ts` (85 test). Mutazione a mano: 81 su 85 rossi (i 4 verdi sono controlli di livello preesistenti), poi ripristinato. tsc -b ed eslint puliti | verde, nessun nuovo ciclo | VERDE (10 file) |
| gunslinger-fighter | dopo il correttivo: 9 file, 92 test verdi (`gunslingerFighter.activeFeats`, `fighterCombatFlexibility(+Plan)`, `fighter*`, `gunslinger*`, `rawFeatsReads.audit`, `importCycles`). Mutazione sul solo `owned`: rosso il test dello specchio. tsc -b 0 errori, eslint pulito. Test aggiunti prima del fix e verificati rossi | verde | VERDE (con --allow sui file del gruppo, perché il diff dalla base include tutto il lotto 4c) |
| archetipi | nuovo `archetypeDetectors.activeFeats.test.ts` (15 test) più 13 file collegati, `rawFeatsReads.audit` verdi. Mutazione: 14 su 15 rossi (verde solo il test del livello per Ghost, atteso). tsc -b ed eslint puliti | verde | VERDE (10 file) |
| investigatore | dopo il correttivo: 6 file, 116 test verdi (`inventorArmor`, `inventorWeapon`, `investigatorGroup.activeFeats`, `inventorConstruct`, `rawFeatsReads.audit`, `importCycles`). Mutazione sul percorso del ricalcolo: 2 test rossi, ripristinato. Prima del correttivo: 23 file, 252 test verdi, 67/67 rossi con grezzo. tsc -b pulito, eslint pulito | verde (5 test) | VERDE (12 file, con --allow esteso a HANDOFF e qa-k16-3b-2-ripresa che il branch di partenza modificava già) |
| incantatori | dopo il correttivo: 6 file, 223 test verdi; test scritti prima del fix e verificati rossi. Prima: 43 file, 448 test verdi, nuovo `incantatori.activeFeats.test.ts` 17/17 con mutazione (17/17 rossi con getActiveFeats senza filtro). tsc -b ed eslint puliti | verde (5/5) | VERDE (con --allow esteso ai 23 file del gruppo) |
| evocatori | nuovo `evocatori.activeFeats.test.ts` (43 test); mutazione: 34 su 43 rossi (gli altri 9 sono i controlli di livello del file stesso, attesi). 57 file mirati (751 test) verdi. tsc -b exit 0, eslint exit 0. Il revisore ha rieseguito tsc e 65 test verdi; `merge-tree` con la base senza conflitti | verde | VERDE (22 file, con --allow su `docs/lezioni/test-tipi-lint.md`) |
| generali | dopo il correttivo: `generalActiveFeats.test.ts` 54/54 con `rawFeatsReads.audit` e `importCycles`: 69/69 verdi. Prima: 46 file, 922 test verdi; il revisore ha eseguito la suite completa sul commit di migrazione: 904 file, 12650 test verdi. tsc -b 0 errori, eslint 0 problemi | 5/5 verde | VERDE (31 file, con --allow esteso al diff dalla base) |

## Letture lasciate sul grezzo

Tutte marcate nel sorgente con `// feats-grezzo:` e il motivo.

- **monk**: nessuna.
- **gunslinger-fighter**:
  - `fighterCombatFlexibility.ts`, `hadMirrored` e `kept` in `syncTemporaryFeats`: rigenerazione delle voci concesse (specchio dei talenti temporanei), deve vedere anche le voci inattive.
  - `fighterWarriorOfLegend.ts`, `let feats = character.feats || []` e confronto `featsSame`: rigenerazione della voce Diehard concessa, parte dalla lista completa e la restituisce completa.
  - Dopo il correttivo `ownedFeatKeys` e `owned` (deduplica di possesso) non sono più grezze: usano `getActiveFeats`, in linea con `canAddTemporaryFeat`.
- **archetipi**: `thaumaturgeImplement.ts`, `ensureThaumaturgeShieldBlock` (`const feats = character.feats || []`): passa la lista completa a `ensureGrantedFeats`, che la riscrive (anche le voci inattive o oltre il livello).
- **investigatore**: nessuna.
- **incantatori**:
  - `wizardThesisTools.ts`, `ensureImprovedFamiliarFeat`: la riscrittura della lista resta grezza (rigenera la voce Familiar concessa dalla tesi); il controllo di possesso `some(FAMILIAR_FEAT_IDS)` è passato a `getActiveFeats` nel correttivo.
  - `wizardUnifiedTheory.ts`, `getUmtFeatEntry` e `setUmtFeat`: voce concessa dalla scuola (`grantedBy` non è un talento, mai inattiva); `setUmtFeat` riscrive la lista completa.
  - `oracleMysteryFeat.ts`, `ensureOracleMysteryFeat`: la riscrittura `rest` resta grezza; il calcolo di `owned` è passato a `getActiveFeats` nel correttivo.
  - `sorcererEvolutions.ts`, `character.feats[index].choiceMap` (Blessed Blood) e `character.feats[i].choiceMap` (Arcane/Occult Evolution): scelta salvata nella voce già trovata per indice e filtrata da `getActiveFeats`.
  - `sorcererCrossblood.ts` `findFeat`, `sorcererEvolutions.ts` `getBlessedBloodEntryIndex` e `getEvolutionEntryIndex` (`indexOf` su `character.feats`): la voce è cercata tra gli attivi ma l'indice deve puntare alla lista completa (scelte del piano indicizzate su `character.feats`).
- **evocatori**:
  - `necromancerThralls.ts`, `getWidespreadFeatSlots` (forEach con indice): l'indice deve restare quello della lista completa.
  - `necromancerThralls.ts`, `setWidespreadFascination` (`const feats = character.feats || []`): `featIndex` è un indice della lista completa e la voce modificata va riscritta nella stessa lista.
- **generali**: `rogueEldritchTrickster.ts`, `ensureEldritchTricksterDedication` (`const feats = character.feats || []`): `ensureGrantedFeats` rigenera la voce concessa sulla lista completa (confronto `next === feats`, copie inattive comprese). Il motivo è ora provato da un test del correttivo.
- **livello**: gruppo non eseguito, i suoi file restano tutti in PENDING.

## Rilievi

| # | Gruppo | Gravità | Dove | Descrizione | Stato |
|---|---|---|---|---|---|
| 1 | gunslinger-fighter | MEDIA | `fighterCombatFlexibility.ts` (`ownedFeatKeys`, `owned` in `syncTemporaryFeats`, `canAddTemporaryFeat`) | Le letture di «possesso» lasciate grezze divergevano da `canAddTemporaryFeat`, passato a `getActiveFeats`. Un talento posseduto solo in slot archetipo inattivo veniva escluso dall'elenco e dallo specchio. | CORRETTO nel correttivo `ae8feaf83` (`getActiveFeats` per `ownedFeatKeys` e per `owned`; test aggiunti: elenco, specchio, voce inattiva che resta in feats; mutazione verificata) |
| 2 | gunslinger-fighter | BASSA | `fighterCombatFlexibility.ts:266-286` e `docs/report/sf2-4c-gunslinger-fighter.md:42` | La dichiarazione del delegato dice che `ownedFeatKeys` resta grezzo e marcato; nel branch è il contrario (migrato a `getActiveFeats`, coerente con il report). Nel report resta un rimando a una sezione «sotto» che non esiste. | APERTO (solo documentazione; il codice è coerente) |
| 3 | investigatore | MEDIA | `inventorWeapon.ts:62` (`getActiveWeaponModifications`), raggiunta da `inventorArmor.ts:23` e `recalcMovementSenses.ts:227` | Il report dichiarava che nessun file del gruppo è chiamato dal ricalcolo, ma `inventorWeapon` lo è; il revisore suggeriva `getActiveFeats` (nel ricalcolo il filtro di livello si somma a `m.level <= character.level`). | GESTITO nel correttivo `55a1509a5` con scelta diversa: `getEffectiveFeats` mantenuto di proposito (il livello della voce del talento è un controllo distinto dal livello della modifica; il suggerimento avrebbe contraddetto l'asserzione esistente di `investigatorGroup.activeFeats.test.ts:248`). Aggiunto commento, corretto il report con il percorso reale del ricalcolo, aggiunto il test sul percorso `recalculateCharacter` (4 casi, mutazione verificata). Decisione sul lettore da usare: vedi rilievo 4 |
| 4 | investigatore | decisione | `classFeatureChoices.ts:147` (fuori dal gruppo) | Stessa condizione Manifold Modifications ma con `getActiveFeats` senza filtro sul livello della voce: con voce di livello 19 e PG di livello 8 l'elenco delle modifiche include quella di livello 8, mentre `getActiveWeaponModifications` no. | APERTO: non toccato perché fuori dal gruppo; da decidere se allinearlo. Se si preferisse `getActiveFeats` in `getActiveWeaponModifications`, cambiare il test di riga 248 e il nuovo test sul ricalcolo |
| 5 | investigatore | BASSA | `docs/report/sf2-4c-investigatore.md:45` | La riga su `npm run check:delegato` dice «vedi esito nel messaggio finale» senza l'esito reale. | APERTO (solo documentazione; esito reale: VERDE, vedi tabella) |
| 6 | incantatori | BASSA | `oracleMysteryFeat.ts:25` (`owned`) e `wizardThesisTools.ts:126` | Le due letture grezze calcolavano anche «il PG possiede già il talento»: una copia inattiva faceva saltare la voce concessa. | CORRETTO nel correttivo `582d88907` (`getActiveFeats` per il possesso, riscrittura della lista ancora grezza; test scritti prima del fix e verificati rossi) |
| 7 | incantatori | BASSA | `wizardThesisTools.ts:121-131` (`ensureImprovedFamiliarFeat`) | Con una copia inattiva di Familiar la voce concessa viene aggiunta; quando poi Archetipo Gratuito viene acceso la copia diventa attiva ma la voce concessa resta (due Familiar). `hasFamiliar` non ne risente. `ensureOracleMysteryFeat` si autocorregge, qui no. | APERTO: manca il ramo simmetrico (`wanted && has` con copia attiva non concessa: togliere la voce concessa), oppure documentare il duplicato come voluto |
| 8 | generali | BASSA | `generalActiveFeats.test.ts` / `recalcAbilitiesSkills.ts:369` | L'effetto di Bardic Lore sopra il livello era provato solo dal rilevatore, non via `recalculateCharacter`. | CORRETTO nel correttivo `82ae25f44` (test di ricalcolo L1/L2, ritorno a L1, slot archetipo; mutazione verificata) |
| 9 | generali | BASSA | `generalActiveFeats.test.ts` (test Eldritch Trickster) | Il test che giustifica la lettura grezza passava anche con la lista filtrata. | CORRETTO nel correttivo `82ae25f44` (copia inattiva della Dedizione che resta in feats, voce concessa unica, idempotenza; mutazione verificata) |
| 10 | livello | fallimento | - | Il gruppo «livello» non ha prodotto migrazione (`migration: null`): nessun branch né commit. | APERTO: da rilanciare come lotto a parte |

Rilievi senza gravità alta: nessuno dei 7 gruppi ha avuto rilievi ALTI. I gruppi monk, archetipi ed evocatori non hanno avuto rilievi.

Effetti collaterali voluti dichiarati dai delegati (non sono rilievi):
- `hasBardicLoreFeat` (generali), usato dal ricalcolo: con il talento sopra il livello non crea più la competenza Bardic Lore.
- `getThirdAdeptImplement` (archetipi): una voce a livello 18 con PG a 17 non genera più il terzo implemento adepto.
- `getAdvancedSchoolSpell` (incantatori), chiamata anche dal ricalcolo, usa `getEffectiveFeats`.
- `ImpulsePanel.tsx` (evocatori, fuori gruppo) passa ancora `{...character, feats: getActiveFeats(character)}`: doppio filtro innocuo, non toccato.
- Evocatori: una copia inattiva di Widespread Fascination resta visibile in `getWidespreadFeatSlots` (comportamento preesistente, indice della lista completa).
- Modifiche a test esistenti: `kineticistBlast.test.ts` (le fixture `mk` ora producono voci `CharacterFeat` complete per il tipo allargato) e `eldritchShotStrike.test.ts` (PG L8 per Enchanting Shot L8); asserzioni invariate in entrambi.

## Conflitti attesi all'unione

Tutti i branch tolgono righe dallo stesso elenco `PENDING_BY_BATCH` (lotto 4c) in `src/utils/rawFeatsReads.audit.test.ts`; le rimozioni sono su righe contigue o vicine, quindi i conflitti testuali sono probabili.

Ordine di unione consigliato, dal gruppo più piccolo al più grande per ridurre il lavoro di risoluzione:
1. `lavoro/sf2-4c-archetipi` (7 righe)
2. `lavoro/sf2-4c-monk` (7 righe)
3. `lavoro/sf2-4c-investigatore-correttivo` (8 righe)
4. `lavoro/sf2-4c-gunslinger-fighter-correttivo` (6 righe)
5. `lavoro/sf2-4c-evocatori` (17 righe; tocca anche `docs/lezioni/test-tipi-lint.md`)
6. `lavoro/sf2-4c-incantatori-correttivo` (18 righe)
7. `lavoro/sf2-4c-generali-correttivo` (27 righe)

Risoluzione: in quel punto i conflitti si risolvono prendendo l'unione delle rimozioni (una riga resta solo se nessun branch già unito la toglie). Il file da riconsegnare deve avere in PENDING solo i file ancora grezzi, cioè quelli del gruppo «livello» (non migrato) più quelli di eventuali altri lotti. Dopo ogni unione rilanciare `src/utils/rawFeatsReads.audit.test.ts`.

Nessun file sorgente è toccato da più di un gruppo (i gruppi hanno insiemi di file disgiunti); gli unici file condivisi sono `rawFeatsReads.audit.test.ts` e, se serve, i report in `docs/report/`, che hanno un nome per gruppo.

## Non verificato

- Suite completa sullo stato integrato (tutti i branch uniti): non eseguita. L'unica suite completa è quella del revisore del gruppo generali sul solo commit di migrazione (904 file, 12650 test verdi); il commit del correttivo di generali ha avuto la seconda revisione che dichiara la suite completa verde (904 file, 12653 test, 4 saltati) ma senza tsc né lint.
- `tsc -b` e lint sullo stato integrato: non eseguiti (solo per gruppo).
- `npm run test:isolated` (`gmItemLibraryCloud.test.ts`): non eseguito.
- Browser: nessun controllo (vedi sotto).
- Le revisioni dei gruppi monk, gunslinger-fighter (entrambe), archetipi, investigatore (prima) e incantatori (seconda) sono state fatte in sola lettura, senza rieseguire i test; le seconde revisioni di investigatore (4 file, 101 test) ed evocatori (tsc + 65 test) hanno invece rieseguito parte dei test.
- Gruppo «livello»: nessuna migrazione, nessuna verifica.
- Rilievi aperti (2, 4, 5, 7) e decisione sul lettore di Manifold Modifications (rilievi 3-4).

## Da ricontrollare nel browser

- monk: MonkModal (Ki, posture, armi) con Archetipo Gratuito spento e talenti monaco in slot archetipo non attivi; attivi con la variante accesa.
- gunslinger-fighter: posizione del Guerriero in slot `archetype` con Archetipo Gratuito spento.
- gunslinger-fighter: Deadeye sopra il livello del PG.
- gunslinger-fighter: Diehard concesso al Guerriero della Leggenda.
- gunslinger-fighter: elenco dei talenti scegliibili di Combat Flexibility con un talento posseduto solo in slot archetipo inattivo.
- archetipi: modali archetipo con Dedizione a mano in slot archetipo (Archetipo Gratuito spento: non posseduta).
- archetipi: Taumaturgo L17 con Intense Implement pianificato a 18.
- investigatore: tre voci indicate nel report `docs/report/sf2-4c-investigatore.md` (sezione «Da ricontrollare nel browser»), tra cui Manifold Modifications con Heavy Construction e velocità.
- incantatori: slot archetipo con Archetipo Gratuito spento e acceso per Mago (scuola, legame, spellbook), Stregone, Strega, Oracolo e Magus; in particolare Familiar della tesi e talento del mistero con copia a mano inattiva.
- evocatori: talenti di Cinetista, Evocatore, Necromante, Runesmith, Geomante, Mindsmith e compagni in slot archetipo con Archetipo Gratuito spento e acceso; impulsi (ImpulsePanel) e Widespread Fascination.
- generali: sei voci nel report `docs/report/sf2-4c-generali.md` (sezione «Da ricontrollare nel browser»), tra cui competenza Bardic Lore sopra e pari livello, Eldritch Shot, Eldritch Trickster.
