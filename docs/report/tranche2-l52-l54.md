# Tranche 2, lotti l52-l54: testi delle creature

- **Branch:** `claude/tranche2-l52-l54`, creato da `origin/lavoro/migliorie-6`.
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/510
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l52.it.json`, `l53.it.json` e `l54.it.json`, nello stesso formato dei lotti precedenti.
- **File cambiato fuori dai lotti:** `src/data/effectNamesIt.ts`, sei voci (vedi sotto).
- **Come è stato fatto:**
  - Tre subagenti (sonnet), uno per lotto, con il brief comune `tranche-2/BRIEF-traduttore.md` e con le regole recenti: incantesimi legacy col nome Remaster, Conoscenza tra parentesi, Requisiti e Prerequisiti, PNG titolati, Gauntlight = Luce del Guanto.
  - Io ho ricontrollato i file con `controlla.mjs`, ho cercato a mano Esibizione/Intimidazione/«Conoscenza della», «persistenti» nel sanguinamento e «di N° livello» per gli incantesimi, ho corretto Tanglebriar (sotto) e ho lanciato le guardie.
  - I report completi dei subagenti sono nelle note: `tranche-2/report-l52.md`, `report-l53.md` e `report-l54.md`.

## Esito

| Lotto | Fonte | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|---|---|
| l52 | Pathfinder #206 (69), #208 (50), #207 (17) | Delaraius Solzakarr → Porphyry Shield Bearer | 136/136 | 44.779 → 51.344 | OK | 19 |
| l53 | Pathfinder #209 (70), #210 (63), #208 (18) | Skeletal Drummer → Tanglebriar Isqulug | 151/151 | 43.408 → 49.531 | OK | 26 |
| l54 | Pathfinder #211 (80), #212 (20), #210 (16) | Tithekeeper → Klacktel | 116/116 | 44.117 → 50.251 | OK, salvo 1 falso positivo (#52) | 25 |

- **Testi identici allo scheletro:** ogni subagente ha confrontato il proprio file con lo scheletro dopo aver svuotato i campi `it`. Coincidono `_nota`, `name`, `creatures`, `en` e l'ordine delle voci. Dadi e CD coincidono con l'inglese.
- **Falso positivo di l54 #52:** «Successo critico: Quilindra». Quilindra è un nome proprio, quindi la maiuscola è giusta.
- **«di N° livello»:** compare solo per creature e veleni («creature di 8° livello o inferiore»), mai per gli incantesimi, che usano «di N° rango».
- **Tanglebriar resta in originale:** il traduttore di l54 aveva scritto «Roveto Intricato». L'app però tiene già «Tanglebriar» in background, equipaggiamento, talenti e «Bhuta di Tanglebriar», e l53 scrive «isqulug di Tanglebriar». Ho riportato l54 a «Tanglebriar» (8 punti: strisciante ×4, reggente, «legato a», «esce da», «all'aperto di»).
  - Resta diverso il nameIt già in uso «Dipendente dal Roveto Intricato». Se l'utente preferisce tradurre il luogo, vanno cambiati insieme questo, l53 #149-#150, l54 e i precedenti.

### Effetti aggiunti a `EFFECT_NAME_IT_OVERRIDES`

Senza queste voci il parser non dava una resa, oppure lasciava il qualificatore in inglese. Il testo italiano usa la stessa resa, e `creatureTextEffettiIt` è verde (0 differenze).

| Effetto | Resa | Voce |
|---|---|---|
| Bloodletting | Salasso | l52 #14 (Father Skinsaw) |
| Aura of Disquietude Frightful Presence | Aura di Inquietudine (Presenza Spaventosa) | l52, come t13 |
| Biggest Fan! | Il Fan Numero Uno! | l52 #72 (Kar) |
| Bark Orders (Hold Sergeant) | Abbaiare Ordini (Sergente della Roccaforte) | l52 #103 |
| Mutilating Bite | Morso Mutilante | l53 #121 (Lukarazyll) |
| Drain Life (Wight Spell Sniper) | Prosciugare la Vita (Cecchino Magico Wight) | l53 #13; prima il parser lasciava «(Wight Spell Sniper)» |

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi. Gli indici partono da 0 e sono le posizioni in `entries` del file del lotto.

| # | Inglese | Proposta | Lotto e voci |
|---|---|---|---|
| 1 | Father Skinsaw | Padre Scuoiatore | l52 #12-17 |
| 2 | Reaper of Reputation | Mietitore della Reputazione («il Mietitore») | l52 #45-48 |
| 3 | Mask of Blackfingers / Father Skinsaw / Gray Master / the Reaper | maschera di Dita Nere / di Padre Scuoiatore / del Maestro Grigio / del Mietitore | l52 #28-35 |
| 4 | Risen Nemesis | Nemesi Risorta | l52 #49-53 |
| 5 | Gauntlet (Gray Master) | Percorso (come «Ignorare le Trappole del Percorso») | l52 #19-21 |
| 6 | Opera Points | Punti Opera | l52 #49 |
| 7 | Skinsaw Trophy | trofeo Skinsaw | l52 #59 |
| 8 | Orc Doomsayer / Rampager / Vagabond | profeta di sventura orco / devastatore orco / vagabondo orco | l52 #77-80 |
| 9 | Stormblood Tiger | tigre sangue di tempesta | l52 #81-85 |
| 10 | oathrisen | risorto del giuramento | l52 #86, #90-93 |
| 11 | Blisterwell (luogo) | Pozzo delle Vesciche | l52 #88-94 |
| 12 | Blisterwell Gaoler / Warrior | carceriere / guerriero del Pozzo delle Vesciche | l52 #88, #89, #94 |
| 13 | muffled (stadio di maledizione) | attutito | l52 #92 |
| 14 | Hold Sergeant / Hold Warrior | sergente / guerriero della roccaforte | l52 #102-104 |
| 15 | Moonstalker | inseguitore lunare | l52 #110-116 |
| 16 | One Eye (roccaforte) | Occhio Unico | l52 #119-124 |
| 17 | Porphyry Guard / Shield Bearer | guardia di porfido / portatore di scudo di porfido | l52 #130-135 |
| 18 | manacle | manette | l52 #39 |
| 19 | ghostly composite longbow | arco lungo composito spettrale | l52 #116 |
| 20 | Skeletal Drummer | tamburino scheletrico | l53 #0-2 |
| 21 | Sklar-Quah Warrior | guerriero Sklar-Quah | l53 #3-4 |
| 22 | Spite-Screamer | urlatore del rancore | l53 #5-8 |
| 23 | Wight Spell Sniper | cecchino magico wight | l53 #13-14 |
| 24 | Death Tower (luogo) | Torre della Morte | l53 #28, #30 |
| 25 | Deathless Zealot of Zagresh | zelota immortale di Zagresh | l53 #33-34 |
| 26 | Old Herok | Vecchio Herok | l53 #45-46 |
| 27 | Orc Hunter / Raider / Spinecracker | cacciatore / predone / spaccaschiene orco | l53 #47-56 |
| 28 | Warcat of Rull | gatto da guerra di Rull | l53 #83 |
| 29 | Wingripper Wyvern Rider | cavaliere di viverne Wingripper | l53 #84-87 |
| 30 | Captain Talymir | Capitano Talymir | l53 #94-97 |
| 31 | Fungal Flytrap | dionea fungina | l53 #111-112 |
| 32 | Razmiri Blade Assassin | assassino della lama razmiri | l53 #125-128 |
| 33 | Root Rotter | putrido delle radici | l53 #112, #129-134, #141 |
| 34 | Rotting Cultist / Rotting God | cultista putrescente / Dio Putrescente | l53 #135-137, l54 #13 |
| 35 | Sinmold | muffa del peccato | l53 #138-142 |
| 36 | Spore Tyrannosaurus | tirannosauro delle spore | l53 #143-148 |
| 37 | Tanglebriar Isqulug / Creeper / Regent | isqulug / strisciante / reggente di Tanglebriar | l53 #149-150, l54 #75-78 |
| 38 | knuckle daggers / iron sweep | pugnali a pugno / spazzata di ferro | l53 #16, #42 |
| 39 | Mutilating Bite (effetto) | Morso Mutilante | l53 #121 |
| 40 | Razmir mask / demon mask | maschera di Razmir / maschera demoniaca | l53 #88, #82 |
| 41 | fungal terrain / fungal corruption | terreno fungino / corruzione fungina | l53 #129-133, #143-145 |
| 42 | newborn fiends / isqulugia (malattia) | immondi neonati / isqulugia | l53 #138, #150 |
| 43 | Deathstalk Tower | Torre Cacciamorte (come «Fungo Cacciamorte») | l54 #16, #18 |
| 44 | the Haze | la Caligine | l54 #93 |
| 45 | Tithekeeper | custode delle decime | l54 #0-5 |
| 46 | Briargeist | spettro dei rovi | l54 #21, #23 |
| 47 | Fungal Amalgamite | amalgama fungino | l54 #25 |
| 48 | Fungal Marsh Giant | gigante delle paludi fungino | l54 #26-28 |
| 49 | Boggard Cultist | cultista boggard | l54 #19-20 |
| 50 | Spore Queen (Quilindra) | Regina delle Spore | l54 #51, #53-58 |
| 51 | Spore Thrall / Sporescout | schiavo delle spore / esploratore delle spore | l54 #53, #59-66 |
| 52 | Swamp Blight / blight | piaga della palude / piaga | l54 #67-74 |
| 53 | Unrisen Slithermaw | Slithermaw non risorto | l54 #81-87 |
| 54 | Crowded Veil | velo affollato | l54 #96-99 |
| 55 | Fungal Abomination | abominio fungino | l54 #106-107 |
| 56 | tanglerot (malattia) | marciume del roveto | l54 #79-80 |
| 57 | sporepod / soul pod / fungal forge | baccello di spore / baccello d'anima / forgia fungina | l54 #54-57, #105 |
| 58 | Defile and Pollute / Calistria's Sting | Profanare e Inquinare / Pungiglione di Calistria | l54 #105, #83 |
| 59 | mask and ribbon rank | grado di maschera e nastro | l54 #0 |
| 60 | destabilized / destabilizing field | destabilizzata / campo destabilizzante | l54 #24-25 |
| 61 | Colpi: infesting seed / decaying flesh / void hand / quill | seme infestante / carne in decomposizione / mano del vuoto / aculeo | l54 #23, #68, #74, #103, #44 |

**Restano in originale** (nomi propri): Duskfathom, Vyre, Simandu, Kimingio, K'zaard, Kar, Murshek, Xithnik, Azorena, Diskah, Marguk, Otehika, echopsyvne, egarhowl, razorbones, zimiezek; Tanglebriar. I titoli dei PNG sono tradotti dopo la revisione (sotto).

## Correzioni dopo la revisione di #510

- **B1, titoli tradotti** con la regola della riga l49-l51:
  - Prince of Propaganda = «il Principe della Propaganda», in breve «il Principe» (l52 #37-39);
  - Carcass Man = «l'Uomo Carcassa» (l53 #69-72);
  - Putrid = «la Putrida» (l54 #79-80);
  - Forger of Tanglebriar = «il Forgiatore di Tanglebriar», in breve «il Forgiatore» (l54 #105);
  - Old Marrow = «il Vecchio Midollo» (l52 #117-118);
  - Venomfist = «Pugno Velenoso» (l52 #60-64).
- **B2:** Wight Spell Sniper = «il cecchino magico wight» (l53 #13-14); in `effectNamesIt.ts` la resa è «Prosciugare la Vita (Cecchino Magico Wight)».
- **Facoltativi:** «Visioni e Fantasie» (l54 #35) e «Zauglagaul in Svantaggio» (l54 #94).
- **Decisioni del coordinatore:**
  - Tanglebriar resta in originale ovunque;
  - Warning Snare = «Trappola d'Avvertimento»;
  - Secret-Keeper's Mask = Padre Scuoiatore e Mietitore della Reputazione.
  - I nameIt fuori lotto li sistema il coordinatore nelle uniformazioni.
- **Glossario:** aggiunta la riga «Tranche 2 l52-l54».

## Una creatura, un nome

- **l52:** #27 il rakshasa → Kimingio; #57 la jorogumo → Simandu; #46 Reaper of Reputations → Mietitore della Reputazione; #50-52 Nemesi Risorta. Lasciati: #8, voce condivisa fra Echopsyvne e Risen Nemesis, e #12, #13, #26 («Come per il…»).
- **l53:** #5, #6, #8 the wight → l'urlatore del rancore; #13-14 → il cecchino magico wight; #95-96 the graveknight → il Capitano Talymir; #98 → il degholau; #121 the demon → Lukarazyll; #127 → l'assassino della lama; #147 → il tirannosauro delle spore. #38 «Moloch» → «Molog»: la creatura si chiama Molog, e l'inglese ha un refuso.
- **l54:** #19-20 boggard warrior → cultista boggard; #53 fungus tyrant → Regina delle Spore; #63 fungus leshy → esploratore delle spore; #75-76 Leng spider → strisciante di Tanglebriar; #84-85 → Slithermaw non risorto; #99 clouded veil → velo affollato; #107 → abominio fungino.

## Pre-Remaster

- l52 #12: «scuola di magia» dentro il testo già approvato del brainchild, ripreso così com'è.
- l53 #102: Counterspell «spell slot of the same level» → «dello stesso rango».

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Conflitti con nomi già in uso:** l'oggetto Secret-Keeper's Mask scrive «Father Skinsaw» e «Mietitore di Reputazione» (proposta: Padre Scuoiatore, Mietitore della Reputazione).
2. **Warning Snare:** l54 usa «Trappola d'Avvertimento», la resa di `nomi.mjs`. Il ragno di Leng in lotto-2 usa «Trappola d'Allarme». Una delle due va allineata.
3. **Refusi nei nameIt già in uso:** «Bacio Prosciugamente» (Mind-Draining Kiss, l54 #53), «Fiducia dei Cavalcali» (l52 #76), «Liberarsi dal Manicotto» contro «manette» (l52 #39).
4. **cursebound:** il traitLabel «Vincolato alla maledizione» non coincide con il nome in uso «Vincolato dalla Maledizione» (l53).
5. **Punti Eroe:** l54 #108 ha la maiuscola, mentre `it.ts` scrive «Punti eroe».
6. **phantom:** l52 #119 scrive «fantasma», mentre un precedente ha «il phantom».
7. **Titoli di libri e sezioni** restano in inglese: «Visions and Fancies» (l54 #35) e «Zauglagaul at a Disadvantage» (l54 #94).

### Errori evidenti dei dati inglesi (resi col senso evidente)
- l52 #35 «Failure: As failure» → «come il successo».
- l54 #71 «of their level of lower» → «pari o inferiore»; l54 #17 «arachnid..».

## Comandi

- `controlla.mjs l52 / l53 / l54`: 136/136, 151/151 e 116/116, tutti OK salvo il falso positivo l54 #52.
- Guardie mirate, `npx vitest --run --poolOptions.forks.maxForks=2` su creatureTextGuards, creatureChunks, creatureTextsFl, creatureTextEffettiIt, creatureTextKey, nomiDuplicati, glossarioVietati, effectNamesIt, effectNamesIt.residui, luoghiGolarion e summonLocalization: 11 file, 113 test verdi.
- `npx vitest --run -c vitest.isolated.config.ts summonTexts.orphans bestiaryTexts.orphans`: 2 file verdi.
- `npm run test:guardie`: tutto verde in 378 s, prima del merge della base.
- Merge di `origin/lavoro/migliorie-6` (a641d342a). C'è stato un conflitto solo in `effectNamesIt.ts`, dove ho tenuto le voci di entrambi i lati, senza chiavi duplicate.
- Guardie mirate dopo il merge, compresa `creatureSkillNamesItScan` (#500): creatureSkillNamesItScan, creatureTextEffettiIt, creatureTextGuards, creatureChunks, creatureTextKey, nomiDuplicati, glossarioVietati, effectNamesIt, effectNamesIt.residui e luoghiGolarion. 10 file, 93 test verdi.

## Non verificato

- Suite completa, `tsc -b`, build e audit: girano nella CI.
- `test:guardie` non è stato rilanciato dopo il merge, perché il PC era occupato dal controllo completo del coordinatore. Dopo il merge sono girate solo le guardie mirate.

## Da ricontrollare nel browser

Percorso: GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda.

1. **Father Skinsaw**, Leggenda Urbana. Atteso: «Come per il brainchild, tranne che le capacità di Padre Scuoiatore sono determinate dai ricordi collettivi dei suoi fedeli e da Norgorber stesso…». La capacità Bloodletting finisce con «Effetto: Salasso».
2. **Reaper of Reputation**, Corrupt Speech. Atteso: «(Uditivo, Illusione, Linguistico, Occulto) Innesco Il Mietitore della Reputazione sente una creatura parlare entro 9 m…».
3. **Hold Sergeant**, Bark Orders. Il testo finisce con «Effetto: Abbaiare Ordini (Sergente della Roccaforte)».
4. **Moonstalker**, Site Bound. Atteso: «L'inseguitore lunare non può allontanarsi più di 36 m dal territorio di caccia in cui è stato ucciso.»
5. **Wight Spell Sniper**, Drain Life. Atteso: «(Divino) Quando il cecchino magico wight infligge danni a una creatura vivente usando un attacco senz'armi o un'arma a distanza…». Il testo finisce con «Effetto: Prosciugare la Vita (Cecchino Magico Wight)».
13. **Prince of Propaganda**, Prince's Curse. Atteso: «…Una creatura colpita dall'attacco in mischia del Principe viene maledetta…».
14. **Carcass Man**, l'aura iniziale. Atteso: «…La forma dell'Uomo Carcassa trasuda l'impulso di distruggere…».
15. **Venomfist**, Surge. Atteso: «Pugno Velenoso espande il proprio spazio…».
6. **Lukarazyll**, Loathsome Bite. Atteso: «…La penalità si riduce di 1 ogni 24 ore finché non arriva a 0. Effetto: Morso Mutilante».
7. **Orc Hunter**, Experienced Tracker. Atteso: «Un cacciatore orco può Seguire Tracce muovendosi a piena Velocità.»
8. **Tanglebriar Creeper**, Create Web Weaponry. Atteso: «(Manipolare) Lo strisciante di Tanglebriar crea un'arma applicando una corda di ragnatela a oggetti pesanti…».
9. **Tanglebriar Regent**, Spore Spray. Atteso: «(Primordiale) Il reggente di Tanglebriar spruzza dal proprio corpo una raffica di spore, infliggendo 14d6 danni da veleno in un cono di 15 m…».
10. **Spore Queen Quilindra**, Create Spawn. Atteso: «(Divino) La Regina delle Spore può creare progenie dai nemici…».
11. **Tithekeeper**, Eyes Behind the Mask. Atteso: «(Scrutamento) Una creatura che indossa la maschera e l'abito di un sacerdote di Razmir di grado superiore al grado di maschera e nastro del custode delle decime…».
12. **Controprova in inglese:** con l'app in inglese, Wight Spell Sniper → Drain Life resta tutto in inglese, compreso «Effect: Drain Life (Wight Spell Sniper)».

## Decisioni richieste

- Approvazione dei 61 nomi della tabella, oppure le correzioni (le voci da cambiare sono indicate).
- Tanglebriar in originale (scelta fatta) o tradotto (vedi sopra).
- Warning Snare: «Trappola d'Avvertimento» o «Trappola d'Allarme».
