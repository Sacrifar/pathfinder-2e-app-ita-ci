# Report SF2 basse L-q: ExemplarModal (testi IT dell'ikon bloccato, motivo annunciato)

Branch `lavoro/sf2-basse-lq` (da `lavoro/seguiti-finali-2`). Destinatario: Coord-B.

## Esito
Entrambi i punti fatti, con test dom nuovo (3 test) verde, `tsc -b` e eslint puliti.

## File e comportamento
- [ExemplarModal.tsx](../../src/components/desktop/ExemplarModal.tsx)
  - Punto 1: le due stringhe inline (IT/EN) sono diventate chiavi `t()`: `exemplar.ikonLocked` (ikon, maschile: «non utilizzabile a questo livello (4° ikon: serve Icona Aggiuntiva)»), `exemplar.sparkLocked` (scintilla, femminile: «scintilla non attiva a questo livello») e `exemplar.ikonLockedReason` («4° ikon: serve Icona Aggiuntiva»). Il testo della scintilla (stato nella Panoramica e riquadro «Icona Attiva») è «<nome>: scintilla non attiva a questo livello (4° ikon: serve Icona Aggiuntiva)»; sulla carta/pulsante dell'ikon compare il testo dell'ikon. Il nome IT del talento è quello di `feats.it.json:38`. In inglese «Additional Ikon» resta (è il nome EN).
  - Punto 2: il pulsante dell'ikon bloccato (scheda Scintilla) non è più `disabled` ma `aria-disabled="true"` + `aria-describedby` verso uno `<span class="exemplar-sr-only">` col motivo; resta focusabile (nel Tab), il click non fa niente (`if (usable)`). La carta dell'ikon bloccato nella Panoramica (era un `div` con solo `title`) ha lo stesso `aria-describedby` + span col motivo, il `title` resta come suggerimento per il mouse.
- [exemplar-modal.css](../../src/styles/exemplar-modal.css): `.exemplar-sr-only` (testo solo per lettori di schermo, `position:absolute`, 1×1 px: nessun effetto sul layout; non c'era una classe sr-only globale riusabile: l'unica esistente è `.sidebar-sr-only` in `layout.css`, legata al nome della sidebar) e `.ikon-selectable[aria-disabled="true"]` (opacità e cursore che prima dava il `disabled` nativo del browser, hover neutro).
- `src/i18n/en.ts`, `src/i18n/it.ts`: le 3 chiavi, in entrambi.
- [ExemplarModal.dom.test.tsx](../../src/components/desktop/ExemplarModal.dom.test.tsx) (nuovo, happy-dom, non c'era un test del componente): personaggio liv. 7 con 4 ikon e scintilla sul 4º. Verifica: in IT i testi attesi e nessun «Additional Ikon» (solo un «non attiva a questo livello», quello della scintilla); in EN i testi coerenti; pulsante con `aria-disabled="true"`, non `disabled`, `aria-describedby` che punta a un elemento col motivo, click senza `onCharacterUpdate`, mentre un ikon utilizzabile non ha gli attributi e il click chiama l'update.

## Correttivo (rilievo BASSA del reviewer)
- Panoramica, carta dell'ikon bloccato: ora ha la classe `ikon-locked` (attenuata come il pulsante della scheda Scintilla: opacità .55, cursore non consentito, niente sollevamento all'hover) e il motivo visibile a schermo in un `div.ikon-locked-reason` sotto il nome/tipo (corsivo, 0,85em); `title` resta. Tolti `aria-describedby` (su un `div` senza ruolo è ignorato) e lo span sr-only: il testo nella carta è già letto dai lettori di schermo. Il pulsante della scheda Scintilla è invariato (`aria-disabled` + `aria-describedby` + span sr-only, qui sensato perché è un `button`).
- «La scelta resta salvata; sposta la scintilla in un altro ikon.» (scheda Scintilla) non è più un ternario `language==='it'` ma `t('exemplar.sparkKeptSaved')`, chiave in `en.ts` e `it.ts`.
- Test (`ExemplarModal.dom.test.tsx`, ora 4): carta con `ikon-locked` solo sull'ikon bloccato, motivo visibile dentro la carta, nessun `aria-describedby`; stringa `exemplar.sparkKeptSaved` in it e en.

## Comandi eseguiti (con risultato)
- Correttivo: `npx vitest run src/components/desktop/ExemplarModal.dom.test.tsx src/i18n` → 10 file, 64 test verdi.
- `npx vitest run src/components/desktop/ExemplarModal.dom.test.tsx` → 3/3 verdi.
- `npx vitest run … src/utils/exemplarLabelsIt.test.ts src/i18n` → 10 file verdi (prima del test nuovo; il test nuovo ha poi corretto un'asserzione mia).
- `npx tsc -b` → pulito. `npx eslint ExemplarModal.tsx ExemplarModal.dom.test.tsx` → pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …` → VERDE (area, residui, stili, misure CSS, i18n, tsc 0 errori, eslint 0 problemi; nota «aspetto toccato»).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in `exemplar-modal.css` perché è il CSS del solo modale Esemplare (`*-modal.css` vale solo per il suo modale), niente `!important`, niente `style={{}}`.
- Elementi toccati: `.ikon-selectable[aria-disabled="true"]` (scheda «Scintilla Divina», solo l'ikon oltre il massimo), `.exemplar-sr-only` (scheda Scintilla), `.ikon-card.ikon-locked` e `.ikon-locked-reason` (Panoramica, solo l'ikon bloccato: opacità, cursore, riga di testo in più sotto il tipo, quindi la carta bloccata è più alta di una riga).
| .ikon-card.ikon-locked | non misurato: nessun browser | non misurato: nessun browser (stessa larghezza di griglia, +1 riga di altezza) | non misurato: nessun browser | non misurato: nessun browser (+1 o 2 righe di altezza: il motivo va a capo) |
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .ikon-selectable (utilizzabile) | non misurato: nessun browser | invariato (nessuna regola nuova lo riguarda) | non misurato: nessun browser | invariato |
| .ikon-selectable[aria-disabled] | non misurato: nessun browser (era `disabled` nativo, stesse dimensioni) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| .exemplar-sr-only | assente | 1×1 px assoluto, fuori flusso | assente | 1×1 px assoluto, fuori flusso |

## Da ricontrollare nel browser
- Esemplare liv. ≤ 7 (o senza Icona Aggiuntiva) con 4 ikon scelti, a 1440 e 375 px: scheda Scintilla Divina, il 4º ikon appare attenuato (opacità .55, cursore non consentito), non cambia la scintilla al clic, ci si arriva col Tab e un lettore di schermo legge il motivo; nella Panoramica la carta del 4º ikon è attenuata e mostra il motivo sotto il tipo (a 375 px il testo va a capo senza uscire dalla carta).
- Italiano: nessun «Additional Ikon» nel modale.

## Non verificato
- Nessun browser/lettore di schermo: l'annuncio reale di `aria-describedby` e l'aspetto attenuato sono da vedere nel QA. Misure CSS non rilevate (vedi sopra).
- (Superato dal correttivo) la carta nella Panoramica non usa più `aria-describedby`: il motivo è testo visibile dentro la carta.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — `git checkout -b … <branch>` fallisce se un file non tracciato nel worktree esiste già tracciato nel branch di destinazione: se `cmp` lo dà identico, spostalo nello scratchpad, fai il checkout (lo ripristina) e non committare nulla.
- Lezione nuova: docs/lezioni/test-tipi-lint.md — test dom di un modale con `DetailModal`: il mock di `useLanguage` deve dare anche `language` e va mockato `PlanChoiceSummary` (usa `useLocalizedName`); come provare `aria-disabled`.
- Candidato strumento: stringhe `language === 'it' ? … : …` con nomi di talenti in inglese dentro i componenti (qui «Additional Ikon» in italiano) → un test che cerchi nei sorgenti dei componenti i nomi EN presenti in `feats.it.json` dentro rami `'it'`.
