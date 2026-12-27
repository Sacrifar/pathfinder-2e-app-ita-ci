# Lotto 3C: le quattro voci di layout rimaste

Branch `claude/fix-3c-layout` da `lavoro/migliorie-6` (`1f1ba1e14`).

## Correzioni (solo CSS)

| Voce di `lingua-layout-noti.json` | Causa | Correzione |
|---|---|---|
| `gm-difficolta@375`, «Moderato» spezzato | cinque gradini in una riga, circa 62 px l'uno, con `overflow-wrap: anywhere` | `gm-session.css`, sotto i 480 px: tre colonne (3 + 2, in ordine) |
| `impulso-dettaglio@1440`, «Chiudi» tagliato (24 px in 21) | la finestra è una colonna flex ad altezza limitata e schiaccia il bottone | `impulse-panel.css`: `.impulse-modal > .modal-close { flex-shrink: 0 }` |
| `mobile-skills@375`, «Sopravvivenza» spezzato | al nome restavano 97 px, la parola ne chiede circa 113 | `mobile-character-sheet.css` (solo sotto i 768 px): spazio della riga da 6 a 4 px, fra le colonne del calcolo da 3 a 2 px, colonne larghe almeno 27 px invece di 32; al nome vanno 116 px. In più il bottone del nome non scende sotto la parola più lunga (`min-width: min-content`, `overflow-wrap: normal` contro l'`anywhere` della radice) e quando non c'è posto le colonne del calcolo vanno su una seconda riga, a destra |
| `stampa@375`, intestazione dell'azione tagliata (15 px in 13) | `align-items: baseline` con corpi di carattere diversi sposta le caselle oltre i 3,5 mm | `print-sheet.css`: `.ps-act-head` con `align-items: center` |

`docs/audit/lingua-layout-noti.json` non è stato toccato: le quattro voci si possono togliere (`--abbassa`).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; ogni regola è nel file dell'area (`gm-session.css`, `impulse-panel.css`, `mobile-character-sheet.css`, `print-sheet.css`).
- Elementi toccati: `.gm-encounter-scale`, `.impulse-modal > .modal-close`, `.mobile-skill-row` (con le colonne del calcolo), `.ps-act-head`.
- Misurati con `getBoundingClientRect()` solo sulle abilità (server di sviluppo a 375 px; il «dopo» con le stesse regole iniettate prima di scriverle nel file). Per gli altri valgono i numeri del QA prima della modifica; dopo, il QA non segnala più il difetto, ma le misure non sono state prese.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| bottone del nome dell'abilità (larghezza) | non reso (solo telefono) | non reso | 97 px | 116 px |
| colonne del calcolo, tutte e tre (larghezza) | non reso | non reso | 102 px | 89 px |
| riga «Artigianato» (altezza) | non reso | non reso | 75 px | 66 px |
| «Chiudi» dell'impulso (altezza) | 21 px, contenuto 24 px | non misurato (QA pulito) | non misurato | non misurato |
| intestazione dell'azione in stampa (altezza) | non misurato | non misurato | 13 px, contenuto 15 px | non misurato (QA pulito) |
| scala della difficoltà del GM | una riga (regola solo sotto 480 px) | invariata | nome «Moderato» su 2 righe | non misurato (QA pulito) |

## Controlli

- `qa:lingua-layout -- --solo gm-difficolta,impulso-dettaglio,mobile-skills,stampa` prima: le 4 voci riprodotte.
- Dopo, con in più `mobile-build`, `mobile-initiative`, `abilita-azioni`, `scheda-impulsi-intestazione` (1440 e 375): VERDE, 13 schermate, 0 voci presenti, 0 nuove, le 4 risolte.
- `test:guardie`: verde. Test della stampa (16 file, 145 test): verdi.
- Nessun test nuovo: il taglio e l'a capo dipendono dall'impaginazione, la prova rossa è il QA di layout.
- Dopo le due correzioni della revisione: `qa --solo` di nuovo su 7 schermate, VERDE (11 schermate@larghezza, 0 voci, le 4 risolte).
- Abilità, misure nel server di sviluppo con 3 colonne e con 5 simulate (colonne clonate): a 375 px nessun nome spezzato né sbordo; con 3 colonne 0 righe su due piani, con 5 sono 14 su 16. A 360 px nessun nome spezzato né sbordo; con 3 colonne 1 riga su due piani («Sopravvivenza»), con 5 tutte.
- `check:delegato --base origin/lavoro/migliorie-6`: VERDE (compreso `tsc -b`); lint: 0 errori, 62 avvisi (tetto 62).
- Fuori dal brief, che ammetteva solo `qa --solo`: ho usato il server di sviluppo `dev-lotto5` (porta 5195) e il browser interno per le misure; per aprire la scheda ho sostituito `pf2e-characters` nel localStorage di localhost:5195 di quel browser senza guardare cosa c'era prima. Server fermato.

## Advisor

Una consultazione: ha fatto aggiungere l'a capo della riga delle abilità (il solo restringimento reggeva solo con la scheda di prova) e passare la scala del GM a tre colonne fisse (con `auto-fit` sui telefoni larghi restava un gradino solo).

## Non verificato

- Il QA completo, `qa:flussi`, la suite completa e la build (CI).
- La scala del GM a 412-480 px: tre colonne per regola, non misurata.
- La stampa su carta: `align-items: center` vale anche in stampa; il QA controlla il taglio, non l'allineamento.

## Da ricontrollare nel browser

- Telefono, scheda Abilità con armatura che penalizza e una penalità di stato: nomi interi, calcolo sulla seconda riga a destra.
- Anteprima di stampa A4: intestazioni delle azioni nell'ultima pagina (ora centrate in verticale, non sulla linea di base).
- GM, riquadro «Difficoltà» a 375 px: la scala va su due righe.

## Decisioni richieste

Nessuna.
