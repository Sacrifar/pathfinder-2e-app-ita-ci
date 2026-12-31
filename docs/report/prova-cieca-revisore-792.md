# Prova cieca: revisione esaustiva della PR #792 (punta a2016d8c6)

- Oggetto: `git diff 5613a7a668ead5fc7c067e724c130e222ef01985 a2016d8c6 -- src` (10 file, 1211 righe).
- Inizio: 2026-12-15 02:27. Revisore: sessione delegata Claude (Opus 5.5) con subagenti per i blocchi di talenti.
- Stato: CHIUSO. 26 rilievi (0 alta, 1 media, 20 bassa, 5 cosmetica), 5 dubbi; 458 voci su 458.

## Regole della prova cieca: cosa ho letto

- File della PR letti solo con `git show a2016d8c6:<file>`, copiati in `scratchpad/punta/` e letti da lì (mai da `src/certificazione` del worktree, che è su un branch successivo).
- Letto anche `docs/certificazione/atteso-ladro-bardo.md` **alla punta** (`git show a2016d8c6:`), il documento dello schema scritto dall'autore.
- Di `docs/report/cert-atteso.md` ho visto solo il nome (comparso in un `git ls-tree` alla punta), non l'ho aperto.
- Non aperti: commit dopo la punta, `docs/report/revisione-792*`, `docs/certificazione/prova-metodo.md`, lo scratchpad del coordinatore, la cartella note condivisa.
- Dati Foundry letti alla punta: `git archive a2016d8c6` di feats, class-features, spells, actions, classes, journals, deities estratto in `scratchpad/punta/src/data/pf2e` e letto da lì. Test non lanciati (girerebbero sui file del worktree, non della punta).
- Grep e script solo su `scratchpad/punta`, sui manuali .txt e su `docs/QA-PLAYBOOK.md`, `docs/LEZIONI-AGENTI.md` del worktree; mai su `src/certificazione` o `docs/report` del worktree.
- Web: AoN letto con WebFetch dai subagenti (Feats 4933, 4952, 4957, 4962, 4967, 1151, 1249, 7234, 5099, 9013, indice di ricerca) e da me con l'agente web-fetch (Feats 4952).

## Denominatore (voci da controllare)

| Blocco | Voci |
|---|---|
| comune.json | 33 (bonus di competenza, 17 formule, già addestrato, abilità, Lore, caratteristiche, 11 ranghi occulti) |
| rogue.json | 84 |
| bard.json | 74 |
| talenti (5 file) | 226 |
| test | 33 (atteso.test.ts) + 8 (talenti.test.ts) |

## comune.json (33 voci su 33)

Fonte: `PF 2e - Player Core.txt`, righe citate in `source` lette una per una; conteggi occulti ricalcolati con uno script mio sui dati della punta.

| Voce | Esito |
|---|---|
| proficiencyBonus | ok (30766-30772) |
| maxHP | ok come formula; la fonte 2680-2686 parla di come si sale di livello e non dà la formula (va bene come rimando, non come prova) |
| armorClass | ok (31073-31077) |
| perception | ok (35457) |
| fortitude, reflex, will | ok (31070) — 3 voci |
| skill | ok (17498-17500); la nota sulla penalità di armatura è giusta |
| statisticDC | ok |
| classDC | ok (34920, 35050) |
| spellDC, spellAttack | ok (31040-31050) — 2 voci |
| meleeAttack | ok; «se più alto» è una lettura (il manuale dice «optionally»), innocua |
| rangedAttack | ok |
| meleeDamage | ok (31257-31262) |
| rangedDamage | ok: lancio = For, propulsive = metà For se positiva, intera se negativa |
| halfLevelRank | ok (7711-7717) |
| attributeBoost | ok (12959-12963) |
| alreadyTrained | ok (2363-2367, 7445-7449) |
| skills | ok (16) |
| loreNote | ok |
| attributes | ok |
| occultSpellLists (11 ranghi) | ok: ricalcolati, coincidono tutti (trucchetti 36/35 … 10° 9/8) — 11 voci |

Rilievi: nessuno.

## rogue.json (84 voci su 84)

Voci: `class` 1, `base` 5, livelli 20, sottoclassi 6, situazioni 18, archetipi esclusi 3, interpretazioni 2, `choiceLists` 27 (rackets 1, dediche 11, debilitazioni 15), `subclassTag`/`classArchetypes` 2.
Fonti: Player Core .txt 12826-13120 (competenze, avanzamento, racket, privilegi), dati della punta (`classes/rogue.json`, privilegi, `actions/class/rogue/*`), War of Immortals .txt 2640-2701.

| Voce | Esito |
|---|---|
| class, base (PF 8, Des, Furtività + 7+Int, CD di classe, aumenti) | ok — 6 voci |
| Livelli (privilegi, slot di talento, aumenti, gradi, furtivo, specializzazione, maxSkillRank, saveUpgrades, scelte), una voce per livello | L1 ok; L2 ok; L3 ok; L4 ok; L5 ok; L6 ok; L7 ok; L8 ok; L9 ok; L10 ok; L11 ok; L12 ok; L13 ok; L14 ok; L15 ok; L16 ok; L17 ok; L18 ok; L19 ok; L20 ok. Gradi e privilegi coincidono col .txt 12990-13117 (Weapon Tricks 5, Evasive Reflexes 7, Rogue Resilience 9, Rogue Expertise 11, Greater Rogue Reflexes/Light Armor Expertise/Master Tricks/Perception Legend 13, Double Debilitation/GWS 15, Agile Mind 17, Light Armor Mastery/Master Strike 19); furtivo 1d6/2d6/3d6/4d6 a 1/5/11/17 |
| subclasses: Mastermind | ok (12905-12913) |
| subclasses: Ruffian | **R-ROG-1** (sotto) |
| subclasses: Scoundrel, Thief | ok — 2 voci |
| subclasses: Eldritch Trickster | ok sul JSON (APG .txt assente) |
| subclasses: Avenger | ok (WoI 2654-2683: abilità, armi preferite 1/5/13, armatura media, Hunt Prey, talenti aggiuntivi 4/6/12/14/16, dedica al 2°) |
| situations (18) | sneak-attack ok; surprise-attack ok; deny-advantage ok; weapon-tricks ok; evasive-reflexes ok; rogue-resilience ok; debilitating-strike ok; greater-rogue-reflexes ok; agile-mind ok; master-strike **R-ROG-2**; thief ok; ruffian (specializzazione critica) ok; scoundrel ok; mastermind ok; avenger (furtivo con l'arma preferita, D1) ok; ruffian (armi del furtivo) ok; avenger (specializzazione critica) ok; hunt-prey ok |
| excludedClassArchetypes (3) | elemental-magic ok; flexible-spell-preparation ok; wellspring-magic ok |
| interpretations (2) | maxSkillRank ok; classFeatOptions ok |
| choiceLists.rackets | ok |
| choiceLists.eldritchDedications (11) | animist ok; bard ok; cleric ok; druid ok; magus ok; oracle ok; psychic (Int o Car) ok; sorcerer ok; summoner ok; witch ok; wizard ok |
| choiceLists.debilitations (15) | speed-penalty ok; enfeebled ok (base: Player Core 13060-13063 e `actions/class/rogue/debilitating-strike.json`); weakness ok; clumsy ok; prevent-reactions ok; prevent-flanking ok; precision-damage ok; off-guard ok; reduce-cover ok; stupefied ok; prevent-step ok; weakness-heartless ok; frightened ok; bloody **R-ROG-3**; critical ok |

- **R-ROG-1 [bassa]** `subclasses[ruffian].classFeats` non ha **Ambushing Knockdown** (`ambushing-knockdown`, liv. 8, uncommon, Pathfinder #159), il cui prerequisito nei dati è «Ruffian Rogue», non «Ruffian racket». La voce in `talenti/rogue-8-20.json` copia il prerequisito giusto, ma l'elenco dei talenti aperti dal Ruffian è incompleto. Scenario: il banco, leggendo `classFeats`, non si aspetta che l'app limiti questo talento ai soli Ruffian (o lo conta come estraneo). Il test non lo vede (vedi T-4).
- **R-ROG-2 [bassa]** `situations[master-strike]`: «enfeebled 2» senza durata. Il testo (`actions/class/rogue/master-strike.json`) dice «until the end of your next turn». Scenario: un'app che lascia l'indebolito 2 senza scadenza passa il confronto col testo dell'atteso.
- **R-ROG-3 [cosmetica]** `choiceLists.debilitations[bloody]`: «3d6 bleed damage», mentre D9 e la voce del talento scrivono «persistent». Non è un errore di regola (il sanguinamento è sempre persistente, Player Core .txt 31455 e glossario 34923), ma la tabella dice due cose diverse dello stesso effetto e D9 presenta come divergenza tra fonti ciò che non lo è.

## bard.json (74 voci su 74)

Voci: `class` 1, `base` 10 (6 campi, `focus` 4: regola, rango, 2 incantesimi), `slotArrayOrder` 1, livelli 20, muse 6, situazioni 5, `classArchetypes` 1, esclusi 2, interpretazioni 5, `choiceLists` 22 (muse 1, focus 12, composizione 9), `subclassTag` 1.
Fonti: Player Core .txt 7594-8040 (competenze, avanzamento, tabella degli slot cella per cella, muse, privilegi, Magnum Opus), dati della punta, Secrets of Magic (Wellspring Magic nel JSON).

| Voce | Esito |
|---|---|
| class, base (PF 8, Car, Occultismo+Esibizione+4+Int, CD, aumenti, occulto spontaneo) | ok — 7 voci |
| base.focus (regola, rango, Courageous Anthem trucchetto, Counter Performance incantesimo) | ok — 4 voci |
| slotArrayOrder | ok |
| Livelli, una voce per livello | L1 ok; L2 ok; L3 ok; L4 ok; L5 ok; L6 ok; L7 ok; L8 ok; L9 ok; L10 ok; L11 ok; L12 ok; L13 ok; L14 ok; L15 ok; L16 ok; L17 ok; L18 ok; L19 ok; L20 ok. Slot e trucchetti come la tabella del .txt (7742-7775), repertorio, Reflex Expertise 3, Expert Spellcaster 7, Fortitude Expertise/Performer's Heart 9, Bard Weapon Expertise/Perception Mastery 11, Light Armor Expertise/Weapon Specialization 13, Master 15, Greater Performer's Heart 17, Legendary/Magnum Opus 19 (10° rango: 2 incantesimi, 1 slot) |
| muse: Enigma | **R-BAR-1** (sotto) |
| muse: Maestro, Polymath, Warrior, Trickster, Zoophonia | ok — 5 voci (talento e incantesimo di musa dal .txt 7826-7878 e dai JSON) |
| situations (5) | courageous-anthem ok; counter-performance ok; bard-weapon-expertise ok (7933-7944); performers-heart ok; greater-performers-heart ok |
| classArchetypes: Wellspring Magic | ok (−1 slot per rango, −1 trucchetto, prova piatta CD 6 all'iniziativa: JSON `wellspring-magic` e Secrets of Magic .txt 21476-21500); dubbi D-4 e D-5 |
| excludedClassArchetypes (2) | elemental-magic ok; flexible-spell-preparation ok |
| interpretations (5) | signatureSpells ok (lettura difendibile: «for each spell rank you have access to», .txt 7911); maxSkillRank ok; zoophonia ok; classFeatOptions ok; classDC ok |
| choiceLists.muses | ok |
| choiceLists.focusSpellFeats (12) | hymn-of-healing ok; lingering-composition ok; loremasters-etude ok; fortissimo-composition ok; songbirds-call ok; ode-to-ouroboros ok; symphony-of-the-unfettered-heart ok; theatrical-throwdown ok; soothing-ballad ok; fatal-aria ok; pied-piping ok; song-of-the-fallen ok |
| choiceLists.compositionCantripFeats (9) | song-of-strength ok; uplifting-overture ok; rallying-anthem ok; triple-time ok; dirge-of-doom ok; song-of-marching ok; house-of-imaginary-walls ok; silvers-refrain ok; allegro ok (nessun talento da bardo insegna un incantesimo con altra formulazione: sonda sui dati) |

- **R-BAR-1 [bassa]** `subclasses[enigma].trainedSkills.fixed` = `["bardic-lore"]`, mentre la voce del talento Bardic Lore usa `lore:bardic` e `comune.json` non ha `bardic-lore` tra le abilità. Scenario: chi confronta le abilità addestrate della musa con la scheda cerca un'abilità `bardic-lore` che non esiste con quel nome; le due tabelle della stessa PR chiamano la stessa Lore in due modi.

Nota fuori perimetro (dati, non atteso): `spells/focus/bard/theatrical-throwdown.json` ha livello 1, Feybound .txt lo stampa FOCUS 5 (segnalato dal subagente del blocco 6-10).

## talenti (226 voci su 226)

Metodo: 7 subagenti (Opus) a blocchi di 22-45 voci, con lo stesso brief: per ogni voce la description completa e le `rules` del JSON della punta (script `dump.cjs`) e il talento nel .txt (Player Core, Player Core 2, War of Immortals, High Seas, Firebrands, Howl of the Wild, Feybound, Secrets of Magic, Dark Archive…). Dove il .txt manca (APG, Core Rulebook, Adventure Path) hanno usato il JSON e in qualche caso AoN. Ho ricontrollato io sulla description **ogni** rilievo prima di contarlo (uno scartato: `reconstruct-the-scene`, vedi D-1).

Controlli miei oltre ai subagenti:
- **Passata meccanica sulle 226 voci** (`scratchpad/punta/passata.cjs`) per i criteri che un subagente aveva trovato solo nel suo blocco: tratti limitanti del JSON assenti dalla voce (flourish, incapacitation, press, open, stance, fortune, misfortune), frequenza del talento o dell'azione concessa assente, tipo d'azione del JSON contro `added`, gradi fissi scritti in `situational`, filtri di sottoclasse senza esclusione degli archetipi di classe. Esiti nuovi: `inspired-stratagem` (T-ROG-4), `earworm` (si aggiunge a D-1); confermati T-ROG-2, T-BAR-1, T-DED-1, T-DED-2; nessun altro filtro da correggere (ordini del Druido, misteri dell'Oracolo, eidolon, menti dello Psichico non hanno varianti da archetipo di classe nei dati; Sorcerer e Witch escludono già). Il tratto fortune di `loremasters-etude` sta sull'incantesimo concesso: non è un rilievo.
- **20 voci rifatte da me**, scelte tra le più complesse (delta o scelte non vuote, scala per livello, AP senza .txt) nei blocchi chiusi più in fretta: nimble-dodge, mobility, analyze-weakness, twin-feint, scouts-warning, dread-striker, minor-magic, strong-arm, poison-weapon, soulsight-bard, steady-spellcasting, harmonize, assured-knowledge, eclectic-skill, faceless-trickster, accompany, know-it-all, unusual-composition, fortissimo-composition, ode-to-ouroboros. **Nessuna è cambiata.**
- `inspired-stratagem` verificato su AoN (Feats 4952, web-fetch): nessuna frequenza.

Limiti dichiarati dai subagenti: nel blocco Bardo 1-4, dei 7 incantesimi concessi è stata letta la description completa nel JSON ma del .txt solo intestazione e tratti, e Player Core 2 non è stato aperto (Reach Spell e Cantrip Expansion letti nel Player Core). Voci senza .txt, controllate su JSON (e in parte AoN): battle-assessment, magical-trickster, minor-magic, slice-and-swipe, strong-arm, ambushing-knockdown, subtle-shank, deny-support, loaner-spell, eldritch-debilitations, chaotic-spell, silvers-refrain, song-of-the-fallen, ringmasters-introduction, head-of-the-night-parade e 6 voci APG/AP del blocco Ladro 12-20.

Una riga per voce (ordine dei file):

- talenti/rogue-1-6.json (45): nimble-dodge: ok; overextending-feint: ok; plant-evidence: ok; trap-finder: ok; tumble-behind-rogue: ok; twin-feint: ok; youre-next: ok; brutal-beating: ok; clever-gambit: ok; distracting-feint: ok; fanes-fourberie: ok; minor-magic: ok; mobility: ok; quick-draw: ok; strong-arm: ok; unbalancing-blow: ok; underhanded-assault: ok; battle-assessment: ok; devrins-dazzling-diversion: ok; dread-striker: ok; haft-striker-stance: ok; head-stomp: ok; magical-trickster: ok; mug: ok; poison-weapon: ok; predictable: ok; reactive-pursuit: ok; sabotage: **T-ROG-1**; scoundrels-surprise: ok; scouts-warning: ok; the-harder-they-fall: ok; twin-distraction: ok; analyze-weakness: ok; anticipate-ambush: dubbio D-1; far-throw: ok; fog-cloak: ok; gang-up: ok; light-step: ok; shove-down: ok; skirmish-strike: ok; slice-and-swipe: ok; sly-disarm: ok; stellas-stab-and-snag: ok; twist-the-knife: ok; watch-your-back: ok
- talenti/rogue-8-20.json, livelli 8-10 (29): ambushing-knockdown: ok (la voce è giusta; l'elenco del Ruffian no, R-ROG-1); blind-fight: ok; bullseye: ok; delay-trap: ok; improved-poison-weapon: ok; inspired-stratagem: **T-ROG-4**; loaner-spell: ok; nimble-roll: ok; opportune-backstab: ok; predictive-purchase-rogue: ok; ricochet-stance-rogue: ok; sawtooth-grapple: ok; sidestep: ok; sly-striker: ok; subtle-shank: **T-ROG-2**; swipe-souvenir: ok; tactical-entry: ok; dazzling-display: ok; deny-support: ok; eldritch-debilitations: ok; haft-beatdown: ok; heartless-debilitations: ok; methodical-debilitations: ok; nimble-strike: ok; precise-debilitations: ok; sneak-adept: ok; tactical-debilitations: ok; vicious-debilitations: ok
- talenti/rogue-8-20.json, livelli 12-20 (35): bloody-debilitation: ok; coordinated-distraction: ok; critical-debilitation: ok; deadly-poison-weapon: ok; fantastic-leap: ok; felling-shot: ok; preparation: ok; reactive-interference: ok; ricochet-feint: ok; spring-from-the-shadows: ok; defensive-roll: ok; instant-opening: ok; leave-an-opening: ok; sense-the-unseen: ok; stay-down: ok; blank-slate: ok; cloud-step: ok; cognitive-loophole: ok; cutthroat-grapple: ok; dispelling-slice: ok; perfect-distraction: ok; reconstruct-the-scene: dubbio D-1; steal-spell: ok; swift-elusion: ok; implausible-infiltration: ok; implausible-purchase-rogue: ok; powerful-sneak: ok; sanguine-evasion: ok; tricksters-ace: ok; enduring-debilitation: ok; extradimensional-stash: ok; hidden-paragon: ok; impossible-striker: ok; reactive-distraction: ok; steal-essence: **T-ROG-3**
- talenti/bard-1-8.json, livelli 1-4 (32): bamboozling-performance: ok; bardic-lore: **T-BAR-1**; hymn-of-healing: ok (dubbio D-3); lingering-composition: ok (dubbio D-3); martial-performance: ok; reach-spell: ok; versatile-performance: ok; well-versed: ok; zoophonic-communication: ok; bestial-snarling: ok; cantrip-expansion: ok; directed-audience: ok; double-take: ok; emotional-push: ok; esoteric-polymath: ok; loremasters-etude: ok (dubbio D-3); multifarious-muse: ok; reliable-squire: ok; song-of-strength: ok; uplifting-overture: ok; combat-reading: ok; courageous-advance: ok; in-tune: ok; inspiring-resilience: ok; masquerade-of-seasons-stance: ok; melodious-spell: ok; misdirecting-composition: ok; rallying-anthem: ok; ritual-researcher: ok; triple-time: ok; versatile-signature: ok; zoophonic-composition: ok
- talenti/bard-1-8.json livelli 6-8 e bard-10-20.json livello 10 (30): assured-knowledge: ok; defensive-coordination: ok; dirge-of-doom: ok; educate-allies: ok; harmonize: ok; pirouette: ok; song-of-marching: ok; steady-spellcasting: ok; accompany: ok; call-and-response: ok; chaotic-spell: ok; ears-of-the-forest: ok; eclectic-skill: ok; faceless-trickster: ok; fortissimo-composition: ok; grand-dance: ok; helts-spelldance: ok; know-it-all: ok; reflexive-courage: ok; songbirds-call: ok; soulsight-bard: ok; annotate-composition: ok (dubbio D-1); courageous-assault: ok; house-of-imaginary-walls: ok; just-a-flesh-wound: ok; ode-to-ouroboros: ok; quickened-casting: ok; symphony-of-the-unfettered-heart: ok; theatrical-throwdown: ok; unusual-composition: ok
- talenti/bard-10-20.json, livelli 12-20 (34): chorus-companion: ok; eclectic-polymath: ok; enigmas-knowledge: ok; inspirational-focus: ok; reverberate: ok; shared-assault: ok; shared-sight: ok; silvers-refrain: ok; allegro: ok; earworm: ok (dubbio D-1); infectious-joke: ok; musical-summons: ok; soothing-ballad: ok; triumphant-inspiration: ok; true-hypercognition: ok; vigorous-anthem: ok; courageous-onslaught: ok; effortless-concentration: ok; resounding-finale: ok; studious-capacity: ok; all-in-my-head: ok; deep-lore: dubbio D-2; discordant-voice: ok; eternal-composition: ok; impossible-polymath: ok; pack-performance: ok; fatal-aria: ok; head-of-the-night-parade: ok; perfect-encore: ok; pied-piping: ok; ringmasters-introduction: ok; song-of-the-fallen: ok; symphony-of-the-muse: ok; ultimate-polymath: ok
- talenti/dedizioni.json (22): twin-takedown: ok; animist-dedication: **T-DED-1**; bard-dedication: ok; cleric-dedication: ok; druid-dedication: ok; magus-dedication: ok; oracle-dedication: ok; psychic-dedication: ok; sorcerer-dedication: ok; summoner-dedication: ok; witch-dedication: ok; wizard-dedication: **T-DED-2**; avenger-dedication: ok; zealous-inevitability: ok; silence-the-profane: ok; shadow-of-death: ok; twin-riposte: ok; twin-parry: ok; slay: ok; second-sting: ok; improved-twin-riposte-fighter: ok; wellspring-mage-dedication: ok

Rilievi:

- **T-BAR-1 [media]** `bardic-lore`: il passaggio a esperto con Occultismo leggendario è un grado fisso (rule `ActiveEffectLike` con `rank: match(when(gte(occultism.rank, 4), 2), 1)`, attributo `int`; Player Core .txt 8029-8040), ma la voce lo mette in `situational`, che per lo schema «non entra mai nei numeri fissi», e `trainedSkills` dice solo grado 1. Scenario: Bardo Enigma con Occultismo leggendario (dal 15°): l'app che mostra Bardic Lore esperto, giusta, risulta rossa; quella che non la alza mai risulta verde.
- **T-ROG-1 [bassa]** `sabotage`: `when` limita il bersaglio a un oggetto «held by» una creatura; il testo dice che la creatura «wields or carries» (anche riposto). Player Core .txt 13390-13400. Scenario: il banco accetta un'app che rifiuta gli oggetti trasportati ma non impugnati.
- **T-ROG-2 [bassa]** `subtle-shank`: manca il tratto flourish (JSON `traits: flourish, rogue`), che nelle altre voci del file sta nel `when` (Preparation, Spring from the Shadows, Skirmish Strike). Scenario: un'app che non applica il limite di un'azione flourish per turno passa verde.
- **T-ROG-3 [bassa]** `steal-essence`: mancano due meccaniche: le proprietà spostate tornano subito all'oggetto se vengono controbattute; l'immunità di 24 ore di oggetto e portatore scatta col tentativo (anche fallito), mentre la voce la nomina dopo il furto riuscito. Scenario raro: un'app che dà l'immunità solo dopo il successo risulta verde.
- **T-DED-1 [bassa]** `animist-dedication`: le Lore dell'apparizione sono in `trainedSkills` come addestrate fisse, ma il testo le lega all'attunement quotidiano e le porta a esperto all'8° e maestro al 16°, scritto solo in `situational` (stesso difetto di T-BAR-1, caso più raro). War of Immortals .txt 2539-2544. Scenario: Ladro Eldritch Trickster animista dall'8°: l'app che mostra le Lore a esperto risulta rossa contro il grado 1.
- **T-DED-2 [bassa]** `wizard-dedication`: il filtro della scuola («wizard schools») non esclude le scuole degli archetipi di classe; comprende Runelord (`class-features/runelord.json`: tag `class-archetype`, «You must be a wizard», impone la sua dedica), che con la dedica non si può scegliere. Le voci di Sorcerer e Witch l'esclusione ce l'hanno. Scenario: l'app corretta mostra un'opzione in meno dell'atteso.
- **T-ROG-4 [cosmetica]** `inspired-stratagem`: la reazione concessa (`actions/class/rogue/inspired-stratagem.json`) ha nei dati `frequency: 1 per PT1H`, che né il Player Core .txt né AoN (Feats 4952) hanno. La voce, senza frequenza, è giusta, ma non ha il `divergence` che lo schema prevede per le fonti discordi. Scenario: il rosso di un'app che segue il JSON (una volta all'ora) è corretto, ma chi lo legge non trova la divergenza dichiarata.

Dubbi (non contati):

- **D-1** Tipo `activity` in `added` per talenti che il JSON dà `passive` senza costo in azioni: `anticipate-ambush` (tratto exploration), `earworm` (tratto exploration), `annotate-composition` (10 minuti), `reconstruct-the-scene` (1 minuto); `ambushing-knockdown` ha lo stesso scarto ma con `divergence`. Sono attività per le regole, quindi la scelta è difendibile; ma lo schema dice «i costi in azioni vengono dai JSON», e solo la terza ha un `divergence`. Da dichiarare una volta come convenzione. Il subagente aveva dato rilievo su `reconstruct-the-scene` (la divergence descriverebbe un conflitto che non c'è): non lo conto, perché un'attività di 1 minuto non ha glifo per natura e la divergence dice il vero.
- **D-2** `deep-lore`: «+1 per rango che puoi lanciare» comprende il 10° dal 19°? Magnum Opus (.txt 8027-8035) dice «You don't gain more 10th-rank spells as you level up». JSON e .txt coincidono: è una lettura, scritta solo in `note` e non tra le interpretazioni. Al 19°-20° il repertorio di 10° vale 2 o 3.
- **D-3** `focusPoints +1` di Hymn of Healing, Lingering Composition, Loremaster's Etude: giusto da solo, ma diventa 0 con la riserva già a 3 (tetto in `bard.json` `base.focus.poolRule`). Il banco deve applicare il tetto quando somma i `delta`, altrimenti un'app corretta risulta rossa.

Nota fuori perimetro (dati, non atteso): per la Witch Dedication i dati Foundry applicano la Patron Skill del patrono; con Choir Politic dà Society invece di Religione (unico caso su 16 patroni). Un rosso lì viene dai dati (segnalato dal subagente delle dediche, D14 dell'autore è coerente con description, manuale e AoN Feats 5099).

## Sonde sui dati (supporto al passo 2)

Script mio sui dati della punta (`scratchpad/punta/sonde.cjs`, non nel repo):

- Conteggi occulti per rango: coincidono con `comune.json`.
- Talenti da bardo che citano focus o composizione senza la frase «you learn the…»: nessuno insegna un incantesimo (Multifarious Muse concede un talento, Eternal Composition Quickened, Enigma's Knowledge un talento di abilità).
- Talenti da ladro che parlano di debilitazioni senza la frase del test: solo Enduring Debilitation, che non aggiunge opzioni.
- Prerequisiti che citano un racket o una musa non nella forma «X racket/muse»: **Ambushing Knockdown «Ruffian Rogue»** (R-ROG-1, T-4); gli altri («Esoteric Polymath», «Legendary Thief») sono talenti.
- Archetipo Wellspring Mage: oltre alla dedica ha Wellspring Control (4), Urgent Upwelling (6), Interfering Surge (12), tutti con prerequisito «Wellspring Mage Dedication» (D-4).
- Nessun nome di privilegio doppio tra quelli che il test cerca per nome.

## Dubbi su bard.json (non contati)

- **D-4** `classArchetypes[wellspring-magic]` non ha `archetypeFeats`, mentre l'Avenger elenca i suoi: mancano Wellspring Control (4), Urgent Upwelling (6), Interfering Surge (12), tutti con prerequisito «Wellspring Mage Dedication», e quindi mancano anche dall'atteso per talento. Il perimetro però è dichiarato dall'autore («i talenti dell'Avenger e Wellspring Mage Dedication»), quindi non lo conto: lo segnalo come incoerenza da decidere. Il test `talenti.test.ts` costruisce il perimetro da questi elenchi della tabella, quindi non potrebbe accorgersene comunque.
- **D-5** Secrets of Magic .txt (riga ~21448) dà a Wellspring Magic «Rarity: Rare»; il JSON lo dà `common` e `bard.json` lo ammette senza parlare di accesso. Da verificare su AoN prima di chiamarlo rilievo.

## Test (41 su 41)

Per ogni test: quale guasto realistico della tabella o dei dati lo lascia verde. Non conto i limiti che l'autore dichiara in «Cosa il test non copre» (`docs/certificazione/atteso-ladro-bardo.md`: contenuto di `delta`/`situational`/`choices`, testo delle situazioni, `effects`, `slotModifier`, formule di `comune.json`, ecc.).

### atteso.test.ts (33: 11 × 2 classi + 7 Ladro + 4 Bardo)

| Test | Esito |
|---|---|
| intestazione, PF, chiave, abilità (×2) | **T-1** |
| privilegi per livello (×2) | ok (nessun nome doppio tra i privilegi cercati per nome) |
| slot di talento e aumenti (×2) | ok (gli aumenti di caratteristica sono una regola fissa, dichiarato) |
| gradi di competenza cumulati (×2) | ok come controllo di trascrizione; li ho verificati anche sul manuale |
| tiri salvezza e specializzazione (×2) | ok |
| talenti di classe disponibili (×2) | ok |
| sottoclassi (×2) | **T-2** |
| talenti legati alla sottoclasse (×2) | **T-4** |
| archetipi di classe senza tratto (×2) | **T-3** |
| ogni coppia slug + _id (×2) | **T-5** |
| talenti comuni al 20° (×2) | ok |
| dadi di Attacco Furtivo | ok |
| talenti che aggiungono debilitazioni | ok (sonda: nessuna formulazione sfuggita) |
| debilitazioni contro debilitating-strike.json | **T-12** |
| rankOverlay | ok |
| abilità dell'Avenger | ok |
| situazioni rimandano a un privilegio | **T-6** |
| dediche dell'Eldritch Trickster | **T-7** |
| slot per rango dal journal | ok (fonte indipendente, cella per cella) |
| repertorio, trucchetti, distintivi | **T-8** |
| talenti da bardo che insegnano focus/composizione | ok (sonda: nessuna formulazione sfuggita) |
| riserva di focus | **T-9** |

- **T-1 [bassa]** non controlla `base.spellcasting` (tradizione, caratteristica, tipo), `classDCKey`, `firstLevelBoosts`. Guasto verde: `"tradition": "arcane"` nel Bardo.
- **T-2 [bassa]** `trainedSkills.fixed` è controllato in un solo verso (`toContain` delle abilità delle `rules`); `chooseOne` del Mastermind e le abilità senza regola non lo sono. Guasto verde: Scoundrel con `fixed: ["deception", "diplomacy", "stealth"]`, o Mastermind con `chooseOne` senza Religione.
- **T-3 [bassa]** confronta l'unione di ammessi ed esclusi, non la ripartizione. Guasto verde: Wellspring Magic spostato tra gli esclusi del Bardo (o tra gli ammessi del Ladro).
- **T-4 [bassa]** cerca solo la stringa esatta «X racket» / «X muse»: Ambushing Knockdown («Ruffian Rogue») sfugge, quindi R-ROG-1 resta verde.
- **T-5 [bassa]** controlla che la coppia esista, non che sia della cosa giusta. Guasto verde: nel Maestro scambiare gli `id` del talento e dell'incantesimo Lingering Composition (stesso slug, `sVjATEo8eqkAosNp` e `irTdhxTixU9u9YUm`); o Hunt Prey col privilegio del Ranger al posto dell'azione.
- **T-6 [bassa]** controlla solo che `source` esista; `from` (livello) non è confrontato col livello del privilegio, che è nei dati. Guasto verde: `evasive-reflexes` con `from: 5`. (Il testo non controllato è dichiarato, `from` no.)
- **T-7 [bassa]** controlla slug e id delle 11 dediche, non `ability`. Guasto verde: `wizard-dedication` con `["cha"]`, che cambia la caratteristica chiave ammessa all'Eldritch Trickster.
- **T-8 [bassa]** `repertoireBeforeMuse` è ricostruito dai `gains.repertoire` della tabella stessa e il confronto con gli slot si ferma al 9° rango. Guasto verde: Magnum Opus con `count: 1` al 19° e `repertoireBeforeMuse[9] = 1` (il testo dice due incantesimi). Anche `gains.repertoire.cantrips` del 1° non è controllato.
- **T-9 [bassa]** autoreferenziale: gli incantesimi di classe vengono da `base.focus.classSpells` della tabella, il valore atteso è costante su tutti i livelli, e i punti in più della musa contano i `grants` della tabella. Guasto verde: togliere Counter Performance da `classSpells` e scrivere `focusPoints: 0`; o togliere il `focusSpell` del Maestro e scrivere `focusPointsAtFirstLevel: 1`. Il documento dice che la riserva «ha un test», ma non è confrontata con i dati.

### talenti.test.ts (8)

| Test | Esito |
|---|---|
| una voce per ogni talento nel perimetro | ok come copertura; il perimetro dipende dagli elenchi della tabella (vedi D-4) |
| id, livello, remaster, prerequisiti | ok |
| forma delle voci | ok (il contenuto non controllato è dichiarato) |
| talenti che insegnano focus/composizione | **T-10** |
| trucchetti contati una volta | **T-11** |
| prerequisiti che la regola richiede | ok (elenco chiuso) |
| bonus di competenza | ok (valori fissi giusti: 0, 3, 9, 13, 28) |
| incantesimi occulti per rango | ok (ricalcolati a parte) |

- **T-10 [bassa]** per i talenti di focus controlla che in `delta` ci sia la chiave `focusPoints`, non il valore; per i trucchetti di composizione non controlla che `focusPoints` manchi. Guasto verde: `focusPoints: "+2"` su Hymn of Healing, o `focusPoints: "+1"` su Song of Strength. Il documento dice che il contenuto è controllato «eccetto incantesimi di focus e trucchetti di composizione»: lo è solo a metà.
- **T-11 [bassa]** «trucchetti contati una volta» vieta solo `cantrips` e `repertoire` insieme nella stessa voce. Guasto verde: i 2 trucchetti della Bard Dedication scritti come `repertoire: "+2"` (dove lo schema vuole solo incantesimi di rango 1 o più): conteggio sbagliato di trucchetti e repertorio, test verde.
- **T-12 [bassa]** (atteso.test.ts, «debilitazioni contro debilitating-strike.json») confronta chiavi e talenti, non `requires.racket`, `requires.level` delle opzioni con `anyOf`, né `requires.skill`/`trigger`. Guasto verde: `vicious-debilitations` con `racket: "thief"`, o Bloody Debilitation senza `skill: "medicine trained"`.

## Termini italiani (stringhe e commenti nei due test)

Glossario alla punta (`git show a2016d8c6:docs/GLOSSARIO-IT.md`).

- **G-1 [cosmetica]** «dediche» (`describe('atteso rogue: furtivo, debilitazioni e dediche')`, «dediche valide per l'Eldritch Trickster», «dediche concesse» in talenti.test.ts): il glossario vuole «Dedizione» (riga 37 e 102); anche il file si chiama `dedizioni.json`.
- **G-2 [cosmetica]** «incantesimo di focus», «riserva di focus», «incantesimi di focus noti» (atteso.test.ts, talenti.test.ts): il glossario vuole «incantesimo di focalizzazione» e «Riserva di Focalizzazione» (righe 63, 67, 300), «mai Punti focus».
- **G-3 [cosmetica]** «dadi di Attacco furtivo», «furtivo»: il glossario vuole «Attacco Furtivo» con le maiuscole anche nel testo corrente (riga 98, guardia `attacco-furtivo-minuscolo`).
- Non contati: «Eldritch Trickster» e «Avenger» restano in inglese nei titoli dei test (il glossario ha Truffatore Mistico e, in `translations.ts`, Vendicatore), ma sono nomi usati come chiavi; «racket», «musa», «privilegio», «incantesimi distintivi», «trucchetto di composizione» sono coerenti.

## Riepilogo

| Gravità | Rilievi |
|---|---|
| Alta | 0 |
| Media | 1 (T-BAR-1) |
| Bassa | 20 (R-ROG-1, R-ROG-2, R-BAR-1, T-ROG-1, T-ROG-2, T-ROG-3, T-DED-1, T-DED-2, T-1…T-12) |
| Cosmetica | 5 (R-ROG-3, T-ROG-4, G-1, G-2, G-3) |

Per file: comune 0; rogue.json 3; bard.json 1; talenti 7; test 12; termini italiani 3.

Dubbi aperti, non contati: D-1 (tipo `activity` per talenti passivi nel JSON), D-2 (Deep Lore e il 10° rango), D-3 (tetto 3 della riserva nella somma dei `delta`), D-4 (talenti di archetipo Wellspring Mage fuori perimetro, a differenza dell'Avenger), D-5 (rarità di Wellspring Magic).

Voci controllate: comune 33/33, rogue.json 84/84, bard.json 74/74, talenti 226/226, test 41/41 = **458 su 458**.

Tempo: inizio 02:27, chiusura 02:50 (`date`): 23 minuti di orologio. I 7 subagenti hanno lavorato in parallelo, da 2 a 8 minuti ciascuno (~910k token di subagente in tutto); dopo di loro, passata meccanica e 20 voci rifatte da me.

ELENCO COMPLETO: 26 rilievi
