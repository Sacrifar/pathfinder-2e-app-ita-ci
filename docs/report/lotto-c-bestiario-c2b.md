# Lotto C2b: bestiario del GM, regole per famiglie e soglia ≥3

**Termini nuovi approvati dall'utente 2026-11-21** (comunicato dal coordinatore); le famiglie principali sono nel glossario, sezione «Bestiario del GM».

Seguito di [lotto-c-bestiario.md](lotto-c-bestiario.md). Stesso branch `claude/adoring-allen-dfe313`, mai push.

## Esito
Fatto. (1) Regole per famiglie in `src/utils/bestiaryFamilies.ts`, agganciate a `actionTextFamilyIt` / `abilityNameIt` (summonLocalization.ts): valgono anche per gli evocati. (2) Estrazione a soglia 3: **627 nomi** e **545 testi** tradotti in più (lotti del bestiario ora 858 testi, 1092 nomi).

## Copertura (script `count-bestiary-abilities.mjs`: 29 858 capacità, 6121 creature)
| | inizio C2 | dopo C2 | dopo C2b |
|---|---|---|---|
| nomi di capacità in italiano | 52,1 % (15 560) | 64,8 % (19 351) | **72,4 %** (21 617) |
| creature con TUTTI i nomi tradotti | 22,3 % (1368) | 31,7 % (1943) | **41,4 %** (2534) |
| occorrenze di testi già in italiano | 6 117 | 9 189 | **12 046** |
| nomi distinti da tradurre | 8 139 | 7 676 | 6 966 |
| testi distinti da tradurre | 16 271 | 15 958 | 14 670 |

## Regole per famiglie (un test ciascuna, `bestiaryFamilies.test.ts`)
Soggetto inglese («The zebub») → «la creatura» (come Pack Attack); se il testo non rientra esattamente nello schema, resta inglese.
- Attacco Furtivo (extra/additional, «Strikes deal», senza articolo), Smoke Vision, Attacco a sorpresa (primo round), Balzo (Pounce), Consumare la Carne.
- Aure/emanazioni con tiro salvezza («(Aura, Olfactory) 30 feet fortitude save DC 33 Stench», Frightful Presence anche con «90 feet.»), tiro salvezza da solo (Buck), Calpestare (taglia + parte del corpo), Inghiottire Intero (taglia, danni, Rottura) e Inghiottire Rapido, Frenesia Draconica («two claw Strikes and one jaws Strike in any order»), testo = nome con tratti («(Aura, Magical) Telepathy»).
- Febbre del ghoul e del ghast (afflizione a sei stadi, schema esatto).
- Nomi: Colpo Reattivo / Attacco di Opportunità «(X Only)» e «(Special)»; Anatomia Proteiforme N; «+N a Iniziativa / Percezione / Intuire le Intenzioni / abilità»; Resilienza Mitica (Tempra/Riflessi/Volontà), Abilità Mitica (abilità); Telepatia N feet; «+N di stato ai tiri salvezza su Volontà/… contro paura, effetti di morte, effetti mentali…»; rigenerazione: aggiunti ai «breaker» perforante, contundente, tagliente, legale, vetro, armi vorpal (`creatures-summon-abilities.json`).
- Tolte da `creatures-summon-texts/lotto-1|3` due voci di `names` (Attack of Opportunity (Tail Only), Reactive Strike (Stinger Only)) ora rese a regola (il test dice che `names` riempie solo i buchi).
- Orfane: i test `summonTexts.orphans` e `bestiaryTexts.orphans` ora accettano una voce di lotto anche se il suo testo oggi è coperto da una regola (`allKeys`).

## Cosa resta
Sotto 3 occorrenze: ~7 000 nomi e ~14 700 testi distinti (code di 1-2 occorrenze). Famiglie ancora senza regola: Stench lungo, Breath Weapon in due modi, Paralysis (ghoul/ghast), Drain Life/Drink Blood, Change Shape, Troop Movement, Golem Antimagic, Inexorable March, veleni con stadi (servirebbe un parser di stadi e condizioni), Coiling Frenzy, Fast Healing (cond.). Prossimo passo: soglia 2 (circa 2 400 nomi e 2 950 testi, ~820 k caratteri: costoso) oppure regole per le famiglie sopra.

## Termini nuovi da approvare (scelti dai traduttori; la revisione del coordinatore del C2 vale ancora)
- Schemi: «-were» = «Mannaro/a» (formica, topo, tigre, lupo mannaro, come Pipistrello Mannaro); Drain X = «Prosciugare X»; Feed on = «Nutrirsi di»; X Vulnerability = «Vulnerabilità a/al X»; Vulnerable to X = «Vulnerabile a X»; Aura of = «Aura di»; Greater = «Superiore» (glossario; «Maggiore» = Major); Empathy = «Empatia con i/le …»; Cleave/Swing = «Fendente»; Fan the Flames…; Corpse Scent = «Odore di Cadavere»; Breathsense = «Percezione del Respiro».
- Rese libere o incerte: Sguardo Ruba-Morte (Death-Stealing Gaze), Grumo (Clot), Panico dei Fagioli (Bean Panic), Terrore Dittero (Dipteric Dread), Esalazione (Fume), Scorticare (Flay), Tagliare i Garretti (Hamstring), Immunità del Messaggero (Messenger's Amnesty), Camminainferno (Hellstrider), Strappacuori (Heart Ripper), Burattinaio Necromantico, Berretto Rosso (Red Cap), Megera del Mare (Sea Hag), Parlatore dei Corvi (Ravenspeaker), Flagello dei Saggi (Sagebane), Accecato dalla Neve / Cecità da Neve (Snowblind), Maledizione del Piccolo di Paglia (Thatchling's Curse), Magari Tu Volessi (Wish You Would), Sorsata (Swig), Pianti del Miserabile, Fendente (Swipe), Strappo al Dente (Tooth Tug), Corruzione Ferina, Sensi Preclusi (Barred Senses), Cacciare la Preda (Hunt Prey), Spostamento Planare (Plane Shift), Possedere Animale, Bile di Drago, Trappola Afferrante/Stordente/d'Allarme, Lancio Accelerato (Quickened Casting), Banchetto del Ghiottone, Conoscenza (Malavita).
- Soffi citati nei testi di Draconic Momentum: Soffio di Valanga, di Bufera, di Cogitazione, Nidoroso, Risucchia-Anime, Schiacciante, di Fumo, dello Sciame Azzurro, del Fuoco Infernale, Idraulico, Ornamentale, Esplosione Piroclastica, Sparo a Dispersione.
- Creature rese con un nome comune mio: rissoso (ruffian), tirapiedi (minion), ricettatore (fence), mente criminale (mastermind), scassinatore (burglar), capobanda (gang leader), tartaruga drago, sciame di ciottoli, madre dell'alveare, mummia di palude, vampiro stratega, megera verde, zombie colosso, servo vampiro, naga spirituale, rakshasa raja. Restano in originale tra gli altri: wight, ghoul, ghast, harrowkin, soulrider, kaiju, quickling, redcap, shemhazian, levaloch, nemhaith, erinys.
- Lasciati in inglese (allineamento nel testo): «Personality Cage» e «Personality Fragments» (come da revisione).

## Comandi
`npx tsc -b` pulito; `bestiaryFamilies.test.ts`, `summonLocalization.test.ts`, `summonTexts.test.ts` (38 verdi); suite isolata `bestiaryTexts.orphans` + `summonTexts.orphans` verdi; `check:delegato --base origin/main --audit` (vedi sotto).

## Da ricontrollare nel browser
GM → Archivio creature (italiano): un Ghoul (Febbre, Consumare la Carne, Paralisi inglese), un Drago adulto (Frenesia Draconica, Presenza Spaventosa con CD e metri), un Cultista con Attacco Furtivo; verificare che i dadi nei testi tradotti restino cliccabili e l'avviso in fondo all'elenco.
