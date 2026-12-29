# QA fisso prima del deploy, giro 29, blocco B (QF-19…34)

## Esito

**16 righe: 16 OK, 0 KO, 0 NP, 0 ricette errate.** Nessun rilievo che blocchi il deploy, nessuna perdita di dati osservata nelle righe provate.

- Versione: `2d0e31f5f88706bb60d7cfd16cf9c3defe1d297f`, ramo `claude/qa-fisso-29-b`.
- Ambiente: dev server Vite sulla porta 5193, dati di gioco rigenerati prima dell'avvio, senza login. Un solo Chromium via Playwright, un contesto isolato per riga (quattro righe alla volta), service worker bloccato.
- Viste: 1440×900 e 375×812 (`isMobile`, touch).
- Fixture: G5 (`qf/QF-guerriero-L5.json`), CH (`stampa-incantesimi-L9.json`), seminate da zero a ogni riga.
- Stato creato solo con i comandi dell'app. Uno script unico confronta gli attesi; scatti guardati per i dadi e per 14 schermate.

## Righe

| Riga | Vista | Esito | Osservato |
|---|---|---|---|
| QF-19 | 1440 IT | OK | «Attacco: Spada d'Arme», +13, dado 5, totale 18. «Attacco: Spada d'Arme (2)», +8, dado 2, totale 10 |
| QF-20 | 375 EN | OK | Danno 1d8+4 slashing: dado 3, totale 7; dado 6, totale 10. Critico «(1d8+4) ×2»: dado 4, totale 16; dado 1, totale 10 |
| QF-21 | 1440 IT | OK | «Prova di Atletica», +11, dado 20, totale 31, scritta «Naturale 20!» |
| QF-22 | 1440 EN | OK | «Save Roll: Fortitude», +13, dado 10, totale 23 |
| QF-23 | 1440 IT | OK | CD 24, attacco +14, Deformazione del Vuoto 6d4. Dopo «Lancia» Benedizione: «Grado incantesimo 1» da 2/3 a 1/3 |
| QF-24 | 375 EN | OK | «Spell Rank 1» 2/3, 1/3 dopo Bless, 3/3 dopo «Restore All Spell Slots» |
| QF-25 | 375 IT | OK | Spaventato 1: CA 21, +12/+10/+9, Spada d'Arme +12/+7/+2, «−» disattivato. Spaventato 2: CA 20, +11/+9/+8, +11/+6/+1. Danno sempre 1d8+4. Tolto: numeri di G5 |
| QF-26 | 1440 IT | OK | CA 24 con «Scudo alzato (+2 CA)», poi 22. Attacchi uguali prima, durante e dopo |
| QF-27 | 375 EN | OK | AC 24, «Shield Raised (+2 AC)», durezza 5, HP 20/20 |
| QF-28 | 1440 IT | OK | 66/78, uguale dopo la ricarica. Con +20: 78/78 |
| QF-29 | 375 EN | OK | «78/78 (+5)». Con −8: 75/78 e PF temporanei 0 |
| QF-30 | 1440 IT | OK | Anteprima «66 → 78 / 78», dopo il riposo 78/78 |
| QF-31 | 1440 IT | OK | «Guerriero Goblin», livello -1, CA 16, PF 6, +5/+7/+3, Affettacani +7 per 1d6 |
| QF-32 | 375 EN | OK | «Goblin Warrior», AC 16, HP 6, +5/+7/+3, Dogslicer +7. Nessuno scorrimento orizzontale |
| QF-33 | 375 IT | OK | «Promemoria del GM» con «Penalità per attacchi multipli» (nessuna, −5, −10) e «Morte e Morente»; si chiude |
| QF-34 | 1440 EN | OK | «QF Ogre» resta dopo la ricarica con AC 18 e HP 30. L'eliminazione chiede conferma; poi non c'è più, neanche ricaricando |

Nessuno scorrimento orizzontale a fine riga in tutte le 16. Console senza errori né avvisi, tranne quello del browser su `apple-mobile-web-app-capable`.

Al primo passaggio sei righe (20, 27, 28, 30, 31, 32) risultavano da guardare per difetti dello script di prova (selettori ed espressioni di ricerca, blocco del mostro letto mentre caricava). Corretto lo script e non gli attesi, le sei righe sono state rifatte e sono OK.

## Ricette

Nessuna corretta: `docs/QA-FISSO.md` è invariato.

## Non bloccanti

Nessuno nuovo. Il rilievo basso del giro 28 (penalità dell'armatura con parole spezzate sul telefono) non si ripresenta a 375, in italiano e in inglese; 360, 390 e 412 non riprovati.

## Non verificato

- Telefono fisico, tastiera virtuale, Firefox, build di produzione (provato il dev server).
- I dadi sono casuali: controllati formula, modificatore e somma dei tiri fatti, non tutti i risultati possibili.
- L'avviso «Too many active WebGL contexts» del giro 28 (16 aperture di fila della finestra dei dadi): serie lunga non ripetuta.

## Pulizia

Server fermato per PID, porta 5193 libera, Chromium chiuso. Nessun profilo creato su disco; tolta la cache `deps` di Vite di questo worktree. Nessun codice dell'app modificato.
