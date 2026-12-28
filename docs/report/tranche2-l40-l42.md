# Tranche 2, lotti l40-l42 (avventure): testi italiani delle creature

Sessione delegata dal coordinatore, 2026-12-05. Branch `claude/tranche2-l40-l42`, creato da `origin/lavoro/migliorie-6` (8e2573ec0). PR in bozza verso `lavoro/migliorie-6`: link in fondo.

Ogni lotto l'ha tradotto un subagente sonnet, partendo dallo scheletro (`scheletro.mjs`) e dal brief comune dei traduttori, con le regole recenti:

- sanguinamento secondo l'inglese;
- Requisiti al plurale;
- Fetore;
- niente Esibizione, Intimidazione, «Conoscenza della X»;
- «rango» per gli incantesimi;
- nomi Remaster già nei dati.

Poi ho riletto e corretto io. Ho toccato questi file:

- `src/data/i18n/creatures-tranche-texts/l40.it.json`, `l41.it.json`, `l42.it.json` (solo il campo `it`; `names` resta vuoto);
- `src/data/effectNamesIt.ts`: blocco commentato «Tranche 2, lotti l40-l42», messo dopo «Desperate Swing», lontano dai blocchi delle altre PR.

## Esito

| Lotto | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Righe di nomi | Orario (2026-12-05) |
|---|---|---|---|---|---|---|
| l40 | Wereant Disciple → Summer Hora | 171/171 | 43.939 → 50.621 | 3 falsi positivi + #51 voluto | 18 | 08:17-08:26 |
| l41 | Summer Hora Queen → Swee Pup | 146/146 | 44.579 → 51.453 | OK | 31 | 08:17-08:32 |
| l42 | The Claws of Time → Kapoacinth | 160/160 | 44.532 → 50.775 | 1 falso positivo | 39 | 08:17-08:30 |

Lo scheletro (`name`, `creatures`, `en`, intestazione) è identico in tutti e tre i lotti.

## Correzioni mie dopo la traduzione

- **l40 #51 (Azi, Bloodline Magic):** Drain Life compare nella lista degli incantesimi lanciati, quindi è l'incantesimo: **Risucchio Vitale**, come in `spells.it.json` e nel commento QA n240 di `effectNamesIt.ts`. `controlla.mjs` chiede sempre «Prosciugare la Vita», che però vale per la capacità delle creature: la sua segnalazione qui è voluta.
- **Summer Hora uniforme:** in l40 (#168-170) era «hora estiva», in l41 «hora dell'estate». Ora è ovunque **hora dell'estate**, come «Salvezza dell'Estate».
- **l42 #133:** «componente focus» → **componente di focalizzazione**.
- **Effetti nuovi in `effectNamesIt.ts`:** Nymph Queen's Inspiration = **Ispirazione della Regina delle Ninfe**; Vomit Tar = **Vomitare Catrame**; Despair = **Disperazione**; Runic Resistance = **Resistenza Runica**; Electricity Absorption = **Assorbimento di Elettricità**; Lightning Powered = **Alimentato dal Fulmine**; Chug = **Tracannare**; Manipulate Luck - Drusilla (Good) = **Manipolare la Fortuna - Drusilla (Buona)**; Manipulate Luck (Bad) = **Manipolare la Fortuna (Cattiva)**. Le rese seguono i nomi già in uso o il glossario (l04-l06).

## Falsi positivi lasciati

- **«gigante del gelo»** (Frost Giant, nome in uso) in l40 #135-137; **«Fiala di Gelo»** in l42 #100.
- **l41 #61:** «persistenti dall'ioton» (solo per `verif-l`).

## Nomi nuovi (proposta consigliata, già nei testi)

### l40

| Inglese | Proposta | Voci |
|---|---|---|
| Wereant Disciple / Poisoner / Sentinel | discepolo / avvelenatore / sentinella formica mannara | #1-9 |
| porter / cargo hook | facchino / gancio da carico | #14 |
| Burnbearer | portafiamme | #15-16 |
| (Burning Mammoth) Hunter / Longshield / Reaver / Commando | cacciatore / scudolungo / predone / incursore | #17-24, #115-118 |
| Rime Sludge | melma di brina | #39-41 |
| Bone Warrior | guerriero d'ossa | #55 |
| Beheaded | decapitato | #73 |
| Megaloceros | megacero | #74 |
| Venexus's Chosen / Wyrmling | prescelto / cucciolo di Venexus | #100-109 |
| Arboreal Tar Tree / tar tree spawn | albero di catrame arboreo / progenie dell'albero di catrame | #113-114 |
| Everburning Mammoth | mammut sempre ardente | #125-127 |
| Graylok Ambusher / Artillerist / Gatebreaker | imboscatore / artigliere / sfondaporte Graylok | #128-137 |
| firebomb | bomba incendiaria | #134 |
| Rhino Warrior | guerriero rinoceronte | #165-167 |
| Summer Hora | hora dell'estate | #168-170 |
| good damage (pre-Remaster) | danni del bene | #160 |

In originale: groplit, kadlaka, loblobi, lagofir, necrohusk, roru, god caller e i PNG.

### l41

| Inglese | Proposta | Voci |
|---|---|---|
| Summer / Winter Hora Queen | regina hora dell'estate / dell'inverno | #0-4 |
| Tar Ooze / Tar Zombie | melma di catrame / zombie di catrame | #5-15 |
| Tar Zombie Mammoth / Predator / Snatcher | mammut zombie / zombie predatore / zombie ghermitore di catrame | #10-13 |
| Clockwork Brewer / Fabricator / Handler / Hunter / Disposer / Gunner / Sphinx | birraio / fabbricatore / sorvegliante / cacciatore / smaltitore / tiratore / sfinge a orologeria | #27-44, #100-107 |
| Clockwork Door Warden / Compromised | guardaporta (a orologeria) / guardaporta compromesso | #102-108 |
| Gold Tank Broker | mediatore | #56 |
| Follower of Shumfallow | seguace di Shumfallow | #46-49 |
| Gunmarshal | maresciallo pistolero | #57-58 |
| Powderkeg Punk bombardier / gunner | bombardiere / pistolero (la banda resta in originale) | #66-71 |
| Prairie Drake | drake delle praterie | #72-73 |
| Rust Ooze / Yeast Ooze | melma della ruggine / di lievito | #75-87 |
| Sludgespine Killer | assassino Sludgespine (clan in originale) | #84-85 |
| Brighite Herexen | herexen brighita | #96-97 |
| Chimeric Manticore | manticora chimerica | #98 |
| Mutant Desert Drake / Giant Toad | drake del deserto mutante / rospo gigante mutante | #118-123 |
| Smog Giant | gigante dello smog | #138-139 |
| Spellscar (luogo) / Sky Marauder | Cicatrice Magica / predone dei cieli della Cicatrice Magica | #143 |
| Colpi del fabbricatore | lama a sega circolare, morsa schiacciante, mazza, sparachiodi, scalpello pneumatico, ancora da traino | #35-36 |
| buzz-saw knuckles / bolt launcher / spore pod / lyzerium vials / belly hatch | nocche a sega circolare / lanciaquadrelli / baccello di spore / fiale di lyzerium / portello del ventre | #42-111 |

In originale: scarecophagus, weykoward, daelum, ioton, gnoll.

### l42

| Inglese | Proposta | Voci |
|---|---|---|
| Cradle of Quartz / Axan Wood (luoghi) | Culla di Quarzo / Bosco Axan | #0, #3, #138 |
| Trapjaw Tangle | groviglio di tagliole | #4, #6 |
| mastermind | mente criminale | #7 |
| Clockwork / Glass Buccaneer; Clockwork Puppeteer / Rifler | bucaniere a orologeria / di vetro; burattinaio / fuciliere a orologeria | #16-34, #129 |
| shamblers | barcollanti | #25 |
| Cranium Preserver | conservatore di crani | #26-28 |
| Shock Zombie | zombie elettrico | #29-31 |
| Glass Elephant | elefante di vetro | #35-38 |
| Headless Rustler | ladro di bestiame senza testa | #39-42 |
| Mutant Bat | pipistrello mutante | #48 |
| Pyronite Ooze | melma di pironite | #53-56 |
| Smog Wraith | wraith dello smog | #57-60 |
| noxious hand / ghostly cookware (Colpi) | mano nociva / stoviglie spettrali | #60, #69 |
| Bone Shard Tough | teppista delle schegge d'osso | #66 |
| Chattering Jaws | mascelle battenti | #70-71 |
| Cobblebone Swarm | sciame di ossa di selciato | #72-75 |
| Crooked Coffin Brewer | birraio | #76-77 |
| Dirge Piper | zampognaro funebre | #79-80 |
| Floating Femur | femore fluttuante | #81 |
| Granite Vulture | avvoltoio di granito | #82-87 |
| keening cauldron | calderone lamentoso | #89 |
| Necromunculus | necromuncolo | #93-94 |
| Phalanx of Phalanges | falange di falangi | #105-106 |
| Scrabbling Ribcage | gabbia toracica raspante | #107-108 |
| Skull Fairy | fata dei teschi | #109-112 |
| Zombie Horse / Hound | cavallo / segugio zombie | #115-117 |
| Animated Fireplace | camino animato | #118-120 |
| Aquatic Ooze | melma acquatica | #121 |
| Arboreal Snag | ceppo arboreo | #122-124 |
| Azmakian Effigy | effigie azmakiana | #125-126 |
| Creeping Crone | vecchia strisciante | #130-133 |
| staff of necromancy (greater) | bastone della necromanzia superiore +2 colpo potente | #133 |
| Rust Hag / Grave Hag | megera della ruggine / delle tombe | #134-151 |
| skymetal | metallo celeste | #137 |

In originale: Claws of Time (senza articolo), Graveclaw, Magaambya, i PNG; dullahan, medusa, charghar, huldra, kapoacinth, ghoul, troll.

## Pre-Remaster

- **l40:** «qualsiasi rango» (#151); ray of frost = Morso Gelido (#149); (Invocazione) (#140).
- **l41:**
  - restore senses = Corpo Sano (#2);
  - Tanglefoot Bag (Lesser) = Bombe di Colla (Inferiori) (#79);
  - Everburning Torch = Cristallo Sempreluce (#37, nome Remaster in equipment.it.json);
  - Blight = Corruzione (#0);
  - componente verbale (#85).
- **l42:**
  - dimension door = Trasferire (#3);
  - stoneskin = versione unica di Resilienza della Montagna (#43);
  - Smokestick = Palla di Fumo (Inferiore) (#100);
  - allineamento buono / Malvagio (#12, #49, #132).

## Dubbi dei traduttori (facoltativi)

1. **Nomi delle capacità (`nameIt`, fuori da questi file) con parole vietate:** l40 #131 «Colpitore Terrificante»; «Parata con lo Scudo» (l40 #155).
2. **Nome della capacità che stona con il testo:**
   - l41 #35 «Armi Modulari», ma sono braccia;
   - l42 Smog Wraith, «Progenie dello Spettro di Smog» accanto a «wraith dello smog».
3. **Volumi:** 5 galloni = 19 litri (l41 #27); 100 galloni = 380 litri (l42 #18).
4. **«Quickened 1»** = «Velocizzato 1» come nella fonte (l40 #48, l42 #71).
5. **Errori della fonte**, tradotti in forma corretta: tra gli altri «Summer's Fortune» (l40 #170, l41 #4), parentesi doppie (l41 #12-15), «Necromatic» (l42 #52).
6. **gunner:** «tiratore» per l'automa, «pistolero» per il punk (l41).

## Comandi

- **`controlla.mjs` l40 / l41 / l42:** 171/171, 146/146 (OK), 160/160; restano solo le segnalazioni elencate sopra.
- **`verif-l.cjs`** (scratchpad), più una scansione delle parole vietate, del sanguinamento persistente e di livello/rango sul campo `it`: puliti.
- **Guardie pertinenti** (17 file, `maxForks=2`): 17/17 verdi, 161 test.
- **Orfani** (`vitest.isolated.config.ts`): 2/2 verdi.
- **eslint** su `effectNamesIt.ts`: pulito.
- **`npm run test:guardie`:** tutto verde in 338 s. Prima di lanciarlo ho controllato che non ci fossero vitest o audit in corso.

## Non verificato

- Suite completa, `tsc -b`, build e audit: in CI sulla PR.
- Nessuna prova nel browser: le frasi sono verificate solo con `includes()` sul file.

## Da ricontrollare nel browser

Le frasi sono verificate con `includes()` sul campo `it`. Per ciascuna: la creatura nel bestiario del GM in italiano, la voce indicata, la frase attesa.

1. **Venexus, Breath Weapon** (l40 #94): «soffia una nube di brina che infligge 10d6 danni da freddo in un cono di 12 m».
2. **Azi, Bloodline Magic** (l40 #51): «Legare Non Morti, Risucchio Vitale».
3. **Summer Hora, Summer's Salvation** (l40 #170): «L'hora dell'estate non può usare di nuovo Salvezza dell'Estate».
4. **Tar Zombie Mammoth, Vomit Tar** (l41 #12): «Lo zombie di catrame non può Vomitare Catrame di nuovo per 1d4 round.»
5. **Summer Hora Queen, Inspiration** (l41 #3): «Effetto: Ispirazione della Regina delle Ninfe».
6. **Spellscar Sky Marauder, Runic Resistance** (l41 #141): «Effetto: Resistenza Runica».
7. **Disgorged Zombie, Electricity Absorption** (l42 #29): «Effetto: Assorbimento di Elettricità».
8. **Drusilla, Manipulate Luck** (l42 #140): «Effetto: Manipolare la Fortuna - Drusilla (Buona)».
9. **Pyronite Ooze, Split** (l42 #55): «si divide in due melme di pironite Medie».
10. **Larghezza 375:** le stesse schede senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tre tabelle:** 88 proposte dei traduttori (l40 18, l41 31, l42 39), già nei testi con la scelta consigliata.
- **Facoltativo:** i dubbi 1-6 (l'1 e il 2 sono fuori da questi file).

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/505
