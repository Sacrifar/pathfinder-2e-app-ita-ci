# CD difensive (Tempra, Riflessi, Volontà, Percezione, Atletica, Inganno)

> **Sezione tolta per decisione utente 2026-11-22: le CD le vede il GM.** `DefenseDCs.tsx`, `defenseDCs.ts` (+ test), le chiavi `defenseDC.*` e il CSS `defense-dc*` sono stati rimossi; restano l'errata dei Golden Greaves, il filtro dei selettori `*-dc` fuori dal pannello situazionale e l'audit aggiornato. Nota: la vista GM (`gmSessionCharacter.ts`) calcola `10 + calculateSavingThrow`, quindi non include i bonus dei selettori `*-dc` (Golden Greaves ecc.): nessun doppio conteggio, ma anche nessun bonus. Il testo sotto è storico.

## Esito
La scheda mostra ora le «CD difensive» (10 + modificatore) nella tab Difesa, desktop e mobile. I bonus dei selettori `*-dc` (Golden Greaves, Mantis Plate, Root Boots, Anti-Dragon Barding…) entrano nel numero o diventano spunte per l'azione in gioco. Nessun CSS toccato (riuso di `optional-ticks`/`optional-tick`), quindi niente «Misure CSS».

## 1. Inventario (sola lettura, categorie del loader + custom-items)
Script nello scratchpad (non nel repo). Totale 83 regole `FlatModifier` su selettori `*-dc` «di difesa»:

| Selettore | Regole | Con predicato (condizionali) | Senza predicato |
|---|---|---|---|
| `reflex-dc` | 33 | 33 | 0 |
| `fortitude-dc` | 22 | 22 | 0 |
| `perception-dc` | 16 | 12 | 4 (Banner of the Restful, Covenant Tea, Ebon Fulcrum Lens, Observant Halfling) |
| `will-dc` | 6 | 6 | 0 |
| `deception-dc` | 4 | 4 | 0 |
| `athletics-dc` | 2 | 0 | 2 (Mantis Plate, Ebon Fulcrum Lens) |

Per categoria: equipment 19, equipment-effects 20, feats 22, feat-effects 13, heritages 6, class-features 2, campaign-effects 1.
Differenza con le «68 occorrenze» di `copertura-regole.md`: il conteggio precedente escludeva `perception-dc`/`deception-dc`/`will-dc` in parte e contava un'altra base (senza custom-items, senza heritages); qui sono tutte le regole nelle categorie caricate. Fuori ambito (CD dei tuoi effetti, non difese): `inline-dc`, `spell-attack-dc`, `saving-throw-dc`, `skill-dc`, `*-inline-dc`, `spell-dc`, `class-dc`.

Predicati tipici: `action:disarm/trip/grapple/shove/reposition`, `forced-movement`, `inflicts:prone`, `action:lie` (Percezione), `action:demoralize` (Volontà), `action:sense-motive` (Inganno), più interruttori di oggetto (`golden-greaves`, `root-boots-grip-ground`).

## 2. Regole verificate (Player Core 2 e description dei JSON)
- «CD di X» = 10 + modificatore di X (Tempra/Riflessi/Volontà/Percezione); le manovre di Atletica si confrontano con la CD di Tempra (Afferrare, Spingere, Riposizionare) o di Riflessi (Sgambettare, Disarmare); Mentire/Fintare con la CD di Percezione (o Volontà), Scoraggiare/Fare un'impressione con la Volontà.
- «CD di Atletica» (Mantis Plate, +2 oggetto; reti: «CD di Atletica per Forzare/Sfuggire») = 10 + Atletica, è la CD di Fuga dalla tua presa: non è una difesa da manovra, ma è una CD vera della scheda; si mostra solo quando una regola la tocca.
- Golden Greaves: +1 oggetto alla CD di Tempra contro il movimento forzato e a quella di Riflessi contro gli effetti che atterrano; il JSON ha un interruttore (`golden-greaves`) che vale «sempre».

## 3. Soluzione
- **Selettori** (`recalcModifiers.ts`): `fortitude-dc`, `reflex-dc`, `will-dc`, `perception-dc`, `athletics-dc`, `deception-dc` mappati su selettori propri (mai su `fortitude`/`skill-*`: i bonus non finiscono nei tiri). Il ricalcolo (equipaggiamento, talenti, effetti) li trasforma da solo in buff sempre attivi quando non c'è predicato o l'interruttore è acceso, e in modificatori opzionali per un tiro (`needsRoll`) quando dipendono dall'azione. `BonusSelector` esteso.
- **Calcolo** (`utils/defenseDCs.ts`): `getDefenseDCs` / `defenseDCValue` = 10 + (TS già calcolato, Percezione, abilità) + bonus sempre attivi con cumulo per tipo (`combineSelectedBuffs`: un solo bonus oggetto, il migliore). Non è un campo salvato: i TS stessi sono composti al momento della visualizzazione, i buff `*-dc` sono già prodotti dal ricalcolo, quindi non serve un secondo stato (scelta dichiarata rispetto alla richiesta di «step nel ricalcolatore»).
- **UI** (`components/common/DefenseDCs.tsx`): riga «CD difensive» in Difesa desktop (`DefensePanel`) e mobile (`MobileCharacterSheet`). Tempra/Riflessi/Volontà/Percezione sempre; Atletica/Inganno solo se una regola le tocca. Le spunte opzionali («+4 Oggetto – Radici… (solo se: Spingere)») cambiano solo il numero mostrato (stato UI, non salvato).
- Nel pannello situazionale non è stata aggiunta nessuna riga (decisione utente 2026-11-13): l'interruttore di Golden Greaves e le sue voci descrittive c'erano già.
- Testi IT/EN: chiavi `defenseDC.*` in `en.ts`/`it.ts`.

## 4. Test
`src/utils/defenseDCs.test.ts` (8): selettori propri; CD = 10 + TS; Golden Greaves con interruttore spento/acceso (+1 a Tempra e Riflessi, non a Volontà, TS invariati); Mantis Plate +2 sempre (Atletica visibile); Root Boots +4 solo come spunta (non nel numero base); Golden Greaves +1 con Root Boots +4 armati = +4, non +5; bonus di tipo diverso si sommano. Mirati verdi anche: audit/ruleCoverage, situationalNoChange/Unresolved/orphans, archetypeLabels, equipmentRules. `tsc -b` pulito.

## 5. Browser (dev server dal worktree, porta 5295, servito codice nuovo)
- 1440: tab Difesa con «CD difensive: Tempra 27, Riflessi 25, Volontà 24, Percezione 26» per un Guerriero L10 con Golden Greaves acceso (Tempra 10+16+1, Riflessi 10+14+1).
- 375: stessa riga sotto i tre TS, senza scroll orizzontale.
- Server fermato (PID 35140).

## Correzioni dalla revisione di PR #125
1. **Cumulo unico (alta).** `withDefenseDCBonuses` sposta i buff `*-dc` (e le spunte armate) sul selettore della statistica (`fortitude`, `perception`, `skill-athletics`…) e la CD è 10 + la statistica calcolata UNA volta: runa di resilienza, ABP, bonus di oggetto/stato/circostanza già nel TS competono per tipo con il bonus `*-dc`. Test con numeri esatti: resilienza +1 e Golden Greaves → nessun +1 in più; resilienza +2 e Root Boots +4 armati → +4 d'oggetto in tutto (CD = base senza runa + 4), non +6.
2. **Pannello situazionale (media).** `listOptionalRollModifiers` scarta i modificatori i cui selettori sono tutti `*-dc` (`listAllOptionalRollModifiers` interno, `getDefenseDCModifiers` per la tab Difesa). Test: nessun selettore `*-dc` nella lista del pannello. Restano le voci descrittive dei gruppi di effetti già presenti prima (es. «+4 Oggetto – CD di Tempra» sotto l'interruttore Radici): non sono spunte e non cambiano numeri.
3. **Golden Greaves (media).** Errata di regola in `fixKnownRuleTypos` (`errataSystem.ts`): tolto l'interruttore manuale `golden-greaves` di Foundry e il ramo `golden-greaves` dai predicati; restano `forced-movement` (Tempra) e `inflicts:prone` (Riflessi) → spunte della riga, mai nel numero base. L'interruttore sparisce anche dal pannello situazionale.
4. **Bassa.** Mantis Plate: numero esatto (`dc(plain).value + 2`).
5. **Bassa.** CSS minimo in `situational-effects.css` (stesso file di `.optional-tick`, già importato dal componente) e, per evitare il doppione su mobile (la tab Difesa mobile include anche il `DefensePanel` condiviso), una regola in `mobile-character-sheet.css` che lo nasconde lì.
6. **Bassa.** La composizione è un helper puro (`withDefenseDCBonuses`) in `defenseDCs.ts`, chiamato dalla vista: non è nel ricalcolatore perché i TS stessi (`calculateSavingThrow`, `getPerceptionMod`) sono composti al momento della visualizzazione e le spunte armate sono stato UI.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `situational-effects.css` (stile della riga e delle spunte `.optional-tick`, caricato dal componente) e in `mobile-character-sheet.css` dentro `@media (max-width: 767px)` (nasconde il doppione nel `DefensePanel` condiviso).
- Elementi toccati: `.defense-dcs`, `.defense-dc`, `.defense-dc-value` (tab Difesa); `.mobile-sheet-content .defense-panel .defense-dcs`.
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.defense-dcs` (sezione) | non esisteva | 892×217 | non esisteva | 343×(4 righe 125+81+33+33) |
| `.defense-dc` righe (Tempra, Riflessi, Volontà, Percezione) | non esistevano | 892×73, 892×54, 892×33, 892×33 | non esistevano | 343×125, 343×81, 343×33, 343×33 |
| `.optional-tick` nella riga | — | in linea | — | 343×44 (target touch) |
Nessun overflow orizzontale a 1440 e 375 (personaggio con Golden Greaves + Root Boots acceso); a 375 una sola riga CD visibile (l'altra nascosta).

## Da ricontrollare nel browser
- Aspetto: la riga usa solo stili esistenti (titolo h4 e righe senza griglia): se si vuole una resa più curata serve CSS (nuovo lavoro con «Misure CSS»).
- Una spunta opzionale reale (es. Root Boots, Anti-Dragon Barding con atomi `action:*`) provata solo in test, non a mano nel browser; Mantis Plate equipaggiata come armatura non ricontrollata a video (il test unitario sì).
- Il bestiario/GM non usa questa riga.
