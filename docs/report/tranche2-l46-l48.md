# Tranche 2, lotti l46-l48: testi delle creature

Branch `claude/tranche2-l46-l48`, creato da `origin/lavoro/migliorie-6` (8e2573ec0). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/507. Piano: [piano-tranche-2.md](piano-tranche-2.md).

## Esito

- **Testi tradotti:** 395 testi di capacità (123 + 154 + 118) in tre file nuovi:
  - `src/data/i18n/creatures-tranche-texts/l46.it.json`: AP #191-192;
  - `l47.it.json`: AP #192-196;
  - `l48.it.json`: AP #196-199.
- **Traduttori:** tre subagenti, con il brief comune. Mentre lavoravano hanno ricevuto le regole nuove della revisione #504:
  - un incantesimo legacy rinominato nel Remaster prende il nome Remaster di `spells.it.json`;
  - Conoscenze con l'argomento fra parentesi;
  - Arcana = Arcano.

  Applicazioni:
  - l46 Summon Servants (#117): Unseen Servant = Servitore Fantasmatico;
  - l47 #73: baleful polymorph = Metamorfosi Maledetta;
  - l48 #69: Flame Strike = Immolazione Divina;
  - l48 #116: remove curse = Purificare Afflizione;
  - Conoscenze: Conoscenza (Economia Domestica), Conoscenza (Nani), Conoscenza (Guerra), Conoscenza (Willowshore);
  - Arcano: l46 #5, l48 #9.
- **Voce tolta da l47, Personality Cage del Soulbound Mauler.** Lo stesso testo inglese è già in `creatures-bestiary-texts/lotto-1.it.json` (#238), lasciato vuoto apposta: parla di allineamento, decisione in `docs/report/lotto-c-bestiario.md`. La chiave doppia faceva diventare rossa `bestiaryTexts.orphans`. Ho rispettato la decisione e tolto la voce da l47, che ora ha 154 voci contro le 155 dello scheletro.
  - Ora `scheletro.mjs` (nelle note della tranche) esclude i testi che hanno già una voce, anche vuota, in un altro file `creatures-*-texts`; la regola è anche nel brief comune.
  - Le voci Personality Fragments di l33, l43 e l65 sono testi diversi da quelli già tradotti (lotto-2, x04), quindi non sono chiavi doppie.
- **Correzione mia:** l48 Thatchling's Curse, «il piccolo di paglia» → «il thatchling». La creatura resta in originale come nei testi già tradotti (lotto-1, lotto-2, l47) e come nel nome «Creare Progenie Thatchling». Il nome della capacità resta «Maledizione del Piccolo di Paglia».
- **Chiavi:** `en`, `name` e `creatures` sono identici allo scheletro, salvo la voce tolta.
- **Testi ancora da tradurre:** 9.252, cioè 10.033 − 386 (l04-l06) − 395. l16-l18, l28-l30 e l37-l39 non sono ancora in questa base. Personality Cage resta contata, perché è inglese voluto.
- **`src/data/effectNamesIt.ts`:** nessuna voce nuova. La guardia `creatureTextEffettiIt` non impone pezzi di nome per gli effetti dei tre lotti, cioè:
  - Manipulate Luck (Good/Bad), Lost Red Cap, Impersonated Ability, Near-Death Experience Healing;
  - Despair, Twin Parry, Surgical Rend, Harrow Burst;
  - Chemical Fertilizer, Drink Emotions, Blood Soak, Psychic Daze, Howl of Vengeful Fury;
  - Flammable, Snack, Pilgrim's Ward.

## Nomi nuovi (proposta consigliata, da approvare)

Le voci sono indicate come lotto #indice da 0, oppure con il nome della capacità. I nomi comuni delle creature nei testi vanno in minuscolo con l'articolo.

### Creature

| Inglese | Proposta | Voci |
|---|---|---|
| Quoppopak Mummy | mummia quoppopak | l46 Ignite Oil |
| Nornhound | segugio delle norne | l46 Sense Fate … Time Bound |
| Wrath Riot | tumulto dell'ira (throng = la massa) | l46 Demonic Tide, Troop Movement |
| Svaryr Commander / Soldier | comandante / soldato di Svarýr (grafia dell'inglese del testo) | l46 Claimer of the Heroic Dead … Instant Repair |
| Alchemist Ivy | edera alchemica | l47 #7-8 |
| Ancestral Echo | eco ancestrale | l47 #15 |
| Corrupted Blade Spirit | spirito della lama corrotto | l47 #18, #33 |
| Hyphae Tyrant | tiranno delle ife | l47 #28-32 |
| Sporeborn Myceloid | myceloid nato dalle spore | l47 #39-43 |
| pyre ferret | furetto del rogo | l47 #44 |
| Unfeeling Empath | empatico insensibile | l47 #46-50 |
| Xulgath Ravening | orda famelica di xulgath | l47 #51 |
| Crimson Worm Statue | statua del verme cremisi | l47 #64-66 |
| Glacial Worm / Gray Worm | verme glaciale / verme grigio | l47 #70-78 |
| Hagegraf Royal Guard | guardia reale di Hagegraf | l47 #79-82 |
| Hryngar Forgepriest / King's Agent | sacerdote della forgia / agente del re hryngar | l47 #84-88 |
| Redcap Cavalry | cavalleria di berretti rossi | l47 #91-95 |
| Slime Puppeteer | burattinaio di melma | l47 #96-99 |
| Ulat-Kini Initiate / Mindreaver | iniziato / razziatore di menti ulat-kini | l47 #100-101 |
| Hryngar Assassin / Battlepriest / Skull Collector; executioner | assassino / sacerdote da battaglia / collezionista di teschi hryngar; boia | l47 #110-121 |
| Hryngar Breccia Squad | squadra breccia hryngar | l47 #114-118 |
| Toilforged Sentinel / soul furnace | sentinella forgiata nella fatica / fornace dell'anima | l47 #133-138 |
| Red-Hooded Thatchling | thatchling dal cappuccio rosso | l47 #139-141 |
| Granny Hu | Nonna Hu (titolo + nome proprio) | l47 #142-145 |
| Noppera-bo Grunt / Trickster / Occultist | sgherro / imbroglione / occultista noppera-bo | l47 #146-150 |
| Phantom Boar / Raven | cinghiale / corvo fantasma | l47 #151-153 |
| Phantom Wolf | lupo fantasma (nel testo «il fantasma») | l48 #0-1 |
| Old Matsuki | il Vecchio Matsuki (titolo + nome proprio) | l48 #6-11 |
| Stone Spider | ragno di pietra | l48 #12-17 |
| Heart-Eating Vulture | avvoltoio mangiacuori | l48 #39 |
| Exorcist | esorcista | l48 #65-66 |
| Shimmerthief | ladro di bagliori (come «Furto del Bagliore») | l48 #82-87 |
| Shrine Maiden | fanciulla del santuario | l48 #88-89 |
| False Governor / Governor Heh Shan-Bao | falso governatore / Governatore Heh Shan-Bao | l48 #105-107 |

### Luoghi, Colpi, capacità e altri termini

| Inglese | Proposta | Voci |
|---|---|---|
| Den (del Prince of Wolves) / Harrowing Room / Sonnorae's Library | Tana / Sala dell'Harrowing / Biblioteca di Sonnorae | l46 Rejuvenation, Shift Reality |
| Kugaptee's Grave / Tan Sugi monastery | Tomba di Kugaptee / monastero di Tan Sugi | l48 #60 |
| Harrow Suit | Seme dell'Harrow | l46 Harrowkin Suit |
| The Keeper (carta Harrow) | la Custode (decisione dopo la revisione) | l46 #112-115 |
| animated manacles / temporal blast / intestine (Colpi) | manette animate / esplosione temporale / intestino | l46 |
| choir of screams / crystalline shadow stele / phantasmal geckos | coro di urla / stele d'ombra cristallina / gechi fantasmatici | l46 |
| Manipulate Luck (Good/Bad) (effetti) | Manipolare la Fortuna (Buona/Cattiva) | l46 #93 |
| Squirm / shattering chant | Dimenarsi / canto frantumante | l47 #20, #26 |
| enraged home / paint / spore pod / stinger / wing (Colpi) | casa infuriata / vernice / baccello di spore / pungiglione / ala | l47 |
| Household Lore | Conoscenza (Economia Domestica) | l47 #9 |
| jade cat talisman | talismano Gatto di Giada | l47 #105 |
| hair lash (Colpo) / bone club | frusta di capelli / clava d'osso | l48 #35, #47 |
| transmigrated | trasmigrato | l48 #65, #76 |
| Infected Silver | Argento Infetto | l48 #103 |
| Impersonated Ability: Armored / Shield Carrier / Weapon Perk / Commander / Elemental Attack | Capacità Impersonata: Corazzato / Portatore di Scudo / Vantaggio dell'Arma / Comandante / Attacco Elementale | l48 #77-78 |
| Near-Death Experience Healing (effetto) | Guarigione dell'Esperienza di Premorte | l48 #57 |

Titoli tradotti, come ha deciso il coordinatore dopo la revisione:
- il Principe dei Lupi (in breve «il Principe»), l46 #20-27;
- il Principe delle Ombre, l46 #28-29;
- l'Oratrice di Svaryr (in breve «l'Oratrice»), l46 #92-93;
- la Custode, l46 #112-115.

Svaryr resta in originale.

Restano in originale anche:
- i PNG: Raven, Lady Shimmersnip, Four-Tooth;
- i luoghi o nomi già in originale nei dati: Stoneriver, Narseigus, Kaivirris, Willowshore;
- l'organizzazione Blacknoon;
- le divinità Torag e Droskar;
- i nomi giapponesi e coreani: shinigami, bakeneko, dalgyal gwishin…;
- myceloid, thatchling, i fulu.

Rese riprese:
- le carte Harrow con i nomi dell'equipaggiamento;
- Boneyard = Ossario;
- mindscape = paesaggio mentale;
- Scudo Robusto (Inferiore);
- minion = tirapiedi;
- incantesimi qi.

## Pre-Remaster (resi alla lettera)

- **Allineamento:**
  - l46 «creatura buona», «incantesimo buono», «dell'allineamento appropriato»;
  - l47 #94 «divinità buona», #130 «malvagia».
- **Altro:**
  - scuola di magia / divinazioni (l46, l48 #110);
  - punteggio di caratteristica e componente verbale (l46);
  - energy damage (l48 #68).
- **Rango per gli incantesimi:**
  - l46: Soul Spells, Drain Soul Cage, The Sea's Revenge;
  - l47: #79, #124;
  - l48: #69, «rango di controbilanciamento» in #102 e #105.
- **Legacy senza nome Remaster diverso:** Mirror Image = Immagine Speculare, Death Knell = Rintocco di Morte (l48).

## Dubbi (da decidere solo se si vuole)

1. **Nomi di capacità in conflitto** (fuori da questo lavoro):
   - l46 Defensive Suit: il nameIt è «Armatura Difensiva», lotto-2 usa «Seme Difensivo»;
   - Phantasmal Minion: un testo di equipaggiamento dice ancora «Servitore Invisibile».
2. **Titoli** (deciso): si traducono, come nella tabella sopra.
3. **Refusi e frasi rotte dell'inglese**, tradotti secondo il senso:
   - l46 Rush of Shadows, Paralyzing Touch;
   - l47 #145 («As success»), #29, #40;
   - l48 #53 («Soul Scream»), #42 (idja/ijda), #105 (akashti).
4. **Rese da confermare:**
   - l46 Lunar Burst: frost = «brina»;
   - l46 Twist Fate «colpo normale»;
   - l47 #24 «–5» = «–1,5 m»;
   - l48 nindoru / nindorus;
   - l48 Ingombro «leggero» / «non superiore a 2».

Falsi positivi di `controlla.mjs` rimasti:
- l47 #73, #77, #123 Metamorfosi Maledetta;
- l48 #111 «Successo critico: Heh Shan-Bao».

## Comandi

- `controlla.mjs`:
  - l46: 123/123, OK;
  - l47: 154 voci per la voce tolta, con i soli falsi positivi;
  - l48: 118/118, con il solo falso positivo.
- Una scansione mia sui soli testi italiani non trova nessuno dei termini vietati:
  - Inabilitante, incapacitante, gelo, kobold, prova piatta, ft, feet, «di status»;
  - Parata con lo Scudo, Esibizione, Intimidazione;
  - Darklands, Inner Sea, Mwangi Expanse, Shackles;
  - Prerequisito/Requisito, «Conoscenza della…», Arcana;
  - nomi legacy di incantesimi rinominati, Gauntlight.

  I danni persistenti seguono la regola del brief («N danni persistenti da fuoco»).
- Guardie mirate, `maxForks=2`, 18 file e 163 test verdi:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey;
  - nomiDuplicati, glossarioVietati, glossarioControbilanciare;
  - summonTexts, summonTexts.caricamento, summonLocalization;
  - luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt;
  - effectNamesIt, effectNamesIt.residui, effectLibraryChecklist.
- Isolati: `bestiaryTexts.orphans` e `summonTexts.orphans` verdi, dopo aver tolto Personality Cage.
- `npm run test:guardie`: esito nella sezione sotto. L'ho lanciato dopo aver controllato che sul PC non girassero vitest, Playwright, audit, build o tsc.

### test:guardie

Tutto verde in circa 435 s, sulla base 8e2573ec0 con i tre lotti e le correzioni:
- corsa principale: 71 file, 4.320 test passati e 30 saltati;
- corsa audit: 12 file, 160 test;
- corsa isolati: 1 file, 2 test.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. Se una creatura non è nell'archivio, la stessa voce si vede nel bestiario del GM. Tra parentesi c'è il nome inglese della capacità; l'app mostra il nameIt già presente. Quello che conta è il testo.

1. **Speaker of Svaryr** (Manipulate Luck). Atteso: «(Maledizione, Primordiale) Frequenza una volta al giorno Effetto La huldra tocca un'altra creatura per manipolarne la fortuna…».
2. **The Queen Mother** (Summon Servants). Atteso: «(Occulto) Frequenza una volta al giorno Effetto La Regina Madre richiama decine dei suoi servitori…». Più avanti nel testo c'è «Servitore Fantasmatico».
3. **Mogaran** (Crystal Implant). Atteso: «(Divino, Mentale) Il cristallo a forma di testa di lupo impiantato nella fronte di Mogaran…».
4. **Alchemist Ivy** (Chemical Fertilizer). Atteso: «(Alchemico, Guarigione) Innesco Una creatura entro 3 m dall'edera alchemica Attiva un oggetto…».
5. **Redcap Cavalry** (Red Cap). Atteso: «(Primordiale) Il cappello di lana di un berretto rosso è tinto con il sangue delle sue vittime…».
6. **Heh Shan-Bao** (Scroll Esoterica). Atteso: «Ogni mattina Heh Shan-Bao crea una serie di nove pergamene temporanee…». Più avanti nel testo c'è «Immolazione Divina».
7. **Imprecasia** (Devour Curse). Atteso: «(Primordiale) L'imprecasia lancia Purificare Afflizione contro una maledizione…».
8. **Noppera-Bo Impersonator (Martial)** (Impersonated Abilities). Atteso: «L'impersonatore noppera-bo ottiene una delle seguenti capacità a tua scelta…».
9. **Soulbound Mauler** (Personality Cage). Atteso: testo in inglese, voluto.
10. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

## Decisioni richieste

- Titoli tradotti (la Custode, il Principe dei Lupi, il Principe delle Ombre, l'Oratrice di Svaryr): decisione del coordinatore dopo la revisione, nessuna richiesta aperta.
- Nomi approvati dal coordinatore il 2026-12-05 (riga «Tranche 2 l46-l48» del glossario).
