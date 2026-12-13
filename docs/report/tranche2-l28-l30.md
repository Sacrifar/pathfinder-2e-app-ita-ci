# Tranche 2, lotti l28-l30: testi delle creature

Branch `claude/tranche2-l28-l30`, creato da `origin/lavoro/migliorie-6` (8e2573ec0). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/501. Piano: [piano-tranche-2.md](piano-tranche-2.md).

## Esito

- **Testi tradotti:** 458 testi di capacità (146 + 145 + 167) in tre file nuovi:
  - `src/data/i18n/creatures-tranche-texts/l28.it.json`: AP #151-153;
  - `l29.it.json`: AP #153-155;
  - `l30.it.json`: AP #155-158.
  - Li hanno tradotti tre subagenti con il brief aggiornato. Il brief contiene le regole nuove: Blocco con lo Scudo, Intrattenere e Intimidire, guardacaccia, squadrone e squadra, copertura minore, PNG, organizzazioni e divinità in originale. Contiene anche la correzione successiva del coordinatore: i **luoghi si traducono** (glossario, riga 11).
  - Dopo quella correzione ho ricontrollato l28 io stesso: Moonstone Hall = Sala della Pietra di Luna. l29 e l30 li hanno ricontrollati i loro traduttori.
- **Chiavi:** `en`, `name` e `creatures` sono identici allo scheletro byte per byte.
- **Testi ancora da tradurre:** 9.189, cioè 10.033 − 386 (l04-l06) − 458. l16-l18 non sono ancora in questa base.
- **`src/data/effectNamesIt.ts`**: una voce nuova, 'Harrowing Misfortune' = Sventura Straziante (Harrow Doll, l29 #22). Senza questa voce il parser prendeva solo «Harrowing» («Effetto: Strazio»), e la guardia `creatureTextEffettiIt` imponeva quel pezzo nel testo.
  - Gli altri effetti (Xulgath Stench, Dire Warning, Sanguine Rain, Guildmaster's Lead, Bloodline Magic…) usano il nameIt: il parser non conosce nessun pezzo di quei nomi, quindi non servono voci.

## Nomi nuovi (proposta consigliata, da approvare)

Le voci sono indicate come lotto #indice, a partire da 0. I nomi comuni delle creature nei testi vanno in minuscolo con l'articolo.

### Luoghi

| Inglese | Proposta | Voci |
|---|---|---|
| Moonstone Hall | Sala della Pietra di Luna | l28 #53, #55 |
| Black Desert | Deserto Nero (come «Bastone del Deserto Nero») | l29 #103 |
| the Catacombs | Catacombe | l30 #149 |

Restano così: Swardlands (dal glossario), Escadar (stessa forma). Restano in originale le organizzazioni (Celestial Menagerie, Raptor Guard, Copper Hand, Skinsaw), i PNG e le divinità.

### Creature

| Inglese | Proposta | Voci |
|---|---|---|
| Bogey / Bugaboo / Bogeyman | spauracchio / uomo nero / babau | l28 #16-23 |
| Xulgath Bilebearer / Spinesnapper / Mage / Bomber | portatore di bile / spezzaschiena / mago / bombardiere xulgath | l28 |
| Headless / Hooklimb / Resin-seep Xulgath | xulgath senza testa / uncinatore xulgath / xulgath trasudaresina | l28 |
| Xulgath Skirmisher / Stoneliege / Gutrager / Hardscale / Herd-Tender / Roughrider | schermagliatore / signore della pietra / furibondo viscerale / scagliadura / mandriano / cavaliere brado xulgath | l29 |
| Xulgath Deepmouth / Thoughtmaw | bocca profonda / divorapensieri (xulgath) | l30 |
| Herecite | erecita (plurale ereciti) | l28 #98-103 |
| Celestial Menagerie Bruiser | picchiatore del Celestial Menagerie | l28 #24-25 |
| Muse Phantom | fantasma musa | l28 #49-51 |
| Iridescent Elephant | elefante iridescente | l28 #38-41 |
| Bitter Truth Bandit | bandito della Verità Amara | l28 #66-68 |
| Darklands Alchemical Golem | golem alchemico delle Terre Oscure | l28 #82 |
| Shoony Hierarch / Militia Member / Tiller | gerarca / membro della milizia / coltivatore shoony | l28 #116-119 |
| Swardlands Delinquent | delinquente delle Swardlands | l28 #126-127 |
| Aukashungi Swarm / Giant Aukashungi | sciame di aukashungi / aukashungi gigante | l29 |
| Faceless Butcher | macellaio senza volto | l29 #13-16 |
| Harrow Doll | bambola dell'Harrow | l29 #20-22 |
| Sodden Sentinel | sentinella fradicia | l29 #40-43 |
| Tallow Ooze | melma di sego | l29 #50-54 |
| War Sauropelta | sauropelta da guerra | l29 #65-66 |
| Wight Cultist | wight cultista | l29 #67 |
| Death Drider | drider della morte | l29 #112-114 |
| Obsidian Golem | golem di ossidiana | l29 #141-144 |
| Urdefhan Dominator / Hunter | dominatore / cacciatore urdefhan | l30 |
| Barking Stag | cervo latrante | l30 #38-40 |
| Convergent Giant Eagle / Soldier | aquila gigante / soldato convergente | l30 #41-51 |
| Elysian Sheep | pecora elisia | l30 #57-58 |
| Saurian Warmonger / Worldwatcher | guerrafondaio / vegliamondo sauriano | l30 #71-77 |
| Siege Shard | scheggia d'assedio | l30 #107-110 |
| Bone Skipper Swarm / Giant Bone Skipper | sciame di saltaossa / saltaossa gigante | l30 |
| Copper Hand Rogue | ladro della Copper Hand | l30 #117-118 |
| Dreadsong Dancer | danzatore del canto del terrore | l30 #119-122 |
| Najra Lizard | lucertola najra | l30 #146-148 |
| Ofalth Zombie | zombie ofalth | l30 #149-153 |
| Skinsaw Murderer / Seamer | assassino / cucitore Skinsaw | l30 #157-161 |

### Colpi, capacità e altri termini

| Inglese | Proposta | Voci |
|---|---|---|
| Large Grin / Befuddlement / Reckless Pride | Gran Ghigno / Frastornamento / Orgoglio Avventato | l28 #44, #110 |
| Tanglefoot Bag (Greater), pre-Remaster | Borsa Impigliante (Superiore) | l28 #133, #135 |
| bag of faces / candle fingers | borsa dei volti / dita-candela | l29 |
| Blightburn crystals | cristalli della piaga ustionante | l29 #101 |
| cleaver / spittle / fling offal (Colpi) | mannaia / sputo / lancio di interiora | l29, l30 #152 |
| scalescript / scalescribed | scritta di squame / incisa con una scritta di squame | l30 #27-28 |
| Convergence Lattice | Reticolo della Convergenza | l30 #47, #51 |
| aeon orb / extinction curse ritual | sfera dell'eone / rituale della maledizione dell'estinzione | l30 #67 |
| mancatcher | acchiappauomini | l30 #72-73 |
| Prove Peace | Dimostrare la Pace | l30 #107, #110 |
| marrow rot | putrefazione del midollo | l30 #113, #137 |
| songblade / Songblade Rend | lama canora / Squarciare con la Lama Canora | l30 #119-122 |
| Challenge of Sky and Heaven / skyward slash | Sfida di Cielo e Paradiso / fendente celeste | l30 #156 |

Restano in originale: cu sith, cat sith, bugul noz, zuipnyrn, Shraen.

## Nomi delle capacità già in uso in conflitto con le regole (fuori da questo lavoro)

Nei testi è applicata la regola; i nomi delle capacità non li ho toccati.
- **l29 #77 e #80:** il nameIt di Aggressive Block è «Parata Aggressiva» e quello di Shield Block «Parata con lo Scudo». La regola è Blocco con lo Scudo, quindi Aggressive Block diventerebbe Blocco Aggressivo.
- **l29 #91:** «Juggernaut Fanatico», mentre il glossario dice Juggernaut = Titano.
- **l29 #121:** «Compattare», ma Compact è un aggettivo, quindi andrebbe «Compatto».
- **l30 #101:** il nameIt è «Bastone-Spada», mentre l'equipaggiamento ha sword cane = bastone a spada.

## Pre-Remaster (resi alla lettera)

- **Allineamento:** tratto Malvagio (l28 #100-103); «divinità malvagia» e allineamento (l28 #99); «creatura caotica o malvagia» (l28 #125); «creatura Buona» (l30 #82).
- **Scuole di magia:** come tratti (l28 #17, #74, #110); necromanzia (l29 #24, #138; l30 #15, #16, #21); ammaliamento (l30 #53).
- **Livello degli incantesimi:** applicata la regola nuova del coordinatore, cioè «rango» per gli incantesimi anche quando l'inglese dice «level».
  - Cambiati: l28 #82 (Frantumare di almeno 4° rango), l29 #101 (prova di controbilanciamento +31; 7° rango), l29 #111 (5° e 8° rango), l30 #1 (illusioni di 8° rango), l30 #64 (allo stesso rango).
  - Restano «livello»: l29 #24 «Dissolvi Magia (livello 15, CD 36)», che è un livello di controbilanciamento pre-Remaster (in ranghi sarebbe 8, ma cambiare il numero non è una traduzione), e l29 #65 «fonte di 14° livello», che non è un incantesimo.
- **remove curse** = Purificare Afflizione (regola del coordinatore, l28 #103).
- **Componenti:** verbali, materiali e somatiche (l28 #100; l30 #28, #104).
- **Nomi:** Tanglefoot Bag (vedi la tabella).

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Bleed senza «persistent»:** in l30 #153 e #160 è reso «danni da sanguinamento», come t06 e lotto-1, mentre l07 #14 e l16 #42 hanno «persistenti». Si può fissare una regola unica.
2. **Intermezzo / Tempo Libero:** Downtime è Intermezzo in questi lotti (l30 #33), mentre i testi vecchi dei vampiri hanno «Tempo Libero».
3. **Refusi dell'inglese**, tradotti secondo il senso: l28 #137; l29 #49, #94, #105, #113, #120, #136; l30 #82, #110, #114, #162.
4. **l30 #11, #12:** reso «il membro della Raptor Guard», perché l'inglese chiama il wight stesso «the Raptor Guard».
5. **l29 #26:** «Strike: claw Rend» è reso «Colpo: Squarciare con gli Artigli».
6. **Etichette e note:**
   - «Prerequisite» = Prerequisiti (l29 #83, #87);
   - la Dev Note è resa «Nota degli sviluppatori» (l28 #113).
7. **Unità:**
   - «10 cubic feet» = 0,3 metri cubi;
   - «1 foot of stone» = 30 cm di pietra (l29 #6, #101).
8. **Falsi positivi di `controlla.mjs` rimasti:**
   - l28 «2 Fiala di Gelo (Superiore)» nelle liste di oggetti (nome approvato);
   - l29 #24 «Successo: Infiacchito 1» (comincia con una condizione).

## Comandi

- `controlla.mjs`: 146/146, 145/145 e 167/167. Restano solo i falsi positivi qui sopra.
- Una scansione mia sui soli testi italiani non trova nessuno di questi: Metamorfosi, Inabilitante, incapacitante, gelo fuori da Fiala di Gelo, «tiro salvezza di», kobold, prova piatta, ft, feet, «bonus di status», danni persistenti con l'aggettivo dopo, Parata con lo Scudo, Esibizione, Intimidazione, Darklands, Inner Sea, Mwangi Expanse, Shackles.
- Guardie mirate, `maxForks=2`, 18 file e 163 test verdi:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey;
  - nomiDuplicati, glossarioVietati, glossarioControbilanciare;
  - summonTexts, summonTexts.caricamento, summonLocalization;
  - luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt;
  - effectNamesIt, effectNamesIt.residui, effectLibraryChecklist.
- Isolati: `bestiaryTexts.orphans` e `summonTexts.orphans` verdi.
- `npm run test:guardie`: esito nella sezione sotto.

### test:guardie

Tutto verde in 566 s, sulla base 8e2573ec0 con i tre lotti:
- corsa principale: 71 file, 4.320 test passati e 30 saltati;
- corsa audit: 12 file, 160 test;
- corsa isolati: 1 file, 2 test.

Le correzioni di rango e di Purificare Afflizione sono arrivate mentre la corsa era in corso. Dopo di esse ho rilanciato `controlla.mjs` sui tre lotti e 6 file di guardie sui testi (creatureTextGuards, creatureTextEffettiIt, creatureTextKey, glossarioVietati, descrizioniInglesiConNomeIt, summonTexts): tutto verde.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. Se una creatura non è nell'archivio, la stessa voce si vede nel bestiario del GM.

1. **Ulthadar**, Legato al Luogo. Atteso: «Ulthadar non può lasciare la Sala della Pietra di Luna.»
2. **Hooklimb Xulgath**, Presa Rapida. Atteso: «L'uncinatore ottiene sempre un successo critico nelle prove per Aggrapparsi a un Bordo.»
3. **Xulgath Bomber**, Oggetti Infusi. Atteso: «Un bombardiere xulgath porta con sé i seguenti oggetti infusi: 2 dosi di bile xulgath concentrata, 2 Fiale di Acido (Moderate)…».
4. **Harrow Doll**, Sventura Straziante. Atteso: «(Maledizione, Sfortuna) Una creatura colpita da una delle carte della bambola dell'Harrow…»; il testo finisce con «Effetto: Sventura Straziante».
5. **Xulgath Hardscale**, Parata Aggressiva. Atteso: «Innesco Lo scagliadura usa la reazione Blocco con lo Scudo…».
6. **Obsidian Golem**, Assimilare la Lava. Atteso: «Un golem di ossidiana che si immerge nella lava o nel magma non ne subisce danni…».
7. **Convergent Giant Eagle**, Legame Interrotto. Atteso: «Finché un'aquila gigante convergente è Confusa, Affascinata o Spaventata…».
8. **Ofalth Zombie**, Sguazzare nei Cadaveri. Atteso: «Lo zombie ofalth ottiene guarigione rapida 2 finché si trova nelle Catacombe…».
9. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi** delle tabelle, con la proposta consigliata.
- **Nomi delle capacità in conflitto** (sezione sopra): correggerli in un giro dedicato, se si vuole.
- **Regola unica per bleed senza «persistent»** (dubbio 1).
