# Fix QA n256, parte GM (R5, FL11, FL14, FL15)

## Esito
Fatto (FL15 solo in parte, vedi sotto). Branch `claude/fix-qa-n256-gm`, base `dacbb1711`.

## File e comportamento
- **R5** (`SessionPanel.tsx`, `gm-session.css`, `gm-mobile.css`): nome e numero stanno in `.gm-combatant-name-line`; si taglia solo il nome (fino a 2 righe sul telefono, 1 riga da 768 px o con Furtività), il numero di copia sta di fianco, fuori dal taglio. «· Furtività» e «agisce prima» vanno sotto il nome. Il nome intero è nel `title` e, al tocco, nella riga aperta (senza taglio).
- **FL11** (`it.ts`, `en.ts`, `gm.addCreature.rollOne`): l'avviso cita «Pubblico» / «Solo GM» e «Public» / «GM only».
- **FL14** (`GMEncounterDifficulty.tsx`): se almeno una creatura o un pericolo è oltre +4 livelli, striscia e riquadro dicono «Fuori scala: troppo forte» / «Off the scale: too strong», senza barra e senza PE. Vale anche nel misto: il totale non conta la voce più pericolosa, quindi la fascia sarebbe falsa. L'avviso per creatura resta. Le creature troppo deboli o con livello non valido non cambiano nulla.
- **FL15** (`GMMonsterEditor.tsx`): nella copia dell'archivio «Nome (italiano)» mostra come segnaposto il nome italiano che l'app usa a schermo; il dato salvato non cambia.
  - **Non fatto:** Tratti, Velocità, Abilità, Linguaggi, Sensi e Immunità restano quelli grezzi. Sono campi di testo libero in inglese, che l'app rielabora (Élite/Debole riscrive `skills`; la resa italiana parte dal grezzo): l'effetto di salvarli tradotti non è verificato. Servirebbe un editor che mostra la traduzione e salva l'inglese, con conversione nei due sensi dei testi liberi: stima 1-2 lotti.

Altri lettori controllati: `gm-combatant-name` in `gm-session.css` (colore, barrato, PNG), `gm-mobile.css`, test del tracciato, `scripts/qa/flussi/gm*.mjs` (leggono il testo con gli spazi compattati: invariato; `qa:flussi` non lanciato); `onSummary` della striscia; `__fixtures__/qaFixturesO3S5.ts` (solo chiavi invariate). `SessionPanel` è montato anche in `SharedInitiativeTable` (tavolo condiviso del giocatore): le regole del nome valgono anche lì.

## Comandi eseguiti
- Vitest sui 30 file di test che citano le aree toccate (`maxForks=2`): 252 verdi (prima dell'ultima regola CSS).
- `npx tsc -b`: pulito. `npx eslint` sui tre `.tsx`: 0 errori, 3 avvisi preesistenti in `GMMonsterEditor.tsx`.
- Misure con Playwright su dev server proprio (porta 5333, sessione GM finta), chiuso a fine script.
- test:guardie: tutto verde in 324 s (base `dacbb1711`, invariata).

## Checklist
1. Test rosso prima del fix: sì (FL14, FL15, R5). FL11: no, solo testo.
2. Due lingue: sì (`gm.encounter.offScale`, avviso di FL11).
3. Nomi inglesi in italiano: sì, nessuno nuovo.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: sì (il segnaposto non si salva).
8. Desktop e mobile: sì, misurate 375, 800, 1440.
9. Doppia applicazione: n.a.
10. Report e codice: sì.
11. Regola dal manuale: n.a. (si usa la fascia -4..+4 già in `encounterBudget.ts`).
12. Advisor: sì, una volta: ha trovato che a 375 il numero di fianco tagliava «della Palude» (corretto mandandolo a capo), il segnaposto in inglese e i controlli mancanti.
13. Estensioni: n.a.
14. Test dell'area: sì.
15. Strade dello stesso dato: sì (striscia e riquadro).
16. Collisioni: sì, nessuna chiave nuova duplicata.

## Test visti rossi prima del fix
- `GMEncounterDifficulty.test.tsx` › «una creatura di livello +5…» e «misto…»
- `GMMonsterEditor.nameItAuto.dom.test.tsx` › «QA n256 FL15…»
- `SessionPanel.nomiItaliani.dom.test.tsx` › «QA n256 R5…»
- Un'aspettativa esistente è cambiata per FL14: «Trivial (0 XP)» ora non deve comparire.

## Misure CSS
- Letto docs/CSS-MAPPA.md: sì; le regole comuni stanno in `gm-session.css` (governa il tracciato a ogni larghezza), in `gm-mobile.css` resta solo il corpo del blocco nome.
- Elementi: `.gm-combatant-name`, `-line`, `-base`, `-copy`, `small`. Dati: 7 mostri (2 con Furtività, 1 a terra, 1 PNG a mano dal nome lungo) e 3 PG (uno dal nome lungo). «Prima» non misurato (QA n256: 58 px a 1440).

| riga (L×A) | 375 | 800 | 1440 |
|---|---|---|---|
| PG con nome lungo | 345×98 | 622×58 | 734×58 |
| mostro numerato lungo | 345×129-131 | 622×58-60 | 734×58-60 |
| mostro corto («Goblin 1») | 345×111 | 622×58 | 734×58 |
| PNG lungo senza numero | 345×129 | 622×58 | 734×58 |
| lungo a terra | 345×153 | 622×81 | 734×81 |
| lungo con Furtività (compreso il riquadro «Non Individuato da») | 345×173 | 622×123 | 734×106 |

Al telefono le righe sono alte per PF/CA e il pulsante «PNG» da 44 px; il nome con numero sta in 2 righe. Scorrimento orizzontale 0. Riga aperta: nome senza taglio alle tre larghezze. Riga a terra: barrato anche sul numero.

Limiti: chiusa, la riga mostra «Arcidrago de… 1» da 768 px e «Arcidrago della… 1» a 375, anche per «(Incantatore)»: si distinguono aprendo la riga (o dal `title`).

## Da ricontrollare nel browser
Sessione GM con login (server QA 5181), in italiano. Preparazione: Cerca nell'archivio «Marsh Archdragon» / «Arcidrago della Palude», copialo nel Bestiario.
- Iniziativa → «+ Creatura» → Arcidrago della Palude, ×2 → sotto i pulsanti: «««Pubblico» e «Solo GM» tirano l'iniziativa e aggiungono una sola creatura. Per più copie usa «Aggiungi» e poi l'iniziativa di gruppo.». Premi «Aggiungi».
- Tracciato a 375, 800, 1440 → numeri 1 e 2 visibili accanto al nome tagliato; aprendo la riga (chevron) si legge «Arcidrago della Palude» intero.
- Pannello Difficoltà, «Livello del gruppo» = 3 → striscia e riquadro «Fuori scala: troppo forte», senza barra; a 375 la striscia non esce dallo schermo.
- Bestiario → copia → editor → il campo «Nome (italiano)» è vuoto con «Arcidrago della Palude» in grigio.
- Furtività: l'iniziativa di una copia tirata con Furtività dal blocco statistiche → «· Furtività» su riga propria sotto il nome.

## Non verificato
- Segnaposto non visto nel browser; striscia «Fuori scala» letta ma non guardata a schermo; tavolo condiviso del giocatore non guardato; le ricette sopra non sono state eseguite con il login.
- Suite completa.
