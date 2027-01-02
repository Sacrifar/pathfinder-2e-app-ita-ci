# QA fisso prima del deploy, giro 36, blocco B (QF-19…34)

## Esito

**16 righe: 16 OK, 0 KO, 0 NP, 0 ricette errate.** Nessun rilievo che blocchi il deploy, nessuna perdita di dati osservata nelle righe provate.

- Versione: codice dell'app di `1b46b8f63` (`git diff --stat 1b46b8f63 HEAD -- src` vuoto), ramo `claude/vibrant-perlman-65cae4`, 2027-01-02.
- Ambiente: dev server Vite sulla porta 5192, senza login. Un solo Chromium via Playwright, un contesto isolato per riga, fino a quattro righe alla volta.
- Viste: 1440×900 e 375×812 (`isMobile`, touch).
- Fixture: G5 (`qf/QF-guerriero-L5.json`) e CH (`stampa-incantesimi-L9.json`), seminate da zero a ogni riga. Stato creato solo con i comandi dell'app.

## Righe

| Riga | Vista | Esito | Osservato |
|---|---|---|---|
| QF-19 | 1440 IT | OK | «Attacco: Spada d'Arme» +13, totale 16. «Attacco: Spada d'Arme (2)» +8, totale 15 |
| QF-20 | 375 EN | OK | Danno 1d8+4 slashing, totale 5. Critico «(1d8+4) ×2 = 20», totale 20 |
| QF-21 | 1440 IT | OK | «Prova di Atletica», +11, totale 16 |
| QF-22 | 1440 EN | OK | «Save Roll: Fortitude», +13, totale 16 |
| QF-23 | 1440 IT | OK | CD 24, attacco +14, Deformazione del Vuoto 6d4. «Grado incantesimo 1» da 2/3 a 1/3, uguale dopo la ricarica |
| QF-24 | 375 EN | OK | «Spell Rank 1» 2/3, 1/3 dopo Bless, 3/3 dopo «Restore All Spell Slots» |
| QF-25 | 375 IT | OK | Spaventato 1: CA 21, +12/+10/+9, Spada d'Arme +12/+7/+2, «−» disattivato. Spaventato 2: CA 20, +11/+9/+8, +11/+6/+1. Danno sempre 1d8+4. Tolto: numeri di G5 |
| QF-26 | 1440 IT | OK | CA 24 con «Scudo alzato (+2 CA)», poi 22. Attacchi uguali prima, durante e dopo |
| QF-27 | 375 EN | OK | AC 24, «Shield Raised (+2 AC)», durezza 5, HP 20/20 |
| QF-28 | 1440 IT | OK | 66/78, uguale dopo la ricarica. Con +20: 78/78 |
| QF-29 | 375 EN | OK | «78/78 (+5)». Con −8: 75/78 e PF temporanei 0 |
| QF-30 | 1440 IT | OK | Anteprima «66 → 78», dopo il riposo 78/78, uguale dopo la ricarica |
| QF-31 | 1440 IT | OK | «Guerriero Goblin», livello -1, CA 16, PF 6, +5/+7/+3, Affettacani +7 per 1d6 |
| QF-32 | 375 EN | OK | «Goblin Warrior», AC 16, HP 6, +5/+7/+3, Dogslicer +7. Nessuno scorrimento orizzontale |
| QF-33 | 375 IT | OK | «Promemoria del GM» con «Penalità per attacchi multipli» (nessuna, −5, −10) e «Morte e Morente»; si chiude |
| QF-34 | 1440 EN | OK | «QF Ogre» resta dopo la ricarica con AC 18 e HP 30. L'eliminazione chiede conferma; poi non c'è più, neanche ricaricando |

Nessuno scorrimento orizzontale a fine riga in tutte le 16. Console senza errori né avvisi. Lo script esclude dal controllo gli avvisi del browser su `apple-mobile-web-app-capable` e quelli grafici (GPU, WebGL).

Al primo passaggio cinque righe (25, 27, 28, 30, 33) risultavano da guardare per difetti dello script di prova: selettori e punto di lettura del testo. Corretto lo script e non gli attesi, le cinque righe sono state rifatte e sono OK.

## Ricette

Nessuna corretta: `docs/QA-FISSO.md` è invariato.

## Non bloccanti

Nessuno nuovo.

## Non verificato

- Telefono fisico, tastiera virtuale, Firefox, build di produzione (provato il dev server).
- I dadi sono casuali: controllati formula, modificatore e somma dei tiri fatti, non tutti i risultati possibili.
- Avvisi WebGL della finestra dei dadi, perché esclusi dal filtro della console.

## Pulizia

Server fermato, porta 5192 libera, Chromium chiuso. Nessun profilo creato su disco; tolta la cache `deps` di Vite di questo worktree. Nessun codice dell'app modificato.
