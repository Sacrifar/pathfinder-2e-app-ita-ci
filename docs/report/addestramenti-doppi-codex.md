# Addestramenti doppi

## Esito e file modificati

Ramo `claude/codex-addestramenti`, base `137fb2214`. Riletti i 108 testi di stirpe del [Ritocco 1](ripasso-bardo-ladro-codex.md#ritocco-1). **97 coperti, 11 esclusi**. In `src/data/featSkillGrants.ts` sono 96 voci aggiunte e una aggiornata (Natural Performer). Nessun cambiamento ai dati Foundry, ai componenti o alle chiavi pubblicate.

## Riconferma e ordine delle risposte

Ho verificato prima il percorso FeatBrowser → CharacterSheetPage → featActions → applyFeatSelection. La conferma ordinaria del browser passa la mappa solo per la fusione. Il chiamante di `pickFeat` può però fornire la mappa anche alla sostituzione di un posto. In `src/utils/featSelection.ts` ricostruisco per i soli `picksByStep` le posizioni di `parseFeatChoices`, seguite dai passi riservati in ordine di concessione. Una chiave mancante lascia vuoto il suo posto. Resta invariata la lettura sequenziale dei precedenti `grantPick_N`.

In `src/utils/ritoccoRipasso.test.ts` i due casi di riconferma (stesso posto e `replaceIndex`) fallivano con Religione inserita prima di Medicina. Ora il salvataggio riaperto mantiene entrambi i posti. I seguiti 1 e 2 restano fuori.

## Concessioni di stirpe

[Player Core, p. 225](https://2e.aonprd.com/Rules.aspx?ID=2134). Se si riceve due volte lo stesso addestramento si sceglie un’altra abilità, oppure un’altra Sapienza per una Sapienza doppia. Prevale la clausola del talento. Per le materie fisse di Additional Lore la copia concessa fornisce già la progressione. La sostitutiva dà addestramento e non prende la progressione. Restano separati il miglioramento di Automaton Lore e la seconda copia condizionale di Jotunborn Lore. Surface Culture lascia libera la materia della cultura. Per i due menu uso `whenAll`, con un passo separato per Religione in Nephilim Lore.

Le righe delle prime quattro tabelle sono i casi di `src/utils/addestramentiDoppi.test.ts`. Gli attesi sono trascritti dalle description. Verifico l’assenza di sostitutive senza sovrapposizione, ciascuna abilità già nota da addestramento manuale, e per le materie fisse la Sapienza del background Emissary. Per i due menu verifico anche l’esaurimento delle opzioni. Angelkin, Folk Healer, Beast Trainer, Elven Lore, Changeling Lore, Automaton Lore e Jotunborn Lore passano da salvataggio JSON e riapertura a 1 → 7 → 1, con compilazione dall’ultimo posto e recupero del menu originario per Beast Trainer. I 104 casi erano rossi prima delle righe.

### Abilità fisse e Sapienza Aggiuntiva con progressione (37)

| Talento | ID Foundry | Addestramenti nel testo | Materia con progressione |
|---|---|---|---|
| Athamaru Lore | `IK0WZloS3Hiqn4Uc` | «You gain the trained proficiency rank in Athletics and Nature» | Athamaru Lore |
| Automaton Lore | `CF43oiymCFVVEkVS` | «You gain the trained proficiency rank in Arcana and Crafting» | Automaton Lore |
| Awakened Animal Lore | `0faPAjBozoKxMAo3` | «You gain the trained proficiency rank in Arcana and Nature» | Awakened Animal Lore |
| Bugbear Lore | `RcIJECtYnV9Vi8CK` | «You gain the trained proficiency rank in Intimidation and Stealth» | Bugbear Lore |
| Catfolk Lore | `eqBWab1J5Be24YAl` | «You gain the trained proficiency rank in Acrobatics and Survival» | Catfolk Lore |
| Centaur Lore | `tymFMTQHBXwdUoUg` | «You gain the trained proficiency rank in Medicine and Nature» | Centaur Lore |
| Changeling Lore | `4mLlHpD41101H0Iy` | «You gain the trained proficiency rank in Deception and Occultism» | Hag Lore |
| Dragon Lore | `vXNWjiUxu79S2vUN` | «You gain the trained proficiency rank in Diplomacy and Intimidation» | Dragon Lore |
| Duskwalker Lore | `O5v8yaeCbjKeXfyi` | «You gain the trained proficiency rank in Medicine and Religion» | Boneyard Lore |
| Dwarven Lore | `9bnkx6VgcO5mOk5b` | «You gain the trained proficiency rank in Crafting and Religion» | Dwarf Lore |
| Elven Lore | `zki5qdM5IQcAiscM` | «You gain the trained proficiency rank in Arcana and Nature» | Elf Lore |
| Faun Lore | `EuSnDtbpgphIpYNx` | «You gain the trained proficiency rank in Acrobatics and Performance» | Faun Lore |
| Fetchling Lore | `izuErgHfh90KctAL` | «You're trained in Occultism and Stealth» | Netherworld Lore |
| Goblin Lore | `sm6Y3fTcltxE8N0p` | «You gain the trained proficiency rank in Nature and Stealth» | Goblin Lore |
| Gremlin Lore | `SwCNrIqUsivtdYTA` | «You gain the trained proficiency rank in Stealth and Thievery» | Gremlin Lore |
| Halfling Lore | `VU07hybqzUXIJ6l2` | «You gain the trained proficiency rank in Acrobatics and Stealth» | Halfling Lore |
| Hobgoblin Lore | `13zaW8ZHRWnRe2pj` | «You gain the trained proficiency rank in Athletics and Crafting» | Hobgoblin Lore |
| Jotunborn Lore | `IWQsYjk17aDAZ4eM` | «You become trained in Occultism and Survival» | Jotunborn Lore |
| Kholo Lore | `rWiddU8fHl0TraoN` | «You gain the trained proficiency rank in Stealth and Survival» | Kholo Lore |
| Kobold Lore | `IElFaS5i10MFYIvq` | «You gain the trained proficiency rank in Stealth and Thievery» | Kobold Lore |
| Leshy Lore | `i5W5aGWEiyo1vt2d` | «You gain the trained proficiency rank in Nature and Stealth» | Leshy Lore |
| Merfolk Lore | `CLSRqsf3BDhLfku6` | «You gain the trained proficiency rank in Arcana and Society» | Merfolk Lore |
| Minotaur Lore | `Aw0kevD364Kqu1qB` | «You become trained in Society and Stealth» | Minotaur Lore |
| Nymph Lore | `59yzFvad1OzWXOJF` | «You gain the trained proficiency rank in Nature and Survival» | Nymph Lore |
| Orc Lore | `254C4rqrE8APDfCf` | «You become trained in Athletics and Survival» | Orc Lore |
| Ratfolk Lore | `mQYO501xyMgtIQ3W` | «You gain the trained proficiency rank in Acrobatics and Stealth» | Ratfolk Lore |
| Sage of Scattered Leaves | `LeQLGSemx7x0sL7s` | «You gain the trained proficiency rank in Nature and Religion» | Yaksha Lore |
| Samsaran Lore | `eIXMBNTsA7yXzM9Q` | «You gain the trained proficiency rank in Religion and Society» | Samsaran Lore |
| Sarangay Lore | `HhgIofEsA7HwjO6U` | «You gain the trained proficiency rank in Nature and Survival» | Sarangay Lore |
| Sprite Lore | `a5TGxCIN8zKwn7Tw` | «You gain the trained proficiency rank in Nature and Performance» | Sprite Lore |
| Strix Lore | `HOXxEa7sAeAxpKHb` | «You gain the trained proficiency rank in Acrobatics and Nature» | Strix Lore |
| Tanuki Lore | `dH7ZyYArCHJfpKRi` | «You become trained in Deception and Performance» | Tanuki Lore |
| Tengu Lore | `GjQZMmw2sz8OyLxj` | «You gain the trained proficiency rank in Society and Survival» | Tengu Lore |
| Tripkee Lore | `5VWItcyt3Mx6mbSK` | «You gain the trained proficiency in Nature and Stealth» | Tripkee Lore |
| Vampire Lore | `i0iyW1I7TylEgpV6` | «You're trained in Religion and Society» | Vampire Lore |
| Wayang Lore | `riuC44zpzZLGJUul` | «You gain the trained proficiency rank in Performance and Stealth» | Wayang Lore |
| Yaoguai Historian | `FL3H9LtPQmuOKMvT` | «You gain the trained proficiency rank in Occultism» | Yaoguai Lore |

### Abilità fisse con sostituzione esplicita (54)

| Talento | ID Foundry | Addestramenti nel testo |
|---|---|---|
| Angelkin | `ydgCsYsgqSkFWEDK` | «You gain the trained proficiency rank in Society» |
| Arcane Dragonblood | `oqWclVuvEOh7R5og` | «You gain the trained proficiency rank in Arcana» |
| Artisanal Crafter | `5myj1WCLzifR2ev6` | «You become trained in Crafting» |
| Battleblooded | `eAAPdjByxKA1ILaX` | «You are trained in Intimidation» |
| Beastbrood | `yHHXrITmD70VteIn` | «You're trained in Society» |
| Caretaker's Intuition | `ZFDb4EsYReQUdBPG` | «You are trained in Nature» |
| Catch the Details | `9eDA2RLnrBBlCvce` | «You are trained in Society» |
| Creative Prodigy | `3J0NxeHcA1h9eToK` | «You are trained in Performance» |
| Divine Dragonblood | `axDwTLGN32Qfv0SD` | «You gain the trained proficiency rank in Religion» |
| Dustsoul | `yEbXxbD317IZgtsN` | «You gain the trained proficiency rank in Survival» |
| Earned Glory | `nfERPRCITBp970HO` | «You are trained in Performance» |
| Elemental Embellish | `VZDJgGm5LGb1Pdck` | «You become trained in Intimidation» |
| Elemental Trade | `QsPvKvt4S1PR7kr7` | «You gain the trained proficiency rank in Crafting» |
| Expressive Face | `EMHqmGu7ySkMrSoI` | «You become trained in Diplomacy» |
| Extra Squishy | `2bNd89jYmEO8wSay` | «You become trained in Acrobatics» |
| Eye for Treasure | `nB8BD9rIg9hfFGns` | «You become trained in Crafting» |
| Fascinated by Society | `NB8AiwWXLbOsKhOE` | «You are trained in Society» |
| Flexible Form | `u7FPgOjbSOmCTSD9` | «You become trained in Acrobatics, and if you roll a success to Squeeze, you get a critical success instead» |
| Folk Healer | `ua0O6tQ3D5099mmH` | «You're trained in Medicine and Occultism» |
| Gemsoul | `o6MXyjSgavTzU5AS` | «You gain the trained proficiency rank in Performance» |
| Idyllkin | `0bHLavDPj7KOAGEu` | «You gain the trained proficiency rank in Nature» |
| Jotunborn Grappler | `uPatc0BGdbn5M0Hl` | «You are trained in Athletics» |
| Miresoul | `xruboxaTF6nw8l7M` | «You gain the trained proficiency rank in Acrobatics» |
| Nosoi's Mask | `wEtN2NkqW4z4GUON` | «You are trained in Intimidation» |
| Occult Dragonblood | `4xP7rC0gmEb66bAY` | «You gain the trained proficiency rank in Occultism» |
| Overlooked Mastermind | `KuD4Yplwcdolhjsu` | «You are trained in Deception» |
| Pitborn | `gxQheZ4xuDWwyzy4` | «You are trained in Athletics» |
| Prairie Rider | `A9HQ2bMAge2aGgWx` | «You become trained in Nature» |
| Primal Dragonblood | `XAsPe0mfxfQpgvCR` | «You gain the trained proficiency rank in Nature» |
| Quicksoul | `2piYyNIoMJAZeOOW` | «You gain the trained proficiency rank in Acrobatics» |
| Riftmarked | `khsosF7v8FexrL2h` | «You're trained in Occultism» |
| Ru-shi | `23F2oqjL7SAMW3Ud` | «You are trained in Society» |
| Scholar's Inheritance | `KRMdfPcNCE7AVsEo` | «You gain the trained proficiency rank in Crafting» |
| Seasong | `dwleUePjjZAFRxRg` | «You become trained in Performance» |
| Shoki's Argument | `B4e8V5nExlScjojY` | «You are trained in Diplomacy» |
| Shrouded Mien | `qxQf0HiYBh26mCMT` | «You become trained in Deception» |
| Silent Stone | `1Doigqr1vBzg0tWU` | «You become trained in Stealth,» |
| Sinister Appearance | `Hy8SPadSjukKq078` | «You gain the trained proficiency rank in Intimidation» |
| Skull Creeper | `VV7vbDzcO8vdD3OO` | «You become trained in Intimidation» |
| Snare Setter | `eMmdBpbMrpIuGowo` | «You gain the trained proficiency in Crafting» |
| Sociable | `tn7K5lbnF87rZ659` | «You are trained in Diplomacy» |
| Startling Appearance (Fleshwarp) | `Iqa96LHn3Bs2xEJA` | «You are trained in Intimidation» |
| Story Crooner | `Lug2p9E065L05Rhi` | «You are trained in Performance» |
| Suli-jann | `GPsYtPdkAkk710F3` | «You gain the trained proficiency rank in Survival» |
| Surface Culture | `hkMQGiTJCLVAWHy0` | «You gain the trained proficiency rank in the Society skill» |
| Svetocher | `P1dk0LTWkQ1LT1ai` | «You're trained in Diplomacy» |
| Tangle of Limbs | `lXa8w9W4BIFkuagU` | «You become trained in Athletics,» |
| Tinkering Fingers | `wTT8ieLvfWsZZaWT` | «You're trained in Crafting» |
| Transposable Compliance | `PdIN91xKsZ4z7p17` | «You become trained in Medicine» |
| Traveler's Counsel | `9Mmp4Pc2iBRsAbUl` | «You're trained in Diplomacy» |
| Vandal | `7ZwXUlnqjj9zEYbO` | «You become trained in Thievery» |
| Warren Navigator | `9Orkgjgfx8AILuqD` | «You gain the trained proficiency rank in Survival» |
| Well-Met Traveler | `9t4x8vRmQikEl4vP` | «You are trained in Diplomacy» |
| Woodworker | `uofXCv2t8C2IRsr0` | «You gain the trained proficiency rank in Crafting» |

### Abilità fisse con sostituzione da Player Core (4)

| Talento | ID Foundry | Addestramenti nel testo |
|---|---|---|
| Beast Trainer | `wtTye8OrC9cuK7YP` | «You become trained in the Nature skill» |
| Natural Performer | `ojp39fVYqFBGAw38` | «You become trained in Performance» |
| Pelagic Aptitude | `Y8c8hAyjNAiqgxAO` | «You gain the trained proficiency rank in Survival» |
| You're So Cute! | `z5meCd4ZidBAPtUt` | «You are trained in Performance» |

### Scelta fra abilità (2)

| Talento | ID Foundry | Addestramenti nel testo |
|---|---|---|
| Nephilim Lore | `sKDCoxMz2yKWLGRJ` | «You gain the trained proficiency rank in either Diplomacy or Intimidation, and Religion» |
| Learn by Watching | `Z3zahFC7SzzkX6Cs` | «You become trained in your choice of Crafting, Medicine, or Performance» |

### Esclusi dal lotto (11)

| Talento | ID Foundry | Motivo |
|---|---|---|
| Dragonscaled Lore | `CO7O8PT8RSAR2S1I` | La scelta fra quattro tradizioni è salvata in `dragonscaledSkill`. Il passo `@ownSkill` legge `skill`. |
| Elemental Lore | `RJClD7YYsAFutxNs` | La scelta `elementalLore` e la materia del piano di origine non sono due passi fissi. |
| Intuitive Crafting | `XKDFgBEtFdEzCz8X` | Se conosci Artigianato ricevi prima Specialty Crafting. La scelta libera è subordinata anche a quel talento. |
| Lizardfolk Lore | `FhCsnHjdIUyKteCM` | Il testo dà Natura o Occultismo e una scelta fra due Sapienze. Il dato fissa Natura. Le sole righe non risolvono entrambi i menu. |
| Progenitor Lore | `NYcgVwO4xLerJ9lO` | Per evitare una concessione parziale manca un passo che ricavi la Sapienza dalla stirpe del progenitore. |
| Stonemason's Eye | `HOUHs5rahwIsQoBf` | Invece dell’abilità ricevi Specialty Crafting per la lavorazione della pietra. |
| Surki Lore | `P9KuYKeaH2Scpkgy` | L’abilità della tradizione dipende dal magifago. |
| Clan Lore | `AJHMnoK9Xp1DTj4g` | I tre valori risultano dalla tabella del clan. Il registro non legge la scelta composta. |
| Hold Mark | `aQNsD2t0Tb4vToA4` | L’abilità deriva dall’emblema scelto insieme al tiro salvezza. |
| Molten Wit | `OqGNcUTqaZTp2YND` | Con una sola abilità già nota è obbligatoria l’altra ma diventano liberi entrambi i talenti bonus. Il vincolo del menu dipende dall’abilità scelta. |
| Gildedsoul | `VeTrBvxupaS4uo1B` | `gildedsoul` registra percorsi di grado. La sostituzione dei menu esauriti legge `skill`. Courtly Graces dipende da Società. |

### Guardia

`src/utils/featLoreScan.test.ts` legge il testo inglese dei talenti di categoria ancestry. Confronta esattamente i nomi senza registro con l’elenco motivato. Una nuova voce non coperta o una motivazione diventata obsoleta fanno fallire la prova. Oltre agli 11 esclusi, la ricerca intercetta 12 testi fuori dai 108.

- Weight of Experience — abilità libera.
- Wisdom from Another Life — abilità libera.
- Free Heart — addestramenti del background scelto.
- Martial Experience — armi.
- Natural Skill — due abilità libere.
- Unconventional Weaponry — condizione sulle armi.
- Dracomancer — incantesimi.
- Orc Warmask — abilità associata alla maschera.
- Spiritual Echo — Sapienza temporanea della gemma.
- Fey Influence — incantesimi.
- Fey Ascension — solo Unicorn, avanzamento a esperto.
- Past Life — abilità libera.

## Danni sul Colpo

In `src/utils/situationalEffects.ts` il lettore dei dadi automatici rispetta le spunte per arma anche con uno stato salvato. Per le opzioni che hanno sia un interruttore sia una scelta di esito, l’esito decide i dadi automatici e non crea una seconda spunta. Ho seguito `getAppliedDamageDice`, `collectSituationalEffects`, `groupsForPanel`, `getWeaponOptionalModifiers`, `getStrikeLine`, `buildWeaponStrikeView` e `armedStrikeDamage`.

| Talento | Regola nel testo | Prova in `src/utils/h5SpunteColpo.test.ts` |
|---|---|---|
| Vicious Swing (`vicious-swing`) | Player Core p. 141, «Make a melee Strike» e «an extra die of weapon damage» | Solo la spunta per Colpo di `fighterStrikeModifiers.ts`. Spada lunga +1d8, +2d8, +3d8 ai livelli 1, 10 e 18. Prima la vecchia spunta del pannello sommava di nuovo gli stessi dadi. Arco senza spunta. |
| Death from Above (`death-from-above`) | Pathfinder #201, «The Strike gains the deadly d8 weapon property and deals an additional 1d6 bludgeoning damage» al successo critico del balzo | Spunta monouso e risultato del balzo. Successo dà letale d8. Successo critico aggiunge 1d6 contundente, 2d6 da maestro e 3d6 da leggendario in Atletica. Prima il tiro poteva ripetere il d6. Arco senza spunta. |

I quattro casi nuovi fallivano prima della correzione. Il controllo dell’identificatore accetta il prefisso dell’istanza dell’arma e richiede un’unica spunta `fighter:vicious-swing`. In `src/utils/situationalToggleCoverage.audit.test.ts` ho registrato la spunta per arma di Vicious Swing tra quelle gestite fuori dal pannello. La prova H5 controlla anche l’assenza del gruppo grezzo letto dall’audit.

## Test visti rossi prima del fix

- `ritoccoRipasso.test.ts` › riconfermare Android Lore con la mappa, 2 rossi e poi verdi.
- `addestramentiDoppi.test.ts` › sostituzione per talento, riapertura e menu esauriti, 104 rossi e poi verdi. Guardia sui testi introdotta insieme alle righe, senza lancio rosso separato.
- `h5SpunteColpo.test.ts` › Vicious Swing ai tre livelli e dado del successo critico di Death from Above, 4 rossi e poi 20 verdi nel file.

## Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --silent <file>`. Ricerca degli import di `featSkillGrants`, `featSelection`, `situationalEffects`, e dei nomi e slug dei talenti. Tre gruppi da 115, 115 e 112 file, compreso `bugRegistryAreas.test.ts`. Un file ripetuto. 341 file distinti, 11.252 prove verdi dopo il rilancio, 33 escluse. Nell’ultima serie due verifiche aggiunte leggevano il primo talento della scheda. Ho corretto la prova perché cerchi la voce del talento tramite ID, mantenendo l’atteso sulla prima risposta. Rilancio di `addestramentiDoppi.test.ts` verde.
- `vitest.cert.config.ts`, filtri sui livelli e sulle righe e offerte, un fork e un PG per volta. Nel piano solo bard-24 prende direttamente un talento del lotto. Il secondo PG è scelto per l’origine.
- Verifica sintattica e semantica con l’API TypeScript sullo stesso tsconfig limitata agli otto file TypeScript modificati, zero diagnostiche. Lo script delegato richiama internamente `tsc -b`, escluso con `--no-tsc` come da brief.

| CERT_PARTE su 65 | PG e origine | numeri | scelte |
|---|---|---|---|
| 64 | bard-24, Awakened Animal con Learn by Watching | verde | verde |
| 38 | rogue-39, Dwarf con Acolyte, offerte di stirpe | verde | verde |

- `npm.cmd run check:delegato -- --base HEAD --no-tsc --allow` sui dieci file, senza audit. Al primo lancio ESLint segnalava un’interruzione di riga tra `it.each` e la chiamata. Ho separato l’elenco dei casi. `ESITO: VERDE` al rilancio. ESLint senza errori o nuovi avvisi, fixture QA e sette file verdi.
- test:guardie: verde in 451 s. Un solo `npm.cmd run test:guardie -- --skip-audit`, 106 file principali (6.328 prove verdi e 33 escluse) e 3 isolati (15 prove verdi).

## Checklist

1. **Rosso prima del fix — sì per i difetti.** La scansione è una guardia aggiuntiva.
2. **EN e IT — non applicabile.** Nessun testo di interfaccia aggiunto.
3. **Nomi italiani — non applicabile.** Invariati etichette e percorsi di localizzazione.
4. **Slug e ID — sì.** Selezione vera e riapertura con normalizzazione. Il registro usa il nome del talento.
5. **Livello — sì.** Prove 1 → 7 → 1 e soglie 1, 10 e 18 del danno.
6. **Righe inerti — sì.** Vicious Swing resta sul Colpo e Death from Above conserva la spunta monouso.
7. **Inventario — non applicabile.** Nessuna scrittura di dadi o gradi negli oggetti.
8. **Desktop e mobile — no per il controllo visivo.** Lettori in comune verificati nei test.
9. **Doppia applicazione — sì.** Controllati spunta del guerriero, esito del balzo e copia concessa di Additional Lore.
10. **Conteggi — sì.** 37 + 54 + 4 + 2 concessioni e 11 esclusi.
11. **Fonti — parziale.** Player Core p. 225 e p. 141, testi JSON letti per intero. Per Death from Above manca il fascicolo locale.
12. **Critica — sì.** Controllate le posizioni dei menu anche quando la scelta ristretta è ancora possibile.
13. **Estensioni — sì.** Nomi, ID, testo e gruppi sopra. I dati delle eccezioni restano invariati.
14. **Prove dell’area — sì nei limiti del brief.** Elenco ottenuto dagli import e dai nomi, audit esclusi.
15. **Lettori — sì per piano, ricalcolo e tiro.** Verificati risposte, gradi, carta, spunte e formula.
16. **Collisioni — sì.** Verificati ordine inverso, mappa con posti vuoti e una sola fonte dei dadi.

## Da ricontrollare nel browser

A 1440 e 375 px controllare le caselle del piano di Beast Trainer e Nephilim Lore, il pannello situazionale e il tiro da spada per entrambi i talenti di danno.

## Non verificato

Nessuna prova nel browser, suite completa, build, `tsc -b`, giro integrale o audit. [COMANDI](../COMANDI.md) riserva gli audit degli effetti alla CI, incluso `src/audit/ancestry.audit.test.ts`. Non ho certificato i benefici estranei agli addestramenti, come il talento di Esibizione di Natural Performer, né le undici combinazioni escluse. Per Death from Above il testo completo disponibile è quello di Foundry. Il piano non ha un secondo PG che prenda direttamente uno dei 97 talenti.

## Decisioni richieste

Nessuna per questo lotto. Gli undici esclusi richiedono un intervento distinto per rappresentare le loro condizioni.

## Ritocco 1

Base `96b47f24d` su `claude/codex-addestramenti`. Corretti B1798–B1800. Restano 97 talenti del lotto, con gli stessi 11 esclusi. Seguiti 1 e 2 invariati. Nessun commit.

### B1798 · Menu del talento e sostitutive

La description di Nephilim Lore dà Religione e «either Diplomacy or Intimidation». Il ChoiceSet chiede il grado 0. Learn by Watching dà «your choice of Crafting, Medicine, or Performance». Queste due scelte arrivano al piano come stringhe. Per le concessioni `picksByStep` il menu `skill` e le sostitutive condividono il controllo dei gradi al livello del talento e delle risposte degli altri posti. Anche un clic da un menu aperto prima dell’altra risposta viene verificato sulla scheda corrente.

Se resta una sola abilità del menu ristretto, `featSkillGrantWalk` la riserva a quel menu anche nel calcolo dei gradi. Se l’elenco è esaurito, si usa la sostitutiva già prevista. Una risposta diventata inutile resta nel salvataggio, con la casella da completare finché non torna valida. Se un vecchio salvataggio riporta due risposte uguali, resta valida la prima nel piano e si riapre la seconda.

In `addestramentiDoppi.test.ts` ho verificato tutte le opzioni ordinarie offerte per i 95 talenti fissi e le liste dei due menu ristretti. Chierico con Religione, Diplomazia e Intimidazione in entrambi gli ordini, Animale Risvegliato con Artisan e addestramento manuale successivo, cambio della competenza precedente e ritorno. Riapertura JSON inclusa.

### B1799 · Sapienza nella sostitutiva libera

Player Core pp. 225 e 240. Ciascuna materia è un’abilità distinta. Quando l’addestramento doppio è in una Sapienza rimane il vincolo di sostituirla con un’altra Sapienza. Quando è in un’abilità ordinaria la scelta comprende anche una nuova materia.

Le sostitutive libere di grado addestrato offrono **Sapienza a tua scelta** / **Lore of your choice** anche se ci sono ancora abilità ordinarie. Riuso `builder.freeLorePlaceholder`, il campo di testo del piano e la convenzione di Quah Bond. In attesa della materia si salva `Lore` senza dare un grado. Poi si salva ad esempio `Mining Lore` nello stesso posto. Non si aggiungono posizioni in `choices`. Le materie già possedute, quelle fisse dello stesso talento e quelle già scelte altrove nella stessa concessione non sono risposte utili. La stessa funzione compone il menu del retaggio Old-Blood Vishkanya. Nessun cambiamento a PlanChoiceModal.

Prove con Elven Lore sul Ladro Mente (Int 18, Arcano, Artisan, 7+4 posti e 11 usati) e sul Mago con abilità ancora disponibili. Natura ed Elf Lore restano, Mining Lore è addestrata a 1 → 7 → 1 e solo Elf Lore cresce. Provati anche una vecchia risposta di Bouncy Goblin, il ritorno a un’abilità ordinaria e Old-Blood Vishkanya.

### B1800 · Fatale

Player Core pp. 141, 276, 282 e 407. La taglia cambia per i dadi dell’arma, inclusi quelli aggiuntivi della stessa arma. Il dado dato dal tratto Fatale si somma dopo la moltiplicazione. I dadi con una propria taglia restano della taglia originaria, anche se coincide con quella dell’arma.

In `weaponCriticalDamage.ts` la stessa funzione cambia le facce del primo termine e dei dadi contrassegnati come dadi dell’arma. Per gli extra si opera quando si conosce ancora la fonte, prima di concatenare i termini. Per le spunte, `optionalRollStore` usa le stesse voci per formula e dicitura. Per i dadi già presenti sulla carta, `weaponStrikeView` prepara la variante critica solo quando serve e conserva anche i tipi. `GlobalDiceDisplay` la usa per tiro, anteprima e triplo. I dati del Colpo lanciato passano da `thrownStrike`. Nessun dado scritto nell’inventario.

Catalogo controllato cercando i testi sui dadi dell’arma e le regole `DamageDice` senza taglia. Le righe seguenti hanno prove su `h5SpunteColpo.test.ts`, salvo le due dell’Esemplare in `exemplarImmanence.test.ts`. I casi che non nascono con Fatale usano una taglia fatale simulata per isolare il passaggio dei dadi.

| Fonte | Dadi verificati |
|---|---|
| Vicious Swing | Pick +1d6, +2d6, +3d6 a 1, 10, 18 diventano d10. Greatpick d10 → d12. Con +1 il primo critico è `(1d10+1d10+1)×2 + 1d10`. Due d6 estranei ai lati restano d6. |
| Brutal Finish | 2d10 → 2d12 con Greatpick al 18°. Invariato il fallimento. |
| Megaton Strike | 2d6 → 2d10 al 10°, più 1d10 con funzione instabile. |
| One-Inch Punch | Due azioni al 10°, 2d6 → 2d10. |
| Tiger Slash | Due dadi dell’artiglio della tigre, separati dal sanguinamento persistente. |
| Piston Gauntlets | I due dadi dell’attivazione usano il dado dell’arma. |
| Proud Nail | 2 dadi dell’arma al 16°. |
| Clobber | 1 dado dell’arma. |
| Demolish Defenses | 1 dado sul nemico ordinario al 18°. |
| Dismounting Strike | 2 dadi al 16°. |
| Blessed Counterstrike | 1 dado dell’arma sul Colpo. |
| Blade of Law | 1 dado dell’arma, il d8 spirituale resta d8. |
| Death from Above (Eternal Legend) | 2 dadi dell’arma. Distinto dal d6 contundente del talento di Verduran Shadow. |
| Slayer’s Strike | 2 dadi di vitalità della taglia dell’arma, compresa l’indicazione del tipo. |
| Fracture Mountains | 1, 2 e 3 dadi spirituali della taglia dell’arma ai tre livelli. |
| Rejoin in Flight (Mated Birds in Paired Flight) | 1 dado dell’arma da lancio collegata. |

Altre voci trovate, separate per percorso.

- Magnetic Shot (Lesser, Moderate, Greater) entra già nel primo termine con 2, 3 o 4 dadi. Le rune Poderosa e la progressione automatica sono già nel termine base.
- Brutal Critical, Instrument of Zeal, Instrument of Slaughter, Fatal Bullet e Sacred Weapon hanno dadi propri del critico. Il lettore della spunta critica conosce già la taglia fatale. Restano fuori dal raddoppio.
- Le regole condizionate da bersaglio, uso o stato non sempre arrivano a un Colpo nella scheda. Ho trovato anche Blade of the Crimson Oath, Finish Their Story!, Grievous Blow, Halyard Strike, Nothing Personal, Soul Well, Titan Swing, Vital Shot e Strike True. Non ho aggiunto attivazioni, bersagli o nuovi attacchi.
- Altri testi del catalogo comprendono Boarding Assault, Boughshatter, Echoing Fury, Iron Cudgel, Invoke Infernal Flames, Staggering Blow, Telling Blow, Wrath Against the Divine, Plant Thirty Barbs e Shillelagh. Nessuna nuova implementazione di questi effetti. Furious Strike dell’eidolon, azioni d’avventura e capacità dei mostri hanno percorsi propri.

### Test visti rossi prima del fix

- B1798 e B1799. La prima esecuzione di `addestramentiDoppi.test.ts` ha dato 102 rossi e 7 verdi, compreso il controllo esteso delle offerte. Anche il clic da un menu rimasto aperto e la riserva dell’ultima opzione sono caduti prima delle rispettive correzioni. Ora 112 verdi.
- B1800. Il critico del Pick lasciava 1d6, 2d6 o 3d6 e quello del Greatpick 1d10 nel raddoppio. Prima esecuzione di `h5SpunteColpo.test.ts` con 14 rossi, uno dei quali dovuto al livello della prova di Demolish Defenses, portato al 18°. Con i due ulteriori casi di catalogo ora 36 verdi. Per Mated Birds i due confronti sull’oggetto completo richiedono anche `weaponDie: true`.

### Banco

Due sole parti da un PG, in serie con un fork. `rogue-39` (38/65, Clan Pistol con Fatale) e `bard-24` (64/65, Learn by Watching). Su quest’ultimo il banco ha trovato una sola risposta valida perché Esibizione era di classe e Artigianato era stato scelto manualmente. Il primo passaggio usa Medicina. Nella sola diramazione di prova, se un menu di abilità ha un’unica opzione, il banco rinvia gli addestramenti manuali e riserva la prima risposta. Passa per il menu reale, salva e rilegge l’altra risposta (qui Artigianato), poi ripristina l’archivio. Rimangono obbligatori due valori distinti salvati. Verificata anche la prova sintetica che intercetta un secondo salvataggio perso.

### Comandi e limiti

- File di prova selezionati per import e per nome, compresi i critici. Quattro gruppi mirati di 128, 128, 133 e 126 file, massimo due fork. Dopo l’aggiornamento dell’atteso di Mated Birds e le ultime prove sui menu, rieseguiti sei file (271 verdi).
- `numeri` e `scelte` verdi per entrambi i PG. I conteggi del banco comprendono anche voci senza atteso, tra cui Medicina di Learn by Watching, verificata a parte nel test mirato.
- Diagnostica TypeScript sui 23 file TS/TSX modificati, nessun errore. `npm run check:delegato -- --base HEAD --no-tsc --allow …` verde, senza audit. Alla prima esecuzione due fixture QA di Esemplare (O3S2, livelli 12 e 18) segnalavano la nuova proprietà. Ora anche queste richiedono `weaponDie: true`, mantenendo gli attesi sui dadi e sul tipo. Verdi le fixture e i 76 file del controllo. Il banco che il comando omette è stato provato separatamente sui due PG.
- `npm run test:guardie -- --skip-audit` verde in 516 secondi, una sola esecuzione.
- Non eseguiti browser, CI, suite integrale, build, `tsc -b`, audit o giro intero. Restano da vedere sullo schermo il passaggio dal menu al testo libero e la formula del critico in anteprima e nel tiro.

### Checklist del ritocco

1. **Rosso prima del fix** per i tre rilievi, dettagli sopra.
2. **EN e IT** verificati per la voce di Sapienza.
3. **Nomi italiani** invariati, nessuna nuova chiave.
4. **Slug e ID** gestiti dai lettori esistenti, con riapertura delle schede.
5. **Livello** verificato per progressione della Sapienza e taglia dei dadi.
6. **Righe inerti** nessuna nuova spunta.
7. **Inventario** invariato.
8. **Desktop e mobile** controllo visivo non eseguito.
9. **Doppia applicazione** verificati spunte, danno fisso e dado proprio di Fatale.
10. **Conteggi** 95 talenti fissi e due con scelta, 11 esclusi invariati.
11. **Fonti** Player Core e dati del catalogo per i tre rilievi.
12. **Critica** considerati anche menu già aperto, ultima opzione e dadi estranei della stessa taglia.
13. **Estensioni** elenco dei dadi e limiti sopra.
14. **Prove dell’area** mirate secondo il brief.
15. **Lettori** piano, gradi, carta e formula, senza prova visiva.
16. **Collisioni** provati entrambi gli ordini e il ritorno di una risposta sospesa.

## Ritocco 2

Base `441998ce0` del ramo `claude/codex-chierico`. Registro B1808 e B1809, fonte revisione. Restano invariati i 97 talenti inclusi e gli 11 esclusi.

### B1808 · Sapienze già prese

Il piano confronta le materie tramite `loreKey`. La stessa verifica governa suggerimenti, testo libero e risposte rilette. Contano i gradi già presenti al livello del posto, le Sapienze fisse, le altre risposte aperte e la materia di Additional Lore concessa dal talento. Una finestra aperta prima dell’ultima modifica ricontrolla la scheda corrente al clic.

Fra due risposte salvate uguali vale la prima nell’ordine del piano. Il padre precede la scelta concessa. La seconda risposta resta memorizzata e torna visibile quando si libera. Anche il ricalcolo giudica la materia del figlio sulla scheda senza il figlio, così una risposta sospesa non fa progredire il grado del padre. Le concessioni di materia fissa e le copie indipendenti di Additional Lore mantengono le proprie regole. Nessuna nuova posizione di salvataggio o eccezione per nome di talento.

### B1809 · Pick lanciato

Un’unica riga in `resolveWeaponStrike` sostituisce la formula di Fatale con quella del lancio, anche quando questa manca. Tornando alla mischia si ritrova la formula originale. Provati Esemplare 18, Barrow’s Edge attivo, Hurl at the Horizon, Nidalese Horselord Dedication, Dismounting Strike e primo incremento di 15 piedi.

### Test visti rossi prima del fix

| Caso | Base | Dopo il ritocco |
| --- | --- | --- |
| Chierico con Nephilim Lore, Diplomazia, Religione e Additional Lore | Hell Lore offerta di nuovo dopo la riapertura, doppione accettato anche in ordine inverso | Una risposta per materia, anche con due menu aperti. Al 7° Hell maestro e Mining addestrata se distinte |
| Vecchia coppia Hell Lore e Hell | Due campi completi e grado maestro al 7° | Resta il primo con grado addestrato. Cambiare il primo in Mining ripristina Hell e la progressione del figlio |
| Android con Artigianato, Additional Lore al 2° e Android Lore al 5° | Mining e Mining Lore occupavano due posti | Doppione respinto, Mining e Sailing distinte, nessun grado al 1° |
| Elven Lore con Arcano e Natura tolti e rimessi a turno | Entrambe le risposte Mining vuote con grado attivo | Prima visibile, seconda da completare, entrambe conservate. Cambiando la prima in Sailing ritorna la seconda |
| Pick con Fatale d10 | 2d10 di mischia in più dentro entrambi i moltiplicatori | Lancio normale 1d6+1 e 7 spirituali. Formula (1d10+1)×2 + 1d10 oppure (1d10+1)×3 + 1d10. Verificati titolo, formula di tiro e ripristino della mischia |

Fonti controllate nelle description complete di Nephilim Lore, Additional Lore, Android Lore, Elven Lore, Hurl at the Horizon e Dismounting Strike. Riferimenti del lotto in Player Core pp. 225, 240, 276, 282 e 407.

### Prove e limiti

- In `addestramentiDoppi.test.ts` e `h5SpunteColpo.test.ts` otto prove rosse prima della modifica e verdi dopo. In più provata la precedenza della Sapienza del background e il ritorno della risposta. Riapertura JSON, entrambi gli ordini e livelli 1 → 7 → 1 per le Sapienze.
- File individuati dagli import dei sette moduli modificati, escluse certificazione e audit. 4.659 test verdi in 146 file. Dopo l’estensione della prova di Android al ritorno al 1°, 157 verdi nei due file di prova. Un comando per volta, massimo due fork.
- Diagnostica TypeScript sui nove file modificati senza errori, includendo il contesto dei tipi importati da `pwaManifest.test.ts` tramite la configurazione Vite. Con il solo sottoinsieme iniziale mancava la dichiarazione di `replaceAll` usato già sulla base.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` verde su 11 file. Nessun errore o nuovo avviso ESLint sui nove file TS, fixture QA e 27 file di test verdi. `npm run test:guardie -- --skip-audit` verde in 524 secondi, eseguito una sola volta.
- Nessuna sessione nel browser a 1440 o 375 px, stampa o registro GM dal vivo. Per i danni spirituali controllato il valore separato 7 nella vista del lancio, senza azionare i pulsanti che lo moltiplicano. Non eseguiti suite completa, build, `tsc -b`, audit, CI o giri del banco.

### Checklist del ritocco 2

1. **Rosso prima del fix** documentato per i quattro rilievi.
2. **EN e IT** nessuna stringa nuova.
3. **Nomi italiani** invariati.
4. **Identificatori** lettori esistenti di slug e ID, nessuna migrazione.
5. **Livello** gradi, riapertura e risposte sospese verificati.
6. **Righe inerti** nessun interruttore aggiunto.
7. **Inventario** arma del catalogo collegata all’icona.
8. **Desktop e mobile** nessuna prova visiva.
9. **Doppia applicazione** esclusi i dadi di mischia nel lancio.
10. **Conteggi** registro dei talenti invariato.
11. **Fonti** indicate sopra.
12. **Critica** verificati anche dati già duplicati e finestre aperte in precedenza.
13. **Estensioni** confronto comune, nessun caso per talento.
14. **Prove dell’area** selezionate per import.
15. **Lettori** piano, ricalcolo e dati del tiro.
16. **Collisioni** materia abbreviata, stesso talento, figlio e fonte esterna.
