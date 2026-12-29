# Tranche 2, lotti l13-l15: testi delle creature

- **Branch:** `claude/tranche2-l13-l15`, partito da `origin/lavoro/migliorie-6`. Il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/495
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l13.it.json`, `l14.it.json` e `l15.it.json`. Hanno lo stesso formato di l01 e il glob `creatures-*-texts` li carica senza codice.
- **Come è stato fatto:**
  - ho generato gli scheletri con `script/scheletro.mjs l13 l14 l15`;
  - tre subagenti sonnet hanno tradotto in parallelo, uno per lotto, con il brief `tranche-2/BRIEF-traduttore.md` più le regole aggiuntive del coordinatore;
  - io ho controllato i file, corretto 5 voci e lanciato le guardie.
- **Report completi dei traduttori:** nelle note condivise, in `tranche-2/report-l13.md`, `report-l14.md` e `report-l15.md`.

## Revisione #495 (0 alte, 0 medie, 1 bassa): correzioni

- **B1, Shield Block:** un solo nome, **Blocco con lo Scudo**, che è il nome del talento e la forma più usata.
  - l13 #46: corretto anche il rimando in coda.
  - Interfaccia: `it.ts`, `defense.shieldBlockShort`, `defense.everstandHardness` e `gmCheat.monster.shield-block.name`. Quest'ultimo è il nome della capacità delle creature, quindi cambia anche l'intestazione della capacità del Knight.
  - Testi: `fighterStanceSystem.ts` (2 righe), `psychicAmpData.ts` («ogni Parata con Scudo»), `actions.it.json` (1), `feats.it.json` (5).
  - Glossario, riga dei nomi delle capacità delle creature: Shield Block = Blocco con lo Scudo.
  - In `src` non resta nessun «Parata con lo Scudo» né «Parata con Scudo».
- **Copertura minore anche in l14:** la #15 (I See You) e la #96 (Full Bore) passano da «copertura inferiore» a «copertura minore».
- **Rese consigliate dal revisore, già presenti nei testi:**
  - Juggernaut = titano;
  - Desert's Howl, «la Kallas Devil» e «il Melfesh Monster» in originale;
  - Intimidire / Intrattenere;
  - –1,5 m (l13 #55);
  - singolare (l14 #147);
  - «danni persistenti da sanguinamento» (l15 #18);
  - ma = sp.
- **Nomi:** approvati in blocco dal coordinatore, che ha avuto il via libera dell'utente per le rese consigliate. Sono nella riga «Tranche 2 l13-l15» di `docs/GLOSSARIO-IT.md`.
- **Branch:** prima delle correzioni l'ho riallineato con `origin/lavoro/migliorie-6` (merge, nessun conflitto), che contiene già le righe l04-l09 del glossario.

## Esito

| Lotto | Fonte | Voci | Controllo `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|
| l13 | NPC Core | 170/170 | OK | 47 righe (circa 75 nomi) |
| l14 | NPC Core | 169/169 | OK | 52 righe |
| l15 | NPC Core (59) + Lost Omens Monsters of Myth (85) | 144/144 | OK | 34 righe |

- **Correzioni mie dopo i traduttori:**
  - l14 #24, #62 e #161: la fonte inglese nomina per errore un'altra creatura («humanitarian healer», «alchemist», «pilgrim»). Le ho rese con la creatura vera (guaritore impareggiabile, scienziato, sacerdote itinerante), come il precedente di l01 («testi inglesi difettosi resi con il senso evidente»). «Guaritore umanitario» quindi non è più fra le proposte.
  - l13 #32 e #33: «10d6 (chosen value) damage» era reso «10d6 (valore scelto) danni». Ora è «10d6 danni (del tipo scelto)»: il tipo viene dalla fonte di energia dell'armatura, come dice la frase dopo.
- **Regole del coordinatore:** ho cercato le violazioni nei tre file e non ne ho trovata nessuna. Le regole cercate:
  - tiri salvezza «su»;
  - prova semplice;
  - sanguinamento in «danni persistenti da sanguinamento»;
  - aggettivo prima di «persistenti»;
  - minuscola dopo gli esiti;
  - niente «gelo»;
  - niente «feet» o «ft»;
  - niente tratti di allineamento nelle liste tra parentesi.

  Nei tre lotti non ci sono armi con rune «striking», né Retributive Strike o Drain Life.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi; se l'utente ne cambia una, si correggono le voci indicate. Gli indici partono da 0 e contano le righe di `entries`. Nella prosa i nomi comuni di creatura sono minuscoli, con l'articolo.

### l13 (NPC Core)

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Hunter / poacher | cacciatore / bracconiere | #0-2 |
| 2 | Infantry Soldier | soldato di fanteria | #3 |
| 3 | Infernal Registrar | archivista infernale | #4-9 |
| 4 | Innkeeper | oste | #10-12 |
| 5 | Inspector | ispettore | #13-15 |
| 6 | Interrogator | interrogatore | #16-18 |
| 7 | Iruxi Masked Mummer | guitto mascherato iruxi | #19-21 |
| 8 | Jailer | carceriere | #22-24 |
| 9 | Jinx Eater | mangiasventure | #25 |
| 10 | Judge | giudice | #26-28 |
| 11 | Juggernaut | **titano** (da confermare: viene dalla capacità «Juggernaut = Titano»; l'alternativa è lasciarlo in originale) | #29-35 |
| 12 | Juggler | giocoliere | #36-39 |
| 13 | Kholo Outrider / Pragmatist | battistrada kholo / pragmatico kholo | #40-44 |
| 14 | Knight | cavaliere | #45-49 |
| 15 | Kobold Earth Diver / Egg Guardian / Trapper | tuffatore della terra coboldo / guardiano delle uova coboldo / trappoliere coboldo | #50-55 |
| 16 | Leaping Thief | ladro saltatore | #56-58 |
| 17 | Legbreaker | spezzagambe | #59-61 |
| 18 | Librarian | bibliotecario | #62-63 |
| 19 | Line Infantry; marching column / wedge formations | fanteria di linea; formazioni a colonna di marcia / a cuneo | #64-67 |
| 20 | Loan Shark | strozzino | #68-71 |
| 21 | Effect: Owe Money | Effetto: Mai Fuori dai Guai (nome della capacità) | #70 |
| 22 | Local Herbalist | erborista locale | #72-75 |
| 23 | Lucky Courser | corridore fortunato | #76-80 |
| 24 | Maestro | maestro | #81-84 |
| 25 | Mage Killer / Mage Knight | uccisore di maghi / cavaliere mago | #85-91 |
| 26 | Martial Student | studente di arti marziali | #92-94 |
| 27 | Master of Disguise | maestro del travestimento | #95-99 |
| 28 | Mastermind | mente criminale (come il talento) | #100-102 |
| 29 | Mayor | sindaco | #103-105 |
| 30 | Mechanic; Overheat Weapons / Pressured Plating / Propelled Boost | meccanico; Armi Surriscaldate / Placcatura Pressurizzata / Spinta Propulsiva | #106-108 |
| 31 | Mercenary Band | banda di mercenari | #109-111 |
| 32 | Merchant / Messenger | mercante / messaggero | #112-117 |
| 33 | Mime | mimo | #118-122 |
| 34 | Miner | minatore | #123 |
| 35 | Mirror Seer; Enchanted Hand Mirror | veggente dello specchio; Specchio a Mano Incantato | #124-127 |
| 36 | Mixed Martial Artist | lottatore di arti marziali miste | #128-130 |
| 37 | Elbow Knockout / Secure Grapple / Thrashing Barrage Stance | Posizione della Gomitata Atterrante / della Presa Salda / della Raffica Sferzante | #129 |
| 38 | cross elbow / grappling limb / thrashing fist | gomitata incrociata / arto da lotta / pugno sferzante | #129 |
| 39 | Monster Hunter | cacciatore di mostri (come il talento) | #131-133 |
| 40 | Mountain Guardian / Mountaineer | guardiano della montagna / alpinista | #134-147 |
| 41 | Musketeer | moschettiere | #148-149 |
| 42 | Natural Scientist / Navigator | naturalista / navigatore | #150-154 |
| 43 | Necromancer / Noble | necromante / nobile | #155-159 |
| 44 | Obsessive Researcher | ricercatore ossessivo | #160-161 |
| 45 | Ocean Nomad | nomade dell'oceano | #162-166 |
| 46 | Orc Agriculturist | agricoltore orco | #167-169 |
| 47 | Fiery Akkarok / Hazi Zephyr-Borne / King of Storms / Nessek, the Wave Dancer / Zalok, Who was Called to Black Harbor | Akkarok Infuocato / Hazi Portato dagli Zefiri / Re delle Tempeste / Nessek, la Danzatrice delle Onde / Zalok, Colui che fu Chiamato a Black Harbor | #20 |
| 48 | Stasian coil | bobina stasiana | #30 |

### l14 (NPC Core)

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Orc Gamekeeper | guardacaccia orco | #0-2 |
| 2 | Orc Skullcrushers; orc war drummers | spaccacrani orchi; tamburini di guerra orchi | #3-5 |
| 3 | Orc Veteran Master | maestro veterano orco | #6-9 |
| 4 | Pack Leader | capobranco | #10-12 |
| 5 | liege; Effect: Guard's Parry (Guard) / (Liege) | signore; Effetto: Parata della Guardia (Guardia) / (Signore) | #13 |
| 6 | Peerless Duelist / Peerless Healer | duellante impareggiabile / guaritore impareggiabile | #15-25 |
| 7 | Penitent of Calistria | penitente di Calistria | #26-27 |
| 8 | Physician | medico | #31-33 |
| 9 | Pilgrim of Irori | pellegrino di Irori | #34-35 |
| 10 | Pirate | pirata | #36-37 |
| 11 | Poacher | bracconiere | #40-42 |
| 12 | Political Upstart | arrivista politico | #43-46 |
| 13 | Priest of Sarenrae | sacerdote di Sarenrae | #47 |
| 14 | Prime Minister; Victory Point challenge | primo ministro; sfida a Punti Vittoria | #48-50 |
| 15 | Propagandist | propagandista | #53-54 |
| 16 | Smart / Strong / Swift / Fiend / Poisoner / Undead Puppet; Alternative Puppets | Marionetta Astuta / Forte / Rapida / Immonda / Avvelenatrice / Non Morta; Marionette Alternative | #55, #57 |
| 17 | Rancorous Priesthood (folla) | sacerdozio rancoroso | #58 |
| 18 | Razzle Dazzler | abbagliatore | #59-60 |
| 19 | Reckless Scientist | scienziato sconsiderato | #61-64 |
| 20 | Rocketeer; jet pack; artisan's tools | pilota a razzo; zaino a reazione; attrezzi da artigiano | #68-71 |
| 21 | Ruffian | teppista | #72-73 |
| 22 | Runaway Blueblood | nobile in fuga | #74 |
| 23 | Sage | saggio | #76-77 |
| 24 | Ship Captain | capitano di nave | #80-81 |
| 25 | Sibyl | sibilla | #82-84 |
| 26 | siege-ender bomb | bomba fine-assedio | #89 |
| 27 | Skin Shifter | mutapelle | #90-91 |
| 28 | Smith | fabbro | #92-93 |
| 29 | Sniper | cecchino | #94-97 |
| 30 | Spirit Binder; spiritsense | vincolatore di spiriti; percezione degli spiriti | #98-101 |
| 31 | Spirit Priest | sacerdote degli spiriti | #102-103 |
| 32 | Spy | spia | #104-105 |
| 33 | Standard Bearer | portastendardo | #106-108 |
| 34 | Street Musician | musicista di strada | #109-110 |
| 35 | Subaquatic Marauder | predone subacqueo | #111-113 |
| 36 | Surgeon | chirurgo | #114-116 |
| 37 | Swarm Voice | voce dello sciame | #117-120 |
| 38 | Tempest Incarnate | tempesta incarnata | #126-130 |
| 39 | Tengu Bladesmith | forgialame tengu | #131-132 |
| 40 | Therapeutic Healer | guaritore terapeutico | #133-135 |
| 41 | Tidewater Guard | guardia della marea | #136-139 |
| 42 | Toady | tirapiedi | #140-143 |
| 43 | Tomb Raider | predatore di tombe | #144-145 |
| 44 | Tonic Merchant | mercante di tonici | #146 |
| 45 | Torchbearer | portatore di torcia | #147 |
| 46 | Tournament Combatant | combattente da torneo | #148-151 |
| 47 | sap-like heads | teste simili a sfollagente | #152 |
| 48 | hazardous terrain | terreno pericoloso | #153 |
| 49 | wind-up soldier | soldato a molla | #154 |
| 50 | Tracker | segugio | #155-157 |
| 51 | Traveling Actor / Traveling Priest of Desna | attore itinerante / sacerdote itinerante di Desna | #158-165 |
| 52 | Tree Singer | cantore degli alberi | #166-168 |
| 53 | «N-level challenge» | «sfida di N° livello» | #23, #33, #43, #48, #93, #115, #117, #121, #123 |

### l15 (NPC Core, Lost Omens Monsters of Myth)

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Tripkee Camoufleur | mimetizzatore tripkee | #0-2 |
| 2 | Tripkee Fiend-Keeper | custode di immondi tripkee | #3-6 |
| 3 | Troubadour | trovatore | #9 |
| 4 | Tunnel Viper | vipera dei tunnel | #10-13 |
| 5 | Unsanctioned Sheriff | sceriffo abusivo | #14-15 |
| 6 | Urchin | monello | #16-17 |
| 7 | Vermin Catcher | cacciatore di parassiti | #18 |
| 8 | Veteran Noble | nobile veterano | #19-21 |
| 9 | Warden | custode (come «Protezione del Custode») | #22-23 |
| 10 | Warmonger; Effect: Sight Prey (Speed Penalty) | guerrafondaio; Effetto: Individuare la Preda (penalità alla Velocità) | #24-29 |
| 11 | Watch Officer | ufficiale della guardia | #30-32 |
| 12 | Watchmage / Watchmage Squadron | mago della guardia / squadrone di maghi della guardia | #33-40 |
| 13 | Wealthy Vigilante; crimefighting pouches | vigilante facoltoso; borse da giustiziere | #41-44 |
| 14 | Woodland Scouts | esploratori dei boschi | #45-49 |
| 15 | Woolly Wrangler | mandriano di lanosi | #50-52 |
| 16 | World Ender | distruttore di mondi | #53-55 |
| 17 | Zealot of Asmodeus | zelota di Asmodeus | #56-58 |
| 18 | discorporate(d) | scorporarsi / scorporato (già in altri testi) | #59 |
| 19 | Howling Spawn | progenie ululante | #91-95 |
| 20 | Imperfect Automaton | automa imperfetto | #96-99 |
| 21 | skinned cloak | mantello di pelli scuoiate | #101 |
| 22 | bag / basket (Krampus) | borsa / cesta | #121, #122 |
| 23 | naughty | «cattivo» (da «Punire i Cattivi») | #124 |
| 24 | Krampus Celebrant | celebrante di Krampus | #125-128 |
| 25 | Reared Back (stato) | Impennato (da «Impennarsi») | #129, #133, #134 |
| 26 | spit / horn / limb / fist Strike | Colpo di sputo / di corno / di arto / Colpi di pugno | #70, #77, #94, #98, #134 |
| 27 | birch bundle (Strike) | Colpo con il fascio di betulla | #125-126 |
| 28 | Blood Points | Punti Sangue | #141-143 |

**Restano in originale.**
- Nomi propri: Ainamuuren, Cuetzmonquali, Desert's Howl, Fafnheir, Grogrisant, Kothogaz, Krampus, Kuworsys, Asmodeus.
- Popoli e creature senza resa: saumen kar, cruuk, otyugh, dhampir, iruxi.
- Kallas Devil, Melfesh Monster e Mosquito Witch, con l'articolo come il precedente «la Mosquito Witch».

## Pre-Remaster

- l15 #60, Frostbite Runes (Ainamuuren): «evil and necromancy spells and effects» è reso «incantesimi ed effetti malvagi e di necromanzia», e «evil undead» è reso «non morti malvagi». L'allineamento è citato come regola, quindi è tradotto fedelmente.
- Nei tre lotti non ci sono tratti di allineamento nelle liste tra parentesi, né tipi di danno legati all'allineamento.
- l14 #57: «villainous puppets» è reso «marionette malvagie», come aggettivo comune.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Abilità:** Intimidation = «Intimidire» e Performance = «Intrattenere», come il glossario e `it.ts`.
   - I testi di creature vecchi usano a volte «Esibizione» (16 volte) e «Intimidazione» (8): è un'incoerenza preesistente, fuori lista.
2. **l13 #3 e #46:** nella prosa la reazione è «Blocco con lo Scudo» (84 occorrenze nei testi). Il nome ripetuto in coda alla #46 è invece «Parata con lo Scudo», il nome italiano già in uso per quella capacità.
3. **l13 #55:** «–5 status penalty to all Speeds» non ha l'unità di misura ed è reso «–1,5 m».
4. **l13 #78:** lesser cover = «copertura minore», la forma più usata nel repo.
5. **l14 #42 e #157** dicono «Seguire le Tracce della preda» (frase), mentre il #155 usa il nome dell'azione «Seguire Tracce».
6. **l14 #147:** «1 danno persistente da fuoco» è al singolare per la grammatica.
7. **l14 #94:** sp = «ma», sul modello di «mo».
8. **l15 #18:** l'inglese dice «1d4 bleed damage» senza «persistent». È reso «1d4 danni persistenti da sanguinamento», perché il sanguinamento è sempre persistente.
9. **l15 #116:** il cilindro è doppio nell'inglese. È reso «in un cilindro di 3 m, alto 60 m, di sudiciume nauseante».
10. **l15 #6 e #124:** nell'inglese mancano le etichette Requirements ed Effect. La struttura è lasciata com'è.

## Comandi

- `node script/scheletro.mjs l13 l14 l15` (note): 170, 169 e 144 voci.
- `controlla.mjs` (`vite-node`), rilanciato dopo le mie correzioni: l13 170/170 OK, l14 169/169 OK, l15 144/144 OK.
- Guardie mirate, `npx vitest run --poolOptions.forks.maxForks=2`: 15 file e 152 test verdi. I file sono:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey, creatureD1;
  - nomiDuplicati, glossarioVietati, distanzeInMetriIt, luoghiGolarion, descrizioniInglesiConNomeIt, scansioneIt;
  - summonTexts (2 file), summonLocalization.
- Test isolati, `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans`: 3 test verdi.
- `npm run test:guardie` (con l'audit): tutto verde in 458 s. La corsa principale ha 68 file verdi, l'audit 12 file verdi, gli isolati 1 file verde.
- Non eseguiti in locale, come da regola: suite completa, `tsc -b`, build. Toccano solo JSON di testo e il report, e li lancia la CI della PR.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. I nomi delle capacità nelle intestazioni sono già quelli in uso: si guardano solo i testi.

1. **Interrogator**, Sangue e Paura. Atteso: «L'interrogatore effettua un Colpo con un'arma da mischia tagliente. Se colpisce e infligge danni, il bersaglio subisce anche 1d4 danni persistenti da sanguinamento ed è Spaventato 1…». Il dado 1d4 deve essere cliccabile.
2. **Juggernaut**, Autodistruzione. Atteso: «Innesco Il titano viene ridotto a 0 Punti Ferita Effetto …», con «10d6 danni (del tipo scelto) in un'emanazione di 9 m con un tiro salvezza base su Riflessi CD 33».
3. **Kobold Trapper**, Costruire una Trappola. Atteso: «(Manipolare) Il trappoliere coboldo crea una trappola rudimentale…».
4. **Orc Skullcrushers**, Canto del Dominio. Atteso: «(Divino, Sacro, Spirito) Effetto I tamburini di guerra orchi guidano gli altri spaccacrani…» e «1d6 danni spirituali persistenti».
5. **Peerless Healer**, Guaritore della Comunità. Atteso: «Quando Cura Malattia o Cura Ferite, il guaritore impareggiabile può curare fino a otto bersagli…».
6. **Puppeteer**, Manipolare i Burattini. Atteso: «(Concentrazione, Manipolare, Occulto) Il burattinaio tira fili invisibili… Ogni marionetta si Muove fino a 9 m.»
7. **Ainamuuren**, Rune del Congelamento. Atteso: «… un bonus di stato di +1 ai tiri salvezza contro incantesimi ed effetti malvagi e di necromanzia…».
8. **Krampus (The Horned Miser)**, Avarizia Schiacciante. Atteso: testo italiano, con «Successo: nessun effetto. Fallimento: diventa Nauseato 1.»
9. **Vermin Catcher**, Trappola del Ratto Gigante. Atteso: «… deve effettuare un tiro salvezza base su Riflessi CD 18.»
10. **Larghezza 375**: le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tre tabelle**, che sono già usati nei testi. In particolare, Juggernaut = «titano» (l13 #29-35).
- **Seguito fuori lista, facoltativo:** uniformare «Esibizione» e «Intimidazione» nei testi vecchi a «Intrattenere» e «Intimidire».
