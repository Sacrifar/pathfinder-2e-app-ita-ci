# Prerequisiti letti male, a partire dalla Dedizione dell'Allievo della Perfezione

## Esito

Fatto. Branch `claude/fix-prereq-allievo-perfezione` da `origin/lavoro/migliorie-6` (67a631288).

La causa: «powerful fist or expert in unarmed attacks» finiva nel controllo generico «grado in abilità», che cercava l'abilità «unarmed attacks»; chiunque risultava senza il prerequisito. Ora la dedizione si sceglie da Monaco (Pugno Possente), da chi ha la Dedizione del Monaco e da chi è esperto negli attacchi senz'armi.

## File e comportamento

- `src/utils/prereqValidator.ts`: lettura delle alternative miste, delle frasi di competenza e dei privilegi di classe.
- `src/utils/prereqAlternative.test.ts` (nuovo).
- Scelta dell'ordine (dopo la revisione): `src/data/hellknightOrders.ts` (nuovo), `featSupplementRules.ts`, `featPlanChoices.ts`, `featChoiceLabels.ts`, `translations.ts`, `i18n/en.ts` e `it.ts`.

### Dopo la revisione #677

1. **Istinto della Dedizione del Barbaro (M1)**: «<x> instinct» legge prima `getDedicationInstinct()`. Il Druido animale con istinto animale passa, con la furia è bloccato; stessa cosa per Stregone, Bardo e Oracolo, che erano bloccati già prima.
2. **Ancestral Weaponry**: passa senza avviso chi ha una «Weapon Familiarity» che dà accesso a tutte le armi non comuni dell'ascendenza (20 talenti, elencati nel test). Con quelle che danno solo armi nominate (Centauro, Minotauro…) o senza, resta l'avviso.
3. **Tradizione del patrono**: conta solo il patrono (Strega, anche seconda classe, o Dedizione della Strega) e per l'eidolon solo l'Evocatore. Patrono non ancora scelto: avviso. Nessun patrono: bloccato.
4. **Armi preferite dell'ordine**: le chiede **Hell's Armaments** (Armamenti Infernali, 12°, archetipo del Cavaliere Infernale). L'app non aveva la scelta dell'ordine: aggiunta alla Dedizione del Cavaliere Infernale, facoltativa, con i sette ordini maggiori. La leggono Hell's Armaments e i talenti dei benefici d'ordine («Order of the X»). Senza ordine scelto, o senza dedizione, resta l'avviso (un test esistente lo fissa per «order of the rack»). Con Order Cross-Training il beneficio di un altro ordine avvisa, perché la scheda non registra quale.

### Risultavano mancanti anche per chi li ha

| Prerequisito | Talento | Ora chiede |
|---|---|---|
| powerful fist or expert in unarmed attacks | Student of Perfection Dedication | Monaco, Dedizione del Monaco, o esperto senz'armi |
| charisma +2 or ability to cast spells from spell slots | Cathartic Mage Dedication | una delle due |
| wis +2 or ability to cast divine spells | Soulforger Dedication | una delle due |
| ability to cast humanoid form or illusory disguise | Unyielding Disguise | uno dei due incantesimi (prima: la stirpe umana) |
| trained in all martial weapons | Formation Training, Weapon Improviser Dedication | il grado nelle armi marziali |
| trained in martial firearms | Crack Retort, Hell-Lancer Shot e altro | il grado in ogni arma da fuoco marziale |
| trained in at least one type of one-handed firearm | Pistol Phenom Dedication | il grado in un'arma da fuoco a una mano |
| elenco di Staff Acrobat | Staff Acrobat Dedication | bastone, bo, fionda a bastone, lancia o arma ad asta |
| trained in light/medium/heavy armor (3 frasi) | Armored Exercise, Armored Rest, Skins of the Slain, Endure Death's Touch | il grado in una delle armature elencate |
| expert in will; master in fortitude or reflex saves; expert in at least one saving throw | Resolute, Stoic as Hell, Immovable Object, Perfection's Path | il tiro salvezza |
| «a recall knowledge skill», «a skill used to recall knowledge» | Adept Storyteller, Recollect Studies, I Knew the Heroes, Diverse Recognition e altri | il grado in un'abilità di Richiamare Conoscenze |
| master in a decipher writing skill | Unravel Mysteries | Arcano, Occultismo, Religione o Società |
| master/legendary in either Arcana or Nature and … in the other | Halcyon Spellcasting Adept/Sage | i due gradi, in qualsiasi ordine |
| skill associated with your patron's/eidolon's tradition | Expert/Master Witch e Summoner Spellcasting | l'abilità della tradizione del patrono o dell'eidolon |
| trained in the weapon you chose for unconventional weaponry | Unconventional Expertise | il talento e il grado nell'arma scelta |
| reflow elements | Rapid Reattunement, Omnikinesis | il privilegio del Cineta, senza avviso |
| animal instinct or untamed order | Brutal Crush, Creature Comforts, Rip and Tear | uno dei due |
| bones or lore / ancestors or battle / cosmos or flames / life or tempest mystery | Roll the Bones of Fate, The Dead Walk, Trial by Skyfire, Waters of Creation | uno dei due misteri |
| armor, construct, or weapon innovation | Full Automation, Megaton Strike, Clockwork Celerity e altri | una delle tre innovazioni |
| expert in one of nature, stealth, or survival | Wild Hunter Dedication | anche Natura (prima no) |
| … or religion depending on bloodline | Master Sorcerer Spellcasting | anche Religione (prima no) |
| legendary in thievery or master in … | Steal Essence | Furto leggendario oppure maestro in una delle quattro |
| master in religion or your deity's divine skill | Mortal Herald Dedication | anche l'abilità divina della divinità |
| expert in arcana and crafting, or an ally … | Golem Grafter Dedication | senza le abilità avvisa, non blocca (può aiutare un alleato) |

### Passavano senza averlo (ora chiedono tutto quello che è scritto)

| Prerequisito | Talento | Prima bastava |
|---|---|---|
| trained in martial weapons and either diplomacy or intimidation | Marshal Dedication | una qualsiasi delle tre |
| trained in diplomacy as well as either arcana, nature occultism, or religion | Pactbinder Dedication | Religione da sola |
| trained in nature, charisma +1 | Drake Rider Dedication | Natura |
| master in crafting, quick repair | Adventurous Outfitter | Artigianato |
| trained in at least one skill to decipher writing | Loremaster Dedication | una qualsiasi abilità |
| animal instinct (e «an instinct that allows you to change your additional damage…») | Animal Skin, Animal Rage, Predator's Pounce e altri | l'ordine animale del Druido |

### Cambiamenti da guardare

- Chi possiede un privilegio di classe scritto come prerequisito non vede più «da verificare» (per esempio «weapon specialization»).
- Passano da bloccanti ad avviso quando la scheda non li può verificare (decisione utente 2026-11-08): «at least one of your order's favored weapons» senza un ordine scelto e «a feat granting access to all weapons with an ancestry trait» senza la Familiarità adatta.
- `src/audit/prerequisites.baseline.json` (rigenerata con `AUDIT_UPDATE_BASELINE=1`): da 365 a 360 voci. Tolte 7 frasi di privilegi di classe ora riconosciute (arcane bond, arcane school, archwizard's spellcraft, bravery, improved flexibility, weapon specialization, greater weapon specialization); aggiunte le 2 del punto sopra. Dopo la revisione la baseline non cambia.
- Confronto prima/dopo del primo giro su 1908 frasi di prerequisito con 190 personaggi di 20° e uno vuoto: cambiavano 70 frasi, nelle famiglie sopra (non rifatto dopo la revisione).

### Trovati e lasciati com'erano

- «expert with at least one type of firearm» (Beast Gunner Dedication) e «trained in deception and at least one firearm» (Alkenstar Agent Dedication): la parte sull'arma resta un avviso. Non bloccano nessuno e un test esistente (`prereqValidator.test.ts`, decisione Lotto 3) fissa l'avviso.
- «Incantesimi del Qi — Tradizione» sul Monaco: lo corregge un'altra sessione, non toccato.
- La Dedizione dell'Evocatore non fa scegliere l'eidolon (già noto, B3 in `archetype-testmatrix.audit.test.ts`): per lei «eidolon's tradition» avvisa.
- I benefici d'ordine non seguono da soli la scelta (Order Training e Advanced Order Training aggiungono solo il posto): si possono collegare in un lavoro a parte.
- Order of the Pike e Order of the Torrent (ordini minori, Lost Omens Cheliax) hanno talenti senza prerequisito: non sono tra le scelte.

## Regole controllate

- Lost Omens World Guide, Student of Perfection Dedication (`PF 2e - Lost Omens 1 - World Guide.txt`, riga 5664 circa): il prerequisito è lo stesso della `description`.
- Player Core 2, Monk Dedication (riga 11015 circa): la dedizione dà il privilegio Pugno Possente. Le altre fonti di pugni d6 (`fistStrike.ts`) non danno quel privilegio.
- Player Core, Decipher Writing (riga 17656 circa): Arcana, Occultism, Religion, Society.
- Player Core 2, Barbarian Dedication: l'istinto scelto vale a tutti gli effetti (citato dalla revisione).
- Lost Omens Hellfire Dispatches (`PF2e_LO 22 Hellfire Dispatches.txt`): sette ordini maggiori (riga 1226), tabella delle armi preferite (righe 1288-1310), ordini minori (riga 1347), Hellknight Dedication (riga 1384).

## Comandi eseguiti

- `vitest run … prereqAlternative` (2 fork): rosso prima, poi verde.
- `vitest run … prereq prerequisit featAvailability FeatBrowser featPlan druidOrder`: 52 file, 745 test verdi.
- I 50 file di test (fuori da `src/audit`) che usano il validatore: 1012 verdi.
- `vitest run --config vitest.audit.config.ts` su `prerequisites`, `sceltaTalenti` e `archetype`: 20 verdi, 1 saltato (dopo la baseline; prima era rosso sul ratchet).
- Dopo la revisione: i 115 file di test (fuori da `src/audit`) che usano i moduli toccati, 1969 verdi e 1 rosso (il test esistente su «order of the rack»); corretto il codice, non il test, poi quel file e `prereqAlternative` 93 verdi.
- Dopo la revisione: audit `prerequisites`, `sceltaTalenti`, `archetype`, `textchoices` 23 verdi e 1 saltato; `importCycles` 5 verdi; `gameDataModuleScan` (isolato) 2 verdi.
- Dopo la revisione: `check:delegato --base origin/lavoro/migliorie-6` verde (tsc 0 errori, eslint 0 problemi, 21 file di test).
- test:guardie (via del coordinatore, su f57d4ef9f, circa 9 minuti): audit 160 verdi, isolati 14 verdi, principale 4818 verdi, 30 saltati e 1 rosso: il cricchetto `featLevelReaders` (`prereqValidator.ts` passa da 9 a 13 letture con `getActiveFeats`). Le 4 nuove sono prerequisiti, valutati da `FeatBrowser` sulla vista `characterAtLevel` (senza i talenti successivi allo slot): aggiornato il numero. Poi quel file da solo verde; le guardie intere non sono state rilanciate.

## Checklist

1. Test rosso prima del fix: sì, in due giri (vedi sotto).
2. Stringhe in entrambe le lingue: sì, titolo della scelta e sette nomi degli ordini in `en` e `it` (visti nel browser nelle due lingue).
3. Nomi inglesi nell'interfaccia italiana: nessuno nella scelta nuova; i nomi degli ordini sono quelli già usati dall'app.
4. Slug e `_id`: sì, i talenti posseduti passano da `featIdToSlug` (nel browser la dedizione è salvata con il `_id` e concede Incantesimi del Qi).
5. Livello: sì per i privilegi di classe (contati solo fino al livello); le soglie non cambiano.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, provato a 1440 e 375 (stesso selettore).
9. Doppia applicazione: n.a., il validatore non applica effetti.
10. Il report dice quello che fa il codice: sì, tabelle ricavate dal confronto prima/dopo e dai test.
11. Regola dal manuale: sì, vedi «Regole controllate».
12. Advisor: sì, sul primo giro (ricerca delle frasi di grado) e dopo la revisione (patrono senza scelta, Order Cross-Training, scelta facoltativa).
13. Estensione ad altri oggetti: sì, una riga per frase nelle tabelle, con il test in `prereqAlternative.test.ts`.
14. Test di tutta l'area: sì, vedi «Comandi eseguiti».
15. Tutte le strade dello stesso dato: sì, il verdetto è letto da `FeatBrowser` (pulsante «Seleziona» e riga «Manca:»), provati entrambi.
16. Collisioni e doppioni: n.a., nessuna chiave, riga o tiro cambia.

## Test visti rossi prima del fix

Tutti in `src/utils/prereqAlternative.test.ts`.

- Primo giro: 33 rossi su 47 (dedizione, competenze a frase, caratteristica o incantesimi, privilegi di classe).
- Secondo giro, «frasi di grado lette solo a metà»: 17 rossi su 71. Poi tolti i casi sulle due armi da fuoco, insieme alla loro correzione.
- Terzo: «the skill associated with your patron's tradition» senza incantesimi, 1 rosso.
- Dopo la revisione: 10 rossi su 82 (istinto, Ancestral Weaponry, Chierico con la Dedizione della Strega, scelta e prerequisiti dell'ordine). Corretta poi un'aspettativa mia: Azarketi, Vanara e Vishkanya danno davvero accesso a tutte le armi dell'ascendenza.

Tre aspettative sono state riscritte durante il primo giro perché il test era sbagliato, non il codice: il Chierico appena ricalcolato non ha tradizione divina (ora il test usa una voce divina esplicita), la Dwarven War Axe è avanzata e il talento la tratta da marziale, e «reflow elements» va provato su un Cineta con l'elemento scelto e senza avvisi.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Provato a 1440 e 375, in italiano, con personaggi di 2° livello:

- Monaco: «Seleziona» attivo, dedizione nello slot con le sue scelte e gli Incantesimi del Qi (1440 e 375).
- Guerriero: stessa cosa (1440).
- Mago: bloccato con «Manca: Pugno Possente o esperto negli attacchi senz'armi» (1440 e 375).

Dopo la revisione, Guerriero 12 con Dedizione e Favore dei Cavalieri Infernali:

- 1440, italiano: scelta «Ordine dei Cavalieri Infernali», scelto l'Ordine del Chiodo, salvato; «Armamenti Infernali» selezionabile.
- 375, inglese: riga «Hellknight Order / Order of the Nail» senza scorrimento laterale.

## Non verificato

- Nel browser solo la dedizione dell'Allievo della Perfezione e la scelta dell'ordine; il resto è coperto dai test (compreso Druido animale con Dedizione del Barbaro).
- Suite completa, `tsc -b` fuori da `check:delegato`, build: da fare prima dell'unione.
