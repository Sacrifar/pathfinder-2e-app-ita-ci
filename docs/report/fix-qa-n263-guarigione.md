# Fix QA n263: guarigione (fuori lista 1 e 5)

## Esito

Fatto. Branch `claude/fix-qa-n263-guarigione`, partito da `1453c96aa`. Commit `26044974a` e `ca5597a32`, più quelli del report. Unito `origin/lavoro/migliorie-6` (`b32ddf4e9`) senza conflitti; i test mirati sopra sono stati lanciati prima dell'unione; `check:delegato` e `test:guardie` dopo.

Secondo giro (le quattro decisioni del coordinatore): fatto, commit `75eb3bbad`, base `af17fb525` unita; vedi la sezione più sotto.

## File e comportamento

- `src/utils/pf2eAnnotationParser.ts`: nuova `englishHealing`, con la stessa regola dell'italiano.
  - Seguono «Hit Points» / «HP»: solo i dadi («is healed for 10d6 Hit Points»).
  - La frase finisce con «restore», «regain», «recover», «heals … for» e non dice cosa: si aggiunge «Hit Points» («restore 2d8 Hit Points;»).
  - La frase lo ha già detto («The amount of healing granted increases to 7d8+28»): solo i dadi.
  - Altrimenti «X healing» (nei testi veri resta solo in «receiving 1d4 healing», Colpo Vitale).
  - La frase precedente e la lettura del tipo sono ora condivise con l'italiano; l'italiano non cambia.
- `src/data/pf2e-loader.ts` (`cleanDamageReferences`): usa la stessa funzione, quindi loader e parser ricco leggono uguale.
- `src/utils/foundryCreatureToGMMonster.ts`: `cleanCreatureText` passa `keepHealingType`. La sua uscita è la chiave dei testi italiani delle creature e non cambia.
- `src/components/desktop/ItemActivationsSection.tsx`:
  - un tiro `healing` ha suggerimento ed etichetta del tiro «Guarigione» / «Healing» (chiave nuova `itemAct.healing`);
  - **aggiunta oltre il brief** (si può togliere): accanto alla guarigione non compaiono più «Fallimento critico ×2» e «Successo: metà».
- `docs/MAPPA-APP.md` §2.11: nota sull'eccezione delle creature.

Oggetti toccati dall'aggiunta (in tutti il tiro salvezza base è del ramo dei danni):

| Oggetto | Guarigione | Frase della `description` | Test |
|---|---|---|---|
| Spirit Fan | 3d8+8 | «If the target is a living creature, the energy restores … If the target is undead, it takes … (basic save)» | dom, «Ventaglio Spirituale» |
| Ghastly Cauldron | 5d8 | «An undead creature … regains …; living creatures … take … void damage (basic)» | stessa condizione |
| Singing Shortbow | 3d10 | «Song of Soothing … regains» contro «Song of Suffering … basic» | stessa condizione |
| Singing Shortbow (Greater) | 5d10 | come sopra | stessa condizione |
| Soulcutter (Heroic) | 2d8 | «Living creatures … regain …, and any fiend or undead … takes … (basic)» | stessa condizione |

## Secondo giro: decisioni del coordinatore (2026-12-08)

1. L'aggiunta su «×2» / «metà» resta (la verifica il revisore).
2. **Creature in inglese**: corretto solo a schermo. Nuova `showEnglishHealing` (stesso file del parser), chiamata da `GMMonsterStatBlock` su capacità e descrizione: «regains 1d6 Hit Points». Testo salvato e chiavi delle traduzioni invariati; vale anche per le creature GM già salvate. Dopo la revisione (B1): solo per le copie dall'archivio (`isArchiveCopy`, cioè con `source`); un mostro scritto a mano si legge com'è (test rosso senza il filtro). Una copia dell'archivio modificata dal GM resta una copia; un mostro a mano a cui il GM scrive il campo «Fonte» è trattato come copia, come già per le traduzioni. `cleanCreatureText` riempie solo il testo delle capacità (`action.text`) e la descrizione (`monster.description`): si mostrano solo in `GMMonsterStatBlock`, usato da archivio, evocazioni e mostri del GM (più i campi dell'editor, vedi «Non verificato»). Su tutte le creature la resa a schermo coincide con quella del parser ricco (445 testi, 0 differenze).
3. **Termine unico: «Guarigione»**, quello del tipo `healing` (`traitLabel.ts`, `traits.healing`; glossario «di guarigione»). Cambiate da «Cura»: `spell.healingLabel`, `spell.healing`, `impulse.healing`, `impulse.healingAlternative`, `runesmith.num.heal`, `necromancer.healing`, `psychic.action.healing` e il registro dei tiri degli incantesimi (`GlobalDiceDisplay`). Aggiunta la riga in `docs/GLOSSARIO-IT.md`. Resta «Cura» di proposito dove è il verbo o il pulsante dei Punti Ferita (`hp.heal`, `gm.statsHpHeal`) e nelle frasi («Cura le creature viventi…»). Heal in italiano si chiama «Guarigione»: nel registro dei tiri il suo tiro di guarigione si legge solo «Guarigione», senza «Guarigione: Guarigione» (`spellHealingRollParts`).
4. **Restorative Teleportation**: la formula resta intera, «(1d6 + your level + your Intelligence modifier)» / «(1d6 + il tuo livello + il tuo modificatore di Intelligenza)» (`diceWithActorTerms`, solo per «dadi + @actor…»; nei testi senza etichetta è l'unico caso, nessun testo di creatura). Non toccate le formule «dadi + @item/ceil» (Wicked Thorns, Barbed Quills, Shocking Grasp e simili), dove la parentesi mostra i dadi base e la crescita è scritta nel testo.

Test nuovi: `GMMonsterStatBlock.guarigione.dom.test.tsx` (Ghoul Inseguitore vero), scansione in `monsterRowsItScan.test.ts`, `etichettaGuarigione.test.ts`, due casi in `qaN263Guarigione.test.ts`. Con `showEnglishHealing` e `diceWithActorTerms` spente: 8 test rossi. `etichettaGuarigione` controlla valori che prima erano «Cura»; la scansione delle creature non è stata vista rossa a correzione spenta.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: dati invariati.
- Test dell'area (33 file con parser, loader, creature, attivazioni): 585 verdi, prima delle ultime due modifiche (aggiunta e test sugli oggetti veri).
- `qaN263Guarigione.test.ts`, `ItemActivationsSection.dom.test.tsx`, `itemActivations.test.ts`: verdi dopo le ultime modifiche.
- Config isolata, uno alla volta: `foundryCreatureToGMMonster` (30), `summonTexts.orphans` (1), `bestiaryTexts.orphans` (2), `creatureDescriptions.orphans` (2), `monsterRowsItScan` (6): tutti verdi.
- `eslint` sui file toccati: 0 errori, 3 avvisi già presenti in `pf2e-loader.ts`.
- Dopo l'unione della base: `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (`tsc -b` 0 errori, eslint 0 problemi su 8 file, test dei file cambiati verdi).
- test:guardie: tutto verde in 547 s (principale 4539 test, audit 160, isolati 7).

Secondo giro:

- Test mirati: 32 file verdi; con le due correzioni spente 8 test rossi.
- Config isolata, uno alla volta: `foundryCreatureToGMMonster` (30), `summonTexts.orphans` (1), `bestiaryTexts.orphans` (2), `creatureDescriptions.orphans` (2), `monsterRowsItScan` (7): verdi.
- Dopo l'unione di `af17fb525` (commit `71eb12ac5`, senza conflitti): `check:delegato` VERDE (19 file nell'area, `tsc -b` 0 errori, eslint 0 problemi su 16 file, 47 file di test principali e 2 isolati verdi).
- `test:guardie`: tutto verde in 438 s (principale 4539, audit 160, isolati 7).
- Dopo il fix B1 della revisione, con la base `83361d55e` unita: test della scheda 14 file (177) verdi; `check:delegato` VERDE. `test:guardie` non ripetuto (indicazione del coordinatore).

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: sì, `itemAct.healing` in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun nome nuovo.
4. Slug e `_id`: n.a., nessun rilevatore.
5. Livello: n.a., nessuna soglia nuova.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a., solo resa.
8. Desktop e mobile: sì, le attivazioni stanno in `GearPanel`, usato da entrambe; schermate sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; i casi non coperti sono in «Non verificato».
11. Regola dal manuale: nessuna regola nuova; le frasi delle `description` sono nella tabella.
12. Advisor: consultato; ha fatto aggiungere armi, armature e scudi alla scansione e le guardie delle creature.
13. Estensione ad altri oggetti: sì, tabella sopra.
14. Test di tutta l'area: sì (comandi sopra).
15. Tutte le strade dello stesso dato: loader (`stripHtml`), parser ricco (`parseDescriptionBlocks`), `cleanDescriptionForDisplay`, `cleanAndParseDescription` (attivazioni, famigli), tiro delle attivazioni. Escluso di proposito `cleanCreatureText`.
16. Collisioni e doppioni: sì, chiavi dei testi delle creature invariate (guardie degli orfani verdi).

## Test visti rossi prima del fix

- `src/utils/qaN263Guarigione.test.ts`: 12 casi rossi con `englishHealing` disattivata (frasi, scansione dei testi veri, le due azioni del QA). I 3 casi sugli oggetti veri (Lama Strappacuore, La Levatrice, Il Sopravvissuto) sono stati scritti dopo e non sono mai stati rossi.
- `ItemActivationsSection.dom.test.tsx` › «La Levatrice: suggerimento ed etichetta…»: rosso senza il fix.
- `ItemActivationsSection.dom.test.tsx` › «Ventaglio Spirituale…»: rosso senza il fix (3 pulsanti invece di 1).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

1. EN, Sfoglia azioni: «is healed for 10d6 Hit Points» (Sanguine Revitalization), «You restore 80 Hit Points» (Valkyrie's Charge).
2. EN, Sfoglia equipaggiamento (1440 e 375): Heartripper Blade «restore 2d8 Hit Points;», The Midwife «increases to 7d8+28 if», The Survivor «increases to 5d8+20 if».
3. IT e EN, Equipaggiamento → Attivazioni con La Levatrice investita: suggerimento «Guarigione» / «Healing» sui pulsanti «6d8+24 guarigione»; il registro dei tiri dice «… — Guarigione».
4. IT e EN, Ventaglio Spirituale (1440 e 375): un solo pulsante accanto alla guarigione, tre accanto ai danni.
5. EN, GM → archivio creature, Ghoul Stalker (IT «Ghoul Inseguitore»), «Consume Flesh»: «regains 1d6 Hit Points»; IT: stessa capacità ancora tradotta.
6. IT (1440 e 375), scheda con l'incantesimo Guarigione: riga e dettaglio dicono «Guarigione» (parola più lunga di «Cura»: controllare che la colonna dei danni non esca); finestra dadi e registro dei tiri «Guarigione», una volta sola (non «Guarigione: Guarigione»).
7. IT, Cineticista con un impulso di sola guarigione: un pulsante «Guarigione» nella finestra dadi.
8. IT e EN, Sfoglia azioni, Restorative Teleportation: formula intera fra parentesi.

## Non verificato

- Nessuna prova nel browser.
- L'editor dei mostri del GM (`GMMonsterEditor`) mostra nei campi modificabili il testo salvato («2d8 healing Hit Points»): è il testo che fa da chiave, non corretto.
- Fuori ambito, da decidere: le traduzioni italiane delle creature scrivono spesso «Punti Ferita di guarigione» (circa 155 ricorrenze della frase in `src/data/i18n/`, quasi tutte nei testi delle creature), la stessa ridondanza tolta in inglese. Non toccate.
- Fuori ambito, preesistente: i promemoria del chierico e del druido (`clericReminders.ts`, `druidGaps.ts`) chiamano l'incantesimo Heal «Cura», mentre il suo nome italiano è «Guarigione».
