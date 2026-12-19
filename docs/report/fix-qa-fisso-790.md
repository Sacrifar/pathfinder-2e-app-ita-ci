# Correzioni della revisione di #790 (QA fisso)

Revisione sulla punta `b7b56282a`. Rilievi: 1 medio, 7 bassi, 3 cosmetici. **10 veri e corretti, 1 falso (B4).**

| Rilievo | Esito | Prova | Correzione |
|---|---|---|---|
| M1 QF-40 | vero | `closeSession` (`gmSession.ts`) scrive solo `closed: true`; `gm.sessionClosedNotice` dice «You can leave…» | Atteso: avviso al giocatore, tiro che resta sul dispositivo, scheda intatta |
| B1 Maestria del 5° | vero | La scheda di G5 offre «Gruppo di armi di maestria» non scelto; con maestro l'attacco sale di 2 | Scritto in «Fixture» e in QF-06 di non sceglierlo |
| B2 pagine della stampa | vero (mancava la fonte) | `PrintSheet.tsx`: pagine 1-3 fisse, `page4` (incantesimi) e `page5` (compagni) condizionali | QF-15 e QF-17 dicono da dove viene il numero |
| B3 QF-18 vaga | vero | `print-pdf.mjs` su MR segnala «+N altri» solo nei Colpi | Riquadro nominato e criterio sul taglio |
| B4 «Compra (1 mo)» non è un'etichetta | **falso** | `WeaponsPanel.tsx:1024` rende `actions.buy` + « (prezzo mo)»; il pulsante è stato cliccato a schermo con il nome «Compra (1 mo)» | Nessuna |
| B5 QF-05 secondo talento | vero | La riga non lo nominava | «Vicious Swing» (`feats/class/fighter/level-1/vicious-swing.json`) |
| B6 QF-36 «annota il nome» | vero | La copia dall'archivio resta in inglese (`GMCreatureBrowser.handleCopy`, `nameIt: ''`); `shownEntryName` la traduce solo per chi legge in italiano | GM «Guerriero Goblin», giocatore «Goblin Warrior» (non visto nel browser: blocco C) |
| B7 nessuna guardia su G5 | vero | `qaFixtures.test.ts` legge solo le specifiche `Q*` | Nuovo `src/utils/qaFissoFixture.test.ts`: numeri di G5 al 5° e al 4° (2 test verdi) |
| C1 scelte vuote di G5 | vero | La scheda mostra «15 scelte da fare» | Dichiarate come attese |
| C2 QF-37 ambigua | vero | Lettura della riga | Riformulata |
| C3 «Proposta, da confermare» | vero, decisa | Messaggio del coordinatore del 2026-12-14 | Tolta la parola «proposta»; regole a nome del coordinatore |

Non eseguiti: browser per questo giro di correzioni, `tsc`, lint, guardie (restano alla CI).
