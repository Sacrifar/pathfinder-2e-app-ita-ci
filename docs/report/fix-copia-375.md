# Fix: copia del codice e del link a 375 (QA ondata 3, giro 3, ricontrollo riga 7)

Branch `claude/fix-copia-375`, base `origin/lavoro/migliorie-6` a `5fbb8be2f`. Difetto: `docs/report/qa-ondata3-g3-ricontrollo.md` (branch `claude/qa-o3-g3-ricontrollo`), riga 7, DIF bassa a 375.

## Esito

Corretto. A 375, durante «Copia non riuscita», «Codice copiato!» e «Link copiato!», i due pulsanti restano 44×44 e nella stessa posizione. Le righe sotto non si muovono e la pagina resta larga 375. L'esito si legge in una nuvoletta sotto il pulsante, fuori dal flusso, per i secondi dell'esito. A 1440 non cambia niente.

## Causa

`gm-monsters.css`, blocco `@media (max-width: 767px)`: a riposo l'etichetta del pulsante è nascosta alla vista (`:not([data-done])`, solo screen reader). Con `data-done` tornava `position: static` nel flusso, quindi:

1. il pulsante si allargava da 44 a 161 px;
2. il link andava a capo;
3. tutto sotto scendeva di 52 px.

## Correzione (solo `src/styles/gm-monsters.css`, blocco del telefono)

- **Etichetta con `data-done`:** diventa una nuvoletta in `position: absolute`.
  - Posizione: `top: 100%`, `right: 0`. È ancorata a destra e si allarga verso sinistra, quindi non esce dalla pagina.
  - Misure: `padding: 2px 8px`, `font-size: 0.8rem`, `line-height: 1.1`, alta 20 px. Così sta tra il fondo del pulsante (y 250) e il testo di «Chiudi sessione»: copre solo il bordo alto e il padding vuoto di quel pulsante, mai le lettere. La prima versione (`top: calc(100% + 4px)`, alta 26 px, y 252-278) copriva la parte alta del testo.
  - Comportamento: `white-space: nowrap`, `pointer-events: none` (non prende i tocchi), `z-index: var(--z-tooltip)`.
  - Aspetto: sfondo, bordo e testo con i token `--desktop-*`. Con `data-failed` il bordo è rosso (`--desktop-accent-red`).
- **Pulsante con `data-done`:** solo `overflow: visible; z-index: 1`, nessuna misura.
  - `overflow: visible` serve per la regola globale `button { position: relative; overflow: hidden }` di `index.css`, che fa da base all'onda del tocco. La prima versione era tagliata del tutto: misurata 136×26 ma invisibile nello screenshot.
  - `z-index: 1` tiene la nuvoletta sopra «Chiudi sessione» anche quando `:hover` (`transform`) fa del pulsante un contesto di impilamento.
- **Onda del tocco (`::after`) con `data-done`:** `display: none`, altrimenti con `overflow: visible` uscirebbe dal pulsante a un nuovo tocco.

Nessun `.tsx` cambiato, nessuna stringa nuova, nessun nome italiano nuovo.

## Misure CSS

- Ho letto `docs/CSS-MAPPA.md` (lista «Prima di toccare un CSS»): sì.
- La regola sta in `gm-monsters.css`, blocco `@media (max-width: 767px)`, accanto a quella che nasconde l'etichetta a riposo: è il file che governa la testata del GM (`.gm-header`), e così 1440 non viene toccato.
- Niente `!important` e niente `style={{}}`.
- Elementi toccati: `.gm-header .gm-ctl-copy[data-done]`, il suo `::after` e la sua `.gm-ctl-label`, cioè i pulsanti «Copia codice» e «Copia link invito» della testata del pannello GM con sessione attiva.
- 1440 e 375: tabella e righe qui sotto.

Misure nel browser (sessione finta del QA, build di QA, Playwright, Chromium). Le ho prese io con uno script nello scratchpad, non nel repo. Usa:

- `avviaQa` di `scripts/qa/ambiente-qa.mjs` e la scena `scenaGM`;
- `/gm/monsters?tab=combat`, a 375 con la vista «Sessione» (emulazione Pixel 5 a 375×812);
- appunti negati: `navigator.clipboard.writeText` che rifiuta con `NotAllowedError`;
- appunti permessi: `writeText` che riesce.

Misure a 375, in px (x,y e larghezza×altezza):

| Stato | «Copia codice» | «Copia link invito» | Etichetta/nuvoletta | «Chiudi sessione» y | «Esci» y | scrollWidth |
|---|---|---|---|---|---|---|
| A riposo | 151,206 44×44 | 207,206 44×44 | nascosta 1×1 | 258 | 310 | 375 |
| Prima del fix, «Copia non riuscita» (report QA) | **161×44** | **a capo, 28,258** | nel flusso 118×16 | **310** | **362** | 375 |
| «Copia non riuscita» sul codice, 300 e 3800 ms | 151,205 44×44 | 207,206 44×44 | 66,248 129×20 | 258 | 310 | 375 |
| «Copia non riuscita» sul link, 300 e 3800 ms | 151,206 44×44 | 207,205 44×44 | 122,248 129×20 | 258 | 310 | 375 |
| «Codice copiato!», 300 ms | 151,205 44×44 | 207,206 44×44 | 80,248 114×20 | 258 | 310 | 375 |
| «Link copiato!», 300 ms | 151,206 44×44 | 207,205 44×44 | 154,248 96×20 | 258 | 310 | 375 |
| Dopo, 4800 ms | 151,206 44×44 | 207,206 44×44 | nascosta 1×1 | 258 | 310 | 375 |

- Lo scarto di 1 px su y (206 → 205) viene da `button:hover { transform: translateY(-1px) }` (il puntatore resta sul pulsante appena premuto). Non è layout.
- 1440, prima e dopo uguali:
  - a riposo «Copia codice» è 129×26 e «Copia link invito» 147×26;
  - durante «Copia non riuscita» il pulsante premuto diventa 161×26 con l'etichetta nel flusso, come prima: la regola è solo nel blocco del telefono;
  - «Chiudi sessione» resta a y 68, `scrollWidth` 1440.

## Test

- **Nuovo: `src/styles/gmCopyButton375.css.test.ts`** (regole del CSS: il layout non si misura in happy-dom; le misure reali sono qui sopra):
  - con `data-done` l'etichetta è assoluta, su una riga, senza tocchi e ancorata a destra sotto il pulsante;
  - il pulsante resta un'icona da 44 px e con `data-done`/`data-failed` ha solo `overflow` e `z-index`;
  - la nuvoletta non è tagliata da `button { overflow: hidden }` e l'onda è spenta;
  - a riposo l'etichetta è nascosta alla vista;
  - fuori dal blocco del telefono nessuna regola tocca `.gm-ctl-copy`.
- **Rosso prima del fix:** il primo test (nessuna regola `.gm-ctl-copy[data-done] .gm-ctl-label`) prima di toccare il CSS. La regola su `overflow: visible` e `::after` è nata dopo lo screenshot con la nuvoletta invisibile.
- `GMCopyButton.dom.test.tsx` (testi, `data-done`, `data-failed`, `aria-live`, ritorno dopo 2 e 4 s) è invariato e verde.

## Comandi eseguiti

- `npx vitest run src/styles/gmCopyButton375.css.test.ts src/components/desktop/GMCopyButton.dom.test.tsx src/styles/gmHeaderJoin.css.test.ts src/styles/gmTouchTargets.css.test.ts src/components/desktop/GMSessionManager.memberActions.test.tsx --poolOptions.forks.maxForks=2`: 5 file, 23 test verdi.
- `npx eslint src/styles/gmCopyButton375.css.test.ts`: OK.
- `npx tsc -b`: OK.
- Build di QA e Playwright (script nello scratchpad), 375 e 1440, appunti negati e permessi: misure in tabella.
- `npm run test:guardie`: exit 0. Tre giri tutti verdi:
  - 63 file, 4276 test passati e 30 saltati;
  - 12 file, 160 test;
  - 1 file, 2 test.
- `npm run check:delegato` (senza `--audit`, nel worktree): il primo giro era rosso solo per la sezione «Misure CSS» mancante nel report; aggiunta, poi rilanciato: VERDE (NOTA area saltata perché manca `--allow`; NOTA aspetto toccato, misurato qui sopra).

## Da ricontrollare nel browser (ricetta QA)

GM con sessione attiva (5181), pannello GM `/gm/monsters?tab=combat`. A 375 ricaricare con l'emulazione del telefono e aprire la vista «Sessione» dalla barra in basso.

1. A riposo, nella riga del codice:
   - codice a 28,212, 111×32;
   - «Copia codice» a 151,206, 44×44;
   - «Copia link invito» a 207,206, 44×44;
   - «Chiudi sessione» y 258, «Esci (resta aperta)» y 310, `scrollWidth` 375.
2. Far fallire la copia: su localhost la copia con il clic riesce, quindi prima del clic, nella console della pagina, `navigator.clipboard.writeText = () => Promise.reject(new DOMException('x', 'NotAllowedError'))` (oppure `addInitScript` con lo stesso codice in Playwright). Premere «Copia codice»:
   - entro 300 ms compare «Copia non riuscita», con bordo rosso, in una nuvoletta attaccata sotto il pulsante: circa 66,248, 129×20;
   - per circa 4 s si appoggia sul bordo alto di «Chiudi sessione» (y 258-268), ma il testo «Chiudi sessione» si legge intero; il pulsante resta toccabile perché la nuvoletta non prende i tocchi;
   - «Copia codice» resta 44×44 a 151,206 (±1 px di `:hover`), «Copia link invito» resta 44×44 a 207,206;
   - «Chiudi sessione» y 258, «Esci» y 310, `scrollWidth` 375. Le righe restano 6.
3. Dopo circa 4,6 s la nuvoletta sparisce, le misure sono quelle del passo 1 e torna l'etichetta «Copia codice» per lo screen reader.
4. Ripetere con «Copia link invito»: la nuvoletta va a circa 122,248, 129×20, ancorata al bordo destro del link a x 251. Stesse misure invariate.
5. Senza l'override (ricaricando la pagina; su 5181 in emulazione la copia riesce): «Codice copiato!» circa 80,248, 114×20, e «Link copiato!» circa 154,248, 96×20, per circa 2 s. Bordo grigio, stesse misure invariate.
6. 1440: come nel giro 3, l'etichetta resta accanto all'icona («Copia non riuscita» 161×26) e la riga non va a capo. Nessuna nuvoletta.

## Non verificato

- Telefono vero (Android), solo emulazione Chromium a 375. iOS escluso per decisione dell'utente.
- Tema chiaro: i colori sono i token `--desktop-*`, ma non li ho guardati con un tema diverso.

## Decisioni richieste

Nessuna bloccante. Una scelta di aspetto fatta da me:

- A 375 la nuvoletta, per i 2-4 s dell'esito, si appoggia sul bordo alto di «Chiudi sessione»: x 66-195, y 248-268, contro il pulsante a x 28-175, y 258-302.
- Il testo del pulsante resta intero (screenshot visto) e il pulsante resta toccabile.
- Alternative scartate:
  - sopra il pulsante: coprirebbe «Mazzo dei critici»;
  - a destra del link: ci sono solo 96 px liberi e servirebbe una nuvoletta su due righe;
  - al posto dell'icona: il pulsante cambierebbe misura, cioè proprio il difetto.
- Consiglio: tenerla così. Se il QA la vuole senza sovrapposizioni, l'unica strada è la nuvoletta su due righe a destra del link.

## Advisor

Una consultazione, prima di aprire la PR. Ha fatto guardare lo screenshot del codice, dove la nuvoletta copriva la parte alta del testo di «Chiudi sessione»: l'ho abbassata e rimpicciolita (`top: 100%`, alta 20 px) e ho rimisurato tutto. Ha chiesto anche le sezioni «Decisioni richieste» e «Advisor» e il link della PR.

## PR

In bozza verso `lavoro/migliorie-6`: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/457

## Candidato strumento

Una ricetta `qa:flussi` (o `--solo`) che misuri un componente con gli appunti negati o permessi sulla sessione finta. Lo script di questo giro (`avviaQa` + `scenaGM` + `writeText` finto) ha richiesto circa 60 righe.
