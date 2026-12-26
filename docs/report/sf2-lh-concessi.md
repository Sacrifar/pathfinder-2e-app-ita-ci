# SF2 L-h: test generico sul livello dei talenti concessi

## Esito
Fatto. Nuovo test `src/utils/grantedFeatLevels.audit.test.ts` (118 test verdi, ~40 s), branch `lavoro/sf2-lh-concessi` (base `lavoro/seguiti-finali-2` a `449d1f529`). Nessun codice di produzione toccato. **1 bug nuovo trovato** (Predictive Purchase del Ladro), marcato con `it.fails` e non corretto (vedi sotto). Mutazione provata: rossa, poi ripristino verde.

## File e comportamento
Per ogni meccanismo che aggiunge a `character.feats[]` voci con `grantedBy`, il test costruisce un personaggio con la sorgente presa al livello N, ricalcola con `recalculateCharacter` e controlla:
- **(a)** la voce concessa ha il livello previsto dalla regola (`level(src)`), sia con il personaggio a N sia a 20 (mai 1 fisso se N > 1);
- **(b)** a N−1 non è attiva (assente o con livello > livello del personaggio, e non entra in `getActiveRules`); a N sì, con una sola voce (e regole attive se il talento ne ha);
- **(c)** riconciliazione: (c1) per i meccanismi che avevano salvato il livello a 1 (B599: `staleSaves`) una voce vecchia a livello 1 si riallinea e non si duplica; (c2) la sorgente cambia livello (per ogni coppia di livelli possibili) con le voci già concesse in lista: livello nuovo, nessun doppione, e sotto il nuovo livello non è attiva.

La tabella `CASES` dichiara per ogni caso meccanismo, sorgente, livelli possibili, personaggio e talento atteso. Flag: `staleSaves` (provare i vecchi salvataggi a 1), `fixedSource` (la sorgente non cambia livello a voce già creata), `knownBug` (it.fails per controllo (a)/(b)/(c)).

### Casi coperti (38 casi in tabella + 1 percorso generico del dataset)
| Meccanismo | Caso | Livello atteso |
|---|---|---|
| ensureBackgroundSkillFeat | Martial Disciple → Cat Fall | 1 |
| ensureOracleMysteryFeat | Oracolo: talento del mistero | 1 |
| ensureFuryBonusFeat | Barbaro Furia: Sudden Charge | 1 |
| ensureImprovedFamiliarFeat | Mago, tesi Improved Familiar: Familiar | 1 |
| ensureEldritchTricksterDedication | Ladro Eldritch Trickster: Dedica del Mago | 1 |
| ensureSpecializationGrantedFeats | Investigatore Esoterica: talenti di 1° | 1 |
| ensureCloisteredDomainInitiate, ensureWarpriestFeats | Chierico Cloistered (Domain Initiate), Warpriest (Shield Block) | 1 |
| ensureExemplarShieldBlock, ensureCommanderShieldBlock, ensureDruidGrants, ensureRunesmithGrantedFeats | Shield Block del privilegio di classe | 1 |
| ensureRunesmithGrantedFeats | Runic Crafter → Magical Crafting | 2 |
| ensureWarpriestFeats | Credo di Battaglia → Reactive Strike | 9 |
| syncTemporaryFeats | Combat Flexibility / Improved / Ultimate (slot 1-2-3) | 9 / 15 / 20 |
| ensureThaumaturgeShieldBlock | Shield Block dall'implemento Scudo | 1 / 5 / 15 (+ stale, riordino) |
| migrateFeatPlanChoices (cineticista) | talento di abilità del junction | livello del junction 5/9/13 |
| ensureExemplarLeapFeats | Leap the Falls → Powerful Leap + Quick Jump | livello della sorgente 2/4/6 (+ stale, spostamento) |
| ensureDruidGrants | Order Explorer → talento dell'ordine | livello della sorgente 2/4/6 (+ stale, spostamento) |
| ensureCommanderShieldBlock | Deceptive Tactics → Lengthy Diversion; Officer's Medical Training → Battle Medicine | livello della sorgente (+ stale, spostamento) |
| applyGrantedFeats (applyFeatSelection) | Eagle Knight Dedication → Additional Lore | livello della sorgente 2/4 |
| ensureClassArchetypeDedication | le 9 Dedizioni di classe archetipo selezionabili (Avenger, Battle Creed, Bloodrager, Light Mortar Innovation, Palatine Detective, Seneschal, Vindicator, Warrior of Legend, Way of the Spellshot) | `grantedAtLevel` (2) |
| percorso generico del dataset | 94 talenti con concessione fissa di talenti, presi a livello proprio e +4, via `applyFeatSelection`: ogni figlio `bonus` ha il livello della voce sorgente | livello della sorgente |

Tutti i punti già corretti in fase (backgroundSkillFeat, oracleMysteryFeat, barbarianFuryFeat, wizardThesisTools, druid, commander, kineticist, classArchetypeDedication/Vindicator, Combat Flexibility, Additional Lore, Leap the Falls e Shield Block del taumaturgo) sono nella tabella. `featurePlanChoices` (Experimental Spellshaping, `wizard-exp-feat`) è UI/plan e non ricalcolo: vedi «Non coperti».

### Non coperti (stampati dal test, `UNCOVERED` / `PARTIAL`)
- `ensureOriginGrantedFeats`: talenti di retaggio/background, livello 1 per costruzione; coperto da `originGrants.test.ts`.
- `syncGrantedItems`: concede oggetti d'inventario, non talenti.
- Rami parziali: Deadly Simplicity (Warpriest/Credo/Vindicator, richiede una divinità con arma favorita semplice, livello fisso 1); talenti figli senza scelta delle Dedizioni di classe archetipo (Seneschal → Witch's Charge); `syncTemporaryFeats` solo con talenti di combattente di livello basso.
- `featurePlanChoices.ts:193-197` (Experimental Spellshaping, livello 1 fisso) e `kineticistPlanChoices.setThreshold`/`applyKineticistJunctionSelection` sono scritture dal piano/UI, non da ricalcolo: il livello del junction è coperto solo dal ramo di migrazione (via ricalcolo).
- Un `ensure*`/`sync*` **nuovo** che usa `grantedBy` e non è né in `CASES` né in `UNCOVERED` rende rosso l'ultimo blocco del test (scansione dei sorgenti di `src/utils/*.ts` con `import.meta.glob('?raw')`): va classificato.

## Bug nuovi (non corretti, `it.fails`)
**Ladro, Predictive Purchase** (`src/utils/rogueGrantedFeats.ts:16-35`, `ensureRogueGrantedFeats`): la concessione di Prescient Planner e Prescient Consumable
1. salva le voci con il livello fisso del talento concesso (3 e 7), non con quello di Predictive Purchase (8+): (a);
2. non guarda il livello della voce sorgente: `hasPurchase` ignora `level`. Scenario: Ladro di livello 7 con Predictive Purchase pianificato nello slot di livello 8 → Prescient Planner (livello 3) e Prescient Consumable (livello 7) risultano **attivi** a livello 7 mentre la sorgente è inattiva: (b);
3. spostando Predictive Purchase da 8 a 10 le voci concesse non si riallineano (restano 3/7) e il salvataggio con voci a livello 1 non si riconcilia: (c).
Fix atteso: `hasPurchase` solo se l'entry di Predictive Purchase ha `level <= level del personaggio` (o equivalente) e salvare `level = livello della voce sorgente` (come Order Explorer e Deceptive Tactics, B599); con il fix i tre `it.fails` diventano rossi e il marcatore `knownBug` va tolto dal caso.
Frase della description: «You gain Prescient Planner and Prescient Consumable» (Predictive Purchase, talento di Ladro di 8° livello).

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/grantedFeatLevels.audit.test.ts`: 118 verdi.
- Mutazione (rimessi `level` fisso in 5 moduli, 35 test rossi: `backgroundSkillFeat.ts` level 2 invece di 1 (a, b), `thaumaturgeImplement.ts` grantLevel 1, `exemplarImmanence.ts` grantLevel 2, `druidGaps.ts` Order Explorer level 1, `commanderSimpleFeats.ts` grantLevel 1); poi `git checkout --` dei 5 file, stato pulito, 118 verdi. Con `GRANTED_AUDIT_SHOW_BUGS=1` i casi `knownBug` girano come test normali e falliscono per il motivo dichiarato (3 / 7 invece di 8, attivi a 7, voce vecchia non riconciliata).
- `npx tsc -b`: pulito. `npx eslint src/utils/grantedFeatLevels.audit.test.ts`: pulito.
- `npm run check:delegato`: vedi sotto.

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Niente (solo test).

## Non verificato
- Suite completa (compete al coordinatore). Il test impiega ~40 s perché ricalcola ~50 personaggi per caso; non serve `--shuffle`: ogni caso è autonomo e senza stato condiviso (cache del caricamento traduzioni in `beforeAll`).
- La parte «sorgente cambia livello» (c2) simula il caso con le voci già concesse lasciate nella lista; è un percorso non sempre raggiungibile dall'interfaccia (i talenti presi da slot passano da `applyFeatSelection`, che sostituisce le voci concesse): per Additional Lore e cineticista è stato escluso con `fixedSource`.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — Il comando `*/` dentro un commento `/** ... */` (es. «ensure*/sync*») chiude il blocco e rompe esbuild («Unexpected "..."»): scrivere «ensureX/syncX» nei JSDoc.
- Candidato strumento: stesso schema per `getOwnedImbueFeats` in `exemplarSpark.ts:60-69` (segnalato da H1): usa il livello della definizione e non quello della voce salvata; lo vedrebbe lo stesso audit esteso a «effetto attivo» e non solo «voce presente» (richiederebbe di estendere (b) con un controllo sugli effetti derivati, non solo sulle voci).
