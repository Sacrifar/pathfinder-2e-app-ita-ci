# QA finale fase 6 con sessione GM (browser integrato, 2026-11-15)

Coordinatore Coord-A, browser integrato con accesso Google dell'utente (account 1 = GM su localhost:5173, account 2 = giocatore su localhost:5198, personaggio seminato «QA Guerriero» dalla fixture `A-guerriero-rune-incorporate-L5.json`). Branch `lavoro/fase7-buff-alleati` 7690443c. Sessione di prova A0C38A44.

| # | Percorso | Esito | Osservato |
|---|---|---|---|
| S1 | Creare sessione GM, giocatore entra col codice | OK | Giocatore in roster con CA/CD; in iniziativa come PG |
| S2 | Incontri: «QA Imboscata» con 1 creatura (Goblin Warrior copiato dall'archivio) e 1 pericolo (liv. 1 semplice), Salva, «Avvia nella sessione» | OK | Messaggio al singolare: «"QA Imboscata" avviato: 1 creatura aggiunta alla tabella, 1 pericolo caricato.»; pericolo nel riquadro della difficoltà (2 XP); Goblin −1 con gruppo 5 «non dà XP. Non è contata.» |
| S3 | Vista giocatore senza salute | OK | Goblin in iniziativa senza PF/CA/salute |
| S4 | GM: salute visibile ai giocatori + danno −4 (6 → 2/6) | OK | Il giocatore vede «◑ Grave», nessun numero |
| S5 | GM: condizione Spaventato 1 sul Goblin | OK | Il giocatore vede «Spaventato 1» |
| S6 | Larghezza della pagina sessione GM a ~634 px | OK | scrollWidth = clientWidth |

## Difetti
- **D1 (bassa)**: `/gm/monsters` aperto a freddo con sessione GM attiva mostra per qualche secondo «Accedi con Google» (barra laterale e riquadro Pannello Game Master) prima che arrivi lo stato di autenticazione; poi la sessione compare. File sospetto: componente del pannello sessione in GMMonstersPage / AuthContext (manca uno stato «caricamento auth»).
- **D2 (bassa, accessibilità)**: le caselle della sessione GM (Mostra tiri, salute, colonne del tracker) sono dentro `<label>` ma lo strumento di accessibilità le legge come «on»; da verificare con un lettore di schermo prima di correggere.
- Non è un difetto: `/gm` mostra la pagina 404 (al primo caricamento del dev server la pagina resta vuota per ~10 s mentre carica i moduli). Nel dev server lo stato «Accedi con Google» di D1 dura fino a ~10-15 s a freddo; in produzione da misurare.

## Delegati
- R5 risalita e R8 completo su mobile: Playwright, riserva-02 (non richiedono accesso), report `report-finale-R5-R8-mobile.md`.
