# Copertura degli effetti Foundry (non in libreria)

Generato il 2026-11-16 da una sessione di analisi (sola lettura). Dati: `src/data/pf2e/{spell,feat,equipment,other}-effects` (2022 file; 117 gia' in `effect-library.json`, **1905 classificati qui**). CSV completo: `copertura-effetti.csv` (stessa cartella).

## 1. Metodo e avvertenze

- Filtri automatici (classe B): effetto o **fonte** (incantesimo/talento/oggetto citato in "Granted by") non comune/raro/unico; pubblicazione di avventura/campagna; nessuna regola meccanica (solo Note/Token); emettitore `Aura` puro. Il resto (1190 voci) e' stato letto da 9 sottosessioni sonnet con ricerca nel codice (A, B, C, D); le classi A dei talenti con prova nei file di classe (208) sono automatiche (nome/slug/_id nel codice, non a mano).
- **A** = gestito altrove (indicato dove); **B** = escluso a ragione; **C** = mancante; **D** = dubbio con domanda.
- Affidabilita': i B automatici (rarita', avventura) sono mirati ma NON ispezionati uno a uno; le A/C/B manuali dei delegati sono a giudizio, con i dubbi dichiarati in coda. Una A verificata a campione (Rage, Giant's Stature, Fey/Imperial Blood Magic, Earplugs, Haste, Quicksilver): coerente col codice.
- La libreria supporta oggi: Resistance, Weakness, Immunity, FastHealing, FlatModifier, BaseSpeed, Sense, TempHP (+ChoiceSet con scelte esplicite). Il commento in testa a `effectLibrary.ts` dice ancora che TempHP non c'e': e' superato (vedi `EFFECT_RULE_KEYS` in `effectInstances.ts`).
- Ogni C si puo' gia' riprodurre a mano con l'editor di effetti personalizzati: la priorita' misura la comodita', non la possibilita'.

## 2. Conteggi per categoria

| Categoria | A gestito | B escluso | C mancante | D dubbio | Totale |
|---|---|---|---|---|---|
| incantesimo | 1 | 303 | 96 | 66 | 466 |
| talento | 233 | 255 | 266 | 8 | 762 |
| oggetto | 12 | 348 | 264 | 3 | 627 |
| altro | 3 | 2 | 45 | 0 | 50 |
| **totale** | 249 | 908 | 671 | 77 | 1905 |

**C per meccanismo:** LIB (rientra nel criterio cosi' com'e') 380; nuovo meccanismo 291.

| Meccanismo nuovo richiesto | C |
|---|---|
| altro | 66 |
| DamageDice | 39 |
| scelta-oggetto-posseduto | 30 |
| AdjustModifier | 26 |
| Strike | 20 |
| variante-oggetto | 18 |
| AdjustDegreeOfSuccess | 15 |
| RollTwice | 15 |
| ItemAlteration | 13 |
| GrantItem | 13 |
| AdjustStrike | 11 |
| CreatureSize | 10 |
| DexterityModifierCap | 5 |
| ActiveEffectLike | 5 |
| BattleForm | 3 |
| TempHP | 1 |
| CriticalSpecialization | 1 |

**C per priorita' finale:** P1: 67 (di cui LIB 65); P2: 268 (di cui LIB 227); P3: 336 (di cui LIB 88).

| Motivo B | n |
|---|---|
| fonte non comune | 428 |
| avventura/campagna | 211 |
| nemico | 111 |
| nessuna regola meccanica | 57 |
| solo-note | 30 |
| emettitore di aura | 19 |
| duplicato | 19 |
| oggetto-non-gestito | 16 |
| altro | 16 |
| non-attivabile | 1 |

> **Nota di politica.** Le B "fonte non comune" sono 428; **233** hanno solo chiavi supportate dalla libreria (spell 97, talenti 41, oggetti 95). Poiche' `effectSuggestions.ts` suggerisce gia' gli effetti solo se il PG possiede la fonte, il limite "solo comuni" del criterio potrebbe cadere (incantesimi di classe e oggetti non comuni posseduti sono legittimi). Idem 103 voci "avventura/campagna" che rientrerebbero nel criterio (soprattutto Player's Guide di campagna). **Decisione da prendere** (vedi D0).

## 3. Elenco D (dubbi)

- **D0 (politica) — DECISO (Coord-A) e fatto in L-E5:** il criterio «solo comuni» cade; l'effetto si suggerisce solo se il PG possiede la fonte. Delle 233 voci candidate ne sono entrate 164 (spell 68, oggetti 63, talenti 33); esclusioni e motivi in `docs/report/effetti-LE5.md`.
- **D1 (forme di battaglia, 65 effetti di incantesimo + 3 in C):** Animal/Aerial/Dinosaur/Insect/Plant/Pest/Elemental/Dragon/Monstrosity/Fey/Sacred Form ecc. Oggi l'app traccia solo la famiglia di Forma Selvatica e un interruttore manuale per le penalita' dell'armatura. Vogliamo le statistiche della forma (CA, attacchi, velocita')? E' un meccanismo nuovo e grosso (regola `BattleForm`).
- **D2** incantesimo *Shields of the Spirit (Security)* (spell-effects/spell-effect-shields-of-the-spirit-security.json): Shields of the Spirit/Security: +1 CA status per il bersaglio alleato del Campione (il PG la riceve solo da un altro Campione): voce libreria, offerta agli alleati o niente?
- **D3** talento *Aura of Preservation* (feat-effects/effect-aura-of-preservation.json): Dati Foundry, testo del talento e modello dell'app divergono su Aura della Determinazione: quale regola applichiamo (e come offrirla)?
- **D4** talento *Curse of Ancestral Meddling* (feat-effects/effect-curse-of-ancestral-meddling.json): La maledizione Ancestors dei dati Foundry e' diversa da quella implementata (Maldestro): aggiorniamo il modello all'ultima versione?
- **D5** talento *Curse of Engulfing Flames* (feat-effects/effect-curse-of-engulfing-flames.json): La maledizione Flames dei dati Foundry (occultamento) e' diversa dal modello (fuoco persistente): quale versione teniamo?
- **D6** talento *Curse of Living Death* (feat-effects/effect-curse-of-living-death.json): La maledizione Bones dei dati Foundry (Living Death) e' diversa dal modello implementato: aggiorniamo?
- **D7** talento *Curse of Outpouring Life* (feat-effects/effect-curse-of-outpouring-life.json): La maledizione Life dei dati Foundry e' diversa dal modello (penalita guarigione): quale versione adottiamo?
- **D8** talento *Curse of the Hero's Burden* (feat-effects/effect-curse-of-the-heros-burden.json): La maledizione Battle dei dati Foundry (Hero's Burden) differisce da Mortal Warrior implementata: quale e' corretta per il gioco?
- **D9** talento *Curse of the Perpetual Storm* (feat-effects/effect-curse-of-the-perpetual-storm.json): La maledizione Tempest dei dati Foundry (Perpetual Storm) differisce da Inclement Headwinds implementata: quale versione teniamo?
- **D10** talento *Rage Temporary Hit Points Immunity* (feat-effects/effect-rage-temporary-hit-points-immunity.json): Vogliamo tracciare il blocco ai PF temporanei del Furore entro 1 minuto dall'ultimo Furore, o resta solo-note?
- **D11** oggetto *Oil of Potency* (equipment-effects/effect-oil-of-potency.json): Oil of Potency: runa temporanea (+1 striking ecc.) su un'arma/armatura posseduta: toggle per arma (ItemAlteration) o resta la modifica manuale delle rune?
- **D12** oggetto *Potency Crystal* (equipment-effects/effect-potency-crystal.json): Potency Crystal: runa temporanea (+1 striking ecc.) su un'arma posseduta: toggle per arma (ItemAlteration) o resta la modifica manuale delle rune?
- **D13** oggetto *Suit of Armoire Frustration* (equipment-effects/effect-suit-of-armoire-frustration.json): Voce pronta nella libreria per una penalita da oggetto scherzoso (-1 status Volonta, 1 ora) o la lasciamo all'editor personalizzato?

## 4. Elenco C (mancanti), ordinati per priorita' finale, poi LIB prima, poi livello

Colonne: nome (file), livello, regole Foundry, meccanismo, priorita' finale (agente), nota/dove. LIB = si puo' aggiungere a `effect-library.json` senza nuovo codice (va comunque provato che cambi la scheda: `activeEffects.test.ts`).

### 4.1 incantesimo (96)

| P | nome | liv | chiavi | meccanismo | nota |
|---|---|---|---|---|---|
| 1(2) | Adapt Self (Darkvision) (`spell-effect-adapt-self-darkvision`) | 1 | Sense | LIB | Sense darkvision su se stessi; nessuna voce/toggle oggi (recalcMovementSenses legge solo ancestry/talenti) |
| 1(2) | Adapt Self (Swim) (`spell-effect-adapt-self-swim`) | 1 | BaseSpeed | LIB | BaseSpeed swim = meta Speed terrestre (formula @actor.system.movement.speeds.land.value gia supportata) |
| 1(2) | Anointed Ground (`spell-effect-anointed-ground`) | 1 | ChoiceSet+FlatModifier | LIB | +1 status CA/attacco/danni/TS contro il tipo di creatura scelto (ChoiceSet esplicito); toggle |
| 1(2) | Benediction (`spell-effect-benediction`) | 1 | Aura+FlatModifier | LIB | +1 status CA: solo nel catalogo alleati (allyBuffCatalog spell:benediction, offerta); il lanciatore non puo attivarlo su se stesso |
| 1(2) | Endure (`spell-effect-endure`) | 1 | TempHP | LIB | PF temporanei 5*rango su se stessi; nessuna voce oggi |
| 1(2) | Forbidding Ward (`spell-effect-forbidding-ward`) | 1 | FlatModifier | LIB | +1/+2 status a CA e TS contro il nemico marcato (predicato origin:mark): toggle |
| 1 | Guidance (`spell-effect-guidance`) | 1 | FlatModifier+AdjustModifier | LIB | +1 status a un tiro (attacco/Percezione/TS/abilita) a scelta, rimosso dopo il tiro (predicato guidance); nessuna voce oggi |
| 1(2) | Illusory Disguise (`spell-effect-illusory-disguise`) | 1 | FlatModifier | LIB | +4 status a Raggirare (Impersonare/travestimento) e livello anche se non addestrato; toggle |
| 1(2) | Infectious Enthusiasm (`spell-effect-infectious-enthusiasm`) | 1 | ChoiceSet+FlatModifier | LIB | +1 status a scelta fra attacchi, Volonta o abilita basate su Carisma (ChoiceSet esplicito); nessuna voce oggi |
| 1(2) | Musical Accompaniment (`spell-effect-musical-accompaniment`) | 1 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 1(2) | Warp Step (`spell-effect-warp-step`) | 1 | FlatModifier+AdjustModifier | LIB (+1,5 m status velocita'; versione amplificata +3 m: scelta) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 1(2) | Darkvision (`spell-effect-darkvision`) | 2 | Sense | LIB | Sense darkvision su se stessi; nessuna voce/toggle oggi (esiste solo l'elisir della vista oscura) |
| 1(2) | Death Knell (`spell-effect-death-knell`) | 2 | TempHP+FlatModifier | LIB | TempHP 10 + bonus status +1 ad attacco e danni; nessuna voce oggi (oracleMystery/innate nominano solo l'incantesimo) |
| 1 | False Vitality (`spell-effect-false-vitality`) | 2 | TempHP | LIB | PF temporanei 10+3*(rango-2) su se stessi; nessuna voce oggi (oracleMystery nomina solo l'incantesimo) |
| 1(2) | Gecko Grip (`spell-effect-gecko-grip`) | 2 | BaseSpeed | LIB | Climb Speed = Speed terrestre (formula land.value gia supportata; la libreria ha gia la pozione "Gecko") |
| 1(2) | Hidebound (`spell-effect-hidebound`) | 2 | Resistance | LIB | Resistenza fisica 2+3*floor(rango/2) tranne adamantio; nessuna voce oggi |
| 1(2) | Sand Form (`spell-effect-sand-form`) | 3 | Resistance+Immunity | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 1(2) | Mountain Resilience (`spell-effect-mountain-resilience`) | 4 | Resistance | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 1(2) | Phoenix Ward (`spell-effect-phoenix-ward`) | 4 | Resistance | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 1 | Mystic Armor (`spell-effect-mystic-armor`) | 1 | FlatModifier+DexterityModifierCap | DexterityModifierCap (+ bonus oggetto CA/TS per grado: LIB) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 1 | Shield (`spell-effect-shield`) | 1 | ActiveEffectLike+RollOption | altro:ActiveEffectLike scudo magico (+1 CA circ, Blocco con lo Scudo, poi finisce) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Albatross Curse (`spell-effect-albatross-curse`) | 1 | EphemeralEffect | LIB | +1 circostanza agli attacchi contro il bersaglio entro 9 m (toggle vs bersaglio); nessuna voce oggi |
| 2(3) | Anticipate Peril (`spell-effect-anticipate-peril`) | 1 | FlatModifier | LIB | Bonus di status all'iniziativa (removeAfterRoll), scala col rango; alchemistElixirs "Anticipate Peril" e' un elisir diverso (+1 oggetto TS) |
| 2(3) | Bullhorn (`spell-effect-bullhorn`) | 1 | FlatModifier | LIB | +1 status a Intimidazione (Costringere) e Esibirsi uditivo in grande locale (predicati action:coerce/perform) |
| 2(3) | Eat Fire (`spell-effect-eat-fire`) | 1 | Resistance | LIB | Resistenza fuoco 5*ceil(rango/3) su se stessi; nessuna voce oggi (la libreria ha Resist Energy generico) |
| 2(3) | Figment (`spell-effect-figment`) | 1 | FlatModifier | LIB | +2 circostanza a Raggirare (Creare un Diversivo) con l'illusione; toggle |
| 2(3) | Hippocampus Retreat (`spell-effect-hippocampus-retreat`) | 1 | FlatModifier | LIB | +10 circostanza alla Speed di nuoto nel movimento + CA +2 contro reazioni; usa se hai gia nuoto |
| 2(3) | Holy Host (Azata) (`spell-effect-holy-host-azata`) | 1 | FlatModifier | LIB | +2 status ad attacchi e TS, +4 status ai danni (variante Azata); nessuna voce oggi |
| 2(3) | Holy Host (Garuda) (`spell-effect-holy-host-garuda`) | 1 | FlatModifier | LIB | +1 circostanza a tutte le prove di abilita e CD (variante Garuda); nessuna voce oggi |
| 2(3) | Necromancer's Generosity (`spell-effect-necromancers-generosity`) | 1 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Read Aura (`spell-effect-read-aura`) | 1 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Read the Air (`spell-effect-read-the-air`) | 1 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | See the Unseen (`spell-effect-see-the-unseen`) | 1 | Sense+FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Summoner's Visage (`spell-effect-summoners-visage`) | 1 | FlatModifier+RollOption | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Take Root (`spell-effect-take-root`) | 1 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Thicket of Knives (`spell-effect-thicket-of-knives`) | 1 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Iron Gut (`spell-effect-iron-gut`) | 2 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Knock (`spell-effect-knock`) | 2 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Mimic Undead (`spell-effect-mimic-undead`) | 2 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Penumbral Disguise (`spell-effect-penumbral-disguise`) | 2 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Spirit Sense (`spell-effect-spirit-sense`) | 2 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Thermal Remedy (`spell-effect-thermal-remedy`) | 2 | ChoiceSet+TempHP+Resistance+FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Thundering Dominance (`spell-effect-thundering-dominance`) | 2 | FlatModifier+GrantItem+DamageAlteration | LIB (bonus Intimidire per rango; azione Thundering Roar da gestire a parte) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Tremorsense (`spell-effect-tremorsense`) | 2 | Sense | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Elemental Absorption (`spell-effect-elemental-absorption`) | 3 | ChoiceSet+Resistance | LIB | Resistenza all'elemento scelto (ChoiceSet esplicito, predicati sulla scelta); nessuna voce oggi |
| 2(3) | Levitate (`spell-effect-levitate`) | 3 | FlatModifier+RollOption | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Safe Passage (`spell-effect-safe-passage`) | 3 | RollOption+FlatModifier+Resistance | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Tempest Cloak (`spell-effect-tempest-cloak`) | 3 | Aura+FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2(3) | Glass Form (`spell-effect-glass-form`) | 4 | Resistance+Weakness | LIB | Resistenze acido/freddo/elettricita/perforante e debolezze sonoro/contundente su se stessi |
| 2(3) | Honeyed Words (`spell-effect-honeyed-words`) | 4 | FlatModifier | LIB | +4 status a Raggirare (Mentire) e livello anche se non addestrato (FlatModifier proficiency) |
| 2(3) | Variable Gravity (High Gravity) (`spell-effect-variable-gravity-high-gravity`) | 4 | FlatModifier | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2 | Entwined Roots (`spell-effect-entwined-roots`) | 5 | Resistance | LIB | Resistenza contundente/perforante 5+; solo nel catalogo alleati (allyBuffCatalog spell:entwined-roots), non attivabile dal lanciatore |
| 2 | Scintillating Safeguard (`spell-effect-scintillating-safeguard`) | 6 | ChoiceSet+Resistance | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2 | Ant Haul (`spell-effect-ant-haul`) | 1 | ActiveEffectLike | altro:ActiveEffectLike bulk | Bulk: ActiveEffectLike encumberedAfter +3 / max +6; getBulkLimitAddends (equipmentRules.ts) legge solo oggetti/talenti, non effetti attivi |
| 2 | Conductive Weapon (`spell-effect-conductive-weapon`) | 1 | ChoiceSet+ItemAlteration+RollOption+AdjustStrike+DamageDice | scelta-oggetto-posseduto+ItemAlteration | Arma scelta diventa +1 shock (ChoiceSet ownedItems, ItemAlteration rune, danni elettricita) |
| 2 | Infuse Vitality (`spell-effect-infuse-vitality`) | 1 | DamageDice+AdjustStrike | DamageDice | Strike (anche senza armi): danni vitalita extra 1d4/2d4/3d4 e tratto sacro (DamageDice + AdjustStrike) |
| 2 | Runic Body (`spell-effect-runic-body`) | 1 | ItemAlteration | ItemAlteration (attacchi senz'armi +1/+2/+3 striking) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2 | Runic Weapon (`spell-effect-runic-weapon`) | 1 | ChoiceSet+ItemAlteration | scelta-oggetto-posseduto + ItemAlteration (rune +1 striking per grado) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2 | Shillelagh (`spell-effect-shillelagh`) | 1 | ChoiceSet+ItemAlteration+RollOption+DamageDice | scelta-oggetto-posseduto + ItemAlteration (+1 striking e dadi extra contro bersagli particolari) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2 | Sure Strike (`spell-effect-sure-strike`) | 1 | RollTwice+AdjustModifier | RollTwice (+ ignora penalita' di circostanza al tiro) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2 | Warding Aggression (`spell-effect-warding-aggression`) | 1 | ChoiceSet+FlatModifier+AdjustModifier+GrantItem | AdjustModifier + GrantItem (scelta grado 1/2/3, +CA status solo contro il nemico segnato) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 2 | Enlarge (`spell-effect-enlarge`) | 2 | ChoiceSet+CreatureSize+GrantItem+FlatModifier | CreatureSize | +2/+4 status ai danni in mischia, goffo 1 (LIB); taglia e portata richiedono CreatureSize (non c'e) |
| 3 | Foresight (`spell-effect-foresight`) | 9 | FlatModifier+ActiveEffectLike+GrantItem | LIB | +2 status all'iniziativa (LIB); non fiancheggiabile e azione concessa non coperte |
| 3 | One with the Land (`spell-effect-one-with-the-land`) | 9 | Sense | LIB | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Countless Eyes (`spell-effect-countless-eyes`) | 1 | RollOption+AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | Non puoi essere fiancheggiato + Cercare: successo diventa critico (AdjustDegreeOfSuccess) |
| 3 | Glass Shield (`spell-effect-glass-shield`) | 1 | ActiveEffectLike+RollOption | altro:ActiveEffectLike scudo magico | +1 circostanza CA con scudo di vetro alzato e Parare con Scudo (ActiveEffectLike scudo) |
| 3 | Magic Stone (`spell-effect-magic-stone`) | 1 | ItemAlteration+AdjustStrike | ItemAlteration (+1 striking disruptive su proiettili da fionda) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Rousing Splash (`spell-effect-rousing-splash`) | 1 | TempHP | altro:TempHP da formula a dadi (badge, rango d4 tirato) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Soothing Blossoms (`spell-effect-soothing-blossoms`) | 1 | AdjustDegreeOfSuccess | AdjustDegreeOfSuccess (TS riuscito contro veleno/malattia diventa critico) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Wooden Fists (`spell-effect-wooden-fists`) | 1 | Strike+ItemAlteration | Strike + ItemAlteration (pugni: dadi, tratto portata, non letale rimosso) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Claws of the Otter (`spell-effect-claws-of-the-otter`) | 2 | FlatModifier+Strike+DamageDice | Strike/AdjustStrike+DamageDice | +1 status Atletica (Nuotare) + attacco naturale artigli (Strike) con danni freddo extra |
| 3 | Extract Poison (`spell-effect-extract-poison`) | 2 | ChoiceSet+DamageDice | DamageDice+scelta-oggetto-posseduto | 1d6 veleno per rango sul Colpire dell'arma scelta (ChoiceSet ownedItems + DamageDice) |
| 3 | Flame Wisp (`spell-effect-flame-wisp`) | 2 | DamageDice | DamageDice | Ogni Strike a segno infligge fuoco extra (DamageDice rango/2 d4) |
| 3 | Helpful Reload (`spell-effect-helpful-reload`) | 2 | ChoiceSet+FlatModifier | scelta-oggetto-posseduto | +1 status al prossimo Colpire con l'arma a distanza scelta (ChoiceSet ownedItems, removeAfterRoll) |
| 3 | Rapid Adaptation (`spell-effect-rapid-adaptation`) | 2 | ChoiceSet+BaseSpeed+FlatModifier+AdjustDegreeOfSuccess+Sense | AdjustDegreeOfSuccess (Acrobazia in equilibrio; le altre scelte sono LIB) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Shrink (`spell-effect-shrink`) | 2 | CreatureSize | CreatureSize (Minuscolo, portata 0, equipaggiamento rimpicciolito) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Ghostly Weapon (`spell-effect-ghostly-weapon`) | 3 | ChoiceSet+AdjustStrike | scelta-oggetto-posseduto+AdjustStrike | Arma scelta: runa ghost touch e magica (ChoiceSet ownedItems + AdjustStrike property-runes) |
| 3 | Organsight (`spell-effect-organsight`) | 3 | FlatModifier+DamageDice+RollOption | DamageDice (precisione) + Medicina +2/-2 condizionale (LIB) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Draw the Lightning (`spell-effect-draw-the-lightning`) | 4 | ChoiceSet+RollOption+DamageDice | DamageDice+scelta-oggetto-posseduto | Prima Strike per round con l'arma impugnata: elettricita extra (ChoiceSet ownedItems + toggle) |
| 3 | Elemental Gift (`spell-effect-elemental-gift`) | 4 | ChoiceSet+BaseSpeed+FlatModifier+DamageDice+RollOption+Resistance+TempHP | DamageDice | Dono per elemento: velocita/PF temp/resistenze (LIB) + DamageDice fuoco/acqua... non supportati |
| 3 | Filter Air (`spell-effect-filter-air`) | 4 | AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | Salvezze contro veleni/malattie inalati: un grado di successo migliore (AdjustDegreeOfSuccess) |
| 3 | Fire Shield (`spell-effect-fire-shield`) | 4 | ActiveEffectLike+Resistance+RollOption | altro:ActiveEffectLike scudo magico | Resistenza freddo (LIB) + scudo di fuoco: +1 CA con Alzare lo Scudo (ActiveEffectLike scudo) |
| 3 | Snake Fangs (`spell-effect-snake-fangs`) | 4 | Strike+DamageDice | Strike (zanne) + DamageDice (veleno) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Unfettered Movement (`spell-effect-unfettered-movement`) | 4 | AdjustModifier | AdjustModifier (ignora penalita' di circostanza alla velocita') | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Vapor Form (`spell-effect-vapor-form`) | 4 | Resistance+Immunity+BaseSpeed+AdjustModifier | AdjustModifier (perdi bonus oggetto alla CA); resto LIB (resistenza, immunita', volo) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Blink Charge (`spell-effect-blink-charge`) | 5 | ChoiceSet+DamageDice+ActiveEffectLike | DamageDice+scelta-oggetto-posseduto | Danni extra force sulla Strike dell'arma scelta (ChoiceSet ownedItems) + flag blinkCharge |
| 3 | Flame Dancer (`spell-effect-flame-dancer`) | 5 | DamageDice | DamageDice | Colpi senza armi: fuoco extra e fuoco persistente sui critici (DamageDice), spesso su un alleato |
| 3 | Mantle of the Frozen Heart (`spell-effect-mantle-of-the-frozen-heart`) | 5 | RollOption+Resistance+FlatModifier+Strike+DamageDice+BaseSpeed | altro:ChoiceSet a 2 scelte + Strike/DamageDice/CreatureSize (resistenza e velocita' sono LIB) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Mantle of the Magma Heart (`spell-effect-mantle-of-the-magma-heart`) | 5 | RollOption+FlatModifier+CreatureSize+Strike+DamageDice+Resistance | altro:ChoiceSet a 2 scelte + Strike/DamageDice/CreatureSize (taglia Large, impacciato 1) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Mantle of the Melting Heart (`spell-effect-mantle-of-the-melting-heart`) | 5 | RollOption+Resistance+Immunity+FlatModifier+Strike+DamageDice | altro:ChoiceSet a 2 scelte + Strike/DamageDice (resistenza/immunita' sono LIB) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Mantle of the Unwavering Heart (`spell-effect-mantle-of-the-unwavering-heart`) | 5 | RollOption+FastHealing+FlatModifier+Aura+CreatureSize+GrantItem+Strike+Immunity | altro:ChoiceSet a 2 scelte + Aura/CreatureSize/GrantItem/Strike (fast healing e bonus salvezza LIB) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Moon Frenzy (`spell-effect-moon-frenzy`) | 5 | TempHP+FlatModifier+Weakness+Strike+DamageDice+RollOption+CreatureSize | Strike + CreatureSize (PF temporanei, +3 m velocita' e debolezza all'argento sono LIB) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Corrosive Body (`spell-effect-corrosive-body`) | 7 | DamageDice+Immunity+ActiveEffectLike | DamageDice | Immunita acido (LIB) + DamageDice acido su Strike/incantesimi + PF temp al primo danno per round |
| 3 | Fiery Body (`spell-effect-fiery-body`) | 7 | Immunity+Resistance+Weakness+DamageDice+BaseSpeed | DamageDice | Immunita fuoco, resistenza precisione 10, debolezze, volo (LIB) + DamageDice fuoco e danni a chi ti tocca |
| 3 | True Target (`spell-effect-true-target`) | 7 | RollTwice+AdjustModifier | RollTwice (+ ignora penalita' di circostanza, solo contro il bersaglio segnato) | non in effect-library.json ne altrove nel codice (verificato con Grep) |
| 3 | Ferrous Form (`spell-effect-ferrous-form`) | 8 | Immunity+Resistance+Strike+ItemAlteration+DamageDice | Strike/ItemAlteration+DamageDice | Immunita e resistenza fisica (LIB) + pugni 1d10 (Strike/ItemAlteration) e danni metallo |

### 4.2 talento (266)

| P | nome | liv | chiavi | meccanismo | nota |
|---|---|---|---|---|---|
| 1(2) | Crash Against Me (`effect-crash-against-me`) | 1 | ChoiceSet+Resistance+EphemeralEffect | LIB | Resistenza pari al livello al tipo contundente/perforante/tagliente scelto (exemplarIkons.ts ne ha solo il testo) |
| 1(2) | Dread Marshal Stance (`effect-dread-marshal-stance`) | 1 | FlatModifier | LIB | Bonus di stato ai danni +1 (o pari ai dadi dell'arma del maresciallo, da flag origine) e +1 TS contro paura; fratello di Inspiring Marshal Stance gia' in librer |
| 1(2) | Gladiator Dedication (`effect-gladiator-dedication`) | 1 | TempHP | LIB | PF temporanei pari al livello per 1 minuto (nessun supporto per Gladiator Dedication oltre al prerequisito) |
| 1(2) | Metallic Skin (`effect-metallic-skin`) | 1 | FlatModifier+Resistance+RollOption+DamageDice | LIB | +2 status CA, resistenza 10 fisico (tranne adamantio), -3 m velocita'; opzione danni fuoco extra come DamageDice separato |
| 1(2) | Mutagenist Field Benefit (`effect-mutagenist-field-benefit`) | 1 | TempHP | LIB | PF temporanei = mod Int + meta' livello al bere un mutageno; getMutagenistTemporaryHP esiste in alchemistResearchField.ts ma nessuno lo chiama |
| 1(2) | Nanite Surge (Bonus) (`effect-nanite-surge-bonus`) | 1 | FlatModifier | LIB | +2 status alla prova di abilita' innescante (e a TS/attacco con le sottoroutine) |
| 1(2) | Root Magic (`effect-root-magic`) | 1 | FlatModifier | LIB | Bonus circ ai TS contro incantesimo/infestazione: 1/2/3 secondo rango Occultismo |
| 1(2) | Sea Glass Guardians (`effect-sea-glass-guardians`) | 1 | FlatModifier | LIB | +1 status a CA e TS (Cineticista L12) |
| 1(2) | Stance: Steam Knight (`stance-steam-knight`) | 1 | FlatModifier | LIB | +3 m (10 ft) status alla Velocita' (Cineticista L6) |
| 1(2) | Twin Parry (`effect-twin-parry`) | 1 | FlatModifier | LIB | +1 circ alla CA fino all'inizio del prossimo turno (Twin Parry senza tratto parry) |
| 1(2) | Undead Blood Magic (`effect-undead-blood-magic`) | 1 | TempHP | LIB | PF temp = rango dell'incantesimo per 1 round (Blood Magic Non Morto); oggi solo promemoria in SorcererModal |
| 1(2) | Elementalist Dedication (`effect-elementalist-dedication`) | 2 | ChoiceSet+Resistance | LIB | Resistenza max(1, meta' livello) all'elemento della filosofia; ChoiceSet esplicito con predicati |
| 1(2) | Heroic Defiance (`effect-heroic-defiance`) | 4 | TempHP+FlatModifier | LIB | PF temporanei pari al livello e +1 status a tutti i TS |
| 1(2) | Restorative Strike (`effect-restorative-strike`) | 4 | ItemAlteration+FlatModifier | LIB | +1 status al Colpo con arma prediletta (rimosso dopo il tiro); la rimozione di manipulate e' solo testo |
| 1(2) | Scout's Warning (`effect-scouts-warning`) | 4 | FlatModifier+AdjustModifier | LIB | +1 circ all'iniziativa (+2 con Scout: a pari tipo basta attivare anche Scout) |
| 1(2) | Thermal Nimbus (`effect-thermal-nimbus`) | 4 | Resistance | LIB | Resistenza freddo o fuoco = livello (+livello fuoco con giunzione): scelta esplicita |
| 1(2) | Formation Training (`effect-formation-training`) | 5 | FlatModifier+RollOption | LIB | +1 circostanza a CA e TS, +2 ai Riflessi contro effetti ad area (talento non gestito altrove) |
| 1(2) | Divine Rebuttal (`effect-divine-rebuttal`) | 6 | ChoiceSet+FlatModifier | LIB | +2 circostanza al TS scatenante (+3 su critico dell'avversario) contro effetti magici; ChoiceSet esplicito, rimuovi dopo il tiro |
| 1(2) | Energy Ward (`effect-energy-ward`) | 6 | ChoiceSet+Resistance | LIB | Resistenza a un tipo di energia = 4 + rango dell'incantesimo; ChoiceSet esplicito (tipo e rango) |
| 2(3) | Familiar's Resolve (`effect-familiars-resolve`) | 0 | FlatModifier | LIB | +2/+3 status ai TS contro effetti che infliggono condannato/spaventato (predicato inflicts, offerto come modificatore opzionale) |
| 2(3) | Avowed Insight (`effect-avowed-insight`) | 1 | FlatModifier | LIB | +1 circostanza a CA e TS contro la creatura contro cui si e' avuto successo in Ricordare Conoscenze (toggle) |
| 2(3) | Benefactor's Majesty (`effect-benefactors-majesty`) | 1 | TempHP | LIB | PF temporanei pari al livello |
| 2(3) | Blizzard Evasion (`effect-blizzard-evasion`) | 1 | Resistance+Weakness+BaseSpeed | LIB | Resistenza 10 fisico, debolezza 10 forza, volo 40 (una volta al giorno) |
| 2(3) | Boaster's Challenge (`effect-boasters-challenge`) | 1 | ChoiceSet+FlatModifier | LIB | Bonus di stato ai danni (2/4/6 per grado dell'abilita scelta) contro lo sfidato; ChoiceSet abilita |
| 2(3) | Bold Defiance (`effect-bold-defiance`) | 1 | TempHP | LIB | PF temporanei pari al livello |
| 2(3) | Bristle (`effect-bristle`) | 1 | FlatModifier | LIB | +1 circostanza alla CA (e ai danni delle spine) fino al prossimo turno |
| 2(3) | Celestial Yaoguai Might (`effect-celestial-yaoguai-might`) | 1 | FlatModifier | LIB | +1 stato ai tiri per colpire |
| 2(3) | Channel Draconic Essence (`effect-channel-draconic-essence`) | 1 | RollOption+FlatModifier | LIB | +1 stato ai TS contro sonno e paralisi (toggle spectral-dragon) |
| 2(3) | Daydream Trance (`effect-daydream-trance`) | 1 | FlatModifier+AdjustModifier | LIB | -1 Percezione/iniziativa, +1 stato Volonta (+2 mentali, +3 se leggendario in Occultismo) |
| 2(3) | Dehydrated (`effect-dehydrated`) | 1 | FlatModifier | LIB | -1 stato ai TS su Tempra (Idratazione, penalita da attivare a mano) |
| 2(3) | Designate Ally (`effect-designate-ally`) | 1 | FlatModifier | LIB | +2 circostanza a CA e Riflessi se adiacente al difensore (alleato designato) |
| 2(3) | Dissolution's Sight (`effect-dissolutions-sight`) | 1 | Sense | LIB | Scurovisione superiore (Sense greater-darkvision) per 1 minuto |
| 2(3) | Draw From the Land (`effect-draw-from-the-land`) | 1 | TempHP | LIB | PF temporanei pari al livello (1 round) |
| 2(3) | Echoes in Stone (`effect-echoes-in-stone`) | 1 | Sense | LIB | Percepire con tremorsenso impreciso 20 ft |
| 2(3) | Emboldened with Glorious Purpose (`effect-emboldened-with-glorious-purpose`) | 1 | FlatModifier+AdjustModifier | LIB | +1 stato Volonta, +2 contro emozione/paura |
| 2(3) | Entity's Resurgence (`effect-entitys-resurgence`) | 1 | TempHP+FlatModifier | LIB | PF temporanei livello + attributo chiave, +1 stato attacco/danni mentre l'entita controlla |
| 2(3) | God's Palm (Temporary Hit Points) (`effect-gods-palm-temporary-hit-points`) | 1 | TempHP | LIB | PF temporanei pari a meta' livello |
| 2(3) | Hag Blood Magic (`effect-hag-blood-magic`) | 1 | TempHP | LIB | PF temporanei pari al rango dell'incantesimo (Hag Blood Magic); SELF_BONUSES in sorcererBloodMagic.ts non ha il lignaggio hag |
| 2(3) | Harrow the Fiend (`effect-harrow-the-fiend`) | 1 | FlatModifier | LIB | +1 status ai Colpi/attacchi magici contro i demoni (predicato target:trait:fiend come modificatore opzionale) |
| 2(3) | Hasty Celebration (`effect-hasty-celebration`) | 1 | FlatModifier+GrantItem | LIB | +2 circostanza ad attacco e danni agli alleati entro 18 m (per chi riceve; chi lo usa e' Fuori Guardia) |
| 2(3) | Healing Sanctuary (`effect-healing-sanctuary`) | 1 | TempHP | LIB | 10 PF temporanei |
| 2(3) | Hopeful Athamaru (`effect-hopeful-athamaru`) | 1 | FlatModifier | LIB | +1 circostanza ai TS contro paura (aura di alleato con la discendenza Athamaru Speranzoso) |
| 2(3) | Hunt the Razer's Pawn (`effect-hunt-the-razers-pawn`) | 1 | FlatModifier+EphemeralEffect | LIB | +2 circostanza a Percezione per Cercare/Intuire Motivazioni sulla creatura marcata (parte EphemeralEffect e' sul bersaglio) |
| 2(3) | Invoke Defense (`effect-invoke-defense`) | 1 | ChoiceSet+Resistance | LIB | Scelta contundente/perforante/tagliente: resistenza pari a meta' livello |
| 2(3) | Kishin Rage (`effect-kishin-rage`) | 1 | TempHP+BaseSpeed+DamageDice | LIB | 40 PF temporanei, volo = velocita', +1d4 elettricita' con le corna (una volta al giorno) |
| 2(3) | Lava Leap (`effect-lava-leap`) | 1 | FlatModifier | LIB | +2 circostanza alla CA per 1 round |
| 2(3) | Mountaineering Training (`effect-mountaineering-training`) | 1 | BaseSpeed | LIB | Velocita' di scalare 6 m per 1 round |
| 2(3) | Naval Training (`effect-naval-training`) | 1 | BaseSpeed | LIB | Velocita' di nuotare 6 m |
| 2(3) | One Moment till Glory (`effect-one-moment-till-glory`) | 1 | FlatModifier | LIB | +2 status a un nuovo TS (si consuma al tiro); in exemplarIkons.ts e' solo testo descrittivo |
| 2(3) | Pearl Dragonet Breath (`effect-pearl-dragonet-breath`) | 1 | ChoiceSet+FlatModifier | LIB | +1/-1 status al prossimo attacco o prova (fortuna/sfortuna con scelta esplicita) |
| 2(3) | Plane-Stepping Dash (`effect-plane-stepping-dash`) | 1 | FlatModifier | LIB | +1,5 m status alla velocita' terrestre |
| 2(3) | Play to the Crowd (AC Bonus) (`effect-play-to-the-crowd-ac-bonus`) | 1 | FlatModifier | LIB | +1 circostanza alla CA per 1 round |
| 2(3) | Play to the Crowd (Attack Roll Bonus) (`effect-play-to-the-crowd-attack-roll-bonus`) | 1 | FlatModifier | LIB | +1 circostanza al prossimo tiro per colpire (si consuma al tiro) |
| 2(3) | Play to the Crowd (Temporary Hit Points) (`effect-play-to-the-crowd-temporary-hit-points`) | 1 | TempHP | LIB | PF temporanei pari al livello |
| 2(3) | Predictable! (`effect-predictable`) | 1 | ChoiceSet+FlatModifier+GrantItem | LIB | Bonus circostanza alla CA e al prossimo TS contro il bersaglio (valore dal grado di successo, scelta esplicita) |
| 2(3) | Premonition of Clarity (`effect-premonition-of-clarity`) | 1 | FlatModifier | LIB | +2 circostanza al nuovo TS contro effetti mentali (si consuma al tiro) |
| 2(3) | Pride in Arms (`effect-pride-in-arms`) | 1 | TempHP | LIB | PF temporanei pari al mod Costituzione |
| 2(3) | Protective Cycle (`effect-protective-cycle`) | 1 | FlatModifier | LIB | +2 circostanza alla CA per 1 round |
| 2(3) | Proud Mentor (`effect-proud-mentor`) | 1 | TempHP | LIB | PF temporanei pari al livello |
| 2(3) | Pushing Wind (`effect-pushing-wind`) | 1 | FlatModifier | LIB | +1,5 m circostanza alla velocita' di terra/volo |
| 2(3) | Race the Skies (`effect-race-the-skies`) | 1 | BaseSpeed | LIB | Velocita' di volo = max(6 m, velocita' terrestre) per 1 minuto |
| 2(3) | Raise the Walls (`effect-raise-the-walls`) | 1 | FlatModifier | LIB | +1 status a CA, Riflessi e TS contro forza/spirito/vitalita'/vuoto; in exemplarIkons.ts e' solo testo |
| 2(3) | Read Shibboleths (`effect-read-shibboleths`) | 1 | FlatModifier | LIB | +1 circ a Diplomazia e Inganno (Linguist) |
| 2(3) | Reanimator Dedication (`effect-reanimator-dedication`) | 1 | FlatModifier | LIB | +1 status ad attacco, CA, TS, abilita' per la durata di summon undead |
| 2(3) | Recall Under Pressure (`effect-recall-under-pressure`) | 1 | ChoiceSet+FlatModifier | LIB | +1 status ai TS (+2 con seme Libri), scelta si/no |
| 2(3) | Renewing Cycle (`effect-renewing-cycle`) | 1 | TempHP | LIB | PF temp = meta' livello (Five-Breath Vanguard) |
| 2(3) | Repel Ambient Magic (`effect-repel-ambient-magic`) | 1 | FlatModifier | LIB | +1 circ (+2 da lv 12) a CA e TS contro il prossimo attacco magico |
| 2(3) | Safeguard Soul (`effect-safeguard-soul`) | 1 | FlatModifier+RollOption | LIB | +2 status ai TS contro morte, possessione, manipolazione dell'anima |
| 2(3) | Shed Tail (`effect-shed-tail`) | 1 | FlatModifier | LIB | -2 circ a Acrobazia per Bilanciarsi dopo aver perso la coda (opzionale sul tiro) |
| 2(3) | Sheltering Pulse (`effect-sheltering-pulse`) | 1 | FlatModifier | LIB | +1 status alla CA nell'area del nexus |
| 2(3) | Shield the Faithful (`effect-shield-the-faithful`) | 1 | Aura+FlatModifier+Resistance | LIB | +1 item CA e resistenza spirito 10 (15 a lv 20) per alleati nell'aura (Mortal Herald) |
| 2(3) | Shielding Wave (`effect-shielding-wave`) | 1 | ChoiceSet+Resistance | LIB | Resistenza acido o fuoco = meta' livello (o livello): scelte esplicite (merfolk) |
| 2(3) | Spirit's Mercy (`effect-spirits-mercy`) | 1 | ChoiceSet+Resistance | LIB | Resistenza vitalita'/vuoto (2x livello con wisp, 3x livello non morto con remnant) |
| 2(3) | Stance: Geologic Attunement (`stance-geologic-attunement`) | 1 | Sense | LIB | Tremorsense (impreciso, preciso da lv 13) entro il raggio dell'aura cinetica |
| 2(3) | Stance: Stunt Performer Stance (`stance-stunt-performer-stance`) | 1 | FlatModifier+Resistance | LIB | +2 circ a Riflessi e Fuggire, resistenza 2 ai danni fisici |
| 2(3) | Stance: Tenacious Stance (`stance-tenacious-stance`) | 1 | FlatModifier+TempHP+RollOption | LIB | PF temp meta' livello (min 1); +2 circ alle CD contro Spingere/Sgambettare non modellate |
| 2(3) | Stone Body (`effect-stone-body`) | 1 | Resistance | LIB | Resistenza 10 a tutti i danni (Stalwart Defender L16) |
| 2(3) | Strategist Stance (`effect-strategist-stance`) | 1 | FlatModifier | LIB | +1 status a Riflessi per alleati nell'aura del Marshal (Strategist Stance) |
| 2(3) | Survive the Wilds (`effect-survive-the-wilds`) | 1 | Aura+FlatModifier | LIB | +2 circ a CA e TS contro effetti del tratto sintonizzato: oggi solo testo in exemplarIkons.ts |
| 2(3) | Terrain Shield (`effect-terrain-shield`) | 1 | Resistance | LIB | Resistenza fisica 2x livello contro il Colpo scatenante (Geomancer) |
| 2(3) | Turn Aside Ambient Magic (`effect-turn-aside-ambient-magic`) | 1 | ChoiceSet+Resistance | LIB | Resistenza = meta' livello al tipo scelto (acido/freddo/elettricita'/fuoco/sonoro) |
| 2(3) | Turn Back The Clock (`effect-turn-back-the-clock`) | 1 | FlatModifier | LIB | +1 circ al tiro ripetuto di abilita' o TS (una volta al giorno) |
| 2(3) | Upstage (`effect-upstage`) | 1 | FlatModifier | LIB | +1 status ad attacco, Percezione, TS, abilita' fino a fine turno successivo |
| 2(3) | Enter Spirit Trance (`effect-enter-spirit-trance`) | 2 | TempHP+FlatModifier | LIB | PF temporanei livello+Cos, +1 stato Tempra/Volonta, +1 spirito ai danni in mischia |
| 2(3) | Offer Story (`effect-offer-story`) | 2 | ChoiceSet+FlatModifier+GrantItem | LIB | +1 status a CA e Volonta' (o Ricordare Conoscenze, o danni fuoco extra) concesso da un alleato |
| 2(3) | Wild Mimic Dedication (`effect-wild-mimic-dedication`) | 2 | FlatModifier | LIB | +1 circ ai TS contro il prossimo attacco del soggetto del Recall Knowledge |
| 2(3) | Defender's Grit (`effect-defenders-grit`) | 4 | TempHP | LIB | PF temporanei pari a meta' livello (se adiacente all'alleato designato) |
| 2(3) | Lesson of the Broken Wing (`effect-lesson-of-the-broken-wing`) | 4 | FlatModifier | LIB | Bersaglio marcato: -1 CA contro i suoi Colpi (origine) oppure +1 circostanza ai Colpi degli alleati contro di esso |
| 2(3) | Lost in the Crowd (`effect-lost-in-the-crowd`) | 4 | ChoiceSet+FlatModifier | LIB | +2 o +4 circostanza a Furtivita' in folla (10 o 100 creature); ChoiceSet con scelte esplicite |
| 2(3) | Snap Out of It! (Marshal) (`effect-snap-out-of-it-marshal`) | 4 | FlatModifier | LIB | +1 circ al TS Volonta', rimosso dopo il tiro (Marshal) |
| 2(3) | Supercharge Prosthetic Eyes (`effect-supercharge-prosthetic-eyes`) | 4 | Sense+FlatModifier | LIB | Scurovisione + +1 status a Percezione visiva |
| 2(3) | Energize Wings (`effect-energize-wings`) | 5 | BaseSpeed | LIB | Volo 30 ft |
| 2(3) | Soaring Flight (`effect-soaring-flight`) | 5 | BaseSpeed | LIB | Velocita' di volo 20 (tengu L5) |
| 2(3) | Echolocation (`effect-echolocation`) | 6 | Sense | LIB | Udito come senso preciso 40 ft fino al prossimo turno |
| 2(3) | Invincible Army (`effect-invincible-army`) | 6 | ChoiceSet+Resistance | LIB | Resistenza 5 (contundente/perforante/tagliente, piu' tipi se CD molto difficile); ChoiceSet con scelte esplicite |
| 2(3) | Roaring Heart (`effect-roaring-heart`) | 6 | ChoiceSet+TempHP | LIB | PF temp meta' livello o livello (scelta 1/2 successi) per te e alleati |
| 2 | Cyclonic Ascent (`effect-cyclonic-ascent`) | 8 | BaseSpeed | LIB | Volo pari alla Velocita (min 30) dell'impulso d'aria |
| 2 | Spike Skin (`effect-spike-skin`) | 8 | Resistance | LIB | Resistenza fisica max(4, meta' livello) tranne adamantio (Cineticista L8) |
| 2 | Fiendish Wings (`effect-fiendish-wings`) | 9 | BaseSpeed | LIB | Ali (Ali Divine/Fiendish): velocita' di volo = velocita' terrestre per 10 min; il talento ha regole vuote e nessun toggle |
| 2 | Juvenile Flight (`effect-juvenile-flight`) | 9 | BaseSpeed+FlatModifier | LIB | Volo = velocita' terrestre, +3 m status con Fledgling Flight (predicato su talenti) |
| 2 | Gathering Moss (`effect-gathering-moss`) | 10 | FastHealing | LIB | Guarigione rapida pari al livello per 1 minuto |
| 2 | Replenishment of War (`effect-replenishment-of-war`) | 10 | ChoiceSet+TempHP | LIB | PF temp meta' livello o livello su critico (scelta); @item.origin.level = livello del PG |
| 2 | Scout (Incredible Scout) (`effect-scout-incredible-scout`) | 11 | FlatModifier | LIB | +2 circ all'iniziativa (Incredible Scout); l'iniziativa e' supportata dalla libreria |
| 2 | Shattershields (`effect-shattershields`) | 12 | FlatModifier | LIB | +1 circ CA (Cineticista L12): oggi solo offerta agli alleati (allyBuffCatalog), le offerte proprie non valgono per se' |
| 2 | Stance: Twinned Defense (`stance-twinned-defense`) | 14 | ChoiceSet+FlatModifier | LIB | +1 o +2 circ alla CA (scelta come Twin Parry), Fighter L16 |
| 2 | Amulet's Abeyance (`effect-amulets-abeyance`) | 1 | Resistance | altro:origin-level | Resistenza a tutti i danni 2+livello origine; thaumaturgeImplement.ts ha solo il testo, nessuna applicazione |
| 2 | Champion's Resistance (`effect-champions-resistance`) | 1 | Resistance | altro:origin-level | Resistenza a tutti i danni 2+livello dell'origine (Colpo Ritorsivo ricevuto); championReactionSystem.ts e' solo testo |
| 2 | Channeler's Stance (`effect-channelers-stance`) | 1 | RollOption+FlatModifier | altro:@spell.rank su danni incantesimo | Stance animista: bonus di stato ai danni = rango incantesimo; hasChannelersStance usa id "unknown", nessun effetto applicato |
| 2 | Clue In (`effect-clue-in`) | 1 | FlatModifier+AdjustModifier | altro:AdjustModifier | +1 circostanza al tiro (+2 con expertise investigatore dell'origine); effetto sull'alleato che riceve |
| 2 | Drink from the Chalice (`effect-drink-from-the-chalice`) | 1 | TempHP | altro:origin-level | PF temporanei 2+meta' livello origine (o 2+Car+livello con adepto); nessun supporto a @item.origin.level |
| 2 | Elemental Assault (`effect-elemental-assault`) | 1 | ChoiceSet+DamageDice+ItemAlteration | DamageDice | Colpi: +1d6 del tipo scelto (aria/terra/fuoco/acqua) e tratto dell'elemento |
| 2 | Field Discovery (Chirurgeon) (`effect-field-discovery-chirurgeon`) | 1 | TempHP | altro:TempHP con valore da origine (@item.origin Int) | TempHP = mod Int dell'origine a chi beve l'elisir di vita infuso (nessun calcolo in alchemist*: solo testo) |
| 2 | Giant's Lunge (`effect-giants-lunge`) | 1 | ItemAlteration | ItemAlteration | Tutte le armi da mischia e attacchi senza armi guadagnano portata 3 m (tratto reach) |
| 2 | Great Bear (`effect-great-bear`) | 1 | ChoiceSet+CreatureSize+GrantItem+FlatModifier | CreatureSize | Effetto ingrandire: taglia Grande/Enorme (Orso Possente), portata +3/+4,5 m, danno +2/+4 in mischia; ChoiceSet con scelte esplicite |
| 2 | Emblazon Armament (`effect-emblazon-armament`) | 2 | ChoiceSet+ItemAlteration+FlatModifier | scelta-oggetto-posseduto | Scudo +1 stato alla Robustezza o arma +1 stato ai danni (ChoiceSet su oggetti posseduti); featSupplementRules ha solo Emblazon Energy |
| 2 | Bespell Strikes (`effect-bespell-strikes`) | 4 | ChoiceSet+DamageDice+AdjustStrike+ItemAlteration | DamageDice | Colpi: +1d6 forza (tipo scelto) e tratto arcano; nessun codice (solo menzione in archetypeAdditionalFeats) |
| 2 | Divine Infusion (`effect-divine-infusion`) | 4 | DamageDice | DamageDice | Armi/attacchi senz'armi: +1d6/2d6/3d6 vitalita o vuoto per rango dell'incantesimo |
| 2 | Oversized Throw (`effect-oversized-throw`) | 4 | Strike+ItemAlteration | Strike | Fornisce un Colpo a distanza (1d10 contundente, gittata 6 m, lancio; 2d10 con specializzazione) |
| 2 | Fulminating Shot (`effect-fulminating-shot`) | 6 | ChoiceSet+DamageDice | DamageDice | Scelta energia (acido/freddo/elettricita'/fuoco) +1d6/2d6/3d6 al prossimo colpo di arma da fuoco o balestra |
| 2 | Amulet's Abeyance (Adept) (`effect-amulets-abeyance-adept`) | 7 | ChoiceSet+Resistance | altro:origin-level+scelta-tipo-danno | Resistenza al tipo di danno scelto = 5/10 per livello origine; ChoiceSet config damageTypes. thaumaturgeExploitVulnerability.ts solo canUse |
| 2 | Animalistic Brutality (`effect-animalistic-brutality`) | 8 | ChoiceSet+ItemAlteration | ItemAlteration | Aggiunge un tratto (backswing/forceful/parry/razing/sweep) all'attacco senz'armi dell'ira bestiale |
| 2 | Castigating Weapon (`effect-castigating-weapon`) | 10 | ItemAlteration+FlatModifier | altro:ItemAlteration+danno-per-rango | Armi/attacchi senz'armi: tratto santo/empio e danno spirito pari al rango (@item.level) |
| 3 | Adamantine Body (`effect-adamantine-body`) | 8 | Resistance | LIB | Resistenza a tutti i danni 2+meta' livello contro l'attacco scatenante (reazione) |
| 3 | Dismal Harvest (`effect-dismal-harvest`) | 8 | TempHP | LIB | PF temporanei 10+5 ogni 2 livelli dal 8 |
| 3 | Equitable Defense (`effect-equitable-defense`) | 8 | FlatModifier | LIB | +1 circostanza al prossimo Colpo contro la creatura segnata (rimuovi dopo il tiro) |
| 3 | Lead by Example (`effect-lead-by-example`) | 8 | FlatModifier | LIB | +2 circostanza al tiro per colpire contro il bersaglio marcato (si consuma al tiro) |
| 3 | Perfect Resistance (`effect-perfect-resistance`) | 8 | Resistance | LIB | Resistenza al tipo di scuola = livello per 1 round dopo un incantesimo ki; il talento base (meta' livello) e' in recalcDefenses.ts (flag houseOfPerfection) |
| 3 | Topple Giants (`effect-topple-giants`) | 8 | FlatModifier | LIB | +2 circ ad Atletica per l'alleato, rimosso dopo il tiro (Overwatch) |
| 3 | Arcane Propulsion (`effect-arcane-propulsion`) | 9 | BaseSpeed | LIB | Velocita di volo pari alla Velocita (come Dragon's Rage Wings gia' supportato altrove) |
| 3 | Azarketi Purification (`effect-azarketi-purification`) | 9 | FlatModifier | LIB | +2 stato ai TS continui contro veleni gia' in corpo |
| 3 | Brightness Seeker (`effect-brightness-seeker`) | 9 | ChoiceSet+FlatModifier | LIB | +1 stato al tiro scatenante (+2 se auspicio infausto); ChoiceSet esplicito |
| 3 | Cantorian Rejuvenation (`effect-cantorian-rejuvenation`) | 9 | TempHP | LIB | PF temporanei 10 (15 dal liv. 15) |
| 3 | Divine Wings (`effect-divine-wings`) | 9 | BaseSpeed | LIB | Volo pari alla Velocita |
| 3 | Moisture Bath (`effect-moisture-bath`) | 9 | Resistance | LIB | Resistenza fuoco e freddo pari a meta' livello |
| 3 | Shadow Sight (`effect-shadow-sight`) | 9 | Sense | LIB | Scurovisione superiore per 1 minuto (Sense greater-darkvision) |
| 3 | Undying Ferocity (`effect-undying-ferocity`) | 9 | TempHP | LIB | PF temp = livello (orco L9) |
| 3 | Wings of Air (`effect-wings-of-air`) | 9 | BaseSpeed | LIB | Velocita' di volo = Velocita' terrestre (sylph L9); pattern gia' usato per Dragon's Rage Wings |
| 3 | Close Contract (`effect-close-contract`) | 10 | TempHP | LIB | PF temporanei 5*(floor(liv/2))-10 |
| 3 | Phenom Verve (`effect-phenom-verve`) | 10 | FlatModifier | LIB | +1 status ai tiri per colpire con armi da fuoco o da mischia a una mano (predicato arma) |
| 3 | Shared Avoidance (`effect-shared-avoidance`) | 10 | FlatModifier | LIB | +2 circ ai TS contro il pericolo, rimosso dopo il tiro (Cleric L10) |
| 3 | Aura of Confidence (`effect-aura-of-confidence`) | 12 | FlatModifier | LIB | +2 stato ai TS contro effetti mentali (alleati nell'aura); modificatore condizionale |
| 3 | Ghosts in the Storm (`effect-ghosts-in-the-storm`) | 12 | FlatModifier | LIB | +2 status a Riflessi e Acrobazia |
| 3 | Ultimatum of Liberation (`effect-ultimatum-of-liberation`) | 12 | RollOption+FlatModifier+AdjustModifier | LIB | +2 status ai TS Volonta' contro effetti dell'oppressore (+3 entro 9 m): due toggle |
| 3 | Aura: Form a Flock (`aura-form-a-flock`) | 13 | TempHP+Weakness+Aura | LIB | PF temporanei 25 + debolezza 5 area/splash (aura dazzled sui nemici non gestita) |
| 3 | Aegis for the Innocent (`effect-aegis-for-the-innocent`) | 14 | FlatModifier | LIB | +1 stato alla CA (talento mitico) |
| 3 | Ascend (`effect-ascend`) | 14 | BaseSpeed | LIB | Volo pari al doppio della Velocita (talento mitico) |
| 3 | Bloc Tactics (`effect-bloc-tactics`) | 14 | RollOption+FlatModifier | LIB | Toggle: +4 stato Inganno e +3 stato ai TS contro fumi/sostanze inalate (talento mitico) |
| 3 | Channel Divine Spark (`effect-channel-divine-spark`) | 14 | TempHP+Resistance+GrantItem | LIB | PF temporanei = livello, resistenza fisica meta' livello, veloce (talento mitico) |
| 3 | Chosen Ward (`effect-chosen-ward`) | 14 | RollOption+FlatModifier+RollTwice | LIB | Toggle: +1 circostanza CA/Riflessi con origine o compagno adiacente (RollTwice non coperto) |
| 3 | Control Tower (`effect-control-tower`) | 14 | RollOption+FlatModifier | LIB | Toggle: +2 circostanza a Percepire per trovare nascosti/non individuati nel campo di sorveglianza |
| 3 | Don Thy Fervor (`effect-don-thy-fervor`) | 14 | FlatModifier | LIB | +2/+3 circostanza a Inganno/Diplomazia/Intimidire e controincantare (talento mitico) |
| 3 | Regional Specialty (`effect-regional-specialty`) | 14 | ChoiceSet+RollOption+FlatModifier | LIB | Bonus oggetto +3/+4 ai TS secondo elemento scelto (predicati inflicts: -> opzionali sul tiro) |
| 3 | Vengeful Remnant (`effect-vengeful-remnant`) | 14 | Resistance | LIB | Resistenza 10 a tutti i danni tranne forza, spirito, vitalita' (doppia vs non magico) |
| 3 | Abjure Harm (`effect-abjure-harm`) | 16 | Resistance | LIB | Resistenza fisica pari al livello (talento mitico) |
| 3 | Cry of Rebellion (`effect-cry-of-rebellion`) | 16 | FlatModifier | LIB | +2 stato a attacco, Percezione, TS, abilita (talento mitico) |
| 3 | One with the Spirits (`effect-one-with-the-spirits`) | 16 | FastHealing+GrantItem+AdjustStrike+RollOption+DamageAlteration | LIB | Guarigione rapida 5, Occultato, runa ghost touch e danno spirito opzionale |
| 3 | Channel the Godmind (`effect-channel-the-godmind`) | 17 | Sense | LIB | Senso del movimento preciso 60 ft |
| 3 | Tidal Shield (`effect-tidal-shield`) | 17 | FlatModifier | LIB | +4 circ alla CA (undine L17) |
| 3 | Shared Clarity (`effect-shared-clarity`) | 18 | FlatModifier | LIB | +2 circ al TS ripetuto contro effetto mentale (Cleric L18) |
| 3 | Soul Vessel Mount (`effect-soul-vessel-mount`) | 18 | FlatModifier | LIB | +6 m (20 ft) status alla Velocita' terrestre (Apocalypse Rider L18) |
| 3 | Tripartite Omen (`effect-tripartite-omen`) | 18 | FlatModifier | LIB | +1 status alla CA (Halcyon Speaker L18) |
| 3 | Aldori Swordlord (Temporary Hit Points) (`effect-aldori-swordlord-temporary-hit-points`) | 20 | ChoiceSet+TempHP | LIB | PF temporanei 5/10 per esito del colpo (ChoiceSet esplicito) |
| 3 | Living Epic (`effect-living-epic`) | 20 | FlatModifier | LIB | +1 status a attacco, Percezione, TS e abilita' per 7 giorni |
| 3 | Soul Oubliette (`effect-soul-oubliette`) | 20 | FastHealing | LIB | Guarigione rapida 15 (Splinter of Finality L20) |
| 3 | Stance: Cenotaph Stance (`stance-cenotaph-stance`) | 20 | TempHP+ActiveEffectLike | LIB | PF temp 10 a ogni inizio turno (la postura tiene lo scudo alzato) |
| 3 | Anadi Venom (`effect-anadi-venom`) | 1 | DamageDice | DamageDice | Zanne: +1d6 veleno (2d6 dal 12) sugli attacchi senz'armi zanne |
| 3 | Blade of the Heart (`effect-blade-of-the-heart`) | 1 | ChoiceSet+AdjustStrike | AdjustStrike | Aggiunge rune di proprieta' all'arma trasformata (AdjustStrike) |
| 3 | Bone Swarm (`effect-bone-swarm`) | 1 | Weakness+CreatureSize+Immunity+BaseSpeed+ActorTraits | CreatureSize | Taglia Enorme, volo 40, immunita grabbed/prone/restrained, debolezza 5 area/splash |
| 3 | Can't Fall Here (`effect-cant-fall-here`) | 1 | TempHP | altro:origin-level | PF temporanei pari al livello dell'origine; nessun supporto a @item.origin.level |
| 3 | Combat Premonition (`effect-combat-premonition`) | 1 | RollTwice | RollTwice | Iniziativa tirata due volte (peggiore o migliore) |
| 3 | Command Attention (`effect-command-attention`) | 1 | AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | TS contro effetti visivi: un grado di successo migliore |
| 3 | Drain Realm (`effect-drain-realm`) | 1 | DamageDice | DamageDice | Colpi: +1d8 danno del tipo del regno (tipo da flag actor) |
| 3 | Duelist's Challenge (`effect-duelists-challenge`) | 1 | FlatModifier | altro:valore da dadi arma (@weapon.dice) | Bonus circostanza ai danni = dadi dell'arma contro lo sfidato (penalita contro altri) |
| 3 | Empowered Onslaught (`effect-empowered-onslaught`) | 1 | ChoiceSet+AdjustModifier | AdjustModifier | Aumenta di 1 il bonus/penalita dell'aura di battaglia scelta (modifica un altro effetto) |
| 3 | Endemic Herbs (`effect-endemic-herbs`) | 1 | ChoiceSet+RollOption+FlatModifier | altro:ChoiceSet con valore oggetto | Bonus circostanza per terreno (Tempra/Riflessi/Volonta/Percezione/TS veleno e malattia); scelte con valore oggetto |
| 3 | Eternal Torch (`effect-eternal-torch`) | 1 | Strike+FlatModifier | Strike/AdjustStrike | Fiamma-torcia: Strike improvvisato + 1 fuoco |
| 3 | Favorable Winds (`effect-favorable-winds`) | 1 | AdjustStrike | AdjustStrike | Raggio incremento +3 m del colpo per armi con gittata <=3 m (solo per quel Colpo) |
| 3 | Fresh Produce (`effect-fresh-produce`) | 1 | Resistance | altro:formula @item.origin.level (livello origine come rango) | Resistenza vuoto = 2*(1+floor((livello origine-1)/2)); la libreria non risolve @item.origin.level |
| 3 | Guide the Timeline (`effect-guide-the-timeline`) | 1 | ChoiceSet+RollTwice | RollTwice | Scelta fortuna/sfortuna: tira due volte il prossimo attacco o prova (alleato migliore, nemico peggiore) |
| 3 | Guided by the Stars (`effect-guided-by-the-stars`) | 1 | ChoiceSet+RollTwice+FlatModifier | RollTwice | Tira due volte (migliore) la prossima prova di abilita' o TS, +1 circostanza se notte e stelle visibili |
| 3 | Harbinger's Armament (`effect-harbingers-armament`) | 1 | ChoiceSet+AdjustStrike | scelta-oggetto-posseduto | Scelta arma posseduta o bracciali + runa di proprieta' (fearsome/ghost touch/returning/shifting/vitalizing...) |
| 3 | Herald's Weapon (`effect-heralds-weapon`) | 1 | ChoiceSet+DamageAlteration+DamageDice+ItemAlteration | DamageDice | Danno sostituito/aggiunto: spirito, tratto consacrato, +2d4 spirito sull'arma scelta |
| 3 | Howling Aspect (`effect-howling-aspect`) | 1 | Strike | Strike | Fornisce Colpi senza armi (zanne 1d6 perforante, chioma di fiamme 1d4 fuoco) |
| 3 | Hunt Runelord (`effect-hunt-runelord`) | 1 | ChoiceSet+RollOption+FlatModifier+DamageDice | altro:ChoiceSet + FlatModifier + DamageDice | +2 circostanza a Percezione (cercare) e Intimidire (Demoralizzare) e +1d4 danni ai Colpi contro creature della scuola scelta |
| 3 | Hybrid Shape (Beastkin) (`effect-hybrid-shape-beastkin`) | 1 | Strike | Strike | Forma ibrida Beastkin: Colpo senza armi mascelle d4 perforante (agile, finesse); WerecreatureArchetypeModal non copre Beastkin |
| 3 | Improved Poison Weapon (`effect-improved-poison-weapon`) | 1 | ChoiceSet+DamageDice | scelta-oggetto-posseduto | Scelta arma posseduta (tagliente/perforante) e +2d4 danni da veleno |
| 3 | Inventive Offensive (`effect-inventive-offensive`) | 1 | ChoiceSet+ItemAlteration | ItemAlteration | Scelta arma da mischia posseduta e tratto aggiunto (letale d6, disarmare, spingere, ecc.) |
| 3 | Invoke Movement (`effect-invoke-movement`) | 1 | ChoiceSet+BaseSpeed | altro:ChoiceSet config speedTypes + BaseSpeed | Scelta velocita' (scavare/scalare/volare/nuotare) uguale alla terrestre; scelte tramite config speedTypes |
| 3 | Invoke Offense (`effect-invoke-offense`) | 1 | Strike+ItemAlteration | Strike | Colpo senza armi spirito 1d8 (agile, finesse, magico) con runa striking dal liv. 5 |
| 3 | Kindle Inner Flames (`effect-kindle-inner-flames`) | 1 | FlatModifier | altro:formula @item.origin.level (livello origine come rango) | +1/+2 status a Riflessi e Acrobazia (2 se livello origine >= 12) |
| 3 | Legendary Monster (`effect-legendary-monster`) | 1 | ChoiceSet+BaseSpeed+DamageDice+GrantItem | altro:ChoiceSet + BaseSpeed + DamageDice + GrantItem | Legendary Monster (yaoguai): scelta ingrandire/danno/volo, +1d4 danno, volo = velocita'; il talento ha solo un RollOption |
| 3 | Memory of Skill (`effect-memory-of-skill`) | 1 | ChoiceSet+ActiveEffectLike | ActiveEffectLike | Scelta abilita' (config skills) e rango di competenza +1 temporaneo |
| 3 | Mentor of Legends (`effect-mentor-of-legends`) | 1 | TempHP | altro:formula @item.origin.level (livello origine come rango) | PF temporanei pari a meta' livello dell'origine |
| 3 | Ocean's Balm (`effect-oceans-balm`) | 1 | Resistance | altro:formula @item.origin.level (livello origine come rango) | Resistenza fuoco = floor((livello origine-1)/2)+2; la libreria non risolve @item.origin.level |
| 3 | Oni Form (`effect-oni-form`) | 1 | CreatureSize+GrantItem+ActiveEffectLike | CreatureSize | Taglia Grande, Maldestro 1, portata +1,5 m con Trasformazione Superiore |
| 3 | Orchard's Endurance (`effect-orchards-endurance`) | 1 | Resistance+RollTwice | altro:formula @item.origin.level + RollTwice | Resistenza contundente/perforante 5 (7 da liv. 18 origine) e tiro doppio per recuperare dal danno persistente |
| 3 | Rallying Charge (Marshal) (`effect-rallying-charge-marshal`) | 1 | TempHP | altro:TempHP-da-origine | PF temp = mod Car del Marshal (origine, un alleato): valore dall'origine |
| 3 | Share Rage (`effect-share-rage`) | 1 | FlatModifier+AdjustModifier+TempHP | AdjustModifier | Rabbia condivisa a un alleato: +2 danni mischia (meta' agile), PF temp liv+Cos |
| 3 | Siphon Torment (`effect-siphon-torment`) | 1 | TempHP | altro:TempHP-da-origine | PF temp = livello del minotauro al bersaglio di Claim Curse: valore dall'origine |
| 3 | Spiral Sworn (`effect-spiral-sworn`) | 1 | RollOption+FlatModifier | altro:bonus per dado d'arma | +1 status ai danni per dado arma (e rango incantesimo) vs non morti: toggle |
| 3 | Starlit Transformation (`effect-starlit-transformation`) | 1 | ChoiceSet+RollOption+FlatModifier+ItemAlteration+DamageAlteration+AdjustStrike+AdjustModifier | scelta-oggetto-posseduto | Arma scelta: +1 status ai danni e dardi di luce stellare (Strike) |
| 3 | Striking Retribution (`effect-striking-retribution`) | 1 | AdjustModifier | AdjustModifier | +2 -> +4 circ ai danni contro alghollthu (AdjustModifier); bonus base +2 passivo non modellato |
| 3 | Tail Toxin (`effect-tail-toxin`) | 1 | ChoiceSet+FlatModifier | scelta-oggetto-posseduto | Veleno persistente = livello al prossimo Colpo con arma scelta (kobold) |
| 3 | Tap the Past (`effect-tap-the-past`) | 1 | RollTwice+AdjustDegreeOfSuccess | RollTwice | Tira due volte (migliore) e grado di successo migliorato su Recall Knowledge (samsaran) |
| 3 | Unleash Yaoguai Might (`effect-unleash-yaoguai-might`) | 1 | FlatModifier+Aura+RollOption+GrantItem+ChoiceSet+Resistance+FastHealing+CreatureSize+AdjustModifier | altro:piu' effetti per eredita' | Effetti per eredita' (CA +1, resistenza a scelta, guarigione rapida 5, Enlarge) |
| 3 | Wish for Luck (`effect-wish-for-luck`) | 1 | RollTwice | RollTwice | Tira due volte (migliore) su attacco, TS o abilita' (Wish for Luck) |
| 3 | Sniping Duo Dedication (`effect-sniping-duo-dedication`) | 2 | FlatModifier+RollOption | altro:bonus per dado d'arma | +1 circ per dado dell'arma ai danni (toggle); valore = dadi dell'arma |
| 3 | Ursine Avenger Form (`effect-ursine-avenger-form`) | 2 | Strike | Strike | Forma: attacchi senza armi mascelle 1d8 e artigli 1d6 agile (Strike) |
| 3 | Accept Echo (`effect-accept-echo`) | 4 | FlatModifier+ActiveEffectLike+MartialProficiency | altro:ActiveEffectLike+MartialProficiency | +4 stato ai TS contro possessione + gradi abilita/arma scelti |
| 3 | Draconic Resilience (`effect-draconic-resilience`) | 4 | FlatModifier+Resistance | altro:origin-level | +1 stato alla CA + resistenza contundente meta' livello dell'origine |
| 3 | In Lightning, Life (`effect-in-lightning-life`) | 4 | TempHP | altro:TempHP con valore libero (badge) | PF temporanei di valore variabile (@item.badge.value) |
| 3 | Inspiring Recitation (`effect-inspiring-recitation`) | 4 | ChoiceSet+FlatModifier | altro:ChoiceSet config skills + valore dal rango | Scelta abilita' (config skills) e bonus status pari al rango in Esibizione (2-4) |
| 3 | Steel Yourself! (`effect-steel-yourself`) | 4 | TempHP+FlatModifier | altro:TempHP-da-origine | PF temp = mod Car dell'origine, +2 circ a Tempra |
| 3 | Blood and Spirit (`effect-blood-and-spirit`) | 5 | ChoiceSet+AdjustStrike+DamageDice | scelta-oggetto-posseduto | Arma scelta fra quelle possedute: +1d6 spirito santo/empio |
| 3 | Elemental Bulwark (`effect-elemental-bulwark`) | 5 | ChoiceSet+ActiveEffectLike+Resistance | altro:ActiveEffectLike+ChoiceSet | Resistenza all'elemento scelto (5, +5 migliorato, +meta' livello dualborn) letta da flag ActiveEffectLike |
| 3 | Envenom Fangs (`effect-envenom-fangs`) | 5 | DamageDice | DamageDice | Prossimo Colpo di zanne: +1d6 veleno persistente |
| 3 | Fortify Shield (`effect-fortify-shield`) | 5 | GrantItem+ItemAlteration | ItemAlteration | Alza Scudo e Durezza dello scudo +livello (modifica alla durezza dello scudo equipaggiato) |
| 3 | Left-Hand Blood (`effect-left-hand-blood`) | 5 | ChoiceSet+DamageDice | scelta-oggetto-posseduto | Scelta arma posseduta e +1d4 veleno persistente |
| 3 | Mutate Weapon (`effect-mutate-weapon`) | 5 | ChoiceSet+DamageDice+ItemAlteration+FlatModifier | altro:ItemAlteration + DamageDice + FlatModifier su attacco scelto | Scelta attacco Arma Vivente: dado di danno +1 passo e portata 3 m oppure +1 status al tiro per colpire |
| 3 | Signature Weapon (`effect-signature-weapon`) | 5 | ChoiceSet+CriticalSpecialization+AdjustStrike | scelta-oggetto-posseduto | Specializzazione critica sull'arma scelta (+ materiali): ChoiceSet su oggetti posseduti |
| 3 | Stance: Jotun's Battle Stance (`stance-jotuns-battle-stance`) | 5 | ItemAlteration | ItemAlteration | Arma a due mani senza portata ottiene portata 3 m (ItemAlteration) |
| 3 | Stance: Stretching Reach (`stance-stretching-reach`) | 5 | ItemAlteration | ItemAlteration | Arma a due mani senza portata ottiene portata 3 m (ItemAlteration) |
| 3 | Towering Presence (`effect-towering-presence`) | 5 | CreatureSize+FlatModifier+GrantItem | CreatureSize | Taglia Large, portata +1,5 m, +2 status danni mischia, Maldestro |
| 3 | Heaven's Thunder (`effect-heavens-thunder`) | 6 | FlatModifier | altro:FlatModifier danno = n dadi dell'arma | Danni extra elettricita' e sonico pari al numero di dadi dell'arma nei Colpi senza armi o armi monaco |
| 3 | Multifaceted Will (`effect-multifaceted-will`) | 6 | FlatModifier | altro:ChoiceSet tradizione + FlatModifier con predicato | +1 status ai TS contro incantesimi della tradizione scelta (tradizione dal flag dell'origine) |
| 3 | Pistolero's Challenge (`effect-pistoleros-challenge`) | 6 | ChoiceSet+FlatModifier | altro:valore dal rango abilita' dell'origine | +2/+3/+4 status ai danni dei Colpi contro il bersaglio marcato (valore dal rango dell'origine in Inganno/Intimidire) |
| 3 | Stance: Desert Wind (`stance-desert-wind`) | 6 | RollOption+FlatModifier+AdjustModifier | altro:danno aggiuntivo impulsi | Danno taglio aggiuntivo agli impulsi d'aria (doppio se bersaglio singolo) |
| 3 | Stance: Sky and Heaven Stance (`stance-sky-and-heaven-stance`) | 6 | Strike+Resistance | Strike | Strike unico 1d10 tagliente (brawling) e resistenza elettricita'/sonoro |
| 3 | A Little Bird Told Me... (`effect-a-little-bird-told-me`) | 8 | BattleForm | BattleForm | Forma di battaglia (uccellino): CA, volo 25, debolezza 5 fisico |
| 3 | Conductive Sphere (`effect-conductive-sphere`) | 8 | RollOption+AdjustStrike+Resistance | altro:origin-level+AdjustStrike | Resistenza elettricita pari al livello dell'origine + runa shock sui Colpi metallici |
| 3 | Nothing Personal (`effect-nothing-personal`) | 8 | RollOption+DamageDice | DamageDice | Primo Colpo del round infligge dadi extra dell'arma al bersaglio marcato (1/2/3 dadi per livello) |
| 3 | Precious Ammunition (`effect-precious-ammunition`) | 8 | ChoiceSet+AdjustStrike | AdjustStrike | Scelta materiale (ferro freddo/argento/adamantio da liv. 14) per frecce o quadrelli |
| 3 | Soul Well (`effect-soul-well`) | 8 | Aura+ActiveEffectLike | altro:ActiveEffectLike dying.max | Soglia morte a dying 5 per creature viventi nell'aura (ActiveEffectLike) |
| 3 | Soul Well (Additional Damage) (`effect-soul-well-additional-damage`) | 8 | DamageDice | DamageDice | Pugnale spettrale: +1 dado di danno arma fino a fine turno successivo |
| 3 | Energize Bite (`effect-energize-bite`) | 9 | DamageDice | DamageDice | Morso: +1d6 del tipo del benefattore draconico (tipo da flag actor) |
| 3 | Hone Claws (`effect-hone-claws`) | 9 | DamageDice | DamageDice | Artigli infliggono +1d6 sanguinamento |
| 3 | Mineral Deposits (`effect-mineral-deposits`) | 9 | ChoiceSet+AdjustStrike | AdjustStrike | Scelta materiale (ferro freddo/argento/adamantio) per gli artigli |
| 3 | Rampaging Form (`effect-rampaging-form`) | 9 | BattleForm+DamageDice | BattleForm | Forma Huge (kitsune, variante fuoco): CA 18+liv, vola 40, mascelle, immunita' fuoco |
| 3 | Rampaging Form (Frozen Winds Kitsune) (`effect-rampaging-form-frozen-winds-kitsune`) | 9 | BattleForm+DamageDice | BattleForm | Forma Huge (kitsune, variante freddo): CA 18+liv, vola 40, mascelle, immunita' freddo |
| 3 | Sheltering Wing (`effect-sheltering-wing`) | 9 | FlatModifier+AdjustModifier | AdjustModifier | +1 circ CA e TS contro incantesimi, +2 con Dragon's Flight (AdjustModifier upgrade) |
| 3 | Lesson of the Splintered Aegis (`effect-lesson-of-the-splintered-aegis`) | 10 | RollTwice | RollTwice | Tira due volte (migliore) il prossimo Colpo o attacco magico contro il bersaglio |
| 3 | Stance: Spear of Doom (`stance-spear-of-doom`) | 10 | Weakness | altro:override valore debolezza maledetta | Debolezza maledetta = livello invece di meta' livello con la postura (WoL): fighterWarriorOfLegend.ts usa meta' livello |
| 3 | The Truth As I See It (`effect-the-truth-as-i-see-it`) | 10 | RollTwice | RollTwice | Tira due volte (migliore) su Inganno per Mentire, una volta al giorno |
| 3 | Emblazon Antimagic (`effect-emblazon-antimagic`) | 12 | ChoiceSet+FlatModifier | scelta-oggetto-posseduto | Scudo: bonus CA dello scudo ai TS contro la magia (ChoiceSet su oggetti posseduti) |
| 3 | Emergency Medical Assistance (`effect-emergency-medical-assistance`) | 12 | ItemAlteration | ItemAlteration | Abbassa la CD dei test piatti contro il danno persistente da 15 a 10 (ItemAlteration su condizione) |
| 3 | Ghosts in the Storm (Move) (`effect-ghosts-in-the-storm-move`) | 12 | GrantItem+AdjustStrike | AdjustStrike | Occultato + rune shock sui Colpi (variante Muovi); condizione Occultato come GrantItem in memoria |
| 3 | Hungry Blade (`effect-hungry-blade`) | 12 | AdjustStrike | AdjustStrike | Pugnale spettrale con runa keen contro il bersaglio marcato |
| 3 | Packed with Flavor (`effect-packed-with-flavor`) | 12 | TempHP | altro:formula rango abilita' dell'origine | PF temporanei 5 (10 se rango Artigianato origine maestro) |
| 3 | Bless Ally (`effect-bless-ally`) | 14 | RollTwice | RollTwice | Tira due volte sul prossimo TS Volonta (talento mitico) |
| 3 | Channeling Block (`effect-channeling-block`) | 14 | ItemAlteration | ItemAlteration | Aumenta la Robustezza dello scudo (ItemAlteration) |
| 3 | Invigorating Surge (`effect-invigorating-surge`) | 14 | TempHP | altro:formula @item.origin.level (livello origine come rango) | PF temporanei pari al livello dell'origine |
| 3 | Lord of the Fiends (`effect-lord-of-the-fiends`) | 14 | AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | Successo diventa critico su Inganno/Diplomazia/Intimidire contro demoni |
| 3 | Stance: Assume Earth's Mantle (`stance-assume-earths-mantle`) | 14 | ChoiceSet+CreatureSize+BaseSpeed+FlatModifier+ActiveEffectLike | CreatureSize | Taglia Large, Velocita' di scalare, +1 circ Tempra, Forza +4 (Cineticista L14) |
| 3 | A Challenge for Heroes (Ally) (`effect-a-challenge-for-heroes-ally`) | 16 | TempHP | altro:origin-level | PF temporanei pari al livello dell'origine (esemplare); nessun supporto a @item.origin.level |
| 3 | Steal Death (`effect-steal-death`) | 16 | RollOption+FastHealing | altro:FastHealing da contatore | Guarigione rapida da contatore (aumenta a ogni uso): valore da badge |
| 3 | Terrifying Mien (`effect-terrifying-mien`) | 16 | Resistance | altro:Resistance da condizione/badge | Resistenza a contundente/perforante/tagliente = 4x valore Spaventato dell'attaccante |
| 3 | To War! (`effect-to-war`) | 16 | TempHP+RollOption+FlatModifier | altro:TempHP-da-origine | PF temp = livello dell'origine e +2 status ai danni (toggle) vs nemico danneggiato dalla cavalcatura |
| 3 | Core Cannon (`effect-core-cannon`) | 17 | RollOption+GrantItem+ChoiceSet+ItemAlteration | Strike/AdjustStrike | Colpo Cannone: 3d8 fuoco + 3d6 forza, runa di potenziamento scelta |
| 3 | Great Tengu Form (`effect-great-tengu-form`) | 17 | FlatModifier+CreatureSize+BaseSpeed+GrantItem | CreatureSize | Taglia Enorme, +4 danno mischia, volo = max(20, terrestre), Maldestro; richiede CreatureSize/BaseSpeed |
| 3 | Reckless Abandon (Goblin) (`effect-reckless-abandon-goblin`) | 17 | AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | Fallimento/critico sui TS contro effetto dannoso diventa successo (goblin L17) |
| 3 | Shield Paragon Benefit (`effect-shield-paragon-benefit`) | 17 | FlatModifier | altro:valore-da-origine | Bonus CA dello scudo dell'origine (Taumaturgo): valore da altra creatura |
| 3 | Creature of Myth (Energy Aegis) (`effect-creature-of-myth-energy-aegis`) | 18 | Immunity+FlatModifier | altro:ChoiceSet da flag origine | Immunita al tipo scelto + bonus +1 contro creature del tratto: scelte lette da flag dell'origine (talento mitico) |
| 3 | Guiding Words (`effect-guiding-words`) | 18 | RollTwice | RollTwice | Tira due volte e prendi il migliore sul primo tiro per colpire |
| 3 | Guillotine Blade (`effect-guillotine-blade`) | 18 | AdjustStrike | AdjustStrike | Pugnale spettrale con effetto della runa vorpal |
| 3 | Shining Glory (`effect-shining-glory`) | 18 | FlatModifier+AdjustModifier | AdjustModifier | +3 status ad attacchi e abilita'; TS contro paura a +3 (AdjustModifier upgrade) |
| 3 | You Can't Kill an Idea (`effect-you-cant-kill-an-idea`) | 20 | AdjustModifier | AdjustModifier | Bonus di Aiutare +1 (mitico L20): AdjustModifier |

### 4.3 oggetto (264)

| P | nome | liv | chiavi | meccanismo | nota |
|---|---|---|---|---|---|
| 1(2) | Dueling Cape (`effect-dueling-cape`) | 0 | FlatModifier | LIB | Dueling Cape: +1 circostanza alla CA e a Inganno per Fintare mentre e' in posizione protettiva (nessuna regola passiva nel gear) |
| 1(2) | Energy Mutagen (Lesser) (`effect-energy-mutagen-lesser`) | 1 | ChoiceSet+Weakness+FlatModifier+Resistance | LIB | ChoiceSet energia + Weakness/Resistance + FlatModifier danno melee: tutte chiavi supportate |
| 1(2) | Forward March! (`effect-forward-march`) | 1 | FlatModifier | LIB | +2 status all'iniziativa (selettore initiative gia' gestito) |
| 1(2) | Parry (`effect-parry`) | 1 | ChoiceSet+FlatModifier | LIB | +1 circostanza alla CA (Parata) con ChoiceSet yes/no per bonus aumentato; oggi solo Raise Haft del Guardiano |
| 1(2) | Sanguine Mutagen (Lesser) (`effect-sanguine-mutagen-lesser`) | 1 | FlatModifier | LIB | +1 oggetto TS Tempra/Riflessi (+2 vs malattia/veleno/affaticato); malus 1d6 sanguinamento solo nota |
| 1(2) | Serene Mutagen (Lesser) (`effect-serene-mutagen-lesser`) | 1 | FlatModifier+RollOption+AdjustModifier | LIB+AdjustModifier | +1 Volonta e Perc/Med/Nat/Rel/Sopr (+2 TS Volonta vs mentale); malus -1 attacchi, CD incantesimi (toggle), -1 per dado danno |
| 1(2) | Silvertongue Mutagen (Lesser) (`effect-silvertongue-mutagen-lesser`) | 1 | FlatModifier+AdjustDegreeOfSuccess+ChoiceSet+ActiveEffectLike | LIB+AdjustDegreeOfSuccess+ActiveEffectLike | +1 oggetto Ingannare/Diplomazia/Intimidire/Esibirsi; -2 sulle abilita di conoscenza; crit fail->fail; abilita addestrata -> non addestrata |
| 1(2) | Soothing Tonic (`effect-soothing-tonic`) | 1 | ChoiceSet+FastHealing | LIB | Guarigione rapida 1/3/5/10 per variante (Soothing Tonic Lesser..Major), ChoiceSet esplicito |
| 1(2) | Theatrical Mutagen (Lesser) (`effect-theatrical-mutagen-lesser`) | 1 | FlatModifier | LIB | +1 oggetto Acrobazia/Artigianato/Esibizione, proficiency = livello se non addestrato, +5 ft status Velocita, -1 Percezione/Volonta |
| 1(2) | Spun Cloud (White) (`effect-spun-cloud-white`) | 2 | FlatModifier | LIB | +10 ft oggetto a Velocita terrestre e di volo (Spun Cloud White), consumabile L2 |
| 1(2) | Bracelet of Dashing (`effect-bracelet-of-dashing`) | 3 | FlatModifier | LIB | Bracelet of Dashing: +10 ft status a Velocita' (land-speed) per 1 minuto; bonus Acrobazia gia' passivo nel gear |
| 1(2) | Drowsy Sun Eye Drops (`effect-drowsy-sun-eye-drops`) | 3 | Sense | LIB | Drowsy Sun Eye Drops: scurovisione 30 ft (Sense darkvision) |
| 1(2) | Sanguine Mutagen (Moderate) (`effect-sanguine-mutagen-moderate`) | 3 | FlatModifier | LIB | +2 oggetto TS Tempra/Riflessi (+3 vs malattia/veleno/affaticato); malus sanguinamento solo nota |
| 1(2) | Serene Mutagen (Moderate) (`effect-serene-mutagen-moderate`) | 3 | FlatModifier+RollOption+AdjustModifier | LIB+AdjustModifier | +2 Volonta e Perc/Med/Nat/Rel/Sopr (+3 TS Volonta vs mentale); malus -1 attacchi, CD incantesimi (toggle), -1 per dado danno |
| 1(2) | Silvertongue Mutagen (Moderate) (`effect-silvertongue-mutagen-moderate`) | 3 | FlatModifier+AdjustDegreeOfSuccess+ChoiceSet+ActiveEffectLike | LIB+AdjustDegreeOfSuccess+ActiveEffectLike | +2 oggetto Ingannare/Diplomazia/Intimidire/Esibirsi; -2 sulle abilita di conoscenza; crit fail->fail; abilita addestrata -> non addestrata |
| 1(2) | Spiderfoot Brew (Lesser) (`effect-spiderfoot-brew-lesser`) | 3 | FlatModifier+BaseSpeed | LIB | Velocita scalare 15 ft e +1 oggetto Atletica per Scalare (condizionale), 1 minuto |
| 1(2) | Theatrical Mutagen (Moderate) (`effect-theatrical-mutagen-moderate`) | 3 | FlatModifier | LIB | +2 oggetto Acrobazia/Artigianato/Esibizione, proficiency = livello se non addestrato, +5 ft status Velocita, -1 Percezione/Volonta |
| 1(2) | Obsidian Goggles (`effect-obsidian-goggles`) | 5 | Sense | LIB | Scurovisione 1 ora (attivazione) |
| 1(2) | Sea Touch Elixir (Greater) (`effect-sea-touch-elixir-greater`) | 5 | BaseSpeed | LIB | Velocita nuotare 20 ft per 24 ore (Elisir Tocco del Mare Maggiore) |
| 1(2) | Sea Touch Elixir (Lesser) (`effect-sea-touch-elixir-lesser`) | 5 | BaseSpeed | LIB | Velocita nuotare 20 ft per 10 minuti (Elisir Tocco del Mare Minore) |
| 1(2) | Skinstitch Salve (`effect-skinstitch-salve`) | 7 | FlatModifier+AdjustDegreeOfSuccess | LIB+AdjustDegreeOfSuccess | +2 oggetto Medicina; Curare Ferite/Medicina da Battaglia: successo->critico (AdjustDegreeOfSuccess con predicato azione) |
| 1(2) | Slippers of Spider Climbing (`effect-slippers-of-spider-climbing`) | 7 | BaseSpeed | LIB | Velocita scalare 20 ft per 1 minuto (Pantofole del Ragno) |
| 2(3) | Animal Blind (`effect-animal-blind`) | 0 | FlatModifier | LIB | +4 circostanza a Furtivita' per Nascondersi (predicato action:hide, atomo situazionale) |
| 2(3) | Qat (Stage 1) (`effect-qat-stage-1`) | 0 | FlatModifier | LIB | +1 item ai TS Riflessi (stadio 1 di Qat) |
| 2(3) | Be the Band (`effect-be-the-band`) | 1 | TempHP | LIB | Be the Band: 15 PF temporanei (Blakenshipper, L7) |
| 2(3) | Be the Band (Sustain) (`effect-be-the-band-sustain`) | 1 | TempHP | LIB | Be the Band (sustain): 5 PF temporanei (Blakenshipper, L7); la sheet imposta THP all'attivazione |
| 2(3) | Call to Arms (`effect-call-to-arms`) | 1 | FlatModifier | LIB | Fife of the Faithful (Call to Arms): +1 status ai TS fino a inizio turno (distinto da spell-effect Call to Arms in libreria) |
| 2(3) | Grit (Stage 1) (`effect-grit-stage-1`) | 1 | FlatModifier | LIB | +1 item ad Atletica/Artigianato/Intrattenere (stadio 1 di Grit) |
| 2(3) | Grit (Stage 2) (`effect-grit-stage-2`) | 1 | FlatModifier | LIB | +1 item ad Atletica/Artigianato/Intrattenere e -2 item Percezione (stadio 2 di Grit) |
| 2(3) | Grit (Stage 3) (`effect-grit-stage-3`) | 1 | FlatModifier | LIB | -4 item a Percezione (stadio 3 di Grit) |
| 2(3) | Inspirational Salute (`effect-inspirational-salute`) | 1 | FlatModifier | LIB | +1 status ai danni e ai TS contro paura (Salute Ispiratrice) |
| 2(3) | Sage's Lash (Turquoise) (`effect-sages-lash-turquoise`) | 1 | FlatModifier | LIB | +2 status al prossimo TS Volonta (Sage's Lash, aura 30 ft, apex L18) |
| 2(3) | Season of Grit (`effect-season-of-grit`) | 1 | FlatModifier+Resistance | LIB | +1 status TS Tempra e resistenza 5 ai danni persistenti per 1 minuto (Constant Crosier) |
| 2(3) | Shrine Inarizushi (`effect-shrine-inarizushi`) | 1 | RollOption+FlatModifier | LIB | +1 status a Percezione sul tiro separato di Cercare in esplorazione (toggle RollOption), 1 ora |
| 2(3) | Song of Soothing (`effect-song-of-soothing`) | 1 | FlatModifier | LIB | +1 status ai TS vs effetti mentali (predicato situazionale), 1 minuto (Singing Shortbow, canto che tocca anche gli alleati) |
| 2(3) | Swagger (`effect-swagger`) | 1 | FlatModifier | LIB | +1 status ad attacchi e Tempra, +1 TS Volonta vs mentale (Swagger Stick, aura), 1 round |
| 2(3) | The Hammer of Hooves (`effect-the-hammer-of-hooves`) | 1 | FlatModifier | LIB | +1 status a Natura per Comandare un animale (predicato azione, situazionale) |
| 2(3) | The Hammer of Hooves (Mount Speed) (`effect-the-hammer-of-hooves-mount-speed`) | 1 | FlatModifier | LIB | +10 status a tutte le Velocita (attivazione del Guangu: effetto sul destriero cavalcato) |
| 2(3) | Tteokguk of Time Advancement (`effect-tteokguk-of-time-advancement`) | 1 | RollOption+FlatModifier | LIB | Toggle: +4 status a Inganno per spacciarsi per un'altra eta e proficiency = livello se non addestrato (RollOption), 1 giorno |
| 2(3) | Wyrm Spindle - Armor (`effect-wyrm-spindle-armor`) | 1 | ChoiceSet+Resistance | LIB | Spellheart armatura: resistenza 5/10/15 a fuoco, forza, mentale, spirito per variante |
| 2(3) | Aromatic Ammunition (`effect-aromatic-ammunition`) | 2 | RollOption+FlatModifier | LIB | +1 item a Sopravvivenza per Tracciare la creatura segnata (RollOption toggle aromatic-ammo) |
| 2(3) | Bloodhound Mask (Lesser) (`effect-bloodhound-mask-lesser`) | 2 | Sense+FlatModifier | LIB | Bloodhound Mask (Minore): olfatto 15 ft imprecisa e +1 item a Sopravvivenza per Tracciare via odore |
| 2(3) | Bronze Bull Pendant (`effect-bronze-bull-pendant`) | 2 | FlatModifier | LIB | Bronze Bull Pendant: +1 item ad Atletica per Spintonare (removeAfterRoll) |
| 2(3) | It Can't Hurt You (`effect-it-cant-hurt-you`) | 2 | FlatModifier | LIB | +1 status al TS contro paura (removeAfterRoll) |
| 2(3) | Portable Animal Blind (`effect-portable-animal-blind`) | 2 | FlatModifier | LIB | +2 circostanza a Furtivita' per Nascondersi (predicato azione = opzionale) |
| 2(3) | Triangular Teeth (`effect-triangular-teeth`) | 2 | FlatModifier | LIB | +2 status ai danni del prossimo Strike contro la creatura marcata (predicato target:mark, removeAfterRoll) |
| 2(3) | Auric Noodles (`effect-auric-noodles`) | 3 | FlatModifier | LIB | +1 item a Arcano/Natura/Religione/Occultismo per Identificare Magia (predicato action:identify-magic) |
| 2(3) | Bedroll of Deep Slumber (`effect-bedroll-of-deep-slumber`) | 3 | TempHP | LIB | Bedroll of Deep Slumber: 5 PF temporanei al risveglio (TempHP) |
| 2(3) | Bracers of Missile Deflection (`effect-bracers-of-missile-deflection`) | 3 | FlatModifier | LIB | Bracers of Missile Deflection: +2 circostanza alla CA contro l'attacco scatenante (reazione) |
| 2(3) | Bragging Rights (Status Bonus) (`effect-bragging-rights-status-bonus`) | 3 | FlatModifier | LIB | Doom Switch (Bragging Rights): +1 status agli attacchi contro il bersaglio segnato (predicato target:enemy, toggle contro il bersaglio) |
| 2(3) | Bragging Rights (Status Penalty Critical Failure) (`effect-bragging-rights-status-penalty-critical-failure`) | 3 | FlatModifier | LIB | Doom Switch (crit. fallimento): -2 status agli attacchi contro il bersaglio segnato (penalita' a se') |
| 2(3) | Bragging Rights (Status Penalty Failure) (`effect-bragging-rights-status-penalty-failure`) | 3 | FlatModifier | LIB | Doom Switch (fallimento): -1 status agli attacchi contro il bersaglio segnato (penalita' a se') |
| 2(3) | Diplomat's Charcuterie (`effect-diplomats-charcuterie`) | 3 | FlatModifier | LIB | Diplomat's Charcuterie: +1 item a Diplomazia (Fare Buona Impressione) e Percezione (Intuire Intenzioni) |
| 2(3) | Enhanced Hearing Aids (`effect-enhanced-hearing-aids`) | 3 | FlatModifier | LIB | +1 item Percezione (solo uditiva: la regola Foundry non ha predicato); attivazione 10 min |
| 2(3) | Extra Warming (`effect-extra-warming`) | 3 | Resistance+FlatModifier | LIB | Resistenza freddo 3 e -2 item Percezione: chiavi supportate |
| 2(3) | Flutter Net (`effect-flutter-net`) | 3 | FlatModifier | LIB | +1 item ai TS contro effetti di sciami (predicato origin:trait:swarm = modificatore opzionale) |
| 2(3) | Potion of Minute Echoes (`effect-potion-of-minute-echoes`) | 3 | FlatModifier | LIB | +2 status a Percezione uditiva (predicato auditory = opzionale) |
| 2(3) | Rime Crystal - Armor (`effect-rime-crystal-armor`) | 3 | ChoiceSet+Resistance | LIB | Spellheart armatura: Resistenza freddo per variante (ChoiceSet esplicito) |
| 2(3) | Thurible of Revelation (`effect-thurible-of-revelation`) | 3 | ChoiceSet+FlatModifier+AdjustDegreeOfSuccess+AdjustModifier | LIB+AdjustModifier+AdjustDegreeOfSuccess | +1/+2/+3 oggetto Religione e crit fail->fail su Decifrare Scritti (AdjustDegreeOfSuccess + AdjustModifier per variante) |
| 2(3) | Tracker's Stew (`effect-trackers-stew`) | 3 | FlatModifier | LIB | +1 oggetto a Sopravvivenza per Cancellare Tracce e Seguire Tracce (predicato azione), 1 giorno |
| 2(3) | Trinity Geode - Armor (`effect-trinity-geode-armor`) | 3 | ChoiceSet+Resistance | LIB | Spellheart armatura: resistenza fisica (eccetto adamantio) 1/3/5, doppia per incantesimo non trucchetto (ChoiceSet esplicito) |
| 2(3) | Witch's Finger (`effect-witchs-finger`) | 3 | Resistance | LIB | Resistenza 3 al freddo per 1 ora (Witch's Finger, consumabile alchemico) |
| 2(3) | Cinnamon Seers (`effect-cinnamon-seers`) | 4 | FlatModifier | LIB | Cinnamon Seers: +1 item a Ricordare Conoscenza (arcano/occultismo/natura/religione/lore) |
| 2(3) | Dragon Turtle Scale (`effect-dragon-turtle-scale`) | 4 | ChoiceSet+BaseSpeed | LIB | Dragon Turtle Scale: velocita' di nuoto meta' (o intera Greater) della terrestre; varieta' ChoiceSet esplicita, solo BaseSpeed |
| 2(3) | Spiny Lodestone - Armor (`effect-spiny-lodestone-armor`) | 4 | ChoiceSet+FlatModifier+AdjustModifier+Resistance | LIB+AdjustModifier | Spellheart armatura: oggetto +1/+2 Atletica e resistenza 2/5/10 ai danni non letali per variante (upgrade AdjustModifier) |
| 2(3) | Thorn Triad - Armor (`effect-thorn-triad-armor`) | 4 | ChoiceSet+Resistance+Weakness | LIB | Spellheart armatura: resistenza contundenti e perforanti (2/4/6, doppio per incantesimo non trucchetto) e debolezza 3 fuoco (ChoiceSet esplicito) |
| 2(3) | Bloodhound Olfactory Stimulators (`effect-bloodhound-olfactory-stimulators`) | 5 | Sense | LIB | Olfactory Stimulators: olfatto 30 ft imprecisa (Sense scent) |
| 2(3) | Diplomat's Badge (`effect-diplomats-badge`) | 5 | FlatModifier | LIB | Diplomat's Badge: bonus passivo +1 sale a +2 vs gruppo scelto (FlatModifier predicato "group", toggle) |
| 2(3) | Egg Cream Fizz (`effect-egg-cream-fizz`) | 5 | FlatModifier+ChoiceSet | LIB | Egg Cream Fizz: +5 ft item a Velocita' (land-speed) + scelta sciroppo esplicita (cioccolato/fragola/vaniglia) con bonus condizionati |
| 2(3) | Ginger Chew (`effect-ginger-chew`) | 5 | FlatModifier | LIB | +1 item a Tempra contro l'effetto che infligge sickened (predicato inflicts:sickened = opzionale) |
| 2(3) | Pucker Pickle (`effect-pucker-pickle`) | 5 | RollOption+FlatModifier | LIB | Toggle RollOption + -2 circostanza agli attacchi che assaggiano il bersaglio (di nicchia) |
| 2(3) | Resonating Fork - Armor (`effect-resonating-fork-armor`) | 5 | ChoiceSet+Resistance+FlatModifier+AdjustModifier | LIB+AdjustModifier | Spellheart armatura: Resistenza sonic 2/5/10 per variante + bonus oggetto ai TS uditivi/sonici (upgrade via AdjustModifier) |
| 2(3) | Sneaky Key (`effect-sneaky-key`) | 5 | FlatModifier | LIB | +1 status a Furto per Scassinare (predicato azione, situazionale), 1 minuto (talismano consumabile) |
| 2(3) | Tactician's Helm (Move It!) (`effect-tacticians-helm-move-it`) | 5 | FlatModifier | LIB | +2 status Acrobazia/Atletica per 1 round (Tactician's Helm: Move It!) |
| 2(3) | Tome of Restorative Cleansing (`effect-tome-of-restorative-cleansing`) | 5 | ChoiceSet+ActiveEffectLike+TempHP | LIB | Spellheart: PV temporanei per variante (TempHP da @item.badge.value + flag) |
| 2(3) | Tricky Liniment (`effect-tricky-liniment`) | 5 | FlatModifier | LIB | +2 oggetto Acrobazia per Fuggire o Contorcersi (predicato azione), 8 ore |
| 2(3) | Bewitching Bloom (Magnolia) (`effect-bewitching-bloom-magnolia`) | 6 | FlatModifier | LIB | Bewitching Bloom (Magnolia): +1 status a Diplomazia per 10 minuti |
| 2(3) | Bloodhound Mask (Moderate) (`effect-bloodhound-mask-moderate`) | 6 | Sense+FlatModifier | LIB | Bloodhound Mask (Moderata): olfatto 30 ft imprecisa e +2 item a Sopravvivenza per Tracciare via odore |
| 2(3) | Guardian Staff (`effect-guardian-staff`) | 6 | FlatModifier | LIB | +1 circostanza alla CA concesso da un alleato fino all'inizio del suo turno |
| 2(3) | Heads Up! (`effect-heads-up`) | 6 | FlatModifier | LIB | +1 circostanza a CA e TS |
| 2(3) | Sense-Dulling Hood (Lesser) (`effect-sense-dulling-hood-lesser`) | 6 | FlatModifier | LIB | +2 oggetto ai TS vs effetti visivi/olfattivi/uditivi (condizionale) e -1 Percezione, 10 min |
| 2(3) | Silver Crescent (`effect-silver-crescent`) | 6 | ChoiceSet+FlatModifier+AdjustModifier | LIB+AdjustModifier | Luce come torcia e bonus oggetto 1/2/3 ai TS vs effetti olfattivi per variante (upgrade AdjustModifier) |
| 2(3) | Soothing Toddy (`effect-soothing-toddy`) | 6 | ChoiceSet+FlatModifier | LIB | +1 oggetto ai TS vs emozione e vs tratto scelto (uditivo/olfattivo/visivo) con ChoiceSet esplicito, 1 ora |
| 2(3) | Spellguard Shield (`effect-spellguard-shield`) | 6 | FlatModifier | LIB | +2 circostanza ai TS vs incantesimi con scudo alzato (predicato situazionale); la CA vale gia dallo scudo alzato (DefensePanel) |
| 2(3) | Spun Cloud (Blue) (`effect-spun-cloud-blue`) | 6 | Resistance | LIB | Resistenza 5 elettricita mentre si e nella nuvola (Spun Cloud Blue), 1 minuto |
| 2(3) | Arachnid Harness (`effect-arachnid-harness`) | 7 | BaseSpeed+RollOption | LIB | Scalata = meta' velocita' terrestre (o intera con toggle use-all-limbs); BaseSpeed con formula @actor...speeds.land + RollOption toggle |
| 2(3) | Dragonfly Fulu (`effect-dragonfly-fulu`) | 7 | FlatModifier | LIB | Dragonfly Fulu: +2 status ad Atletica per salto in alto/lungo (predicati action:high-jump/long-jump) |
| 2(3) | Escape Fulu (`effect-escape-fulu`) | 7 | FlatModifier | LIB | +2 status Fuggire/Nascondersi/Muoversi furtivi: FlatModifier con predicato azione (modificatore opzionale) |
| 2(3) | Frost Breath (`effect-frost-breath`) | 7 | Resistance | LIB | Resistenza freddo 5 |
| 2(3) | Spellguard Blade (`effect-spellguard-blade`) | 7 | FlatModifier | LIB | +1 circostanza ai TS vs incantesimi che ti bersagliano (e CA +1 nelle regole): da Parata della lama; verificare sovrapposizione con la Parata |
| 2(3) | Warding Statuette - Weapon (`effect-warding-statuette-weapon`) | 7 | FlatModifier | LIB | +1 status alla CA per 1 round dopo l'attivazione (Warding Statuette) |
| 2(3) | Book of Warding Prayers (`effect-book-of-warding-prayers`) | 8 | ChoiceSet+Resistance | LIB | Book of Warding Prayers: resistenza 10 a spirito (o sacro/empio) a scelta (ChoiceSet esplicito + Resistance) |
| 2(3) | Cayden's Brew (`effect-caydens-brew`) | 8 | FlatModifier | LIB | Cayden's Brew: +1 item ai TS contro paura (predicato "fear") |
| 2(3) | Command Cuirass (`effect-command-cuirass`) | 8 | FlatModifier | LIB | Command Cuirass: +1 status a Diplomazia e Intimidire per 1 minuto |
| 2(3) | Galvanic Chew (`effect-galvanic-chew`) | 8 | Resistance | LIB | Resistenza elettricita' 5 |
| 2(3) | Lifting Leather (`effect-lifting-leather`) | 8 | FlatModifier | LIB | +1 status ad Atletica per Disarmare/Riposizionare/Spingere/Sgambettare (predicato azione = opzionale) |
| 2(3) | Nimbus Breath (`effect-nimbus-breath`) | 8 | Resistance+BaseSpeed | LIB | Resistenza elettricita' 5 e volo = max(20, Velocita' a terra): formula BaseSpeed |
| 2(3) | Thawing Candle (`effect-thawing-candle`) | 8 | Resistance | LIB | Resistenza 10 freddo alle creature nell'area (Thawing Candle), 10 minuti |
| 2 | Spiderfoot Brew (Moderate) (`effect-spiderfoot-brew-moderate`) | 9 | FlatModifier+BaseSpeed | LIB | Velocita scalare 20 ft e +2 oggetto Atletica per Scalare (condizionale), 10 minuti |
| 2 | Winged Sandals (`effect-winged-sandals`) | 10 | BaseSpeed | LIB | Velocita volare 30 ft per 10 minuti (Winged Sandals) |
| 2 | Sea Touch Elixir (Moderate) (`effect-sea-touch-elixir-moderate`) | 12 | BaseSpeed | LIB | Velocita nuotare 20 ft per 1 ora (Elisir Tocco del Mare Moderato) |
| 2 | Energy Adaptive (`effect-energy-adaptive`) | 13 | ChoiceSet+Resistance | LIB | Energy Adaptive (runa): resistenza 5 a acido/freddo/elettricita'/fuoco a scelta; armorRunes.ts energyAdaptive e' solo descrizione |
| 2 | Improvised Weapon (`effect-improvised-weapon`) | 0 | FlatModifier | altro:applicare -2 al flag arma improvvisata | -2 item ai tiri con arma improvvisata: il flag improvised esiste ma la scheda non applica la penalita' (weapons.improvisedHint) |
| 2 | Antidote (`effect-antidote`) | 1 | ChoiceSet+FlatModifier+AdjustModifier | AdjustModifier | Antidote: +2/3/4 item a Tempra vs veleni, scala per grado con AdjustModifier (upgrade) e ChoiceSet varieta' |
| 2 | Antiplague (`effect-antiplague`) | 1 | ChoiceSet+FlatModifier+AdjustModifier | AdjustModifier | Antiplague: item a Tempra vs malattie, scala per grado con AdjustModifier e ChoiceSet varieta' |
| 2 | Eagle Eye Elixir (`effect-eagle-eye-elixir`) | 1 | ChoiceSet+FlatModifier+AdjustModifier | AdjustModifier | Eagle Eye Elixir: item a Percezione, piu' alto per porte segrete/trappole, scala per grado (AdjustModifier + varieta') |
| 2 | Elixir of Life (`effect-elixir-of-life`) | 1 | ChoiceSet+FlatModifier+AdjustModifier | AdjustModifier | Elixir of Life: item ai TS contro malattie e veleni, scala per grado (AdjustModifier + varieta') |
| 2 | Potion of Acid Resistance (`effect-potion-of-acid-resistance`) | 1 | ChoiceSet+Resistance | variante-oggetto | Resistenza acido secondo variante (pozione) |
| 2 | Potion of Cold Resistance (`effect-potion-of-cold-resistance`) | 1 | ChoiceSet+Resistance | variante-oggetto | Resistenza freddo secondo variante (pozione) |
| 2 | Potion of Electricity Resistance (`effect-potion-of-electricity-resistance`) | 1 | ChoiceSet+Resistance | variante-oggetto | Resistenza elettricita' secondo variante (pozione) |
| 2 | Potion of Fire Resistance (`effect-potion-of-fire-resistance`) | 1 | ChoiceSet+Resistance | variante-oggetto | Resistenza fuoco secondo variante (pozione) |
| 2 | Potion of Sonic Resistance (`effect-potion-of-sonic-resistance`) | 1 | ChoiceSet+Resistance | variante-oggetto | Resistenza sonica secondo variante (pozione) |
| 2 | Transmuting Ingot (`effect-transmuting-ingot`) | 1 | ChoiceSet+ItemAlteration | scelta-oggetto-posseduto+ItemAlteration | L'arma scelta conta come adamantio, ferro freddo o argento secondo la variante (ItemAlteration material-type su arma posseduta) |
| 2 | Silver Salve (`effect-silver-salve`) | 2 | ChoiceSet+AdjustStrike | scelta-oggetto-posseduto+AdjustStrike | L'arma o munizione scelta conta come argento per i danni fisici (ChoiceSet su arma posseduta + AdjustStrike materials) |
| 2 | Energy Mutagen (Moderate) (`effect-energy-mutagen-moderate`) | 3 | ChoiceSet+Weakness+DamageDice+Resistance | DamageDice | Resistenza 10 + debolezza 5 + 1d4 danno: DamageDice gia' letto da situationalEffects |
| 2 | Shrinking Potion (`effect-shrinking-potion`) | 4 | CreatureSize | CreatureSize | Effetti dell'incantesimo shrink: taglia Minuscola con equipaggiamento ridimensionato, 10 min |
| 3 | Arbor Wine (`effect-arbor-wine`) | 9 | Sense | LIB | Tremorsense 30 ft imprecisa (elisir Arbor Wine, L9): Sense |
| 3 | Jann's Prism (Jann's Light) (`effect-janns-prism-janns-light`) | 9 | ChoiceSet+Resistance | LIB | Resistenza 5 a due tipi di danno a scelta (due ChoiceSet con scelte esplicite) |
| 3 | Sanguine Fang - Armor (`effect-sanguine-fang-armor`) | 9 | ChoiceSet+Resistance+FlatModifier+AdjustModifier | LIB+AdjustModifier | Spellheart armatura: Resistenza sanguinamento persistente 3/5/10 + bonus oggetto TS vs vuoto (upgrade AdjustModifier) |
| 3 | Saurian Spike - Armor (`effect-saurian-spike-armor`) | 9 | ChoiceSet+Sense | LIB | Spellheart armatura: Senso olfatto 30/60 ft impreciso, preciso (Major), per variante |
| 3 | Soaring Wings (`effect-soaring-wings`) | 9 | BaseSpeed | LIB | Velocita volare = max(20 ft, Velocita terrestre) per 10 minuti (formula) |
| 3 | Storm Breath (`effect-storm-breath`) | 9 | Resistance | LIB | Resistenza 5 a elettricita e sonic (Storm Breath, L9) |
| 3 | Triton's Conch (`effect-tritons-conch`) | 9 | FlatModifier | LIB | +2 oggetto Atletica per Nuotare (predicato swim), 1 minuto |
| 3 | Batsbreath Cane (`effect-batsbreath-cane`) | 10 | Sense | LIB | Eco-localizzazione: senso preciso udito 60 ft finche' tieni il bastone nell'area (Sense echolocation) |
| 3 | Cloak of the Bat (`effect-cloak-of-the-bat`) | 10 | BaseSpeed | LIB | Cloak of the Bat: velocita' di volo 30 ft per 10 minuti (BaseSpeed fly); bonus Furtivita'/Acrobazia gia' passivi nel gear |
| 3 | Command Bravery (`effect-command-bravery`) | 10 | FlatModifier | LIB | Warleader's Bulwark (Command Bravery): +2 status ai TS contro paura (item:trait:fear), 1 minuto; ev. offerto agli alleati |
| 3 | Delve Scale (`effect-delve-scale`) | 10 | BaseSpeed+FlatModifier | LIB | Delve Scale: velocita' di scavo 15 ft e +2 item ad Atletica per salto in alto/lungo (BaseSpeed + FlatModifier) |
| 3 | Fight On (`effect-fight-on`) | 10 | FlatModifier | LIB | +2 status ai TS contro paura (predicato item:trait:fear = modificatore opzionale) |
| 3 | Gasp for Air (`effect-gasp-for-air`) | 10 | BaseSpeed | LIB | Velocita' di nuoto 10 (BaseSpeed) |
| 3 | Hexwise Banner (`effect-hexwise-banner`) | 10 | Resistance | LIB | Resistenza 5/10 al danno da incantesimi (tipo 'spells'); effetto d'aura anche per alleati |
| 3 | Iron Medallion (`effect-iron-medallion`) | 10 | FlatModifier | LIB | +2 status al TS e ai TS contro paura |
| 3 | Mummified Bat (`effect-mummified-bat`) | 10 | Sense | LIB | Ecolocalizzazione imprecisa 30 ft solo con il talento Blind-Fight (Sense con predicato feat) |
| 3 | Standard of the Primeval Howl (`effect-standard-of-the-primeval-howl`) | 10 | FlatModifier | LIB | Aura stendardo: +1 oggetto alle prove di iniziativa nell'emanazione di 6 m (alleati compreso il PG) |
| 3 | Bloodhound Mask (Greater) (`effect-bloodhound-mask-greater`) | 11 | Sense+FlatModifier | LIB | Bloodhound Mask (Superiore): olfatto 60 ft imprecisa e +3 item a Sopravvivenza per Tracciare via odore (predicato action:track) |
| 3 | Obsidian Goggles (Greater) (`effect-obsidian-goggles-greater`) | 11 | Sense | LIB | Scurovisione (Sense) per attivazione |
| 3 | Sanguine Mutagen (Greater) (`effect-sanguine-mutagen-greater`) | 11 | FlatModifier+AdjustDegreeOfSuccess | LIB+AdjustDegreeOfSuccess | +3 oggetto TS Tempra/Riflessi (+4 vs malattia/veleno/affaticato) e successo->critico su quei TS; malus sanguinamento solo testo |
| 3 | Serene Mutagen (Greater) (`effect-serene-mutagen-greater`) | 11 | FlatModifier+RollOption+AdjustModifier+AdjustDegreeOfSuccess | LIB+AdjustModifier+AdjustDegreeOfSuccess | +3 Volonta e Perc/Med/Nat/Rel/Sopr (+4 TS Volonta vs mentale); malus -1 attacco, CD incantesimi (toggle), -1 per dado danno; successo->critico mentale |
| 3 | Silvertongue Mutagen (Greater) (`effect-silvertongue-mutagen-greater`) | 11 | FlatModifier+AdjustDegreeOfSuccess+ChoiceSet+ActiveEffectLike | LIB+AdjustDegreeOfSuccess+ActiveEffectLike | +3 oggetto Ingannare/Diplomazia/Intimidire/Esibirsi; -2 Arcano/Artigianato/Conoscenza/Occultismo/Societa; crit fail->fail; addestramento perso su una abilita (C |
| 3 | Theatrical Mutagen (Greater) (`effect-theatrical-mutagen-greater`) | 11 | FlatModifier | LIB | +3 oggetto Acrobazia/Artigianato/Esibizione, addestramento = livello se non addestrato, +10 ft status Velocita, -1 Percezione/Volonta; Spiazzato come nota |
| 3 | Blight Breath (`effect-blight-breath`) | 12 | Resistance | LIB | Blight Breath: resistenza veleno 10 (respiro in bottiglia L12) |
| 3 | Codex of Unimpeded Sight (Greater) (`effect-codex-of-unimpeded-sight-greater`) | 12 | FlatModifier | LIB | Codex of Unimpeded Sight (Superiore): +1 item a Cercare (Percezione) o Ricordare Conoscenza (predicati action:seek / action:recall-knowledge) |
| 3 | Goz Mask (Major) (`effect-goz-mask-major`) | 12 | Sense | LIB | Scurovisione (Sense) per attivazione una volta al giorno |
| 3 | Phoenix Flask (`effect-phoenix-flask`) | 12 | BaseSpeed | LIB | Velocita' di volo 40 ft (selettore fly-speed gia' gestito da toMoveType) |
| 3 | Sense-Dulling Hood (Greater) (`effect-sense-dulling-hood-greater`) | 12 | FlatModifier | LIB | +4 oggetto ai TS vs effetti visivi/olfattivi/uditivi (condizionale) e -1 Percezione, 1 ora |
| 3 | Wyrm Claw - Armor (`effect-wyrm-claw-armor`) | 12 | ChoiceSet+Resistance | LIB | Spellheart armatura: resistenza 5/10/15 ad acido, freddo, elettricita, fuoco per variante |
| 3 | Holy Chain (`effect-holy-chain`) | 13 | BaseSpeed | LIB | Velocita' di volo 30 ft con attivazione |
| 3 | Rovagug's Mud (`effect-rovagugs-mud`) | 13 | FlatModifier | LIB | +2 oggetto ai TS contro incapacitazione (predicato situazionale), 1 ora |
| 3 | Eye of the Unseen (Greater) (`effect-eye-of-the-unseen-greater`) | 14 | FlatModifier | LIB | +2 item Percezione visiva; la versione base (Eye of the Unseen) e' gia' in libreria, questa no |
| 3 | Vapor Sphere (`effect-vapor-sphere`) | 14 | Resistance+Immunity | LIB | Resistenza 25 ai danni fisici e immunita al danno di precisione (Vapor Sphere, L14), 1 round |
| 3 | Anklets of Alacrity (`effect-anklets-of-alacrity`) | 17 | FlatModifier | LIB | +20 piedi status a tutte le velocita' (attivazione Anklets of Alacrity, L17); il bonus passivo Acrobazia e' nelle regole oggetto |
| 3 | Sanguine Mutagen (Major) (`effect-sanguine-mutagen-major`) | 17 | FlatModifier+AdjustDegreeOfSuccess | LIB+AdjustDegreeOfSuccess | +4 oggetto TS Tempra/Riflessi, grado migliore vs malattia/veleno/affaticato (successo->critico, crit fail->fail) |
| 3 | Serene Mutagen (Major) (`effect-serene-mutagen-major`) | 17 | FlatModifier+RollOption+AdjustDegreeOfSuccess | LIB+AdjustModifier+AdjustDegreeOfSuccess | +4 Volonta e Perc/Med/Nat/Rel/Sopr; grado migliore su TS Volonta mentale; malus attacco/CD/danno per dado |
| 3 | Silvertongue Mutagen (Major) (`effect-silvertongue-mutagen-major`) | 17 | FlatModifier+AdjustDegreeOfSuccess+ChoiceSet+ActiveEffectLike | LIB+AdjustDegreeOfSuccess+ActiveEffectLike | +4 oggetto Ingannare/Diplomazia/Intimidire/Esibirsi; -2 sulle abilita di conoscenza; crit fail->fail; abilita addestrata -> non addestrata |
| 3 | Spiderfoot Brew (Greater) (`effect-spiderfoot-brew-greater`) | 17 | FlatModifier+BaseSpeed | LIB | Velocita scalare 25 ft e +3 oggetto Atletica per Scalare (condizionale), 1 ora |
| 3 | Theatrical Mutagen (Major) (`effect-theatrical-mutagen-major`) | 17 | FlatModifier | LIB | +4 oggetto Acrobazia/Artigianato/Esibizione, proficiency = livello se non addestrato, +10 ft status Velocita, -1 Percezione/Volonta |
| 3 | Emberheart (`effect-emberheart`) | 18 | FlatModifier | LIB | Emberheart: +3 status a Tempra (attivazione Warming Heart, L18; ev. offerto agli alleati); resistenza passiva gia' nel gear |
| 3 | Mask of Allure (`effect-mask-of-allure`) | 18 | FlatModifier | LIB | +4 status a Inganno/Diplomazia/Intimidire/Intrattenere per il tiro innescante |
| 3 | Obsidian Goggles (Major) (`effect-obsidian-goggles-major`) | 18 | Sense | LIB | Scurovisione superiore (greater-darkvision gia' in VISION_ORDER) |
| 3 | Breastplate of the Mountain (`effect-breastplate-of-the-mountain`) | 20 | Immunity | LIB | Breastplate of the Mountain: immunita' al veleno per 1 minuto (L20, Immunity) |
| 3 | Caltrops (`effect-caltrops`) | 0 | GrantItem+FlatModifier | GrantItem | Caltrops: sanguinamento persistente 1 e -5 ft Velocita' mentre dura (GrantItem condizione danno persistente) |
| 3 | Bendy-Arm Mutagen (Lesser) (`effect-bendy-arm-mutagen-lesser`) | 1 | ActiveEffectLike+FlatModifier | ActiveEffectLike(reach)+dadi danno arma | Bendy-Arm (Lesser): +1 Acrobazia, reach +5 ft, malus a Atletica/Furtivita'/Ladrocinio/attacchi e dado danno -1 |
| 3 | Cognitive Mutagen (Lesser) (`effect-cognitive-mutagen-lesser`) | 1 | FlatModifier+AdjustDegreeOfSuccess+ActiveEffectLike | AdjustDegreeOfSuccess | Cognitive Mutagen (Lesser): +1 item a Arcano/Artigianato/Lore/Occultismo/Societa' e RK, crit. fallimento RK diventa fallimento, malus |
| 3 | Conduct Energy (`effect-conduct-energy`) | 1 | ChoiceSet+FlatModifier+DamageDice | DamageDice | Conduct Energy (runa Conducting): +1 danno per dado e 1d8 persistente su critico del tipo scelto; weaponRunes.ts conducting solo descrizione |
| 3 | Deadweight Mutagen (Lesser) (`effect-deadweight-mutagen-lesser`) | 1 | FlatModifier+GrantItem | GrantItem | Deadweight Mutagen (Lesser): +1 item ad Atletica Spintonare/Sgambettare, alle CD di Tempra/Riflessi contro; GrantItem svantaggio |
| 3 | Drakeheart Mutagen (Lesser) (`effect-drakeheart-mutagen-lesser`) | 1 | DexterityModifierCap+FlatModifier+GrantItem | DexterityModifierCap+GrantItem | Drakeheart Mutagen (Lesser): +4 item CA, cap Des +2, +1 Percezione, -1 a Volonta'/Riflessi/RK, condizione concessa |
| 3 | Energizing Lattice (`effect-energizing-lattice`) | 1 | RollOption+DamageDice | DamageDice | Energizing Lattice: toggle release-energy, +6d6 danno di forza ai Strike (DamageDice) |
| 3 | Life Shot (`effect-life-shot`) | 1 | ChoiceSet+FlatModifier+AdjustModifier | variante-oggetto+AdjustModifier | Bonus item ai TS contro malattie e veleni per variante: AdjustModifier + variante |
| 3 | Lion's Bite (`effect-lions-bite`) | 1 | Strike | Strike | Strike morso dello scudo 2d6 perforante (regola Strike): non e' un attacco della scheda |
| 3 | Numbing Tonic (`effect-numbing-tonic`) | 1 | ChoiceSet+TempHP | variante-oggetto | PF temporanei per variante (TempHP supportato); ripetuti a inizio turno (manuale) |
| 3 | Potion of Emergency Escape (`effect-potion-of-emergency-escape`) | 1 | GrantItem+FlatModifier | GrantItem | Condizione In fuga (GrantItem) e +40 ft status a tutte le Velocita' |
| 3 | Potion of Stable Form (`effect-potion-of-stable-form`) | 1 | FlatModifier+AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | +2 item TS vs trasmutazione (+3 polimorfia) e successo critico vs polimorfia: AdjustDegreeOfSuccess |
| 3 | Potion of Stable Form (Greater) (`effect-potion-of-stable-form-greater`) | 1 | FlatModifier+AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | +3 item TS vs trasmutazione (+4 polimorfia) e successo critico vs polimorfia: AdjustDegreeOfSuccess |
| 3 | Predator's Claw (`effect-predators-claw`) | 1 | ChoiceSet+CriticalSpecialization | CriticalSpecialization | L'attacco innescante ottiene la specializzazione critica dell'arma scelta |
| 3 | Twist the Skeins of Fate (`effect-twist-the-skeins-of-fate`) | 1 | FlatModifier | altro:valore da condizione cursebound | Status bonus a TS/attacco pari al valore della condizione Cursebound dell'oracolo (Prognostic Veil, rimosso dopo il tiro) |
| 3 | Weapon Siphon (`effect-weapon-siphon`) | 1 | ChoiceSet+AdjustModifier | AdjustModifier+scelta-oggetto-posseduto | MAP dell'arma scelta aumentata di 1 (AdjustModifier su arma posseduta) |
| 3 | Weapon Siphon Bomb Fitted (`effect-weapon-siphon-bomb-fitted`) | 1 | ChoiceSet+DamageDice | DamageDice | Prossimi tre attacchi dell'arma: +1d4 danno del tipo energetico scelto (ChoiceSet esplicito + flag arma da Weapon Siphon) |
| 3 | Bravo's Brew (`effect-bravos-brew`) | 2 | ChoiceSet+FlatModifier+AdjustModifier+AdjustDegreeOfSuccess | AdjustModifier+AdjustDegreeOfSuccess | Bravo's Brew: item a Volonta' (piu' alto vs paura) per grado + successo vs paura migliorato (Greater): AdjustModifier + AdjustDegreeOfSuccess |
| 3 | Call Upon Razmir's Benevolence (`effect-call-upon-razmirs-benevolence`) | 2 | TempHP | altro:@item.origin.level in TempHP | Razmiri Mask: PF temporanei = 2 x livello oggetto origine (@item.origin.level) |
| 3 | Alloy Orb (Low-Grade) (`effect-alloy-orb-low-grade`) | 3 | ChoiceSet+AdjustStrike | scelta-oggetto-posseduto+AdjustStrike | Alloy Orb (basso grado): scelta arma posseduta + materiale sull'arma |
| 3 | Bendy-Arm Mutagen (Moderate) (`effect-bendy-arm-mutagen-moderate`) | 3 | ActiveEffectLike+FlatModifier | ActiveEffectLike(reach)+dadi danno arma | Bendy-Arm (Moderate): +2 Acrobazia, reach +5 ft, malus a Atletica/Furtivita'/Ladrocinio/attacchi e dado danno -1 |
| 3 | Blood Booster (`effect-blood-booster`) | 3 | ChoiceSet+Resistance+ItemAlteration | ItemAlteration+Resistance(persistente) | Blood Booster: resistenza a sanguinamento/veleno persistenti e DC flat ridotte (Resistance + ItemAlteration + varieta') |
| 3 | Cognitive Mutagen (Moderate) (`effect-cognitive-mutagen-moderate`) | 3 | FlatModifier+AdjustDegreeOfSuccess+ActiveEffectLike | AdjustDegreeOfSuccess | Cognitive Mutagen (Moderate): +2 item a Arcano/Artigianato/Lore/Occultismo/Societa' e RK, crit. fallimento RK diventa fallimento, malus |
| 3 | Deadweight Mutagen (Moderate) (`effect-deadweight-mutagen-moderate`) | 3 | FlatModifier+GrantItem | GrantItem | Deadweight Mutagen (Moderate): +2 item ad Atletica Spintonare/Sgambettare, alle CD; GrantItem svantaggio |
| 3 | Drakeheart Mutagen (Moderate) (`effect-drakeheart-mutagen-moderate`) | 3 | DexterityModifierCap+FlatModifier+GrantItem | DexterityModifierCap+GrantItem | Drakeheart Mutagen (Moderate): +5 item CA, cap Des +2, +2 Percezione, -1 a Volonta'/Riflessi/RK, condizione concessa |
| 3 | Flaming Star - Armor (`effect-flaming-star-armor`) | 3 | ChoiceSet+Resistance | variante-oggetto | Resistenza fuoco 2/5/10 secondo la variante scelta (ChoiceSet con UUID Compendium: oggi nessuna voce lo usa) |
| 3 | Flaming Star - Weapon (`effect-flaming-star-weapon`) | 3 | ChoiceSet+DamageDice | DamageDice+variante-oggetto | Dado extra di fuoco ai Colpi con l'arma + scelta variante |
| 3 | Grim Sandglass - Armor (`effect-grim-sandglass-armor`) | 3 | ChoiceSet+Resistance | variante-oggetto | Resistenza al vuoto secondo variante scelta |
| 3 | Grim Sandglass - Weapon (`effect-grim-sandglass-weapon`) | 3 | ChoiceSet+DamageDice | DamageDice+variante-oggetto | Danni extra da vuoto ai Colpi con l'arma + scelta variante |
| 3 | Jolt Coil - Armor (`effect-jolt-coil-armor`) | 3 | ChoiceSet+Resistance | variante-oggetto | Resistenza elettricita' secondo variante scelta |
| 3 | Jolt Coil - Weapon (`effect-jolt-coil-weapon`) | 3 | ChoiceSet+DamageDice | DamageDice+variante-oggetto | Danni extra elettrici ai Colpi fino a fine turno successivo + scelta variante |
| 3 | Perfect Droplet - Armor (`effect-perfect-droplet-armor`) | 3 | ChoiceSet+Resistance | variante-oggetto | Resistenza all'acqua per variante (resistenza non standard) |
| 3 | Rime Crystal - Weapon (`effect-rime-crystal-weapon`) | 3 | ChoiceSet+DamageDice | DamageDice+scelta-oggetto-posseduto | Spellheart arma: +1d4/d6/d8 freddo agli Strike dell'arma scelta (turno) |
| 3 | Trinity Geode - Weapon (`effect-trinity-geode-weapon`) | 3 | ChoiceSet+DamageDice | DamageDice+scelta-oggetto-posseduto | Spellheart arma: danni contundenti extra agli Strike dell'arma scelta |
| 3 | Bloodseeker Beak (`effect-bloodseeker-beak`) | 4 | ChoiceSet+DamageDice | DamageDice | Bloodseeker Beak: +d4 danno di precisione sull'arma (talismano, scelta varieta') |
| 3 | Do No Harm (`effect-do-no-harm`) | 4 | ChoiceSet+FlatModifier+AdjustModifier | AdjustModifier | Medic's Armband (Do No Harm): penalita' status al danno -4 a se' (reazione, varieta' per grado, AdjustModifier) |
| 3 | Energized Cartridge (`effect-energized-cartridge`) | 4 | ChoiceSet+DamageDice | scelta-oggetto-posseduto+DamageDice | Energized Cartridge: sceglie arma da fuoco/balestra posseduta e tipo di energia: danno e persistente critico (DamageDice) |
| 3 | Featherlight Fletching (`effect-featherlight-fletching`) | 4 | ChoiceSet+ItemAlteration | scelta-oggetto-posseduto+ItemAlteration | Raddoppia gittata dell'arma a distanza scelta: ItemAlteration su arma posseduta |
| 3 | Five-Feather Wreath - Armor (`effect-five-feather-wreath-armor`) | 4 | ChoiceSet+FlatModifier+AdjustModifier+Resistance | variante-oggetto+AdjustModifier | Scelta variante (Compendium) + bonus Acrobazia con AdjustModifier + resistenza custom danno da caduta |
| 3 | Fury Cocktail (Lesser) (`effect-fury-cocktail-lesser`) | 4 | ChoiceSet+FlatModifier+Resistance+GrantItem+CreatureSize+Strike | GrantItem+CreatureSize+Strike (+LIB parziale) | Bonus melee +2, -2 Riflessi/-1 CA, additivo a scelta con Resistenze/GrantItem(Impacciato)/CreatureSize/Strike: multi-meccanismo |
| 3 | Mighty Counterweight (`effect-mighty-counterweight`) | 4 | ChoiceSet+FlatModifier | scelta-oggetto-posseduto+FlatModifier | Danni contundenti extra pari ai dadi dell'arma scelta: FlatModifier su arma posseduta |
| 3 | Mortalis Coin (`effect-mortalis-coin`) | 4 | ActiveEffectLike | altro:ActiveEffectLike dying.max | Soglia di morte a morente 5 invece di 4: ActiveEffectLike su dying.max, la scheda ha la soglia fissa |
| 3 | Spiny Lodestone - Weapon (`effect-spiny-lodestone-weapon`) | 4 | ChoiceSet+DamageDice | DamageDice+scelta-oggetto-posseduto | Spellheart arma: danni perforanti extra agli Strike dell'arma scelta |
| 3 | Stone Fist Elixir (`effect-stone-fist-elixir`) | 4 | Strike | Strike | Pugni 1d6 contundenti senza il tratto non letale (Strike unarmed, 1 ora) |
| 3 | Thorn Triad - Weapon (`effect-thorn-triad-weapon`) | 4 | ChoiceSet+DamageDice | DamageDice+scelta-oggetto-posseduto | Spellheart arma: sanguinamento persistente extra agli Strike dell'arma scelta |
| 3 | Beastmaster's Sigil - Armor (`effect-beastmasters-sigil-armor`) | 5 | ChoiceSet+FlatModifier+AdjustModifier | AdjustModifier | Beastmaster's Sigil (armatura): +item ai TS contro veleno, per grado con AdjustModifier e ChoiceSet varieta' |
| 3 | Beastmaster's Sigil - Melee Weapon (`effect-beastmasters-sigil-melee-weapon`) | 5 | ChoiceSet+FlatModifier+AdjustModifier | AdjustModifier | Beastmaster's Sigil (arma da mischia): +item ad Atletica per Sgambettare, per grado con AdjustModifier e varieta' |
| 3 | Beastmaster's Sigil - Ranged Weapon (`effect-beastmasters-sigil-ranged-weapon`) | 5 | ChoiceSet+RollOption+DamageDice | DamageDice | Beastmaster's Sigil (arma a distanza): su critico con bersaglio adiacente a creatura evocata, sanguinamento persistente 1d6/2d6 (DamageDice) |
| 3 | Boozy Bottle (`effect-boozy-bottle`) | 5 | GrantItem+FlatModifier | GrantItem | Boozy Bottle: sei Impreparato (GrantItem condizione) e +1 item ai TS contro paura; il +1 e' LIB, la condizione no |
| 3 | Chivalric Emblem (`effect-chivalric-emblem`) | 5 | ChoiceSet+FlatModifier | scelta-oggetto-posseduto | Chivalric Emblem: +1 circostanza ad attacco e danno con l'arma scelta contro bersaglio marchiato (scelta arma posseduta) |
| 3 | Crackling Bubble Gum (`effect-crackling-bubble-gum`) | 5 | FlatModifier | altro:valore da @item.badge.value (grado) | Crackling Bubble Gum: bonus item ai TS contro uditivo/sonico pari al valore del badge del grado (item:trait:auditory/sonic) |
| 3 | Healer's Gel (`effect-healers-gel`) | 5 | ChoiceSet+TempHP | variante-oggetto | PF temporanei 5/10/15 secondo variante (TempHP supportato); oggetto presente come Healer's Gel |
| 3 | Tiger Menuki (`effect-tiger-menuki`) | 5 | ChoiceSet+ItemAlteration | scelta-oggetto-posseduto+ItemAlteration | L'arma scelta ottiene i tratti forceful e sweep (ItemAlteration su arma posseduta, Tiger Menuki) |
| 3 | Toothy Knife (`effect-toothy-knife`) | 5 | ChoiceSet+RollOption+ItemAlteration | altro:modifica CD recupero danni persistenti | CD del test piatto per terminare il sanguinamento persistente 17/19 (12/14 assistito, toggle): ItemAlteration su condizione |
| 3 | Viperous Elixir (Lesser) (`effect-viperous-elixir-lesser`) | 5 | Strike+FlatModifier | Strike | Attacco senza armi zanne 1d6 perforanti e +1 oggetto a morso/zanne (Strike + FlatModifier) |
| 3 | Insight Coffee (`effect-insight-coffee`) | 6 | ChoiceSet+DamageAlteration+FlatModifier+AdjustModifier | AdjustModifier+DamageAlteration+variante-oggetto | d8 per Strategic Strike (DamageAlteration), bonus Sapienza Magica per abilita' scelta con tier: multi-meccanismo |
| 3 | Phantasmal Doorknob - Armor (`effect-phantasmal-doorknob-armor`) | 6 | ChoiceSet+FlatModifier+AdjustModifier | variante-oggetto+AdjustModifier | +1/+2 item a Ladrocinio per Scassinare serrature per variante: AdjustModifier + variante |
| 3 | Slayer's Stone (`effect-slayers-stone`) | 6 | ChoiceSet+DamageDice | DamageDice+scelta-oggetto-posseduto | +1d6 precisione alle creature del tipo scelto con l'arma scelta (ChoiceSet tratto + arma posseduta) |
| 3 | Clawed Bracers (`effect-clawed-bracers`) | 7 | BaseSpeed+Strike | Strike | Clawed Bracers: velocita' di scalata 20 ft e attacco senz'armi artiglio (agile, finesse, 1d6 tagliente) |
| 3 | Dragon Breath Scale (`effect-dragon-breath-scale`) | 7 | ChoiceSet+ItemAlteration+DamageAlteration | ItemAlteration+DamageAlteration | Dragon Breath Scale: cambia tipo di danno e tratto di Soffio di fuoco/Spruzzo cromatico (ItemAlteration + DamageAlteration + scelta) |
| 3 | Dragon Throat Scale (`effect-dragon-throat-scale`) | 7 | ChoiceSet+ItemAlteration+DamageAlteration | ItemAlteration+DamageAlteration | Dragon Throat Scale: cambia tipo di danno e tratto di Raffica di forza (ItemAlteration + DamageAlteration + scelta) |
| 3 | Grudgestone (`effect-grudgestone`) | 7 | ChoiceSet+FlatModifier+AdjustModifier | scelta-oggetto-posseduto+AdjustModifier | +3/+5 status ai danni vs bersaglio marcato con l'arma scelta: AdjustModifier + arma posseduta |
| 3 | Topology Protoplasm (`effect-topology-protoplasm`) | 7 | AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | Prove di Contorcersi (Acrobazia): un grado di successo migliore (AdjustDegreeOfSuccess con azione squeeze) |
| 3 | Warding Statuette - Armor (`effect-warding-statuette-armor`) | 7 | ChoiceSet+Resistance | altro:resistenza personalizzata (attacchi a distanza) | Spellheart armatura: resistenza 1/5 contro attacchi a distanza con arma (IWR personalizzato) per variante |
| 3 | Wolfjaw Armor (`effect-wolfjaw-armor`) | 7 | Strike+FlatModifier | Strike | Attacco senza armi mascelle 1d8 perforanti +1 freddo, gruppo brawling, tratti trip/unarmed (Strike) |
| 3 | Alloy Orb (Standard-Grade) (`effect-alloy-orb-standard-grade`) | 8 | ChoiceSet+AdjustStrike | scelta-oggetto-posseduto+AdjustStrike | Alloy Orb (grado standard): scelta arma posseduta + materiale sull'arma |
| 3 | Desolation Locket - Armor (`effect-desolation-locket-armor`) | 8 | ChoiceSet+FlatModifier+AdjustModifier+AdjustDegreeOfSuccess | AdjustModifier+AdjustDegreeOfSuccess | Desolation Locket: item ai TS contro emozione e crit. fallimento diventa fallimento (AdjustModifier + AdjustDegreeOfSuccess, varieta') |
| 3 | Lightweave Scarf (Armor) (`effect-lightweave-scarf-armor`) | 8 | ChoiceSet+FlatModifier+AdjustModifier | variante-oggetto+AdjustModifier | Bonus item ai TS contro illusioni e Inganno per Creare un Diversivo, per variante: AdjustModifier + variante |
| 3 | Orchestral Brooch (`effect-orchestral-brooch`) | 8 | FlatModifier+AdjustDegreeOfSuccess | AdjustDegreeOfSuccess | +1 status a Intrattenere e successo diventa critico: FlatModifier + AdjustDegreeOfSuccess (promemoria) |
| 3 | Poison Fizz (`effect-poison-fizz`) | 8 | ChoiceSet+FlatModifier+AdjustModifier | variante-oggetto+AdjustModifier | Bonus item ai TS contro veleno e pietrificazione per variante: AdjustModifier + variante |
| 3 | Shrinking Potion (Greater) (`effect-shrinking-potion-greater`) | 8 | FlatModifier+CreatureSize | CreatureSize | Rimpicciolimento (taglia Minuscola, resizeEquipment) + 2 oggetto Furtivita mentre rimpicciolito; 1 ora |
| 3 | Valorous Coin (`effect-valorous-coin`) | 8 | ChoiceSet+TempHP+FlatModifier | scelta-oggetto-posseduto | PV temporanei pari al livello + 1 circostanza a Strike/danni con l'arma scelta (ChoiceSet su arma posseduta) |
| 3 | Viperous Elixir (Moderate) (`effect-viperous-elixir-moderate`) | 8 | Strike+FlatModifier | Strike | Attacco senza armi zanne 1d6 perforanti e +2 oggetto a morso/zanne (Strike + FlatModifier) |
| 3 | Bewitching Bloom (Lotus) (`effect-bewitching-bloom-lotus`) | 9 | FlatModifier+AdjustModifier | AdjustModifier | Bewitching Bloom (Loto): +2 status ai TS Volonta' vs mentali, +3 vs emozione (AdjustModifier add); tatuaggio, effetto "Grant" |
| 3 | Chromatic Jellyfish Oil (`effect-chromatic-jellyfish-oil`) | 9 | ChoiceSet+Resistance | altro:Resistance a danni di precisione/crit extra | Chromatic Jellyfish Oil: resistenza ai danni di precisione e ai danni extra da critico (Resistance custom, per grado, varieta') |
| 3 | Cloister Robe (`effect-cloister-robe`) | 9 | Resistance | altro:Resistance condizionata a incantesimi divini | Cloister Robe: resistenza ai danni degli incantesimi divini con valore per grado (Resistance custom, predicato item:trait:divine) |
| 3 | Sanguine Fang - Weapon (`effect-sanguine-fang-weapon`) | 9 | ChoiceSet+DamageDice | DamageDice+scelta-oggetto-posseduto | Spellheart arma: sanguinamento persistente 1d4/1d6/2d6 sugli Strike dell'arma scelta |
| 3 | Instinct Crown (`effect-instinct-crown`) | 10 | ChoiceSet+FlatModifier+ItemAlteration+TempHP+GrantItem+CreatureSize+Resistance+RollTwice | TempHP+CreatureSize+RollTwice+GrantItem | Benefici diversi per istinto (PF temp, danni, taglia, ritiro): multi-meccanismo |
| 3 | Jyoti's Feather - Armor (`effect-jyotis-feather-armor`) | 10 | ChoiceSet+FlatModifier+AdjustModifier | variante-oggetto+AdjustModifier | +2/+3/+4 item ai TS contro morte e vuoto per variante: AdjustModifier + variante |
| 3 | Bendy-Arm Mutagen (Greater) (`effect-bendy-arm-mutagen-greater`) | 11 | ActiveEffectLike+FlatModifier | ActiveEffectLike(reach)+dadi danno arma | Bendy-Arm (Greater): +3 Acrobazia, reach +10 ft, malus a Atletica/Furtivita'/Ladrocinio/attacchi e dado danno -1 |
| 3 | Bracers of Devotion (`effect-bracers-of-devotion`) | 11 | ChoiceSet+RollOption+FlatModifier+Resistance+AdjustModifier | AdjustModifier+RollOption legato a privilegio campione | Bracers of Devotion: scelta in base alla benedizione del campione (Armamento/Scudo/Rapidita' benedetti) con bonus/resistenza condizionati |
| 3 | Cognitive Mutagen (Greater) (`effect-cognitive-mutagen-greater`) | 11 | FlatModifier+AdjustDegreeOfSuccess+ActiveEffectLike | AdjustDegreeOfSuccess | Cognitive Mutagen (Greater): +3 item a Arcano/Artigianato/Lore/Occultismo/Societa' e RK, crit. fall. RK diventa fall., malus |
| 3 | Deadweight Mutagen (Greater) (`effect-deadweight-mutagen-greater`) | 11 | FlatModifier+GrantItem | GrantItem | Deadweight Mutagen (Greater): +3 item ad Atletica Spintonare/Sgambettare, alle CD di Tempra/Riflessi contro; GrantItem condizione come svantaggio |
| 3 | Drakeheart Mutagen (Greater) (`effect-drakeheart-mutagen-greater`) | 11 | DexterityModifierCap+FlatModifier+GrantItem | DexterityModifierCap+GrantItem | Drakeheart Mutagen (Greater): +6 item CA, cap Des +2, +3 Percezione, -1 a Volonta'/Riflessi/RK, condizione concessa |
| 3 | Energy Mutagen (Greater) (`effect-energy-mutagen-greater`) | 11 | ChoiceSet+Weakness+DamageDice+Resistance | DamageDice | Resistenza 15 + debolezza 5 + 1d6 danno: DamageDice gia' letto da situationalEffects (Courageous Anthem lo usa) |
| 3 | Hexing Jar (`effect-hexing-jar`) | 11 | FlatModifier+AdjustModifier | AdjustModifier | +1 status a CA e TS, +2 contro mentali: AdjustModifier override (o due righe LIB) |
| 3 | Viperous Elixir (Greater) (`effect-viperous-elixir-greater`) | 11 | Strike+FlatModifier | Strike | Attacco senza armi zanne 1d6 perforanti e +3 oggetto a morso/zanne (Strike + FlatModifier) |
| 3 | Fury Cocktail (Moderate) (`effect-fury-cocktail-moderate`) | 12 | FlatModifier+ChoiceSet+Resistance+GrantItem+CreatureSize+Strike | GrantItem+CreatureSize+Strike (+LIB parziale) | Bonus melee +3, -2 Riflessi/-1 CA, additivo a scelta con Resistenze/GrantItem(Impacciato)/CreatureSize/Strike: multi-meccanismo |
| 3 | Ghostcaller's Planchette - Armor (`effect-ghostcallers-planchette-armor`) | 12 | ChoiceSet+Resistance | variante-oggetto | Resistenza fisica 5/10 (eccetto fantasma) secondo variante scelta |
| 3 | Sharkskin Robe (`effect-sharkskin-robe`) | 12 | AdjustStrike | AdjustStrike | Arma/attacco senza armi ottiene la runa underwater (AdjustStrike property-runes), 1 minuto |
| 3 | Blade of Four Energies (`effect-blade-of-four-energies`) | 13 | AdjustStrike | AdjustStrike | Blade of Four Energies: aggiunge runa corrosiva/infuocata/gelida/folgorante all'arma secondo l'effetto scelto (AdjustStrike property-runes) |
| 3 | Hydra Mutagen (`effect-hydra-mutagen`) | 13 | ActiveEffectLike+FlatModifier+GrantItem | GrantItem | Visione a 360 gradi, +3 item a abilita' Int/Sag (int-skill-check) e Impacciato 1 (GrantItem) |
| 3 | Alloy Orb (High-Grade) (`effect-alloy-orb-high-grade`) | 16 | ChoiceSet+AdjustStrike | scelta-oggetto-posseduto+AdjustStrike | Alloy Orb (alto grado): scelta arma posseduta + materiale (ferro freddo/argento) sull'arma |
| 3 | Bendy-Arm Mutagen (Major) (`effect-bendy-arm-mutagen-major`) | 17 | ActiveEffectLike+FlatModifier | ActiveEffectLike(reach)+dadi danno arma | Bendy-Arm (Major): +4 Acrobazia, reach +15 ft, malus a Atletica/Furtivita'/Ladrocinio/attacchi e dado danno -1 |
| 3 | Cloak of Swiftness (`effect-cloak-of-swiftness`) | 17 | BaseSpeed+GrantItem | GrantItem | Cloak of Swiftness: volo 30 ft (BaseSpeed) per 1 ora e sei Occultato (GrantItem); il volo e' LIB, la condizione no |
| 3 | Cognitive Mutagen (Major) (`effect-cognitive-mutagen-major`) | 17 | FlatModifier+AdjustDegreeOfSuccess+ActiveEffectLike | AdjustDegreeOfSuccess | Cognitive Mutagen (Major): +4 item a Arcano/Artigianato/Lore/Occultismo/Societa' e RK, crit. fallimento RK diventa fallimento, malus |
| 3 | Commandant's Scabbard (`effect-commandants-scabbard`) | 17 | ChoiceSet+FlatModifier | scelta-oggetto-posseduto | Commandant's Scabbard: +4 status al danno con l'arma scelta (scelta arma posseduta) |
| 3 | Commanding Draw (`effect-commanding-draw`) | 17 | ChoiceSet+RollTwice | RollTwice+scelta-oggetto-posseduto | Commandant's Scabbard (Commanding Draw): tira due volte e tieni il migliore con l'arma scelta (RollTwice) |
| 3 | Deadweight Mutagen (Major) (`effect-deadweight-mutagen-major`) | 17 | FlatModifier+GrantItem | GrantItem | Deadweight Mutagen (Major): +4 item ad Atletica Spintonare/Sgambettare e alle CD di Tempra/Riflessi contro; GrantItem svantaggio |
| 3 | Drakeheart Mutagen (Major) (`effect-drakeheart-mutagen-major`) | 17 | DexterityModifierCap+FlatModifier+GrantItem | DexterityModifierCap+GrantItem | Drakeheart Mutagen (Major): +7 item CA, cap Des +2, +4 Percezione, -1 a Volonta'/Riflessi/RK, condizione concessa |
| 3 | Energy Mutagen (Major) (`effect-energy-mutagen-major`) | 17 | ChoiceSet+Weakness+DamageDice+Resistance | DamageDice | Resistenza 20 + debolezza 5 + 2d6 danno: DamageDice gia' letto da situationalEffects |
| 3 | Searing Blade (Greater) (`effect-searing-blade-greater`) | 17 | AdjustStrike | AdjustStrike | Aura L17: tutte le armi di te e alleati nell'area ottengono la runa flaming (AdjustStrike property-runes) |
| 3 | Fury Cocktail (Greater) (`effect-fury-cocktail-greater`) | 18 | FlatModifier+ChoiceSet+Resistance+GrantItem+CreatureSize+Strike | GrantItem+CreatureSize+Strike (+LIB parziale) | Bonus melee +4, -2 Riflessi/-1 CA, additivo a scelta con Resistenze/GrantItem(Impacciato)/CreatureSize/Strike: multi-meccanismo |
| 3 | Viper Rapier (`effect-viper-rapier`) | 20 | GrantItem+FlatModifier | GrantItem | Condizione nascosto (Concealed, GrantItem) e +2 circostanza ai TS Riflessi mentre nascosto (Viper Rapier, L20) |
| 3 | Whispering Staff (Ally) (`effect-whispering-staff-ally`) | 20 | RollTwice | RollTwice | Tira due volte e prendi il migliore: TS vs mentale e Ricordare Conoscenze (RollTwice, fortuna), L20 |

### 4.4 altro (45)

| P | nome | liv | chiavi | meccanismo | nota |
|---|---|---|---|---|---|
| 1(2) | Avert Gaze (`effect-avert-gaze`) | 0 | FlatModifier | LIB | Distogliere lo Sguardo e solo nell'elenco azioni (ActionsPanel); nessun +2 circ ai TS vs effetti visivi applicato (solo atomo in featSupplementRules) |
| 1 | Cover (`effect-cover`) | 1 | ChoiceSet+RollOption+FlatModifier | LIB | Copertura (minore +1/standard +2/maggiore +4 a CA, TS Riflessi ad area, Furtivita): nessun toggle sulla scheda, solo testo GM cheat sheet |
| 1(2) | Follow The Expert (`effect-follow-the-expert`) | 1 | ChoiceSet+FlatModifier | LIB | Seguire l'Esperto: +livello (tipo proficiency) e +2/3/4 circ alla prova abilita scelta; nessun toggle in app (solo elenco azioni) |
| 1(2) | Scout (`effect-scout`) | 1 | FlatModifier | LIB | Attività di esplorazione Esplorare (Scout): +1 circ all'iniziativa con removeAfterRoll; nessuna voce |
| 1(2) | Treat Disease (`effect-treat-disease`) | 1 | ChoiceSet+FlatModifier | LIB | Curare Malattia: bonus/penalita circ (+4/+2/-2) al prossimo TS contro malattia (ChoiceSet esito + FlatModifier removeAfterRoll); nessun toggle |
| 2(3) | Adverse Subsist Situation (`effect-adverse-subsist-situation`) | 0 | FlatModifier | LIB | Nessun toggle per Sopravvivere: -2 circ alle prove di Sopravvivenza (predicato action:subsist), ambientale |
| 2(3) | -1 circumstance penalty to attack rolls until you score a critical hit (`effect-1-circumstance-penalty-to-attack-rolls-until-you-score-a-critical-hit`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: -1 circ ai tiri per colpire fino al critico; nessuna voce pronta |
| 2(3) | -2 circumstance penalty to attack rolls (`effect-2-circumstance-penalty-to-attack-rolls`) | 1 | FlatModifier | LIB | Carta Critical Fumble/Hit Deck: -2 circ ai tiri per colpire |
| 2(3) | -2 circumstance penalty to attack rolls until healed (`effect-2-circumstance-penalty-to-attack-rolls-until-healed`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: -2 circ ai tiri per colpire fino a guarigione |
| 2(3) | -2 circumstance penalty to checks and saving throws until healed (`effect-2-circumstance-penalty-to-checks-and-saving-throws-until-healed`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: -2 circ a prove e TS (selettore all) fino a guarigione |
| 2(3) | -2 circumstance penalty to ranged attacks (`effect-2-circumstance-penalty-to-ranged-attacks`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: -2 circ ai tiri per colpire a distanza |
| 2(3) | -2 circumstance penalty to spell attack rolls and spell DC's (`effect-2-circumstance-penalty-to-spell-attack-rolls-and-spell-dcs`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: -2 circ al tiro per colpire degli incantesimi e alla CD incantesimi |
| 2(3) | –10-foot circumstance penalty to all Speeds (`effect-10-foot-circumstance-penalty-to-all-speeds`) | 1 | FlatModifier | LIB | Carta Critical Hit Deck: -10 piedi circ a tutte le Velocita; FlatModifier speed |
| 2(3) | –10-foot circumstance penalty to your land Speed (`effect-10-foot-circumstance-penalty-to-your-land-speed`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: -10 piedi circ Velocita a terra; FlatModifier land-speed |
| 2(3) | –10-foot status penalty to your land Speed (`effect-10-foot-status-penalty-to-your-land-speed`) | 1 | FlatModifier | LIB | Carta Critical Hit Deck: -10 piedi stato Velocita a terra; FlatModifier land-speed |
| 2(3) | –15-foot status penalty to your land Speed (`effect-15-foot-status-penalty-to-your-land-speed`) | 1 | FlatModifier | LIB | Carta Critical Hit Deck: -15 piedi stato Velocita a terra; FlatModifier land-speed |
| 2(3) | –5-foot circumstance penalty to your land Speed (`effect-5-foot-circumstance-penalty-to-your-land-speed`) | 1 | FlatModifier | LIB | Carta Critical Hit/Fumble Deck: -5 piedi circ Velocita a terra |
| 2(3) | –5-foot status penalty to your land Speed (`effect-5-foot-status-penalty-to-your-land-speed`) | 1 | FlatModifier | LIB | Carta Critical Hit Deck: -5 piedi stato Velocita a terra |
| 2(3) | +1 circumstance bonus to attack rolls for 3 rounds (`effect-1-circumstance-bonus-to-attack-rolls-for-3-rounds`) | 1 | FlatModifier | LIB | Carta Critical Hit/Fumble Deck: +1 circ ai tiri per colpire (3 round); nessuna voce pronta |
| 2(3) | +2 circumstance bonus to attack rolls (`effect-2-circumstance-bonus-to-attack-rolls`) | 1 | FlatModifier | LIB | Carta Critical Hit Deck: +2 circ ai tiri per colpire |
| 2(3) | +2 status bonus to AC and all saving throws (`effect-2-status-bonus-to-ac-and-all-saving-throws`) | 1 | FlatModifier | LIB | Carta Critical Hit Deck: +2 stato a CA e a tutti i TS |
| 2(3) | +2 status bonus to attack rolls (`effect-2-status-bonus-to-attack-rolls`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: +2 stato ai tiri per colpire |
| 2(3) | +2 status bonus to saving throws against spells for 1 min (`effect-2-status-bonus-to-saving-throws-against-spells-for-1-min`) | 1 | FlatModifier | LIB | Carta Critical Fumble Deck: +2 stato ai TS contro incantesimi (predicato spell, modificatore opzionale) |
| 2(3) | Ancestral Might (`effect-ancestral-might`) | 1 | ChoiceSet+FlatModifier | LIB | Mazzo Punti Eroe (variante non presente nell'app): +2 stato a prove di 1-2 attributi scelti (ChoiceSet abilities) |
| 2(3) | Aura of Protection (`effect-aura-of-protection`) | 1 | ChoiceSet+Resistance | LIB | Mazzo Punti Eroe: resistenza a tutti i danni pari al rango scelto (ChoiceSet esplicito + Resistance con valore da scelta) |
| 2(3) | Catch your Breath (`effect-catch-your-breath`) | 1 | TempHP | LIB | Mazzo Punti Eroe: PF temporanei = 2x livello origine (TempHP supportato dalla libreria; valore da @item.origin.level) |
| 2(3) | Class Might (`effect-class-might`) | 1 | ChoiceSet+FlatModifier | LIB | Mazzo Punti Eroe: +2 stato a prove basate sull'attributo chiave (ChoiceSet attributo + selettore {attr}-based) |
| 2(3) | Disarm (Bonus) (`effect-disarm-bonus`) | 1 | FlatModifier | LIB | +2 circ alla prova di Disarmare (FlatModifier skill-check predicato action:disarm); nessun toggle in app |
| 2(3) | Endure the Onslaught (`effect-endure-the-onslaught`) | 1 | Resistance | LIB | Mazzo Punti Eroe: resistenza a tutti i danni 5/10/15 per livello origine (Resistance all-damage, ternary) |
| 2(3) | Fluid Motion (`effect-fluid-motion`) | 1 | BaseSpeed | LIB | Mazzo Punti Eroe: Velocita scalare e nuotare = meta Velocita a terra (BaseSpeed, formula su velocita a terra) |
| 2(3) | Mounted (`effect-mounted`) | 1 | FlatModifier | LIB | -2 circ ai TS Riflessi mentre si e in sella (selettore reflex); nessuna gestione di Montato nell'app |
| 2(3) | Rage and Fury (`effect-rage-and-fury`) | 1 | FlatModifier | LIB | Mazzo Punti Eroe: +2 danni Colpi in mischia e -1 CA (FlatModifier melee-strike-damage e ac) |
| 2(3) | Resistance 5 to all damage (`effect-resistance-5-to-all-damage`) | 1 | Resistance | LIB | Carta Critical Fumble Deck: resistenza 5 a tutti i danni |
| 2(3) | Spark of Courage (`effect-spark-of-courage`) | 1 | FlatModifier | LIB | Mazzo Punti Eroe: +2 stato a tiri per colpire e prove di abilita (selettori attack-roll e skill-check) |
| 2 | Aquatic Combat (`effect-aquatic-combat`) | 1 | FlatModifier+Resistance+AdjustStrike+GrantItem+DamageAlteration+AdjustModifier | altro:toggle ambiente subacqueo (Resistance+FlatModifier predicato+GrantItem Off-Guard+AdjustStrike) | Nessun toggle ambiente subacqueo: resist. 5 acido/fuoco, Impreparato senza nuoto, -2 attacchi contundenti/taglienti, meta gittata |
| 3 | -2 circumstance penalty to attack rolls made with this attack until healed (`effect-2-circumstance-penalty-to-attack-rolls-made-with-this-attack-until-healed`) | 1 | FlatModifier+ChoiceSet | scelta-oggetto-posseduto | Carta Critical Fumble Deck: -2 circ con l'arma scelta tra quelle possedute (ChoiceSet ownedItems) |
| 3 | -2 circumstance penalty to attack rolls with this weapon (`effect-2-circumstance-penalty-to-attack-rolls-with-this-weapon`) | 1 | FlatModifier+ChoiceSet | scelta-oggetto-posseduto | Carta Critical Fumble Deck: -2 circ con l'arma scelta tra quelle possedute (ChoiceSet ownedItems) |
| 3 | Called Foe (`effect-called-foe`) | 1 | FlatModifier+AdjustModifier | AdjustModifier+target-mark | Mazzo Punti Eroe: +2 stato vs bersaglio designato, -4 stato vs altri (AdjustModifier upgrade su target:mark) |
| 3 | Critical Moment (`effect-critical-moment`) | 1 | RollTwice | RollTwice | Mazzo Punti Eroe: tira due volte e prendi il migliore (RollTwice), fallimento = Condannato 1 |
| 3 | Daring Attempt (`effect-daring-attempt`) | 1 | ChoiceSet+ActiveEffectLike | altro:ActiveEffectLike rank abilita | Mazzo Punti Eroe: addestrato in un'abilita non addestrata scelta (ChoiceSet skills + ActiveEffectLike rank) |
| 3 | Desperate Swing (`effect-desperate-swing`) | 1 | AdjustModifier+AdjustDegreeOfSuccess | AdjustModifier+AdjustDegreeOfSuccess | Mazzo Punti Eroe: Colpire ignora penalita attacchi multipli e il critico diventa successo (AdjustModifier suppress + AdjustDegreeOfSuccess) |
| 3 | Disarm (Success) (`effect-disarm-success`) | 1 | ChoiceSet+FlatModifier+EphemeralEffect | scelta-oggetto-posseduto | Dopo Disarmare con successo: -2 circ agli attacchi con l'arma scelta tra le proprie (ChoiceSet attacks) + EphemeralEffect su origine |
| 3 | Impossible Shot (`effect-impossible-shot`) | 1 | AdjustStrike | AdjustStrike | Mazzo Punti Eroe: raddoppia incremento di gittata arma/attacco a distanza (AdjustStrike multiply range-increment) |
| 3 | Press On (`effect-press-on`) | 1 | AdjustModifier | AdjustModifier | Mazzo Punti Eroe: ignora penalita a prove e CD da condizioni (AdjustModifier su penalty:slug) |
| 3 | Strike True (`effect-strike-true`) | 1 | RollTwice+DamageDice | RollTwice+DamageDice | Mazzo Punti Eroe: tira due volte (RollTwice) + dadi extra di danno se i PF del bersaglio sono sotto soglia (DamageDice) |


## 5. Proposta di lotti (max 2-3 punti ciascuno)

Ordine pensato per massimo valore con minimo codice nuovo. Ogni voce LIB va aggiunta a `src/data/effect-library.json` e provata da `activeEffects.test.ts` (ogni voce deve cambiare la scheda); servono nomi italiani in `NAME_IT_OVERRIDES`/translations.

| Lotto | Contenuto | Voci | Nuovo codice |
|---|---|---|---|
| **L-E1** | Incantesimi P1 LIB: Darkvision (+24 ore), Adapt Self (Darkvision/Swim), Anointed Ground, Benediction, Endure, Forbidding Ward, Infectious Enthusiasm, Musical Accompaniment, Illusory Disguise, Gecko Grip, Hidebound, Death Knell, False Vitality, Sand Form, Mountain Resilience, Phoenix Ward | ~17 | nessuno (nome IT + test) |
| **L-E2** | Oggetti P1/P2 LIB: mutageni Lesser/Moderate (Sanguine, Serene, Silvertongue, Theatrical, Energy), Soothing Tonic, Spiderfoot Brew, Sea Touch Elixir, Bracelet of Dashing, Obsidian Goggles, Slippers of Spider Climbing, Skinstitch Salve, Drowsy Sun Eye Drops, Spun Cloud | ~30 | nessuno; decidere la parita' con i mutageni dell'Alchimista (oggi toggle solo nel modale Alchimista) |
| **L-E3** | Generici LIB: Cover (bonus CA/Riflessi a scelta), Avert Gaze, Follow the Expert, Scout, Treat Disease (+ eventualmente le carte Critical/Hero Point, P3) | ~5 | `@item.origin.level` per Follow the Expert / Scout (vedi E7) |
| **L-E4** | Talenti P1/P2 LIB senza gestore di classe (Stance: Steam Knight, Dread Marshal Stance, Gladiator Dedication, Elementalist Dedication, Metallic Skin, Heroic Defiance, Restorative Strike, Formation Training, Energy Ward, Divine Rebuttal, Twin Parry...). Prima verificare caso per caso che non siano gia' coperti dalle regole del talento nel pannello situazionale | ~15 | verifica + libreria |
| **L-E5** | Valutare l'estensione del criterio a fonti non comuni/rare (D0): 233 voci con chiavi gia' supportate; applicare solo se il PG possiede la fonte (suggerimento esistente) | 233 | cambio del criterio + test che la rarita' non rompe la suggestione |
| **L-E6** | Meccanismo nuovo **DamageDice** per effetti-libreria (39 C): il pannello situazionale gia' ha il tipo `damage-dice`; estendere `EFFECT_RULE_KEYS` e `effectInstances` | 39 | si' (medio) |
| **L-E7** | Formule `@item.origin.level` (circa 10 voci, Follow the Expert, Scout, Heal-like, effetti di talento) e ChoiceSet con `config`: usare il livello del PG come origine | ~10 | si' (piccolo: `substituteFormula`) |
| **L-E8** | Varianti oggetto (ChoiceSet con UUID Compendium, 18 voci: normalizzare UUID in slug) + scelta-oggetto-posseduto (30, richiede selettore arma/armatura posseduta) | 48 | si' (medio) |
| **L-E9** | AdjustModifier / RollTwice / AdjustDegreeOfSuccess / CreatureSize / Strike: effetti di talento e incantesimo (Guidance, Sure Strike, True Target, Enlarge...) — valutare caso per caso se un toggle nel pannello situazionale basta | ~100 | si' (piu' grande, serve decisione di design) |
| (D1) | Forme di battaglia (Animal/Insect/Dinosaur... Form) | 65+3 | si' (grande, decisione dell'utente) |

Consiglio: **L-E1 + L-E2 + L-E3 subito** (circa 50 voci pronte, nessun codice nuovo), poi decidere D0 (L-E5) perche' cambia l'ordine di tutto, poi L-E6/L-E7.

## 6. Dubbi dichiarati dai classificatori (da leggere prima di fidarsi di singole righe)

- **Debuff subiti dal PG:** circa 28 effetti di incantesimi nemici (Bane, Calm, Acid Grip, Frostbite, Ray of Frost, Tangle Vine, Volcanic Eruption...) sono B `nemico`. Se si vuole poter applicare le penalita' che il PG riceve da un nemico, diventano C LIB prio 3 (quasi tutti rientrano nel criterio).
- **Mutageni fisici (Bestial, Quicksilver, Juggernaut Greater/Major ecc.):** A perche' `alchemistPhysicalMutagens.ts` li applica, ma il toggle esiste solo nel modale Alchimista: un non-alchimista che li beve non ha nulla (sarebbero C).
- **Spellheart (~15 voci) e Spellguard Blade/Shield:** C prio 3 perche' gli spellheart non sono gestiti (`spellGrantingItemsFixed.ts`).
- **Benediction ed Entwined Roots:** sono nel catalogo alleati ma il lanciatore non puo' accettare la propria offerta: C LIB (se puo', diventano A).
- **Effetti con `@item.origin.level` o `@item.badge.value`:** la libreria sostituisce solo `@item.level` e i ChoiceSet; non provato che si risolvano.
- **Maledizioni dell'Oracolo (6 D):** `oracleCurseEffects.ts` implementa versioni diverse dai dati Foundry 8.6.1 (Mortal Warrior vs Hero's Burden, Maldestro vs Ancestral Meddling...): chiedere quale versione e' voluta.
- **Carte Critical/Fumble Deck e Hero Point Deck (circa 40 "altro"):** C prio 3; se non servono, B `oggetto-non-gestito`.
- **Seconda lettura:** il chunk talenti 3 (`feat260-feat387`) e' stato consegnato senza rilettura da parte del classificatore (conteggi approssimativi); il merge ha comunque ricevuto tutte le 128 righe valide e il CSV non ha classi mancanti.
