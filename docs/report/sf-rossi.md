# Rossi di integrazione su lavoro/seguiti-finali

## Esito
Fatto. Branch `lavoro/sf-rossi` (da `lavoro/seguiti-finali`), un commit. I due test sono verdi, con i test vicini (9 file, 78 test).

## File e comportamento
1. `StorageErrorNotice.test.tsx` («il CSS riserva lo spazio…»): rosso per colpa di SF-L5 (B565). La regola su `.gear-panel` / `.details-container` è passata da `storage-error-notice.css` (valida solo con l'avviso visibile) a `desktop.css`, valida sempre. Il comportamento voluto dal test è lo stesso (lo spazio di `.main-content-area` sta alla fine dello scroll); il CSS non ha perso nessun pannello. Adeguato il test: i due pannelli non sono più richiesti nel CSS dell'avviso, e il test verifica che `desktop.css` contenga `.main-content-area > :is(.gear-panel, .details-container) { height:auto; min-height:100% }`. Il test resta una guardia: se la regola sparisce diventa rosso.
2. `effectExtraNotesI18n.test.ts`: rosso per la nota Juvenile Flight di SF-L8. Il testo di riserva in `errataSystem.ts` (riga 630) era più lungo di `en['effects.note.juvenileFlightLegacy']`. Allineato il testo di riserva a `en.ts` (senso invariato: pre-remaster di 9° livello, il Remaster alza solo a 25 ft il volo di Fledgling Flight); `en.ts`/`it.ts` non toccati.

## Comandi eseguiti (con risultato)
- `npx vitest run` sui due file: prima 2 rossi, dopo verdi.
- Test vicini (`StorageErrorNotice*`, `effectExtraNotesI18n`, `flightEffectsL3`, `situational*`, `effectLibrary*`): 9 file, 78 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali`: vedi messaggio di consegna.

## Misure CSS
nessun CSS toccato in questo commit (solo il test legge `desktop.css`).

## Da ricontrollare nel browser
Niente di nuovo (vedi `sf-l5.md`).

## Non verificato
Suite completa (la rilancia il coordinatore).
