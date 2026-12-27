# Fix testata 1024 e 1440 (A1, A2 del QA fase 3)

Esito: fatto. Solo CSS (`src/styles/desktop.css`); nessun `.tsx` toccato (le classi `initiative-select` c'erano già).

## Cosa è cambiato
- **A1, nome lungo troncato.**
  - La testata su due righe introdotta a 768 (B361) ora vale a 768-1199 px (prima 768-1023): stesse regole, blocco spostato nella media query più larga, insieme a `height: auto` delle colonne laterali (`.level-sidebar`, `.level-sidebar-new`). Il resto del blocco (testi minimi 11 px, bersagli 24 px, contrasti, ellissi, tabella incantesimi) resta solo a 768-1023.
  - Da 1200 px la testata resta su una riga e `.desktop-layout .topbar-center > .character-identity` passa a `max-width: 380px` (era 320/220/170/140/110 a seconda della larghezza): il nome di prova di 332 px si legge intero a 1280, 1440 e oltre. Resta comprimibile (`flex: 0 1 auto`, `min-width: 72px`): se lo spazio manca cede il nome per primo, come prima.
- **A2, select iniziativa tagliato.** La regola `.desktop-layout .combat-column .initiative-select` (12 px, padding ridotto, altezza minima 28 px) non è più dentro la media query 768-1023: vale a tutte le larghezze del layout desktop. "Esplorazione / combattimento" entra nella colonna da 256 px.
- `docs/audit/layout-baseline.json`: solo `--abbassa` (28 voci tolte: `span.character-name` ellissi a 1024/1280/1440 e `button.character-tab` taglio a 1024/1280/1440).
- Scelta di progetto: limitare la testata su due righe a 1199 px lascia 1280 identico (una riga, 48 px); a 1100-1199 la testata è alta ~100 px, come a 1024.

## Comandi e risultati
- `npm run qa:layout -- --vp 1024,1280,desktop,768,mobile` (porta 5213, 100 schermate): 0 nuove, 0 aumentate, 28 risolte, 0 ridotte; 0 errori di script.
- `--abbassa` sulle schermate toccate (1024, 1280, 1440): baseline -28 voci, nessuna aggiunta.
- Scatti con un PG dal nome lungo ("Aldebaran di Valdoria il Grande Viaggiatore", fixture `A-guerriero-rune-incorporate-L5` con nome cambiato), fuori dal repo in `…\scratchpad\testata\prima\*.png` e `…\dopo\*.png` (testata e colonna di combattimento):

| larghezza | nome prima | nome dopo | altezza testata prima → dopo | select iniziativa |
|---|---|---|---|---|
| 1024 | 80 px, troncato ("Aldebar…") | 332 px, intero | 48 → 98 px | 13,6 → 12 px, testo intero |
| 1280 | 110 px, troncato | 332 px, intero | 48 → 48 px | 13,6 → 12 px |
| 1440 | 190 px, troncato ("Aldebaran di i…") | 332 px, intero | 48 → 48 px | 13,6 → 12 px |
| 768 | 332 px, intero | 332 px, intero | 108 → 108 px (invariato) | 12 px (invariato) |

## Cosa NON è verificato
- 375/mobile: coperto solo da `qa:layout` (nessuna voce nuova); lo script di scatti non misura la testata mobile.
- 1100-1199 e 1200-1299: gli scatti sono solo a 1024, 1280, 1440, 768; i valori intermedi si deducono dalle media query.
- Test unitari non lanciati (solo CSS).
- Il dev server di Vite in questo worktree non rileva le modifiche ai CSS: gli scatti vanno rifatti dopo un riavvio (annotato in `docs/LEZIONI-AGENTI.md`).

## Da ricontrollare nel browser
- 1024-1199 px con una scheda dal nome corto: la testata ora è su due righe (~100 px) anche se il nome ci starebbe in una; verificare che non sembri sprecare altezza.
- 1200-1299 px con sensi/lingue lunghi: il nome ora può prendere fino a 380 px, quindi sensi e lingue (comprimibili con "…") cedono prima di prima.
- Colonne laterali e pannelli a 1024: `height: auto` al posto di `calc(100vh - 48px)`, controllare che lo scroll interno resti corretto con una testata di ~100 px.
