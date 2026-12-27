# Tranche 2, lotti l37-l39: testi delle creature

Branch `claude/tranche2-l37-l39`, creato da `origin/lavoro/migliorie-6` (8e2573ec0). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/504. Piano: [piano-tranche-2.md](piano-tranche-2.md).

## Esito

- **Testi tradotti:** 483 testi di capacità (197 + 144 + 142) in tre file nuovi:
  - `src/data/i18n/creatures-tranche-texts/l37.it.json`;
  - `l38.it.json`: AP #171-173;
  - `l39.it.json`: AP #173-174.
  - Li hanno tradotti tre subagenti con il brief comune. Il brief contiene già le regole di #501: bleed come l'inglese, Requisiti al plurale, rango per gli incantesimi, Purificare Afflizione, Fetore. Le tre regole nuove del coordinatore sono state aggiunte al brief e girate al traduttore di l37 mentre lavorava:
    - Prerequisiti / Requisiti;
    - Gauntlight = Luce del Guanto, bag of holding = Borsa Capiente;
    - PNG con un nome fatto solo di titoli, che resta in originale.
  - Le ho poi verificate sui tre file. Non ci sono Prerequisiti, Gauntlight o bag of holding. King of Biting Ants e Red Queen restano in originale ovunque: l38 #139-143, l39 #45, #52, #96, #97. In l39 la Red Queen l'ho riportata io in originale, perché il traduttore l'aveva resa «Regina Rossa».
- **Correzione mia:** in l39 #88, #122, #125, #130, #133, #138, «bonus di status» → «bonus di stato» (glossario, riga 42).
- **Chiavi:** `en`, `name` e `creatures` sono identici allo scheletro.
- **Testi ancora da tradurre:** 9.164, cioè 10.033 − 386 (l04-l06) − 483. l16-l18 e l28-l30 non sono ancora in questa base.
- **`src/data/effectNamesIt.ts`:** nessuna voce nuova. I nomi di effetto dei tre lotti sono:
  - Blade Barrage, Unluck Aura, Curse of the Baneful Venom, Filth Wave;
  - Aura of Growth, Battle Cry, Void Shroud, Swarming Bites;
  - Vulnerable to Curved Space, Deny Fate, Interpose.

  Per nessuno di questi la guardia `creatureTextEffettiIt` impone un pezzo del nome, quindi il testo usa il nome intero.

## Nomi nuovi (proposta consigliata, da approvare)

Le voci sono indicate come lotto #indice, a partire da 0. I nomi comuni delle creature nei testi vanno in minuscolo con l'articolo.

### Creature

| Inglese | Proposta | Voci |
|---|---|---|
| anadi fateweaver | tessitore del fato anadi | l37 #23 |
| gremlin lice | pidocchi gremlin | l37 #26 |
| Bramble Champion Construct | campione di rovi | l37 #28 |
| Giant Silverfish / Silverfish Swarm | pesciolino d'argento gigante / sciame di pesciolini d'argento | l37 #29, #30, #43, #44 |
| Great Grodair | grande grodair | l37 #70-72 |
| Grippli Jinxer / Skirmisher | iettatore / schermagliatore grippli | l37 #73-79 |
| I'iko Dragon | drago i'iko | l37 #80-83 |
| Serpentfolk Venom Caller | evocatore di veleno | l37 #120 |
| burglar | scassinatore (già in creatures-bestiary-texts/lotto-2) | l37 #122 |
| Abendego Brute / Jailer / Priest | bruto / carceriere / sacerdote di Abendego | l37 #126-131 |
| Bog Mummy Amalgamation | amalgama di mummie di palude | l37 #148, #150 |
| Boggard Hunter | cacciatore boggard | l37 #151-154 |
| Cyclops Bully | prepotente ciclope (come prepotente spriggan) | l37 #155, #156 |
| Norgorberite Spy | spia norgorberita | l37 #178-181 |
| Riding Frog | rana da cavalcatura | l37 #186 |
| Screaming Sulfur | zolfo urlante | l37 #187-190 |
| Terwa Chosen / Prodigy / Star Reader | prescelto / prodigio / lettore di stelle terwa | l38 #0-7 |
| Avatar of Walkena | avatar di Walkena | l38 #15-19 |
| arboreal nature-speaker | portavoce della natura arboreo | l38 #32 |
| Drenchdead | morto fradicio | l38 #39-42 |
| Gold Defender (Garrison) | difensore d'oro / guarnigione di difensori d'oro | l38 #45-55 |
| Grave Karina | karina sepolcrale | l38 #56-61 |
| Jackal Guard | Guardia Sciacallo (vedi i dubbi) | l38 #62-64 |
| Reborn Sun Hunter / Mage / Warrior | cacciatore / mago / guerriero del sole rinato | l38 #73-80 |
| Soul Swarm / Sun Warrior Brigade | sciame di anime / brigata di guerrieri del sole | l38 #81-87 |
| Sunburst Corpse | cadavere solare | l38 #88-93 |
| Ancient Rivener | rivener antico | l38 #99-100 |
| Contemplative Meditant / Mentor | contemplativo meditante / mentore | l38 #101-104 |
| Crimson Acolyte | accolito cremisi | l38 #107-111 |
| Formian Mageslayer / Queen | formian ammazzamaghi / regina formian | l38 #118-126 |
| Gluttonworm / Iobane Magus | verme ghiottone / magus iobane | l38 |
| Ravager of Tindalos | devastatore di Tindalos | l39 #2-6 |
| Shobhad Sniper | cecchino shobhad | l39 #7-8 |
| Thasteron Khefak | khefak di thasteron | l39 #18 |
| Alate Ant / Apocalypse Ant Swarm | formica alata / sciame di formiche dell'apocalisse | l39 #27-34 |
| Aspect of Hunger / Immortality / Insects | Aspetto della Fame / dell'Immortalità / degli Insetti (vedi i dubbi) | l39 #35-57 |
| Cataclysm Beetle / Ironclad Annihilator Beetle | scarabeo del cataclisma / scarabeo annientatore corazzato | l39 #58-59, #77-80 |
| Chromatic Ooze | melma cromatica | l39 #60-64 |
| Clockwork Clock Tower | torre dell'orologio a orologeria | l39 #65-68 |
| Hivebound Arboreal | arboreo dell'alveare | l39 #74-76 |
| Lignified Adamantine Golem | golem di adamantio lignificato | l39 #81-86 |
| Red Commander Ant / Red Guard Ant | formica rossa comandante / guardiana | l39 #87-95 |
| Thorn Guardian | guardiano di spine | l39 #116-120 |

Restano in originale:
- creature senza resa: binji, gnagrif, scrit, spellskein, mpeshi, gbahali, golgopo, ssumzili, karumzek, pugwampi, myceloid, grodair, kanabo, ba'aupa mdoudu, nemhaith, kilia mwibo, khefak, ikeshti;
- PNG: Stone Ghost, Old Thrasher, Froglegs, Grouloop, King of Biting Ants, Red Queen;
- la nave Solar Jian II.

### Luoghi, Colpi, capacità e altri termini

| Inglese | Proposta | Voci |
|---|---|---|
| Glass Lighthouse (luogo) | Faro di Vetro | l37 #2 |
| elephant hawk moth | sfinge dell'epilobio (nome comune della falena) | l37 #0 |
| Certain-Kill (tratto) | Uccisione Certa | l37 #3 |
| force cage | Gabbia di Forza | l37 #3 |
| hair / braid (Colpi) | Colpo di capelli / di treccia | l37 #2, #3 |
| endless storm | tempesta infinita | l37 #130, #145 |
| Curse of the Baneful Venom (effetto) | Maledizione del Veleno Funesto | l37 #75 |
| mental blast (Colpo) / sunfire | esplosione mentale / fuoco solare | l38 #36, #18 |
| thousand wounds / hive link / overburdened | «mille ferite» / legame dell'alveare / oberato | l38 |
| conflux spell | incantesimo del confluire | l38 |
| tendril / body / hand (Colpi) | Colpo di viticcio / di corpo / di mano | l38 |
| Aura of Growth / Void Shroud (effetti) | Aura di Crescita / Sudario del Vuoto | l38 #31, #114 |
| Warder-Chief | Capo Custode (vedi i dubbi) | l39 #0-1 |
| Vesicant Egg | Uovo Vescicante | l39 #121-141 |
| astrological evaluator | valutatore astrologico | l39 #134 |
| shadow whip / thunderclap / bonds of thunder | frusta d'ombra / rombo di tuono / legami di tuono | l39 #102, #105 |
| Vulnerable to Curved Space / Deny Fate (effetti) | Vulnerabile a Spazio Curvo / Negare il Fato | l39 #4, #111 |

Rese già in uso riprese: acchiappauomini, Forchetta del Combattente, Forgia della Creazione, Lago Terwa, squamagranito, Conoscenza (Pilotaggio), Conoscenza (Predizione del Futuro), Conoscenza (Navigazione), involucro di ravener (dal glossario; nomi.mjs dice «Guscio di Ravener»).

## Pre-Remaster (resi alla lettera)

- **Allineamento:** il tratto Evil diventa «Malvagio» come in `traitLabel.ts` (l37 #140); il precedente del bestiario dice «Male».
- **Scuole e incantesimi:**
  - ammaliamento (l39 #31);
  - Teletrasporto Interplanare (l39 #5);
  - Disgiunzione, Miracolo, Desiderio (l39 #83, #114).
- **Altro:**
  - tanglefoot bag = Bomba di Colla (Moderata), il nome Remaster già in uso (l37 #61);
  - Negative Healing tolto (l39 #47);
  - «gnolls» resta gnoll come nell'inglese (l37 #37).

## Dubbi (da decidere solo se si vuole)

1. **Titoli resi in italiano:** tre casi non li ho riportati in originale, perché non sono nomi fatti solo di titoli. Se il coordinatore li considera tali, si riportano in originale con un replace.
   - «Capo Custode Mpondo» (Warder-Chief Mpondo, l39 #0-1): un grado seguito dal nome proprio.
   - «la Guardia Sciacallo» (Jackal Guard, l38 #62-64): un ruolo, non un nome.
   - «l'Aspetto della Fame / dell'Immortalità / degli Insetti» (l39 #35-57): nomi descrittivi di creature.
2. **Ray of Frost** (l37 #183): deciso dal coordinatore nella revisione. Diventa «Morso Gelido», il nome Remaster (Frostbite, `spells.it.json`), con la regola generale: un incantesimo legacy rinominato nel Remaster prende il nome Remaster.
   - Gli altri incantesimi legacy dei tre lotti non hanno un nome Remaster diverso in `spells.it.json`: Presa Folgorante, Teletrasporto Interplanare, Disgiunzione.
   - «acid splash damage» in l39 #123-140 sono danni da schizzo, non l'incantesimo.
3. **Nome di capacità in conflitto** (fuori da questo lavoro): l38 #47, il nameIt dice «Trasporto Telecinetico», ma l'incantesimo è «Trazione Telecinetica».
4. **Refusi e frasi rotte dell'inglese**, tradotti secondo il senso:
   - l37 #81, #84, #109, #124;
   - l37 #131, #151, #195 (doppio «precision damage»);
   - l38 #114 («spell DC-4»);
   - l39 alopolo, Haibam/Haibram, #74, #75.
5. **Rese da confermare:**
   - «Action 1 minute» è reso «Azione 1 minuto» (l37 #29, #43); forse andrebbe «Attività».
   - Temperature mite / intensa / estrema (l37 #196): «mite» non ha precedenti.
   - «Stunned 1» è riferito a Takatorra (l37 #7).
6. **Articoli:** il mpeshi, lo gnagrif, lo ssumzili, lo iettatore.

Falsi positivi di `controlla.mjs` rimasti:
- l37 #12 «Successo critico: Tino» (nome proprio);
- l38 #44 «Successo critico: Gambulami» (PNG);
- l39 #37 Metamorfosi Maledetta (incantesimo).

## Comandi

- `controlla.mjs`: 197/197, 144/144 e 142/142. Restano solo i falsi positivi qui sopra.
- Una scansione mia sui soli testi italiani non trova nessuno di questi, a parte i casi già spiegati:
  - Inabilitante, incapacitante, «tiro salvezza di» seguito da un tiro salvezza;
  - kobold, prova piatta, ft, feet, «bonus di status» (dopo la correzione);
  - danni persistenti con l'aggettivo dopo;
  - Parata con lo Scudo, Esibizione, Intimidazione;
  - Darklands, Inner Sea, Mwangi Expanse, Shackles;
  - Prerequisito, Requisito.
- Guardie mirate, `maxForks=2`, 18 file e 163 test verdi:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey;
  - nomiDuplicati, glossarioVietati, glossarioControbilanciare;
  - summonTexts, summonTexts.caricamento, summonLocalization;
  - luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt;
  - effectNamesIt, effectNamesIt.residui, effectLibraryChecklist.
- Isolati: `bestiaryTexts.orphans` e `summonTexts.orphans` verdi.
- Raccolta: 9.164 testi da tradurre.
- `npm run test:guardie`: esito nella sezione sotto.

### test:guardie

Tutto verde in circa 247 s, sulla base 8e2573ec0 con i tre lotti e la correzione di «bonus di stato»:
- corsa principale: 71 file, 4.320 test passati e 30 saltati;
- corsa audit: 12 file, 160 test;
- corsa isolati: 1 file, 2 test.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. Se una creatura non è nell'archivio, la stessa voce si vede nel bestiario del GM.

1. **Takatorra (Daitengu Form)** (Blade Barrage). Atteso: «Takatorra scatena una raffica di attacchi. Takatorra effettua cinque Colpi in mischia…». Il testo finisce con «Effetto: Sbarramento di Lame».
2. **Grippli Jinxer** (Curse of Baneful Venom). Atteso: «(Occulto) Lo iettatore intensifica magicamente le tossine nei suoi nemici…».
3. **Abendego Brute** (Brute Strength). Atteso: «I bruti di Abendego infliggono 2d8 danni aggiuntivi con i tridenti…».
4. **Onyiji** (Spellstrike). Atteso: «Lancia Accensione, Morso Gelido o Presa Folgorante…».
5. **King of Biting Ants** (Squirming Embrace). Atteso: «Il King of Biting Ants si Muove fino a una creatura…» (titolo in originale).
6. **Red Queen** (Lead by Example). Atteso: «(Visivo) Frequenza una volta al giorno Effetto La Red Queen effettua un Colpo…».
7. **Unshadowed Anchor Root** (Vesicated Shadow). Atteso: «L'ombra di Anchor Root è stata corrotta dal potere dell'Uovo Vescicante… Ottiene un bonus di stato di +4…».
8. **Aspect of Hunger** (Inexorable). Atteso: «L'Aspetto della Fame si riprende dalle condizioni Paralizzato, Rallentato e Stordito…».
9. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

Tra parentesi c'è il nome inglese della capacità; l'app mostra il nameIt già presente. Quello che conta è il testo.

## Decisioni

- Decise nella revisione (nessuna richiesta aperta):
  - nomi approvati;
  - i tre titoli restano tradotti;
  - Morso Gelido.
- Correzioni della revisione:
  - l37 #81 «Conoscenza (Navigazione)» e l38 #101 «Conoscenza (Dimensione del Tempo)», per la guardia della #500;
  - l38 #119 «modificatore di Arcano»;
  - l37 #183 «Morso Gelido».
