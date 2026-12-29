# Tranche 2, lotti l58-l60: testi delle creature (Pathfinder #218-#221, Gatewalkers e avventure brevi)

- **Branch:** `claude/tranche2-l58-l60`, da `origin/lavoro/migliorie-6`. Ho poi unito la base aggiornata a641d342a, con fast-forward. Il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** [#513](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/513), verso `lavoro/migliorie-6`.
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l58.it.json`, `l59.it.json` e `l60.it.json`. Il glob `creatures-*-texts` li carica senza codice.
- **Come è stato fatto:**
  - ho generato gli scheletri con `script/scheletro.mjs l58 l59 l60`;
  - tre subagenti sonnet hanno tradotto in parallelo, uno per lotto, con `tranche-2/BRIEF-traduttore.md`. Durante il lavoro ho girato loro anche le regole nuove della revisione #508: titoli dei PNG tradotti, Harrow maiuscolo, faerie fire = Luce Rivelatrice e il nome dell'oggetto in maiuscolo;
  - io ho controllato la coerenza fra i lotti, fatto le correzioni e lanciato le guardie.
- **Report completi dei traduttori:** nelle note condivise, in `tranche-2/report-l58.md`, `report-l59.md` e `report-l60.md`. Li ho copiati io, perché i subagenti non possono scrivere file di report.

## Esito

| Lotto | Fonte | Voci | Controllo `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|
| l58 | #220 (67), #218 (39), #219 (33), #221 (20) | 159/159 | 1 falso positivo | 30 righe |
| l59 | #221 (84), Gatewalkers (33), Abomination Vaults (3) | 120/120 | 11 falsi positivi | 31 righe + 2 luoghi |
| l60 | Gatewalkers (109), A Fistful of Flowers (10), Crown of the Kobold King (5), A Few Flowers More (4) | 128/128 | 7 falsi positivi | 23 righe + 3 luoghi |

**Falsi positivi:**
- **«gelo» in «gelo nero»:** Blackfrost, nome già in uso, come «Fiala di Gelo». Compare in l59 #87, #90 e #109-116 e in l60 #29, #31, #32, #44 e #45.
- **Nome proprio dopo «Successo:» o «Successo critico:»:** l59 #50 (Xanderghul), l60 #51 (Innumma) e #85 (Sakuachi).
- **l58 #72:** «Metamorfosi» fa parte del nome dell'incantesimo Metamorfosi Maledetta (Cursed Metamorphosis), non è il tratto Polimorfismo.

## Controlli miei su tutte le voci

- **Sanguinamento:** confronto voce per voce con l'inglese. Persistent bleed = «danni persistenti da sanguinamento», bleed da solo = «danni da sanguinamento»: 0 differenze.
- **Parole e forme vietate:** nessuna occorrenza di:
  - «status», «Requisito» al singolare, «ricalibrare», «negromante», «Conoscenza della X», «Esibizione», «Intimidazione»;
  - «feet», «ft», «striking», «kobold», «di Tempra», «prova piatta»;
  - incantesimi «di N° livello»;
  - nomi legacy (Raggio di Gelo, Spruzzo Acido, Freccia Acida, Fuoco delle Fate…);
  - «harrow» minuscolo.
- **Incantesimi citati:** uno script confronta ogni nome di `spells.it.json` che compare nell'inglese con il testo italiano. Le cinque differenze sono tutte nomi di capacità con il `nameIt` già in uso, non incantesimi:
  - Raggio Radioso, capacità della fenice (l58 #117);
  - Percezione Tellurica, il senso (l59 #31);
  - Comandare un Tirapiedi (l59 #96, l60 #93);
  - Prosciugare la Vita (l60 #125, #127);
  - «light», luce comune (l60 #124).
- **Chiavi:** uno script con `normalizeSummonText` non trova nessuna chiave di l58-l60 in altri file `creatures-*-texts`.
  - l59 #96 e l60 #93 (Symbiotic Amoeba) hanno testi inglesi diversi;
  - `bestiaryTexts.orphans` è verde.
- **Correzione mia:** l59 #66, «dell'Antico» → «dell'antico», minuscolo come in #65 e #67 e in l58 #144-151 (Ancient One è una categoria di creature).
- **Allineamento fra i lotti:**
  - il gelo nero, i papaveri del crepuscolo, Comandare un Tirapiedi, la guida spirituale e l'antico coincidono;
  - Snowy Owl (l60) è un PNG con un titolo come nome, «Civetta delle Nevi», mentre lo Stone-Breasted Owl (l59) è un tipo di creatura, «gufo dal petto di pietra»: non c'è conflitto;
  - «Signore delle Rune Risorto Karzoug» (l58 #126) e «la Signora delle Rune Belimarius» (l59 #6-7) seguono la regola dei titoli;
  - l59 #37 resta «Alaznist risorta», perché l'inglese dice «risen Alaznist», senza titolo.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi. Gli indici partono da 0 e contano le righe di `entries`. Nella prosa i nomi comuni di creatura sono minuscoli, con l'articolo; PNG, organizzazioni e divinità restano in originale.

### Luoghi

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Prosperity Vault | **il Caveau della Prosperità** (resa già approvata, GLOSSARIO riga 167; vault = cripta vale solo per le Abomination Vaults). Correzione della revisione #513 | l59 #10 |
| 2 | Apocalypse Archive | Archivio dell'Apocalisse | l59 #80 |
| 3 | Thinlands | Terre Sottili | l60 #53 |
| 4 | Sevenarches | Sette Archi | l60 #53 |
| 5 | Lower Vault (of Droskar's Crucible) | Cripta Inferiore (del Crogiolo di Droskar, già in uso) | l60 #126 |

Restano in originale: Pol-Dhuraxilis e Pol-Sylirica, che compaiono già così, Missing Moment e Spindlehorn.

### l58

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Painted Landscape / Pontifex / Ram / Soldier | paesaggio / pontefice / ariete / soldato dipinto | #0-13 |
| 2 | Sylirican Phalanx | falange sylirica | #20-23 |
| 3 | Ungkore Bounty Hunter | cacciatore di taglie ungkore | #32-34 |
| 4 | Vengeful Shade | ombra vendicativa | #35-38 |
| 5 | Disruption Point | Punto di Disturbo | #37 |
| 6 | Greedspawn Soldier | soldato progenie dell'avidità | #52-54 |
| 7 | Pridespawn Sentinel | sentinella progenie della superbia | #61-64 |
| 8 | Pyroclastic Mukradi | mukradi piroclastico | #65, #67 |
| 9 | Smoke Maw | Fauci Fumanti | #66 |
| 10 | Trinity Initiate | iniziato della Trinità | #68, #69 |
| 11 | sin magic (sloth, gluttony, greed) | magia del peccato (accidia, gola, avidità) | #72 |
| 12 | Animate Nightmare | incubo animato | #75, #76 |
| 13 | Disaster / Disorder / Famine / Plague | Disastro / Disordine / Carestia / Pestilenza | #75, #76 |
| 14 | nightmare tendril | viticcio d'incubo | #76 |
| 15 | Bittersweet Sister | Sorella Agrodolce | #84 |
| 16 | oubliette | segreta | #85, #87 |
| 17 | Clockwork Whale | balena a orologeria | #88-91 |
| 18 | Rune of Pride | Runa della Superbia | #94 |
| 19 | Dream Aethusa | Aethusa del Sogno | #96-99 |
| 20 | hazard | pericolo | #96, #126 |
| 21 | Elder Shantak | shantak anziano | #100-104 |
| 22 | Eron / Tolokand of Jandelay | eron / tolokand di Jandelay | #43-48, #109, #110 |
| 23 | Maze-Weaver | tessitore di labirinti | #113, #114 |
| 24 | Peacock Phoenix | fenice pavone | #115-117 |
| 25 | Ravenous Crypt | cripta famelica | #119-124 |
| 26 | Risen Runelord Karzoug | Signore delle Rune Risorto Karzoug | #126 |
| 27 | Aethusa's Prison | Prigione di Aethusa | #126 |
| 28 | slate of distant letters | Lavagnetta delle Lettere Lontane | #126 |
| 29 | Silent Devotee | devoto silenzioso | #127-131 |
| 30 | Abysium / Adamantine Sentinel | sentinella di abisio / di adamantio | #139-143 |

### l59

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Runelord Belimarius | la Signora delle Rune Belimarius | #6, #7 |
| 2 | Invidious Halberd | Alabarda Invidiosa | #5 |
| 3 | Runewell of Lust | Pozzo delle Rune della Lussuria | #6, #9 |
| 4 | warshard of Gorum | frammento di guerra di Gorum (glossario) | #6, #9 |
| 5 | Knight of Malice | cavaliere della malevolenza | #9, #17-21 |
| 6 | Goldgorger | ingozzaoro | #13-16 |
| 7 | gilded hand / adamantine bite | mano dorata / morso di adamantio | #12, #15 |
| 8 | rust clouds | nubi di ruggine | #13 |
| 9 | Phantom of Desire | fantasma del desiderio | #30-33 |
| 10 | animus of longing | animus della brama | #31 |
| 11 | intrusive thought / waking dreams | pensiero intrusivo / sogni a occhi aperti | #32, #52 |
| 12 | Runic Warmaw | warmaw runico | #53-58 |
| 13 | The Ashen Man | l'Uomo di Cenere | #59-73 |
| 14 | Doomsday Scepter | Scettro del Giorno del Giudizio | #59, #68, #72 |
| 15 | wretched claw | artiglio infame | #64 |
| 16 | ancient one | l'antico | #65-67 |
| 17 | Tormented Hero | eroe tormentato | #74, #75 |
| 18 | Watcher | osservatore | #76-83 |
| 19 | Bone Gladiator | gladiatore d'ossa | #84-86 |
| 20 | blackfrost dead / Guecubu / Prophet / Zombie | morto / guecubu / profeta / zombie del gelo nero | #90, #109-116 |
| 21 | Hydra Head | testa dell'idra | #93 |
| 22 | Ancient Tupilaq | tupilaq antico | #97, #98 |
| 23 | Apothecary's Cabinet | armadietto dello speziale | #99, #100 |
| 24 | nerve / weakening / noxious / clouded mind poison | veleno nervino / indebolente / nocivo / annebbiante | #100 |
| 25 | Arctic Bloom / dusk poppies | fiore artico / papaveri del crepuscolo | #101-104 |
| 26 | Stone-Breasted Owl | gufo dal petto di pietra | #105, #108 |
| 27 | spirit guide | guida spirituale | #106, #107 |

### l60

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Capstan Swabbie | mozzo dell'argano | #0-3 |
| 2 | Creeping Evil | male strisciante | #4-7 |
| 3 | Crownbound Constellation | costellazione legata alla Corona (Corona del Mondo) | #8-13 |
| 4 | star weapons | armi stellari | #11, #13 |
| 5 | Dreamscraper | raschiasogni | #20-22 |
| 6 | dream trait | tratto sogno | #22 |
| 7 | Elder Thing / Researcher | cosa antica / cosa antica ricercatrice | #23-26 |
| 8 | Glimmervine | liana scintillante | #39, #40 |
| 9 | Tree Fisher / Green Monkey | pescatore arboreo / scimmia verde | #41, #42 |
| 10 | Ilverani Sentry | sentinella ilverani | #46-48 |
| 11 | Protosoul | protoanima | #84 |
| 12 | Skin Beetle (Swarm) | scarabeo della pelle | #87-90 |
| 13 | Snowy Owl (PNG) | Civetta delle Nevi | #91, #92 |
| 14 | The Guest / Guests | l'Ospite / gli Ospiti | #97-100 |
| 15 | The Looksee Man | l'Uomo dell'Occhiata | #101-103 |
| 16 | Winter Wolf Elixir (Lesser) | Elisir del Lupo Invernale (Inferiore) | #33 |
| 17 | Golden Bamboo / Minkaian Honeysuckle Leshy | leshy di bambù dorato / leshy di caprifoglio | #116-118 |
| 18 | Bent Back (stato) | Piegato Indietro | #116, #117 |
| 19 | Scented Candle Homunculus | homunculus della candela profumata | #115, #121, #122 |
| 20 | Darkmantle | manto oscuro | #124 |

**In originale:**
- **Creature:** kraken, shantak, tolokand, dramofir, natbakh, mukradi, eron, vogorond, quoroc, erzgeist, brainchild, velstrac, amelekana, tupilaq, guecubu, gatewalker, desa-desa, immolis, kareq, kvernknurr, mindmoppet, myroga, ocluai, gorga, eshmok, temagyr, yaiafineti, saumen kar, shae, jinkin, wight, homunculus.
- **Organizzazioni e PNG:** il clan Dark Talon e i PNG.

## Pre-Remaster

- l58: nessun caso.
- l59 #31: «magic school» reso alla lettera.
- l60 #110 «divinità buona» e #120 «adotta lo stesso allineamento», resi fedelmente.
- Non ci sono tratti di allineamento né danni del bene, del male, del caos o della legge.

## Revisione #513 (2026-12-05)

- **Esito:** 0 alte, 0 medie, 1 bassa.
- **B1, l59 #10:** «la Cripta della Prosperità» → «**il Caveau della Prosperità**», la resa già approvata (GLOSSARIO riga 167). Corretta anche la tabella dei luoghi.
- **Facoltativo, fatto, l59 #74:** «Una creatura non non morta che termina» → «Una creatura che non sia non morta e che termina».
- **Glossario:** aggiunta la riga «Tranche 2 l58-l60» con luoghi, titoli, oggetti e creature approvati.

## Effetti aggiunti a `src/data/effectNamesIt.ts`

Sono «Effect: X» che il parser non conosceva. Su richiesta del coordinatore (revisione #513) li ho aggiunti alla mappa in un blocco commentato «Tranche 2, lotti l58-l60». Così il rimando «Effetto: …» del parser coincide con il nome della capacità usato nel testo.
- 'Matting Paint' = «Vernice Infeltrente» (l58 #13)
- 'Share Defenses' = «Condividere le Difese» (l58 #104)
- 'Hydra Heads' = «Teste dell'Idra» (l59 #93)
- 'Naiad Queen's Inspiration' = «Ispirazione della Regina delle Naiadi» (l60 #82)
- 'Lost Red Cap' = «Berretto Rosso Perduto» (l60 #109)
- 'Active Mutagen' = «Mutageno Attivo» (l60 #113)

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Errori nella fonte inglese, tradotti fedelmente o corretti in modo evidente:**
   - l58: #2, #117, #118, #102;
   - l59: #46 «Stride or Stride», #92 «Regeneration» in coda, #6 e #9 Runewell of Lust per Belimarius;
   - l60: #45 «As critical failure», #59 kvenknurr → kvernknurr, #115 homonoculi, #125 wraith → wight, #81 frasi in disordine.
2. **nameIt diversi dalla resa nel testo:**
   - l59 #9, «Scheggia di Guerra» contro frammento di guerra del glossario;
   - l59 #38, «Arma in Asta» contro arma inastata;
   - l58 #39, «Concentrazione della Stirpe» contro Riserva di Focalizzazione;
   - l60 #103, «Occhialoni da Pedinamento» contro Occhiali da Osservazione;
   - l60 #72-75, linee ley: «Linee di Ley» e «Linea di Forza» contro linea ley del glossario.
3. **l59 #74:** «creatura non non morta», forse da riformulare.
4. **l60 #109:** «il berretto di lana di un berretto rosso». Il glossario vuole berretto rosso per redcap, t05 lo lascia in originale.
5. **l58 #139:** il tratto Radiation è reso «Radiazioni», come in `traitLabel.ts`.

## Comandi

- `node script/scheletro.mjs l58 l59 l60` (note): 159, 120 e 128 voci.
- `controlla.mjs`: l58 159/159, l59 120/120 e l60 128/128, solo con i falsi positivi spiegati sopra.
- Script miei nello scratchpad:
  - scansione delle regole: 0 rilievi veri;
  - incantesimi: nessun nome legacy;
  - chiavi doppie: 0.
- Guardie mirate (`--poolOptions.forks.maxForks=2`, 16 file, compresa `creatureSkillNamesItScan`): 160 test verdi.
- Test isolati, `bestiaryTexts.orphans summonTexts.orphans`: 3 test verdi.
- `npm run test:guardie`: **tutto verde in 613 s**, con exit 0:
  - corsa principale: 72 file;
  - corsa audit: 12 file;
  - corsa isolati: 1 file.

  Uno script ha aspettato che il controllo completo del coordinatore finisse e ha lanciato le guardie alle 09:40.
- Non eseguiti in locale: suite completa, `tsc -b` e build, che restano alla CI.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda; si guardano solo i testi.

1. **Pyroclastic Mukradi**, soffio di energia. Atteso: «(Primordiale) Il mukradi soffia una vampata di energia da una delle sue tre teste; ogni creatura nell'area deve effettuare un tiro salvezza base su Riflessi…».
2. **Clockwork Whale**, ecolocalizzazione acquatica. Atteso: «La balena a orologeria può usare il proprio udito come senso preciso alla portata indicata, ma solo sott'acqua.»
3. **Risen Runelord Karzoug**, Chromatic Aegis. Atteso: «Costo Tutti i Punti Mitici di Karzoug Requisiti Il pericolo Prigione di Aethusa non è stato distrutto Innesco Karzoug starebbe per morire…».
4. **Goldgorger**, Rust Vision. Atteso: «L'ingozzaoro ignora la condizione Occultato causata dalle nubi di ruggine.»
5. **The Ashen Man**, Doomsday Scepter. Atteso: «Quando l'Uomo di Cenere rivolge la sua attenzione a un mondo, una proiezione di quel pianeta si manifesta tra i rami dello Scettro del Giorno del Giudizio…».
6. **Stone-Breasted Owl**, Warning Hoot. Atteso: «(Uditivo) Innesco Il gufo dal petto di pietra sta per tirare una prova di Percezione o di Sopravvivenza per determinare l'iniziativa…».
7. **Elder Thing**, Hibernate. Atteso: «La cosa antica entra in uno stato di ibernazione dopo aver concentrato i propri pensieri per 1 minuto. Mentre iberna, una cosa antica è Priva di Sensi…».
8. **Snowy Owl**, la benedizione di Ruun. Atteso: «La presenza dell'anima di Ruun, fusa con la sua, conferisce a Civetta delle Nevi l'immunità al freddo…».
9. **Golden Bamboo Leshy**, Bend Back. Atteso: «Il leshy di bambù dorato usa un'azione per piegarsi all'indietro, pronto a scattare in avanti come una frusta…».
10. **Larghezza 375**: le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Nomi e luoghi:** il coordinatore li ha approvati con la scelta consigliata (revisione #513).
- **nameIt incoerenti** del punto 2 dei dubbi (linee ley e gli altri): il coordinatore li ha segnati per le uniformazioni, fuori da questa PR.
