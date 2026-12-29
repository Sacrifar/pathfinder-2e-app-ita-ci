# Revisione #680: incantesimi di focalizzazione dai talenti d'archetipo (claude/fix-incantesimi-archetipi)

Punta 157463487. Il branch contiene ancora un merge della #679, non unita. Per guardare solo le modifiche proprie ho confrontato la punta con l'albero di `merge-tree origin/lavoro/migliorie-6 + origin/claude/fix-archetipi-scelte` (6a001746a): 23 file. Report del delegato: `docs/report/fix-incantesimi-archetipi.md`.

**Verdetto: da correggere. 0 alte, 0 medie, 1 bassa (B1).** Sotto ci sono anche due fuori lista da assegnare.

## Regola
Player Core p. 298 (`PF 2e - Player Core.txt` ~22882-22888): «The maximum number of points in your pool is equal to the number of focus spells you know or 3, whichever is lower. This counts only spells that require Focus Points … a bard's composition cantrips don't count». Con questa regola sono giuste le decisioni 2, 3 e 6 del delegato: un punto per incantesimo; nessun punto per i trucchetti; Spellsurge, che è un incantesimo di focalizzazione, dà il suo punto. Il tetto di 3 resta in `calculateMaxFocusPoints`, e la PR non lo tocca.

## F1: talenti dell'Evocatore presi con l'archetipo
Impossible Magic ~6213-6300: Basic Synergy dà «a 1st- or 2nd-level summoner feat», Advanced Synergy «one summoner feat».
- `classFeatSpell` riconosce i talenti di legame per nome (Reinforce Eidolon, Extend Boost, Unfetter Eidolon, Lifelink Surge, Eidolon's Wrath). Reinforce Eidolon è un trucchetto e ha `pool: 'none'`; gli altri danno un punto ciascuno. Per l'Evocatore di classe, anche come seconda classe, il ramo non gira (`hasClassFeatureOf`): ci pensa `focusCalculator` (legami, come nella #676).
- La fonte prende la tradizione dell'eidolon scelto nella Dedizione (#679), con Carisma. Prima di Basic Summoner Spellcasting il grado è «addestrato» (`getArchetypeCasting`).

## F2: Druido d'archetipo
Player Core ~16923-16955. Order Spell: «the initial order spell from your order … granting you a focus pool or expanding that pool»; nel codice è `add`. Advanced Wilding: «one druid feat».
- Order Magic preso con l'archetipo dà l'incantesimo iniziale dell'altro ordine, un punto, fonte primordiale con Saggezza.
- `getDedicationDruidOrder` legge l'ordine della Dedizione per slug e per `_id` (`vhw3n86TEs6laopA`), filtrando per livello. `getOwnDruidOrder` lo usa per «an order other than your own» (Order Magic, Order Explorer) e per Advanced Elemental Spell. È la decisione 4, coerente con la dedizione («choice of order»).
- Order Explorer concede il talento dell'ordine anche all'archetipo (`druidGaps.ts`): stesso giro di prima, solo spostato fuori dal ramo di classe.

## F3: composizioni
- `isFocusCantrip` considera trucchetto solo ciò che ha il tratto `cantrip`. Lo usano sia la scheda (`splitFocusSpells`) sia la stampa (`printSpellPage`). Controesibizione, che non ha il tratto `cantrip`, finisce fra gli incantesimi di focalizzazione e viene potenziata al rango giusto.
- `SpellRow`: «Lancia» su un trucchetto di focalizzazione non spende il Punto e non si spegne a Riserva vuota. Con `isCantrip`, cioè `rank === 0`, `hasSlotAvailable` è vero. Il test dom ne prova quattro casi.

## Altri talenti (tabella del delegato), confrontati con le description JSON
| Talento | Testo | Codice | Esito |
|---|---|---|---|
| Heal Animal | «Increase the number of Focus Points… by 1»; Beastmaster: «Charisma… primal» | add, primeva | giusto |
| Wings of the Dragon | «a focus pool of 1… If you already have… increase… by 1»; Dragon Disciple: «trained in arcane spell DCs» | add, arcana; lo Stregone usa la propria fonte | giusto |
| Positive Luminance / Disciple of Shade / Unending Emptiness | «same tradition as your spell slots» / «same tradition as the spells you used to meet the prerequisites» | `followsClassCasting`, divina come riserva | giusto |
| Manifold Conduit | Rivethun Emissary: «divine… Wisdom» | divina, Saggezza | giusto |
| Dance of the Guiding Lights / Figure of the Burning Star | «primal… Charisma»; Figure: «expert in spell attack modifier and spell DC» | primeva, Carisma; esperto dalla `subfeatures` rank 2 (`getFeatSpellcastingRank` alza la statistica base) | giusto |
| Mana Detonation / Wildspell | «This spell is of your main casting tradition»; Spellsurge e Arcane Explosion sono incantesimi di focalizzazione | `followsClassCasting`, riserva arcana con Int; Spellsurge `grantsFocusPoint: true` | giusto |
| Crystal Ward Spells | «arcane… Your spellcasting ability is Intelligence» | arcana, Int | giusto |
| Rites of Liberation | «a focus pool of 2 Focus Points or expanding that pool» | due incantesimi, due punti, nessuna tradizione inventata | giusto (limite dichiarato) |
| Night's Glow / Night's Shine | Oatia Skysage: «occult… Intelligence» | scelta fra due, occulta, Int | giusto |
| Special Sentinel Technique | «arcane… Charisma» | scelta fra due, arcana, Carisma | giusto |

## Doppi, livelli, slug e `_id`
- `getClassFocusSpellIds` toglie dalle concessioni gli incantesimi che la classe (prima o seconda) ha già: domini del Chierico, ordine e Order Magic del Druido, stirpe e mistero. In `processDevotionSpells`, una copia data prima da un talento e ora dalla classe resta della classe. Sono provati Stregone draconico più Ali del Drago, Druido, Evocatore e Chierico.
- Lo stesso incantesimo da due talenti vale un punto: `adds` è un `Set` per `spellId`, quindi per esempio Zenith Star da Stellar Dancer e da Oatia Skysage conta una volta.
- `growing`: un iniziale `ifNone` dell'archetipo conta il suo punto quando lo stesso archetipo dà un secondo incantesimo (Basic Bloodline Spell più Advanced Bloodline). È la decisione 2, corretta per p. 298.
- Livelli: il ciclo nuovo salta `cf.level > level`, e anche la dedizione del Druido filtra per livello. `featLevelReaders` è aggiornato.
- Slug e `_id`: `loadedFeat` risolve entrambi; i conflux per `rawId` o slug; i talenti di tomba per `rawId` o `featId`. Due file di test provano entrambe le forme.
- Il merge con la base aveva un conflitto in `archetypeSpellFeats.ts` (marcatori nell'albero di confronto). Nella punta è risolto: i malefici della Strega passano da `witchHex` ad `archetype: 'witch'` e leggono la stessa fonte di prima.

## B1 (bassa): import senza spazio
`src/utils/spellSources.ts:30`: `hasQiSpells,hasWardenSpells`. Manca lo spazio dopo la virgola: è stato tolto da questa PR (nella base era `hasQiSpells, hasWardenSpells`).

## Fuori lista (da assegnare subito, come chiede la regola «funzioni mancanti: subito»)
- **F-a:** le voci `ifNone` più vecchie (Arcane School Spell, Basic Bloodline Spell, First Revelation, Hybrid Study Spell, Shadow Magic, Necrotic Bomber e le altre dell'elenco) contano il punto solo se non c'è altra Riserva. `growing` le corregge solo quando il secondo incantesimo viene dallo stesso archetipo con un `archetype`. Con un incantesimo da un'altra strada il personaggio ha 2 incantesimi e 1 Punto, contro p. 298: per esempio Basic Bloodline Spell più Wings of the Dragon (`add`, senza `archetype`), o Arcane School Spell più Heal Animal. Il delegato lo dichiara come follow-up. Va controllato talento per talento sul testo, perché alcuni dicono «expanding that pool».
- **F-b:** il «niente doppi» non copre un Campione o un Oracolo che ha lo stesso incantesimo di dominio da un talento proprio (Deity's Domain, Domain Acumen) e anche da un talento d'archetipo. Dichiarato «non verificato».
- Altri limiti dichiarati, senza effetto sui numeri attuali: Rites of Liberation senza tradizione; Widespread Fascination e Parallel Breakthrough non toccati.

## Comandi eseguiti
- `git fetch`; `git merge-tree --write-tree origin/lavoro/migliorie-6 origin/claude/fix-archetipi-scelte`; `git diff --stat` e `git diff` di `archetypeSpellFeats.ts`, `SpellRow.tsx`, `spellListData.ts`, `printSpellPage.ts`, `devotionSpellSources.ts`, `druidOrderSystem.ts`, `druidGaps.ts`, `sorcererBloodlineSpells.ts`, `recalcSpells.ts`, `spellSources.ts`, `archetypeSpellPicks.ts`.
- `git show` di `SpellRow.tsx` (righe 150-215), `spellSources.ts` (statistica base), `archetypeSpellFeats.ts` (voci `ifNone`, Perfect Ki).
- Lette le description e le `subfeatures` JSON dei talenti della tabella e delle loro dedizioni.
- Manuali: Player Core ~22876-22888 (p. 298), ~16923-16955 (Druido d'archetipo); War of Immortals ~6054, ~6150, ~6174-6183; Impossible Magic (già letto nella #679).
- Nessun test lanciato (solo lettura).

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT e 375 EN | IA1: «Lancia» su Inno Coraggioso, poi su Controesibizione | Inno: il Punto resta; Controesibizione: 0 Punti, pulsante spento; Inno ancora acceso |
| Stampa | IA1, pagina incantesimi | Controesibizione fra gli incantesimi di focalizzazione, al rango di metà livello |
| 1440 IT | IA2 al 5°, poi di nuovo al 10° | sotto i livelli dei talenti niente incantesimi né Punti; risalendo tornano a 3 |
| 1440 IT | Stregone draconico 12 con Dedizione del Discepolo del Drago + Wings of the Dragon e Greater Bloodline | Ali del Drago una volta sola, fonte della stirpe, Punti senza doppio |
| 375 IT | IA3 nel piano: «Bagliore Notturno», scegliere Stella dello Zenit, poi aggiungere Dance of the Guiding Lights | un solo Stella dello Zenit, un solo Punto in più |

## Delta 157463487..d90462aa5
Commit propri: 072da2dd4 (B1 e F-a) e df7dcb8aa (F-b), più i report fff4c977a e d90462aa5. Merge: 91213bed0 (#679) e 443df0db2 (base); per entrambi ho guardato con `git show --cc` come è stato risolto il conflitto in `archetypeSpellFeats.ts`.

**Verdetto del delta: approvata. 0 alte, 0 medie, 0 basse.**

### B1: risolto
`spellSources.ts:30`: ora `hasQiSpells, hasWardenSpells`.

### F-a: risolto
- Regola, Player Core p. 298 (~22886): «equal to the number of focus spells you know or 3, whichever is lower … counts only spells that require Focus Points».
- Le voci che insegnano un incantesimo di focalizzazione passano da `ifNone` (o `none`) ad `add`. Sono: Arcane School Spell, Red Mantis School Spell, Basic Bloodline Spell, First Revelation, Hybrid Study Spell, Shadow Magic, Necrotic Bomber, Spirit of the Beast, Mantis Form, Transcribe Moment, Magic Warrior Aspect/Transformation, Pin the Spears in the Lamb, Glimpse the Netherworld, Waking Dream, Shielding Formation, Vindicator's Judgment, Immortal Lightness, Achaekek's Grip, Chronomancer's Secrets, Primal Guardian, Wyldsinger, Seeker of Truths, Archdiabolic Usurpation, Holy Bloom, Holy Flower, e gli incantesimi imparati con Claim Cardinal Domains.
  - Il testo «if you don't already have one, you gain a focus pool» dice solo da dove nasce la Riserva. Il numero di punti lo fissa p. 298, che conta tutti gli incantesimi.
  - Psi Development resta `ifNone`: dà una Riserva senza un incantesimo nuovo, quindi è giusto.
- `growing` e `ruleOf` sono stati tolti: non servono più. Il conteggio resta un `Set` per `spellId`, quindi lo stesso incantesimo da due strade vale un punto. Il tetto di 3 resta in `calculateMaxFocusPoints`.
- Claim Cardinal Domains: contano gli avanzati imparati e l'iniziale del dominio attivo; gli iniziali dormienti no. Con il tetto di 3 il conto è giusto per la stessa regola.
- Controllato che nessuna delle voci diventate `add` sia contata anche da `DEVOTION_SPELL_SOURCES` (stesso `featName`): nessuna sovrapposizione. Gli incantesimi che la classe ha già vengono tolti da `getClassFocusSpellIds`, come prima.
- I test cambiati (`archetypeSpellFeats`, `archetypeSpellPicks`, `seguitiR2`) passano dalla vecchia regola («un punto solo se manca la Riserva») a quella di p. 298, con le attese motivate. Non sono stati riscritti solo per avere il verde.

### F-b: risolto
`CLASS_DOMAIN_FEATS` (Deity's Domain e Advanced Deity's Domain per il Campione, Domain Acumen e Domain Fluency per l'Oracolo): se il personaggio ha quella classe e un talento d'archetipo insegna lo stesso incantesimo, resta la voce della classe, con la sua tradizione e caratteristica. Un solo punto, grazie al `Set`. Scheda QA IA4.

### Merge
- 91213bed0: il filtro del Chierico della #679 (concessioni d'archetipo già fra i domini) è assorbito da `getClassFocusSpellIds`, che per la vista Chierico legge `getDomainSpells`, compresi i Domain Initiate concessi. Stesso effetto.
- 443df0db2: è stato tolto il ramo che portava ad `add` l'avanzato con `pool: 'none'` (Archdiabolic). Non serve più: ora è `add` per conto suo. I malefici della Strega restano `archetype: 'witch'`.

### Comandi del delta
- `git fetch`; `git log --first-parent 157463487..d90462aa5`; `git show` di 072da2dd4 e df7dcb8aa (codice e test cambiati); `git show --cc` dei due merge.
- Confronto dei nomi di `ARCHETYPE_SPELL_FEATS` con i `featName` di `devotionSpellSources.ts`.
- Manuale: Player Core ~22876-22888.
- Nessun test lanciato.

### Da ricontrollare nel browser (delta)
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT | Guerriero 12 con Dedizione dello Stregone (draconico), Basic Bloodline Spell e Dedizione del Discepolo del Drago con Wings of the Dragon | 2 incantesimi, 2 Punti |
| 375 EN | IA4 (Campione con Deity's Domain più lo stesso incantesimo da un archetipo) | un solo incantesimo, fonte del Campione, un Punto |
| 1440 IT | Guerriero con Psi Development e nessun altro incantesimo di focalizzazione | 1 Punto; aggiungendo un incantesimo di focalizzazione da un'altra strada, resta 1 Punto per quell'incantesimo, senza un secondo Punto da Psi Development |
