# Revisione #555, terza passata: sotto-lotto 5b a `f1f15065a`

Commit `f1f15065a`: una congrega, «Variante di X. Testo», élite, behemoth, Nube Maleodorante, spauracchio in `n5a-01`. È sopra il merge `099355b43`.

La revisione è in sola lettura. Come chiesto, non conto i conflitti fra 5b e lotto 6.

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi della seconda passata
| Rilievo | Stato |
|---|---|
| M1 «un congrega» | **Quasi chiuso:** «a una congrega», «una congrega di fate dei teschi». Resta l'accordo di B1 |
| M2 «Variante di X: testo» | **Chiuso:** 0 «Variante…: ». Le «elite» sono diventate **élite** (13), anche nella prosa, per esempio «acquirenti d'élite» |
| B1 behemoth | **Chiuso:** nessun «alcuni bruti» |
| B2 tumulto / Nube | **Chiuso:** nessun «una tumulto», nessuna «Nube Fetida» |
| Fuori lista spauracchio (`n5a-01`) | **Chiuso:** `thylacine` e `brush-thylacine` dicono «una sorta di spauracchio» |
| Titoletti interni senza punto | 0 (`notitle.cjs`) |

## Rilievi

### B1: «una congrega composto» (`n5b-01` `skull-fairy`)
- **Cosa:** «Una fata dei teschi può unirsi solo a una congrega **composto** esclusivamente da altre fate dei teschi».
- **Correzione:** «composta».

### B2: 7 titoli di variante di un'altra forma, ancora con i due punti
- **Dove e come correggere:**

  | Voce | Ora | Correzione |
  |---|---|---|
  | `mummy-valet` | «Mummia guardiana élite: la maggior parte…» | «Mummia guardiana élite. La maggior parte…» |
  | `gluttondark-babau` | «Demone babau élite: il babau…» | «Demone babau élite. Il babau…» |
  | `guardian-of-the-faithful` | «Statua animata gigante élite: come…» | «Statua animata gigante élite. Come…» |
  | `urushil` | «Marilith élite: le marilith…» | «Marilith élite. Le marilith…» |
  | `drusilla` | «Huldra variante femmina: a prima vista…» | «Huldra variante femmina. A prima vista…» |
  | `voricose` | «Interlocutore velstrac variante maschio: gli interlocutori…» | «Interlocutore velstrac variante maschio. Gli interlocutori…» |
  | `ticktock` | «Sacrestano velstrac variante storykin maschio: i sacrestani…» | «Sacrestano velstrac variante storykin maschio. I sacrestani…» |

- **Perché:** la conversione ha preso solo i titoli che cominciano con «Variante». Nel 6b, già unito, la stessa forma ha il punto: «Herexen élite.», «Dezullon debole.».

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`;
- `node r535/itgrep.cjs`, `itcount.cjs`, `notitle.cjs` su `f1f15065a`;
- `git show` con `grep -c`.

## Non verificato
- Nessun test eseguito.
- Nessuna prova nel browser.
