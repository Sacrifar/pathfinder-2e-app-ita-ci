# Lotto D2: descrizioni di 293 privilegi di classe con nome italiano dal lotto N2

## Esito
Fatto (PR in bozza). Branch `claude/lotto-d2-descrizioni` da `origin/claude/lotto-n2-nomi` (5c3bece6b, che include già #283/D1). Coordinatore: `local_c238f055-0182-4e36-8c0b-f20fad1ce587`. Non ho toccato i file dei nomi di #284.

| | Prima | Dopo |
|---|---|---|
| Privilegi con nome italiano (N2) e description inglese (`ANCORA_IN_INGLESE_PRIVILEGI`) | 293 | 0 |

La lista chiusa della guardia è ora vuota (`[]`).

Verifiche dopo il merge di N2 e la seconda tranche (stato finale): `test:guardie` VERDE (45 file / 3381 + 9 / 78 + 1 / 2, PC libero); 81 file di test (tutti quelli che citano `*.it.json`, i privilegi, `embedResolver`, `animistApparitions`, `barbarianTotems`, più `persistentiItResidui`, `effectNamesIt*`, scansioni delle description, `nomiInglesi`, `nomiModaliParita` di N2) 2107 passati, 0 rossi, `effectNamesIt.residui`: 1 (Azarim); `check:delegato` senza `--audit` VERDE (tsc 0, eslint 0 su 28 file).

### Decisioni sulla seconda tranche (2026-11-25) applicate
- «Wardens of the Wild» = «Guardiani della Natura Selvaggia» (utente) in Zoophonia; tolta l'eccezione `BARD_TEST_EXCEPTIONS`.
- Elemental Eidolon: titoli e `@UUID` già «Scoppio Elementale» / «Vortice Elementale» (come `actions.it.json`), nessun «Esplosione/Maelstrom» nel testo.
- Patroni della strega: «Famiglio d…» al posto di «Familiare d…» in tutte le intestazioni di `witch.ts` (compresi i patroni già presenti), «Lezione dell'Impermanenza della Forza». `witchPatron.ts` lo sistema N2.
- «Paradiso», «Raggi Pacifici», «Clan del Teschio»: invariati. Etichette Tesi Arcana: «Fusione di Incantesimi» / «Sostituzione di Incantesimo» (`wizard.ts`).
- Glossario aggiornato (sezione «Descrizioni dei privilegi (lotto D2)»).

### Correzioni dopo la revisione completa di D2 (bd90fa8f6): 6 basse
- **B1**: «energia negromantica» → «necromantica» (`sorcerer.ts`, Bloodline: Undead). La scansione di `glossarioVietati.test.ts` ora include anche `CLASS_FEATURE_DESCRIPTIONS_IT` (884 descrizioni; test che prova che una «negromantica» iniettata verrebbe segnalata): nessun altro caso emerso.
- **B2**: Dragon Eidolon (`summoner.ts`): etichetta `@UUID` e titolo «Soffio di Drago (Eidolon)», testo «Soffio di Drago» (5 punti), «Potenziare il Soffio» (Empower Breath), come `actions.it.json`. La colonna «Soffio del Drago» della tabella del barbaro (Dragon Instinct) è la colonna della tabella, non l'azione: invariata.
- **B3**: gli 11 misteri dell'Oracolo (`oracle.ts`): «maggiore:» → «superiore:» negli Incantesimi di Rivelazione.
- **B4**: Peaceful Reaches = «Distese Pacifiche» in `animist.ts`, in `animistApparitions.ts` (nome dell'avatar nel modulo) e nel glossario.
- **B5**: «nella tua aura del campione» in tutto `champion.ts` (Desecration e le altre 7 occorrenze della stessa oscillazione); Wizard, School of Gates: «le antiche aiudara».
- **B6**: «specializzazione superiore nelle armi» → «Specializzazione nelle Armi Maggiore» in 10 punti di `barbarian.ts` (testi D1/D2); `magus.ts` era già così; nessun'altra forma («superiore», «migliorata», «maggiore») nelle descrizioni.

### Ultimo merge di N2 (c37444fe3) e terza tranche: totale 327 privilegi → 0
- Merge fatto; conflitto solo nella lista della guardia (tenuta vuota). N2 aveva aggiunto in lista altri **9 privilegi** (nomi decisi dall'utente): Alertness (`_comuni`), Desynchronized Motions, Energetic Meltdown, Strained Metabolism (kineticist), Patron Theme (witch), Cascade Bearers, Emerald Boughs, Rain-Scribes, Tempest-Sun Mages (wizard): tradotti (nuova voce `EMBEDDED_CLASS_FEATURE_NAMES_D2B`). Totale D2: **293 + 25 + 9 = 327 → 0**.
- Grep «Fascinazione Sinistra»/«fascinazione sinistra» in tutto `src`: era solo in `necromancer.ts` (Grim Fascination, 3 punti) → «fascinazione macabra»; ora 0 occorrenze. Altre vecchie rese (Dispetto, Godclaw, Familiare d…, Guerriero della Leggenda, Spaccatore, Corruzione = solo «Corruzione del Peccato») sulle righe aggiunte da D2: 0.
- `terms2` su 327 voci: 1413 frasi controllate; unica novità non trovata nell'app per la terza tranche: «Curriculum Aggiuntivo» (Additional Curriculum, rami del Mago), da confermare insieme a «Capacità del Famiglio», «Lezione Iniziale» (Initial Lesson) e «Espansione Mwangi» (già la forma più usata nei JSON).
- Verifiche finali: `test:guardie` VERDE (45/9/1 file, 3381 + 78 + 2 test), 97 file di test (tutti quelli che citano `*.it.json`, privilegi, embed, apparizioni, totem, patroni della strega, eidolon, ikon + scansioni + `nomiInglesi`/`nomiModaliParita`) 2370 passati, `effectNamesIt.residui`: 1 (Azarim); `check:delegato` senza `--audit` VERDE (tsc 0, eslint 0 su 29 file).

### Seconda tranche dopo il merge delle correzioni N2 (origin/claude/lotto-n2-nomi 310801f35)
Merge fatto in `5570ddb2d`: unico conflitto nella lista della guardia (tenuta vuota). Le correzioni di N2 avevano messo in lista altri **25 privilegi** («nome lotto N2 (resa già presente nell'app), descrizione da tradurre»): Aloof Firmament, Ancestors, Angel Eidolon, Battledancer, Cosmos, Custodian of Groves and Gardens, Demon Eidolon, Desecration, Elemental Eidolon, Faith's Flamekeeper, Fencer, Gymnast, Liturgist, Outwit, Paradox of Opposites, Precision, Rascal, Shaman, Tempest, The Brave, The Mournful, The Resentment, Unfurling Brocade, Warpriest, Zoophonia. Tradotti anche questi (nuova lista chiusa `EMBEDDED_CLASS_FEATURE_NAMES_D2B` nel test dei privilegi): in totale **318 privilegi → 0**, lista della guardia vuota.
- Grep delle vecchie rese di N2 (Eidolon Non morto, Artigli del Godclaw, Godclaw, Artigiano nella Volta, Eco di Momenti, Insidiatore, Festaiolo della Gioia, Inseguitore, Acque Ruggenti, Testone, L'Agile di Mano, Del Verso Ininterrotto, Predatore delle Ricchezze, Chiaro di Luna, Spaccatore del Titano, Lama del Tumulo, Reggicielo, Dispetto, Stormo, Giuramenti, Accordi, Regina Gelida, Fusione degli Incantesimi, Sostituzione degli Incantesimi…) sulle righe aggiunte da D2 rispetto a N2: **0** (l'unica «Corruzione» è «Corruzione del Peccato»).
- `terms2` rifatto sulle 318 voci: 1376 frasi, 1325 trovate nell'app, 51 non trovate (le stesse famiglie di prima: titoli, nomi inglesi lasciati, termini approvati; per le 25 nuove solo elenchi di divinità).
- Da decidere/confermare per la seconda tranche: «Scoppio Elementale» / «Vortice Elementale» (`actions.it.json`, usati nei titoli di Elemental Eidolon) contro «Esplosione Elementale» / «Maelstrom Elementale» (`eidolonTemplates.ts`, `classSpecializationDescriptionsIt.ts`); «Wardens of the Wild» (Zoophonia) lasciato in inglese (eccezione `BARD_TEST_EXCEPTIONS`); patroni della strega presi da `witchPatron.ts` (rese del modulo, non in `classFeatureNamesIt.ts`): Lezione della Presa del Fervore, dell'Anima del Crepuscolo, della Impermanenza della Forza (forse «dell'Impermanenza»), Familiare dello Spirito Restaurato (forse «Ristorato»), della Perplessità Accoppiata, della Miseria Continua; «Raggi Pacifici» (avatar Peaceful Reaches, `animistApparitions.ts`), «Clan del Teschio» (Skull Clan), «Paradiso» per Heaven nell'Angel Eidolon; lingue Ctonio/Empireo/Sussurrante/Pirico/Talassico da `languages.ts`.
- Eccezione nuova: `SUMMONER_TEST_EXCEPTIONS['Elemental Eidolon']` («For» = Forza), `BARD_TEST_EXCEPTIONS['Zoophonia']`.

## File e comportamento
- **293 traduzioni** in `src/data/classFeatureDescriptionsIt/<classe>.ts` (HTML e annotazioni Foundry identici all'inglese; `ft` lasciato com'era, lo converte l'app). Per file: alchemist 31, exemplar 37, witch 32, wizard 29, cleric 21, oracle 19, sorcerer 18, animist 13, barbarian 11, summoner 11, druid 10, champion 9, `_concesse` 8, gunslinger 6, ranger 6, magus 6, investigator 5, kineticist 5, psychic 5, bard 3, swashbuckler 3, `_comuni` 3, rogue 1, monk 1.
- **Test dei privilegi** (`src/data/classFeatureDescriptionsIt.test.ts`): nuova lista chiusa `EMBEDDED_CLASS_FEATURE_NAMES_D2` (nome → file, 293 nomi) sommata a quella di D1 negli attesi. Motivo: sono nomi grezzi Foundry con qualificatore (`Bloodline: …`, `Field Discovery (Bomber)`, `Lesson of …`, `Curse of …`) che non stanno in `classes[].features`, quindi la regola «chiavi valide» li avrebbe respinti. Nessun test riscritto per avere verde: valgono tutti i controlli di parità (annotazioni, tag, numeri, parole inglesi, glossario, rapporto di lunghezza).
- **Guardia** `src/data/i18n/descrizioniInglesiConNomeIt.test.ts`: lista dei privilegi svuotata (le altre due erano già vuote); il test sul risultato finale (`resolveEmbeds` in italiano/inglese) ora copre anche `Bloodline: Aberrant` e `Druid Weapon Expertise`.
- **Eccezioni ai controlli** (`*_TEST_EXCEPTIONS`, ciascuna con `reason`): `SORCERER` «Bloodline: Phoenix» (titolo del Percorso d'Avventura inglese), `SUMMONER` «Swarm Eidolon» («For» è la sigla di Forza, scambiata per «for»), `ANIMIST` «Speaker in Sibilance» (nomi di avatar/attacchi senza resa), `GUNSLINGER` «Way of the Triggerbrand» («City of Smog»), `WIZARD` School of Ars Grammatica / Civic Wizardry / Protean Form / the Boundary (nomi di istituzioni lasciati in inglese). Nessuna per aggirare un fallimento.

Altri lettori controllati: `embedResolver.italianHtml` (per nome), `levelSections.ts` righe 700/715, `featurePlanChoices.ts` riga 60, `kineticistPlanChoices.ts`; dei 293 nomi alcuni sono raggiunti solo da `@UUID`/`@Embed` di altri privilegi (come in D1, vedi `lotto-d1-descrizioni.md`: la traduzione è pronta, la schermata dipende da dove l'app mostra il nome grezzo).

## Come è stato fatto
Sei traduttori subagente (sonnet) su file distinti con lo stesso brief di D1 (README della cartella, glossario, nomi italiani già esistenti, niente nomi inventati, lezioni di D1: «Successo Critico» con la maiuscola nelle etichette, «ricarica del pistolero», «armi in asta», «metalli celesti»). Mia revisione: ho riportato in inglese 8 nomi di istituzioni che il traduttore del mago aveva reso di sua iniziativa (College of Dimensional Studies, Academy of Applied Magic, Alabaster Academy, Sarkoris Reclamation, School of Spells della Pathfinder Society, Fleshforges of Nex, Farseer Tower, Clockwork Cathedral); restano quelli con resa già presente altrove nel repo (Profeti di Kalistrade, Pietra dei Veggenti, Cittadella Cremisi, Nuova Thassilon, Mantidi Rosse). Controllo automatico con grep su tutti i file toccati: nessun «skymetal», «inastat», «frombolier», «danno da <tipo> persistente», etichette «Successo/Fallimento critico» minuscole.

## Comandi eseguiti
- Test mirati dei traduttori: `classFeatureDescriptionsIt.test.ts -t "file:<x> "` per ogni file, verdi.
- `classFeatureDescriptionsIt.test.ts` intero + guardia: 957 passati, 1 saltato.
- Suite dei test che leggono i `*.it.json` o le description del loader (lezione di #283, riga 14 della checklist): 44 file, 1281 passati; più i 32 test che leggono i privilegi tramite pianificatore/embed/livelli (levelSections, featurePlanChoices, kineticistPlanChoices, embedResolver, wizardArcaneSchool…): 628 passati. 0 rossi, `effectNamesIt.residui`: 1 nome inglese (Azarim), tetto invariato.
- `npm run test:guardie`: esito VERDE, circa 105 s (principale 45 file / 3381 passati, 11 saltati; audit 9 file / 78; isolata 1 file / 2), lanciato con il controllo processi a 0.
- `npm run check:delegato -- --base origin/claude/lotto-n2-nomi --allow "<file del lotto>"` (senza `--audit`): VERDE (`tsc -b` 0 errori, eslint 0 problemi su 26 file, fixture QA, test dei file cambiati).

## Checklist
1. Test rosso prima del fix: sì (`classFeatureDescriptionsIt.test.ts › copertura` dei file non ancora tradotti è stata vista rossa dai traduttori mentre gli altri lavoravano; la guardia aveva la lista da 293).
2. Stringhe in entrambe le lingue: n.a. (solo descrizioni italiane di contenuto).
3. Nomi inglesi nell'interfaccia italiana: nomi senza resa elencati sotto; distanze in `ft` convertite dall'app.
4. Slug e `_id`: chiavi = nome EN del privilegio; nessun `_id`.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: n.a. (nessun componente); schermate sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: conteggi da scansione (293 → 0) e dai file.
11. Regola dal manuale: n.a. (traduzione fedele, nessuna regola cambiata).
12. Advisor: non consultato per D2 (compito meccanico, stesso schema di D1 già rivisto).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: fatto (sopra).
15. Tutte le strade dello stesso dato: lettori elencati sopra.
16. Collisioni e doppioni: test «nessuna chiave in due file con testo diverso» verde (file di test intero).

## Test visti rossi prima del fix
Non ho eseguito la guardia con la lista svuotata sul dato di partenza: la prova del «prima» è la scansione di sola lettura (293 nomi con nome IT e senza descrizione IT) e la lista da 293 in `ANCORA_IN_INGLESE_PRIVILEGI` ereditata da N2. Visti rossi: `classFeatureDescriptionsIt.test.ts › copertura` per ogni file con voci attese ma non ancora tradotte (riportato da più traduttori durante il lavoro); verdi a fine lavoro.

## Nomi senza resa (restano in inglese)
- «Drain Familiar» (azione di Improved Familiar Attunement); «Mother Vulture», «usher» (Oracolo); «Dark Tapestry»; «Fists of the Ruby Phoenix»; avatar e attacchi di Speaker in Sibilance («Medusa of Merciless Mysteries», «Biting hair», «Jarring prophecy»); «City of Smog», «Saga Lands», «Earthfall», «Dongun Hold», «Shackles», «Alkenstar», «Grandmother Spider»; istituzioni del mago (elenco sopra); «Monster Core»; nomi propri di divinità e luoghi.
- Talenti «Versatile Performance»/«Martial Performance»: solo in `@UUID` senza etichetta.

## Controllo automatico dei termini contro tutte le rese dell'app
Script di sola lettura (`scratchpad/terms2.cjs`, non nel repo): dalle 293 descrizioni estrae le frasi con iniziali maiuscole (anche tra connettori «di/del/della…», più le etichette `{…}` degli `@UUID`) e verifica che compaiano, senza distinguere maiuscole e articolo iniziale, in uno dei sorgenti dell'app: tutti i `src/**/*.ts(x)` e i `*.it.json` tranne test, dati pf2e e le descrizioni di D2, quindi anche i moduli dei modali e dei sistemi di classe (`witchLessons.ts`, `exemplarIkons`, `animistApparitions.ts`, `eidolonTemplates.ts`, `dragonDisciple.ts`, `clericDomainSystem.ts`, `classSpecializationDescriptionsIt.ts`, `wizardSchoolDescriptionsIt.ts`, `classFeatureNamesIt.ts`, `translations.ts`, `it.ts`…) più le descrizioni di classe già presenti (base N2). Corpus: 1261 file.
- Frasi uniche controllate: **1179**; trovate nell'app: **1131**; non trovate: **48** (in 32 voci). Delle 48: titoli di sezione/etichette non-termini (es. «Diventi Condannato», «Istinti del Drago», «Stirpi Draconiche dello Stregone», «Incantatori con Incantesimi di Focalizzazione», «Raccogli Informazioni o Ricordi Conoscenza»), nomi inglesi lasciati apposta (Dark Tapestry, istituzioni del mago, Spells della Pathfinder Society) e i termini veri elencati sotto in (a)/(c).
- Vecchie rese (grep sulle sole righe aggiunte da D2, 345 KB): «Dispetto», «Stormo», «Giuramenti», «Accordi», «Gelida», «Spaccatore del Titano», «Lama del Tumulo», «Reggicielo», «L'Agile di Mano», «Chiaro di Luna», «Predatore», «Artigiano nella Volta», «Insidiatore», «Inseguitore», «Ruggenti», «Godclaw»: **0 occorrenze**. «Corruzione»: 1, ma è «Corruzione del Peccato» (Magia del Sangue dello stregone), non Blight. I rimandi a Blight/Godclaw/Lezioni/Ikon/Apparizioni nelle descrizioni sono `@UUID` (senza etichetta, o con «Artiglio Divino») o intestazioni scelte dai traduttori sulle voci `classFeatureNamesIt.ts`: seguono i nomi N2 che quel file pubblica. Dopo il merge delle correzioni N2 va rifatto il confronto (`terms2.cjs` e grep).

### (a) Termini derivati da nomi già tradotti (con la fonte)
- Rune dei peccati del mago (Occhio Tagliente, Bagliore Prezioso, Uncino del Cuore, Scettro Crescente, Reclinato, Sguardo Vendicativo): nomi degli incantesimi omonimi in `spells.it.json`.
- «Incantesimi del Peccato»: voce Runelord già tradotta in D1 (`wizard.ts`); «Club» = «clava»: `equipment.it.json`; «impennata della sorgente»: `equipment.it.json`.
- «Contraccolpo Lieve/Moderato/Grave» (backlash): `_concesse.ts`; «Prosciugare l'Oggetto Legato»: `classSpecializationDescriptionsIt.ts`/`actions.it.json` (proposta per «Drain Familiar»: «Prosciugare il Famiglio», lasciato in inglese nel testo).
- «salamoia», «umbrale»: `actions.it.json`, `spells.it.json`; «inferi»: `DruidModal.tsx`/`WizardThesisPanels.tsx`; «velenoso»: bestiario (`creatures-bestiary-texts`); «forma nauseante»: `classSpecializationDescriptionsIt.ts`.
- «Furia Bestiale» (già in `it.ts` e `classSpecializations.ts`): modello per le altre Furie (vedi (c)); «Resilienza»: `classFeatureNamesIt.ts`.
- Epiteti di divinità («Cavaliere della …»): schema già nei JSON delle divinità (`deities/*.it.json`); «Dio Mantide»: `spells.it.json`/`equipment.it.json`.
- Eidolon e apparizioni: nomi da `eidolonTemplates.ts` e `animistApparitions.ts` (con le divergenze note, vedi «Incoerenze»); stirpi, lezioni, ikon: `classFeatureNamesIt.ts`.

### Decisioni applicate (2026-11-25, utente e coordinatore)
I 20 termini (c) sono approvati come proposti e sono nel glossario (sezione «Descrizioni dei privilegi (lotto D2)», con data e fonte).
- Controllo di coerenza dei nomi (checklist riga 15): le Furie e le capacità degli istinti (Furia Marcescente/Draconica/Lignea/Spirituale/Elementale, Frenesia Inarrestabile, Resilienza Superstiziosa) erano GIÀ uguali in `barbarianTotems.ts` (`abilityIt`) e in `classSpecializations.ts` (`descriptionIt`): erano quindi del gruppo (a). L'unica difformità era «Titan Mauler», lasciato in inglese in `barbarianTotems.ts`: ora «Massacratore Titanico» (test `classSpecializations.descriptionIt` verde). «Talento/Incantesimo della Musa»: i moduli dicono «talento/incantesimo della Musa» in minuscolo nei commenti e nei test, nessun nome in `it.ts`; le descrizioni usano la forma capitalizzata dei titoli. «Azione della Psiche» (descrizioni) contro «Azione della psiche» (`it.ts`, `psychic.action.title`): lasciato come nel dizionario dell'interfaccia in `it.ts`; nel testo del privilegio la maiuscola è di titolo.
- «Spite del Monarca» → «Rancore del monarca» in `src/utils/animistApparitions.ts` (attacco a distanza dell'apparizione; un solo punto; nessun test lo citava). Fuori dall'area D2, fatto su richiesta del coordinatore.
- «Drain Familiar» → «Prosciugare il Famiglio» in `wizard.ts` (due punti, entrambi nella voce Improved Familiar Attunement).
- Sustain = «Sostenere»: le descrizioni D2 usano già «Sostenere/Sostieni» (nessun «Mantenere»). Lettere dei danni delle armi B/P/S = C/P/T: già applicato (es. barbaro Animal Instinct; «versatile P» in animist.ts corrisponde a piercing).
- **Persistenti, DECISO dal coordinatore (2026-11-25): si tiene l'aggettivo «danni spirituali persistenti», come negli altri 19 punti; la correzione di `persistentDamageIt` per i tipi aggettivali è un lotto a parte (cambia anche le chiavi dei testi delle creature), non toccata qui.** Motivo originale: `persistentDamageIt` (`damageTypes.ts`) produce «N danni persistenti da <tipo>» con il tipo italiano così com'è; per spirit darebbe «danni persistenti da spirituale», che non è italiano corretto, mentre l'app già dice «danni spirituali persistenti» in 19 punti (feats, spells, equipment, classSpecializationDescriptionsIt) e `damageIt` usa l'aggettivo per spirit/mentale/sonoro. Nelle descrizioni D2 «danni spirituali persistenti pari al tuo modificatore di Carisma» compare 7 volte in `champion.ts` (senza dadi). Lasciato com'era in attesa di una scelta del coordinatore: o si tiene l'aggettivo come negli altri 19 punti (consigliato), o si cambia `persistentDamageIt` per i tipi aggettivali, oppure si riscrivono i 7 punti nella forma del costruttore.

### (c) Termini davvero nuovi (inglese → proposta), da portare all'utente (approvati)
| inglese | proposta | dove |
|---|---|---|
| Muse feat / Muse spell | Talento della Musa / Incantesimo della Musa | bard.ts (Polymath, Trickster, Warrior) |
| Rotting Rage | Furia Marcescente | barbarian.ts (Decay Instinct) |
| Draconic Rage | Furia Draconica | Dragon Instinct |
| Wooden Rage | Furia Lignea | Ligneous Instinct |
| Spirit Rage | Furia Spirituale | Spirit Instinct |
| Elemental Rage | Furia Elementale | Elemental Instinct |
| Unstoppable Frenzy | Frenesia Inarrestabile | Fury Instinct |
| Titan Mauler | Massacratore Titanico | Giant Instinct |
| Superstitious Resilience | Resilienza Superstiziosa | Superstition Instinct |
| Horseman of War Szuriel | Cavaliere della Guerra Szuriel | oracle.ts (Battle) |
| Queen of the Night Eiseth | Regina della Notte Eiseth | oracle.ts (Battle) |
| Rider of Disease Apollyon | Cavaliere della Malattia Apollyon | oracle.ts (Blight) |
| Mantis God Achaekek | Dio Mantide Achaekek | oracle.ts (Bones) |
| Akashic Record | Registro Akashico | oracle.ts (Lore) |
| Elemental Plane of Fire | Piano Elementale del Fuoco | oracle.ts (Flames) |
| Avatar Will of the Winds | Avatar Volontà dei Venti | animist.ts (Shepherd of Errant Winds) |
| spite (attacco del Monarch) | Rancore del monarca (i dati hanno la resa mista «Spite del Monarca») | animist.ts |
| Scrollmasters / Spellmasters / Swordmasters | Maestri di Pergamene / di Incantesimi / di Spade | _concesse.ts (Echoes of the …) |
| Sin spells / Initial and Advanced School Spell | Incantesimi del Peccato (già D1) / Incantesimo di Scuola Iniziale / Avanzato | wizard.ts |
| Psyche action | Azione della Psiche (da ricontrollare) | psychic.ts |
Altre scelte da confermare, non nuove ma divergenti nei dati: «Sostenere» (Sustain) nell'Esemplare contro «Mantenere l'incantesimo»; abbreviazioni danno B/P/S → C/P/T nelle tabelle dei tratti; «danni spirituali persistenti» (forma già usata 19 volte nell'app) contro «danno persistente da <tipo>».

## Incoerenze già nei dati (segnalate, non risolte)
- Stirpi dello stregone: nomi IT al maschile («Stirpe: Angelico») contro il privilegio `Bloodline` al femminile; «Benedetto dal Drago» contro «Benedetta dal Wyrm».
- Eidolon/azioni: `eidolonTemplates.ts` contro `actions.it.json` (Strazio/Maglio Vorticoso, Rappresaglia Doverosa/Devota, Colpo Tentacolare/di Tentacolo, Risucchiare/Prosciugare, Soffio del/di Drago, Inglobare/Inghiottire Fluente); Swarm Eidolon (Assalto dello Sciame/a Sciame, Aspetto Spettrale/Volto Ossessivo).
- «Ossario» (glossario) contro «Cimitero» (`classSpecializationDescriptionsIt.ts`); «Risolutezza Condivisa» contro «determinazione condivisa»; «prova semplice» contro «prova secca»; «Conoscenza (Legale)» contro «Legge»; nomi delle apparizioni (`animistApparitions.ts` contro `classFeatureNamesIt.ts`).
- «Scoperta di Campo Maggiore» (testo esistente di Lanciabombe) contro «Superiore» (nome); «Shield Block»: «Parata con lo Scudo» (glossario creature) contro «Blocco con lo Scudo» (talento); «Familiare» in `witchPatron.ts` contro «famiglio» altrove; draghi: `dragonDisciple.ts` contro `creatures-summon.json`.

## Da ricontrollare nel browser (1440 e 375 px)
- Pianificatore con barbaro (Istinto Animale e Istinto del Drago: tabelle lunghe, nessun rowspan rotto), chierico (dottrine, Battle Creed), strega (Hex Spells, Witch Lessons), stregone (una stirpe), esemplare (Ikon), mago (scuola, peccati), evocatore (Eidolon), animista (apparizioni), alchimista (campi di ricerca): testo italiano, link `@UUID` risolti (soprattutto quelli senza etichetta), `@Damage`/`@Check`/`@Template` resi, distanze in metri.

## Non verificato
Nessun browser aperto. Suite completa, `audit:effects`, build, `check:delegato --audit`: a carico del coordinatore. Rilettura umana solo a campione; la fedeltà è quella che garantiscono i test di parità.

## Lezione nuova / Candidato strumento
- Lezione nuova: nessuna (le lezioni di D1 hanno coperto `-t "file:<x> "` e `EMBEDDED_CLASS_FEATURE_NAMES`).
- Candidato strumento: un controllo che confronti i termini ricorrenti tra `classFeatureDescriptionsIt/*`, `classSpecializationDescriptionsIt.ts`, `witchLessons.ts`, `eidolonTemplates.ts` e `actions.it.json` vedrebbe le incoerenze elencate sopra (trovate a mano dai traduttori).
- Candidato strumento: il controllo «parole inglesi residue» scambia le sigle italiane delle caratteristiche («For» = Forza) per inglese: escluderle dal test invece di usare eccezioni.
