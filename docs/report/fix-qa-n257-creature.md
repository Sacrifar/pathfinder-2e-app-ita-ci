# Fix QA n257: parentesi nei nomi delle creature, capoversi dei background

## Esito
Fatto. Branch `claude/fix-qa-n257-creature` (base `c37ae8b16`).

## File e comportamento
- `src/data/i18n/creatures-summon.json`: la mappa unica `qualifiers` copre le parentesi mancanti; `qualifiersByName` accorda al femminile le parentesi di «Runa Vivente».
- `src/utils/creatureNames.ts`: «Level N» → «Livello N», «Tier N-N» → «Fascia N-N», «Quest N» → «Missione N».
- `src/utils/creatureNameQualifiers.test.ts`: scansione dell'indice, nessun pezzo tra parentesi senza resa o eccezione dichiarata.
- `src/pages/BrowsePage.tsx`: la descrizione del background usa `RichDescription`; `pf2e-loader.ts`, `backgrounds.ts`, `types/pf2e-data.ts` portano `rawDescription` / `rawDescriptionIt`.
- Altri lettori controllati: `description` / `descriptionIt` del background non cambiano (campi nuovi in aggiunta); `creatureNameIt` resta l'unica via delle parentesi.

## Parentesi tradotte (termini scelti da me, da confermare)
| Inglese | Italiano |
|---|---|
| Level N / Tier N-N / Quest N | Livello N / Fascia N-N / Missione N |
| Arcane, Divine, Occult, Primal | Arcano, Divino, Occulto, Primordiale (femminile per Runa Vivente) |
| Martial, Skilled | Marziale, Abile |
| Arctic, Heretical, Possessed | Artico, Eretico, Posseduto |
| Demon Pirate, Riptide Demon | Demone Pirata, Demone della Risacca |
| Azure, Crimson, Glacial, Gray/Grey, Rock | Azzurro, Cremisi, Glaciale, Grigio, Roccia |
| Envy, Gluttony, Greed, Lust, Pride, Sloth, Wrath, Prison | Invidia, Gola, Avidità, Lussuria, Superbia, Accidia, Ira, Prigione |
| Acid Spit, Breath Weapon, Leaping Charge, Reach, Roots, Shield | Sputo Acido, Arma a Soffio, Carica Saltata, Portata, Radici, Scudo |
| Additional Head, Additional Legs, Armor Plating, Chameleon Fur, Rifle Mutation | Testa Aggiuntiva, Zampe Aggiuntive, Placcatura Corazzata, Pelliccia Camaleontica, Mutazione del Fucile |
| Consecrate, Control Weather, Dispel Magic, Divine Immolation, Eclipse Burst, Heroes' Feast | Consacrare, Controllare il Meteo, Dissolvi Magia, Immolazione Divina, Esplosione dell'Eclissi, Intruglio Rinvigorente |
| Clan Pistol, Electrowhip, Fist, Holy Hand, Forge, Gatehouse | Pistola del Clan, Elettrofrusta, Pugno, Mano Sacra, Forgia, Corpo di Guardia |
| Clipper, Scout, Sharpshooter, Shadow Double, Ominous Graffiti | Tagliatore, Esploratore, Tiratore Scelto, Doppio d'Ombra, Graffiti Minacciosi |
| Medium Rare, Well Done | Al Sangue, Ben Cotto |
| Ahmoza Twins, Child of Mhar, Ekundayo's Companion | Gemelli Ahmoza, Figlio di Mhar, Compagno di Ekundayo |
| Daitengu / Gumiho / Oni / White Serpent Form | Forma di Daitengu / di Gumiho / di Oni / di Serpente Bianco |
| Gnoll Cascade Bearer | Gnoll Portatore della Cascata |
| Golden Bamboo / Minkaian Honeysuckle / Mint / Wisteria Leshy | Leshy di Bambù Dorato / di Caprifoglio Minkaiano / di Menta / di Glicine |
| The Ashen Man's Anger | L'Ira dell'Uomo di Cenere |
| The Beast, General, Grandmother, Hermit, Hero, Nobleman, Wanderer | La Bestia, Il Generale, La Nonna, L'Eremita, L'Eroe, Il Nobile, Il Viandante |
| The Hemoprophet, Horned Miser, Legion Leech, Swarm Seer | L'Emoprofeta, L'Avaro Cornuto, La Sanguisuga della Legione, La Veggente dello Sciame |
| Under the Pale Sun Dervishes | Dervisci del Sole Pallido |

Restano com'erano: sigle di fonte e di mappa (BB, PFS Q18, B5, SoT, AoE, One-Shot #4, «28+ CP»), nomi propri e soprannomi (Ashgrip, Firecutter, Jezail, Brartork, Rivka e simili).

## Comandi eseguiti
- vitest mirati (nomi creature, BrowsePage, background): verdi; `maxForks=2`.
- `tsc -b`: pulito (dopo aver corretto un errore nel test nuovo). `eslint` sui file toccati: nessun errore.
- test:guardie: verde (75 file / 4367 test, 12 / 160, 2 / 7).
- Orfani e `monsterRowsItScan` (config isolata): 4 file, 11 test verdi.

## Checklist
1. sì (parentesi: visto rosso). 2. sì. 3. sì. 4. n.a. 5. n.a. 6. n.a. 7. n.a. 8. sì (provato a 1440 e 375). 9. n.a. 10. sì. 11. n.a. 12. no (advisor non consultato). 13. n.a. 14. sì. 15. sì. 16. sì (i testi delle creature usano il nome inglese come chiave).

## Test visti rossi prima del fix
- `creatureNameQualifiers.test.ts` › entrambi i test.
- `BrowsePage.backgroundDescription.test.ts`: scritto con il fix, non visto rosso (prima il campo `rawDescription` non esisteva).

## Da ricontrollare nel browser
- Sfoglia → Background → Acrobata, in italiano: tre capoversi, a 1440 e 375 (già visto da me).

## Non verificato
- Background, stirpi e classi in inglese nel browser (coperti solo dai test).

## Aggiunta: Stirpi e Classi (richiesta del coordinatore)
- Stesso `RichDescription` dei background, tramite `src/pages/browseHtml.ts`; `rawDescription` aggiunto a stirpi e classi nel loader.
- I testi italiani sono semplici: le stirpi con capoversi nel testo ora li mostrano (Azarketi, 2); le descrizioni italiane delle classi sono per scelta dei dati un capoverso solo (Guerriero), quindi non cambiano a vista.
- Le descrizioni delle classi nei dati non hanno elenchi `<ul>`.
- Le caratteristiche di classe non custom non hanno descrizione (solo il nome), come prima.
- Test: `BrowsePage.backgroundDescription.test.ts` (stirpe e classe), nati col codice, non visti rossi. `tsc -b` pulito, BrowsePage 5/5. Guardie non rilanciate (indicazione del coordinatore).
- Browser, italiano, 1440 e 375: Azarketi e Guerriero senza sbordamenti.
