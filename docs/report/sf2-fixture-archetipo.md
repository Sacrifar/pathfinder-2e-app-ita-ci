# sf2 fixture archetipo: helper di test per i talenti nello slot 'archetype'

## Esito
Fatto. Branch `lavoro/sf2-fixture-archetipo` (da `lavoro/seguiti-finali-2`), niente push. Nessun codice di produzione toccato: un helper di test condiviso, i suoi test, 4 test migrati meccanicamente (3 con effetto reale + `advancedMulticlassFeats`, dove l'helper serve solo per coerenza), una riga nelle lezioni e questo report.

## 1. Come i test costruiscono oggi i talenti d'archetipo (grep)
- **78 file di test** mettono una voce con `slotType: 'archetype'`; **94** nominano `freeArchetype`; **115** punti scrivono `freeArchetype: true`.
- Forme ricorrenti: `variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }` (la piu' comune, una ventina di volte), la variante parziale `variantRules: { freeArchetype: true }` (passa solo con un cast), la costruzione a mano di `{ featId, level, source: 'class' | 'archetype', slotType: 'archetype' }` con un helper locale diverso in ogni file (`feat`, `entry`, `dedication`, `slotted`, `ded`...).
- Helper condivisi gia' esistenti: nessuno per questo caso (solo `src/utils/__fixtures__/maxState.ts` per lo stato massimo). Ognuno dei file ridefinisce il suo.
- `source: 'archetype'` compare in molte fixture ma **non e' nel tipo** (`'ancestry'|'class'|'general'|'skill'|'bonus'|'heritage'`; i test lo castano) e **nessun codice di produzione lo legge** (grep): l'helper scrive `'class'`.

## 2. Cosa legge davvero il ricalcolo (verificato nel codice)
L'unica leva e' `character.variantRules.freeArchetype`: `featSlotUsage.isInactiveArchetypeFeat` (`slotType === 'archetype'` e variante spenta → inattivo, salvo `grantedBy`) e `characterRecalculator.getInactiveArchetypeFeats`. Un talento inattivo resta in `character.feats` (invariante del builder) ma `getActiveFeats` / `getEffectiveFeats` non lo vedono. `getEffectiveFeats` scarta in piu' le voci con livello sopra quello della scheda. `freeArchetypeIgnoreDedicationRestriction` non decide l'attivita'. Un talento con `grantedBy` segue il concedente (concedente = voce di talento) oppure e' sempre attivo (concedente che non e' un talento: Dedizione di un archetipo di classe).

## 3. L'helper: `src/utils/__fixtures__/archetypeFeats.ts`
`withArchetypeFeats(personaggio, talenti, { allowInactive? })`:
- aggiunge le voci `{ featId, level, source: 'class', slotType: 'archetype' }` e **accende `freeArchetype`** insieme (varianti: prima i default, poi quelle del personaggio anche parziali o assenti, poi `freeArchetype: true`; gli altri flag restano);
- `talenti`: nome inglese, slug o `_id`; oggetto `{ feat, level?, idForm?: 'raw'|'slug', choices?, choiceMap?, grantedBy? }` (livello di default = quello del talento; `_id` Foundry di default come lo salva l'app, slug a richiesta: alcuni test provano apposta le due forme);
- **fallisce forte**: talento inesistente; voce non effettiva sulla scheda (livello sopra quello della scheda: il ricalcolo la ignorerebbe e l'asserzione sarebbe un «nessun effetto»); `{ allowInactive: true }` solo per i test dell'invariante del builder;
- puro: non modifica l'ingresso, non ricalcola (lo fa il chiamante), nessuno stato di modulo (`isolate: false`). Non e' un file di test (vitest non lo raccoglie; `importCycles.test.ts` verde).
Nessun costruttore «nudo» di voci come via principale: ricreerebbe il difetto.

## 4. Test dell'helper (`src/utils/archetypeFeatsFixture.test.ts`, 10, rossi prima: modulo mancante)
Confrontati con i lettori di produzione (`getActiveFeats`, `getEffectiveFeats`, `getInactiveArchetypeFeats`), non con una copia della regola: la stessa voce scritta a mano e' inattiva (il problema); con l'helper e' attiva e non e' tra gli inattivi; dopo il ricalcolo l'effetto arriva alla scheda (Stonebound Dedication: PF massimi in piu') mentre a mano no; altri flag e talenti gia' presenti restano, variantRules parziale/assente; ingresso non modificato e seconda chiamata uguale; forma dell'id (`_id`/slug), livello e scelte; `grantedBy` (due test: con la variante accesa il talento concesso e' attivo; con la variante SPENTA il concedente e' inattivo e quindi lo e' anche il concesso, tornano attivi con la variante accesa, e un concedente non presente come voce di talento non lo rende inattivo: e' il percorso del concedente di `isInactiveArchetypeFeat`, che con la variante accesa esce prima); i due errori e `allowInactive` (la voce resta, il ricalcolo la ignora, tornando su si riattiva). In totale 11 test.
**Mutazione**: tolto `freeArchetype: true` dall'helper → 7 dei 10 test dell'helper (allora erano 10) rossi e i 3 file migrati con effetto reale rossi (sotto). `advancedMulticlassFeats` NON e' coperto da questa mutazione: li' le asserzioni sono sulle voci grezze e restano uguali con la variante spenta. Ripristinata.

## 5. Migrazioni (4, solo cambio meccanico, asserzioni invariate)
| File | Prima | Dopo | Note |
|---|---|---|---|
| `direGrowth.test.ts` | 4 | 4 | la fixture `werewolf()` (due talenti a mano + variante) ora e' `withArchetypeFeats` |
| `customEffectTradition.test.ts` | 5 | 5 | Blessed One + talento custom; la voce d'archetipo passa dall'helper (`source: 'archetype'` → `'class'`, ordine delle voci: il talento custom prima) |
| `mindSmithWeapon.test.ts` | 25 | 25 | `mk(...)`; `allowInactive` e' un parametro di `mk` (default `false`), passato a `true` solo dal test «sotto il livello della Dedizione» (`mk(1, …)`, Dedizione di livello 2): negli altri 24 il controllo dell'helper resta acceso |
| `advancedMulticlassFeats.test.ts` | 14 | 14 | i due test «Free Archetype slot» passano `withArchetypeFeats(personaggio, [])` a `applyFeatSelection`: **solo per coerenza** (accende la variante); le asserzioni sono sulle voci grezze e restano uguali con la variante spenta, quindi qui l'helper non cambia l'esito e la mutazione del §4 non lo copre |
Con l'helper reso incapace di accendere la variante **i primi tre diventano rossi** (customEffectTradition 1/5: e' l'unico test che usa l'archetipo; mindSmith 21/25; direGrowth 4/4): nessuno passava per il motivo sbagliato.
Lasciati fuori di proposito: i file che provano il flag stesso (`slotted(featId, freeArchetype)`, coppie spento/acceso, esportazione, resolver, matrice archetipi), le fixture che passano da `migrateCharacter` (`dragonDisciple.test.ts`: la forma parziale e' l'oggetto della prova) e quelle con `grantedBy` di un id non-talento (`archetypeDedication.duplicate.test.ts`).

## 6. I 10 file con una voce `slotType: 'archetype'` e nessun `freeArchetype` / `withArchetypeFeats` nel file
**Esito: nessuno passava per il motivo sbagliato**; nessun bug di produzione emerso, nessun test diventato rosso. Prova per i 4 che ricalcolano (togliere il talento / spegnere la variante e vedere se il test reagisce), nel secondo giro:

| File | Dove sta il talento | Prova | Esito / cambio |
|---|---|---|---|
| `tradizioneDevozione.test.ts` (riga 147) | il talento focus e' nello slot di CLASSE (attivo); solo il caso «archetipo spento» lo sposta in `archetype` | negativo con controllo positivo nello stesso test (`numbers(up, …)` prima); aggiunta una **controprova**: stessa voce in `archetype` con Archetipo Gratuito ACCESO → la fonte `focus-feat:` torna | 35 verdi (con knightReclaimant); asserzioni esistenti invariate |
| `knightReclaimant.test.ts` (riga 108) | come sopra: Crimson Oath Devotion in slot di classe, il caso «spento» lo sposta in `archetype` | negativo con controllo positivo (`rank 'expert'` al 14°); controprova aggiunta: con la variante accesa torna `expert` | idem |
| `grantedUnarmedStrikes.test.ts` (righe 30, 68) | la fixture `char-fighter-L20.json` ha **gia' `freeArchetype: true`** (11 talenti d'archetipo) e `withStance` li aggiunge a `base` | spenta la variante sulla fixture (esperimento, ripristinato): **5 test su 10 diventano rossi** (pugno 1d6, 4 test delle posture) → reagiscono per il motivo giusto | nessun cambio |
| `advancedMulticlassFeats.test.ts` (righe 134, 173) | le voci sono create da `applyFeatSelection` in uno slot `archetype` | l'asserzione e' sulle voci grezze (il talento concesso come bonus), uguale con la variante spenta: il talento d'archetipo non deve essere «attivo» per quella prova. Per coerenza («Free Archetype slot») la fixture passa da `withArchetypeFeats(…, [])` (solo la variante accesa) | 14 verdi; asserzioni invariate |
Gli altri 6 non ricalcolano e non leggono l'attivita' (grep: nessun `getActiveFeats` / `getEffectiveFeats` / `freeArchetype` nei moduli provati): nessun cambio.
- `clearFeatSlotConfirm.test.ts`: conta le voci di uno slot (`summarizeClearSlot`), logica di rimozione sulle voci grezze;
- `rogueSneakAttack.test.ts`: le voci `archetype` sono il test di `ensureEldritchTricksterDedication` (funzione pura sulle voci grezze, builder-mode: nulla si cancella);
- `featSelection.test.ts`: `applyFeatSelection` (aggiunta/sostituzione di voci), asserzioni sulle voci grezze;
- `featPlanChoices.test.ts`: piano delle scelte dal talento nello slot (nessun ricalcolo, nessun lettore di attivita');
- `featPlanChoices.monkDedication.test.ts`: come sopra, Dedizione del Monaco;
- `featDetailKey.test.ts`: chiave del dettaglio di un talento nello slot archetipo (stringa pura).

## 7. Lezione
Una riga in `docs/lezioni/test-tipi-lint.md` (argomento test): usare `withArchetypeFeats`; `allowInactive` solo per l'invariante del builder; a mano la variante solo nei test che provano l'attivo/inattivo.

## Verifiche (3 fork, un comando per blocco)
`archetypeFeatsFixture.test.ts` 10; i tre file migrati 34 (4+5+25, uguali a prima); secondo giro: `tradizioneDevozione` + `knightReclaimant` 35, `grantedUnarmedStrikes` 10, `advancedMulticlassFeats` 14, tutti verdi; `tsc -b` 0 errori; eslint e `check:delegato` sotto; `importCycles.test.ts` verde. Suite completa non lanciata.

Lezione nuova: sì, vedi §7. Candidato strumento: un controllo (audit) che segnali le fixture con voci `slotType: 'archetype'` senza `freeArchetype` che poi ricalcolano.
