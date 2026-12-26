# Eccezioni alla regola delle Dedizioni (audit sola lettura)

Data: 2026-11-08. Commit base: `dc4234f2` (branch `integrazione/fix-classi`). Nessun file di codice modificato.

**Regola base** (Player Core 2 p.173, "Dedication Details"; Player Core p.215): dopo una Dedizione non si può scegliere un'altra Dedizione finché non si completano due altri talenti dell'archetipo corrente. Non si può riaddestrare (retrain) la Dedizione finché esistono altri talenti dell'archetipo.

**Codice attuale**: `archetypeDedication.ts` ([getActiveDedicationConstraint](../../src/utils/archetypeDedication.ts) `featsNeeded = 2` fisso; [canSelectFeatWithDedicationConstraint](../../src/utils/archetypeDedication.ts) blocca ogni altra Dedizione **e ogni talento `archetype` di un altro archetipo** finché il primo vincolo aperto non è soddisfatto). `prereqValidator.ts` non contiene alcuna logica sul vincolo (solo prerequisiti "X Dedication or Y Dedication", Bard/Muse, ecc.). Unico bypass esistente: la variante `freeArchetypeIgnoreDedicationRestriction`. **Nessuna delle eccezioni elencate sotto è modellata** (verificato con `git grep` su `src/` escluso `src/data/pf2e`: nessun riferimento nei file di regole a Multitalented, Social Purview, Cavalier, Hellknight, Lastwall, Scrollmaster, Trapsmith, Gray Corsair, Speak for the Gravelands, Familiar Sage, ecc.).

## Metodo

1. Scansione dei dati Foundry (`src/data/pf2e/feats`, ignorato `img`): 248 talenti `* Dedication` con tratto archetype/dedication/destiny+mythic, 43 talenti non-Dedizione che citano una Dedizione, più heritage/classfeatures/ancestries/backgrounds/classes/equipment (21 voci con testo su Dedizioni, tra cui Ancient Elf). Script e output in `side-session-notes/.../scratchpad` (non nel repo). Solo 12 delle 248 Dedizioni riportano nel testo Foundry una frase "another dedication feat": la riga `Special` standard è quasi sempre **assente** dai dati Foundry, per cui la regola base va applicata a prescindere dal testo.
2. Scansione con regex di tutti i manuali `.txt` (103 occorrenze di pattern "another dedication / even if / N feats from" sui libri disponibili), poi lettura parziale dei passaggi (Character Guide p.84-85, 93, 101, 112; World Guide p.47, 107; Hellfire Dispatches; Guns & Gears p.54, 140; Player Core 2 p.173, 192, 219; Tian Xia CG; Impossible Lands p.224; ecc.).
3. Confronto con `archetypeDedication.ts` e `prereqValidator.ts`.

Nota di lettura: "tre talenti dall'archetipo X" nei testi Lost Omens/Guns & Gears = Dedizione + due altri (la Dedizione conta come primo talento), quindi equivale al "due altri" standard: non è un'eccezione di tipo (b).

Legenda tipi: **a** esente dal vincolo (Dedizione ammessa a vincolo aperto) · **b** numero di talenti diverso da 2 · **c** talenti di un altro archetipo contano come suoi (gruppo) · **d** Dedizione concessa da altro talento/eredità senza passare dal vincolo · **e** altro. Colonna "Gestito?": sempre **No** salvo dove indicato.

## Tabella

| # | Archetipo / talento | Tipo | Testo breve (EN) | Fonte e pagina | Confermato da | Gestito? |
|---|---|---|---|---|---|---|
| 1 | **Pathfinder Agent** → Scrollmaster, Spellmaster, Swordmaster (gruppo PFS) | a + c | "can select one of these dedication feats even if they have not gained three feats" · "each of these archetypes' feats fulfills the Pathfinder Agent Dedication's special requirement" | Lost Omens Character Guide p.112 (intro "Pathfinder Society Archetypes"); Agent: World Guide p.23 | Manuale. Foundry: le 4 Dedizioni esistono, **l'introduzione di gruppo non c'è** (né sul Pathfinder Agent né sulle 3 PFS) | No |
| 2 | **Lastwall Sentry** → Knight Reclaimant, Knight Vigilant | a + c | "can select one of these dedications even without gaining three feats" · "fulfills the Lastwall Sentry Dedication's special requirement" | Character Guide p.93 (intro "Knights of Lastwall Archetypes"); Sentry: World Guide p.47 | Manuale. Foundry: Dedizioni presenti, intro assente | No |
| 3 | **Hellknight Armiger** → Hellknight, Hellknight Signifer (versione legacy WG/CG) | a + c | World Guide: "can't select another dedication feat except dedication feats for higher positions" · CG: "two other feats from the Hellknight or Hellknight armiger archetypes" | World Guide p.107 (Armiger); Character Guide p.84-85 (Hellknight, Signifer; "select the dedication feats ... even if you haven't yet gained three feats from the Hellknight armiger") | Manuale. **Foundry non contiene** Armiger/Signifer: contiene la sola *Hellknight Dedication* di Hellfire Dispatches (riscritta, senza Special) | No (dato assente) |
| 4 | **Familiar Sage** ↔ Familiar Master | a (+ c) | "can take Familiar Sage Dedication even if you haven't yet gained three feats from" Familiar Master (e viceversa) · "two other feats from the familiar master or Familiar Sage archetypes" | Lost Omens Tian Xia Character Guide (pagina non determinata); Familiar Master: Player Core 2 | Entrambi. Il testo Foundry di *Familiar Master Dedication* **non** cita Sage (la direzione inversa sta solo sul Sage) | No |
| 5 | **Scion of Domora** ↔ Familiar Master | a + c | "even if you have the Familiar Master Dedication and have not taken two other" feats · "two other feats from the scion of Domora or familiar master archetypes" | Pathfinder Adventure Path *Gatewalkers* (pagina non verificata) | Foundry (manuale AP non disponibile) | No |
| 6 | **Student of Perfection** ↔ Jalmeri Heavenseeker | a (da verificare) + c | Jalmeri: "two other feats from the Jalmeri Heavenseeker or Student of Perfection archetypes" · intro: "select the dedication feat ... even if you haven't yet gained three feats from the Student of Perfection" | Lost Omens Impossible Lands p.224 | Manuale (gruppo c: anche Foundry). La frase "even if" è nel manuale ma **non nel testo Foundry** della Dedizione | No |
| 7 | **Magaambyan Attendant** → Halcyon Speaker | a + c | "cannot select another dedication feat other than Halcyon Speaker Dedication" · "two other feats from the Magaambyan Attendant or halcyon speaker archetype" | Character Guide p.101 (Special di Attendant); Halcyon Speaker (L6, prerequisito Attendant) | Entrambi | No |
| 8 | **Spellshot** ↔ Beast Gunner | a + c (+ alias prerequisito) | "other than Beast Gunner Dedication until you've gained two other feats from the Spellshot or Beast Gunner archetypes" · Spellshot "counts as Wizard Dedication" per i prerequisiti di Basic Wizard Spellcasting | Guns & Gears (Remastered) p.140 | Entrambi (Foundry ha il testo) | **Parziale**: `dedicationSpellcasting.ts` tratta Spellshot come Wizard Dedication per gli slot (non il vincolo) |
| 9 | **Trapsmith** ← Snarecrafter | a | "select the dedication feat for the trapsmith archetype even if you haven't yet gained three feats" da Snarecrafter | Guns & Gears (Remastered) p.54 | Entrambi | No |
| 10 | **Golden Legionnaire** ← Eagle Knight | a | "can take this dedication even if you haven't taken more than two non-dedication feats" da Eagle Knight | Lost Omens Hellfire Dispatches (~p.32-33); Eagle Knight: Shining Kingdoms p.50 | Entrambi | No |
| 11 | **Steel Falcon** ← Eagle Knight | a | stessa frase del #10 | Hellfire Dispatches (~p.34-35) | Entrambi | No |
| 12 | **Twilight Talon** ← Eagle Knight | a | stessa frase del #10 | Hellfire Dispatches (~p.36-37) | Entrambi | No |
| 13 | **Cavalier Dedication** | a | "take a second dedication feat closely tied to that cause even if you haven't taken two additional" Cavalier feats; "The GM determines" gli archetipi validi | Player Core 2 p.192 | Entrambi | No |
| 14 | **Nidalese Horselord** ← Cavalier | a | "even if you haven't taken two additional cavalier feats" (se già Cavalier Dedication) | Hellfire Dispatches (pagina non determinata) | Entrambi | No |
| 15 | **Razmiran Priest** → Cleric Dedication | a (+ e: salta prerequisiti) | "take the Cleric Dedication feat without needing to meet its prerequisites and before you take two other feats" Razmiran; deve scegliere Razmir; incantesimi occulti | Lost Omens Divine Mysteries p.290 | Entrambi | No |
| 16 | **Juggler Dedication** | b (1 invece di 2) | "cannot select another dedication feat until you have gained one other feat" | Pathfinder #151 *The Show Must Go On* (pagina non verificata) | Foundry (manuale non disponibile) | No |
| 17 | **Gray Corsair Training** (talento) → Pirate Dedication | d | "gain the Pirate Dedication feat even if you haven't taken two other feats" Steel Falcon/Eagle Knight | Hellfire Dispatches (~p.34-35); prerequisito Steel Falcon Dedication | Entrambi | No |
| 18 | **Speak for the Gravelands** (talento) → Geomancer Dedication | d | "even if you normally couldn't take another dedication feat until you take more feats" | Pathfinder *Claws of the Tyrant* (pagina non verificata); prerequisito Halcyon Speaker Dedication | Foundry (manuale non disponibile) | No |
| 19 | **Vigilante: Social Purview** (talento) | d (+ a) | "gain that archetype's dedication feat and can select feats from that archetype, even if you haven't yet gained enough feats" | Player Core 2 p.219 | Entrambi | **Parziale**: il codice rimuove a cascata la Dedizione concessa, ma non esenta il vincolo (vedi sezione B) |
| 20 | **Multitalented** (talento Umano) | d | "gain a 2nd-level multiclass dedication feat, even if you normally couldn't take another dedication feat" | Player Core p.65 | Entrambi (Foundry: *Pathfinder Player Core*) | No |
| 21 | **Ancient Elf** (heritage Elfo) | d | "You gain the multiclass dedication feat for that class, even though you don't meet its level prerequisite." | Player Core p.47 | Entrambi (regola GrantItem + ChoiceSet) | Parziale: la scelta passa da `heritageFeatChoices.ts`, non dal vincolo |
| 22 | **Class archetype** con Dedizione forzata (Way of the Spellshot, Avenger, Vindicator, ecc.) | d | "you must take that archetype's dedication feat as your 2nd-level class feat" | Rage of Elements p.56; War of Immortals; class archetype generali | Entrambi | Parziale (`classGrantedFeats.ts`, `prereqValidator.ts` r.222) |
| 23 | **Spell Trickster Dedication** | e | "The two feats you gain from taking the dedication don't count toward this total." | Lost Omens Grand Bazaar p.122 | Entrambi | No |
| 24 | **Viking Vindicator** | e | "gaining Sudden Charge doesn't count toward fulfilling the special requirement for Viking Dedication" | Lost Omens Knights of Lastwall p.81 | Entrambi | No |
| 25 | **Pistol Phenom Dedication** | e | Pistol Twirl concesso "doesn't count as another pistol phenom feat for the purpose of" Special/altro archetipo | Guns & Gears (Remastered) p.136 | Entrambi (il testo di Special non è stampato né nei dati) | No |
| 26 | **Talenti che concedono talenti** (regola generale) | e | "These always count as only one feat for the purposes of your dedication" | Player Core 2 p.173 | Manuale | **Da verificare**: `recalculateDedicationTracking` conta ogni talento del personaggio con tratto archetype, anche se concesso (`source: 'bonus'`) |
| 27 | **Additional Feats** di un archetipo (regola generale) | e | "You can take the feat as an archetype feat ... it counts toward the number of feats required" | Player Core 2 p.173 | Manuale | No: `isFeatOfArchetype` richiede il tratto `archetype`; talenti di classe elencati in "Additional Feats" non risultano contati |
| 28 | **Class archetype: massimo uno** | e | "You can never have more than one class archetype." | War of Immortals (intro archetipi, pagina non verificata) · Rage of Elements p.56 | Manuale | No |
| 29 | **Destini mitici** (Archfiend, Godling, ecc.) | e | "Characters can have only one mythic destiny." | War of Immortals (cap. mitico) | Manuale | Si' (2026-11-09): destini mitici ESCLUSI dalla regola dei due talenti; solo avviso "un solo destino" (`isMythicDestinyDedication` / `findExtraMythicDestinies` in archetypeDedication.ts) |
| 30 | **Retraining della Dedizione** | e (info) | "can't retrain a dedication feat as long as you have any other feats from that archetype" | Player Core 2 p.173 | Manuale | Fuori scopo (non verificato nel codice) |
| 31 | **Variante Free Archetype** | e (info) | opzione del progetto che ignora la restrizione | — | Codice | Sì (`freeArchetypeIgnoreDedicationRestriction`) |

### Conteggio per tipo (tipo principale per riga)

- **a**: 15 righe (1-15; la 15 è anche e per la rinuncia ai prerequisiti), di cui 8 abbinate a **c** (gruppi: 1-8)
- **b**: 1 (riga 16, Juggler)
- **c**: 8, sempre insieme ad a (righe 1-8)
- **d**: 6 (righe 17-22)
- **e**: 8 (righe 23-30); la 31 è solo informativa
- Totale: 31 righe. Solo manuale (non in Foundry): intro di gruppo PFS/Lastwall, Hellknight legacy, "even if" di Jalmeri, regole generali (26-30). Solo Foundry (manuale non disponibile): righe 5, 16, 18.

### Dedizioni con riga "Special" che indica un numero diverso da due

- **Juggler**: una (Foundry, Pathfinder #151).
- Nessun'altra Dedizione presente nei dati o nei manuali indica un numero diverso da due. Le formulazioni "tre talenti dall'archetipo X" (Familiar Sage, Jalmeri/Student of Perfection, Trapsmith, PFS, Lastwall, Hellknight/Armiger) sono Dedizione + due altri.
- Dedizioni con **Special di gruppo** ("two other feats from the A or B archetypes"): Familiar Sage, Scion of Domora, Jalmeri Heavenseeker, Magaambyan Attendant (Halcyon Speaker), Spellshot (Beast Gunner), Hellknight/Signifer (Armiger).

### Dedizioni note per eccezioni ma senza riga Special nei dati

Pathfinder Agent, Scrollmaster, Spellmaster, Swordmaster (intro di gruppo p.112 non presente in Foundry); Lastwall Sentry, Knight Reclaimant, Knight Vigilant (intro p.93); Student of Perfection (parte di #6); Familiar Master (parte di #4); Eagle Knight (le tre Dedizioni derivate la citano, Eagle Knight no); Hellknight (versione Hellfire senza Special); Viking Dedication (nel remaster non ha riga Special; Viking Vindicator cita ancora il "special requirement").

### Falsi positivi dello scan automatico (non pertinenti)

"even if you don't use Command an Animal" (Mature *Companion), "even if you don't have a hand free" (Armored Rebuff, Legs of Stone, Staff Acrobat), "This Strike doesn't count toward your multiple attack penalty", "even if you don't meet its prerequisites" (skill feat gratuiti: Inventor, Pirate Combat Training, Juggler, Quick Fix), "Loremaster Dedication ... Enigma Muse prerequisite" (eccezione ai prerequisiti, non al vincolo), Arcane Sensitivity, Disarming Block, Fabricated Credentials, Gear Up, Make Do, Drain Soul Cage, ecc.

## Nuance di implementazione emerse dall'analisi del codice (solo lettura)

1. Il vincolo blocca **anche i talenti** di altri archetipi, non solo le Dedizioni (`archetypeDedication.ts`, ramo `feat.traits.includes('archetype')`). Per le eccezioni a/c va esentato anche questo ramo (es. Social Purview: "can select feats from that archetype").
2. `getActiveDedicationConstraint` restituisce **un solo** vincolo aperto (il primo in ordine d'inserimento). Con eccezioni di tipo a/d si possono avere due archetipi aperti contemporaneamente; il modello deve poter gestire più vincoli aperti e la scelta del talento va confrontata con tutti.
3. `featsCount` conta ogni talento con tratto `archetype` appartenente all'archetipo, **compresi quelli concessi** (`source: 'bonus'`): vedi righe 23-26.
4. Lo slug dell'archetipo è `nome.toLowerCase().replace('dedication','')` (es. `pathfinder agent`, `familiar master`): le chiavi della tabella proposta devono usare lo stesso formato.

## (A) Proposta di modello dati (non implementata)

Tabella dichiarativa in `src/data/dedicationRuleExceptions.ts` (stile `devotionSpellSources.ts`, chiavi = nome archetipo minuscolo come in `archetypeDedications`):

```ts
interface DedicationRuleException {
  /** Talenti OLTRE alla Dedizione richiesti prima di una nuova Dedizione (default 2). */
  featsRequired?: number;
  /** (c) Altri archetipi i cui talenti contano come di questo archetipo per il suo requisito (gruppo). */
  countsFromArchetypes?: string[];
  /** (a) Dedizioni (archetype) prendibili mentre il requisito di QUESTO archetipo è aperto; "*" = qualsiasi. */
  exemptDedications?: string[];
  /** (a) Come sopra ma solo se vale una condizione scelta dall'utente (Cavalier: causa giurata, GM decide). */
  exemptDedicationsIfPledged?: string[];
  /** (e) Slug di talenti concessi che NON contano per il requisito (Viking Vindicator, Pistol Phenom, Spell Trickster). */
  nonCountingFeats?: string[];
  /** (e) Se true, i talenti concessi (source: 'bonus') non incrementano featsCount (regola generale Player Core 2). */
  // (valore globale, non per archetipo, ma tenuto qui per eccezioni locali)
}

export const DEDICATION_RULE_EXCEPTIONS: Record<string, DedicationRuleException> = {
  'pathfinder agent':   { countsFromArchetypes: ['scrollmaster', 'spellmaster', 'swordmaster'], exemptDedications: ['scrollmaster', 'spellmaster', 'swordmaster'] },
  'lastwall sentry':    { countsFromArchetypes: ['knight reclaimant', 'knight vigilant'], exemptDedications: ['knight reclaimant', 'knight vigilant'] },
  'hellknight armiger': { countsFromArchetypes: ['hellknight', 'hellknight signifer'], exemptDedications: ['hellknight', 'hellknight signifer'] }, // solo se i dati legacy vengono aggiunti
  'familiar sage':      { exemptDedications: ['familiar master'], countsFromArchetypes: ['familiar master'] },
  'familiar master':    { exemptDedications: ['familiar sage', 'scion of domora'], countsFromArchetypes: ['familiar sage', 'scion of domora'] },
  'scion of domora':    { countsFromArchetypes: ['familiar master'], exemptDedications: ['familiar master'] },
  'student of perfection': { exemptDedications: ['jalmeri heavenseeker'], countsFromArchetypes: ['jalmeri heavenseeker'] },
  'jalmeri heavenseeker':  { countsFromArchetypes: ['student of perfection'] },
  'magaambyan attendant':  { exemptDedications: ['halcyon speaker'], countsFromArchetypes: ['halcyon speaker'] },
  'spellshot':          { exemptDedications: ['beast gunner'], countsFromArchetypes: ['beast gunner'] },
  'snarecrafter':       { exemptDedications: ['trapsmith'] },
  'eagle knight':       { exemptDedications: ['golden legionnaire', 'steel falcon', 'twilight talon'] },
  'cavalier':           { exemptDedicationsIfPledged: ['*'] /* GM; noti: nidalese horselord, vigilante */, exemptDedications: ['nidalese horselord'] },
  'razmiran priest':    { exemptDedications: ['cleric'] },
  'juggler':            { featsRequired: 1 },
  'spell trickster':    { nonCountingFeats: [/* i due talenti concessi dalla Dedizione */] },
  'viking':             { nonCountingFeats: ['sudden-charge'] /* solo se concesso da Viking Vindicator */ },
  'pistol phenom':      { nonCountingFeats: ['pistol-twirl'] /* se concesso dalla Dedizione */ },
};
```

Punti d'estensione consigliati:

- Una funzione `getOpenDedicationConstraints(character)` che restituisca **tutti** i vincoli aperti (non solo il primo), con `featsCount` calcolato sommando i talenti degli archetipi in `countsFromArchetypes` ed escludendo i `nonCountingFeats`.
- `canSelectFeatWithDedicationConstraint` passa se, per ogni vincolo aperto, la Dedizione/talento candidato appartiene a `exemptDedications` (o all'archetipo stesso / a un archetipo in `countsFromArchetypes`).
- Talenti di tipo (d) (`Multitalented`, `Gray Corsair Training`, `Speak for the Gravelands`, `Social Purview`, `Ancient Elf`) sono concessioni: nessuna esenzione tabellare necessaria, ma il flusso "concessione" deve (1) non essere bloccato e (2) aprire un nuovo vincolo per l'archetipo concesso senza invalidare quello precedente. `Social Purview` esenta inoltre i talenti del nuovo archetipo mentre quello Vigilante è aperto (tipo a sul ramo talenti).
- Opzione utente "Dedizione legata a una causa" per Cavalier (decisione del GM), analoga alla variante Free Archetype.

## (B) Punti dove non sono sicuro

1. **Eagle Knight → Golden Legionnaire / Steel Falcon / Twilight Talon**: la frase "even if you haven't taken more than two non-dedication feats from the Eagle Knight archetype" è ambigua (letta alla lettera permette la Dedizione con ≤2 talenti Eagle Knight, cioè anche con soli 0-1). Ho assunto "esente dal vincolo di completamento di Eagle Knight". Il testo non dice se queste tre Dedizioni abbiano poi il proprio Special standard (assente dai dati).
2. **PFS (#1)**: il manuale dice "one of these dedication feats". **Decisione dell'utente (2026-11-08): la deroga vale per tutte e tre le Dedizioni (Scrollmaster, Spellmaster, Swordmaster), non solo per una** (lettura logica: ogni talento di questi archetipi soddisfa il requisito di Agent, quindi nulla blocca la seconda e la terza); la tabella del modello (A) è già coerente. **Nota di contesto (utente)**: non esiste una versione remaster dei vecchi Lost Omens, quindi le regole Legacy restano quelle valide. **Ricerca online (2026-11-08)**: Archives of Nethys (pagine Legacy di Scrollmaster/Spellmaster) riporta la stessa formulazione del Character Guide, senza chiarire se la Dedizione conti come talento dell'archetipo; **lettura adottata (utente): ogni talento di questi archetipi, Dedizioni comprese, soddisfa il requisito di Agent**. Resta non chiaro se "each of these archetypes' feats" comprenda le loro Dedizioni (verosimile) e se tali talenti facciano contare lo stesso Agent come completato anche per altre Dedizioni *non* PFS. Stesso dubbio per Lastwall (#2) e Hellknight (#3).
3. **Student of Perfection ↔ Jalmeri (#6)**: la frase "select the dedication feat for the Jalmeri Heavenseeker ... even if you haven't yet gained three feats from the Student of Perfection" compare nel layout a colonne del libro (p.224) vicina a un incantesimo: potrebbe appartenere all'introduzione dell'archetipo Jalmeri (ipotesi più probabile) o a una scheda adiacente. Non confermata dal testo Foundry.
4. **Familiar Sage / Familiar Master / Scion (#4-5)**: la direzione inversa (Master dopo Sage) è dichiarata solo sul Sage; anche per Scion non ho il testo del libro (AP). Non so se Scion e Sage siano esenti reciprocamente.
5. **Hellknight (#3)**: le Dedizioni legacy (Armiger, Signifer) **non sono nei dati Foundry**; il codice dell'app oggi contiene solo la Hellknight Dedication di Hellfire Dispatches, quindi il caso reale è la sola Hellknight Dedication (L2) senza eccezioni. Da decidere se aggiungere i dati legacy.
6. **Pistol Phenom (#25)**: i testi citano una "special entry" ma né Foundry né il manuale stampano la riga Special: il requisito esatto non è noto.
7. **Mythic destiny (#29)**: non ho trovato nel testo di War of Immortals se la regola dei due talenti si applichi ai destini mitici (che usano Dedizioni di livello 12 e talenti `mythic`). Risolto (2026-11-09, decisione utente): i destini mitici sono esclusi dalla regola dei due talenti e il codice mostra solo un avviso se se ne prende più di uno.
8. **Class archetype (#22)**: nei manuali disponibili non ho trovato una frase che li esenti dalla regola dei due talenti dopo la Dedizione forzata; ho assunto che valga la regola base (Rage of Elements p.56: "dedication details" invariati).
9. **Riga 26-27 (talenti che concedono / Additional Feats)**: l'impatto reale sul conteggio del codice dipende da come l'app marca i talenti concessi (`source`, `grantedBy`) e dalle liste "Additional Feats" (non nei dati Foundry). Non ho verificato con test.
10. **Sanguimancer**: Dedizione con solo tratto `dedication` (non `archetype`); non ho verificato se il testo del manuale (Pathfinder #213) preveda eccezioni (libro non disponibile).

## (C) Cosa non ho potuto verificare

- Manuali non presenti tra i .txt: **Pathfinder #151** (Juggler, Staff Acrobat), **#213** (Sanguimancer), **Claws of the Tyrant** (Speak for the Gravelands), **Gatewalkers AP** (Scion of Domora, Twilight Speaker), **Lost Omens Tian Xia Character Guide** — presente come txt ma pagina non determinabile, **Absalom/Pathfinder Society Guide** — il PFS Guide (LO5) elenca solo talenti, non regole di gruppo.
- Pagine esatte per Hellfire Dispatches (impaginazione a doppia pagina nel txt) e per alcune voci Foundry-only.
- Non ho fatto una lettura integrale di tutti i testi Foundry dei 248 archetipi: il filtro cerca frasi di eccezione (regex) e le righe `Special` presenti; una Dedizione con eccezione scritta in forma insolita potrebbe sfuggire. Il manuale è stato scansionato con regex su ~60 file; eventuali eccezioni nei libri senza txt (AP, guide cartacee) non sono coperte.
- Nessuna verifica a runtime (nessun test, nessun browser): le colonne "Gestito?" derivano da lettura di `archetypeDedication.ts`, `prereqValidator.ts` e da `git grep`.
- Non ho controllato se `featAvailability.ts` o i componenti (`FeatBrowser.tsx`) aggiungano altra logica oltre a `canSelectFeatWithDedicationConstraint` (file solo elencati dal grep, non letti).
