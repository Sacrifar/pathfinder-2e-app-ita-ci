# Revisione #556, seconda passata: sotto-lotto 5c a `612c47a1a`

Branch `claude/testi-creature-5c`. Commit nuovi:
- `d7538e0e3`: merge della base;
- `612c47a1a`: correzioni della #556.

La revisione è in sola lettura.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievi della #556
| Rilievo | Stato a `612c47a1a` |
|---|---|
| M1 titoletti senza punto | **Quasi chiuso:** da 48 a 3 (B1). Campione di 12 titoletti confrontato con l'inglese (*Ethereal Sprite*, *Sprite Collections*, *Highhelm Propaganda*, *Early Hatching*…): titolo identico, punto e maiuscola dopo. «Spiritello Etereo. Gli…», «Collezioni di spiritelli. Gli…», «Propaganda di Highhelm. Gli…», «Schiusa precoce. Un…», «Quel cappello insanguinato. Anche…», «Varianti di burattinaio. Il…», «Dissolvenza d'ombra. Gli…», «Salvezza. Le…», «Cacciatori di resti. Quando…», «Guardiani dell'Ossario. Le…», «Serie di sentinelle. Le…», «Saltatori di Crepacci. Le…» |
| M2 redcap | **Chiuso:** 0 «redcap»; 9 «berretto rosso / berretti rossi» in `redcap-cavalry` |
| B1 Fangwood | **Chiuso:** «Le fate del Fangwood settentrionale» |
| B2 Forgia Oscura | **Chiuso:** «Droskar, Maestro della Forgia Oscura» (2) |
| B3 elenco del mauler | **Chiuso:** «Incantesimi Innati. Come una bambola…» e poi «Legale Buono: Guarigione; Neutrale Buono: Salto; … Caotico Malvagio: Danno» |
| Squamagranito | **Chiuso:** tabella `lotto-3` «Squamagranito Uomo Serpente», coerente con «Aapoph Squamagranito»; `n5c-02` 4 «squamagranito», 0 «scagliagranito» |
| Overclock | **Chiuso:** «diventa Velocizzato per 3 round», «Questa condizione di Velocizzato…»; testo invariato per il resto |
| greedspawn | Ora «deformazione della carne», dopo il merge |

- Il resto del diff di parole sono frasi riallineate dal merge: `barcumbuk`, `ysondkhelir`, `fazil`, `voxnia`, `corrupted-blade-spirit`.
- I due cambi segnalati da `wdiff` nel testo di capacità sono un falso allarme dello script: i testi di capacità non hanno `id`. Il diff reale tocca solo Overclock.

## Rilievo

### B1: tre titoletti rimasti senza punto
- `n5c-03` `xulgath-ravening`: «Il potere della suggestione Le orde fameliche…» (*The Power of Suggestion*) → «Il potere della suggestione. Le orde…».
- `n5c-04` `knight-of-malice`: «Una fonte di malevolenza Mentre gli altri signori delle rune…» (*A Source of Malice*) → «Una fonte di malevolenza. Mentre…».
- `n5c-04` `erzgeist`: «La rabbia di un erzgeist Gli erzgeist si aggrappano…» (*An Erzgeist's Anger*) → «La rabbia di un erzgeist. Gli erzgeist…».
- Il riscontro di `notitle.cjs` in `sporeborn-myceloid` («Creare Non Morti») è un falso positivo.

## Da sapere
- Il 5c non ha ancora la voce di whitelist per `n5c-02` entries/80, l'elenco per indole del mauler.
  - È corretto che manchi: la regola `creature-allineamenti-vecchi` arriva con la #559, che non è ancora nella base.
  - Va aggiunta con la #559, oppure al merge del secondo dei due, altrimenti la guardia va in rosso (M1 della #559).

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git show --stat`, `git diff` del commit;
- `node r535/notitle.cjs`, `itgrep.cjs`, `showLot.cjs`, `wdiff.cjs`, `rewrites.cjs`;
- `git grep` delle tabelle e della whitelist.

## Non verificato
- Nessun test eseguito.
- Ho confrontato con l'inglese 12 dei 57 titoletti convertiti.
- Nessuna prova nel browser.
