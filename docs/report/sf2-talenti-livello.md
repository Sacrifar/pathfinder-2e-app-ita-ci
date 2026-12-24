# sf2-talenti-livello: filtro di livello dei talenti di classe nei modali

Branch `lavoro/sf2-talenti-livello` (da `lavoro/seguiti-finali-2`).

## Esito
Un helper condiviso, [classFeatEntries.ts](../../src/utils/classFeatEntries.ts) (`getClassFeatEntries` / `getClassFeatIds`), applica a tutte le classi la regola del Comandante: voce contata solo se `entry.level ?? feat.level` <= livello del PG, talento col tratto di classe (quindi presente nei dati), doppione = stessa voce (chiave `feat.id | livello voce | slotType ?? source | planChoiceId`: slug + `_id` → una riga; prese ripetute a livelli/slot diversi → una riga ciascuna). Niente si cancella: scendere di livello nasconde, risalire restituisce.

## File cambiati
- Nuovo `src/utils/classFeatEntries.ts` (+ `classFeatEntries.test.ts`, 14 test).
- `getGunslingerFeats`/`Count` (gunslingerSimpleFeats.ts), `getInventorFeats` (inventorSimpleFeats.ts, esclude ancora gli slot generale/abilità), `getAllRogueFeats` (rogueSimpleFeats.ts), `getSummonerFeats`/`Count` (summonerSimpleFeats.ts), `getSwashbucklerFeats`/`Count` (swashbucklerSimpleFeats.ts): ora passano dall'helper; i contatori `...Count` usano l'elenco filtrato.
- `getCommanderFeats` (commanderSimpleFeats.ts) usa l'helper (`onlyClassSource: false`, stesso comportamento: i 20 test esistenti restano verdi); tolto l'import `getFeatById` non più usato.
- Duplicati morti rimossi (verificato con grep: nessun import; i modali importano le versioni `*SimpleFeats`): `getGunslingerFeats`/`getGunslingerFeatCount` in gunslingerWay.ts e `getSummonerFeats`/`getSummonerFeatCount` in summonerEidolon.ts (lasciato un commento che rimanda all'unica implementazione).

## Comportamento nuovo da sapere
- Un talento con `source: 'class'` che non ha il tratto di classe (o con id non risolvibile nei dati) non compare più nell'elenco/contatore del modale. Prima compariva.

## Prove
- `classFeatEntries.test.ts`: helper (slug+`_id` → 1 riga; due prese a livelli 2 e 4 → 2 righe, a L3 → 1 e `feats` intatto; voci sopra livello / senza tratto / slot escluso scartate; ripiego sul livello del talento). Per ognuna delle 5 classi (Gunslinger, Inventor, Rogue, Summoner, Swashbuckler): PG L5 con talento preso a L4 e uno a L6 → solo quello di L4 (contatore 1); a L6 entrambi (contatore 2); `feats` resta di 2 voci scendendo di livello.

## Comandi
- `npm install`.
- `npx vitest run src/utils/classFeatEntries.test.ts src/utils/commanderSimpleFeats.test.ts src/utils/rogueGrantedFeats.test.ts src/utils/swashbucklerFixes.test.ts src/utils/gunslingerPrecision.test.ts src/utils/summonerSpells.test.ts src/components/desktop/InventorInvestigatorModals.test.tsx` → 94/94 verdi.
- `npx tsc -b` → pulito; `npx eslint` sui file toccati → pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2` → VERDE (11 file, tsc 0 errori, eslint 0 problemi; controllo area saltato: senza `--allow`).

## Non verificato
- Suite completa non lanciata (compito del coordinatore); nessun test DOM dei modali Gunslinger/Rogue/Summoner/Swashbuckler (non esistono); nessuna prova nel browser.

## Da ricontrollare nel browser
- Per Pistolero, Inventore, Ladro, Evocatore, Spadaccino L5 con un talento di classe preso a L4 e uno a L6: scheda «Talenti» del modale mostra solo quello di L4 e il titolo/contatore coerente; a L6 entrambi; nomi localizzati IT/EN.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: nessuno (il candidato del report sf2-talenti-classe è ora coperto dall'helper unico).
