# Tranche 2, lotti l31-l33: testi delle creature (avventure, Pathfinder #158-#164)

- **Branch:** `claude/tranche2-l31-l33`, partito da `origin/lavoro/migliorie-6` (8e2573ec0). Il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/503
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l31.it.json`, `l32.it.json` e `l33.it.json`. Hanno lo stesso formato di l01 e il glob `creatures-*-texts` li carica senza codice.
- **Come è stato fatto:**
  - ho generato gli scheletri con `script/scheletro.mjs l31 l32 l33`;
  - tre subagenti sonnet hanno tradotto in parallelo, uno per lotto, con il brief `tranche-2/BRIEF-traduttore.md`, le regole del coordinatore e quelle delle revisioni #495 e #498;
  - io ho controllato la coerenza fra i lotti, corretto le voci elencate sotto e lanciato le guardie.
- **Report completi dei traduttori:** nelle note condivise, in `tranche-2/report-l31.md`, `report-l32.md` e `report-l33.md`.

## Revisione #503 (0 alte, 0 medie, 3 basse): correzioni

Le sezioni che seguono sono già aggiornate. Dove contraddicono il testo vecchio, vale questo elenco.

- **B1, sanguinamento secondo l'inglese:** «bleed» senza «persistent» = **danni da sanguinamento**. Corrette:
  - l31 #6, #22 (2 volte), #47 e #48;
  - l32 #26, #52 e #66.

  Restano «danni persistenti da sanguinamento» le voci in cui l'inglese dice persistent (l31 #19 e #49, l32 #113-115). Ora ogni voce dei tre lotti segue l'inglese: l'ho controllato con uno script su tutte le voci.
- **B2, etichette:**
  - «Requisito» → **Requisiti** in l33 #68, #99 e #147;
  - Prerequisites = **Prerequisiti** in l33 #63 e #64.
- **B3, coerenza:**
  - l33 #106: Gauntlight, il faro, = **Luce del Guanto**, come nella #502 e in `equipment.it.json`;
  - l33 #127: «Effetto: Fetore», la resa del parser;
  - l33 #32: bag of holding = **Borsa Capiente**, il nome Remaster (Spacious Pouch).
- **PNG daimonici:** si tiene il titolo e si traduce solo il descrittore, come Tiger Lord scheletrico. Diventano «la Skinner daimonica», «il Rumormonger daimonico» e «l'Infector daimonico», con gli articoli accordati («dell'Infector daimonico», «L'Infector daimonico»). La Skinner resta lo stesso PNG di l31. Nei campi `en` e `name` non cambia nulla: l'ho controllato con un confronto con HEAD.
- **Nomi:** approvati in blocco dal coordinatore. Sono nella riga «Tranche 2 l31-l33» di `docs/GLOSSARIO-IT.md`.

## Esito

| Lotto | Fonte | Voci | Controllo `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|
| l31 | #158 Sixty Feet Under (24), #159 All or Nothing (48), #160 Assault on Hunting Lodge Seven (58), #161 Belly of the Black Whale (30) | 160/160 | OK (2 falsi positivi, vedi sotto) | 30 righe |
| l32 | #161 Belly of the Black Whale (78), #162 Ruins of the Radiant Siege (60) | 138/138 | OK | 17 righe + 1 luogo |
| l33 | #162 Ruins of the Radiant Siege (45), #163 Ruins of Gauntlight (64), #164 Hands of the Devil (45) | 154/154 | OK | 18 righe |

- **2 segnalazioni di l31 sono falsi positivi:** #77 e #78 contengono «Fiala di Gelo (Moderata)», il nome approvato dell'oggetto.
- **Lotti con la stessa avventura:** l31 e l32 hanno in comune #161, l32 e l33 hanno in comune #162. Non condividono nessuna creatura. I nomi in comune coincidono: «figlio/figli del veleno», mannaia (cleaver), «la Skinner».

## Nomi propri

Seguono la riga 11 del glossario, confermata dal coordinatore dopo la #498:
- **luoghi tradotti**, con la forma già in app quando esiste;
- **PNG, organizzazioni e divinità in originale**, con l'articolo quando sono titoli;
- **titoli già tradotti in app riusati.**

Dettaglio:
- **Luoghi:**
  - Black Whale (la prigione di Absalom) = **Balena Nera** (l31 #133 e #136). È una correzione mia: il traduttore l'aveva lasciata in originale.
  - Pool of Secrets = **Pozza dei Segreti** (l32 #43, area L11).
  - Gauntlight, il faro, = **Luce del Guanto** (l33 #106), come in `equipment.it.json` e nella #502. Dopo la revisione non resta più in originale.
  - Stormholt (l31) è un piano e resta com'è. Anche le aree delle mappe restano come sono («area D13», «Aree C36 e C37»).
- **Titoli già in app riusati:**
  - The Rabbit Prince = **il Principe Coniglio**, dall'oggetto «Lama del Principe Coniglio»;
  - The Stabbing Beast = **la Bestia Trafiggente**, dalla capacità «Veleno della Bestia Trafiggente».
- **In originale:**
  - PNG: la Skinner, Chalky, Tyrroicese, Lord Guirden, Mother Venom, Sad Liza, Twisted Jack, Boss Skrawng, Mister Beak, Il'setsya, Olansa, Veksciralenix, Belcorra, Borbo e altri;
  - organizzazioni: Diobel Sweepers, Washboard Dogs, Bloody Barbers, Starwatch, Tiderunners, Roseguard, il culto del Canker;
  - PNG titolati daimonici: si tiene il titolo e si traduce il descrittore. Sono l'Infector daimonico, il Rumormonger daimonico e la Skinner daimonica; il Chaos Gulgamodh resta com'è.

## Correzioni mie dopo i traduttori

- **Black Whale → Balena Nera:** l31 #133 e #136, «la guardia della Balena Nera».
- **Guardia `glossarioVietati`**, 9 occorrenze che la facevano fallire:
  - «bonus / penalità di status» → «di stato»: l31 #82, #99 (3 volte) e #100;
  - l31 #50 «gonfiare il proprio status» → «gonfiare la propria importanza»;
  - l32 #85 «revocare lo status… Lo status può» → «revocare la designazione… La designazione può»;
  - l31 #146 «ricalibrare», che il glossario riserva a Rifocalizzare → «riaccordare», come il nome della capacità Recalibrate = «Riaccordare».
- **Regole del coordinatore e delle revisioni:** ho cercato le violazioni nei tre file e non ne ho trovata nessuna. Le regole cercate:
  - tiri salvezza «su»;
  - prova semplice;
  - sanguinamento secondo l'inglese: «danni persistenti da sanguinamento» solo con persistent, altrimenti «danni da sanguinamento»;
  - aggettivo prima di «persistenti»;
  - minuscola dopo gli esiti;
  - niente «feet» o «ft»;
  - niente «striking» né «kobold»;
  - niente tratti di allineamento in testa alle liste tra parentesi;
  - niente «Parata con lo Scudo», «copertura inferiore», «terreno difficile superiore», Indebolito, Debilitato o Drenato;
  - niente «Esibizione», «Intimidazione» né «Rimuovere Maledizione»;
  - incantesimi «di N° rango»: le sole «di N° livello» rimaste sono livelli di creature (l31, «creature di 11° livello o inferiore»; l33 #29, «di almeno 16° livello»).

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi; se ne cambia una, si correggono le voci indicate. Gli indici partono da 0 e contano le righe di `entries`. Nella prosa i nomi comuni di creatura sono minuscoli, con l'articolo.

### Luoghi

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Black Whale (prigione) | Balena Nera | l31 #133, #136 |
| 2 | Pool of Secrets | Pozza dei Segreti | l32 #43 |
| 3 | Gauntlight | Luce del Guanto (già in app, `equipment.it.json`) | l33 #106 |

### l31

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Vaultbreaker Ooze | melma scassacaveau | #14-18 |
| 2 | Barnacle Ghoul | ghoul dei cirripedi | #26-28 |
| 3 | Casino Bouncer | buttafuori del casinò | #35, #36 |
| 4 | Iroran Skeleton | scheletro iroriano | #52-56 |
| 5 | Shikwashim Mercenary | mercenario shikwashim | #64-68 |
| 6 | Svartalfar Killer | uccisore svartalfar | #69, #70 |
| 7 | Diobel Sweeper / Washboard Dog tough | il duro dei Diobel Sweeper / dei Washboard Dog | #42, #71 |
| 8 | Diobel Sweeper Chemist / Amateur Chemist | chimico / chimico dilettante | #40, #41, #77-81 |
| 9 | Blackfingers Acolyte | accolito | #82 |
| 10 | Norgorberite Poisoner | avvelenatore | #94-96 |
| 11 | Poison Eater | mangiaveleni | #97-99 |
| 12 | Giant Joro Spider | ragno joro | #85 |
| 13 | Gloaming Will-o'-Wisp | fuoco fatuo crepuscolare | #86-88 |
| 14 | Clockwork Assassin | assassino meccanico | #83, #130, #132, #148 |
| 15 | Clockwork Amalgam | amalgama meccanico | #145-147 |
| 16 | Clockwork Chopper | trinciatore | #149 |
| 17 | Garrote Master Assassin | maestra assassina / l'assassina | #150-154 |
| 18 | Venom Mage | mago del veleno | #123, #124 |
| 19 | Child of Venom | figlio del veleno (plurale figli del veleno, anche in l32 #23) | #143, #144 |
| 20 | Black Whale guard / prison guard | guardia della Balena Nera / guardia carceraria | #133-137 |
| 21 | Bloody Barber goon | scagnozzo dei Bloody Barber | #138, #139 |
| 22 | The Stabbing Beast | la Bestia Trafiggente (già in app) | #118-122 |
| 23 | The Rabbit Prince | il Principe Coniglio (già in app) | #111-117 |
| 24 | Corporal Quordein | il caporale Quordein | #11 |
| 25 | Crude Bombs | Bombe Grezze | #40 |
| 26 | washboard shield | scudo asse da bucato | #71 |
| 27 | Sailing Lore | Conoscenza (Navigazione) | #33 |
| 28 | +2 greater striking keen shortswords | spade corte +2 colpo potente superiore affilate | #121 |
| 29 | Colpi: cleaver / shovel / spine / pincer / venom stream / trunk / pseudopod | mannaia / pala / aculei / chela / getto di veleno / proboscide / pseudopodo | vari |
| 30 | peat moss | muschio di torba | #30 |

In originale, minuscoli con l'articolo: tenome, teraphant, avarek, bregdi, eberark, ravenile, shatterling.

### l32

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Zealborn | nato dallo zelo | #18, #76, #77 |
| 2 | Zeal-damned Ghoul | ghoul dannato dallo zelo | #21, #75, #77 |
| 3 | Pulping Golem | golem spappolatore | #38, #39 |
| 4 | Starwatch Commando | incursore (della Starwatch) | #55, #56 |
| 5 | Tiderunner Aquamancer | acquamante (dei Tiderunner) | #63 |
| 6 | (Water) Elemental Vessel | recipiente elementale (dell'acqua) | #69-73 |
| 7 | Secret Knowledge points | punti di Conoscenza Segreta | #43 |
| 8 | steel quill | aculeo d'acciaio | #47 |
| 9 | pledged fanatic | fanatico votato | #85, #86 |
| 10 | Alchemical Horror | orrore alchemico | #87, #88 |
| 11 | illusory toady | tirapiedi illusorio | #96, #97 |
| 12 | Excorion Paragon | excorion esemplare | #118 |
| 13 | Hundun Chaos Mage | mago del caos hundun | #134 |
| 14 | blood chain | catena di sangue | #116 |
| 15 | cleaver | mannaia | #116 |
| 16 | sigil / glyphs of Kharnas | sigillo / glifi di Kharnas | #127 |
| 17 | pledge (Daemonic Pledge) | designazione | #85 |

### l33

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Living Mural | murale vivente (come «graffito vivente») | #5-9 |
| 2 | Overdrive Imentesh | imentesh in sovraccarico | #17-21 |
| 3 | Slithering Rift | fenditura strisciante | #31-35 |
| 4 | Storm / Time Displacement / time storm | Tempesta / Dislocazione Temporale / tempesta temporale | #42 |
| 5 | time dragon | drago del tempo (forma di l16-l18) | #42 |
| 6 | Bloodsiphon | sifone di sangue | #51, #52 |
| 7 | Canker Cultist | cultista del Canker | #54-56 |
| 8 | Corpselight | luce cadaverica | #60-64 |
| 9 | Claim Corpse - Fleshy / - Skeletal | Reclamare il Cadavere - Carnoso / - Scheletrico | #63 |
| 10 | Flickerwisp | fuoco fatuo tremolante | #65-69 |
| 11 | Morlock Cultist / Engineer / Scavenger | cultista / ingegnere / rovistatore morlock | #81-84 |
| 12 | Voidglutton | ghiottone del vuoto | #95-100 |
| 13 | needle (Colpo) | ago | #115 |
| 14 | Gibtas Bounder | saltatore gibtas | #122, #123 |
| 15 | Gibtas Spawn Swarm | sciame di progenie gibtas | #124-126 |
| 16 | drumstick | bacchetta da tamburo | #136, #138 |
| 17 | returning rune | runa del ritorno | #143 |
| 18 | red claw / red ruin | artiglio rosso / rovina rossa | #147 |

In originale, minuscoli: nenchuuj, penqual, sahkil, rhevanna, daemon, proteano, hegessik, scalathrax, dreshkan, gibtanius, gibtas, mulventok, seugathi, xulgath, morlock, drow.

## Pre-Remaster

- **l31:** non c'è niente di pre-Remaster. Gli incantesimi e gli oggetti vecchi sono resi con il nome Remaster:
  - maze = **Dilemma** (#157);
  - tanglefoot bag = **Bomba di Colla (Moderata)** (#72, #73).
- **l32:**
  - allineamento citato come regola nella prosa, tradotto: #21, #30, #58, #61, #74, #77, #122, #136;
  - tratto Evil tolto dalla parentesi: #86 e #124;
  - #4: blink = **Sfarfallio** (Flicker);
  - #113: «componente verbale»;
  - #126: hampered 10 = «la Velocità si riduce di 3 m», come in e07.
- **l33:**
  - #24: tratto Evil tolto, resta «(Magico)»;
  - #42: «(Arcano, Trasmutazione)»;
  - #32: bag of holding = **Borsa Capiente**, il nome Remaster.

## Effetti

`creatureTextEffettiIt` è verde (0 effetti con resa diversa dal parser). Gli effetti che il parser non conosce seguono il nome italiano della capacità (`nameIt`):
- l31: Bomba Sporca, «Bomba Sporca (Fallimento critico)», Clamore Stridente, Frenesia Velenosa;
- l32: Benedizione di Kharnas (#127, refuso «Kharna's» nella fonte), Sopraffare l'Anima (#82), Anatomia Proteiforme (#129);
- l33: «Reclamare il Cadavere - Carnoso / - Scheletrico» (#63), Armeggiatore Inquietante. Xulgath Stench = «Effetto: Fetore» (#127), la resa del parser.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Fonti inglesi che nominano la creatura sbagliata:**
   - l31 #130, #132, #148 dicono «clockwork assassin» per creature diverse. Resta «assassino meccanico», perché #132 e #148 valgono ciascuna per due creature diverse.
   - l31 #145 «the assassin» → l'amalgama.
   - l33 #0-1 «Il'setya» → Il'setsya.
   - l33 #18 «the hegessik» → l'imentesh in sovraccarico.
   - l33 #45 Consume Flesh → Consumare la Carne Tatuata.
   - l33 #94 Toxic Oil Spray → Spruzzare Olio Tossico.
2. **Fonti con nomi o etichette mancanti, integrate:**
   - l32 #122 «a Sguardo del Ghaele»; la CD 20 sembra bassa, ma resta.
   - l33 #64, #69, #142: Luce di Morte, Tremolio, Comando Fervente.
   - l33 #45: aggiunta l'etichetta «Effetto».
3. **l32 #103-116, PNG daimonici:** l'ha deciso il coordinatore dopo la revisione. Resta il titolo e si traduce il descrittore: l'Infector daimonico, il Rumormonger daimonico, la Skinner daimonica.
4. **l31 #154:** garrote bolt = «Quadrello a Strangolamento», l'oggetto già in uso. Il nome della capacità invece è «Garrota Vorpal».
5. **Altri:**
   - l31 #126 «Velocizzati 1», come l'inglese;
   - l31 #41 alchemist's tools = Kit dell'Alchimista;
   - l33 #63-64 Prerequisites = Prerequisiti (dopo la revisione);
   - l33 #75 Knockdown = Sgambettare;
   - l33 #83 «danni senza tipo» seguiti da contundenti/perforanti/taglienti, un'incoerenza della fonte tradotta fedelmente.

**Seguiti fuori lotto, preesistenti:**
- **t13:** «non credono all'illusione» rovescia il senso di «do not disbelieve»; l32 #132 dice «non smascherano».
- **Braccia Contorcenti / Braccia Contorte:** l32 #94 usa la prima, `creatures-summon-texts/lotto-4` la seconda.
- **Nome di capacità:** «Coordinazione dei Jaul» (l33 #79) tratta il PNG Jaul come un plurale. Meglio «Coordinazione con Jaul».

## Comandi

- `node script/scheletro.mjs l31 l32 l33` (note): 160, 138 e 154 voci.
- `controlla.mjs` (`vite-node`), rilanciato dopo le mie correzioni: l31 160/160 (2 falsi positivi «Fiala di Gelo»), l32 138/138 OK, l33 154/154 OK.
- Guardie mirate, `npx vitest run --poolOptions.forks.maxForks=2`:
  - la prima corsa ha fallito su `glossarioVietati` (status, ricalibrare);
  - dopo le correzioni: 15 file e 154 test verdi.
- Test isolati, `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans`: 3 test verdi.
- `npm run test:guardie` (con l'audit): tutto verde. La corsa principale ha 71 file verdi (234 s), l'audit 12 file verdi, gli isolati 1 file verde.
- Non eseguiti in locale, come da regola: suite completa, `tsc -b`, build. Toccano solo JSON di testo e il report, e li lancia la CI della PR.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. I nomi delle capacità nelle intestazioni sono già quelli in uso: si guardano solo i testi.

1. **Black Whale Guard**, Nessuna Via di Fuga. Atteso: «Innesco Un nemico entro la portata della guardia della Balena Nera tenta di allontanarsi Effetto La guardia si Muove fino alla sua Velocità…».
2. **Poison Eater**, Frenesia Velenosa. Atteso: «Requisiti Il mangiaveleni non è Affaticato…», con «bonus di stato di +1 ai tiri per colpire» e «penalità di stato di –2 alla CA».
3. **Clockwork Amalgam**, Riaccordare. Atteso: «L'amalgama meccanico può riaccordare la propria struttura interna… ripristinando 125 PF di guarigione al costrutto».
4. **Pulping Golem**, Arma a Soffio. Atteso: «(Arcano, Fuoco) Il golem spappolatore rovescia sul pavimento il suo stomaco a calderone, infliggendo 9d12 danni da fuoco alle creature entro 3 m (tiro salvezza base su Riflessi CD 33)».
5. **Agradaemon**, Patto Daimonico. Atteso: «… designa un singolo mortale consenziente come fanatico votato… può revocare la designazione…».
6. **Reginald Vancaskerkin**, Segreto della Rinascita. Atteso: «… (di solito la Pozza dei Segreti, area L11)».
7. **Rhevanna**, Bevitore di Vita. Atteso: «(Divino, Guarigione) Innesco Il rhevanna uccide una creatura vivente di almeno 16° livello…».
8. **Corpselight**, Percezione dei Cadaveri. Atteso: «Una luce cadaverica può percepire i corpi morti entro la gittata…».
9. **Larghezza 375**: le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

Le due decisioni le ha prese il coordinatore dopo la revisione #503:
- **nomi delle tabelle:** approvati, con Black Whale = «Balena Nera» e Gauntlight = «Luce del Guanto»;
- **PNG daimonici titolati** (l32 #103-116): resta il titolo e si traduce il descrittore («la Skinner daimonica»).
