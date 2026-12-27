# Stampa L3a: rotta di stampa + pagina 1

Branch `claude/stampa-L3a-rotta` (base `origin/lavoro/effetti-stampa-forme` 3e294b7ca; il nome `claude/stampa-L3a` era già occupato da un branch vecchio del worktree `buff3-u2`). Nessun push. Commit: 93393d9b7 (dati P1), 9326759f7 (rotta, componente, CSS, menu, i18n, test), 3ad4e93b1 (`print-pdf.mjs` modalità route, ritocchi CSS) + il commit con report e lezioni.

## Esito
Fatto, con una differenza dal brief (vedi «Decisioni»): `/sheet/:id/print` mostra la pagina 1 A4; il Menu «Stampa / Salva come PDF» apre la rotta in una scheda nuova e lancia `window.print()` da sola (`?print=1`). PDF della rotta sui 4 PG di default: 1 pagina A4 ciascuno, 0 vuote, angoli bianchi, nessun contenuto tagliato, testo atteso presente (4/4 ok).

## File
- `src/utils/printSheet.ts` (nuovo): `buildPrintPage1(character, language)`, `getSheetContext`, `getPrintRoutePath`, traduttore puro, `localizedName`. Nessuna formula nuova: CA = `getAC`, salvezze = `calculateSavingThrow`, Percezione = `getPerceptionMod`, abilità = `calculateSkills`, Strikes = `getStrikeRows` (L2a), CD di classe = `getClassDC`. Scomposizione (Car · Comp · Ogg): caratteristica e competenza dalle stesse funzioni, «oggetto/altro» = resto (totale − car − comp), quindi la somma torna sempre.
- `src/components/print/PrintSheet.tsx` (nuovo, default export, lazy): carica il PG da `getCharacter(id)` + `prepareStoredCharacter` (senza salvare), `document.title` = nome (nome del file PDF), `?print=1` → `window.print()` dopo font e un breve ritardo.
- `src/styles/print-sheet.css` (nuovo): mm/pt, `@page ps { size: A4; margin: 0 }` fuori da `@media` con pagina nominata (`page: ps`) per non toccare i margini della scheda viva, una `<section class="ps-page">` per pagina con `break-after: page`, nero su bianco, classi `ps-*`. Perché un file nuovo: l'area (vista di stampa) non ha un CSS in CSS-MAPPA e il blocco `@media print` globale di `index.css` (sfondi trasparenti `!important`) obbliga a disegnare le caselle piene con lo spessore del bordo.
- `src/App.tsx`: rotta lazy `/sheet/:id/print` fuori da `ResponsiveLayout`.
- `src/hooks/useCharacterMenuActions.ts`: solo `handlePrintPDF` (flush del salvataggio, `window.open` della rotta; se il browser blocca la finestra, ripiego sul vecchio `window.print()` della scheda viva).
- `src/i18n/en.ts`, `it.ts`: chiavi `print.*` (34), le altre etichette riusano chiavi esistenti (`ability.short.*`, `saves.*`, `stats.*`, `pets.size.*`, `customItem.move.*`, `prof.short.*`…).
- Test: `src/utils/printSheet.test.ts` (7), `src/components/print/PrintSheet.test.tsx` (5). `scripts/qa/print-pdf.mjs`: modalità `PRINT_MODE=route`. `docs/LEZIONI-AGENTI.md`: una riga.

## Contenuto della pagina 1
Intestazione (nome, giocatore, livello, PE, punti eroe, stirpe, retaggio, taglia, background, classe), 6 caratteristiche, CA con componenti + armatura + scudo (durezza, PF, soglia di rottura), salvezze e Percezione con componenti e caselle T/E/M/L, PF (massimi stampati; attuali e temporanei vuoti per la penna), Morente/Ferito, tutte le abilità (Sapienze in fondo, nome intero a capo) con totale e Car/Comp/Ogg/Arm, Colpi (mischia/distanza, attacco con MAP, danni, tratti), CD di classe, velocità, lingue, sensi, competenze armi/armature, difese (resistenze, debolezze, immunità, guarigione rapida, condizioni). Riquadri senza dato nel modello (note background/classe/abilità/difese, partial boost) non ci sono o restano vuoti.

## Comandi e risultati
- `npx vitest run src/utils/printSheet.test.ts src/components/print/PrintSheet.test.tsx`: 12/12 verdi. Valori del Chierico L5: CA 17, Tempra +9, Riflessi +7, Volontà +10, Percezione +10, «Pugno +7/+3/-1, 1d4 contundente»; ogni abilità col totale di `calculateSkills`; nomi in italiano; somma delle scomposizioni = totale.
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: pulito.
- Browser (porta 5280, un solo Chromium, server fermato a fine lavoro): `PRINT_MODE=route node scripts/qa/print-pdf.mjs` sui 4 PG: 4/4 ok (1 pagina A4 595×842 pt, testo atteso, overflow, `?print=1` chiama `window.print()` una volta, Menu → Stampa apre `/sheet/<id>/print?print=1`). Scatti 1440 e PDF in `print-out` dello scratchpad (non versionati).
- `npm run check:delegato -- --base origin/lavoro/effetti-stampa-forme --allow …`: vedi la riga finale del messaggio al coordinatore.

## Non verificato
- Dialogo di stampa reale di Chrome/Edge (in headless `window.print()` è una sonda): provato solo `page.pdf` con `preferCSSPageSize`. Chrome stabile non provato (solo Chromium 1248 di Playwright).
- Confronto visivo con `p1.png` della scheda ufficiale fatto a occhio sullo scatto, non pixel per pixel.
- Suite completa e lint globale non lanciati.

## Decisioni
- Le funzioni L2a/L2b citate nel brief per salvezze/percezione/difese non esistevano (L2a = Strikes, L2b = incantesimi): la scomposizione è nuova, in `printSheet.ts`.
- Menu: apre una scheda nuova (la scheda viva resta) invece di navigare nella stessa; se il popup è bloccato, ripiega sul vecchio `window.print()`.
- Terminologia IT nuova (non decisa dal glossario): «Colpi» (Strikes), «Soglia di rottura», «Comp»/«Ogg»/«Car»/«Arm» come abbreviazioni, «PE». Da confermare.
- Note classe/background e «partial boost» non stampati (nessun dato nel modello).
- Condizioni in P1 come testo, senza i valori nelle caselle salvo Morente/Ferito.

## Da ricontrollare nel browser
- `/sheet/<id>/print` a 375 px: la pagina A4 scorre di lato (`overflow-x: auto` sul contenitore); controllare che il pulsante «Stampa / Salva come PDF» e «Torna alla scheda» restino raggiungibili.
- Dal Menu della scheda a 1440 e a 375 (mobile): «Stampa / Salva come PDF» apre la nuova scheda e compare il dialogo di stampa; con popup bloccati stampa la scheda viva.
- Dialogo di stampa vero (Chrome): anteprima = 1 pagina, nessuna pagina bianca finale (l'altezza pagina è 296 mm di proposito).
- PG con molti Colpi (>3 mischia / >2 distanza) o Sapienze lunghe: la pagina ha altezza fissa, il troncamento/overflow completo è L3c.

## Ritocchi (branch `claude/stampa-L3a-ritocchi`, da `lavoro/effetti-stampa-forme` 94e8a20ca + `claude/stampa-L3a-rotta`)
Commit: a2a2535ed (punti 2-5), c55e12e16 (6-7), 6261647df (1 e 8). Nessun push.

1. **Capienza (M)**: nuovo `src/utils/printLayout.ts` (puro): `layoutPage1(data)` stima in mm l'altezza di ogni riga (costanti misurate sul CSS in Chromium 1248: riga abilità 5,6; riga Colpo 7 mm semplice, ~8 con tratti, ~11,4 con nome a capo; riquadro 7,8; altezza utile corpo 257,7 → 256 con margine) e decide quante righe stanno. Colpi: righe da 12 → 7 mm; vuote di riempimento (min 3 mischia / 2 distanza) solo se avanza spazio; se non basta ogni tipo tiene almeno la prima riga e il resto va in «+N altri» (riga `.ps-more`, `data-more`). Abilità: tolte solo da fondo elenco (le Sapienze), lasciando ai Colpi il minimo. Elenchi liberi (lingue, sensi, velocità, CD, competenze, difese) accorciati a ~2-3 righe con «+N altri». Chiave i18n `print.more` («+{n} altri» / «+{n} more»). `PrintSheet.tsx` usa il layout. CSS: `src/styles/print-sheet.css` (unico file dei `ps-*`, vedi sopra), solo `min-height` riga Colpo 12→7 mm e la regola `.ps-more`.
   - Prova: `printLayout.test.ts` (11): clip, vuote limitate dallo spazio, 8+4 armi con budget 50 → mai righe perse senza «+N», prime righe tenute, 40 abilità → «+N», Chierico senza «+N» con 2+2 vuote; PG reale a 13 Colpi/4 Sapienze in en e it. Fixture nuova `scripts/qa/fixtures/stampa-molte-righe-L5.json` (derivata da `A-guerriero-rune-incorporate-L5`: 11 armi impugnate + 4 Additional Lore; le Sapienze nel JSON `skills` non sopravvivono al ricalcolo, vanno date come talenti `additional-lore` con `choices`). Browser: misurato prima (colonna destra 301 mm su 258: 43 mm tagliati in silenzio), dopo 0 mm.
2. **CD di classe (M)**: `localizedClassDcName(d.classType, language)`; test Chierico → «Chierico».
3. **Condizioni per slug (M)**: ricerca per `_id`, slug e nome normalizzato + `getConditionNameIt(slug)`; test: `frightened` → «Spaventato 2» (it) / «Frightened 2» (en), stesso risultato dall'`_id` Foundry.
4. **Parte «Ogg» (B)**: `PrintBreakdown.condition` (da `getACPenalty` / `getSavePenalty` / `getPerceptionPenalty`) e `other` = resto; nel foglio «Mod · Comp · Cond · Altro». Test: Chierico Spaventato 1 → Cond −1 / Altro 0 su CA, 3 salvezze, Percezione; Maldestro 2 → −2 solo CA e Riflessi. Limite noto: Sure-Footed (Guardiano) azzera la penalità Des della CA nel totale ma il «Cond» mostra la penalità piena: la differenza finisce in «Altro».
5. **«Car» → «Mod» (B)**: `print.part.ability` en/it.
6. **Stampa una volta sola (B)**: la pulizia dell'effetto non azzera più `printedRef` (si segna solo quando `window.print()` parte); dopo la stampa `setSearch(..., { replace: true })` toglie `print`. `print-pdf.mjs` verifica: `window.print()` 1 sola volta e `?print=1` fuori dall'URL dopo 1,2 s.
7. **`printRoute.ts` (B)**: `getPrintRoutePath` in modulo senza dipendenze; `useCharacterMenuActions` importa da lì, `printSheet.ts` resta nel chunk lazy. (Verifica del bundle non fatta con `vite build`: solo import statico.)
8. **Test (B)**: tolta la verifica tautologica; ora CA con cotta di maglia (Des limitata a +1, Altro 4+2 dello scudo alzato, Cond −1, totale 23) e Riflessi con Des piena; test del menu a runtime (`handlePrintPDF` → `window.open('/sheet/<id>/print?print=1', '_blank')` e `flushCharacterStorage`) al posto della lettura del sorgente. Resta un `readFileSync` per `App.tsx` (rotta lazy fuori da `ResponsiveLayout`: non c'è altro modo leggero) e per le fixture JSON.

Comandi: `npx vitest run src/utils/printLayout.test.ts src/utils/printSheet.test.ts src/components/print/PrintSheet.test.tsx` → 28/28; `npx tsc -b` 0; eslint sui file toccati pulito; `PRINT_MODE=route node scripts/qa/print-pdf.mjs` (porta 5280) → 5/5 ok (4 PG + molte righe: 1 pagina A4, nessun overflow, `?print=1` una chiamata, «+4 altri» e «+3 altri» sui Colpi del PG a molte righe).
Dopo ogni modifica di `.ts`/`.tsx` in un worktree Vite va riavviato (come per i CSS): la prima misura aveva ancora il codice vecchio.

### Da ricontrollare nel browser (1440 e 375)
- `/sheet/<PG a molte righe>/print`: «+N altri» sotto Mischia e Distanza, nessun taglio; a 375 la pagina scorre di lato come prima.
- Dialogo di stampa vero (Chrome): `?print=1` apre il dialogo una volta e l'indirizzo perde `?print=1`; «Indietro» non lo riapre.
- Fixture `stampa-molte-righe-L5`: aggiungere una riga alla tabella «Personaggi pronti» di `docs/QA-PLAYBOOK.md` (il coordinatore; `fixtures/README.md` è fuori dall'area di questo brief).
