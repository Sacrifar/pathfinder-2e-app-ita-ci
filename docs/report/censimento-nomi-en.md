# Censimento dei nomi ancora in inglese nell'interfaccia italiana

Branch `claude/censimento-nomi-en` da `origin/lavoro/migliorie-6` (2e7e95ed2). Solo misura e report: nessuna traduzione, nessun codice dell'app. Data: 2026-11-25.

## Metodo
Un test temporaneo di sola lettura (scritto in `src/utils`, che scrive solo nello scratchpad, poi tolto: nessun file di codice nel diff) conta, per categoria, le voci il cui nome in italiano, **come lo mostra l'app**, è uguale all'inglese (senza distinzione di maiuscole) o vuoto. «Come lo mostra l'app» per categoria:
- talenti, incantesimi, azioni, armi, armature, scudi, equipaggiamento, background, condizioni: `nameIt` dei caricatori di `pf2e-loader.ts` (che applicano `getContentNameIt`: mappe di `translations.ts` e `src/data/i18n/*.it.json`); condizioni anche `getConditionNameIt`;
- ascendenze, retaggi, classi: `ancestryTranslations`, `heritageTranslations`, `classTranslations` di `translations.ts` (i caricatori non mettono `nameIt` su queste: l'app le legge dalle mappe);
- privilegi di classe: i nomi dei file grezzi di `class-features/` (882 nomi distinti) con `getClassFeatureNameIt` e, in subordine, `getContentNameIt('feat', …)`;
- divinità: `nameIt` di `getDeities()` (`DEITY_NAME_IT`); effetti della libreria: `effectNameIt`; tratti: tutti gli slug usati da talenti, incantesimi, azioni, armi, armature ed equipaggiamento, con `traitNameIt` e `traits.*` di `it.ts`, tolti i parametri (`deadly-d8` → `deadly`, `versatile-p` → `versatile`, `additive2` → `additive`).
**Nomi propri invariati (stima)**: non esiste un elenco unico. Ho usato un'euristica ricavata dai dati: una parola inglese è «traducibile» se compare in almeno un nome già tradotto la cui resa non la contiene (8.651 parole: «fire», «strike», «guardian»…). Un nome uguale all'inglese è «probabilmente inglese» se contiene almeno una parola traducibile (esclusi articoli e preposizioni), altrimenti «probabilmente nome proprio» (Goblin, Aklys, Abadar, Suplex…). Il risultato è una stima: i falsi positivi si vedono negli esempi (Ranger, «Agile»: in italiano restano uguali; epiteti di divinità).
**Description**: per le categorie che hanno `descriptionIt`, si contano le voci con nome IT diverso dall'inglese, descrizione inglese presente e `descriptionIt` assente.

## Tabella (voci distinte)
| Categoria | Totale | Tradotti | Uguali all'inglese (di cui vuoti) | Prob. nomi propri | Prob. inglese (nomi base distinti) | Nome IT ma description solo EN |
|---|---|---|---|---|---|---|
| Talenti | 6.486 | 6.468 | 18 (0) | 17 | 1 (1) | 0 / 6.468 |
| Incantesimi | 2.036 | 2.026 | 10 (0) | 10 | 0 | 0 / 2.026 |
| Azioni | 594 | 569 | 25 (23) | 2 | 23 (23) | 2 / 569 |
| Armi | 1.032 | 962 | 70 (0) | 69 | 1 (1) | 0 / 962 |
| Armature | 222 | 218 | 4 (0) | 4 | 0 | 0 / 218 |
| Scudi | 129 | 128 | 1 (0) | 1 | 0 | 0 / 128 |
| Equipaggiamento | 4.626 | 4.610 | 16 (0) | 15 | 1 (1) | **89** / 4.610 |
| Ascendenze | 54 | 24 | 30 (0) | 30 | 0 | 24 / 24 (*) |
| Retaggi | 357 | 344 | 13 (0) | 13 | 0 | (**) |
| Background | 547 | 544 | 3 (1) | 2 | 1 (1) | 0 / 544 |
| Classi | 29 | 27 | 2 (0) | 1 | 1 (1) | 0 / 27 |
| Condizioni | 43 | 43 | 0 | 0 | 0 | 0 / 43 |
| Divinità | 483 | 2 | 481 (481) | 403 | 78 (75) | — |
| Effetti della libreria | 408 | 408 | 0 | 0 | 0 | — |
| Privilegi di classe | 882 | 545 | 337 (333) | 38 | 299 (273) | **127** / 545 |
| Tratti | 380 | 286 | 94 (80) | 55 | 39 (39) | — |
| **Totale** | **18.308** | **17.204** | **1.104** | **660** | **444 (415 nomi base distinti)** | |
(*) Ascendenze: le 24 tradotte hanno `descriptionIt` assente nella mappa `ancestryTranslations`; le descrizioni delle ascendenze potrebbero venire da un'altra fonte (da verificare nel browser). (**) I retaggi non hanno `descriptionIt` nella mappa. Le colonne «(0)» sono i nomi senza alcuna resa; le divinità non hanno quasi nulla in `DEITY_NAME_IT` perché sono nomi propri.
Lettura: **il 94 % dei nomi (17.204 su 18.308) è tradotto**; dei 1.104 uguali all'inglese circa 660 sono probabilmente nomi propri.

## Esempi (10 per categoria; «P» = probabile nome proprio, «E» = probabile inglese)
- **Talenti**: P: Adhyabhau, Cel Rau, Ru-shi, Straveika, Suli-jann, Svetocher, Suplex, Ponpoko, Megavolt, Tunnel; E: Glamour.
- **Incantesimi**: P: Allegro, Cornucopia, Déjà Vu, Schadenfreude, Paranoia, Geas, Geyser, Glossolalia, Clone, Avatar; E: nessuno.
- **Azioni** (23 senza resa): Alley-Oop, Command a Construct, Flowing Engulf, For My House!, Hellbreaker Strike, Invoke Infernal Bargain / Flames / Focus / Potency, Liberate Self, Overflowing Blade, Part the Veil, Primal Howl, Puncture Flesh, Rouse the World, Scout, Shift Spell, Size Up, Solitary Invocation, Surprising Anatomy, Swing the Censer, Twist Design, Warding Shift. P: Adopt Persona, Jumping Jenny.
- **Armi**: P: Aerekostes, Aklys, Ankylostar, Azarim, Bola, Boomerang, Buugeng, Callooh Callay, Chakram, Chakri; E: Chakri (Lost Omens).
- **Armature**: Gi, Niyaháat, Sankeit, O-Yoroi (tutti nomi propri). **Scudi**: Klar.
- **Equipaggiamento**: P: Artifex Telluria, Belladonna, Blakenshipper, Cytillesh, Euphorium, Festrem Mortu, Grolna, Krasovnatype, Malachite, Panacea; E: Mobile.
- **Ascendenze**: P: Anadi, Athamaru, Azarketi, Bugbear, Conrasu, Fetchling, Ghoran, Goblin, Goloma, Gremlin.
- **Retaggi**: P: Aiuvarin, Ardande, Athamasi, Dhampir, Dromaar, Fadrim, Lethoci, Naari, Oread, Suli.
- **Background**: P: Curandero, Detective; E: Demon Slayer. **Classi**: P: Magus; E (falso positivo probabile): Ranger.
- **Condizioni** ed **effetti della libreria**: nessuna voce in inglese.
- **Divinità**: P: Aakriti, Abadar, Abraxas, Abrogail, Acavna, Achaekek, Adanye, Aegirran, Aerekostes, Aesocar; E (epiteti/titoli, 75 distinti): Black Butterfly, Breath of the Endless Sky, Children of the Night, Conqueror Worm, Cosmic Caravan, Esoteric Order of the Palatine Eye, Essence Dancers, Eyes That Watch, Faith in the Fallen, Fortune's Fate.
- **Privilegi di classe**: P: Alertness, Ancestors, Baba Yaga, Battledancer, Cobyslarni, Cosmos, Custodian of Groves and Gardens, Desecration, Desynchronized Motions, Energetic Meltdown; E: Advanced Vials (Bomber / Chirurgeon / Mutagenist / Toxicologist), Alchemical Alacrity, Alchemical Sciences Methodology, Alchemist Armor Expertise (Level 13), Alchemist Armor Mastery (Level 19), All-Consuming Hunger, Anathema (Cleric). Altri: Bloodline: Imperial, Deific Weapon, Flame Order, Improved Evasion, Noble Branch, Second Doctrine (Cloistered Cleric), Psychopomp Eidolon.
- **Tratti** (39): evolution, nephilim, beastkin, undine, dragonblood, awakened-animal, runesmith, modification, duskwalker, apparition, reflection, necromancer, sylph, hungerseed, reincarnated, invocation, true-name, ikon, deviant, pervasive-magic, oath, psyche, bravado, circus, composite, brandish, social, reckless, wandering, thrall, transcendence, composition, hex, impossible, contingency, trial, incarnate (alcuni, come «agile», sono già uguali in italiano). P: dhampir, halfling, wayang, leshy, vishkanya, hobgoblin, azarketi, ardande, anadi, ghoran.

## Description in inglese con nome italiano
- Equipaggiamento: **89** oggetti con nome italiano e description solo inglese (su 4.610).
- Privilegi di classe: **127** su 545 con nome italiano (`CLASS_FEATURE_DESCRIPTIONS_IT` copre il resto).
- Azioni: 2 su 569. Talenti, incantesimi, armi, armature, scudi, background, classi, condizioni: 0 (la loro description IT esiste per ogni voce tradotta nel nome).
- Ascendenze (24 / 24 dalla mappa) e retaggi: da verificare nel browser (potrebbero usare altre fonti).

## Stima del lavoro (nomi davvero nuovi da far approvare)
Escludendo i nomi propri probabili (~660) e contando i nomi base distinti:
| Categoria | Da approvare (stima) | Note |
|---|---|---|
| Privilegi di classe | **~270** (273 nomi base) | il grosso: nomi di archetipi/ibridi/livelli con qualificatori («Advanced Vials (Bomber)», «Alchemist Armor Mastery (Level 19)»): tradotti per famiglia con un solo schema, molti collassano in ~100-150 voci vere |
| Divinità | ~75 (epiteti e titoli) | oppure lasciarli invariati come nomi propri: scelta dell'utente |
| Tratti | ~25-39 | alcuni sono nomi propri o già uguali in italiano (agile) |
| Azioni | 23 | tutte nuove (Invoke Infernal …, Scout, Size Up, …) |
| Talenti, equipaggiamento, background, classi, armi | 1 ciascuna (Glamour, Mobile, Demon Slayer, Ranger?, Chakri (Lost Omens)) | quasi tutte forme sul limite |
| **Totale** | **~330-410 voci**, di cui realisticamente **~150-250** da portare all'utente dopo averle raggruppate per famiglia | |
Più 89 + 127 + 2 description (equipaggiamento, privilegi, azioni) da tradurre (lavoro di testo, non di approvazione di termini).

## Limiti e controlli
- L'euristica «traducibile» è statistica: la categoria divinità e i tratti hanno falsi positivi (epiteti, nomi di ascendenze); i conteggi «probabile nome proprio» vanno presi come ordine di grandezza.
- Non misurati: i nomi inglesi nei testi di descrizione, il sistema delle creature (testi bestiario/evocazioni) e le chiavi UI di `it.ts`; l'app può mostrare un nome inglese anche dove la mappa ha una resa (casi di ricerca/filtro).
- Checklist 1-16: nessun codice di app toccato; le voci non si applicano. Nessuna guardia con lista chiusa aggiunta (la misura è un'istantanea).
- Verifiche: nessuna modifica a `src/`; il test di misura era temporaneo e non è nel diff.
