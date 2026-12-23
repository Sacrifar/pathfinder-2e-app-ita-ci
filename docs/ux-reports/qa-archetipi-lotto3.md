# QA browser archetipi — LOTTO 3/3

Data: 2026-11-08. Branch `integrazione/fix-classi` (HEAD dc4234f2 + modifiche E2 non committate). Dev server Vite su porta **5197** (la 5193 era già occupata dal dev server di un altro worktree, `audit-oracle`), un solo Chromium (Playwright, 1366x768, lingua IT). SOLO REPORT: nessuna modifica al codice, nessun commit.

## Lotto
Ultimo terzo di `ls docs/audit/overrides/archetype-*.json` in ordine alfabetico: indici 169-253 (254 file), **85 archetipi**, da `runelord` a `zombie` (elenco nella tabella sotto). Tutti e 85 sono stati eseguiti; nessun archetipo non verificato (vedi però "Limiti").

## Metodo (e cosa NON è stato fatto a mano)
Per ogni archetipo, script Playwright (scratchpad `qa3`):
1. Personaggio **Mago** (Umano, caratteristiche 14) a livello = max(2, livello più alto dei talenti dell'archetipo, max 20). Dedizione a livello 2 + tutti i talenti dell'override aggiunti passando dai moduli reali dell'app dentro il browser (stesso percorso della matrice di test: `parseFeatChoices` + `calculateDedicationAdditionalChoices` + `parseGrantedItems` + `applyFeatSelection`, prima opzione valida per ogni scelta), poi salvato in `localStorage` `pf2e-characters`. **I modali del builder NON sono stati cliccati a mano**: la selezione dei talenti è simulata via codice.
2. Apertura reale della scheda `/sheet/:id` in IT; lettura del testo della scheda + 6 tab (Talenti, Azioni, Difesa, Incantesimi, Dettagli, Risorse); controlli: chiavi grezze (`modulo.chiave`, `{item|…}`, `undefined`, `NaN`), nomi EN dei talenti, errori console, tutti i talenti visibili nel tab Talenti.
3. Builder-mode: livello scritto a 1 → ricaricata la scheda (carica/migra/ricalcola davvero) → talenti e scelte identici → livello riportato al massimo → ricaricata → identici.
4. Rimozione Dedizione: Mago con 2 talenti di classe + 1 generale prima della Dedizione, poi Dedizione + talenti archetipo, `removeDedicationAndArchetypeFeats` (la funzione usata da CharacterSheetPage); controllo che i talenti non archetipo restino, quelli dell'archetipo spariscano e che abilità/sensi/velocità/resistenze/lingue tornino allo stato iniziale.
5. Effetti attesi dal JSON Foundry: confronto automatico delle regole incondizionate Sense / BaseSpeed / Resistance con sensi/velocità/resistenze derivati (dati + testo scheda). Abilità, lingue, competenze e incantesimi/focus **non** riverificati nel browser: sono coperti dalla matrice vitest (`archetype-testmatrix`, 2185/2185 talenti senza finding); qui è stato controllato solo che nulla produca errori/NaN e che i testi siano in IT.

## Esito sintetico
- 85/85 archetipi eseguiti. **Nessun errore console** su scheda + 6 tab (una prima passata di `time-mage` ne aveva 4: il dev server era caduto durante la run; rieseguito dopo il riavvio: 0 errori).
- **Builder-mode OK** per tutti e 85: livello 1 e ritorno al massimo senza perdere né modificare talenti/scelte.
- Tutti i nomi di talento sono localizzati (`nameIt` mostrato per ogni talento); nessuna chiave i18n grezza del tipo `modulo.chiave`.
- Effetti Sense/Velocità/Resistenza incondizionati: applicati (es. Scout 35 ft, Swashbuckler 30 ft senza Panache, Undersea Privateer nuoto 20, Vampire scalare 15, Worm Caller scavare 10 + percezione tellurica + scurovisione, Werecreature olfatto, Zombie 20 ft, Seneschal scurovisione/vista pura). Le resistenze con tipo da scelta sono risolte solo in parte (vedi M-5, L-1).
- Bug: **0 HIGH, 5 MEDIUM, 3 LOW** (gruppi). 20 archetipi su 85 con almeno un problema.

## Per archetipo (talenti = numero testato, Dedizione inclusa)
| Archetipo | Talenti | Esito |
|---|---|---|
| runelord | 9 | OK |
| runescarred | 4 | OK |
| runesmith | 7 | OK |
| sanguimancer | 5 | **bug** M-1 (Dedizione non riconosciuta) |
| scions-of-domora | 8 | OK |
| scout | 7 | OK |
| scroll-trickster | 5 | OK |
| scrollmaster | 13 | OK |
| scrounger | 4 | OK |
| seneschal | 9 | OK |
| sentinel | 4 | OK |
| shadowcaster | 7 | OK |
| shadowdancer | 7 | OK |
| shared-archetype-feats | 24 | OK* insieme di talenti condivisi, nessuna Dedizione |
| shieldmarshal | 4 | OK |
| sister-of-the-golden-erinys | 8 | OK |
| sixth-pillar | 5 | **bug** L-1 (Spell Attack) |
| sleepwalker | 10 | OK |
| snarecrafter | 11 | OK |
| sniping-duo | 9 | OK |
| sorcerer | 8 | OK |
| soul-warden | 8 | OK |
| soulforger | 5 | OK |
| spell-trickster | 26 | **bug** L-1 (Agile Hand Penalty) |
| spellmaster | 14 | **bug** M-3 (chiave grezza); L-1 |
| spellshifter | 8 | OK |
| spellshot | 6 | OK |
| spirit-warrior | 13 | **bug** L-1 (Spirit Damage) |
| splinter-of-finality | 10 | OK* nessuna Dedizione nel set (rimozione non testabile) |
| staff-acrobat | 6 | OK |
| stalwart-defender | 13 | OK |
| starlit-sentinel | 6 | OK |
| starstone-aspirant | 11 | OK |
| steel-falcon | 10 | OK |
| sterling-dynamo | 7 | OK |
| stone-brawler | 6 | OK |
| stonebound | 8 | **bug** M-2 (Dustsoul orfano, Sopravvivenza resta addestrata) |
| student-of-perfection | 8 | **bug** L-1 (resistenza EN); M-4 (Perfect Ki Grandmaster orfano) |
| summoner | 9 | OK |
| swarmkeeper | 11 | OK |
| swashbuckler | 6 | OK |
| swordmaster | 20 | OK |
| talisman-dabbler | 4 | OK |
| tattooed-historian | 6 | OK |
| thaumaturge | 6 | OK |
| thlipit-contestant | 12 | OK |
| time-mage | 9 | OK |
| timewracked | 12 | **bug** M-1 |
| trapsmith | 6 | OK |
| trick-driver | 7 | OK |
| turpin-rowe-lumberjack | 5 | OK |
| twilight-speaker | 7 | OK |
| twilight-talon | 10 | OK |
| ulfen-guard | 7 | OK |
| undead-master | 3 | OK |
| undead-slayer | 10 | **bug** L-3 (Necromantic Resistance resta) |
| undersea-privateer | 14 | OK |
| unexpected-sharpshooter | 8 | OK |
| ursine-avenger-hood | 10 | OK* nessuna Dedizione nel set |
| vampire | 12 | OK |
| vehicle-mechanic | 7 | OK |
| veil-dancer | 13 | OK |
| venture-gossip | 7 | OK |
| verduran-shadow | 6 | **bug** L-1 (Melee Damage) |
| vigilante | 11 | **bug** M-2 (Acrobat Dedication orfana, Acrobazia resta); M-4 (Frightening Appearance orfano) |
| viking | 6 | OK |
| vindicator | 4 | **bug** M-3 (chiave grezza); L-1 |
| wandering-chef | 8 | OK |
| war-mage | 10 | **bug** M-3 (chiave grezza); M-4 (Battlefield Arcana orfano) |
| warrior-of-legend | 12 | **bug** M-5 (resistenza {Item|Name}); L-3 |
| warshard-warrior | 12 | **bug** M-1 |
| weapon-improviser | 6 | OK |
| wellspring-mage | 4 | OK |
| werecreature | 29 | **bug** L-1 (Jaws Attack ecc.) |
| wild-mimic | 12 | OK |
| wildspell | 16 | **bug** M-1 |
| winged-warrior | 15 | **bug** L-1 (Fly Bonus / Fly Speed) |
| witch | 7 | OK |
| wizard | 8 | OK |
| world-rouser | 11 | OK |
| worm-caller | 13 | OK |
| wrestler | 12 | **bug** L-1 (Unarmed Damage) |
| wylderheart | 8 | OK |
| zephyr-guard | 5 | **bug** L-1 (Check) |
| zombie | 11 | OK |

## Bug

### MEDIUM
**M-1 — Quattro "Dedizioni" non vengono riconosciute come Dedizioni (Sanguimancer, Timewracked, Warshard Warrior, Wildspell).**
`isArchetypeDedication()` ([archetypeDedication.ts:82](../../src/utils/archetypeDedication.ts)) richiede il trait `archetype`, ma nel JSON Foundry: Sanguimancer Dedication ha solo `dedication`; Timewracked / Warshard Warrior / Wildspell Dedication hanno `destiny, mythic` (nessun `archetype`). Stesso problema, fuori lotto, per Apocalypse Rider, Archfiend, Ascended Celestial, Avenging Runelord, Beast Lord, Broken Chain, Eternal Legend, Godling, Heroic Scion, Prophesied Monarch (tutte `destiny, mythic`). Conseguenze: nessun vincolo "2 talenti prima di un'altra Dedizione", `archetypeDedications` non tracciato, la rimozione della Dedizione non porta via i talenti dell'archetipo, e la matrice di test (234 archetipi) non li copre. Nella scheda i talenti compaiono comunque e i nomi sono localizzati.
Passi: aggiungi "Sanguimancer Dedication" (o "Timewracked Dedication") a un PG: il tracking della Dedizione non si attiva; `isArchetypeDedication` ritorna false.
Nota: non so se per i mitici (destiny) sia voluto un sistema separato (nessun riferimento a `destiny` fuori da dati/i18n). Decisione per il coordinatore.

**M-2 — La rimozione della Dedizione lascia i talenti concessi (GrantItem) dagli altri talenti dell'archetipo.**
`removeDedicationAndArchetypeFeats` cancella i talenti dell'archetipo e quelli concessi dalla *Dedizione*, ma non quelli concessi da altri talenti dell'archetipo (`source:'bonus'`, `grantedBy` = talento rimosso):
- **Vigilante**: Social Purview (rimosso) aveva concesso *Acrobat Dedication* → resta nella scheda e **Acrobazia resta a Leggendario** (era Non addestrato prima della Dedizione).
- **Stonebound**: Elemental Existence (rimosso) aveva concesso *Dustsoul* → resta, e **Sopravvivenza resta Addestrata**.
Passi: PG Mago, Vigilante Dedication + Social Purview (concede un'altra Dedizione) → rimuovere la Dedizione Vigilante: il talento concesso e i suoi effetti restano. Il percorso di rimozione di un singolo talento (CharacterSheetPage ~riga 548) gestisce invece `grantedBy`.

**M-3 — Chiavi grezze di formula nei "Modificatori opzionali per un tiro" (Effetti situazionali).**
- **Spellmaster**: "(Resilienza del Maestro di Incantesimi: `{item|flags.system.rulesSelections.featSpellmastersResilience}`)".
- **War Mage**: "Danno extra +1d8 `{actor|flags.system.bespellStrikesDamage}` (Segreti dell'Acciaio…)" (Colpi Incantati).
- **Vindicator**: "(Dedizione del Vendicatore: … Hunted Prey, `{actor|deity.system.slug}`)".
Passi: PG con questi talenti → scheda → pannello Effetti situazionali.

**M-4 — La rimozione della Dedizione lascia talenti con trait `archetype` non riconosciuti dell'archetipo.**
`isFeatOfArchetype` è euristica (nome che inizia con l'archetipo, trait, prerequisito = Dedizione, catena di prerequisiti con profondità ≤3). Restano dopo la rimozione: **War Mage → Battlefield Arcana** (prerequisito *Steady Spellcasting*, talento generale), **Student of Perfection → Perfect Ki Grandmaster** (catena troppo lunga), **Vigilante → Frightening Appearance** (prerequisito *Startling Appearance* + abilità). Suggerimento: usare il tracciamento di cosa è stato aggiunto sotto la Dedizione invece dell'euristica.

**M-5 — Warrior of Legend: la resistenza di "Solo la Mia Rovina Può Reclamarmi" compare come `{Item|Name}`.**
Scheda → Difesa → RESISTENZE E IMMUNITÀ: riga "`{Item|Name}` 9 situazionale – Solo la Mia Rovina Può Reclamarmi". Il tipo (regola `custom`) non viene risolto. Etichetta e valore (floor(livello/2)) sono corretti.

### LOW
**L-1 — Stringhe EN rimaste in modificatori/resistenze situazionali.** Spell Trickster "Agile Hand Penalty"; Winged Warrior "Winged Warrior Dedication Fly Bonus" e "Fly Speed"; Sixth Pillar "Spell Attack"; Spirit Warrior "Spirit Warrior Spirit Damage"; Verduran Shadow e Warrior of Legend "+1d8/+1d10 – Melee Damage"; Werecreature "Jaws Attack", "Melee Strike Damage", "Force Of Nature Silver Damage"; Wrestler "Unarmed Damage"; Zephyr Guard "Check"; Undead Slayer "Slayers Strike"; Student of Perfection resistenza "Damage From Fire Effects"; Spellmaster "Identify Magic" e Vindicator "Hunted Prey" (azioni). Probabile causa comune: selettori/etichette di FlatModifier/DamageDice non passano dal dizionario IT.

**L-2 — (informativo)** Splinter of Finality, Ursine Avenger Hood e Shared Archetype Feats non hanno una Dedizione nel set di talenti: rimozione/tracking non testabili; i talenti si aggiungono e si vedono correttamente.

**L-3 — Talenti nella cartella dell'archetipo ma senza trait/prerequisito dell'archetipo.** Dopo la rimozione restano: Warrior of Legend → *Needle in the Gods' Eyes*, *Spear Dancer* (trait `fighter`, non `archetype`); Undead Slayer → *Necromantic Resistance* (prerequisito Lastwall Sentry Dedication, quindi di un altro archetipo; resta anche la resistenza al vuoto). Probabilmente corretto: da confermare.

## Limiti / non verificato
- Classe: solo **Mago** per tutti (non una classe "adatta" alla Dedizione); i prerequisiti di classe non sono imposti dal percorso usato.
- Nessun click nei modali del builder (scelta talento, scelte guidate): simulati via moduli dell'app. Talenti aggiunti nello slot "class" (tutti visibili nel tab Talenti).
- Prima opzione valida per ogni scelta: non esplorate le altre (es. le altre Dedizioni di Social Purview).
- Abilità/lingue/competenze/incantesimi/focus non riverificati nel browser (coperti da vitest); verificati solo Sense/Velocità/Resistenze.
- Solo desktop 1366x768 e solo IT: nessun controllo mobile né EN.
- La prima passata ha perso il JSON dei primi ~47 archetipi per il crash del dev server (riepilogo per archetipo ricostruito dal log; i dati sugli effetti vengono dalla passata di rimozione); `time-mage` e gli archetipi successivi sono stati rieseguiti.
