# Fix QA n262: Tattiche del Comandante e Flessibilità del Guerriero

## Esito
Fatti i tre punti del brief. Branch `claude/fix-qa-n262-tattiche`, base `origin/lavoro/migliorie-6` (`1453c96aa`). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/608. `check:delegato` verde; `test:guardie` rosso per un solo test già rosso sulla base (sotto).

## File e comportamento
| File | Cosa cambia |
|---|---|
| `src/styles/tactics-panel.css` | T1: la regola del tasto Prepara/Rimuovi dà colore **e** fondo (`transparent`, sotto c'è la carta bianca). A 375 batte il fondo scuro di `:where(.mobile-character-sheet) button`; a 1440 il valore calcolato è quello di prima. |
| `src/utils/commanderTactics.ts` | `formatTacticActions`: parole intere («1 Azione», «2 Azioni»; «1 Action», «2 Actions»). L'inglese era già giusto. |
| `src/styles/fighter-modal.css` | `:where(.fighter-modal-content) .temp-feat-select` largo quanto la sua carta (`width`/`max-width: 100%`). |
| `src/utils/commanderTactics.test.ts` (nuovo) | 1, 2, 3 azioni, gratuita e reazione, nelle due lingue. |
| `src/components/desktop/classiCondiviseModali.test.ts` | Due test: il tasto Prepara dichiara il fondo e ha contrasto ≥ 4,5:1; il menu della Flessibilità ha `width: 100%`. |

Altri lettori controllati: `formatTacticActions` è usata solo da `CommanderModal.tsx` (carte «Tattiche», due punti); `TacticsPanel` disegna l'icona delle azioni, non il testo. `.prepare-toggle` e `.temp-feat-select` hanno un solo componente ciascuno (`TacticsPanel`, `FighterModal`).

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/commanderTactics.test.ts src/components/desktop/classiCondiviseModali.test.ts` (2 fork): 73 verdi.
- Browser su 5195, 1440 e 375, italiano (fixture `Q21a-comandante-L5` con quattro tattiche, `Q28-guerriero-spunte-bersaglio-L18`); dati di prova rimossi e server spento.
- `check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (area, tipi, lint, fixture, test dei file cambiati).
- `test:guardie`: ROSSO per **un solo test già rosso sulla base**, 606 s. Principale 451 s (4496 verdi, 1 rosso), audit verde (160), isolati verde (7).
  - Rosso: `src/i18n/distanzeInMetriIt.test.ts` › «a schermo: l'Eidolon elementale d'acqua ha le Velocità in metri» (riga 221). Si aspetta «Velocità di nuotare di 7,5 m», ma il testo della base dice «Velocità di nuoto» da `c34df43dc` (già nella base). Né il test né il testo sono nel mio diff: non l'ho corretto. Basta cambiare quell'attesa in «Velocità di nuoto di 7,5 m».

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì, test su IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun testo nuovo.
4. Slug e `_id`: n.a., nessun rilevatore.
5. Livello: n.a., nessun effetto per livello.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, misurati 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., difetti di aspetto e di plurale.
12. Advisor: sì, una volta prima di scrivere.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i due file che citano classi e funzione toccate; il resto lo copre `test:guardie`.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix
- `src/utils/commanderTactics.test.ts` › «1: singolare e plurale in italiano e in inglese» (riceveva «1 Azion»).
- `src/components/desktop/classiCondiviseModali.test.ts` › «tactics-panel.css: il tasto Prepara prende colore e fondo dalla stessa regola».
- `src/components/desktop/classiCondiviseModali.test.ts` › «fighter-modal.css: il menu della Flessibilità sta nella sua carta».

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole messe in `tactics-panel.css` (CSS proprio del pannello sulla scheda) e `fighter-modal.css` (finestra del Guerriero, con `:where` sul contenitore: il tetto della guardia non cresce).
- Elementi toccati: `.tactics-panel .prepare-toggle` (scheda, Azioni → Tattiche), `.temp-feat-select` (finestra del Guerriero → Flessibilità).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.prepare-toggle` | 16×19,2, fondo trasparente, 10,98:1 | 16×19,2, fondo trasparente, 10,98:1 | 44×44, fondo `#1a1a1a`, **1,58:1** | 44×44, fondo trasparente, **10,98:1** |
| `.temp-feat-select` | 396×46,4 in carta da 340,4 | 314,8×46,4 | 252×46,4 in carta da 277,6 | 252×46,4 |
| `.modal-content` del Guerriero (scroll / visibile) | **794 / 758** | 758 / 758 | 367 / 367 | 367 / 367 |

A 375 il tasto resta con il bordo scuro del telefono (`#333`), ora attorno a una stella scura su carta bianca.

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| Fixture `Q21a-comandante-L5`, 375 e 1440 | Piano → «Tattiche base»: scegli Coordinare le Manovre, Ritirata Difensiva, Radunarsi a Me!, Addestramento Alpinistico. Linguetta «Azioni» → Tattiche; tocca la stella di una carta, poi di nuovo. | Stella scura ben leggibile su carta bianca, preparata (stella con spunta) o no (stella vuota). A 375 tasto 44×44 con bordo scuro, senza fondo scuro. A 1440 come prima. |
| Stesso personaggio, 1440 | Clic su «Comandante» sotto il nome → linguetta «Tattiche». A 375: «Privilegi e scelte di classe». | «1 Azione» e, per Ritirata Difensiva, «2 Azioni»; mai «Azion». In inglese «1 Action», «2 Actions». |
| Fixture `Q28-guerriero-spunte-bersaglio-L18`, 1440 e 375 | Clic su «Guerriero» sotto il nome (375: «Privilegi e scelte di classe») → «Flessibilità»; scegli un talento nello Slot 1 e uno nello Slot 2. | I due menu stanno dentro la loro carta; nessuna barra di scorrimento orizzontale, anche con i talenti scelti. |

## Non verificato
- La scelta di un talento nei due slot con la barra assente è stata guardata solo a menu vuoto (la larghezza non dipende dalla voce scelta: è `100%`).
- Suite completa, tipi, build e audit: del coordinatore.

## Advisor
Due consultazioni.
1. Prima di scrivere: ha fatto prendere le misure «prima» e chiedere nel test il fondo del tasto (il test che c'era dava per scontato il bianco, e passava anche col difetto).
2. Prima di chiudere: fix confermati; solo ritocchi al report.

## Candidato hook
Candidato hook: misurare nel browser dopo una modifica CSS senza riavviare Vite (ha servito il CSS vecchio, lezione già scritta in `LEZIONI-AGENTI.md`) → riavvio del server e controllo con `curl localhost:<porta>/src/styles/<file>.css`.
