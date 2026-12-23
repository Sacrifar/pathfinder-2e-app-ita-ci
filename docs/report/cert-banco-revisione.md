# cert-banco: rilievi della revisione della PR 788

Revisione fatta sulla punta `b3abc719a`. Correzioni nella stessa PR.

| Rilievo | Vero? | Verifica | Correzione |
|---|---|---|---|
| M1: cricchetto delle eccezioni senza lotto; inventario senza `ratchet.ts`, `ancestryFeatDeltas`, `dedications`, `boundaryLevels`, `stacking` | vero | I file esistono in `src/utils/__reference__/` e non erano citati | §1.1 (quattro righe), §2.4 e §2.6; `eccezioni.json` e il suo test nel lotto L4 (L5 aveva già tre voci) |
| M2: la prova non chiede il banco verde senza patch né un rosso pertinente | vero | Il protocollo contava qualunque rosso | Regole 3, 5 e 7 in `prova-metodo.md` |
| M3: B597 escluso con un motivo circolare | vero | L'esclusione era una mia stima su cosa il banco avrebbe visto | B597 di nuovo nel denominatore (60), previsione «forse»; «non può emergere» lo decide chi congela l'elenco |
| B1: la scheda montata a campione | vero | | §5 punto 4: se non è ogni livello, è un'eccezione dichiarata |
| B2: nessun posto per le «fughe» | vero | | §4, paragrafo «Fughe», e terza voce di L11 |
| B3: L7 e L8 dipendono dall'atteso esterno | vero | | Colonna «Dipende da» di L7 e L8 |
| B4: doppia strada del racket senza lotto | vero | | Terza voce di L6 |
| B5: congelamento senza prova; §3 letto dagli implementatori | vero | | `prova-metodo.md` a parte, congelamento con un commit |
| B6: B379, B380, B383 toccano forse Bardo o dedizioni | falso | Diff di `c17a55419` e `cff0b3179`: il ramo nuovo vale solo per le classi Stregone, Oracolo e Psichico; il Bardo aveva già 2 incantesimi di 10° rango; le dedizioni usano il ramo degli slot d'archetipo | Restano fuori, col motivo scritto nel perimetro |

La tabella dei bug è passata in `prova-metodo.md` senza modifiche alle 59 righe che c'erano (confronto a script); si aggiunge solo B597.
