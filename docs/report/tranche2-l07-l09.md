# Tranche 2, lotti l07-l09: testi delle creature

Branch `claude/tranche2-l07-l09`, creato da `origin/lavoro/migliorie-6` dopo l'unione della #490. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/494. Piano e liste: [piano-tranche-2.md](piano-tranche-2.md).

## Esito

- **Testi tradotti:** 391 testi di capacità (117 + 133 + 141) in tre file nuovi:
  - `src/data/i18n/creatures-tranche-texts/l07.it.json`: Book of the Dead;
  - `l08.it.json`: Book of the Dead (coda) e Howl of the Wild;
  - `l09.it.json`: Howl of the Wild (coda) e Rage of Elements.
  - Li hanno tradotti tre subagenti con il brief corretto (Incapacitazione, Polimorfismo, coboldo, terreno difficile maggiore, ordine dei danni persistenti). Io li ho controllati e corretti.
- **Chiavi:** `en`, `name` e `creatures` sono identici allo scheletro byte per byte, refusi dell'inglese compresi (`Squeezing.When`, `an mummy`…).
- **Testi ancora da tradurre:** da 10.424 a 10.033, cioè −391, esattamente i testi di questi lotti.
- **`src/data/effectNamesIt.ts`**: tre voci nuove, come i nomi delle capacità già in uso:
  - Parry Dance = Danza della Parata;
  - Shadow Rapier = Stocco d'Ombra;
  - Paired Spikes = Spuntoni Accoppiati.
  - Senza queste voci il parser prendeva un pezzo del nome («Effetto: Parata», «Effetto: Ombra», «Effetto: Accoppiato»), e la guardia `creatureTextEffettiIt` imponeva quel pezzo nel testo. Lo stesso schema c'era già per Whirlwind Form e Blood Soak.
- **Chunk:** con la nuova base (10 file per chunk, #492) la guardia dei chunk previsti resta verde.

## Nomi nuovi da approvare

Sono già usati nei testi: se uno cambia, si correggono le voci indicate. Le voci sono indicate come lotto #indice, a partire da 0. I nomi comuni delle creature nei testi vanno in minuscolo con l'articolo, come in l01-l03.

### Creature

| Inglese | Proposta | Voci |
|---|---|---|
| Cadaverous Rake | libertino cadaverico (rake = dandy dissoluto) | l07 #2-5 |
| Child of Urgathoa | figlio di Urgathoa | l07 #6-9 |
| Zombie Lord | signore degli zombie | l07 #7, #9; l08 #40-42 |
| Deathless Hierophant (of Urgathoa) | ierofante immortale | l07 #12-13 |
| Faithless Ecclesiarch | ecclesiarca senza fede | l07 #23, #25 |
| Fallen Champion | campione caduto | l07 #26-30 |
| Grappling Spirit | spirito lottatore | l07 #39-43 |
| Horde Lich (servitor) | lich dell'orda (servitore) | l07 #48-52 |
| Ice Mummy | mummia di ghiaccio (come Mummia di Palude) | l07 #55-59 |
| Ichor Slinger | imbonitore di icore | l07 #60-63 |
| Iroran Mummy | mummia iroriana | l07 #64-66 |
| Last Guard | ultima guardia | l07 #71-76 |
| Little Man in the Woods | omino del bosco | l07 #77-79 |
| Mummy Prophet (of Set) | mummia profeta (di Set) | l07 #80, #83 |
| Pale Sovereign | sovrano pallido | l07 #93-97 |
| Pale Stranger | straniero pallido | l07 #98-103 |
| Queen Sluagh | regina sluagh | l07 #112, #115 |
| Sluagh Reaper | mietitore sluagh | l07 #113; l08 #24-25 |
| Goblin Zombie | Zombie Goblin (come Zombie della Peste) | l07 #45 |
| Runecarved Lich | lich runico | l08 #6-10 |
| Shadern Immolator | immolatore shadern | l08 #16 |
| Vetalarana Manipulator | manipolatore vetalarana | l08 #30-34 |
| Alicorn | alicorno (parola italiana corrente) | l08 #43-47 |
| Ascendant Griffon | grifone asceso | l08 #53-57 |
| Barded / Desert Manticore | manticora bardata / manticora del deserto | l08 #58-61, #77-80 |
| Blooming Guardian | guardiano fiorito | l08 #62-66 |
| Chaos Falcon | falco del caos | l08 #67-71 |
| Decapod Dinghy | scialuppa decapode | l08 #72-76 |
| Ghost Ape | scimmia fantasma | l08 #87-89 |
| Greater Chimera | chimera superiore | l08 #90-92 |
| Mirror Wolf | lupo specchio | l08 #103-107 |
| Mist Bear | orso della nebbia | l08 #108-110 |
| Plated Python | pitone corazzato | l08 #128-132 |
| Prismhydra | idra prismatica (dal nome in uso «Teste dell'Idra Prismatica») | l09 #1-4 |
| Rift Chameleon | camaleonte della frattura | l09 #5-8 |
| Royal Basilisk | basilisco reale (da «Veleno del Basilisco Reale») | l09 #9-13 |
| Stargut Hydra | idra stargut (da «Teste d'Idra Stargut») | l09 #29-34 |
| Stony Bat / Stony Goat | pipistrello pietroso / capra pietrosa | l09 #35-43 |
| Sunscale Serpent | serpente squamasole | l09 #45-49 |
| Titanosaur | titanosauro | l09 #52-54 |
| Virtuosic Lyrebird | uccello lira virtuoso | l09 #60-63 |
| Warden of Caverns and Burrows / Forests and Meadows / Oceans and Rivers / Peaks and Skies | Custode delle Caverne e delle Tane / delle Foreste e dei Prati / degli Oceani e dei Fiumi / delle Vette e dei Cieli; nel testo «il custode» | l09 #64-87 |
| Weremoose | alce mannaro | l09 #88-92 |
| Ardande Gardener | giardiniere ardande | l09 #97-98 |
| Brass Bastion | bastione d'ottone | l09 #99-101 |

Restano in originale, minuscoli e con l'articolo: daqqanoenyent, ecorche, excorion, herexen, fluxwraith, gashadokuro, gholdako, jitterbone, obrousian, onryo, polong, sluagh, rumindrol, shotalashu, soniphak, thruneosaurus, tyrafdir, capritellix, faydhaan, ifrit, jaathoom, jabali, jann, kizidhar, shuyookh, jambiya.

### Colpi, opzioni e altri termini

| Inglese | Proposta | Voci |
|---|---|---|
| temporal fracturing ray / time-shifting touch | raggio di frattura temporale / tocco di spostamento temporale | l07 #31, #32 |
| scything blade / bone dart / spectral curve blades | lama falciante / dardo d'osso / lame ricurve spettrali | l07 #8, #70, #74 |
| Scythe Claw Rend | Squarciare con l'Artiglio a Falce | l07 #108 |
| tomb juice | succo di tomba (da «Preparare Succo di Tomba») | l07 #61, #63 |
| XP budget | budget di PE | l07 #9, #45; l08 #41 |
| call to war | chiamata alle armi | l07 #71-72 |
| stone antlers, lignifying hand, bone crest, screech, bolt, branch, ridged tail | palchi di pietra, mano lignificante, cresta ossea, stridio, dardo, ramo, coda crestata | l08 vari |
| Arm Wands / Stored Weapon / Spell Tome | Bacchette nel Braccio / Arma Custodita / Tomo degli Incantesimi | l08 #7 |
| visage | volto (da «Colpo del Volto») | l08 #103, #106 |
| Unfurled / Unfurls | Dispiegato / si Dispiega | l08 #95-98 |
| Swallowed Whole (stato) | Inghiottita Intera | l08 #129 |
| shark (helicoprion) | squalo | l08 #94 |
| Blistering Sun / Choking Fumes / Fiery Beam | Sole Ustionante / Fumi Soffocanti / Raggio Infuocato | l09 #51 |
| Angry / Gregarious / Serene / Sly | Arrabbiato / Socievole / Sereno / Scaltro | l09 #102 |
| eye beam / metal hand / deceptive jaws | raggio oculare / mano di metallo / fauci ingannevoli | l09 #103-105, #56 |
| spittle / leg / antler / hoof / cud | sputo / zampa / palco / zoccolo / bolo | l09 #4, #19, #90-92, #40 |

## Pre-Remaster (resi alla lettera)

- **Allineamento:**
  - tratto Malvagio (l07 #6, #45; l08 #41);
  - «divinità non malvagia» (l07 #67; l08 #0, #13);
  - «indipendentemente dal loro allineamento» (l07 #24, #29).
- **Livello degli incantesimi:** «Danno di 3° livello» (l07 #22); «livello» (l08 #8, #9).
- **Altro:**
  - «componente verbale» (l07 #79);
  - «sabbia carica negativamente» (l07 #82).
- In l09 non ce ne sono.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **l09 #80, Grasp of the Deep:** deciso nella revisione #494. La capacità è l'effetto della creatura (bestiary-effects), non l'incantesimo. In effectNamesIt c'è ora 'Grasp of the Deep' = Presa degli Abissi, e il testo dice «Effetto: Presa degli Abissi». La voce tocca solo questo rimando: effectLibrary non legge bestiary-effects e l'incantesimo non ha uno Spell Effect.
   - Sempre dalla revisione:
     - in animistApparitions.ts l'incantesimo è «Presa delle Profondità», come in spells.it.json, e non più «Presa del Profondo»;
     - «Peste Pallida» con le maiuscole (l07);
     - «se l'oggetto è custodito» (l08 #3).
2. **Testa (l08 #120, l09 #3, #33, #58):**
   - le righe compatte della testa («PF (testa) 35, Ricrescita delle Teste Immunità danni ad area Debolezza taglienti 10») sono tenute a blocchi come l'inglese;
   - «Effetto: Teste dell'Idra» (l08 #119) segue il precedente di t05.
3. **l07 #4, stocco:** «stocco» segue il nameIt «Stocco d'Ombra», mentre l'oggetto Rapier nell'app è «Fioretto».
4. **l07 #95:** l'incantesimo è «Ammaliamento» (nome in uso), mentre il nameIt della capacità è «Aura di Charme».
5. **Rot:** i nameIt sono incoerenti («Incanalare la Putrefazione» e «Marciume Freddo»). Il testo segue il nameIt di ogni voce.
6. **l07 #14:** «4d8 bleed» senza «persistent» è reso come danni persistenti da sanguinamento.
7. **l09 #36, #43:** la penalità di –10 e il bonus di +20 alla Velocità, senza unità, sono resi come –3 m e +6 m.
8. **Downtime:** reso «Intermezzo» (traitLabel). Il vecchio testo della Zuhra Shuyookh usa «Tempo Libero» e «lanciatori secondari» (il glossario dice «incantatori»).
9. **Difetti dell'originale:**
   - il «hunter wight» dentro il Prowler Wight e il Wight Commander è tradotto com'è;
   - in l08 #18 mancano le CD di Fuggire.
10. **Pollici:** sono resi in centimetri (l07 #68).

## Comandi

- `controlla.mjs` sui tre lotti: 117/117, 133/133 e 141/141, tutti OK. Quello di l08 #61 era un falso positivo, risolto con la voce in effectNamesIt.
- Guardie mirate, `maxForks=2`, 18 file e 161 test verdi:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey;
  - nomiDuplicati, glossarioVietati, glossarioControbilanciare;
  - summonTexts e summonTexts.caricamento, summonLocalization;
  - luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt;
  - effectNamesIt, effectNamesIt.residui, effectLibraryChecklist.
- Dopo il cambio di base: creatureChunks e creatureTextEffettiIt verdi.
- Isolati: `bestiaryTexts.orphans` e `summonTexts.orphans` verdi.
- Raccolta dei testi ancora da tradurre: 10.033.
- `npm run test:guardie`: esito nella sezione sotto.

### test:guardie

Tutto verde in 326 s, sulla base `origin/lavoro/migliorie-6` (49f908920) con le modifiche di questo lavoro:
- corsa principale: 68 file, 4.309 test passati e 30 saltati;
- corsa audit: 12 file, 160 test;
- corsa isolati: 1 file, 2 test.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. Se una creatura non è nell'archivio, la stessa voce si vede nel bestiario del GM.

1. **Cadaverous Rake**, Danza della Parata. Atteso: «Il libertino cadaverico effettua un Colpo in mischia, poi fa un Passo…»; il testo finisce con «Effetto: Danza della Parata».
2. **Excorion**, Camminatore delle Vene. Atteso: «…ignora il terreno difficile (ma non il terreno difficile maggiore).»
3. **Obrousian**, Cambiare Forma. Atteso: «(Concentrazione, Divino, Polimorfismo) …porta la sua Velocità a 7,5 m…».
4. **Alicorn**, Attirare la Magia. Atteso: «(Arcano, Concentrazione) Innesco Una creatura entro 9 m dall'alicorno Lancia un Incantesimo…», con «modificatore di controbilanciamento +28».
5. **Plated Python**, Pietrificare la Preda. Atteso: «(Terra, Incapacitazione, Primordiale) …tiro salvezza su Tempra CD 32. Successo critico: la creatura non subisce effetti.»
6. **Hooplamander**, Calpestio Rotolante. Atteso: «Come Calpestare (Grande o più piccola, coda crestata, tiro salvezza base su Riflessi CD 22)…».
7. **Stony Bat**, Pietrificare una Parte del Corpo. Atteso: «Subisce una penalità di stato di –3 m alla sua Velocità», «si riduce a 1,5 m».
8. **Jaathoom Shuyookh**, Cieli Turbolenti. Atteso: «(Aria, Arcano, Aura) 6 m. Venti vorticosi…».
9. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

I nomi delle capacità nelle intestazioni sono quelli già in uso. Sono da guardare solo i testi.

## Decisioni richieste

- **Approvazione dei nomi nuovi** delle due tabelle.
- Grasp of the Deep: deciso nella revisione #494 (dubbio 1).
