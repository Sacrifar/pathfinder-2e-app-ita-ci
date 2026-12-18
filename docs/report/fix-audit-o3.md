# Audit rossi sullo stato integrato (migliorie-6 + #435): prerequisiti, inventario testoIt, lint

## Esito
Tre punti. Branch `claude/riserva-r1-o3-7ff39f` = `origin/lavoro/migliorie-6` + unione di `origin/claude/bacchette-o3-558965` (#435). PR in bozza verso `lavoro/migliorie-6`; **contiene la #435**.

## File e comportamento
1. **Ratchet dei prerequisiti** (`src/audit/prerequisites.baseline.json`): aggiunte 4 stringhe, scelta «baseline» e non «insegnarle al parser». Motivo: **avviso voluto, #432**. Dopo la #432 un privilegio di classe vale solo se compare come parola intera e il testo non chiede altro; le 4 stringhe arrivano apposta al caso predefinito (avviso non bloccante, decisione utente 2026-11-08):
   - «bloodrager» e «courageous anthem»: contengono «rage» per caso (sottostringa), non sono un prerequisito di classe; «courageous anthem» è un incantesimo di composizione, ma il parser non ha un controllo «incantesimo posseduto» per le composizioni e inventarlo qui è fuori ambito.
   - «sneak attack 2d6» e «an instinct that allows you to change your additional damage from rage…»: chiedono un controllo sui dadi del Colpo Furtivo e sull'istinto del Barbaro, che non esistono. Insegnarglieli = nuova funzione, non un ritocco.
   Il file JSON non ha un campo per il motivo: sta qui. Il diff della baseline è solo +4 righe.
2. **Inventario testoIt** (`src/audit/testoItComponenti.ts`): i 2 componenti non raggiunti erano `StaffSection` e `TrickButtons` (nuovi della #435; verificato con `AUDIT_FULL=1`: `audit-out/testoIt.json` li elencava in `nonMontati`). Non erano `MagicalItemsPanel` (già in `NON_MONTATI` come codice morto). Montati con due voci: `StaffSection` sulla scheda `Q21-` (Mago con il Bastone del Fuoco), `TrickButtons` sulla scheda `Q23-` (Mago con «Ingannare Oggetto Magico»), con proprietà finte (nessun servizio). `testoIt.known.ts` non toccato.
3. **Lint 63 → 62**: lo `style={{ gridColumn: '8 / span 3' }}` non è contato dal lint (nessuna regola sugli stili in linea in `eslint.config`), ma l'ho tolto comunque come chiesto: classe `.spell-row-cast-tail` in `src/styles/desktop.css`, usata in `StaffSection.tsx` e nei 3 punti identici di `InnateSpellsTab.tsx` (righe 143, 196, 343). Resta in linea solo `gridColumn: '2 / span 9'` (riga 80, valore diverso). **L'avviso che portava a 63 era un altro:** `src/utils/__fixtures__/qaFixturesO3S2.ts` riga 408, parametro `ch` inutilizzato nella funzione `st` (fix Esemplare 6ac004ecd, già in migliorie-6, non della #435): rinominato `_ch`. `npm run lint`: 62 avvisi, 0 errori.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/desktop.css` subito dopo `.spell-row-cast`, perché è il file della regola base (`.spell-row-cast { display:flex… }`, riga ~5091); nessun'altra regola (né `summon-picker.css`, né il CSS mobile) imposta `grid-column` su quella cella, quindi la classe a due selettori (`.spell-row-cast.spell-row-cast-tail`) non ha avversari e non serve `!important`.
- Elementi toccati: `.spell-row-cast` nelle righe di bastoni (`StaffSection`) e nelle righe delle intestazioni/bacchette/pergamene di `InnateSpellsTab` (scheda Incantesimi, tab «Oggetti»).
- **Non misurato: nessun browser.** Il calcolo vale per costruzione: stessa dichiarazione, `grid-column: 8 / span 3`, spostata da stile in linea a classe; lo stile in linea batteva qualsiasi regola, la classe a due selettori batte la base `.spell-row-cast` (nessuna dichiarazione di `grid-column` altrove, verificato con grep su `src/styles`), quindi la posizione nella griglia a 10 colonne (colonne 8-10) non cambia.
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.spell-row-cast` (righe bastoni, bacchette, pergamene) | non misurato: nessun browser (atteso invariato) | non misurato (atteso = prima) | non misurato (atteso invariato) | non misurato (atteso = prima) |

## Comandi eseguiti (con risultato)
- `npx vitest run --config vitest.audit.config.ts src/audit/prerequisites.audit.test.ts --poolOptions.forks.maxForks=2`: 7 test verdi (dopo `AUDIT_UPDATE_BASELINE=1`).
- test:guardie: esito verde (main 63 file/4265 test, audit 12 file/160, isolati 1 file/2).
- `npm run lint`: 62 avvisi, 0 errori (era 63). `npx tsc -b`: pulito.
- `AUDIT_FULL=1 npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts` (maxForks=2, ~12 min): **verde** (1 file). La prima corsa dopo il montaggio era rossa per un solo difetto: nel registro dei tiri compariva «Ingannare un Oggetto Magico: Fireball», perché la mia voce finta passava il nome inglese; il componente vero passa `getName(spell)` (localizzato), quindi era un difetto del dato finto, corretto in «Palla di Fuoco». Nessun testo inglese reale, `testoIt.known.ts` e `testoIt.eccezioni.ts` non toccati.

## Checklist
1 n.a. (audit, non fix di regola). 2 n.a. 3 n.a. 4-7 n.a. 8 sì (una classe, nessuna UI nuova). 9 n.a. 10 sì. 11 n.a. 12 n.a. 13 sì (le 4 stringhe elencate sopra). 14 sì (i due file di audit). 15 sì (lettore unico `checkPrerequisites`). 16 n.a.

## Test visti rossi prima del fix
- `prerequisites.audit.test.ts` › «ratchet: stringhe non riconosciute dal parser»: 4 stringhe nuove (elenco sopra).
- `testoIt.audit.test.ts` › «inventario: ogni componente è montato…»: `StaffSection.tsx` e `TrickButtons.tsx` senza motivo.
- `npm run lint`: 63 avvisi contro il tetto 62.

## Da ricontrollare nel browser
Scheda Incantesimi, a 1440 e a 375, con `Q21-mago-bastone-del-fuoco-L5.json` (id `qa000…` vedi `scripts/qa/fixtures`): nella riga di un incantesimo del bastone il tasto «Lancia» sta a destra, nelle colonne 8-10 come prima (stessa posizione di una riga di bacchetta con `BP1-mago-bacchette-lista-L5.json`). Atteso: nessuno spostamento rispetto a prima del cambio.

## Non verificato
Nessun browser (posizione della cella «Lancia» solo per costruzione). Suite completa, isolati e build non lanciati: spettano alla CI/coordinatore.

## Nomi italiani nuovi («inglese → proposta»)
Nessuno: `StaffSection` e `TrickButtons` usano chiavi già presenti in `it.ts` (`staff.*`, `itemSpell.*`).
