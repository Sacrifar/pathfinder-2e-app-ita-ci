# Lotto E2: RollTwice ed EphemeralEffect (2026-11-22)

## Revisione #149 (secondo giro)

1. **Perfect Finisher solo sulle armi da finalizzatore**: tolta la riscrittura generica in `situationalEffects.ts` (restava solo l'export di `rollTwiceSelectors`). La spunta ora nasce in `swashbucklerStrike.ts` (`getFinisherFailureModifiers`), solo dove `finisherStrikeKind` dà un valore (agile/accurata in mischia, arma da lancio con Flying Blade, con la condizione del primo incremento). Non c'è più nel pannello generale né nel gruppo Panache.
2. **Fuori guardia**: la forma non è più ignorata. Opportune Opening, Tumble Behind (Ladro), We Are One (`strikeActionTicks.ts`) e Dread Striker (`rogueManualTicks.ts`) sono coperte per nome del talento nel rilevatore. Le altre 6 (Surprise Attack, Solo Dancer, Voice of Authority, Eagle Knight Dedication, Callow May, Tumble Behind dello Spadaccino) sono ora spunte +2 al tiro per colpire con lo stesso schema, nello stesso gruppo di alternative (Impreparato non si cumula); testi verificati sulle descrizioni (iniziativa del primo round, Capriola). Ignorate con motivo restano 16 occorrenze (origine 11, copertura 5).
3. **`exclusiveWith`**: Perfect Finisher è alternativo a Retreating, Revitalizing e all'effetto di fallimento di Confident Finisher (non da livello 19, Eternal Confidence); simmetrico sulle altre tre.
4. **Rilevatore RollTwice**: oltre ai test di Perfect Finisher, `fortuneEffects.test.ts` scorre ogni effetto della libreria con una regola RollTwice e richiede una spunta o l'applicazione da sola (eccezione: Orchard's Endurance). Le 6 regole dei talenti sono provate una per una in `rollTwiceTicks.test.ts`.
5. Il test negativo ora è `twice(panache(swash('perfect-finisher')))` vuoto, con casi su spada lunga e arco.

Test: `strikeActionTicks.offGuard.test.ts` (nuovo, slug e `_id`, alternative). K16 dopo il giro: RollTwice 36 (1 non coperta, 1 ignorata), EphemeralEffect 30 (0 non coperte, 16 ignorate con motivo).

## Revisione #149 (terzo giro)

1. **Rilevatore RollTwice sui dati reali**: `rollTwiceTicks.test.ts` scorre i talenti con RollTwice dei dati (6; il test fallisce se ne compare uno nuovo) e richiede per ciascuno, con slug e con `_id`, una spunta `rollTwice: higher` dal pannello o dalla carta dell'arma. Per gli effetti della libreria vale la scansione di `fortuneEffects.test.ts`.
2. **Surprise Attack**: la spunta vale con la stessa condizione dell'iniziativa, ora la funzione esportata `hasSurpriseAttack` (`initiativeSkill.ts`): Ladro senza Avenger, talento dell'Assassino, Rogue Dedication. Un test per caso (più Avenger = nessuna spunta). I vecchi test delle tre spunte Impreparato usavano un Ladro: ora un Guerriero, perché il Ladro ha anche la spunta di Surprise Attack.
3. **Solo Dancer**: testo «Primo round di combattimento: contro una creatura che agisce dopo di te nell'iniziativa» (EN e IT), senza abilità.
4. **Bleeding Finisher** è tra i finalizzatori alternativi nei due sensi (solo dove la sua spunta esiste: arma perforante o tagliente).
5. Motivi di `situationalToggleCoverage.audit.test.ts` aggiornati (Perfect Finisher, Tumble Behind dello Spadaccino).
6. **Attacchi con incantesimo**: non semplice (le spunte del Colpo stanno sulla carta dell'arma), quindi lasciata scoperta la forma `ephemeral:bersaglio-fuori-guardia:spell-attack-roll`: 6 occorrenze non coperte (Callow May, Eagle Knight, Solo Dancer, Surprise Attack, Voice of Authority, Dread Striker). Il rilevatore ora usa lo slug del talento.
7. Nessuna riga inerte di Perfect Finisher in `collectSituationalEffects` (gruppi, tiri, da confermare, `staticRollTwice`): test.

K16 dopo il giro: RollTwice 36 (1 non coperta: iniziativa; 1 ignorata), EphemeralEffect 30 (6 non coperte, 16 ignorate con motivo).

## Esito (primo giro; vedi sopra per le correzioni)

Il K16 segnava come «mai gestiti» RollTwice (36 occorrenze) ed EphemeralEffect (30). Verifica sul codice: **RollTwice era già applicato dai tiri** (spunta «tira due volte» in `situationalEffects.ts`, `rollTwice.ts`, finestra dadi: effetti accesi, Ascended Celestial, Derring-Do, Discerning Gaze, Felicitous Riposte, Incredible Luck, Sure Strike, Wish for Luck…). Mancava il rilevatore e restava fuori un talento (Perfect Finisher). Il lotto:

- passa i due tipi da `unhandled` a `partial` con rilevatore;
- rende gestito Perfect Finisher;
- classifica tutte le forme di EphemeralEffect con un motivo scritto.

Misura K16 (locale, `ruleCoverage.audit.test.ts`): RollTwice 36 occorrenze → **35 coperte**, 1 non coperta (Laurel of the Empath, iniziativa), 1 ignorata con motivo (recupero, Orchard's Endurance); EphemeralEffect 30 → **26 ignorate con motivo**, 0 non coperte (2 in sorgenti dedicate, 2 in sorgenti non lette). Non coperte nei tipi parziali: 797 (contro 818 della misura precedente, il resto è lavoro dei lotti paralleli).

## RollTwice

- **Rilevatore** (`ruleCoverage.ts`): coperta se ogni selettore è un tiro che mostra un d20 raddoppiabile (`rollTwiceSelectors`, ora esportata: salvezze, abilità, Lore, Percezione, Colpi, attacchi di incantesimo e impulso, `all`/`check` sui tiri senza attacchi). Forma non coperta = `selector:<selettore>`.
- **Regola già in vigore** (non toccata): `rollTwice.ts` risolve fortuna e sfortuna come da Player Core, «Fortune and misfortune»: un solo effetto di fortuna e uno di sfortuna per tiro, due dello stesso segno contano una volta, fortuna + sfortuna si annullano. Effetti accesi di durata, senza condizioni sul tiro, si applicano da soli (`staticRollTwice`: Outcast's Curse, Sage's Curse, Albatross, Ill Omen critico); gli altri sono una spunta da armare, e quelli di un solo uso si spengono quando il tiro li consuma (`spentEffects.ts`).
- **Perfect Finisher** (nuovo): la regola legge il suboption `finisher:perfect` della propria RollOption, che la scheda non imposta mai (un finalizzatore è un'azione, non una scelta): non produceva nulla. Ora la regola è letta come «finalizzatore + effetto Panache»: spunta «tira due volte, migliore» sul tiro per colpire dei Colpi, nel gruppo Panache del pannello situazionale, senza condizione da confermare (armarla = il Colpo è il finalizzatore). Si applica lo stesso al talento salvato con slug e con `_id` Foundry. Modifica minima in `situationalEffects.ts`: riscrittura del predicato (`PERFECT_FINISHER_SLUGS`) e salto dei tre controlli sulle scelte del talento per la regola riscritta.
- **Non coperto**:
  - **Laurel of the Empath** (iniziativa con Percezione, fortuna): l'iniziativa ha un flusso proprio (`useInitiativeRoll`, `CombatColumn` confronta il d20 letto con il totale) che oggi non gestisce due d20; lasciata non coperta, decisione al coordinatore.
  - **Orchard's Endurance** (`pd-recovery-check`): ignorata con motivo (`ignoredForms`), come i tiri di recupero nei gradi di successo (L-K16-3).

## EphemeralEffect

Nessuna delle 26 occorrenze vale per un tiro del personaggio, perciò nessun modificatore opzionale; sono promemoria testuali (descrizione del talento) e forme ignorate con motivo in `ruleCoverage.json` (`ignoredForms`, una per forma; scelto al posto di `ignoredOccurrences`, che richiederebbe 26 voci e un elenco fisso nel test D7, con lo stesso effetto sul conteggio):

| Forma | Occorrenze | Perché è un promemoria |
|---|---:|---|
| `ephemeral:origine` (`affects: origin`) | 11 | l'effetto atterra su chi attacca o mette alla prova il personaggio: penalità al suo danno (Cringe), note sul suo tiro (Elegant Buckler, Flashy Dodge, Perfect Protection ×3, Bismuth Armor, Destined Victory), grado di successo contro il personaggio (Shield Your Eyes), Spirits' Interference, Defy Chains. Riguarda un tiro dell'avversario (GM) |
| ~~`ephemeral:bersaglio-fuori-guardia`~~ (superata dalla revisione: ora spunte +2, vedi sopra) | 10 | rende il bersaglio fuori guardia (Surprise Attack, Solo Dancer, Voice of Authority, Eagle Knight, Callow May, Tumble Behind ×2, Dread Striker, Opportune Opening, We Are One): il bonus sta sulla CA del bersaglio, che la scheda non conosce, e dipende da iniziativa, bersaglio o azione. Una spunta «+2» inventerebbe un bonus che la regola non dà |
| `ephemeral:bersaglio-copertura` | 5 | ignora o riduce la copertura del bersaglio (Hunter's Aim, Uncanny Bombs, Alchemist Goggles ×3): bonus alla CA del bersaglio |

Una forma nuova (altro `uuid` o altro `affects`) resta non coperta e rende visibile il buco al prossimo audit.

## File cambiati

- `src/utils/situationalEffects.ts`: `rollTwiceSelectors` esportata; Perfect Finisher (`PERFECT_FINISHER_SLUGS`, riscrittura del predicato, salto dei controlli sulla scelta).
- `src/audit/ruleCoverage.ts`, `src/audit/ruleCoverage.json`: rilevatori e classificazione `partial` per i due tipi.
- `src/audit/ruleCoverage.audit.test.ts`: test dei rilevatori (selettori letti/non letti; forme di EphemeralEffect e motivi scritti).
- `src/utils/rollTwiceTicks.test.ts`: Perfect Finisher (spunta con Panache, slug e `_id`, applicata contro non applicata, due fortune non si sommano, fortuna + sfortuna si annullano).
- `src/utils/situationalToggleCoverage.audit.test.ts`: solo il testo dell'eccezione `perfect-finisher|finisher`.
- `docs/report/copertura-regole.md`, questo report.

Il resto dei casi richiesti (migliore contro peggiore, fortuna non cumulata, slug e `_id`) era già coperto da `rollTwice.test.ts`, `rollTwiceTicks.test.ts` e `fortuneEffects.test.ts` (174 test sugli effetti della libreria).

## Comandi

- `npx vitest run src/utils/rollTwiceTicks.test.ts src/utils/rollTwice.test.ts src/utils/fortuneEffects.test.ts` (maxForks 2): 229 test verdi.
- `npx vitest run situationalNoChange / situationalEffects / situationalToggles (+ .orphans, .groups)`: 61 verdi; `situationalToggleCoverage.audit.test.ts`: 10 verdi.
- `npx vitest --run --config vitest.audit.config.ts src/audit/ruleCoverage.audit.test.ts`: 21 verdi, prima e dopo.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.

## Non verificato

- Suite completa, `test:isolated` e audit completo degli effetti: in CI/coordinatore (regola di lavoro).
- Nessuna prova nel browser.

## Da ricontrollare nel browser

1. Spadaccino con Perfect Finisher (liv. 14+): accendere Panache; nel pannello situazionale, gruppo Panache, deve comparire la riga «Perfect Finisher» (tira due volte, migliore). Sulla carta di un'arma, la spunta «tira due volte» sul tiro per colpire: armata, il tiro lancia 2d20 e tiene il migliore; non armata il tiro è normale; senza Panache nessuna spunta attiva.
2. Perfect Finisher armata insieme a una sfortuna (per esempio Discomfiting Whispers acceso): etichetta «fortuna e sfortuna si annullano», un solo d20.
3. Nessun doppione nel pannello situazionale: la riga di Perfect Finisher non compare due volte (gruppo Panache e tiri).
4. Laurel of the Empath: l'iniziativa con Percezione non offre ancora «tira due volte» (atteso).

## Decisioni richieste

- Laurel of the Empath (iniziativa): vale un lotto a parte sul flusso di `useInitiativeRoll`/`CombatColumn`, o la lasciamo non coperta?

Lezione nuova: nessuna.
