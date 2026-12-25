# Revisione #559, seconda passata: fuori lista B a `b8e5f18c2`

Il commit `b8e5f18c2` contiene il merge della base `7527efc01`, cioè con il 5c unito. Il ricontrollo è in sola lettura.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievi della prima passata
| Rilievo | Stato |
|---|---|
| M1 whitelist del mauler | **Chiuso.** In `glossario-whitelist.json` c'è la voce per `n5c-02.it.json` `entries/80/it`, regola `creature-allineamenti-vecchi`. `rulescan.cjs` su `b8e5f18c2`, con il 5c unito, trova 14 riscontri: tutti in whitelist (8 del mauler, `e05`, `l22`), 0 fuori |
| B1 postura di Jalmeray | **Chiuso.** In `feats.it.json` le 4 occorrenze dicono «Posizione di Cielo e Paradiso», come il nome del talento |

- Le altre regole nuove, sui dati con il 5c unito, danno 0 riscontri: gabbiere, bomba di colla, redcap, aeon, ennositi, Cavaliere Aquila, testi allineati ai nomi.

## Rilievo

### B1: «Sfida del Cielo e del Paradiso» contro «Sfida di Cielo e Paradiso» (preesistente, fuori lista)
- **Cosa:** il nome della sfida di Jalmeray compare in due forme, 3 volte ciascuna:
  - «Sfida del Cielo e del Paradiso» in `spells.it.json` ed `equipment.it.json`;
  - «Sfida di Cielo e Paradiso» (nella whitelist e nel glossario).
- **Correzione:** «Sfida di Cielo e Paradiso», come la postura.

## Nota
- Il motivo della whitelist del mauler dice ancora «Il file arriva con il sotto-lotto 5c: finché non è unito questa voce risulta obsoleta». Il 5c ora è unito: la frase si può togliere. È solo testo e non cambia il comportamento.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git diff --stat`, `git show`, `git grep`;
- `node r535/rulescan.cjs` su `b8e5f18c2`.

## Non verificato
- Nessun test eseguito: né `glossarioVietati.test.ts` né `caratteriSospetti.test.ts`.
