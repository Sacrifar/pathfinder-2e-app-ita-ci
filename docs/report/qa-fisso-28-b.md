# QA fisso prima del deploy, blocco B (QF-19…34)

## Esito

**16 righe: 16 OK, 0 KO, 0 NP, 0 ricette errate.** Fuori lista: 1 basso, 1 nota tecnica non indagata.

- Versione: `875614c5c4dc38b432d4392dc3cd58fcef813b8c`, ramo `claude/qa-fisso-28-b`.
- Ambiente: dev server Vite sulla porta 5193, senza login e senza sessione finta. Chromium via Playwright, un profilo nuovo per ogni riga, service worker bloccato.
- Viste: 1440×900 e 375×812 (`mobile:true`).
- Fixture: G5 (`qf/QF-guerriero-L5.json`), CH (`stampa-incantesimi-L9.json`), seminate con `replace: true`.
- Lo stato è sempre stato creato con i comandi dell'app. Ho letto il testo a schermo e guardato gli scatti di ogni riga.

## Righe

| Riga | Larghezza | Esito | Osservato |
|---|---|---|---|
| QF-19 | 1440 IT | OK | «Attacco: Spada d'Arme», +13, dado 16, totale 29. «Attacco: Spada d'Arme (2)», +8, dado 14, totale 22 |
| QF-20 | 375 EN | OK | «Damage Roll: Longsword», 1d8+4 slashing: dado 1, totale 5. Critico: «(1d8+4) ×2 = 22», dado 7. Altri 28 tiri di danno: la faccia del dado coincide sempre col numero letto dall'app |
| QF-21 | 1440 IT | OK | «Prova di Atletica», +11, dado 2, totale 13 |
| QF-22 | 1440 EN | OK | «Save Roll: Fortitude», +13, dado 12, totale 25 |
| QF-23 | 1440 IT | OK | CD 24, attacco +14, Deformazione del Vuoto 6d4. Dopo «Lancia» Benedizione: «Grado incantesimo 1» da 2/3 a 1/3, riga barrata |
| QF-24 | 375 EN | OK | «Spell Rank 1» 2/3, poi 1/3 dopo Bless, poi 3/3 con «Restore All Spell Slots» (avviso «Slots restored») |
| QF-25 | 375 IT | OK | Spaventato 1: CA 21, +12/+10/+9, Spada d'Arme +12/+7/+2, danno 1d8+4, «−» disattivato. Spaventato 2: CA 20, +11/+9/+8, +11/+6/+1. Tolto: numeri di G5 |
| QF-26 | 1440 IT | OK | CA 24 con «Scudo alzato (+2 CA)», poi 22. Tiri per colpire uguali prima, durante e dopo |
| QF-27 | 375 EN | OK | AC 24, «Shield Raised (+2 AC)», durezza 5, HP 20/20 |
| QF-28 | 1440 IT | OK | 66/78, uguale dopo la ricarica. Con +20: 78/78 |
| QF-29 | 375 EN | OK | Testata «78/78 (+5)». Con −8: 75/78 e PF temporanei 0 |
| QF-30 | 1440 IT | OK | Anteprima «66 → 78 / 78», conferma con «Esegui Riposo Lungo (8 ore)», poi 78/78 |
| QF-31 | 1440 IT | OK | «Guerriero Goblin», livello -1, CA 16, PF 6, +5/+7/+3, Affettacani +7 per 1d6 |
| QF-32 | 375 EN | OK | «Goblin Warrior», AC 16, HP 6, +5/+7/+3, Dogslicer +7 per 1d6. Larghezza della pagina 375 su 375 |
| QF-33 | 375 IT | OK | «Promemoria del GM» con «Penalità per attacchi multipli» (nessuna, −5, −10) e «Morte e Morente». Si chiude con × |
| QF-34 | 1440 EN | OK | «QF Ogre» resta dopo la ricarica con AC 18 e HP 30. L'eliminazione chiede «Delete “QF Ogre”? This cannot be undone.»; poi non c'è più, neanche ricaricando |

Nessuno scorrimento orizzontale nelle 16 righe. Console senza errori: solo l'avviso del browser su `apple-mobile-web-app-capable`.

## Ricette

Nessuna corretta: `docs/QA-FISSO.md` è invariato. In QF-25, dopo aver scelto Spaventato, si conferma con «Aggiungi condizione» in fondo alla finestra: la ricetta non lo dice, ma il passo è evidente.

## Fuori lista

- **Bassa.** Stato (Status), riquadro Armatura con la Cotta di Maglia: la riga delle penalità si divide in colonne strette e spezza le parole a metà («Penal/ità 0», «Furtivit/à -2», «Chec/k 0»). In italiano succede a 360, 375, 390 e 412 px; in inglese a 360, 375 e 390. A 1440 è su una riga sola. Elemento `.item-details.armor-penalties`, `src/components/desktop/DefensePanel.tsx:645`. Non trovata nel registro. Non confrontata con la versione in linea, quindi non so dire se è preesistente.
- **Nota tecnica, non indagata.** Aprendo e chiudendo la finestra dei dadi 16 volte di fila nella stessa pagina, la console avvisa «Too many active WebGL contexts. Oldest context will be lost.». I dadi si sono visti in tutti i 16 tiri. Non ho provato serie più lunghe.

## Non verificato

- Telefono fisico, tastiera virtuale, Firefox, build di produzione (provato il dev server).
- I dadi sono casuali: per i tiri ho controllato formula, modificatore e somma, non tutti i risultati possibili.

## Pulizia

Server e browser di questa sessione chiusi, porta 5193 libera. Nessun codice dell'app modificato.
