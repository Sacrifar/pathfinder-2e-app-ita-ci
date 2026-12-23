# Tranche 2, lotti l22-l24: testi delle creature (avventure, Kingmaker)

- **Branch:** `claude/tranche2-l22-l24`, partito da `origin/lavoro/migliorie-6` (a1c347eac). Il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/498
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l22.it.json`, `l23.it.json` e `l24.it.json`. Hanno lo stesso formato di l01 e il glob `creatures-*-texts` li carica senza codice.
- **Come è stato fatto:**
  - ho generato gli scheletri con `script/scheletro.mjs l22 l23 l24`;
  - tre subagenti sonnet hanno tradotto, uno per lotto, con il brief `tranche-2/BRIEF-traduttore.md`, le regole aggiuntive del coordinatore e la regola dei nomi propri delle avventure;
  - io ho controllato la coerenza fra i lotti, corretto le voci elencate sotto e lanciato le guardie.
- **Report completi dei traduttori:** nelle note condivise, in `tranche-2/report-l22.md`, `report-l23.md` e `report-l24.md`.

## Revisione #498 (0 alte, 0 medie, 3 basse): correzioni

- **B1, remove curse = Purificare Afflizione**, il nome Remaster che l'app mostra nella lista degli incantesimi: l22 #55, più i due precedenti in minuscolo nei lotti degli evocati, `e03` #96 (Infest Shadow) ed `e05` #72 (Feral Possession). Ora tutti i testi delle creature che citano remove curse dicono «Purificare Afflizione». «Rimuovere la maledizione», cioè il verbo con l'articolo, non è il nome dell'incantesimo e resta.
- **B2, Release Jewel = «Sguinzagliare Jewel»:** l23 #76 e il nome in `lotto-1.it.json` (`names`), così intestazione e prosa coincidono. Jewel è il cane di Pavetta e resta in originale.
- **B3, «rango» per gli incantesimi:** l24 #19, #40, #53, #87 e #114 (Quickened Casting, «di N° rango o inferiore») e #112 («Trasferire, intensificato al 5° rango»). l24 #3 «un animale di 1° livello» resta, perché è il livello di una creatura.
- **Luoghi:** i quattro nomi inglesi (Thousandbreaths, Cradle of Lamashtu, Candlemere, House at the Edge of Time) sono in `LUOGHI_INGLESI` di `luoghiGolarion.test.ts`, così la guardia li cerca nei lotti futuri.
- **Rese consigliate dal revisore, già nei testi:** Attacchi di Opportunità (l23 #44); «licantropo» nella prosa (l22 #13) e «nello stesso tipo di creatura mannara» nella formula della maledizione (l22 #15).
- **Nomi:** approvati in blocco dal coordinatore sulle scelte consigliate. Sono nella riga «Tranche 2 l22-l24» di `docs/GLOSSARIO-IT.md`.

## Esito

| Lotto | Fonte | Voci | Controllo `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|
| l22 | Kingmaker | 122/122 | OK | 24 righe |
| l23 | Kingmaker | 146/146 | OK (4 falsi positivi, vedi sotto) | 21 |
| l24 | Kingmaker | 156/156 | OK | 19 |

- **4 segnalazioni di l23 sono falsi positivi:** #83, #85, #87 e #88 contengono «gigante del gelo», cioè il nome di Frost Giant già in uso. Non sono danni da freddo resi con «gelo».

## Nomi propri delle avventure: come li ho trattati

Il brief dice «i nomi propri di Golarion (PNG, luoghi, organizzazioni) restano in originale». La riga 11 di `docs/GLOSSARIO-IT.md` (decisione dell'utente del 2026-12-02, con la guardia `luoghiGolarion.test.ts`) dice invece che **i luoghi di Golarion si traducono**, usando i nomi già in app. Solo divinità, organizzazioni e PNG restano in originale.

Ho seguito il glossario, che è la decisione dell'utente:
- **luoghi tradotti**, con la forma già in app quando esiste (Terre Rubate) e una proposta quando manca (tabella sotto);
- **PNG, organizzazioni e divinità in originale**, con l'articolo quando sono titoli: Horned Hunter, Stag Lord, Tiger Lord, Misbegotten Troll, Knurly Witch, Wriggling Man, Old Crackjaw, Tree that Weeps, la tribù Sootscale, Pitax, Drelev, Yog-Sothoth, Lurker at the Threshold, Eldest («uno degli Eldest», come nei testi già in app);
- **titoli già tradotti in app riusati:** Lantern King = Re delle Lanterne, Old Sharptooth = Vecchio Dente Aguzzo.

Se il coordinatore preferisce i luoghi in originale, bastano le quattro righe della tabella dei luoghi.

## Correzioni mie dopo i traduttori

- **Luoghi:**
  - Thousandbreaths → **Mille Respiri**: l22 #41 (2 volte), l24 #89;
  - Cradle of Lamashtu → **Culla di Lamashtu**: l22 #44 e #76;
  - Candlemere → **Lago delle Candele** («l'isola del Lago delle Candele»): l22 #114;
  - House at the Edge of Time → **Casa ai Confini del Tempo**: l24 #20 e #100.
- **Lantern King → Re delle Lanterne:** l24 #11.
- **Trapdoor Ogre Spider:** «ragno ogre della botola» → «ragno ogre botola» (l24 #139), come «ragno botola gigante» di l23 e di `lotto-1`.
- **Abilità, come nella #495:**
  - Performance = **Intrattenere**: l22 #62, l23 #22, l24 #11 e #18;
  - Intimidation = **Intimidire**: l22 #61, l23 #36 e #95, l24 #31, #70, #75 e #121.
  - Nei tre file non resta né «Esibizione» né «Intimidazione».
- **Fonti inglesi che nominano la creatura sbagliata**, rese con la creatura vera come il precedente di l01:
  - l23 #121 («lizardfolk scout» → guerriero lucertoloide);
  - l23 #128-130 («hound of Tindalos» → mastino di Tindalos);
  - l24 #102 («cairn wraith» → Lonely Warrior);
  - l24 #148 («guard king» → la guardia troll).
- **Regole del coordinatore:** ho cercato le violazioni nei tre file e non ne ho trovata nessuna. Le regole cercate:
  - tiri salvezza «su»;
  - prova semplice;
  - «danni persistenti da sanguinamento»;
  - aggettivo prima di «persistenti»;
  - minuscola dopo gli esiti;
  - niente «feet» o «ft»;
  - niente «striking» né «kobold»;
  - niente tratti di allineamento in testa alle liste tra parentesi;
  - niente «Parata con lo Scudo», «copertura inferiore», «terreno difficile superiore», Indebolito, Debilitato o Drenato;
  - nessun nome inglese di luogo rimasto, né «Esibizione» o «Intimidazione»;
  - Drain Life (l24 #102) = «Prosciugare la Vita», con «Prosciugato».

  Lo script di controllo conta 0 occorrenze su 122, 146 e 156 voci. Ha funzionato davvero: per esempio trova 12 «Successo: » e 40 «salvezza su» in l22.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi; se ne cambia una, si correggono le voci indicate. Gli indici partono da 0 e contano le righe di `entries`. Nella prosa i nomi comuni di creatura sono minuscoli, con l'articolo.

### Luoghi (proposte mie, per la riga 11 del glossario)

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Thousandbreaths | Mille Respiri | l22 #41, l24 #89 |
| 2 | Cradle of Lamashtu | Culla di Lamashtu | l22 #44, #76 |
| 3 | Candlemere | Lago delle Candele | l22 #114 |
| 4 | House at the Edge of Time | Casa ai Confini del Tempo | l24 #20, #100 |

### l22

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Barbtongued Wyvern | viverna dalla lingua uncinata | #39-43 |
| 2 | Bloom Cultist | cultista della fioritura | #44 |
| 3 | Bloom of Lamashtu | fioritura di Lamashtu | #48-50 |
| 4 | Bog Mummy Cultist | mummia di palude cultista | #52-55 |
| 5 | Boggard Cultist | cultista boggard | #56-57 |
| 6 | Boggard Warden | custode boggard | #58-60 |
| 7 | (Brush) Thylacine | tilacino | #61 |
| 8 | Chew Spider | ragno masticatore | #65-67 |
| 9 | Chief Sootscale | il capo Sootscale | #68-69 |
| 10 | Cleansed Cultist | cultista purificato | #70-71 |
| 11 | Cursed Guardian | guardiano maledetto | #73-75 |
| 12 | Drelev Guard | guardia di Drelev | #92-93 |
| 13 | Defaced Naiad Queen | regina delle naiadi sfregiata | #84-88 |
| 14 | False Priestess | falsa sacerdotessa | #103-104 |
| 15 | Fen Pudding | budino di palude | #105-108 |
| 16 | Ancient Wisp | fuoco fatuo antico | #19-20 |
| 17 | Tuskberry patch | macchia di bacche zannute | #65 |
| 18 | seed pod | baccello di semi | #49, #50 |
| 19 | Mother of Monsters (Lamashtu) | Madre dei Mostri | #44, #76 |
| 20 | Forgive Foe | Perdonare il Nemico | #84 |
| 21 | Remove Curse | Rimuovere Maledizione | #55 |
| 22 | Unseen Sight | Vista Invisibile (già in app: è il nome della capacità) | #114 |
| 23 | Lantern King | Re delle Lanterne (già in app) | #29-38, l24 #11 |
| 24 | nomi dei Colpi delle creature | resi come nome comune dell'arma o dell'attacco | vari |

### l23

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Forgive Foe | Perdonare il Nemico | #13, #14 |
| 2 | Familiar Farsight | Vista Lontana del Famiglio | #49 |
| 3 | Ghostly Guard | guardia spettrale | #13-15 |
| 4 | ghostly rapier | fioretto spettrale | #15 |
| 5 | Giant Trapdoor Spider | ragno botola gigante | #17, #18 |
| 6 | Goblin Bat-Dog | cane-pipistrello dei goblin | #19, #20 |
| 7 | Hill Giant Butcher | macellaio gigante delle colline | #36, #37 |
| 8 | menaced prey | preda minacciata | #37 |
| 9 | Hateful Hermit | eremita astioso | #34, #35 |
| 10 | Hooktongue | **Lingua Uncinata**, già in app: l'intestazione della capacità è «Veleno di Lingua Uncinata». Resta distinta dalla «viverna dalla lingua uncinata» di l22 (Barbtongued Wyvern), che è un nome comune con «viverna» davanti | #38-43 |
| 11 | Immense Mandragora | mandragora immensa | #62, #63 |
| 12 | Mandragora Swarm | sciame di mandragora | #124, #127 |
| 13 | Jaggedbriar Hag | megera dei rovi aguzzi | #68, #69 |
| 14 | bloom of Lamashtu | fioritura di Lamashtu | #77 |
| 15 | blood-foe | nemico di sangue | #98, #101 |
| 16 | Leng Envoy | emissario di Leng | #111, #114 |
| 17 | Lizardfolk Warrior | guerriero lucertoloide | #119-121 |
| 18 | Logger | taglialegna | #122 |
| 19 | Gyronna cultist | cultista di Gyronna | #123 |
| 20 | Mastiff of Tindalos | mastino di Tindalos | #128-130 |
| 21 | Regeneration Note | Nota sulla rigenerazione | #46 |

### l24

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Forgive Foe | Perdonare il Nemico | #11 |
| 2 | Ruler (ruolo del regno) | Sovrano | #11 |
| 3 | Oversized Chimera | chimera sovradimensionata | #26-29 |
| 4 | Overgrown Viper Vine | vite vipera rigogliosa | #25 |
| 5 | marble launcher | lanciabiglie | #44 |
| 6 | Pitax Warden | custode di Pitax | #42-43 |
| 7 | Risen Fetch / fetch weapon | fetch risorto / arma fetch | #58 |
| 8 | Boggard Warden | custode boggard | #64-65 |
| 9 | Storm-Struck Arboreal | arboreo colpito dalla tempesta | #71-73 |
| 10 | Spirit of Stisshak | Spirito di Stisshak | #70 |
| 11 | Curse Countdown | Conto alla Rovescia della Maledizione | #82 |
| 12 | Harmful Font | Fonte Dannosa (già in app, privilegio del Chierico) | #62 |
| 13 | Fables (aree M7a-M7d) | Favole | #20, #89 |
| 14 | lurker claw | artiglio dell'appostato | #120 |
| 15 | Thresholder Hermeticist / Mystic / Disciple | ermetista / mistico / discepolo Thresholder | #118-133 |
| 16 | Trapdoor Ogre Spider | ragno ogre botola (allineato a «Ragno Botola Gigante», già in `lotto-1`, e a l23) | #139 |
| 17 | Troll Guard | guardia troll | #146-151 |
| 18 | Battleaxe Rend | Squarciare con l'Ascia da Battaglia | #150 |
| 19 | Sister (of the Bloodshot Eye) | la Sorella | #68 |

## Pre-Remaster

- **l22:** #50 «caotica malvagia» e #85 «caotica neutrale» (allineamento citato come regola nella prosa, tradotto fedelmente); #95 «ammaliamento» (scuola di magia citata nella prosa); #56; #55 remove curse = «Rimuovere Maledizione», l'incantesimo pre-Remaster (nel Remaster è Purificare Afflizione; l'app ha già «rimuovere maledizione» nei testi vecchi). La resa alternativa è «Purificare Afflizione».
- **l23:** #89 e #97, Sacrilegious Aura: tratto Evil tolto dalla lista, «(Aura, Divino)». #61, Quickened Casting: «4th level» → «di 4° rango».
- **l24:** nessun allineamento. Gli incantesimi «di N° livello» sono tradotti alla lettera (#6, #19, #40, #53, #87, #112, #114).

## Effetti

`creatureTextEffettiIt` è verde (0 effetti con resa diversa dal parser). Quattro effetti il parser non li conosce, quindi la guardia non li confronta. Li ho confrontati a mano con il nome italiano della capacità (`nameIt`):
- l22 #78 «Effetto: Magia della Stirpe di Darivan»: capacità Bloodline Magic = «Magia della Stirpe». Coincide.
- l24 #90 «Effetto: Vino Silvano»: capacità Sylvan Wine = «Vino Silvano». Coincide.
- l24 #103 «Effetto: Lamento Funebre»: l'inglese dell'effetto è «Funereal Dirge», diverso dal nome della capacità «Lonely Dirge» = «Lamento Solitario». La resa segue l'inglese dell'effetto.
- l22 #84 «Effetto: Ringraziamento della Regina delle Naiadi Sfregiata Perdonata»: nessuna capacità omonima. Segue il nome della creatura, «regina delle naiadi sfregiata».

Gli altri «Effetto: X» dei tre lotti (Furia, Prosciugare la Fortuna, Abbaiare Ordini, Frenesia Lunare, Parata Gemella, Parata Aldori, Maledizione del Cavaliere Tombale, Frantumare le Rotule, Prosciugare la Vita, Promemoria di Rovina, Morsi dello Sciame…) li conosce la guardia.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **l22 #14 e #16:** licantropo o creatura mannara.
2. **l22 #27:** spadone; **#90** Dog (il cane di Ekundayo); **#99**, **#102**.
3. **l23 #44 (Multiple Opportunities):** l'inglese dice «Attacks of Opportunity» (nome pre-Remaster). È reso «Attacchi di Opportunità», come il nome della capacità in app (`it.ts`, `gmCheat.monster.attack-of-opportunity.name` = «Attacco di Opportunità»). I testi con l'inglese Remaster «Reactive Strike» usano invece «Colpi Reattivi» (per esempio `lotto-2`, `l08`, `l09`).
4. **l23 #76:** Release Jewel = «Rilasciare la Gemma», da `nomi.mjs` (nome già in app). Ma Jewel è il nome del cane: il nome della capacità è sbagliato già in app. Seguito facoltativo, fuori lotto.
5. **l23 #106:** Knockdown = «Sgambettare» (`nomi.mjs`).
6. **l23 #101:** «Velocizzati 1» come l'inglese. **#69:** refuso «jaggerdbrier hag». **#5:** refuso «stat» = «start».
7. **l24 #35:** «until the end of your next turn» alla lettera. **#107:** «glaive» come nel nome dell'oggetto già in uso. **#142:** refuso «Weepos».

## Comandi

- `node script/scheletro.mjs l22 l23 l24` (note): 122, 146 e 156 voci.
- `controlla.mjs` (`vite-node`), rilanciato dopo le mie correzioni: l22 122/122 OK, l23 146/146 (4 falsi positivi «gigante del gelo»), l24 156/156 OK.
- Guardie mirate, `npx vitest run --poolOptions.forks.maxForks=2`: 15 file e 154 test verdi. I file sono:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey, creatureD1;
  - nomiDuplicati, glossarioVietati, distanzeInMetriIt, luoghiGolarion, descrizioniInglesiConNomeIt, scansioneIt;
  - summonTexts (2 file), summonLocalization.
- Test isolati, `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans`: 3 test verdi.
- `npm run test:guardie` (con l'audit): tutto verde. La corsa principale ha 68 file verdi (441 s), l'audit 12 file verdi, gli isolati 1 file verde.
- Durante la corsa di `test:guardie` ho cambiato una sola parola in l24 #139 («ragno ogre botola»). Dopo la corsa ho rilanciato `controlla.mjs l24` (156/156 OK) e le guardie mirate (15 file, 154 test verdi).
- Non eseguiti in locale, come da regola: suite completa, `tsc -b`, build. Toccano solo JSON di testo e il report, e li lancia la CI della PR.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. I nomi delle capacità nelle intestazioni sono già quelli in uso: si guardano solo i testi.

1. **Barbtongued Wyvern**, Inchiodare al Cielo. Atteso: «… fino a due creature entro 60 m dalla viverna; ogni creatura deve effettuare un tiro salvezza su Riflessi CD 40 …», e nel fallimento «fissato dagli uncini alla natura magica di fondo di Mille Respiri».
2. **Castruccio Irovetti**, Favore di Nyrissa. Atteso: «… oltre al consueto bonus di stato di +2 a Intrattenere …».
3. **Foras**, Vista Invisibile. Atteso: «… limitato all'isola del Lago delle Candele e ai dungeon al suo interno».
4. **Gedovius**, Strappare e Squarciare. Atteso: «Frequenza una volta per round Requisiti L'ultima azione di Gedovius è stata un Colpo in mischia …» con «6d6 danni persistenti da sanguinamento».
5. **Grigori**, Incantesimo Retorico. Atteso: «… tenta una prova di Intrattenere contro le CD di Percezione di tutti gli osservatori».
6. **Lizardfolk Warrior**, Vantaggio del Terreno. Atteso: «Le creature non lucertoloidi … sono Impreparate nei confronti del guerriero lucertoloide.»
7. **Nyrissa**, Vergogna. Atteso: «… l'ultimo regno che ha promesso al Re delle Lanterne …».
8. **Nyrissa**, Cambiare Favola. Atteso: «(Movimento, Primordiale, Teletrasporto) Requisiti … (aree M7a-M7d della Casa ai Confini del Tempo)».
9. **Troll Guard**, Rigenerazione Forzata. Atteso: «(Concentrazione) Requisiti La rigenerazione della guardia troll non è attualmente disattivata. Effetto La guardia troll recupera 20 PF …».
10. **Larghezza 375**: le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tabelle**, che sono già usati nei testi. In particolare i quattro luoghi: Mille Respiri, Culla di Lamashtu, Lago delle Candele, Casa ai Confini del Tempo.
- **Luoghi tradotti o in originale:** ho seguito la riga 11 del glossario (tradotti). Il brief diceva in originale.
- **Seguito fuori lista, facoltativo:** il nome della capacità Release Jewel («Rilasciare la Gemma») è già in app, ma Jewel è un cane.
