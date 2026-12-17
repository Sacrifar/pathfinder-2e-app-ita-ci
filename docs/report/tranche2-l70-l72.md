# Tranche 2, lotti l70-l72 (Pathfinder Society): testi italiani delle creature

Sessione delegata dal coordinatore, 2026-12-05. Branch `claude/tranche2-l70-l72`, creato da `origin/lavoro/migliorie-6` (a641d342a). PR in bozza verso `lavoro/migliorie-6`: link in fondo.

Ogni lotto l'ha tradotto un subagente sonnet, partendo dallo scheletro e dal brief comune. Il brief era aggiornato con la regola sui PNG titolati e con l'avviso sui nomi d'effetto che coincidono con un talento. Poi ho riletto e corretto io. File toccati:

- `src/data/i18n/creatures-tranche-texts/l70.it.json`, `l71.it.json`, `l72.it.json` (file nuovi; solo il campo `it`);
- `src/data/effectNamesIt.ts`: blocco commentato «Tranche 2, lotti l70-l72», dopo «Watery Form». È lontano dal blocco l61-l63 della #512, che sta dopo «Monarch Wings».

## Esito

| Lotto | Scenari | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Righe di nomi | Orario (2026-12-05) |
|---|---|---|---|---|---|---|---|
| l70 | #4-03…#4-17 | Revna the Brave (5-6) → Aslynn's Eye | 135/135 | 44.804 → 52.153 | OK | 18 | 09:40-09:53 |
| l71 | #4-17, #4-99, #5-01…#5-07 | Aslynn's Sharper Eye → Trapmaster Tok | 127/127 | 44.153 → 51.287 | 3 falsi positivi | 26 | 09:40-09:54 |
| l72 | #5-08…#5-20, #6-00 | Dull Pukwudgie → Averill Quint (5-6) | 143/143 | 44.938 → 50.962 | 3 falsi positivi | 16 | 09:40-09:57 |

I subagenti hanno confrontato con uno script il loro file con lo scheletro: `_nota`, `lotto`, `name`, `creatures` ed `en` sono identici, nello stesso ordine. Nessun testo era già presente in un altro file.

## Correzioni mie dopo la traduzione

**Effetti nuovi in `effectNamesIt.ts`**, tutti con il nome della capacità già nel testo. Senza queste voci il parser lasciava il nome in inglese oppure ne prendeva un pezzo («Pinpoint Weakness» diventava «Puntare»):

| Inglese | Italiano |
|---|---|
| Pinpoint Weakness | Individuare la Debolezza |
| Bloodline Magic (+1 deception) | Magia della Stirpe (+1 Inganno) |
| Barbed Net | Rete Uncinata |
| Bully's Rage | Rabbia del Prepotente |
| Heart Break | Spezzacuori |
| Imperial Blood Magic | Magia del Sangue Imperiale |
| Leader's Command | Comando del Capo |
| Enraging Whistle | Fischio Infuriante |

Nessuno coincide con il nome di un talento, incantesimo o oggetto diverso: `effectNamesIt.test` è verde.

**Dopo la consegna:**

- **Tratto Injury = «Da ferita»** (decisione del coordinatore: GLOSSARIO, tratti degli oggetti, e i chip dei tratti). È corretto in l72 #29, #31 e #89 e nell'unico altro «Ferimento» usato come tratto, in l07 (Alchemical Experiments).
- **Brief comune:** la riga dei tratti di `BRIEF-traduttore.md` (nelle note) è aggiornata.
- **Glossario:** aggiunta la riga «Tranche 2 l70-l72».
- **Revisione #516 (0 alte, 0 medie, 1 bassa), più i dubbi decisi dal coordinatore con la resa consigliata:**
  - B1: terza persona in l71 #63 («del suo turno successivo», «e l'incantatore deve riuscire»);
  - Runt = **Cucciolo** anche nel testo di l70 #73-76;
  - Mark Target = **Marchiare il Bersaglio**, anche in `creatures-bestiary-texts/lotto-2.it.json`;
  - Snapdrake Pollen = **Polline di Drake Schioccante**, anche Palustre, in `lotto-1.it.json` e in l72 #49.

## Falsi positivi lasciati

- **Nome proprio dopo «Successo:»:** l71 #117 e #118 (Omertius); l72 #10 e #12 (Wanikkawi).
- **«Fiala di Gelo (…)»:** l71 #35 e l72 #75.

## Nomi nuovi (proposta consigliata, già nei testi)

### l70

| Inglese | Proposta | Voci |
|---|---|---|
| Ulfen Soldier | soldato ulfen | #2-6 |
| Bugbear Raider / Slasher / Bully | razziatore / squartatore / prepotente bugbear | #7, #39-41 |
| Crumbling Automaton | automa fatiscente | #8, #10 |
| Depleted Roiling Incant | incanto turbinante esaurito | #20 |
| Harpy Forager / Wailer | arpia foraggiatrice / urlatrice | #22-23 |
| Infested Clockwork Heap; Controlled Clockwork Vessel; essence-gatherer | cumulo a orologeria infestato; recipiente a orologeria controllato; raccoglitore di essenza | #25-31 |
| Witch's Eye / Gaze / Talon / Wing | occhio / sguardo / artiglio / ala della strega | #67-70 |
| Combustive Zombie | zombie combustibile | #84-92 |
| Deadeye / Stalker Wight; Wight Captain | wight occhio mortale / wight inseguitore (dai nomi già in uso); capitano wight | #93-115 |
| Aslynn's Eye | occhio di Aslynn (anche in l71) | #130-134 |
| siphoning heartstone; lucid body / dreamscape / mindless coma | pietracuore risucchiante; corpo lucido / paesaggio onirico / coma privo di mente | #124, #128 |
| bloodstone; experiment (tratto) | pietrasangue; esperimento | #58, #63-64 |

Nessun PNG con un nome fatto solo di titoli. «Revna the Brave» compare solo nell'elenco delle creature.

### l71

| Inglese | Proposta | Voci |
|---|---|---|
| Aslynn's Sharper Eye | occhio più acuto di Aslynn | #0-4 |
| Potted Violet Etheroot; stalked bite | radice eterea viola in vaso; morso a stelo | #5-10 |
| (Vicious) Abyssal Bunny Swarm | sciame di coniglietti abissali (feroci) | #11, #66 |
| Abyssal Warhound / purebred / Pack Leader | mastino da guerra abissale / purosangue / capobranco | #13-18 |
| lust demon / worm demon | demone della lussuria / demone verme | #22, #39-40, #65 |
| Ambush Observer / Runner / Scout / Spy | osservatore / corridore / esploratore / spia dell'imboscata | #24-33 |
| Elven Tracker; Fey-Touched Great Wolf; Lemming Rat | segugio elfico; grande lupo toccato dalle fate; ratto lemming | #36-48 |
| Recon Patroller / Scout | pattugliatore / esploratore da ricognizione | #50-54 |
| Baby Brine Shark; Hyacinth Lamprey | cucciolo di squalo di salamoia; lampreda giacinto | #68, #73-74 |
| Experienced / Tough Robber / Robber Novice | rapinatore esperto / robusto / novizio | #69-77 |
| Azarketi Ruffian; Azlanti Cutpurse / Novice Sorcerer / Thief | furfante azarketi; tagliaborse / stregone novizio / ladro azlanti | #79-85 |
| Hoarding Bat; Blazing Skull; Germinated Mandragora | pipistrello accaparratore; teschio ardente; mandragora germinata | #95-103 |
| Orcish Demonologist / Throat Slitter; Tok Loyalist | demonologo / tagliagole orco; lealista di Tok | #119-122 |
| Trapmaster Tok (titolo davanti al nome) | Maestro delle Trappole Tok | #123 |
| 18 impennate della sorgente (wellspring surge, Unstable Feedback) | Energia Scatenata, Espulsione di Energia Vitale, Risucchio di Massa, Trasformazione Mostruosa, Burrasca Improvvisa, Voce Opprimente, Rovescio di Ninnoli, Eruzione Antimagia, Trasmissione Mentale, Stretta Verdeggiante, Sfumatura di Terrore, Che la Banda Suoni, Barriera Ablativa, Bestiole Luminose, Tumulto Emotivo, Acquazzone Improvviso, Impennata d'Incantesimo, Impennata Doppia (nessuna resa esistente nell'app: grep fatto) | #63 |

Restano in originale: Two-Timer (banda), lacedon, kurobozu, brimorak, vermlek.

### l72

| Inglese | Proposta | Voci |
|---|---|---|
| Pact of Glory / Survival / Power / Erasure | Patto di Gloria / di Sopravvivenza / di Potere / di Cancellazione | #10, #12 |
| Tsevel Center (luogo) | Centro Tsevel | #37 |
| mutant cryptid; hound echo; cosmic amoeba | criptide mutante; eco di segugio; ameba cosmica | #46, #111-120 |
| corrosive slime | melma corrosiva | #100-107 |
| locust knight; rotcarver scythe | cavaliere delle locuste; falce intagliamarcio | #130-134 |
| entodemonologist; Deskari fanatic | entodemonologo; fanatico di Deskari | #128-129 |
| Sezelrian warg / cultist; beastmaster cultist | warg / cultista di Sezelrian; cultista domatrice di bestie | #90-98 |
| assassins' guild grenadier / rogue | granatiere / ladro della gilda degli assassini | #75-78 |
| blue-scarf heavy / tough | picchiatore / duro dalla sciarpa blu | #103-106 |
| topiary monster / beast; Ape | mostro topiario / bestia topiaria; Scimmia | #69-72 |

Restano in originale: Conference Z (organizzazione), Dark Tapestry (come nel glossario).

## Pre-Remaster

- **l70:** componenti verbali e di comando (#13); nota sulla Gamemastery Guide (#42), come nei precedenti.
- **l71:** etichette di scuola in #63 rese come `traitLabel.ts`; «Core Rulebook 298» = «Manuale di Gioco 298».
- **l72:**
  - Mage Hand = Mano Telecinetica (#26);
  - inspire courage = Inno Coraggioso (#67);
  - «1st-level electric arc» = «Arco Elettrico di 1° rango»;
  - nota sulla Gamemastery Guide lasciata come nei precedenti (#0, #3).

## Dubbi (facoltativi)

1. **Tratto Injury:** deciso, «Da ferita» (vedi sopra).
2. **Runt, Mark Target, Snapdrake Pollen:** decisi, vedi sopra.
5. **Errori dell'inglese resi alla lettera** (nomi di creature scambiati: l70 #98-115, l71 #27-28, #69/#77, #81/#83) e refusi resi in forma corretta (l70 «Larcuis» = Larcius; l71 #12, #17, #22, #23).

## Comandi

- **`controlla.mjs`:** l70 135/135 OK; l71 127/127; l72 143/143. Restano solo i falsi positivi elencati sopra.
- **`verif-l.cjs` e scansione delle regole del brief** (Requisiti, Conoscenze, Arcana, rango, parole vietate, «Punti Ferita di guarigione», tratti d'allineamento): puliti.
- **Guardie pertinenti** (17 file più `creatureSkillNamesItScan`, `maxForks=2`): 18/18 verdi, 167 test.
- **Orfani:** 2/2 verdi.
- **eslint** su `effectNamesIt.ts`: pulito.
- **`npm run test:guardie`: NON lanciato.** Sul PC gira il controllo completo del coordinatore, che ha chiesto di non lanciare comandi pesanti finché non avvisa.

## Non verificato

- `test:guardie`, suite completa, `tsc -b`, build e audit.
- Nessuna prova nel browser: le frasi sotto sono verificate solo con `includes()` sul file.

## Da ricontrollare nel browser

Per ognuna apri la creatura nel bestiario del GM in italiano, vai alla voce indicata e cerca la frase attesa.

1. **Harpy Forager, Captivating Song** (l70 #21): «ammaliata dal canto dell'arpia».
2. **Elite Smokesight Stalker Wight, Spawn Stalker Wight** (l70 #103): «Generare Wight Inseguitore e non è più Maldestra».
3. **Aslynn, Dream Theft** (l70 #124): «nella sua pietracuore risucchiante».
4. **Aslynn's Sharper Eye, Dream Eating** (l71 #1): «temporaneamente immune a Divorare i Sogni».
5. **Trapmaster Tok, Infused Items** (l71 #123): «Maestro delle Trappole Tok».
6. **Wanikkawi, Demand Pact** (l72 #10): «Patto di Sopravvivenza».
7. **Tisbah, Psi Amps** (l72 #26): «Mano Telecinetica: Tisbah bersaglia».
8. **Asper Hajeri, Elemental Aura** (l72 #135): «resistenza 10 ai danni da freddo e guarigione rapida 20».
9. **Larghezza 375:** le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tre tabelle**, già nei testi con la scelta consigliata (60 righe, comprese le 18 impennate).
- **Il dubbio 1** (Ferimento / Da ferita) tocca il brief comune.
- **Facoltativo:** i dubbi 2-5.

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/516
