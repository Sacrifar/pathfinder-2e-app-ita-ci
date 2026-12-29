# Testi creature, sotto-lotto 3c (NPC Core liv. 2 in poi, Howl of the Wild, PFS stagioni 1, 2, 7)

Branch `claude/testi-creature-3c`, da `9c381b1a0` (con la correzione di `loadSites`).

## Esito

Sotto-lotto **3c chiuso**: 347 descrizioni e 3 testi di capacità tradotti (era: 347 descrizioni / 29.493 parole, 3 testi di 161 parole, 2 nomi di capacità senza resa). `TESTI_LOTTO='3c'` dà **0 descrizioni, 0 testi, 0 nomi senza resa**; la lettera `c` è in `chiusi` di `creature-text-lots/lotto-3.json`.

| File | Voci | Contenuto |
|---|---|---|
| `creatures-descriptions/n3c-01.it.json` | 129 | PNG dell'NPC Core (acrobata, arciere di guardia, mercante d'armi, cortigiana, pirata, chirurgo, nobile, ladro…), famiglie di ruoli |
| `creatures-descriptions/n3c-02.it.json` | 103 | PNG di livello alto (campioni, demonologo, cavalleria, cavalieri infernali, sommo sacerdote di Pharasma…), animali di Howl of the Wild (troodonte, almiraj, ghost ape, idra, alicorno, tiranosauri…) |
| `creatures-descriptions/n3c-03.it.json` | 77 | animali e bestie (manticora, basilisco, titanosauro, Custodi), non morti e creature PFS stagioni 1 e 2 |
| `creatures-descriptions/n3c-04.it.json` | 38 | PFS stagioni 1, 2, 7 (pirati, naiadi, goblin, PNG dei Posandi, varianti) |
| `creatures-tranche-texts/n3c-01.it.json` | 3 testi + 2 nomi | Berserk (golem di carne, due livelli), Davai! (Semyon) |

Nessun file fuori ambito toccato (solo `n3c-*`, `lotto-3.json`, questo report).

## Come è stato fatto

Le 347 descrizioni sono state tradotte da 4 subagenti (Sonnet), uno per file, con le regole del glossario nel brief; poi unite con `merge-creature-lot.mjs`, controllate con le guardie e con una scansione di resti di inglese e di lunghezze anomale (nessun resto). I 3 testi di capacità e i 2 nomi sono fatti a mano. Rese riviste dopo il giro: «bonus di status» → «bonus di stato» (guardia `glossarioVietati`), «Charon, il cavaliere della Morte» → «Caronte, il Cavaliere della Morte» (come nel 1c).

## Termini applicati (decisi dalle revisioni)

Heaven = Cielo, Great Beyond = Grande Aldilà, Material Plane = Universo, rampage = scorribanda, Dominion of the Black = Dominio del Nero, geniekin = discendente dei geni, deep one = abitatore del profondo, nightgaunt = magro notturno, Eldest in originale; Intrattenere, controbilanciare, necromante; metri e chili. Nomi di creature e ruoli dalle tabelle `creature-names`. Nel 3c non compaiono Eldest, Great Beyond, Dominio del Nero, deep one, nightgaunt, geniekin (verificato per ricerca); «rampaging ogres» è reso «ogre scatenati» (aggettivo, non il sostantivo).

## DA DIRE (proposta consigliata, inglese → italiano; si è proceduto con la proposta)

| Inglese | Proposta | Dove |
|---|---|---|
| Bleaching | Sbiancamento | n3c-01 sopravvissuto sbiancato |
| longshanks (goblin) | gambelunghe | n3c-01 |
| Departmental Chair | direttore di dipartimento | n3c-02 |
| Halfling Yarnspinner | cantastorie halfling | n3c-02 |
| field-maralictor | maralictor da campo | n3c-02 |
| Rough Beast (Rovagug) | Bestia Brutale | n3c-02 |
| Shattered Range | Monti Spezzati | n3c-02 |
| Isle of Kortos | Isola di Kortos | n3c-02 |
| Stag Mother / Forest of Stones | Madre Cervo / Foresta di Pietre | n3c-02 |
| Flynkett (etimologia) | resta in originale con la traduzione tra parentesi («bollitore lanciato / volante») | n3c-02 |
| Shotalashu, Almiraj, Hooplamander, Marp, Mjolgat, Morthak, Flynkett, Hexworm, Holdfast, dischoran | in originale, invariabili al plurale | n3c-02, n3c-03 |
| Sphinx River | Fiume Sfinge | n3c-03 |
| Terwa Uplands | Altopiani di Terwa | n3c-03 |
| Eye of Abendego | Occhio di Abendego | n3c-03 |
| Land of the Linnorm Kings | Terre dei Re Linnorm | n3c-03 |
| Whisperwood | Bosco Sussurrante | n3c-03 |
| Kodar Mountains / Mwangi Jungle / Okaiyo Ocean | Monti Kodar / giungla Mwangi / Oceano Okaiyo | n3c-03 |
| Black Sovereign | Sovrano Nero | n3c-03 |
| Unkindness (stormo di corvi) | «cattiveria» | n3c-03 raven swarm |
| Hag Eyes | Occhi di Megera | n3c-03 |
| Scroungefeather | rovistapiume | n3c-03 (nome non in tabella) |
| Hexmoth / hexworm | falena malefica / verme malefico | n3c-03 |
| Vibrant Pup, Lightning Turtle, Mammoth Land Star | cucciolo vibrante, tartaruga del fulmine, stella di terra mammut | n3c-03 (nomi non in tabella) |

Rese dei nomi di creatura riallineate alle tabelle `creature-names` e `creatures-summon.json` dopo la revisione della #548 (tabella vince): capibanda criminali, campione/vaso divino, ritualisti ammaliatori, orso della nebbia, guardiano fiorito, pescatore del cielo, idre stargut, coppermouth, cangiapelle, terizinosauro, carnotauro, tirannosauro, Tehialai-Ladra-di-Navi; «reti di intelligence» → «reti di spionaggio». Le frasi inglesi ripetute tra file (e tra voci) hanno ora la stessa resa in tutto il sotto-lotto (confronto a livello di frase: 0 differenze su 291 ripetizioni).
| Warden of Caverns and Burrows / Oceans and Rivers / Peaks and Skies | Custode delle Caverne e delle Tane / degli Oceani e dei Fiumi / delle Vette e dei Cieli | n3c-03 |
| cobble mite | acaro di ciottolo | n3c-04 |
| diabolist | diabolista | n3c-04 |
| Male human bodyguard / Female human diabolist (Posandi) | «Guardia del corpo umano maschio» / «Diabolista umana femmina» | n3c-04 |
| pit fiend | nessari | n3c-04 |
| River Styx | fiume Stige | n3c-04 |
| snapdragon | bocca di leone | n3c-04 |

## Casi dubbi / note

- **«scrying»** (mage-for-hire) = «scrutamento»: non ho trovato una resa fissata nel repo.
- **«counter illegal spells»** (watchmage) = «neutralizza gli incantesimi illegali» (per evitare «contrastare»).
- **Allineamento**: il testo inglese di guardia (PFS 1-17) parla ancora di «good-aligned societies» e di «alignment adjusted»; reso senza «allineamento» (Remaster): «società buone», «un'indole modificata per riflettere ciò».
- Titoli di paragrafo inline senza punto (Custodi, God Caller, Gambling Companion): lasciati come nell'originale; due frasi con un punto mancante nell'inglese (gambling-companion, phalanx-formation) hanno il punto aggiunto.
- Voci brevi senza testo di bestiario (Larraz Virtanne, Ralthiss, Barralbus, Hungry Blade Recruit, Desert Wind, varianti): rese minime come nei lotti d01/n1a («Variante del/della X.»).
- Le due voci boggard (PFS 1-09 e 1-24) e le voci goblin, coboldo, mitflit, jinkin, leopardo e zombie della peste riusano la traduzione già presente in `n1a-01..03` (testo identico).
- I paragrafi di famiglia condivisi con altri sotto-lotti non sono stati allineati (lo fa lo strumento `allinea` della #541).
- Il subagente del file 03 ha unito tre pezzi con uno script `node` in scratchpad (`merge.js`); nessun file del repo è stato scritto con script.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data` e `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 3c`: 347 descrizioni (29.493 parole) in 4 file + 3 testi di capacità.
- `node scripts/merge-creature-lot.mjs --file n3c-0N --from …` (129 + 103 + 77 + 38 scritte, 0 vuote); testi di capacità e `names` con Edit.
- Guardie pertinenti (`creatureTextGuards`, `glossarioVietati`, `glossarioControbilanciare`, `creatureSkillNamesItScan`, `creatureTextLots.table`, `creatureChunks`, maxForks=2): verdi dopo la correzione «bonus di stato».
- `TESTI_LOTTO='3c' npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`: 7 test verdi; 3c: 0 da tradurre.
- `npm run test:guardie -- --skip-audit`: **tutto verde** (principale + isolati 57 s; totale 743 s), compresa `loadSites`. Dopo di esso, ultime correzioni (unità abbreviate «30 m»/«3 m»/«1.000 kg» e «allineamento» tolto): 63 test pertinenti verdi (maxForks=2).

## Cosa NON è verificato

- Nessun controllo nel browser; la qualità è di una sola mano (4 subagenti + revisione a campione): una seconda lettura manca.
- Ai paragrafi di famiglia e ai nomi delle creature fuori tabella non è stata data una seconda lettura; le rese della tabella DA DIRE sono proposte.
- `AUDIT_FULL=1`, `qa:lingua-layout` e flussi: non lanciati. Suite completa e audit: non lanciati (CI/coordinatore).

## Da ricontrollare nel browser

Archivio creature in italiano (scheda GM): aprire (nomi inglesi, cercare nell'archivio) Acrobat, Courtesan, Surgeon, Heavy Cavalry, Deific Champion of Iomedae, Troodon, Barded Manticore, Titanosaur, Naiad Commander, Pirate Goblin, «Zombie» Flesh Golem (capacità Berserk) e Semyon (capacità Davai!): descrizione in italiano, misure in metri e chili, nessun resto di inglese.

## Decisioni richieste

Nessuna oltre alla tabella «DA DIRE» (si è già proceduto con la proposta).
