# Tranche 2, lotti l49-l51 (avventure): testi italiani delle creature

Sessione delegata dal coordinatore, 2026-12-05. Branch `claude/tranche2-l49-l51`, creato da `origin/lavoro/migliorie-6` (8e2573ec0). PR in bozza verso `lavoro/migliorie-6`: link in fondo.

Ogni lotto l'ha tradotto un subagente sonnet, partendo dallo scheletro e dal brief comune. Il brief era aggiornato con le regole nuove: nome Remaster di `spells.it.json` per gli incantesimi legacy, Conoscenze tra parentesi, Arcana = Arcano. Poi ho riletto e corretto io. File toccati:

- `src/data/i18n/creatures-tranche-texts/l49.it.json`, `l50.it.json`, `l51.it.json` (solo il campo `it`);
- `src/data/effectNamesIt.ts`: blocco commentato «Tranche 2, lotti l49-l51», dopo «Follow The Expert», lontano dai blocchi delle altre PR.

## Esito

| Lotto | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Righe di nomi | Orario (2026-12-05) |
|---|---|---|---|---|---|---|
| l49 | Path Maiden → Zoog Swarm | 123/123 | 44.557 → 49.668 | 1 falso positivo | 19 | 08:43-08:56 |
| l50 | Alyce Quinley → Phytomancer Ghost | 137/137 | 43.432 → 49.365 | 1 falso positivo | 22 | 08:43-08:55 |
| l51 | Primal Warden of Zibik → Blackfingers | 144/144 | 44.150 → 50.005 | OK | 23 | 08:43-08:53 |

Lo scheletro (`name`, `creatures`, `en`, intestazione) è identico in tutti e tre i lotti.

## Correzioni mie dopo la traduzione

- **l51 #112 (Masque Mannequin, Soul Mask):** «prova di Latrocinio» → **prova di Furto**. La guardia `glossarioVietati` vieta «Latrocinio» (revisione #472) e qui falliva; ora è verde.
- **«healing Hit Points»:** «recupera N Punti Ferita» invece di «N Punti Ferita di guarigione», in l49 #57, #95 e #111, l50 #9 e #48, l51 #143. Non è una regola del brief: è una scelta di leggibilità. Nei lotti già consegnati la forma «di guarigione» resta (3 casi in l36 e 3 in l42, 36 in tutto il repo).
- **Effetti nuovi in `effectNamesIt.ts`**, tutti con il nome della capacità già in uso:
  - Devil's Cursed Breath = **Soffio Maledetto del Diavolo**
  - Unsettled Aura = **Aura Inquieta**
  - Graveknight's Curse = **Maledizione del Cavaliere Tombale** (glossario, T10-T12)
  - Absorb Shock = **Assorbire la Scossa**
  - Aggravating Aura = **Aura Esasperante**
  - Scream of Despair = **Urlo di Disperazione**
  - Clinging Smoke = **Fumo Aderente**
  - Emotion Vulnerability = **Vulnerabilità alle Emozioni**

## Merge della base e PNG titolati (dopo la consegna)

- **Merge di `origin/lavoro/migliorie-6`** (672cba07d, PR #495-#506) nel branch della PR: nessun conflitto. Nel glossario restano tutte le righe delle altre tranche; i blocchi di `effectNamesIt.ts` non hanno chiavi doppie.
- **Regola nuova sui PNG titolati.** Il titolo resta in inglese solo se l'app aveva già quel soprannome in inglese, altrimenti le parole comuni si traducono. Prima di cambiarli ho controllato con grep che nessuno di questi titoli fosse già nell'app in inglese:
  - Red Bishop = **il Vescovo Rosso** (l49, 9 punti);
  - Bee-Man = **l'Uomo-Ape** (l50 #33-37);
  - Old Thornbarker = **il Vecchio Scorzaspina** (l50 #132-134);
  - Final Herald = **l'Araldo Finale** e Ashen Man = **l'Uomo di Cenere** (l51 #83-87). «Araldo Finale» era già in uso nei testi delle evocazioni (Skurg). «The Ashen Man» compare solo nelle liste `creatures` in inglese, senza un nome italiano.
- **Restano in originale:** i nomi propri (Jervis Stoot, Vernon Vestha), il clan Bonebleacher, il titolo del manuale Treasure Vault e Gloaming Arbor, che decide il coordinatore dopo la revisione.
- **Glossario:** aggiunta la riga «Tranche 2 l49-l51».

## Falsi positivi lasciati

- l49 #17: «Fiala di Gelo».
- l50 #12: «Successo critico: Emorga», nome proprio.
- `verif-l`: «runa di Colpo Potente» in l49 #47 e l51 #96 (nome della runa).

## Nomi nuovi (proposta consigliata, già nei testi)

### l49

| Inglese | Proposta | Voci |
|---|---|---|
| Path Maiden | fanciulla del sentiero | #0-5 |
| Angry Townsfolk | abitanti inferociti | #21-24 |
| Ascended Disciple / Devil's Disciple | discepolo asceso / discepolo del Diavolo | #25, #45 |
| Clockwork Serpent / Songbird | serpente / uccello canoro a orologeria | #34-38, #70-74 |
| Cobra / Constrictor / Rattlesnake Mode | Modalità Cobra / Costrittore / Serpente a Sonagli | #34-38 |
| coils (Colpo) | spire | #34 |
| False Devil, winged chupacabra | falso diavolo, chupacabra alato | #48 |
| Fiendish Flock | stormo immondo | #49 |
| Fungus Tyrant / spore thrall / sporepod | tiranno fungino / schiavo delle spore / baccello di spore | #50-55 |
| Ghast Cultist | cultista ghast | #57 |
| Giant / Sicklefang Longlegs | opilione gigante / zannafalce | #58-59, #105 |
| Chopper's Isle (luogo) / Shenmen | Isola di Chopper / Shenmen | #70-72, #7 |
| patrono Fervor | Fervore | #78 |
| Zoog Swarm | sciame di zoog | #121-122 |

In originale: mothman, gosreg, grioth, herexen, hodag, coloxus, shisagishin, drider, seugathi.

### l50

| Inglese | Proposta | Voci |
|---|---|---|
| Hateful Hodag / Logger | hodag odioso / taglialegna odioso | #15, #18 |
| (logging) crew | squadra di taglialegna | #4, #6 |
| Lloyd the Leaper | Lloyd il Saltatore | #20 |
| Soothsaying Lore | Conoscenza (Vaticinio) | #12 |
| tracker | rintracciatore | #19 |
| stormdrinker | bevitempeste | #29-32 |
| spark bat | pipistrello scintilla | #39 |
| Twigjack Bramble | rovo di twigjack | #40-43 |
| armored frill (Colpo) | gorgiera corazzata | #55-56 |
| eyelet / Eyelet Swarm | occhietto / sciame di occhietti | #58-61 |
| scrying sensor / station | sensore / stazione di scrutamento | #58-59 |
| glitterspore | spora scintillante | #62-66 |
| quill / thorn / scamp (Colpi) | aculei / spina / scamp | #72-87, #133 |
| caustic touch (Colpo) | tocco caustico | #114 |
| Memory Loss / Subdual | Perdita di Memoria / Sottomissione | #84 |
| (Blighted) Speaker in Spores | portavoce delle spore (appestato) | #101-106 |
| Caustic Wraith | wraith caustico | #112-115 |
| Coiled Conifer / Creeping Cone Swarm | conifera attorcigliata / sciame di pigne striscianti (anche in l51) | #116-121 |
| non-blight bonded | non legate alla piaga | #119 |
| Blistering Labyrinth (luogo) | Labirinto Ustionante di Ayrzul | #131 |

In originale: azhana, cythnophorian, hodag, durnolith, putrifer, pukwudgie, thrailorn, gritblight, woodblessed, ghoran, bugbear, wraith; il clan Bonebleacher.

### l51

| Inglese | Proposta | Voci |
|---|---|---|
| Primal Warden of Zibik / Divine Warden | custode primordiale di Zibik / custode divino | #1-5, #96-97 |
| Rancorous Druids | druidi rancorosi | #6 |
| Reborn Devotee | devoto rinato | #8-11 |
| Redwood Leshy | leshy sequoia | #12-13 |
| Rootridden | posseduto dalle radici | #16-18 |
| Spitting Sawfly | tentredine sputatrice | #27-31 |
| Wildwood Sentry | vedetta (del bosco selvaggio) | #32-36 |
| Isle of Arenway (luogo) | Isola di Arenway | #36 |
| Woodweave Caterpillar | bruco tessilegno | #37-38 |
| stalk / rotten bark / brimstone tendrils (Colpi) | stelo / corteccia marcia / viticci di zolfo | #3, #8-10, #71 |
| Anguish Siktempora | siktempora dell'angoscia | #45-48 |
| Graverobber | tombarolo | #68-69 |
| Hellshadow | ombra infernale | #70-71 |
| Living Nightmare | incubo vivente | #72 |
| gambling devil | diavolo dell'azzardo | #89, #130 |
| Animated Boiler | caldaia animata | #95 |
| Masque Mannequin | manichino in maschera | #113-116 |
| pale stranger | straniero pallido (glossario l07-l09) | #117 |
| Shanty Chanter | cantore marinaro | #128-129 |
| Waxen Effigy | effigie di cera | #134-136 |
| Blackfingers | Dita Nere (come nei lotti bestiario e in «Veleno di Dita Nere») | #140-143 |

In originale: brainchild, gylou, azarpal, furnerico, ockomlire, rezzelki, agadaz, jorogumo, kholo, Treasure Vault (titolo del manuale).

## Pre-Remaster

- **l49:**
  - restore senses = Corpo Sano (#73);
  - restoration = Restaurazione (#95: l'incantesimo è ancora nei dati e non ha un nome Remaster unico);
  - phantom steed = Cavalcatura Meravigliosa (#100);
  - «creatura malvagia» (#94).
- **l50:** «Ammaliamento (emozione, incapacitazione, mentale)» (#84), resa fedele della scuola.
- **l51:** nessuno.

## Dubbi (facoltativi)

1. **Gloaming Arbor** (l50 #44) è un luogo, ma resta in originale perché `equipment.it.json` lo usa già così (amuleto, luce del paradiso). Va deciso se tradurlo ovunque, in un lotto di uniformazione.
2. **Nomi di capacità fuori da questi file:**
   - l49 #51 «Bacio Prosciugamente», probabile refuso nei nomi;
   - l51 Facade, eidolon in originale, accanto a «Manifestare la Facciata».
3. **Blackfingers = Dita Nere:** è una divinità, ma l'app la usa già tradotta.
4. **Errori della fonte** resi in forma corretta:
   - l49 #63;
   - l50 #54, #84, #98, #108, #134;
   - l51 #22 «Ruzadora», #72, #78.

## Comandi

- **`controlla.mjs` l49 / l50 / l51:** 123/123, 137/137, 144/144 (OK). Restano solo i falsi positivi elencati sopra.
- **`verif-l.cjs`** più la scansione delle regole recenti (Requisiti, Conoscenze, Arcana, sanguinamento, rango, parole vietate): puliti.
- **Guardie pertinenti** (17 file, `maxForks=2`): al primo giro 16/17, con `glossarioVietati` rossa su «Latrocinio» (l51 #112). Dopo la correzione `glossarioVietati`, `creatureTextEffettiIt` ed `effectNamesIt` sono verdi.
- **Orfani:** 2/2 verdi.
- **eslint** su `effectNamesIt.ts`: pulito.
- **`npm run test:guardie`:** tutto verde in 454 s, sui tre commit dei lotti (prima ho verificato che non girassero altri vitest o audit).

## Non verificato

- Suite completa, `tsc -b`, build e audit: in CI sulla PR.
- Nessuna prova nel browser: le frasi sotto sono verificate solo con `includes()` sul file.

## Da ricontrollare nel browser

Le frasi sono verificate con `includes()` sul campo `it`. Per ognuna apri la creatura nel bestiario del GM in italiano, vai alla voce indicata e cerca la frase attesa.

1. **Path Maiden, Limited Flight** (l49 #0): «diventando Stordita 1».
2. **Red Bishop, Extract Fear** (l49 #95): «Il Vescovo Rosso recupera 7d8+8 Punti Ferita».
3. **Ripnugget, Graveknight's Curse** (l49 #99): «Effetto: Maledizione del Cavaliere Tombale».
4. **Stormdrinker, Absorb Shock** (l50 #29): «Effetto: Assorbire la Scossa».
5. **Gritblight, Labyrinthine Vision** (l50 #131): «Labirinto Ustionante di Ayrzul».
6. **Masque Mannequin, Soul Mask** (l51 #112): «con una prova di Furto CD 40».
7. **Hellshadow, Clinging Smoke** (l51 #70): «Effetto: Fumo Aderente».
8. **Blackfingers, Stab! Stab! Stab! Stab!** (l51 #143): «Per ogni colpo andato a segno recupera 15 Punti Ferita».
9. **Larghezza 375:** le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tre tabelle:** 64 proposte dei traduttori (l49 19, l50 22, l51 23), già nei testi con la scelta consigliata.
- **Facoltativo:** i dubbi 1-4. L'1 e il 2 riguardano file fuori da questo lotto.

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/509
