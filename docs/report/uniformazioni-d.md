# Lotto «uniformazioni D»: residui delle uniformazioni

Delegato, 2026-12-06. Branch `claude/uniformazioni-d` da `origin/lavoro/migliorie-6` (fe17be59b, che contiene 11b8e3aad).

## Esito

| Punto | Prima | Corretti | Restano (voluti) |
|---|---|---|---|
| 1. «Conoscenza della/dei X» | 235 occorrenze (più 9 forme aggettivali nelle stesse frasi) | circa 230 nella prosa, in 11 file | i nomi di talento e di capacità (elenco sotto) |
| 2. terreno difficile maggiore | 180 già giusti, 9 devianti | 9 («terreno molto difficile» ×8, «terreni molto difficili» ×1) | nessuno |
| 3. Block = «Parata…» | 10 nomi in 4 creature, 2 evocazioni e 4 talenti | tutti i 10 nomi e 3 citazioni nei testi (secondo giro: Blocco del Carapace, Blocco del Collare) | nessuno |
| 4. miglia | 229 occorrenze | 229 (secondo giro, decisione del coordinatore) | «raviolo di miglio» (il cereale) |
| 5. Maestro di/del Sapere (secondo giro) | 2 forme | tutte a «Maestro di Sapere» | nessuno |
| 6. Conoscenze aggettivali (secondo giro) | circa 40 | tutte nella prosa | i nomi di talento (sezione 6) |

Guardie nuove (`src/i18n/glossario-vietati.json`, array `terms`): `conoscenza-forma-estesa`, `terreno-molto-difficile`, `parata-per-block` (estesa a Carapace e Collare), `conoscenza-aggettivale`, `miglia-in-italiano`. Sono verdi su tutti i testi.

## 1. Conoscenze

Regola applicata: nella prosa l'abilità di Conoscenza si scrive «Conoscenza (X)», come l'etichetta della scheda. X viene da `loreSubtypeTranslations[sottotipo inglese]` quando la chiave c'è, altrimenti è la parola italiana già in uso senza articolo. Per ogni occorrenza ho confrontato l'italiano con il testo inglese della stessa voce Foundry (script di censimento nello scratchpad, solo lettura).

Dove la mappa cambia la parola, non solo le parentesi:

| Inglese | Prima | Dopo |
|---|---|---|
| Underworld Lore | Conoscenza del Sottosuolo / degli Inferi | Conoscenza (Malavita) |
| Netherworld Lore | Conoscenza dei Mondi Inferi (Netherworld Lore) | Conoscenza (Oltretomba) |
| Ooze Lore | Conoscenza dei Melmosi | Conoscenza (Melme) |
| Fey Lore | Conoscenza dei Fatati | Conoscenza (Fate) |
| Forest Lore | Conoscenza della Foresta | Conoscenza (Foreste) |
| Mountain Lore | Conoscenza della Montagna / delle Montagne | Conoscenza (Montagne) |
| Firearm Lore | Conoscenza delle Armi da Fuoco | Conoscenza (Armi da Fuoco) |
| Fortune-Telling Lore | Conoscenza della Cartomanzia | Conoscenza (Predizione del Futuro) |
| Pathfinder Society Lore | Conoscenza della Pathfinder Society / della Società dei Pathfinder | Conoscenza (Società dei Pathfinder) |
| Jotunborn Lore | Conoscenza dei Jotunborn (Jotunborn Lore) | Conoscenza (Nati dai Jotun) |
| Clockwork Lore | Conoscenza dei Meccanismi | Conoscenza (Meccanismi a Orologeria) |
| Metal Lore | Conoscenza dei Metalli | Conoscenza (Metallo) |
| Dragon Lore (talento Dragon Lore) | per Conoscenza del Drago | per Conoscenza (Draghi) |
| Loremaster Lore | Conoscenza del Maestro del Sapere / dell'Erudito | Conoscenza (Maestro di Sapere) |
| Carpentry Lore | Conoscenza della Carpenteria / di Falegnameria | Conoscenza (Carpenteria) |
| Folktales Lore | Conoscenza dei Racconti Popolari | Conoscenza (Leggende Popolari), come il nome del talento |

Forme aggettivali corrette nelle stesse frasi: Conoscenza Mercantile = (Commercio), Alchemica = (Alchimia), Accademica = (Accademia) nella tabella dei clan; Legale = (Legge) in Alkenstar Agent e Know the Beat; Architettonica / Ingegneristica / Genealogica / Mineraria / Bellica = (Architettura) / (Ingegneria) / (Genealogia) / (Miniere) / (Guerra) in Ancestral Geometry.

Restano invariati, perché sono nomi di talento o di capacità e non citazioni dell'abilità:
- talenti in `feats.it.json` names: Conoscenza del Cimitero, Conoscenze dei Fauni, Conoscenze dei Gremlin, Conoscenza del Regno Precedente, Conoscenza delle Leggende Popolari, Conoscenza dei Pettegolezzi, Conoscenza delle Forme, Conoscenze delle Ninfe, Conoscenze degli Spiritelli, Conoscenza dell'Enigma;
- `translations.ts`: Conoscenza di Clan, delle Squame di Drago, dei Rattoidi, del Drago, del Camminatore del Crepuscolo, del Progenitore, Conoscenze degli Shade (commento);
- `classFeatureNamesIt.ts`: Undead Lore = Conoscenza dei Non Morti (nome del privilegio del Necromante; la descrizione ora dice «Conoscenza (Non Morti)»);
- creature: «Conoscenza dell'Illusione» (Knowledge of Delusion, `creatures-bestiary-texts/lotto-2`) e «Conoscenza della Tomba» (`creatures-summon-abilities.json`, file da non toccare).

Le altre forme aggettivali sono state corrette nel secondo giro (sezione 6).

## 2. Terreno difficile maggiore

Il glossario non aveva una voce. I manuali sono in inglese («greater difficult terrain»), quindi la resa italiana l'abbiamo scelta noi. «Terreno difficile maggiore» era già la forma di 180 testi. Ho confrontato inglese e italiano di ogni voce che nell'originale ha «greater difficult terrain»: le uniche devianti erano 8 «terreno molto difficile» (Travel/Reconnoiter in `actions`, Sure-Step Crampons, Wild Strider, cinque incantesimi tra cui Corrosive Muck, Impaling Briars, Monstrosity Form, Spectral Advance, Nature Incarnate) e «terreni molto difficili» in Ultimate Skirmisher.

## 3. Block delle creature e dei talenti

Glossario (righe 202 e 287): Shield Block = **Blocco con lo Scudo**, non «Bloccare». Ho deciso dal nome inglese: Parry, Dueling Parry, Twin Parry, Spear Parry, Guard's Parry ecc. restano «Parata».

| Inglese | Prima | Dopo | File |
|---|---|---|---|
| Quick Block | Parata Rapida | Blocco Rapido | creatures-bestiary-texts/lotto-1 |
| Hammer Block | Parata col Martello | Blocco col Martello | creatures-bestiary-texts/lotto-2 |
| Shell Block | Parata con il Guscio | Blocco con il Guscio | lotto-2 e il testo di Shell Game in tranche l25 |
| Unyielding Block | Parata Irremovibile | Blocco Irremovibile | lotto-2 |
| Dazzling Block | Parata Abbagliante | Blocco Abbagliante | feats |
| Destructive Block | Parata Distruttiva | Blocco Distruttivo | feats (nome e descrizione) |
| Disarming Block | Parata Disarmante | Blocco Disarmante | feats ed equipment (rimando) |
| Sweeping Fan Block | Parata con Ventaglio Ampio | Blocco con Ventaglio Ampio | feats |

Secondo giro (decisione del coordinatore): `creatures-summon-texts/lotto-1.it.json:42` Carapace Block = **Blocco del Carapace** (Gliptodonte), `creatures-summon-texts/lotto-2.it.json:24` Frill Block = **Blocco del Collare** (Protoceratopo); aggiunti alla regola `parata-per-block`.

## 4. Miglia (secondo giro, convertite)

Decisione del coordinatore: in italiano le distanze sono sempre metriche, glossario «1 miglio = 1,5 km» (già usato dai testi delle creature, 83× «1,5 km»). Convertite tutte le 229 miglia dei testi non creature: spells 57, equipment 54, feats 24, equipment-combat 6, actions 3, backgrounds 3, `pets.ts` 1, `translations.ts` 1 (Call Implement).

Come:
- numeri: 1 miglio / un miglio = 1,5 km, mezzo miglio e 1/2 miglio = 750 m, un quarto di miglio = 375 m, 2 = 3 km, 3 = 4,5 km, 5 = 7,5 km, 7 = 10,5 km, 10 = 15 km, 15 = 22,5 km, 16 = 24 km, 20 = 30 km, 25 = 37,5 km, 30 = 45 km, 36 = 54 km, 50 = 75 km, 100 / cento = 150 km, 250 = 375 km, 500 = 750 km, 1.000 / mille = 1.500 km; virgola decimale e punto delle migliaia all'italiana;
- distanze a dadi come nei testi delle creature: «1d6 × 25 miglia» = «1d6 × 37,5 km»; il tiro inline `[[/r 10d10 #Miles Off]]` resta e il moltiplicatore diventa «× 1,5 km»;
- forme vaghe: «poche miglia» = «pochi chilometri», «miglia di distanza» = «chilometri di distanza», «centinaia / migliaia di miglia» = «centinaia / migliaia di chilometri», «un paio di miglia» = «un paio di chilometri»;
- «miglia all'ora / orarie» = «km all'ora / orari»;
- negli stessi testi due temperature in Fahrenheit sono diventate Celsius (0 °F = -18 °C, -200 °F = -129 °C).

Forme reali delle gittate e aree in miglia nei dati degli incantesimi (censimento): «1 / 5 / 10 / 15 / 25 / 100 / 500 / 1000 miles», «1-mile burst», «1-mile emanation», tutte coperte da `spellTextMini3a.test.ts` (aggiunti «1000 miles», «25 miles», «1-mile emanation»). Le gittate «X-mile radius circle» e il cilindro dei rituali sono state sistemate nel terzo giro (sezione 7): escono «cerchio di 1,5 km di raggio centrato su di te». «1 square mile» e «7-mile radius area» stanno nel campo `target`, che l'app non mostra. Il punto decimale inglese («1.5 miles» = «2,25 km») è gestito e provato (quarto giro).

Codice: `src/utils/spellText.ts` ha il nuovo `milesToMetricIt(miglia)` (sotto 1 km in metri, poi km con virgola e punto delle migliaia), usato da `localizeDistanceUnits` (gittate, «half a mile») e dal ramo miglia di `localizeSpellArea` («1-mile burst» = «esplosione di 1,5 km»). `spellTextMini3a.test.ts` ora attende «22,5 km», «1,5 km», «1.500 km», «750 m», «esplosione di 1,5 km», «esplosione di 150 km»; in inglese «15 miles» resta.

`scripts/convert-feet-it-json.mjs` **non** è stato esteso: converte i piedi dei JSON al momento della traduzione, i dati non hanno più miglia e la regola `miglia-in-italiano` (ancorata a un numero o a una quantità, così «raviolo di miglio», il cereale, non conta) blocca le regressioni. Il suo test «non tocca miglia» resta valido.

## 5. Maestro di Sapere

Una sola forma, **Maestro di Sapere**: è quella dell'archetipo nei nomi dei talenti («Dedizione del Maestro di Sapere», «Studio del Maestro di Sapere»), che sono nomi già approvati, mentre «Maestro del Sapere» compariva solo nella prosa. Cambiati: «Conoscenza (Maestro di Sapere)» in `feats.it.json`, l'etichetta del rimando all'archetipo nello stesso testo e «Lore Master» in `creatures-bestiary-texts/lotto-2.it.json`. L'incantesimo Loremaster's Etude = «Studio del Sapiente» è un'altra cosa e resta.

## 6. Conoscenze aggettivali

Tutte a «Conoscenza (X)», con X di `loreSubtypeTranslations` quando c'è (Warfare = Guerra, Legal = Legge, Gladiatorial = Gladiatori, Music = Musica, Underworld = Malavita, Architecture = Architettura, Astronomy = Astronomia, Scribing = Scrittura, Hero-God = Dei Eroi, Legendary Beast = Bestie Leggendarie, Dwarf = Nani, Vampire = Vampiri, Fey = Fate, Forest = Foreste, Accounting = Contabilità) e altrimenti il popolo al plurale come in «Nani»: Elfi, Felinidi, Androidi, Automi, Centauri, Animali Risvegliati; i nomi invariabili restano (Leshy, Kholo, Goblin, Halfling, Anadi, Athamaru, Azarketi, Bugbear, Conrasu, Vanara, Alghollthu, Azlanti, Vishkanya, Wayang, Yaksha, Yaoguai). Tolte anche le parentesi inglesi «(Vishkanya Lore)», «(Wayang Lore)», «(Yaksha Lore)», «(Yaoguai Lore)», «(Warfare Lore)».

File: `feats.it.json` (circa 35, tra cui le eredità che danno Additional Lore «per Conoscenza (Nani)», Battle Planner, Alkenstar Agent), `equipment.it.json` (7), `spells.it.json` (1), `src/i18n/it.ts` (`initiative.preparedTotal`: «Totale precedente di Conoscenza (Guerra)»), Skeletal Lore = **Conoscenza (Scheletri)** in `creatures-bestiary-texts/lotto-1`, `creatures-mc-texts/t14` e `creatures-tranche-texts/l64` (raccoglitore di teschi).

Coerenza con la scheda: la Conoscenza data dalle eredità è la Lore del popolo («Dwarf Lore», non il nome del talento «Dwarven Lore»), e `getLoreNameIt('Dwarf Lore')` dà già «Conoscenza (Nani)»: la prosa ora dice lo stesso. Skeletal Lore è un'abilità della creatura (la usa per Ricordare Conoscenze), non il nome di una capacità, quindi segue il precedente «Conoscenza (Vogorond)» dello stesso file; i file `creatures-mc-texts/t14` e `creatures-tranche-texts/l64` sono fuori dall'elenco del brief ma non sono file dei nomi.

Restano, perché nomi di talento o di capacità: Conoscenza Nanica, Elfica, Felina, Animale, Automa, Elementale, Assiomatica… in `translations.ts` (talenti di stirpe), Conoscenza Esoterica (privilegio del taumaturgo, anche etichetta della scheda), Automatica, Aggiuntiva, Dubbia, Sicura, Magica (Magical Knowledge), «Lezione della Conoscenza Comunitaria» (lezione della strega), «Conoscenza Abissale» (Abyssal Knowledge, `creatures-summon-abilities.json`, non è una Lore).

## File cambiati

- `src/data/i18n/feats.it.json`, `equipment.it.json`, `equipment-combat.it.json`, `spells.it.json`, `backgrounds.it.json`, `actions.it.json`: Conoscenze, terreno, Block.
- `src/data/i18n/creatures-bestiary-texts/lotto-1.it.json`, `lotto-2.it.json`, `creatures-tranche-texts/l25.it.json`: i nomi Block.
- `src/data/classFeatureDescriptionsIt/commander.ts` (Conoscenza (Guerra) ×5), `necromancer.ts` (Conoscenza (Non Morti) ×4), `src/utils/graveSpellEffects.ts` (nota di Reanimate Foe).
- `src/i18n/glossario-vietati.json`: tre regole nuove.
- `docs/GLOSSARIO-IT.md`: riga «Lotto uniformazioni D» sotto «Altri termini».

Secondo giro:
- miglia: `spells.it.json`, `equipment.it.json`, `feats.it.json`, `equipment-combat.it.json`, `actions.it.json`, `backgrounds.it.json`, `src/data/pets.ts`, `src/data/translations.ts`; `src/utils/spellText.ts` e `spellTextMini3a.test.ts`;
- Blocchi: `creatures-summon-texts/lotto-1.it.json`, `lotto-2.it.json`;
- Maestro di Sapere: `feats.it.json`, `creatures-bestiary-texts/lotto-2.it.json`;
- Conoscenze aggettivali: `feats.it.json`, `equipment.it.json`, `spells.it.json`, `src/i18n/it.ts`, `creatures-bestiary-texts/lotto-1.it.json`, `creatures-mc-texts/t14.it.json`, `creatures-tranche-texts/l64.it.json`;
- `glossario-vietati.json`: regole `conoscenza-aggettivale` e `miglia-in-italiano`, `parata-per-block` estesa; `docs/GLOSSARIO-IT.md`: riga 130 aggiornata.

## Comandi

- `npx vitest --run src/i18n/glossarioVietati.test.ts src/i18n/creatureSkillNamesItScan.test.ts src/utils/graveSpellEffects.test.ts --poolOptions.forks.maxForks=2`: 3 file, 55 test verdi.
- JSON modificati: tutti validi (`JSON.parse`).
- Le tre regole provate su esempi: scattano su «Conoscenza della Guerra», «Conoscenze del Teatro», «Conoscenza del Sottosuolo», «terreni molto difficili», «Parata Rapida», «Parata Disarmante», e non su «Conoscenza dei Rattoidi», «Conoscenza della Tomba», «Conoscenza dei Non Morti», «Conoscenza del Drago», «Parata da Duello», «Parata Gemella».
- `npm run test:guardie -- --skip-audit`: verde (sezione «Guardie»).

Secondo giro:
- `npx vitest run --poolOptions.forks.maxForks=2` su glossarioVietati, spellTextMini3a, spellText, distanzeInMetriIt, creatureSkillNamesItScan, convertFeetItJson, i18nParity, scansioneIt, existingLores: 9 file, 107 test verdi.
- Tutti i JSON di `src/data/i18n` validi (`JSON.parse`).
- Censimenti finali (scratchpad, sola lettura): nessuna «miglia/miglio» nei testi italiani salvo il raviolo di miglio; nessuna Conoscenza aggettivale nella prosa.

## Guardie

`npm run test:guardie -- --skip-audit`, lanciato da solo dopo aver aspettato che finissero i vitest delle altre sessioni: verde, 74 file + 1 (4334 test superati, 30 saltati), exit 0.

Secondo giro: la prima corsa è risultata rossa. Su 72 file invece di 74 (altre sessioni lavoravano sul PC), `nomiDuplicati.test.ts` ha segnalato «spells | Luce Rivelatrice <- Faerie Fire / Revealing Light», un gruppo che è già nella whitelist e che il lotto non tocca. Rilanciato da solo: 17 test verdi. Anche la seconda corsa intera, partita a PC libero, è verde: 74 file + 1, 4334 test superati e 30 saltati. Il rosso sembra instabile (forse dovuto all'ordine dei file con `isolate: false`), ma non è stato capito: da tenere d'occhio.

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/532

## Ricette QA

Nessuna fixture salvo dove indicato. App in italiano, desktop 1440.

1. **Sfoglia → Talenti → «Conoscenza di Clan»** (Clan Lore). Atteso: tabella dei clan con «Conoscenza (Commercio)», «Conoscenza (Alchimia)», «Conoscenza (Alcolici)», «Conoscenza (Agricoltura)», «Conoscenza (Architettura)», «Conoscenza (Fusione)», «Conoscenza (Forgiatura)», «Conoscenza (Pantheon Nanico)», «Conoscenza (Accademia)», «Conoscenza (Guerra)», «Conoscenza (Biblioteche)», «Conoscenza (Lavoro)»; nessun «Conoscenza della/dei».
2. **Sfoglia → Talenti → «Dedizione del Maestro di Sapere»** (Loremaster Dedication). Atteso: «Sei addestrato in Conoscenza (Maestro di Sapere), una speciale abilità di Conoscenza…», tre volte «Conoscenza (Maestro di Sapere)»; nessun «Maestro del Sapere».
3. **Sfoglia → Talenti → «Rete Sotterranea»** (Underground Network). Atteso: «Conoscenza (Malavita)» al posto di «Conoscenza del Sottosuolo».
4. **Scheda nuova di un Comandante di livello 1** (nessuna fixture: crearlo dal builder), privilegio «Esperienza di Guerra» (Warfare Expertise); poi livello 7, «Tattico Esperto». Atteso: «Ottieni competenza esperta in Conoscenza (Guerra). Puoi usare Conoscenza (Guerra)…».
5. **Sfoglia → Incantesimi → «Fanghiglia Corrosiva»** (Corrosive Muck). Atteso: «L'area di ciascuna pozza diventa terreno difficile maggiore.»
6. **Sfoglia → Azioni → «Ricognire»** (Reconnoiter). Atteso: «…2 per terreno difficile e 3 per terreno difficile maggiore.»
7. **Sfoglia → Talenti → «Blocco Disarmante»** (Disarming Block) e «Blocco Distruttivo». Atteso: titolo «Blocco Disarmante»; nel testo di Blocco Distruttivo «Non puoi usare Blocco Distruttivo se…». La ricerca per «Parata Disarmante» non trova niente.
8. **GM → Bestiario → Guscio Tombale** (Graveshell, Age of Ashes). Atteso: reazione «Blocco con il Guscio»; nell'azione «Gioco delle Tre Campanelle» (Shell Game) «…la possibilità di usare Blocco con il Guscio».
9. **Sfoglia → Background → «Cercatore di Fama»** (Reputation Seeker). Atteso: «(sotterraneo se hai Conoscenza (Terre Oscure), deserto se hai Conoscenza (Deserto), o foresta se hai Conoscenza (Giungla))».
10. **Sfoglia → Incantesimi → «Sussurri del Vento»** (Wind Whispers, incantesimo di focalizzazione). Atteso: gittata «1,5 km» (non «1 miglio»). In inglese: «1 mile».
11. **Sfoglia → Equipaggiamento → «Stivali Passosangue»** (Bloodstride Boots). Atteso nel testo: «…entro 150 km…» al posto di «100 miglia»; nessuna «miglia» nella pagina.
12. **GM → Bestiario → «Gliptodonte»** (Glyptodon) e **«Protoceratopo»** (Protoceratops). Atteso: reazioni «Blocco del Carapace» e «Blocco del Collare»; nessun «Parata del…».
13. **Sfoglia → Talenti → «Conoscenza Nanica»** (Dwarven Lore, il nome del talento resta). Atteso nel testo: «Ottieni anche il talento generale Conoscenza Aggiuntiva per Conoscenza (Nani).»
14. **Scheda di un personaggio con il talento «Pianificatore di Battaglia»** (Battle Planner), iniziativa su Conoscenza (Guerra), spunta del piano di battaglia. Atteso: etichetta «Totale precedente di Conoscenza (Guerra) (informazioni ancora valide)».

## 7. Terzo giro: la scheda e le gittate dei rituali

Richiesta del coordinatore dopo il secondo giro (nomi approvati: Elfi, Felinidi, Androidi, Automi, Centauri, Animali Risvegliati, Scheletri).

**`loreSubtypeTranslations`** (`src/data/translations.ts`): aggiunti 37 sottotipi che i talenti e i background citano e che la scheda mostrava in inglese («Conoscenza (Elf)», «(Catfolk)», «(Dueling)»…). Censimento nello scratchpad su talenti, background, eredità, stirpi e classi inglesi. Per ogni sottotipo il nome è quello già usato dalle descrizioni italiane:
- Alchemy = Alchimia, Android = Androidi, Angel = Angeli, Automaton = Automi, Awakened Animal = Animali Risvegliati;
- Canine / Feline / Equine / Pachyderm / Primate / Ursine = Canidi / Felini / Equini / Pachidermi / Primati / Ursidi;
- Catfolk = Felinidi, Centaur = Centauri, Dueling = Duello, Elf = Elfi, Espionage = Spionaggio, Explosive = Esplosivi, Faun = Fauni;
- Folktales = Leggende Popolari, Gossip = Pettegolezzi, Haunt = Infestazioni, Incarnation = Incarnazione, Lizardfolk = Lucertoloidi;
- Loremaster = Maestro di Sapere, Magic Warrior = Guerriero Magico, Merfolk = Marinidi (glossario riga 14, non «Tritoni»), Milling = Segheria, Minotaur = Minotauri, Mummy = Mummie;
- Nymph = Ninfe, Osirian History = Storia Osiriana, Pharasmin = Pharasma, Ratfolk = Rattoidi, Smelting = Fusione, Smithing = Forgiatura;
- Sprite = Spiritelli, Wild Mimic = Mimo Selvaggio.

Skeletal = Scheletri c'era già.

Restano in inglese, come prima, i nomi propri e i popoli invariabili: Absalom, Goka, Tengu, Kitsune, Hobgoblin… Restano anche Daemon (glossario: «daemon» invariato; `backgroundTextLores.test` attende «Conoscenza (Daemon)»), Dark Tapestry (glossario riga 407) e Cave Worm (una sola citazione, nel testo della Dedizione del Worm Caller, senza resa italiana: da decidere se serve).

Prosa riallineata alla mappa:
- feats: Elfica → Elfi, Megera → Megere, Orco → Orchi, Lucertoloide → Lucertoloidi, Foresta → Foreste ×2, Duelli → Duello ×2, Mercantile → Commercio; «Conoscenza sui Canidi / sugli Ursidi / sui Primati» → «Conoscenza (Canidi) / (Ursidi) / (Primati)» (Animal Actor);
- backgrounds: Fatati → Fate ×2, Daemoni → Daemon;
- actions e `animist.ts`: Legale → Legge.

Test di regressione: `backgroundLoreNames.test.ts`, 18 casi «talenti: Elf Lore = Conoscenza (Elfi)»…

**Gittate dei rituali**: «1-mile radius circle centered on you» usciva «1,5 km radius circle centrato su di te». La fonte è `localizeDistanceUnits` in `spellText.ts`: convertiva solo la misura e lasciava il resto della frase inglese. Ora riconosce le due forme intere:
- «X-mile radius circle» / «X-mile-radius circle» → «cerchio di X di raggio»;
- «10-foot radius, 60-foot tall cylinder» → «cilindro di 3 m di raggio e 18 m di altezza».

Nelle gittate degli incantesimi non ci sono altri «radius», «square» o «cylinder» (censimento di tutte le `system.range.value`). Le due frasi simili di Dread Ambience («1 square mile») e Ocean's Roar («…7-mile radius area») stanno nel campo `target`, che l'app non carica né mostra.

Esempi:

| Inglese | Italiano |
|---|---|
| 1-mile radius circle centered on you | cerchio di 1,5 km di raggio centrato su di te |
| 8-mile radius circle centered on you | cerchio di 12 km di raggio centrato su di te |
| 60 feet; 10-foot radius, 60-foot tall cylinder | 18 m; cilindro di 3 m di raggio e 18 m di altezza |

Tutti fissati in `spellTextMini3a.test.ts`, con il controllo che in inglese resta tutto com'è.

Ricette QA:
15. **Scheda nuova di un elfo con il talento «Conoscenza Elfica»** (Elven Lore), nessuna fixture. Atteso tra le abilità «Conoscenza (Elfi)», mai «Conoscenza (Elf)».
16. **Sfoglia → Incantesimi → «Mondo nell'Ombra»** (World in Shadow, rituale). Atteso nella gittata «cerchio di 12 km di raggio centrato su di te». Sfoglia → Incantesimi → «Cacofonia Insopportabile» (Unbearable Cacophony): «cerchio di 1,5 km di raggio centrato su di te». Se i nomi italiani non coincidono, cercarli con il nome inglese.

Comandi del terzo giro:
- 12 file di test pertinenti: 140 test verdi (spellText, backgroundLoreNames, backgroundTextLores, existingLores, creatureD1, creatureShadeAstral, featPlanChoices.stringsIt, glossarioVietati, distanzeInMetriIt, creatureSkillNamesItScan, localizedEntityTextScan, spellTextMini3a).
- `test:guardie -- --skip-audit` lanciato con `aspetta-pc-libero.sh`: verde, 74 file + 1 isolato (4352 test superati, 30 saltati).

## 8. Quarto giro: correzioni della revisione

- **Merfolk = Marinidi** (era «Tritoni»; glossario riga 14 «Marinide, non Tritone», il talento è già «Conoscenza Marinide»): `translations.ts`, test `backgroundLoreNames`, prosa di Merfolk Lore in `feats.it.json`, glossario e report.
- **Punto decimale inglese** in `spellText.ts`: la misura dei cerchi e la conversione delle miglia accettano `1.5`; «1.5 miles» = «2,25 km», «2.5-mile radius circle…» = «cerchio di 3,75 km di raggio…» (test in `spellTextMini3a`).
- **Guardie**: `conoscenza-forma-estesa` e `conoscenza-aggettivale` ora con flag `i`; `miglia-in-italiano` vede anche i numeri in lettere (un/uno/una, due … venti, trenta … cento, duecento, mille, molte), senza prendere «raviolo di miglio». Con il flag `i`, `conoscenza-forma-estesa` ha trovato un solo falso positivo, «La tua conoscenza della guerra e della strategia» nel privilegio Warfare Expertise del Comandante (nome comune, non l'abilità): messo in `glossario-whitelist.json` con il motivo.

## Non verificato

- Browser: nessuna delle ricette è stata provata.
- `tsc -b`, suite completa, `test:isolated`, audit: in CI o dal coordinatore.

## Nomi DA DIRE

Primo giro, approvati dal coordinatore come proposti: argomenti Spionaggio, Duello, Incarnazione, Mimo Selvaggio, Guerriero Magico, Infestazioni, Esplosivi, Segheria, Labirinti, **Carpenteria**, Nobiltà, Fusione, Forgiatura, **Leggende Popolari**; i Blocchi (Rapido, col Martello, con il Guscio, Irremovibile, Abbagliante, Distruttivo, Disarmante, con Ventaglio Ampio, del Carapace, del Collare); miglia in chilometri.

Secondo giro, nuovi: **Maestro di Sapere** (forma dell'archetipo, sezione 5); popoli al plurale fuori dalla mappa: **Elfi, Felinidi, Androidi, Automi, Centauri, Animali Risvegliati**; Skeletal Lore = **Conoscenza (Scheletri)**. Nomi approvati dal coordinatore e già in `loreSubtypeTranslations` (terzo giro, sezione 7): la scheda scrive «Conoscenza (Elfi)» per Elf Lore. Merfolk = **Marinidi** (non «Tritoni»: glossario riga 14).
