# Tranche 2, lotti l19-l21: testi delle creature

- **Branch:** `claude/tranche2-l19-l21`, creato da `origin/lavoro/migliorie-6` (a1c347eac).
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/506
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l19.it.json`, `l20.it.json` e `l21.it.json`.
- **File cambiati fuori dai lotti:**
  - `src/data/effectNamesIt.ts`: due rimandi;
  - `src/i18n/glossario-vietati.json` e `glossarioVietati.test.ts`: due regole nuove;
  - `docs/GLOSSARIO-IT.md`: elenco dei termini vietati.
- **Come è stato fatto:** tre subagenti (sonnet) in parallelo, uno per lotto. Hanno lavorato con `tranche-2/BRIEF-traduttore.md` più le aggiunte di questo giro: «una creatura, un nome» e i nomi già approvati di l04-l06. Io ho ricontrollato i file con `controlla.mjs`, cercato le parole inglesi rimaste uguali e tradotto i luoghi. I report completi sono nelle note: `tranche-2/report-l19.md`, `report-l20.md`, `report-l21.md`.

## Esito

| Lotto | Fonte | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|---|---|
| l19 | Battlecry! (135, le truppe) | Angelic Chorus → Xulgath Army | 135/135 | 43.701 → 49.906 | OK | 39 righe |
| l20 | Battlecry! (5), Dark Archive (26), Lost Omens vari (97), GMG (6), Player Core (2) | Zecui Horde → Corbayrant | 136/136 | 42.317 → 48.299 | OK | 39 |
| l21 | Lost Omens: Tian Xia (57), Mwangi (44), Shining Kingdoms (18), Grand Bazaar (1) | Failed Prophet → The Great Flood | 120/120 | 35.463 → 40.117 | OK | 18 |

- **Testi identici allo scheletro:** ogni subagente ha confrontato il proprio file con lo scheletro dopo aver svuotato i campi `it`. Coincidono `name`, `creatures`, `en` e l'ordine.
- **Rimandi «Effetto:» aggiunti alla mappa unica** (`EFFECT_NAME_IT_OVERRIDES`). Senza queste voci il parser prendeva un pezzo del nome:
  - `'Guard Charge': 'Protetto della Guardia'` (l19 #130, Viking Guard): prima usciva «Effetto: Guardia». All'inizio la voce era «Carica di Guardia» ed è stata rinominata dopo la revisione (vedi sotto);
  - `'Blood Fury': 'Furia di Sangue'` (l21 #27, Charau-ka Butcher): prima usciva «Effetto: Sangue».
- **Luoghi tradotti** (glossario, riga 11: «i luoghi di Golarion si traducono»). Li ho corretti io in l20; il brief del traduttore diceva «in originale».
  - Field of Maidens = **Campo delle Fanciulle** (#118, #121), come in `equipment.it.json`;
  - Crux of Nex = **Crux di Nex** (#112), come in `equipment.it.json`;
  - Spellscar = **Cicatrice Magica**, proposta nuova (#116, #117: «fext della Cicatrice Magica»).
- **Termini vietati nuovi** (`glossario-vietati.json`, richiesti dal coordinatore):
  - `naniti` vieta «Nanoniti» e «nanobot»;
  - `fiamma-stregata` vieta «Fuoco/fuochi di Strega/streghe».
  - I casi sono in `glossarioVietati.test.ts`: le forme vecchie scattano, mentre «Naniti Riparatori», «Fiamma Stregata Opportuna» e «fuoco stregato» no.

## Una creatura, un nome

Dove l'inglese chiama la stessa creatura con un altro nome, il testo usa il nome della creatura:
- l19 #1: «angelic choir» → coro angelico;
- l19 #22: «the dreadknot», residuo di un'altra creatura → la pattuglia di esploratori;
- l19 #88: «a trash stampede» → torma di ofalth;
- l20 #48: «the agent» → l'agente sul campo;
- l20 #67: «the reclaimer» → il recuperatore veterano;
- l20 #108-109: «a gnoll», «the mutant» → il colosso gnoll mutante;
- l20 #33-34 (Barkeep e Steaming Kingdom Bartender) → il locandiere;
- l21 #83: «hollow bears» → i gau cho rong.

## Nomi nuovi da approvare (proposta consigliata già nei testi)

### l19: le truppe di Battlecry!

I nomi seguono i modelli già in uso: Reggimento del Raccolto, Fanteria Scheletrica, Branco di Lupi, Armata di Formiche Giganti, Corpo di Cammelli. Nel testo sono in minuscolo, con l'articolo.

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Angelic Chorus | coro angelico | #0-3 |
| 2 | Apprentice Magician Clique | cricca di maghi apprendisti | #4-6 |
| 3 | Arboreal Copse | boschetto arboreo | #7-10 |
| 4 | Archer Regiment | reggimento di arcieri | #11-14 |
| 5 | Archon Bastion | bastione di arconti (diverso da Bastion Archon = arconte bastione) | #15-18 |
| 6 | Boggard Scouting Party | pattuglia di esploratori boggard | #19-23 |
| 7 | Charau-ka Shrieker Crew | ciurma di urlatori charau-ka | #24-26 |
| 8 | Clockwork Infantry | fanteria a orologeria | #27-29 |
| 9 | Clockwork Runner Pack | branco di corridori a orologeria | #30-33 |
| 10 | Drake Flight | stormo di drake | #34-37 |
| 11 | Dromaar Company | compagnia dromaar | #38-40 |
| 12 | Druid Circle | circolo druidico | #41-43 |
| 13 | Dwarf Longshot Squad / (Guns) | squadra di tiratori nani / (armi da fuoco) | #44-49 |
| 14 | First-Class Infantry | fanteria di prima classe | #50-54 |
| 15 | Fleshwarp Amalgam | amalgama di carnedeformi | #55-58 |
| 16 | Gargoyle Wing | squadriglia di gargoyle | #59-61 |
| 17 | Gnome Cannon Corps | corpo dei cannonieri gnomi | #62-64 |
| 18 | Goblin Rabble | marmaglia goblin | #65-67 |
| 19 | Halfling Lucky Draw | pescata fortunata halfling | #68-70 |
| 20 | Hobgoblin Veteran Regiment | reggimento di veterani hobgoblin | #71-75 |
| 21 | Kobold Trap Squad | squadra di trappolieri coboldi | #76-79 |
| 22 | Lich Legion | legione di lich | #80-83 |
| 23 | Monk Cadre | drappello di monaci | #84-86 |
| 24 | Ofalth Stampede | torma di ofalth | #87-92 |
| 25 | Omox Slime Pool | pozza di melma omox | #93-97 |
| 26 | Orc Raiding Party | banda di predoni orchi | #98-101 |
| 27 | Protean Tumult | tumulto di proteani | #102-106 |
| 28 | Ratfolk Shank Squad | squadra di accoltellatori rattoidi (Ratfolk = Rattoide, come `translations.ts`) | #107-109 |
| 29 | Redcap Brigade | brigata di berretti rossi | #110-114 |
| 30 | Scamp Avalanche / Flood / Inferno | valanga / inondazione / inferno di scamp | #115-120 |
| 31 | Scamp Shrapnel / Tangle / Whirlwind | mitraglia / groviglio / turbine di scamp | #121-127 |
| 32 | Viking Guard | guardia vichinga | #128-131 |
| 33 | Xulgath Army | armata xulgath | #132-134 |
| 34 | loose / marching column / wedge (formazioni) | sparsa / in colonna di marcia / a cuneo | #13, #53 |
| 35 | membri delle truppe: clockwork runners, dwarven longshots, apprentice magicians, orc raiders, gnome engineers | corridori a orologeria, tiratori nani, maghi apprendisti, predoni orchi, ingegneri gnomi | varie |
| 36 | Harrow reading | lettura dell'Harrow | #68, #70 |
| 37 | knuckle dagger | pugnale a pugno (da «Pugnale a Pugno d'Orco») | #101 |
| 38 | shiv | lama improvvisata | #109 |
| 39 | charge (l'alleato protetto) | protetto (come ward = protetto di l04-l06) | #128, #130, #131 |

### l20

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 40 | Zecui Horde | orda zecui | #0-4 |
| 41 | K. H. W.'s Echo / the Echo | Eco di K. H. W. / l'Eco (concordato al maschile: il personaggio è maschio) | #5-11 |
| 42 | Reflection | riflesso | #14 |
| 43 | hope talisman | talismano della speranza | #15, #17 |
| 44 | Call of the Void (pericolo) | Richiamo del Vuoto | #10 |
| 45 | mindscape / mindscape anchor | paesaggio mentale / ancora del paesaggio mentale | #10-11 |
| 46 | drop spindle | fuso a goccia | #7 |
| 47 | Cocoon of Lucid Potential | bozzolo del potenziale lucido | #20-23 |
| 48 | The Weaver in Dreams | il Tessitore nei Sogni | #20-30 |
| 49 | astral silk (Colpo) | seta astrale | #30 |
| 50 | Antipaladin | antipaladino | #31-32 |
| 51 | Barkeep | locandiere (come il nome in uso «Consiglio del Locandiere») | #33-34 |
| 52 | Priest of Pharasma | sacerdote di Pharasma | #35 |
| 53 | Server | cameriere | #36 |
| 54 | Azarketi Sailor | marinaio azarketi | #39-42 |
| 55 | Charming Scoundrel | canaglia affascinante | #43-44 |
| 56 | Hellknight Armiger / Paravicar | armigero / paravicario dei Cavalieri Infernali | #45-47 |
| 57 | Pathfinder Field Agent | agente sul campo dei Pathfinder | #48-52 |
| 58 | Pathfinder Venture-Captain | capitano di ventura dei Pathfinder | #53-57 |
| 59 | Privateer Captain | capitano corsaro | #58-59 |
| 60 | Veteran Reclaimer | recuperatore veterano | #63-67 |
| 61 | Virtuous Defender | difensore virtuoso | #68-69 |
| 62 | Grand Defender | Grande Difensore (costrutto unico) | #70-72 |
| 63 | The Bloodstorm | la Tempesta di Sangue | #82-86 |
| 64 | Benthic Reaver | razziatore bentonico | #87-91 |
| 65 | Clockwork Cannoneer | cannoniere a orologeria | #92-95 |
| 66 | bore / cannonball (Colpi) | canna / palla di cannone | #94 |
| 67 | Fleshforged Dreadnought | corazzata forgiata nella carne (revisione B1; Forgiacarne resta solo per il luogo) | #96-100 |
| 68 | battering ram (Colpo) | ariete | #98, #100 |
| 69 | Gunpowder Ooze / blast | melma di polvere da sparo / scoppio | #101-104 |
| 70 | Kashrishi Evaluator | valutatore kashrishi | #105-106 |
| 71 | Mutant Gnoll Hulk | colosso gnoll mutante (delle Distese del Mana) | #107-109 |
| 72 | Quantium Golem | golem di Quantium | #110-114 |
| 73 | Ratajin Mastermind | mente criminale ratajin | #115 |
| 74 | Spellscar Fext / Spellscar | fext della Cicatrice Magica / Cicatrice Magica (luogo) | #116-117 |
| 75 | Stone Sister | sorella di pietra (non è la «sorellapietra» degli oggetti, che è il minerale sisterstone) | #118-121 |

### l21

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 76 | Failed Prophet | profeta fallito | #0-4 |
| 77 | Goldpebble | ciottolo d'oro | #5 |
| 78 | Shroudwing | alasudario | #7-9 |
| 79 | Torn Quartet | quartetto lacerato | #10-14 |
| 80 | Ethereal Sailor | marinaio etereo | #18 |
| 81 | Anadi Elder / Hunter / Sage | anadi anziano / anadi cacciatore / anadi saggio. Segue «l'anadi cercatore», già in `lotto-2` nello stesso testo di Cambiare Forma; l'alternativa, col ruolo prima come «guerriero drow», è «anziano / cacciatore / saggio anadi» | #20-24 |
| 82 | Charau-ka Butcher | charau-ka macellaio, come gli anadi (alternativa: macellaio charau-ka) | #27-29 |
| 83 | Kaava Stalker / Pygmy Kaava | kaava inseguitore / kaava pigmeo (alternativa: inseguitore kaava) | #36, #37, #47 |
| 84 | Solar Ibis | ibis solare | #55-58 |
| 85 | Caterpillar Carriage | carrozza bruco | #74-77 |
| 86 | Five-Color Orchid Mantis | mantide orchidea dai cinque colori | #78 |
| 87 | The Great Flood | il Grande Diluvio (alternativa: la Grande Inondazione, più vicina al nome in uso «Soffio d'Inondazione») | #114-119 |
| 88 | sun bear | orso malese | #82 |
| 89 | butterfly koi egg | uovo di koi farfalla | #86-87 |
| 90 | Kalistocratic taboos | tabù kalistocratici | #2 |
| 91 | limb / spectral flame (Colpi) | Colpo di arto / di fiamma spettrale | #12, #67 |
| 92 | wheel (parte di Calpestare) | ruota | #77 |

**Restano in originale, minuscoli e con l'articolo:**
- da l19: drake, dromaar, ofalth, omox, scamp, xulgath, charau-ka, boggard, lich;
- da l20: zecui, morrowkin, graul, pagulin, aurosrath, bibliodaemon, corbayrant, shemhazian, fext, kashrishi, ratajin. I PNG Mitera e Killia restano come sono;
- da l21: vorvorak, asanbosam, grootslang, maliadi, mamlambo, rompo, zinba, aoyin, aso berang, bul-gae, gau cho rong, imugi, jiidon, kun, nue, peng, pixiu, shui gui, anadi, kaava. Sié Goluo è un nome proprio.

## Pre-Remaster (resi alla lettera)

- l20 #6: il tratto conjuration è reso «evocazione», come in `traitLabel.ts`.
- l20 #20: le componenti verbali e somatiche.
- l20 #107-109: «gnoll» è lasciato com'è; nel Remaster è Kholo, ma qui fa parte del nome della creatura.
- l21 #58: il tratto Good è reso «Buono».

## Errori evidenti dei dati inglesi (resi col senso evidente)

- **l19 #84:** «Reposition, or Reposition». La parentesi del testo mostra che la quarta opzione è Trip, quindi ho scritto Sgambettare.
- **l19 #98:** manca l'etichetta Trigger. Ho aggiunto «Innesco … Effetto», come in Final Grudge.
- **l20 #11 e #83:** «an chor» è reso «ancora»; «writing mass» (cioè writhing) è reso «massa brulicante».
- **Danni da sanguinamento senza «persistent»:** sono resi alla lettera, «danni da sanguinamento» senza «persistenti», secondo la regola del brief comune. Sono l20 #128 e l21 #28 e #46; queste ultime due le ho corrette io dopo la traduzione.

## Controllo del blocco con le regole nuove del coordinatore

Il controllo copre l19-l21 per intero.
- **Nomi delle abilità:**
  - l21 #85 diceva «prove di Intimidazione» ed è corretta in «prove di Intimidire»;
  - nei tre lotti non c'è nessun «Esibizione» e nessun «Conoscenza della/del X».
- **Ranghi:** l'unico rango di un incantesimo è già scritto «di 3° rango». I «di 4° livello» di l20 #43 e #49 sono livelli di creatura e restano.
- **Remove curse:** non compare.
- **Luoghi:** sono tradotti (vedi sopra).

## Dubbi (decide chi approva)

1. **Nomi già in uso che traducono male l'inglese:**
   - l19 «Carica di Guardia» (Guard Charge): qui «charge» è l'alleato protetto, non una carica. Proposta: «Protetto della Guardia»;
   - l19 «Tormento della Truppa» (Troop Harrowing) non rende la lettura dell'Harrow;
   - l20 «Vulnerabile al Bando» (#112) non torna con l'incantesimo Banishment = Esilio, usato nel testo. Proposta: «Vulnerabile all'Esilio».
   - Non li ho cambiati: sono nomi già approvati.
2. **Fleshforged:** nel repo ci sono tre rese, Forgiacarne (`translations.ts`), «Forgiato nella Carne» e «Carne Forgiata». Ho usato Forgiacarne.
3. **Ratfolk:** il glossario (riga «DA RIVEDERE») dice «uomini-ratto», mentre `translations.ts` e i nomi delle creature usano «Rattoide». Ho usato «rattoidi».
4. **Barkeep:** il parser rende «Effect: Barkeep» con «Effetto: Oste», ma il nome della capacità è «Consiglio del Locandiere». Ho usato locandiere.
5. **l19:** barrage = sbarramento, volley = raffica. Il nome in uso della #133 è però «Raffica di Giavellotti», anche se l'inglese dice «barrage».
6. **Ordine «popolo + ruolo» in l21** (righe 81-83): ho tenuto la scelta del traduttore, coerente con «anadi cercatore» già in app.

## Comandi

- `controlla.mjs` (note, `vite-node`): l19 135/135 OK, l20 136/136 OK, l21 120/120 OK. I due falsi positivi «Effetto:» sono spariti dopo le voci aggiunte nella mappa.
- Guardie mirate, `npx vitest --run --poolOptions.forks.maxForks=2`: 11 file verdi, 115 test. Sono creatureTextGuards, creatureChunks, creatureTextsFl, creatureTextEffettiIt, creatureTextKey, nomiDuplicati, glossarioVietati, effectNamesIt, effectNamesIt.residui, luoghiGolarion e summonLocalization.
- Test isolati, `summonTexts.orphans` e `bestiaryTexts.orphans`: 3 test verdi.
- `npm run test:guardie`: tutto verde in 351 s (principale 69 file in 268 s, audit 12 in 64 s, isolati 1 in 19 s). La corsa è partita alle 08:41, dopo l'ultima correzione di l21.

## Non verificato

- Le schede nel browser: vedi la sezione seguente.
- Suite completa, `tsc -b` e build: li fa la CI o il coordinatore prima del merge.

## Da ricontrollare nel browser

Percorso: GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda.

1. **Angelic Chorus**, Aura Armonizzante. Atteso: «(Aura, Divino, Sonoro) 6 m. Gli alleati nell'aura ottengono un bonus di stato di +2 ai tiri per i danni sonori e un bonus di stato di +1 alla CA…».
2. **Halfling Lucky Draw**, Pessimo Affare. Atteso: «(Uditivo, Emozione, Linguistico, Mentale, Sfortuna, Occulto) Gli halfling deridono e provocano i nemici con rapide letture dell'Harrow…».
3. **Viking Guard**, Protetto della Guardia. Atteso: «La guardia vichinga designa come proprio protetto un alleato che può vedere. Il protetto ottiene un bonus di circostanza di +2 alla CA…», che finisce con «Effetto: Protetto della Guardia».
4. **Viking Guard**, Sacrificio. Atteso: «Requisiti La guardia vichinga ha un protetto, e quella creatura è adiacente alla guardia vichinga Innesco Il protetto della guardia vichinga subisce d…».
5. **Grand Defender**, Tempesta di Martelli. Atteso: «(Divino, Terra) Il Grande Difensore scatena una raffica di martelli da guerra che infliggono 12d8 danni contundenti in un cono di 15 m…».
6. **Quantium Golem**, Vulnerabile all'Esilio. Atteso: «Lanciare un incantesimo Esilio su un golem di Quantium interrompe il suo legame con il Crux di Nex…».
7. **Stone Sister**, Ricostituzione. Atteso: «Finché la maledizione di Geb non viene spezzata, ogni sorella di pietra che viene distrutta si riforma gradualmente…», con «dal Campo delle Fanciulle».
8. **Barkeep**, Consiglio del Locandiere. Atteso: «(Uditivo, Fortuna, Linguistico, Mentale) Frequenza una volta al giorno Effetto Il locandiere dà un consiglio pertinente…».
9. **Anadi Elder**, Cambiare Forma. Atteso: «(Arcano, Concentrazione, Polimorfismo) L'anadi si trasforma nella propria forma ibrida, di ragno o umana…».
10. **Charau-ka Butcher**, Furia di Sangue. Atteso: «(Manipolare) Innesco Il macellaio charau-ka infligge danni da sanguinamento a una creatura. Effetto Il charau-ka lecca il sangue…», che finisce con «Effetto: Furia di Sangue».
11. **Zinba**, Ristoro degli Zinba. Atteso: «(Vitalità) Lo zinba morde una creatura entro la sua portata e, invece del suo veleno, le somministra un rimedio curativo ristoratore…».
12. **The Great Flood**, Soffio Amaro. Atteso: «(Aura, Malattia, Veleno) 27 m. Se una creatura termina il proprio turno nell'aura, è esposta alla malattia Soffio d'Inondazione del Grande Diluvio.»
13. **Larghezza 375:** due delle schede sopra, senza sforamenti orizzontali.

I nomi delle capacità nelle intestazioni sono quelli già in uso, e questo lavoro non li cambia.

## Correzioni dopo la revisione di #506

La revisione ha dato 0 alte, 0 medie e 2 basse. Il coordinatore ha deciso i dubbi con le scelte consigliate e ha approvato i 92 nomi. La riga «Tranche 2 l19-l21» del glossario è aggiornata.
- **B1:** Fleshforged Dreadnought si chiama ora «corazzata forgiata nella carne» (l20 #96-100). Forgiacarne resta solo per il luogo.
- **B2:** prima il ruolo, poi la stirpe come aggettivo (glossario, riga dell'ordine dei nomi):
  - «l'anziano anadi», «il cacciatore anadi», «il saggio anadi» (l21 #20-24);
  - «il macellaio charau-ka» (l21 #27-29);
  - «un inseguitore kaava» (l21 #37);
  - «kaava pigmeo» resta com'è.
- **Dubbio 1: tre nomi in uso rinominati,** sia nel nome della capacità (`creatures-bestiary-texts/lotto-2`) sia nel testo. Così il nome e il rimando coincidono:
  - Guard Charge = «Protetto della Guardia», anche in `effectNamesIt.ts` e in l19 #130-131;
  - Troop Harrowing = «Lettura dell'Harrow della Truppa» (l19 #70, «Effetto:»);
  - Vulnerable to Banishment = «Vulnerabile all'Esilio».
- **Dubbio 3 (Ratfolk = Rattoide):** fuori lotto, lo allinea il coordinatore.

## Decisioni richieste

Nessuna.
