# Tranche 2, lotti l64-l66: testi delle creature

- **Branch:** `claude/tranche2-l64-l66`, creato da `origin/lavoro/migliorie-6` (a641d342a).
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/514
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l64.it.json`, `l65.it.json` e `l66.it.json`, nello stesso formato dei lotti precedenti.
- **File cambiato fuori dai lotti:** `src/data/effectNamesIt.ts`, sei voci (vedi sotto).
- **Come è stato fatto:**
  - Tre subagenti (sonnet), uno per lotto. Avevano il brief comune `tranche-2/BRIEF-traduttore.md`, con le regole recenti (titoli tradotti salvo i soprannomi già in inglese, Harrow maiuscolo, incantesimi legacy col nome Remaster, testi già presenti altrove esclusi), più le precisazioni del giro: luoghi, una creatura un nome, nomi delle abilità.
  - `scheletro.mjs` non ha escluso nessuna voce: nessun testo era già presente in un altro file.
  - Io ho ricontrollato i file con `controlla.mjs`, ho cercato a mano Esibizione/Intimidazione/«Conoscenza della», «persistente» nel sanguinamento e «di N° livello», ho messo gli effetti nella mappa e ho lanciato le guardie.
  - I report completi dei subagenti sono nelle note: `tranche-2/report-l64.md`, `report-l65.md` e `report-l66.md`.

## Esito

| Lotto | Fonte | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|---|---|
| l64 | Avventure: Claws of the Tyrant (62), Beginner Box (39), The Slithering (33), Troubles in Otari (20), +1 | Armored Cave Bears → Radiant Veranallia | 165/165 | 44.454 → 50.466 | OK | 17 |
| l65 | Avventure: Blog (54), Claws of the Tyrant (32), April Fool's Bestiary (11), One-Shot #4 (8), +7 | Raised Cavalry → Nyctessa | 132/132 | 37.559 → 42.678 | OK | 19 |
| l66 | Pathfinder Society: PFS 1-24 (21), 1-22 (18), 1-01 (10), 1-03 (9), +21 | Bijan And Zaynap Ohrlavi → Lesser Bruorsivi Mandragora | 163/163 | 44.781 → 50.989 | OK, salvo 1 falso positivo (#0) | 30 |

- **Testi identici allo scheletro:** ogni subagente ha confrontato il proprio file con lo scheletro dopo aver svuotato i campi `it`. Coincidono `_nota`, `name`, `creatures`, `en` e l'ordine delle voci.
- **Falso positivo di l66 #0:** «gelo» compare dentro il nome approvato «Fiala di Gelo».
- **«di N° livello»:** compare solo per creature («non morto di 2° livello o inferiore», «custode divino di 4° livello»), mai per gli incantesimi, che usano «di N° rango».
- **Abilità:** nei tre lotti non ci sono Esibizione, Intimidazione né «Conoscenza della X». La guardia `creatureSkillNamesItScan` è verde.

### Effetti aggiunti a `EFFECT_NAME_IT_OVERRIDES`

Senza queste voci il parser lasciava il nome inglese. Il testo italiano usa la stessa resa, cioè il nome della capacità.

| Effetto | Resa | Voce |
|---|---|---|
| Hypnotic Stare | Sguardo Ipnotico | l64 #54 (Kurnugian Jackal) |
| Siphon Will | Risucchiare la Volontà | l64 #148 (Moldering Steed) |
| Belief Fortification (Mark) | Fortificazione della Fede (Marchio) | l64 #134 (Garrholdion) |
| Raise Defenses | Alzare le Difese | l65 #17 (Splinter Officer) |
| Cloud of Allergens | Nube di Allergeni | l65 #35 (Dust Bunny Swarm) |
| Technology Control | Controllo della Tecnologia | l66 #128 (Synthetic Khismar) |

- **Death Gasp (l66 #136, «Effetto: Rantolo di Morte"):** la voce è senza mappa. «Rantolo di Morte» è il nome approvato della capacità (lotto-1, l04, l05, l07, l08, l21), ma nella mappa collide con il talento Death Rattle («Rantolo di Morte», feats.it.json). La guardia `effectNamesIt.test.ts` lo vieta, quindi l66 resta come i lotti precedenti, che non hanno la voce nella mappa.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi. Gli indici partono da 0 e sono le posizioni in `entries` del file del lotto.

| # | Inglese | Proposta | Lotto e voci |
|---|---|---|---|
| 1 | Armored Cave Bear | orso delle caverne corazzato | l64 #0-3 |
| 2 | Angazhani Cultist | cultista angazhani | l64 #14 |
| 3 | Aspis Guard / Technician | guardia Aspis / tecnico Aspis | l64 #15-22 |
| 4 | Fuming Sludge | melma fumante | l64 #33-36 |
| 5 | Cursebreaker (golem unico) | Spezzamaledizioni | l64 #28-32 |
| 6 | Archive of the Sun | Archivio del Sole | l64 #32 |
| 7 | Bugbear Marauder | predone bugbear | l64 #44-45 |
| 8 | Kobold Trapmaster | maestro delle trappole coboldo | l64 #47-49, #87 |
| 9 | Kurnugian Jackal | sciacallo kurnugiano | l64 #53-55 |
| 10 | Goblin Igniter | incendiario goblin | l64 #81 |
| 11 | Chained Norn | norna incatenata | l64 #109-113 |
| 12 | belief ray (Colpo) | raggio della fede | l64 #135 |
| 13 | Knight Reclaimant | cavaliere della riconquista | l64 #136-137 |
| 14 | Moldering Steed | destriero putrescente | l64 #145-149 |
| 15 | Ossuary Warden | custode dell'ossario | l64 #161-162 |
| 16 | school spell | incantesimo di scuola | l64 #58 |
| 17 | Forbidden Cravings | Brame Proibite | l64 #154 |
| 18 | Raised Cavalry | cavalleria risorta | l65 #0-5 |
| 19 | Skeletal Rat Swarm | sciame di ratti scheletrici | l65 #13-14 |
| 20 | Splinter Officer | ufficiale delle schegge | l65 #15-19 |
| 21 | Undead Murder | stormo non morto | l65 #27-28 |
| 22 | Zombie Bear / Zombie Desecrator / Goblin Zombie | orso zombie / zombie profanatore / zombie goblin | l65 #29-31, #67-68 |
| 23 | Soulbound Guardian | guardiano vincolato all'anima | l65 #32-34 |
| 24 | Dust Bunny Swarm | sciame di batuffoli di polvere | l65 #35-37 |
| 25 | Wordsmith | fabbro delle parole | l65 #38-40 |
| 26 | Divine Warden of Brigh | custode divino di Brigh | l65 #41-46 |
| 27 | Ogre Hurler | ogre lanciatore | l65 #79 |
| 28 | Whispering Way Medusa | medusa della Via Sussurrante | l65 #94-96 |
| 29 | Boggard Guard / Kelorbeyan Guard | guardia boggard / la guardia dei Kelorbeyan («la guardia») | l65 #112-113, #125-126 |
| 30 | soul strike / analysis paralysis | colpo dell'anima / paralisi da analisi | l65 #100, #111 |
| 31 | CRACK! / SMASH! | CRAC! / SBAM! | l65 #39 |
| 32 | Infernal (lingua) | Infernale | l65 #117 |
| 33 | Scholarly Journal | Diario Erudito | l65 #77-78 |
| 34 | Crowd Agitator / Crowd Leader | agitatore della folla / capo della folla | l66 #5, #6 |
| 35 | Fleshforge Dreg / Prototype | scarto forgiacarne / prototipo forgiacarne | l66 #7-10 |
| 36 | Shadow Wisp / shadow tendril (Colpo) | fuoco fatuo d'ombra / tentacolo d'ombra | l66 #11-14 |
| 37 | Barbed Bloodseeker / Young Bloodseeker Swarm | cercasangue uncinato / sciame di cercasangue giovani | l66 #15, #19 |
| 38 | Zombie Riding Horse / Warhorse | cavallo da sella zombie / cavallo da guerra zombie | l66 #23-28 |
| 39 | Giant Osprey | falco pescatore gigante | l66 #29 |
| 40 | Halfling Druid | druido halfling | l66 #31 |
| 41 | Vicious Vulpine | volpe feroce | l66 #39 |
| 42 | Rebel Brute | bruto ribelle | l66 #46 |
| 43 | Guard Captain / Vigilant Guard | capitano delle guardie / guardia vigile | l66 #45, #47-49 |
| 44 | Sea Devil Invader | invasore diavolo marino | l66 #56 |
| 45 | Kobold Dragon Spellweaver | tessitore di incantesimi draconico coboldo | l66 #57 |
| 46 | Hungry Blade Apprentice / Recruit | apprendista / recluta Hungry Blade | l66 #59-60 |
| 47 | The Ascendant | l'Asceso | l66 #61-64 |
| 48 | Leshy Crafter / Abyssal shard | artigiano leshy / frammento abissale | l66 #66-71 |
| 49 | Mirrored Lelzeshin | Lelzeshin Riflesso | l66 #78 |
| 50 | Thorned Monarch | Monarca delle Spine | l66 #79 |
| 51 | Voidworm Ouroboros | verme del vuoto uroboro | l66 #91 |
| 52 | Blue Streak Ambusher / sniper rifle | imboscatore Blue Streak / fucile da cecchino | l66 #111-115 |
| 53 | Synthetic Khismar / storm-fist (Colpo) | Khismar Sintetico / pugno della tempesta | l66 #124-131 |
| 54 | Zombie Minihulk | zombie minicolosso | l66 #139-140 |
| 55 | (Awakened) Ball Python | pitone reale | l66 #141-142 |
| 56 | Kayajima Guardian Dogu / energized fist (Colpo) | dogu guardiano / guardiano di Kayajima / pugno energizzato | l66 #150-154 |
| 57 | Wind Malevolent / vacuum sickle (Colpo) | malevolo del vento / falce del vuoto d'aria | l66 #155-156 |

**Restano in originale** (nomi propri, specie, organizzazioni e bande): ahvothian, scalliwing, engerra, garrholdion, mirmicette, Kibwe, Aspis, Lady Siccale; stelemora, tallusian, ailuran, nonsequitaur, psstpsstmitl, weredigo, wendigo, hoodigo, Pwnco; Hungry Blade, Blue Streak, Kayajima, Kelorbeyan (cognome di una nobile).

## Correzioni dopo la revisione di #514

- **B1:** Kelorbeyan è il cognome di una nobile, non un luogo. Kelorbeyan Guard = «la guardia dei Kelorbeyan», poi «la guardia» (l65 #125-126).
- **Facoltativi:**
  - Desert Wind, il cavallo = «Vento del Deserto» (l66 #20);
  - Little Zura = «Piccola Zura» (l66 #102);
  - la nave Unsinkable = «l'Inaffondabile» (l66 #82);
  - l65 #41: «come focus» → «come strumento di focalizzazione».
- **Decisioni del coordinatore:**
  - Hungry Blade e Blue Streak restano in originale;
  - «divinità non malvagia» resta;
  - «Conoscenza Scheletrica» resta, perché è un nome proprio;
  - Death Gasp resta senza voce in `effectNamesIt.ts`.
- **Glossario:** aggiunta la riga «Tranche 2 l64-l66».

## Una creatura, un nome

- **l64:** #101 xulgath boss → capo xulgath (la creatura è Xulgath Leader); #55 the Kurnugian → lo sciacallo kurnugiano.
- **l65:** #8 Bheldis → Bhedlis (refuso); #7, #10 the graveknight → Seldeg; #47 ailurian → ailuran; #116 the boggard warrior → Zungur; #112-113 the boggard → la guardia; #130 the Nyctessa's → di Nyctessa; #62 the Brass Dragon → il drago d'ottone.
- **l66:** #26 riding horse → cavallo da guerra zombie; #38 skeleton mage → mago scheletrico; #39 the fox → la volpe feroce; #43 the brute → Chops; #44 the rogue → il ribelle; #46 elite rebel brute → bruto ribelle; #57 dragon mage → tessitore di incantesimi draconico; #59-60 tolto il residuo «prisoner»; #78 Mirror → Lelzeshin Riflesso; #92 the dandasuka → Nevashi. Lasciati: #8-#9, testo condiviso fra Dreg e Prototype che dice «prototype».

## Pre-Remaster e incantesimi legacy

- l64 #28 «antimagia da golem» e #58 «incantesimo di scuola»: resi alla lettera.
- l65 #97 «effetto di ammaliamento», alla lettera.
- l65 #98: greater disrupting rune → «runa vitalizzante superiore», il nome Remaster dell'oggetto. Il nome della capacità in uso resta «Colpi Disgreganti».
- l65 #10 e #75: «Marvelous Mount (rank 10)» → 10° rango; «effects of up to 5th level» → «fino al 5° rango».
- l66 #75: produce flame → Accensione; l66 #109: true strike → Colpo Sicuro; l66 #134: sanctified ground → Terreno Consacrato.
- l66 #134: «non-evil deity» → «divinità non malvagia», resa alla lettera. Con il Remaster sarebbe «non empia».

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Nomi di capacità già in uso che non rispettano le regole** (fuori lotto, da uniformare): l64 #75 e #86 «Parata con lo Scudo», dove la regola vuole Blocco con lo Scudo; l64 #28 «Vulnerabile a Pietra in Carne», mentre l'incantesimo è «Da Pietra a Carne»; l65 #60 «Performance Versatile»; l65 #88 «Soffio del Kobold»; l66 #1 «Occhialoni dell'Alchimista», mentre l'oggetto in uso è «Occhiali dell'Alchimista».
2. **l64 #157 «Conoscenza Scheletrica»:** è il nome della capacità (Skeletal Lore) ed è già approvato in un testo esistente. Con la regola «Conoscenza (X)» diventerebbe «Conoscenza (Scheletri)», da cambiare insieme al nome della capacità.
3. **Kelorbeyan** (l65 #125-126): risolto con la revisione, è un cognome (sopra).
4. **PNG indicati con un nome comune** («il vampiro» per Lady Siccale, «il ghoul» per Omelia, «il drago» per Zikritrax): seguono l'inglese.
5. **Testo mancante nell'inglese, aggiunto:** l65 #57 «Rabbrividire di Duhgik», l65 #87 «Riconfigurazione Preventiva».
6. **Seconda persona tenuta** (residui di testo da talento): l64 #59; l65 #63, #82, #98.
7. **Stranezze dell'inglese rese a senso:** l64 #22 «precision precision», #103 «one-haded», #153 formula non risolta; l66 #118 testo sporco («2nddiviner's sight»), reso «2° rango Vista del Divinatore (Manuale di Gioco 406)».

## Comandi

- `controlla.mjs l64 / l65 / l66`: 165/165, 132/132 e 163/163, tutti OK salvo il falso positivo di l66 #0.
- Guardie mirate, `npx vitest --run --poolOptions.forks.maxForks=2` su creatureSkillNamesItScan, creatureTextEffettiIt, creatureTextGuards, creatureChunks, creatureTextKey, creatureTextsFl, nomiDuplicati, glossarioVietati, effectNamesIt, effectNamesIt.residui, luoghiGolarion e summonLocalization: 12 file verdi.
  - Al primo giro `effectNamesIt.test.ts` era rosso per Death Gasp (vedi sopra). Ho tolto quella voce e la guardia è tornata verde.
- `npx vitest --run -c vitest.isolated.config.ts summonTexts.orphans bestiaryTexts.orphans`: 2 file verdi.

## Non verificato

- `npm run test:guardie`: non lanciato, perché il coordinatore ha chiesto di non farlo durante il suo controllo completo.
- Suite completa, `tsc -b`, build e audit: girano nella CI.

## Da ricontrollare nel browser

Percorso: GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda.

1. **Armored Cave Bears**, Broken Armor. Atteso: «Quando un orso delle caverne corazzato viene ridotto alla metà dei suoi Punti Ferita o meno, o viene colpito con un colpo critico da un'arma…».
2. **Cursebreaker**, Vulnerable to Stone to Flesh. Atteso: «Un incantesimo Da Pietra a Carne annulla l'antimagia da golem di Spezzamaledizioni…».
3. **Kurnugian Jackal**, Hypnotic Stare. Il testo finisce con «Effetto: Sguardo Ipnotico». In Inflict Pain il testo dice «…colpito dalla capacità Sguardo Ipnotico dello sciacallo kurnugiano…».
4. **Moldering Steed**, Siphon Will. Il testo finisce con «Effetto: Risucchiare la Volontà».
5. **Ossuary Warden**, Breach. Atteso: «Il custode dell'ossario Salta ed effettua un Colpo in qualsiasi punto del suo movimento.»
6. **Splinter Officer**, Splintersense. Atteso: «(Divino, Mentale) L'ufficiale delle schegge conosce la direzione e la distanza di tutti i non morti…». Raise Defenses finisce con «Effetto: Alzare le Difese».
7. **Wordsmith**, Word Warp. Atteso: «(Uditivo, Occulto) Innesco Il fabbro delle parole è bersaglio di un effetto linguistico…».
8. **Whispering Way Medusa**, Petrifying Gaze. Atteso: «(Arcano, Aura, Visivo) 9 m. Quando una creatura termina il suo turno nell'aura, deve effettuare un tiro salvezza su Tempra CD 27…».
9. **Greater Shadow Wisp**, Light Weakness. Atteso: «Un oggetto che emette luce magica (come quella dell'incantesimo Luce) infligge danni aggiuntivi al fuoco fatuo d'ombra.»
10. **The Ascendant (3-4)**, Covetous Flames. Atteso: «Qualsiasi arma impugnata dall'Asceso ottiene gli effetti di una runa Infuocata finché la impugna.»
11. **Synthetic Khismar (5-6)**, Technology Control. Il testo finisce con «Effetto: Controllo della Tecnologia».
12. **Iloise (5-6)**, Consecration Vulnerability. Atteso: «In un luogo di culto dedicato a una divinità non malvagia o su un terreno sacro, come un'area benedetta da Terreno Consacrato, Iloise è Rallentata 1.» Death Gasp finisce con «Effetto: Rantolo di Morte».
13. **Controprova in inglese:** con l'app in inglese, Kurnugian Jackal → Hypnotic Stare resta tutto in inglese, compreso «Effect: Hypnotic Stare».

## Decisioni richieste

- Approvazione dei 57 nomi della tabella, oppure le correzioni (le voci da cambiare sono indicate).
- l66 #134: tenere «divinità non malvagia», alla lettera, o scrivere «non empia».
- Kelorbeyan: risolto con la revisione di #514.
