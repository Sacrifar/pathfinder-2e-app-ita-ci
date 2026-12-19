# PNG nell'iniziativa: correzioni del QA n250

## Esito
Fatto. Branch `claude/png-iniziativa-2` (da `origin/lavoro/migliorie-6`, base `0e147c9fc`), PR in bozza verso `lavoro/migliorie-6`. Corregge il KO della riga 7 e i tre fuori lista del QA n250.

## File e comportamento
- **KO riga 7 (colonne spostate)**: il segno verde non occupa più spazio.
  - Tracciato del GM e Sessione remota: `gm-session.css`, `.gm-combatant-row.gm-combatant-npc:not(.gm-combatant-current)` usa `box-shadow: inset 4px 0 0` invece di `border-left: 4px` (+3,2 px per riga).
  - Pannello mobile della scheda: `mobile-character-sheet.css`, `.mobile-initiative-row.npc` usa `box-shadow: -3px 0 0` (ombra esterna) invece di bordo di 3 px e padding di 6 px (+8 px).
  - Scheda desktop: già a posto, invariata.
- **Fuori lista 1 (tag grigio sul telefono)**: `.mobile-character-sheet small` (grigio, 0,1,1) batteva `.mobile-initiative-npc-tag` (0,1,0). Ora il selettore è `.mobile-character-sheet .mobile-initiative-npc-tag` (0,2,0), nello stesso blocco `@media (max-width: 767px)`.
- **Fuori lista 2 («Mostro» e «PNG» insieme)**: in `SessionPanel` la riga PNG non disegna più la pillola del tipo (`gm-combatant-kind`, con il suo `title` e il testo nascosto «Mostro»): resta solo «PNG» (pulsante per il GM, etichetta per gli altri). Il lettore di schermo legge solo PNG. Tolta la regola `.gm-combatant-kind.npc`, ormai senza uso. Le viste della scheda (desktop e telefono) erano già così.
- **Fuori lista 3 (`<html lang>`)**: era un difetto preesistente e sta proprio dove si cambia lingua: `LanguageProvider` ([useLanguage.tsx](../../src/hooks/useLanguage.tsx)) ora imposta `document.documentElement.lang` con un effetto che segue `language` (una riga). Test: `useLanguage.htmlLang.dom.test.tsx`.
- **Altri lettori controllati**: `gm-mobile.css` (`.gm-combatant-kind` mobile: la pillola resta per i mostri comuni), `sheet-initiative.css` (invariato), i test del tracciato che cercavano `.gm-combatant-kind.npc` (aggiornati).

## Comandi eseguiti (con risultato)
- Test mirati (`maxForks=2`): `iniziativaPng.css.test.ts`, `IniziativaPng.dom.test.tsx`, `useLanguage.htmlLang.dom.test.tsx`, `useLanguage.dictionaryAsync.dom.test.tsx`: 4 file, 16 test verdi.
- `tsc -b` e `eslint` (dentro `check:delegato`): puliti. `check:delegato -- --base lavoro/migliorie-6`, senza `--audit`: VERDE (10 file di test verdi).
- `test:guardie: esito` — verde, exit 0 (principale 74 file, audit 12, isolata 2; `maxForks=2`, da solo sul PC).

## Checklist
1. Test rosso prima del fix: `<html lang>` visto rosso togliendo la riga (1 test), poi ripristinata. Il test sul tracciato (niente pillola «Mostro» sulla riga PNG) è stato scritto insieme al fix; il test CSS blocca le due regole difettose (bordo/padding sul segno, tag senza genitore) e non misura il layout, che resta al QA.
2. Stringhe in entrambe le lingue: nessuna stringa nuova.
3. Nomi inglesi nell'interfaccia italiana: nessuno.
4-7. n.a.
8. Desktop e mobile: sì, tracciato GM (1440 e 375) e pannello mobile della scheda (375): voci nel QA qui sotto.
9. n.a.
10. Il report dice quello che fa il codice: sì, controllato su diff.
11. n.a.
12. Advisor: non consultato (correzioni mirate indicate dal QA).
13. n.a.
14. Test dell'area: lanciati i test dei file toccati e `useLanguage.dictionaryAsync`; `test:guardie` per il resto.
15. Tutte le strade: la riga PNG nel tracciato è disegnata solo da `SessionPanel` (usato da `GMSessionManager` e `SharedInitiativeTable`: tavolo del GM e Sessione remota).
16. n.a.

## Test visti rossi prima del fix
- `src/hooks/useLanguage.htmlLang.dom.test.tsx` › «inglese salvato: lang = en…»: rosso togliendo l'effetto, verde con il fix.
- `src/components/desktop/IniziativaPng.dom.test.tsx` › «il GM: la riga del PNG…» e «senza il gestore…»: nati con le nuove attese (niente pillola «Mostro» sulla riga PNG); rossi sul codice di prima per costruzione (la pillola `.gm-combatant-kind.npc` c'era), non rilanciati sul vecchio codice.
- `src/styles/iniziativaPng.css.test.ts`: rossi sul CSS di prima (bordo e padding sul segno, tag senza genitore), non rilanciati sul vecchio CSS.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole nei file che le governano: `gm-session.css` (tracciato del GM), `mobile-character-sheet.css` (telefono, dentro `@media (max-width: 767px)`). Niente `!important`, niente `style={{}}`. Il tag batte `small` per specificità (genitore nominato), non per ordine.
- Elementi toccati: `.gm-combatant-row.gm-combatant-npc` (tracciato GM e Sessione remota), `.mobile-initiative-row.npc` e `.mobile-initiative-npc-tag` (pannello iniziativa del telefono).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| nome nella riga PNG del tracciato GM (spostamento orizzontale rispetto a una riga normale) | +3,2 px (QA n250) | atteso 0 (da QA: non misurato, nessun browser) | +3,2 px (QA n250) | atteso 0 (da QA: non misurato, nessun browser) |
| nome nella riga PNG del pannello mobile della scheda | n.a. | n.a. | 60 px contro 52 (+8 px, QA n250) | atteso 52 px (da QA: non misurato, nessun browser) |
| colore del tag «· PNG» del pannello mobile | n.a. | n.a. | rgb(170,170,170) | atteso #34d399 = rgb(52,211,153) (da QA) |

## Da ricontrollare nel browser
Porte: GM 5181, giocatore 5182, stessa sessione; fixture e passi come nel QA n250 (Oste PNG già in tabella).
1. **Colonne allineate, tracciato GM**: GM, tracciato con almeno una riga PNG e una normale. A 1440 e 375, misura con `getBoundingClientRect()` la `x` del nome (`.gm-combatant-name`) nelle due righe: stessa `x`. Il segno verde è visibile a sinistra della riga PNG senza coprire il numero d'ordine.
2. **Sessione remota** (giocatore in sessione senza GM, `SharedInitiativeTable`): stessa misura, 1440 e 375.
3. **Pannello mobile della scheda** (5182 a 375 px): `x` del nome nella riga PNG = `x` nella riga normale (52 px); l'ombra verde non è tagliata dal pannello. Il tag «· PNG» è verde rgb(52,211,153).
4. **Riga PNG del GM**: nessuna pillola «Mostro» né icona del mostro, solo il pulsante «PNG» premuto; la riga del lupo conserva la pillola «Mostro». Con il lettore di schermo (o `read_page`) sulla riga PNG compare «PNG», mai «Mostro».
5. **Lingua**: interfaccia in inglese: `document.documentElement.lang` = `en`; tornando all'italiano = `it`.

## Non verificato
- Nessun browser aperto: le misure di allineamento e il colore del tag sono da QA (righe sopra).
- Il test CSS legge i file e controlla le regole, non il layout renderizzato.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un segno decorativo su una riga di elenco (bordo, padding) cambia la larghezza utile e sposta le colonne → un controllo del QA che confronti `getBoundingClientRect().x` del primo testo di ogni riga dello stesso elenco, per tutte le varianti (già fatto a mano in n250).
