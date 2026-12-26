# Revisione #555, seconda passata: sotto-lotto 5b a `46eb098e5`

Branch `claude/testi-creature-5b`. Commit nuovi rispetto a `74665a77f`:
- `fa52a5d61`: correzioni della #555;
- `64675bded`: merge della base;
- `46eb098e5`: riga Bogeyman unica, `allinea` con il 4b.

La revisione è in sola lettura.

## Esito: 0 alte, 2 medie, 2 basse

## Rilievi della #555
| Rilievo | Stato a `46eb098e5` |
|---|---|
| M1 nomi di creatura come in tabella | **Quasi chiuso.** Ci sono rovistatore / rovistatori (bhanyada, morlock), behemoth bhanyada, spezzaspine (5), vegliamondo, tumulto dell'ira, «Ravener drago umbrale». Resta «alcuni bruti» in `bhanyada-behemoth` (B1) |
| M1 Bogeyman = Spauracchio | **Chiuso.** `bogeyman` e `bugaboo` dicono spauracchio / spauracchi (11). «Babau» resta solo per il demone (`gluttondark-babau`, `demonic-rabble`, `wrath-riot`): giusto |
| M2 «sabba» → congrega | **Fatto, ma con l'articolo maschile** (M1 sotto) |
| M2 «immondi caotici malvagi» | **Chiuso.** Nessun «caotic… malvag…», nessun «allineamento» nel 5b |

## Rilievi nuovi

### M1: «un congrega» (`n5b-01` `skull-fairy`, 3 volte)
- **Cosa:** la sostituzione di «sabba» con «congrega» ha lasciato gli accordi al maschile:
  - «si uniscono a **un** congrega»;
  - «a cui **un** congrega di fate dei teschi può accedere»;
  - «unirsi solo a **un** congrega compost**o**».
- **Correzione:** «a una congrega», «una congrega di fate dei teschi», «a una congrega composta esclusivamente…».

### M2: 30 titoli «Variante di X: testo» con i due punti
- **Dove:** `n5b-01` (13), `n5b-02` (1), `n5b-03` (12), `n5b-04` (4). Esempi:
  - «Variante di valchiria: scelte dei caduti…»;
  - «Variante di draugr maschio: cadaveri risorti…»;
  - «Mummia guardiana elite: la maggior parte…»;
  - «Demone babau elite: il babau è…».
- **Perché:** tutti gli altri lotti uniti sono stati convertiti alla forma «Variante di X. Testo»: la base `e7b81530c` ha 0 «Variante…:». La guardia del titolo, se controlla anche questi file, va in rosso.
- **Correzione:** «Variante di valchiria. Scelte dei caduti…», con la maiuscola dopo il punto, come nel 6a e nel 6b.
- **Insieme:** «elite» → «élite», la grafia italiana usata dal 6b («Herexen élite.», «Dezullon debole.»). Nel 5b ci sono 12 «elite».

### B1: «alcuni bruti» rimasto in `bhanyada-behemoth`
- **Cosa:** l'inglese dice *some behemoths*. La resa della tabella è «Behemoth Bhanyada».
- **Correzione:** «anche se alcuni behemoth hanno una profusione di mani…».
- «Un bruto afziaka» in `afziaka-brute` e «i bruti e golosi augnagar» in `nydazuul` vanno bene: lì «bruto» è il nome della creatura o un aggettivo.

### B2: errori di accordo e di nome rimasti
- `n5b-03` `wrath-riot`: «formare **una** tumulto dell'ira» → «formare **un** tumulto dell'ira».
- `n5b-01` `skull-fairy`: «Nube Fetida» → **«Nube Maleodorante»**, il nome dell'incantesimo nell'app (`spells.it.json`). È già usato 2 volte nel lotto.
- Fuori lista, `n5a-01` `thylacine` e `brush-thylacine`: «fanno la parte di una sorta di babau» (*a sort of bogeyman role*) → «una sorta di spauracchio». Dopo la decisione Bogeyman = Spauracchio, «babau» qui fa pensare al demone.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`;
- `node r535/itgrep.cjs`, `itcount.cjs`, `showLot.cjs` su `46eb098e5`;
- `git grep -c` dei titoli «Variante…:» sul 5b e sulla base.

## Non verificato
- Nessun test eseguito: non ho lanciato la guardia del titolo, quindi non so se il 5b la fa già andare in rosso.
- Non ho riletto le voci riallineate dal merge.
- Nessuna prova nel browser.
