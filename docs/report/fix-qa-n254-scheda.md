# Fix QA n254, area scheda

## Esito
Fatti i 5 punti, branch `claude/fix-qa-n254-scheda` (base dd6892af8).

## File e comportamento
- `levelSections.ts`: un talento senza slot (aggiunto da «Sfoglia talenti») ha una riga «Talento aggiunto» al suo livello, con le scelte rientrate sotto. Nessun talento cancellato; la riga c'è anche se il livello del personaggio è più basso.
- `barbarianTotems.ts`: «Goffo 1» → «Maldestro 1». Grep senza maiuscole/minuscole di «goffo N» / «{goffo…}» in `src`: resta `feats.it.json:6503` (altra sessione) e, fuori ambito perché non a schermo, le etichette di audit `src/audit/k10Matrix.ts:75,83` e i titoli di test in `GMMonsterStatBlock.test.tsx:609` e `monsterConditionRolls.test.ts:147`.
- `featPlanChoices.ts`: la scelta della Dedizione del Taumaturgo si chiama «Implemento»; un valore salvato come sigla (`blessed-shield`) mostra il nome del privilegio, se sconosciuto «scelta non riconosciuta».
- `it.ts` / `en.ts`: `builder.addedFeat`, `featChoice.implement`, `featChoice.unknownValue`, `traits.mindshift`.

## Termini da approvare
- Mindshift → **Mutamento Mentale** (decisione utente 2026-12-07, in `GLOSSARIO-IT.md`).
- In inglese una sigla sconosciuta diventa il nome leggibile (`Nonsense Value`); «scelta non riconosciuta» serve solo in italiano.
- Etichette nuove: «Talento aggiunto», «scelta non riconosciuta».

## Comandi eseguiti
- vitest sui test nuovi e dell'area (maxForks=2): 27 file, 241 test verdi; tutti i file che usano `buildLevelSections` (audit escluso): 23 file, 510 verdi.
- Sonda temporanea (poi rimossa) su tutte le fixture QA: nessuna riga «Talento aggiunto» indesiderata.
- Altri lettori controllati: `LevelSidebar`, tab Build mobile (`renderChoices` disegna riga e rientro; stesso `buildLevelSections`), `FeatsPanel` (etichette delle scelte), `PlanChoiceSummary`; `printLevels` (vedi «Non verificato»).
- Advisor: 1 consultazione (ha fatto aggiungere la sonda sulle fixture, i test sugli altri file, il testo esatto atteso).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- test:guardie: verde (75 + 12 + 2 file; 4533 test passati, 30 saltati).

## Checklist
1 sì. 2 sì. 3 sì. 4 sì (fixture con `_id`, talento aggiunto con slug). 5 sì (riga provata a livello 2 e 1). 6 n.a. 7 n.a. 8 sì, stesse `buildLevelSections` per desktop e mobile (browser da fare). 9 sì (niente riga doppia per talenti già in uno slot o in una scelta di classe). 10 sì. 11 n.a. (solo testi e righe del piano). 12 sì. 13 n.a. 14 sì (levelSections, LevelSidebar, featPlanChoices, featChoiceDisplay). 15 sì (riga del piano, riassunto nelle finestre, etichette in FeatsPanel). 16 sì (id riga con indice).

## Test visti rossi prima del fix
- `levelSections.test.ts` › has its own row, with its choices right under it
- `LevelSidebar.addedFeat.dom.test.tsx` › draws the row «Added Feat»
- `fixQaN254Scheda.test.ts` › i 4 test (implemento, due sigle, mindshift)
- «Maldestro»: solo testo, senza test.

## Da ricontrollare nel browser (1440 e 375)
1. Fixture `QID-07-campione-L8` (importata): a 1440, linguetta Talenti → «Sfoglia talenti» → aggiungi «Dedizione del Taumaturgo». Nel piano, livello 8: riga «Talento aggiunto: Dedizione del Taumaturgo» e subito sotto, rientrata, «Dedizione del Taumaturgo — Implemento». A 375 il pulsante non c'è: aggiungere il talento a 1440, poi stringere a 375 con lo stesso personaggio salvato e aprire la linguetta Build, livello 8.
2. Stesso personaggio, finestra del Taumaturgo: «Implemento: Non scelto».
3. Stessa fixture, linguetta Talenti: «Seconda Benedizione (Scudo Benedetto)», mai «blessed-shield».
4. Fixture `Q04-barbaro-guardia-ulfen-L18` (Istinto del Gigante): aprire la finestra del Barbaro dalla scheda, sezione dell'istinto: il testo di Massacratore Titanico finisce con «ma sei Maldestro 1».

## Non verificato
- Browser.
- Stampa nel browser (vedi riga 5 sotto).

## Revisione #583
- M1: la stampa ora elenca i talenti aggiunti senza slot (predicato `isAddedOutsideSlots` in `featSlotRows.ts`, usato da piano e stampa). Test in `printLevels.test.ts`, visto rosso senza la correzione di `printLevels.ts`.
- B1: «Mutamento Mentale» anche nel testo del privilegio dello Psichico.
- Nota facoltativa fatta: il confronto con le scelte di classe guarda lo stesso livello.

## Ricontrollo #583, A1
- `migrateCharacter` scrive `slotType = source` a ogni caricamento, quindi il criterio «manca slotType» non reggeva. Ora `isFeatWithoutSlot` (`featSlotRows.ts`): nessun `grantedBy`, non eredità, non impulso, non copia del background, nessuna casella del livello la prende. Vale per piano e stampa.
- Per decisione del coordinatore sono «Talento aggiunto» anche i talenti che hanno perso la casella (archetipo gratuito spento, casella tolta, cambio classe).
- Test visti rossi: `printLevels.test.ts` › after a reload…, › an archetype feat left without its slot….
- Sonda (rimossa) su 250 fixture QA: 44 mostrano righe. 28 sono le QFA (archetipi spenti, attese). 16 sono fixture con un talento senza casella e senza `grantedBy`, prima invisibile: talento di classe al 1° livello per classi senza casella al 1° (druido, chierico, strega, bardo, stregone, animista), secondo talento di classe allo stesso livello (G-campione-aura, G-cineta), talenti `bonus` (automa ×2, shadow). Un salvataggio vero con voci del genere ora le mostra.

## Da ricontrollare nel browser, stampa
5. Dopo la riga 1, aprire la stampa della scheda: al livello 8 c'è «Dedizione del Taumaturgo» tra i talenti gratuiti.
