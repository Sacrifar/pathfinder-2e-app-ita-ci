# SF2 basse L-e: «senza tipo» accanto alle cure nel display dei dadi

## Esito
Fatto. Branch `lavoro/sf2-basse-le` (da `lavoro/sf2-basse-j2` + merge di `lavoro/seguiti-finali-2` per `stripHealingUntyped`). Hash del commit: vedi messaggio al coordinatore.

## File e comportamento
- Nuovo `src/components/common/GlobalDiceDisplay.spellTitle.ts`: `spellRollTitleFormula(spellData, formula, language, isHealingFormula = false)`. Localizza la formula e, per una cura, toglie «senza tipo» / «untyped» con `stripHealingUntyped`. `SpellRollData` non porta tratti né `healingOnly`: la cura si riconosce dal dato (`getSpellById(spellData.spellId)`); il pulsante «Cura» (ramo `healing`) la dichiara da sé (4° argomento `true`). Incantesimo non trovato → testo localizzato invariato.
- `GlobalDiceDisplay.tsx`: i tre titoli dei pulsanti incantesimo (Danni, Critico, Cura) passano dall'helper. Esempio reale: Soothe (`1d10+4 untyped`) mostrava «Danni: 1d10+4 senza tipo», ora «Danni: 1d10+4»; un incantesimo di danno (Fireball «6d6 fuoco», Harm «1d8 vuoto», o un danno untyped di un incantesimo di danno) mantiene il tipo.
- Le altre due chiamate a `localizeSpellDamage` (righe ~514 e ~706) restano: riguardano le armi (`weaponData`: note di danno tipizzato extra e tipo di danno dell'arma), dove «senza tipo» non è una cura. Un test ad albero lo fissa (nessuna chiamata rimasta cita `spellData`).
- I test AST di J2 (`manualRoll`, `reopen`, `typedDice`) restano verdi senza modifiche.
- Il tiro in sé non cambia: la formula tirata mantiene la coda col tipo (`armed.formula + tail`), si cambia solo il testo del titolo.

## Punto 2 (aggiunta, dalla revisione di J2): `GlobalDiceDisplay.manualRoll.test.ts` non salta più i valori di `k` non letterali
- Prima: il test «ogni chiave `k` … esiste in en.ts e in it.ts» ignorava in silenzio i `k` non letterali (template con `${…}`, ternarie, chiamate) e gli inizializzatori di `attackKey` non risolti.
- Ora: `resolveLiterals` risolve letterali, template senza sostituzioni, parentesi/`as`/`!`, ternarie (entrambi i rami) e variabili con una sola dichiarazione e inizializzatore risolvibile. Tutto il resto, e `{ k }` in forma abbreviata, finisce in `unresolved` con riga e testo, e il test asserisce `unresolved` vuota con messaggio che elenca le righe.
- Mutazione: `{ k: \`weapons.${'attack'}\` }` in `GlobalDiceDisplay.tsx` (riga 498) → ROSSO («riga 498: k: `weapons.${'attack'}`»); ripristino → 24 test verdi (diff del componente vuoto per questa mutazione).
- Sul codice attuale la lista dei non risolti è vuota: nessun `k` dinamico oggi presente.

## Comandi eseguiti (con risultato)
- Prova rossa prima del fix: `npx vitest run src/components/common/GlobalDiceDisplay.spellTitle.test.ts` → 3 rossi (collegamento nel componente), 5 verdi (helper).
- Mutazione (filtro tolto dall'helper: `return localized` subito) → 3 rossi (Soothe, tutte le cure pure del dato, ramo cura). Ripristinato.
- `npx vitest run src/components/common/GlobalDiceDisplay src/utils/spellHealingLabel.test.ts` → 5 file, 30 test verdi.
- `npx tsc -b` → pulito.
- `npx eslint` sui 3 file → 0 errori (3 warning `react-refresh` già presenti in `GlobalDiceDisplay.tsx`, righe non toccate).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow ...` → vedi sotto.

## Da ricontrollare nel browser
- Scheda → incantesimi → Soothe (o Heal Animal): aprire il tiro e fermare il mouse sul pulsante «Danni» → il titolo mostra «Danni: 1d10+4» senza «senza tipo»; Fireball mostra ancora «6d6 fuoco». (Layout invariato: solo testo del `title`.)

## Non verificato
- Nessun browser aperto (come da brief): il tooltip `title` è provato solo sulla funzione e sul collegamento ad albero, non a schermo.

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna lezione nuova.
- Candidato strumento: `localizeSpellDamage` chiamata direttamente sui campi di un incantesimo in più componenti (SpellsPanel, SpellRow, GlobalDiceDisplay, Browse, stampa) → un test AST/grep di repo che fallisca se `localizeSpellDamage(` è usata su un dato di incantesimo senza passare da un helper che filtra le cure (stesso schema già visto in 3 punti: B-basse G, L-e).
