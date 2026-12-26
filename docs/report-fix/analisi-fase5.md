# Analisi fase 5: personaggi di riferimento per classe e test sulle combinazioni

Data: 2026-11-14. Tipo: analisi (nessuna modifica al codice). Coordinatore: Coord-A.
Obiettivo (OBIETTIVI §1): per ogni classe, PG di riferimento ai livelli 1, 5, 10, 20 con valori attesi **calcolati dalle regole Remaster** (CA, PF, tiri salvezza, Percezione, abilità, CD di classe/incantesimi, colpire/danno, slot) più le combinazioni (più dediche, multiclasse con incantatori, cumulo di bonus dello stesso tipo).

## 0. Cosa esiste già e cosa manca (letto, non eseguito)

| Esiste | Dove | Limite rispetto alla fase 5 |
|---|---|---|
| Tabelle di rango per livello da manuale, 10 classi su 29 (Guerriero, Ladro, Mago, Cineticista, Chierico, Magus, Monaco, Psichico, Taumaturgo, Pistolero) | `src/data/classProgressions.test.ts` | Controlla solo i **gradi** (`getSavingThrowAtLevel`...), non i numeri finali della scheda; 19 classi senza tabella |
| Validatore progressioni | `src/data/gameRuleValidator.ts` (+ ratchet) | Solo sneak attack/slot/focus, a livello dati |
| Audit dinamici | `src/audit/*.audit.test.ts` | Confrontano i numeri del motore con se stessi o con il Foundry; lezione 2026-11-13: "un test che confronta una funzione con un'altra che la chiama è sempre verde: i valori attesi vanno calcolati a mano" |
| Fixture JSON | `src/utils/__fixtures__/char-*-L20.json` (7 PG: Barbaro, Bardo, Guerriero, Investigatore, Cineticista, Ladro, Schermidore L4), `maxState.ts`; `scripts/qa/fixtures/*.json` | Sono PG d'utente/QA, con scelte di gioco e senza valori attesi; non coprono i 4 livelli né le 29 classi |
| Test mirati su singoli numeri | `recalcDefenses.test.ts`, `guardianAc.test.ts`, `penaltyStacking.test.ts`, `innateSpellStats.test.ts`... | Un meccanismo alla volta, mai la scheda intera di un PG |

Mancano: (a) un oracolo indipendente (formule dalle regole), (b) un costruttore compatto di PG, (c) un test "scheda intera = valori attesi", (d) funzioni pure che espongano alcuni numeri oggi calcolati dentro i componenti (vedi §6 limiti).

## 1. Formato proposto

### 1.1 Dove stanno i file

Cartella nuova `src/utils/__reference__/` (stessa convenzione di `__fixtures__`; vitest raccoglie solo `*.test.ts`, quindi gli altri file non sono test):

```
src/utils/__reference__/
  oracle.ts               formule dalle regole (nessun import da pf2e-math / classProgressions / recalc*)
  oracle.test.ts          prova l'oracolo contro esempi letterali dei manuali
  referenceSpec.ts        tipi: ReferenceSpec, GearStep, RankSteps, KnownDiff
  buildReference.ts       spec + livello -> Character (createEmptyCharacter + percorso reale della UI + recalculateCharacter)
  readSheet.ts            legge dal Character i numeri "come li mostra la scheda" (funzioni di sheetStats/pf2e-math)
  specs/<classe>.ts       un file per classe: export default ReferenceSpec (niente registro condiviso: `import.meta.glob('./specs/*.ts', { eager: true })`)
  referenceCharacters.test.ts   describe.each(spec) x it.each([1,5,10,20])
```

Perché `import.meta.glob` e niente `specs/index.ts`: ogni lotto aggiunge solo un file nuovo, così nessun conflitto tra delegati paralleli (regola "un solo scrittore per file").

### 1.2 Forma di una spec (TypeScript, non JSON: tipi e commenti con la derivazione)

```ts
export default {
  id: 'fighter', className: 'Fighter',
  source: 'Player Core, Fighter (FIGHTER ADVANCEMENT)',
  ancestry: 'Human', background: '<nome>',        // PG-tipo: Umano, 8 PF, 2 aumenti liberi, nessuna pecca
  key: 'str',                                      // caratteristica chiave, dal manuale
  hpPerLevel: 10,                                  // dal manuale, NON da classProgressions
  boosts: {                                        // stessa forma di Character.abilityBoosts
    ancestry: ['str', 'con'], background: ['str', 'dex'], class: 'str',
    free: ['str', 'con', 'dex', 'wis'],
    levelUp: { 5: ['str','dex','con','wis'], 10: [...], 15: [...], 20: [...] },
  },
  // Passi di rango dalla tabella "<CLASSE> ADVANCEMENT" e dal testo dei privilegi: [livello da cui vale, rango]
  ranks: {
    perception: [[1,'E'],[7,'M']],
    fortitude: [[1,'E'],[9,'M']], reflex: [[1,'E'],[15,'M']], will: [[1,'T'],[3,'E']],
    classDC: [[1,'T'],[11,'E'],[19,'M']],
    armor: { unarmored: [[1,'T'],[11,'E'],[17,'M']], light: [...], medium: [...], heavy: [...] },
    weapon: { simple: [...], martial: [...], unarmed: [...], advanced: [[1,'T'],[13,'E'],[19,'M']] },
    spell: undefined,                              // per gli incantatori: attacco/CD incantesimi
  },
  skills: { classTrained: ['Acrobatics|Athletics'], fixedByClass: [], extra: 3, /* 3 + mod Int per il Guerriero */
            picks: ['Athletics', 'Intimidation', 'Survival'],
            increases: { 3: 'Athletics', 5: 'Intimidation', 7: 'Athletics', 9: 'Survival', ... } },
  gear: {                                           // per livello di test, secondo la "Party Treasure by Level" (GM Core)
    1:  { armor: { name: 'Chain Mail', ac: 4, dexCap: 1, penalty: -2, str: 16 }, weapon: { name: 'Longsword', die: 'd8', type: 'slashing', potency: 0, striking: 0 } },
    5:  { ..., weapon: { ..., potency: 1 } },
    10: { ..., armor: {..., potency: 1, resilient: 1}, weapon: { ..., potency: 2, striking: 1 } },
    20: { ..., armor: {..., potency: 3, resilient: 3}, weapon: { ..., potency: 3, striking: 3 } },
  },
  // Numeri "àncora" scritti A MANO con la derivazione (vedi §2.3): almeno CA, PF, Tempra, Percezione a ogni livello
  anchors: {
    1:  { ac: 10 + 1 + 4 + (1 + 2), hp: 8 + (10 + 2) * 1, fortitude: 1 + 4 + 2, perception: ... },
    ...
  },
  known: {},                                        // KnownDiff[]: { level, field, bug: 'B3xx' } per le divergenze già note
} satisfies ReferenceSpec;
```

Scelte di compattezza: ascendenza/background fissi (variano solo nel lotto C5); i talenti NON entrano nel PG base (nessun talento che cambia i numeri, salvo quelli automatici di classe); i talenti che cambiano numeri (Robustezza, Acume, Iniziativa Incredibile...) entrano solo nei lotti delle combinazioni.

### 1.3 Il costruttore (`buildReference(spec, level)`)

Regole per essere fedele al percorso reale (tutte già emerse come trappole in `LEZIONI-AGENTI.md` / codice):
- Parte da `createEmptyCharacter()` e imposta `classId` con `getClassIdByName(spec.className)` (mai ID Foundry scritti a mano), `ancestryId`, `backgroundId`, `level`, `abilityBoosts`, `skillIncreases` (livello → abilità; `skillIncreases[0]` è la sovrapposizione), `manualSkillTraining` e `intBonusSkills` per le abilità iniziali, `classSkillChoice` dove la classe offre una scelta.
- **Armatura e scudo si equipaggiano con `equipArmorFromInventory` / `equipShieldFromInventory`** (`defenseEquip.ts`), non scrivendo `armorClass.acBonus`/`dexCap` a mano: sono i due campi che la UI imposta in equipaggiamento e che `getAC` legge. Rune: voce in `character.equipment` con `runes: { potencyRune, resilientRune... }` (come in `recalcDefenses.test.ts` / `guardianAc.test.ts`).
- Arma: voce in `equipment` con `runes.potencyRune/strikingRune`, poi `getWeapons().find(nome)` per `calculateWeaponAttack/Damage`.
- Il livello si imposta e si chiama `recalculateCharacter` una volta; per i casters, prima `initializeSpellcastingForClass` + `updateSpellSlotsForLevel` (come `class.audit.test.ts`), poi ricalcolo. Per le scelte di classe (specializzazione, tradizione) il delegato legge come le imposta la UI (`classSpecializationId` ecc.) e le dichiara nella spec in `choices`.
- Nessuno stato di modulo: ogni chiamata produce un oggetto nuovo (`isolate: false`). `vi.spyOn(console, 'log')` in `beforeEach` (`getClassDC` e altri stampano) e `restoreAllMocks` in `afterEach`.
- Worktree nuovo: prima `npm run generate:pf2e-data` e poi `git checkout public/assets/themes` (lezioni 80-81).

### 1.4 Il test (`referenceCharacters.test.ts`)

`describe.each(specs)` × `it.each([1,5,10,20])` e **un `it` per gruppo di numeri** (difesa, abilità, incantesimi, colpire/danno), così un rosso dice "Guerriero L10 — CA: atteso 25, trovato 24 (10 + Des 1 + armatura 4 + rango 10+4 + potenza 1 + ...)": l'oracolo restituisce anche la derivazione in stringa.

Cosa si legge dal Character, **solo con le funzioni che la scheda usa davvero** (non quelle che l'oracolo imiterebbe):

| Numero | Lettura |
|---|---|
| CA | `getAC(ch, calculateConditionPenalties(getEffectiveConditions(ch)))` (`sheetStats.ts`) |
| PF | `ch.hitPoints.max` |
| Tiri salvezza | `calculateSavingThrow(ch, 'fortitude'|'reflex'|'will')` (`pf2e-math.ts`) |
| Percezione / Iniziativa | `getPerceptionMod`, `getInitiativeMod` |
| Abilità (16 + Conoscenze scelte) | `calculateSkills(ch, penalità, getArmorPenalties(modFor, armatura))` |
| CD di classe | `getClassDC(ch, classe, penalità)` |
| Gradi (verifica doppia) | `ch.saves`, `ch.perception`, `ch.armorProficiencies`, `ch.weaponProficiencies`, `ch.classDCProficiency`, `ch.spellcasting.proficiency` |
| Slot / trucchetti | `ch.spellcasting.spellSlots[rango].max`, `getCantripsKnown`; stato dopo `initializeSpellcastingForClass` |
| Colpire / danno | `calculateWeaponAttack`, `calculateWeaponDamage` (`pf2e-math.ts`) |
| Velocità, caratteristiche | `ch.speed.land`, `ch.abilityScores` |
| CD/attacco incantesimi | vedi §6: oggi inline in `SpellsPanel.tsx`; fino all'estrazione si leggono grado e caratteristica da `ch.spellcasting` e il valore si confronta con l'oracolo |

Divergenze note: `known: [{ level, field, bug }]` come in `audit:effects` (`KNOWN_BUGS`): il test si aspetta la divergenza e diventa rosso se sparisce (ratchet) o se ne compare una non dichiarata. Un PG che rivela un bug nuovo NON si corregge nel lotto: lo scrive nel report e il coordinatore lo mette in `docs/BUG-REGISTRO.md`.

## 2. Valori attesi indipendenti dal codice

### 2.1 Tre livelli di indipendenza

1. **Oracolo (`oracle.ts`)**: formule dalle regole, scritte da zero, senza importare `calculateProficiencyBonus`, `classProgressions`, `getAbilityModifier` o altro dal motore. Formule (Player Core, cap. 1 "Proficiency", "Hit Points", "Armor Class", "Saving Throws", "Perception", "Class DC", "Spell attack/DC"):
   - modificatore = floor((punteggio − 10) / 2); aumento: +2 sotto 18, +1 da 18 in su (aumento parziale); +1 per ogni aumento a livelli 5/10/15/20, quattro per volta, senza duplicati nello stesso livello.
   - bonus di competenza = 0 se non addestrato, altrimenti livello + (addestrato 2, esperto 4, maestro 6, leggendario 8).
   - CA = 10 + min(Des, tetto armatura) + bonus armatura + competenza (grado dell'armatura indossata, o senza armatura) + potenza − penalità/bonus tipizzati.
   - tiro salvezza = caratteristica (Cos/Des/Sag) + competenza + runa resiliente; Percezione = Sag + competenza; abilità = caratteristica + competenza + penalità armatura (solo abilità con la regola, Forza < requisito → niente penalità) ; CD di classe = 10 + caratteristica chiave + competenza; CD incantesimi = 10 + caratteristica + competenza; attacco incantesimi = caratteristica + competenza.
   - PF = PF ascendenza (8) + (PF di classe + Cos) × livello (+ eventuali talenti).
   - colpire = caratteristica (For in mischia, Des a distanza/agile con Finezza...) + competenza + potenza; danno = dadi × (1 + colpitrice) + Forza (mischia) + specializzazione nell'arma (+2 esperto / +3 maestro / +4 leggendario; doppio con "grande specializzazione").
2. **Passi di rango dal manuale** (`ranks` della spec): sono l'UNICO dato di classe copiato a mano, ricavato dalla tabella "<CLASSE> ADVANCEMENT" + dal testo di ciascun privilegio (es. "Battlefield Surveyor: Perception master"). Ricerca: `grep -n "FIGHTER ADVANCEMENT" "PF 2e - Player Core.txt"` (riga ~10792) o `"WIZARD ADVANCEMENT"` (~14994); poi `grep -n -i "rank for .* increases to"` sulla sezione della classe. Per le classi non in Player Core: Player Core 2, Secrets of Magic, Guns & Gears (Remastered), Dark Archive (Remastered), Rage of Elements, War of Immortals, Battlecry!, Howl of the Wild, Impossible Magic (cartella dei manuali `.txt`). **Vietato** leggere i passi da `classProgressions.ts`, `classAbilityProgressions.ts`, dai JSON Foundry o dall'output del ricalcolo: la spec porta la fonte (libro + nome del privilegio) in un commento accanto a ogni passo. Mai copiare testo del manuale nel repo: solo numeri e nomi.
3. **Àncore a mano** (`anchors`): per ogni livello i numeri CA, PF, Tempra, Percezione (e CD di classe/incantesimi, un'abilità, il colpire) scritti come espressione aritmetica con la derivazione, ricavati dalla spec e dal manuale, non dall'oracolo né dal codice. Il test verifica **oracolo = àncora** (prova che l'oracolo non ha un errore sistematico) e **scheda = oracolo = àncora**. `oracle.test.ts` aggiunge pochi casi con numeri scritti nei manuali (es. esempi di PNG/PG con CA/PF dati).

### 2.2 Cosa NON è indipendente (dichiarato)
- Dati di ascendenza/background/armi/armature (nome, dado, CA, tetto Des, penalità) restano quelli del gioco: la spec porta gli stessi numeri scritti dal manuale (Player Core cap. 6 "Equipment") e il test li confronta con `getArmor()/getWeapons()` in un `it` a parte ("dati di equipaggiamento = tabella del manuale"), così un errore di dati si vede invece di annullarsi.
- Il tipo di competenza di armature/armi fisse (es. scudo) segue la stessa regola.

### 2.3 Controllo a campione (K11 dell'analisi audit)
Ogni spec di classe passa da `pf2e-reviewer` (opus, sola lettura) che rilegge le righe del manuale della classe e confronta `ranks`, `hpPerLevel`, `key`, ancore. Costa poco e copre l'errore umano di trascrizione.

## 3. Classi: priorità e stima

Costo per classe con infrastruttura pronta: **S** = ~20-30 min (classe "standard", tabella chiara), **M** = ~1 h (scelte di classe che cambiano i numeri), **L** = >1 h (meccaniche proprie che cambiano CA/PF/CD: da scorporare). 29 classi × 4 livelli = 116 PG; tempo di esecuzione atteso: pochi secondi (un ricalcolo per PG; da misurare nel lotto L5-1 e, se oltre ~10 s, spostare in `test:isolated`).

| Priorità | Classe | Stima | Perché / cosa cambia i numeri |
|---|---|---|---|
| P0 pilota | Guerriero | S | armatura pesante fino a Maestro 17, armi Maestro 13, Reazione; già coperta da `classProgressions.test.ts` → utile per confrontare |
| P0 pilota | Mago | M | incantatore preparato: slot per livello, trucchetti, Int, scuola/tesi, competenza incantesimi esperto 7/maestro 15/leggendario 19 |
| P1 | Barbaro | M | PF 12, senza armatura, furia (−1 CA, danno bonus per livello), resistenza |
| P1 | Monaco | M | senza armatura esperta/maestra, colpi senza armi, riserva focus, percorso alla perfezione (TS maestri/leggendari) |
| P1 | Campione | M | armatura pesante, causa, riserva focus, CD/attacco incantesimi da classe, Reazione di causa |
| P1 | Chierico | M | dottrina (2 varianti con numeri diversi), Fonte divina, slot "limitati", preparato |
| P1 | Ladro | M | 3 imbroglio (Des vs For ai danni, armatura media per Ruffiano), furtivo, abilità extra |
| P1 | Bardo | S | spontaneo, Car, composizioni (focus), slot + repertorio |
| P1 | Stregone | M | spontaneo, lignaggio (tradizione), slot, repertorio |
| P1 | Druido | S | preparato, Sag, ordine, restrizione armature |
| P2 | Ranger | S | Sag, caccia, armi marziali/semplici, riserva focus (tratti) |
| P2 | Schermidore | M | stile (abilità), Panache (+velocità), Des alla CA |
| P2 | Investigatore | M | metodologia, abilità extra, Int, Strategic Strike |
| P2 | Pistolero | M | gradi per gruppo d'arma (armi da fuoco), via |
| P2 | Magus | M | competenza incantesimi esperto 9 / maestro 17 (no leggendario), Int, studio |
| P2 | Alchimista | M | CD di classe Int, bombe (gruppo arma), mutageni |
| P2 | Inventore | M | CD Int, innovazione, armatura con "innovazione armatura" |
| P2 | Guardiano | M | armature pesanti, Sure-Footed (CA già in parte con `guardianAc.test.ts`) |
| P3 | Cineticista | M | CD d'impulso (Cos), attacco d'impulso, gradi di armi/armature propri, `kineticistJunctions` |
| P3 | Taumaturgo | M | strumento, Car, Esperto/Maestro per implement |
| P3 | Psichico | M | due caratteristiche chiave secondo la mente cosciente; 3 trucchetti base |
| P3 | Evocatore | L | PF condivisi con l'eidolon, CD, tipo di eidolon |
| P3 | Strega | S | preparata, Int, patrono, famiglio |
| P3 | Oracolo | M | spontaneo, Car, mistero, maledizione |
| P3 | Animista | M | incantesimi dai manifesti (apparizioni), Sag |
| P3 | Necromante | M | caratteristica chiave da leggere nel manuale, servitori, trucchetti propri (`necromancerThralls`) |
| P3 | Comandante | M | tattiche, armi marziali, Int |
| P3 | Esemplare | L | ikon, immanenza (bonus allo stato), scintilla |
| P3 | Runesmith | M | CD Int, rune di scrittura |

Per le classi con varianti che cambiano i numeri (Chierico: dottrina; Ladro: imbroglio; Monaco: percorso; Cineticista: elemento/cancelli; Psichico: mente; Magus: studio) la spec principale usa la variante predefinita; le altre sono `variants[]` in un lotto successivo (L5-8).

## 4. Combinazioni da coprire

Ciascuna usa il costruttore e un PG-tipo; i valori attesi vengono dall'oracolo esteso (stesse regole di §2).

**C1 — Cumulo per tipo (scheda finale: CA, TS, Percezione, abilità, colpire, danno, CD)**
Righe di partenza: runa di potenza (oggetto) + bonus oggetto da effetto → vale il più alto; due bonus di stato (Eroismo + Bardo "Inno coraggioso") → uno solo; due circostanza (scudo alzato + Mettersi al Riparo) → il più alto; bonus untyped si sommano; penalità dello stesso tipo (Spaventato 2 + Nauseato 1 su CA/tiri) → la peggiore; bonus + penalità dello stesso tipo si applicano entrambi (Eroismo +1 stato con Spaventato −1 stato); Maldestro/Indebolito sulla CA con tetto Des dell'armatura; Impreparato (−2 circostanza) + scudo; penalità all'armatura sulle abilità (ACP) con For sotto il requisito. Esistono già controlli parziali (`penaltyStacking.test.ts`, `conditionModifiers.test.ts`): C1 li ripete **sulla scheda intera** con valori dall'oracolo.

**C2 — Più dediche**
Guerriero con Dedica Monaco + Dedica Campione + Dedica Mago; regola delle due dediche (`dedicationRule.test.ts`), PF da talenti di resilienza (Guerriero/Barbaro), addestramento in armatura da Dedica Campione (CA con armatura pesante), CD di classe d'archetipo (grado e caratteristica), riserva focus (Monaco/Campione: 1 punto, max 3), abilità addestrate dalle dediche.

**C3 — Multiclasse con incantatori**
Guerriero + Dedica Mago (Basic/Expert/Master Wizard Spellcasting: slot, grado esperto a 12, maestro a 18, CD con Int); Mago + Dedica Chierico (Sag per la voce d'archetipo, slot separati dalla classe); Stregone + Dedica Mago (due righe d'incantatore, due caratteristiche); Bardo + Dedica Stregone; Mago che prende la Dedica Mago (non ammessa: controlla che il test dichiari il rifiuto). Le regole esatte (slot e gradi per livello della "spellcasting dedication") si leggono in Player Core 2 "Multiclass Archetypes" (`01_PF2R - Player Core 2.txt` ~riga 10654 e le sezioni per classe), non nel codice.

**C4 — Salita e discesa di livello (invariante del builder)**
Per ogni PG di riferimento: costruisci L20, scendi a L10 / L5 / L1 con la sola modifica di `level` e ricalcola: i numeri devono coincidere con il PG costruito direttamente a quel livello (CA, PF, TS, abilità, slot), e risalendo a L20 con quelli originali. Costa quasi niente con l'infrastruttura.

**C5 — Ascendenze (opzionale)**
Quattro ascendenze con PF/velocità/aumenti/pecche diversi (Nano 10 PF, velocità 20, pecca Car; Goblin 6 PF; Elfo 6 PF; Umano 8) per PF e caratteristiche; il resto dell'effetto delle ascendenze è già nello sweep.

**C6 — Talenti che cambiano i numeri (opzionale, dopo C1)**
Robustezza (+livello PF), Acume Canny (Percezione/TS), Iniziativa Incredibile, Veloce, Tough/Resiliency; ciascuno come delta dichiarato sull'oracolo.

**Fuori portata della fase 5** (già coperti altrove): export/import JSON (stato `stateRoundTrip`), regole variant (ABP, competenza senza livello), condizioni di stato e effetti sulle righe d'attacco (lotti buff e `penaltyStacking`).

## 5. Lotti proposti

Regola: max 2-3 punti per sessione, stessa area di file. Tutti i lotti dopo L5-1 sono indipendenti (un file `specs/<classe>.ts` per classe + eventuale riga di test dedicata); si possono eseguire in parallelo su worktree separati senza conflitti (nessun file condiviso: auto-scoperta con `import.meta.glob`). Ogni lotto: report in `docs/report-fix/f5-<lotto>.md`, `npm run check:delegato -- --allow "src/utils/__reference__/**,docs/report-fix/f5-<lotto>.md"`, `pf2e-reviewer` sulle spec.

### L5-1 — Infrastruttura + pilota Guerriero e Mago (dimensione: L, ~1 sessione piena)
1. **Oracolo + tipi + costruttore + lettura**: `oracle.ts`, `referenceSpec.ts`, `buildReference.ts`, `readSheet.ts`, `oracle.test.ts` (formule: modificatore con aumenti parziali, bonus di competenza, CA, PF, TS, CD; esempi dal manuale in ≥6 casi con numeri scritti nei manuali). Prova: `oracle.test.ts` verde; `buildReference` su un PG finto restituisce un `Character` con `armorClass.acBonus/dexCap` impostati da `equipArmorFromInventory`.
2. **Guerriero** (`specs/fighter.ts`) ai 4 livelli: CA con armatura (L1 maglia, L10 +1 resiliente, L20 piena +3), PF, TS, Percezione, abilità, CD di classe, colpire/danno con lungaspada (+potenza, +striking). Prova: ogni numero atteso scritto a mano nelle `anchors` e uguale a oracolo e scheda. Se un numero diverge: voce in `known` + bug nel report.
3. **Mago** (`specs/wizard.ts`): come sopra senza armatura, più slot per rango (numeri da leggere nella tabella "Wizard Spells per Day" del manuale, non scritti qui), trucchetti (5), grado d'incantesimi (esperto 7, maestro 15, leggendario 19), CD/attacco con Int. Prova: numeri slot dalla tabella del manuale confrontati con `calculateSpellSlots`/`ch.spellcasting.spellSlots`.
File: `src/utils/__reference__/**` (nuovi), `docs/report-fix/f5-L5-1.md`. Esclusi: tutto il resto di `src`. Se l'estrazione delle funzioni pure (L5-0 sotto) non è fatta, la CD/attacco incantesimi del Mago usa l'oracolo + grado/caratteristica da `ch.spellcasting`.
Misura nel report: tempo di esecuzione dei 8 PG e pezzi che fanno rumore (`console.log`).

### L5-0 — (facoltativo, prima di L5-3) Estrarre funzioni pure per CD/attacco incantesimi e colpire della riga arma (dimensione: M)
`SpellsPanel.tsx` (righe ~424-430) calcola attacco/CD inline; `WeaponsPanel.tsx` duplica `calculateWeaponAttack` (lezione 98). Estrarre `getSpellcastingStats(character)` e fare usare alla riga arma lo stesso calcolo (o ridurre a un solo punto) è la condizione per testare "il numero mostrato" invece di una copia (profilo B301). Tocca UI: reviewer opus e giro di QA mirato. File: `SpellsPanel.tsx`, `WeaponsPanel.tsx`, nuovo `src/utils/spellStats.ts`(+test). Un solo scrittore sui due pannelli. Non bloccante per L5-1/L5-2.

### L5-2 — Marziali "senza incantesimi" 1: Barbaro, Monaco, Campione (M)
Specs + eventuali `known`. Punti: (1) Barbaro (senza armatura, PF 12, furia come stato attivabile: CA −1 e danni dal manuale in tabella, non dal motore); (2) Monaco (senza armatura, colpi senza armi, riserva focus, percorso alla perfezione: TS; gradi letti dal manuale); (3) Campione (armatura pesante, causa, riserva focus, CD/attacco da classe: Car). Prova: stesse ancore a ogni livello; per Monaco/Campione anche grado incantesimi = quello della classe (`classProgressions` indica 9/17).
Dipende da L5-1.

### L5-3 — Incantatori preparati: Chierico, Druido, Strega (M)
(1) Chierico: dottrina cloistered e warpriest (2 spec: gradi diversi, armatura e Tempra), Fonte divina (slot limitati) con numeri dalla tabella "Cleric Spells per Day"; (2) Druido (armature senza metalliche, slot, ordine); (3) Strega (preparata, patrono, famiglio fuori portata). Prova: slot per rango = tabella manuale, CD con Sag/Int, TS e CA.
Dipende da L5-1 (e preferibilmente L5-0).

### L5-4 — Incantatori spontanei: Bardo, Stregone, Oracolo (M)
Slot e repertorio ("spells known": si verifica il tetto `slots + ...` secondo il manuale, non la formula in `getSpellsKnown`), Car, composizioni/lignaggio/mistero come scelte della spec; focus. Prova: slot e repertorio per livello letterali dal manuale; CD Car.

### L5-5 — Abilità e armi: Ladro, Ranger, Schermidore (M)
Ladro: tre imbrogli (tre spec `variants`: la scelta dello Spadaccino/Ruffiano cambia competenza di armature e caratteristica ai danni: `usesThiefDexDamage`), furtivo (dadi per livello da tabella), abilità extra (numero dal manuale); Ranger; Schermidore (stile → abilità; Panache velocità). Prova: lettura di abilità con rango, colpire/danno con arma agile, Finezza.

### L5-6 — Marziali/ibridi: Investigatore, Pistolero, Guardiano, Comandante (M-L)
Gradi per gruppo d'arma (Pistolero: armi da fuoco/balestre, avanzate), armature pesanti (Guardiano: Sure-Footed), Int per CD (Investigatore, Comandante), metodologia/tattiche come scelte.

### L5-7 — Ibridi con incantesimi propri: Magus, Taumaturgo, Psichico, Animista (M-L)
Magus (esperto 9/maestro 17: nessun leggendario), Taumaturgo (strumento), Psichico (mente cosciente → caratteristica chiave; 3 trucchetti), Animista (apparizioni). Dipende da L5-0 per CD/attacco incantesimi.

### L5-8 — Specialisti: Alchimista, Inventore, Cineticista, Runesmith, Evocatore, Necromante, Esemplare (L: da spezzare in due sessioni, 3-4 classi ciascuna)
Classi con CD/PF/CA non "standard": CD d'impulso, PF condivisi con l'eidolon, immanenza dell'esemplare, rune della runesmith, servitori del necromante. Ognuna prima descrive in 5 righe quali numeri della scheda sono "propri" e li aggiunge alla spec come `extras`.

### L5-9 — Meccaniche numeriche di classe (S-M, dopo L5-2..L5-8)
Per ogni classe, il numero tabellare che cambia con il livello e che il giocatore legge in scheda: dadi furtivi (Ladro: 1/2/3/4 a 1/5/11/17), danno furia (Barbaro), punti focus, specializzazione nelle armi (Guerriero: +2/+3/+4, doppi con la grande), dadi d'esplosione (Cineticista) ecc. Una `describe` per classe che confronta `getProgressionValue(...)` con la tabella del manuale a ogni livello 1..20 (non solo i 4 livelli). Meglio: in `classProgressions.test.ts` + `gameRuleValidator` esistono già alcune; il lotto elenca le mancanti.

### L5-C1 — Cumulo per tipo (M)
Punto 1: `oracle.stacking` + 12 righe (vedi C1) sulla scheda intera di Guerriero L5 e Mago L10; punto 2: stesso su abilità/colpire/danno/CD. File: `src/utils/__reference__/stacking.reference.test.ts`. Prova: valori da tabella scritta a mano nel test (non dalla funzione `aggregateTypedModifiers`).

### L5-C2 — Dediche multiple e multiclasse con incantatori (L: 2 sessioni)
Punto 1: C2 (3 dediche: Guerriero + Monaco + Campione + Mago); punto 2: C3 (slot e gradi da "spellcasting dedication"); punto 3: casi di rifiuto (stessa classe, 2 dediche prima delle due). Dipende da L5-1; coordinarsi con `dedicationRule.test.ts` (non riscriverlo).

### L5-C3 — Livello su e giù + ascendenze + talenti numerici (S-M)
C4, C5, C6. Subito eseguibile dopo L5-1 anche in parallelo agli altri.

### Ordine consigliato
L5-1 → (L5-2, L5-3, L5-4, L5-5 in parallelo su worktree separati; L5-0 in parallelo se c'è un worktree libero) → L5-6, L5-7 → L5-C1, L5-C3 → L5-C2 → L5-8 → L5-9.
Stima totale: 14-16 sessioni di delegato (~13 lotti, due da due sessioni) più 1-2 di revisione opus per lotto.

## 6. Limiti e rischi (da dichiarare nei report)

1. **CD/attacco incantesimi e colpire della riga arma**: calcolati inline nei componenti (`SpellsPanel.tsx` ~424-430, `WeaponsPanel.tsx`); finché L5-0 non esiste i test confrontano oracolo e dati di scheda (`spellcasting.proficiency`/`keyAbility`), non il numero visualizzato: un bug solo di UI (famiglia B301) resta invisibile. Va detto nel report di L5-1.
2. **Competenze fisse da classi con scelte**: molte classi hanno almeno una scelta che cambia gradi (dottrina, imbroglio, percorso, studio...). La spec dichiara le scelte (`choices`) e il delegato verifica come la UI le imposta; non si inventa.
3. **Indipendenza ≠ completezza**: i gradi vengono dal testo dei manuali (OCR su due colonne: l'ordine delle righe è confuso, es. tabella e testo intrecciati). Regola: confermare ogni passo di rango con la riga del privilegio ("Your proficiency rank for ... increases to ...") e non fidarsi della sola tabella. Se manuale e Foundry divergono, vince il manuale e la divergenza è un bug in `known`.
4. **Terminologia**: nomi di abilità/classi nel codice restano in inglese; nessuna stringa italiana nuova nei test (solo identificatori). Nessuna decisione di design coinvolta.
5. **Tempo di esecuzione**: da misurare in L5-1 (target < 10 s); in caso, `test:isolated`. Il test usa `isolate: false`, quindi niente cache di modulo: `beforeEach` azzera mock e console.
6. **Una sola fonte di dati per equipaggiamento**: per non diventare un "controllo contro se stessi", tabella armi/armature nel test è letterale dal manuale (§2.2) e c'è un `it` che la confronta con `getArmor()/getWeapons()`.
7. **Bug attesi**: la prima passata su 8 PG pilota troverà con buona probabilità qualche divergenza (precedenti: B301-B3xx). Non va corretta nel lotto: `known` + report; il coordinatore apre i lotti di fix con prova attesa.

## 7. Verifiche e fatto per questo file

Letti: `docs/DELEGA.md`, `docs/LEZIONI-AGENTI.md`, `docs/OBIETTIVI.md`, `characterRecalculator.ts`, `sheetStats.ts` (getAC/getPerceptionMod/getClassDC/calculateSkills), `pf2e-math.ts` (AC, TS, attacco), `recalcDefenses.ts`, `recalcAbilitiesSkills.ts`, `defenseEquip.ts`, `spellSlotProgression.ts`, `classProgressions.test.ts`, `innateSpellStats.ts`, `src/audit/*`, `src/utils/__fixtures__`, `scripts/qa/fixtures/README.md`, estratti dei manuali (`PF 2e - Player Core.txt`, Fighter/Wizard Advancement, GM Core "Party Treasure by Level"). Non eseguiti: test, tsc, lint, browser (richiesto dal brief). Non verificati: i tempi di esecuzione, le firme esatte di `getArmorPenalties` e `calculateSkills` nel loro uso reale, e le tabelle di slot per le classi diverse dal Mago (da leggere nei lotti).
