# Fix: barra orizzontale nella finestra «oggetto personalizzato» del GM a 375

Branch `claude/fix-oggetto-personalizzato-375` da `origin/lavoro/migliorie-6` (8479a9954). Bassa preesistente, QA n264. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/620

## Esito
A 375 la finestra non ha più la barra orizzontale, in italiano e in inglese, vuota o piena. A 1440 le misure sono invariate.

## Causa
Il riquadro «Effetti» è un `fieldset`, che di suo non scende sotto la larghezza del contenuto (`min-width: min-content`). Sul pannello GM il CSS `cpm-*` dell'editor degli effetti (`custom-pack-modal.css`) non è caricato, quindi il menu «Aggiungi effetto» era largo quanto la voce più lunga (278 px) e il riquadro arrivava a 304 px su 268 disponibili.

## File cambiati
- `src/styles/custom-item-modal.css`: `min-width: 0` sui riquadri; `min-width: 0; max-width: 100%` su menu e campi di `.cpm-effects`. Regole che partono da `.custom-item-modal`.
- `src/styles/customItemModal375.css.test.ts` (nuovo): fissa le due regole e le classi a cui si agganciano.

## Misure CSS
Letto `docs/CSS-MAPPA.md` («Prima di toccare un CSS»). Il file è in `withSheet`, fuori dal tetto della guardia CSS: il tetto non cambia.

Misure con Playwright su `/gm/monsters` → Libreria oggetti → «Crea oggetto personalizzato», senza accesso. «Contenuto» = `scrollWidth/clientWidth` di `.modal-content`.

| Larghezza, lingua, stato | Contenuto prima | Contenuto dopo | Riquadro Effetti prima → dopo | Menu effetto prima → dopo |
|---|---|---|---|---|
| 375 it, vuota | 336/300 | 300/300 | 304 → 268 | 278 → 242 |
| 375 it, tutti i 17 effetti | 336/300 | 300/300 | 304 → 268 | 278 → 242 |
| 375 en, vuota | 300/300 | 300/300 | 268 → 268 | 202 → 202 |
| 375 en, con un effetto | 307/300 | 300/300 | 275 → 268 | 202 → 202 |
| 1440 it | 558/558 | 558/558 | 526 → 526 | 278 → 278 |
| 1440 en | 558/558 | 558/558 | 526 → 526 | 202 → 202 |

- Finestra: 560 px a 1440 e 302 px a 375, prima e dopo.
- Altezza del contenuto a 1440: identica in tutti gli stati (it: 1494 vuota, 5669 piena).
- Altezza a 375 con tutti gli effetti: 8926 → 9334 (it) e 9009 → 9057 (en), perché campi che prima sporgevano ora vanno a capo.

Stati provati a 375 e 1440, it ed en: finestra vuota; ricerca della pergamena e degli incantesimi con l'elenco aperto; incantesimo concesso; contenitore; modificatori (bonus a Conoscenza, senso, velocità, resistenza); un'attivazione; ognuno dei 17 tipi di effetto, con la ricerca dell'incantesimo aperta. Ripetuto con `custom-pack-modal.css` caricato a mano (caso di chi arriva sul pannello GM dopo la scheda): nessuna barra.

La finestra non ha linguette: la richiesta di controllare «le altre linguette» è stata letta come sezioni e stati della finestra.

## Comandi
- `npx vitest run` sul test nuovo, `CustomItemModal.test.tsx` e `classiCondiviseModali.test.ts`: 116 verdi.
- `npx eslint` sul test nuovo: pulito.
- `npm run test:guardie`: tutto verde (465 s), con `origin/lavoro/migliorie-6` a 8479a9954 (già incluso).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (compreso `tsc -b`).

## Non verificato
- La finestra in modifica di un oggetto salvato: non provata (disegna le stesse sezioni della creazione, senza la pergamena).
- La variante aperta da «Dai a…» (con la spunta della libreria) e la finestra di consegna: servono una sessione e membri.
- Il lato giocatore (inventario): le regole nuove non dovrebbero cambiarlo, non misurato.

## Da ricontrollare nel browser
- 375, `/gm/monsters` → Sessione → Libreria oggetti → «Crea oggetto personalizzato»: nessuna barra orizzontale, anche dopo aver aggiunto effetti.
- 1440, stessa finestra: aspetto invariato.
- 375, Libreria oggetti → «Modifica» di un oggetto salvato con effetti: nessuna barra orizzontale.

## Rilievo per il coordinatore (non corretto)
Sul pannello GM il riquadro «Effetti» è senza stile, anche a 1440 e già prima di questo lavoro: «Aggiungi effetto» e «Rimuovi effetto» sembrano testo semplice, e le etichette stanno in fila coi campi. `custom-pack-modal.css` lo importano solo le finestre del pacchetto, dei buff e dell'equipaggiamento personalizzato, non l'editor degli effetti: l'aspetto cambia secondo cosa si è aperto prima. Importarlo da `CustomEffectEditor` lo uniformerebbe, ma cambia l'aspetto a 1440, che il brief chiedeva invariato.
