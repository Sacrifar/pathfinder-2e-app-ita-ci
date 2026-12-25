# Fix dei due rilievi del ricontrollo QA di #303 (report `docs/report/qa-303.md`, PR #304)

Branch `claude/fix-qa-303` da `origin/lavoro/migliorie-6` (fda692f4a). Solo CSS.

## 1. Righe dei mostri alte due linee a 1440
La riga utile (`.gm-combatant-line`) è di 712 px (la colonna di 766 non è la riga). Con le misure del QA servivano 730 px, 776 col nome lungo.

Sotto **800 px di larghezza dell'elenco dei combattenti** (container query `gm-tracker` su `.gm-combatant-list`, solo sopra 767 px di finestra):
- il blocco del nome scende fino a 130 px (ellipsis come prima);
- «Dai il turno» mostra solo l'icona: il testo resta nel DOM, nascosto solo alla vista (resta il nome accessibile), e il `title` c'è come prima. Sotto 767 px era già così;
- lo spazio tra gli elementi della riga passa da 10 a 6 px.

Caso peggiore con le larghezze del QA: 130 + 235 + 107 + circa 190 + 18 = circa 680 px su 712. La parola «Condizione» resta (UX-05).

**Compromesso**: a 1440 la parola «Dai il turno» non si vede più (icona con bersaglio e `title`). Da 800 px di elenco in su torna visibile.

Container query e non media query: conta la larghezza della colonna, non quella della finestra. Il contenimento sull'elenco non tocca il riquadro «Condizione» (`ConditionBrowser` è in un portale); il riquadro PF resta assoluto rispetto alla riga.

**La larghezza della colonna non dipende dall'elenco** (con il contenimento l'elenco non contribuisce più alla larghezza degli antenati), verificato nel CSS: nel pannello del combattimento le tracce di `.gm-combat-workspace` sono `minmax(0, 58fr) minmax(0, 42fr)` da 1100 px, `minmax(420px, 1.4fr) minmax(360px, 1fr)` sotto, `minmax(0, 1fr)` sul telefono (`gm-monsters.css`); `/gm` e la vista del giocatore (`SharedInitiativeTable`) stanno in blocchi (`.gm-session`, larghezza massima 1000 px).

## 2. Campo PF fuori dal riquadro a 375
Nella riga con condizioni il riquadro PF è largo circa 120 px, ma il campo di testo non scende sotto la sua larghezza intrinseca (`min-width: auto`) e copriva «CA». In `gm-mobile.css`: `min-width: 0; max-width: 100%`. Nelle righe senza condizioni il campo ora sta accanto a «− Danno» invece che su una riga propria.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Ogni regola è nel file di quella che deve battere, senza `!important`.
- Pagina di prova: markup vero di `SessionPanel` (renderToStaticMarkup, vista GM) più `design-tokens.css`, `index.css`, `desktop.css`, `gm-session.css`, `gm-mobile.css`, servita dal dev server; larghezza della colonna scelta perché la riga misuri **712 px**, il valore della pagina vera. «Prima» = CSS di HEAD. Non è la pagina GM vera: lì i testi risultano qualche pixel più larghi (margine usato nel calcolo sopra).
- 1024 = colonna di 864 px; 1920 simulato con colonna di 1100 px. Per 375 le classi del GM mobile, con il riquadro PF aperto togliendo `hidden`.
- Righe: mostro con «Accecato» (turno corrente), mostro col nome lungo senza PF, «QA Goblin», giocatore.

| elemento | 1440 prima | 1440 dopo | 1024 prima | 1024 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|---|---|
| riga utile | 712 | 712 | 842 | 842 | n.a. | n.a. |
| altezze righe (Accecato, lungo, Goblin, PG) | 76, 76, 76, 44 | 76, 44, 44, 44 | 44, 44, 44, 44 | 44, 44, 44, 44 | non toccate | non toccate |
| pulsanti della riga col nome lungo | 251 | 187 | 251 | 251 | invariati | invariati |
| riquadro PF con condizioni (x) | | | | | 8–129 | 8–129 |
| campo PF con condizioni (x) | | | | | 17–190 | 17–120 |
| campo CA con la sua etichetta (x) | | | | | 137–210 | 137–210 |

A 1100 px di colonna le righe sono 44 px prima e dopo. Passaggio della soglia (CSS nuovo): elenco 716, 734, 766, 800, 802, 820, 864, 1100 px, nessuna riga trabocca; le tre righe senza condizioni sono sempre a 44 px. A 700 px di elenco lo stesso. Il nome lungo ha 72 px a 700, 106 a 734, 172 a 800, 98 a 802 (torna la scritta).

Riquadro PF a 1440, tre mostri: x 377–723, dentro la riga (11–723) e davanti alle righe sotto (`elementFromPoint`). Nella prova l'ultima riga era un giocatore: il riquadro di un mostro in **ultima** riga, che sporge sotto l'elenco, non è misurato. Per questo l'elenco ha `position: relative; z-index: 1` (aggiunto dopo le misure; non cambia l'impaginazione): resta davanti a quello che lo segue e sotto la barra del turno.

## Da ricontrollare nel browser
- GM 1440×900: righe senza condizioni alte **44 px**, anche col nome lungo (con ellipsis; nella pagina di prova al nome restano 106 px, nella vera forse una ventina in meno); «Dai il turno» solo icona, con il suggerimento al passaggio del mouse; nessuno scorrimento orizzontale.
- Stessa vista: la riga con una condizione resta su **due linee** (76 px nella pagina di prova; il QA misura 88 px le righe a due linee nella pagina vera): con il chip servono circa 723 px su 712.
- GM 1440: riquadro PF di un mostro in **ultima riga**: davanti a «Colonne del tracker» e ai tiri, con i pulsanti cliccabili. Scorrendo, il riquadro aperto passa sotto la barra del turno (prima ci passava sopra).
- GM 1024×768 e 1920: righe a **44 px** come prima; a 1920 «Dai il turno» scritto per intero (a 1024 lo è se l'elenco supera 800 px, come nella prova a 864).
- GM 1440: riquadro PF aperto sulla riga col nome lungo e sull'ultima: dentro la colonna e sopra le righe sotto; «+ Condizione» apre ancora il suo riquadro a tutto schermo.
- GM 375: riquadro PF su una riga con condizioni: campo dentro il riquadro (bordi a 9 px), «CA» scoperto.

## Non verificato
La pagina GM vera con una sessione; browser diversi da quello del pannello; il pulsante «Imposta PF» è alto 23 px contro i 30 degli altri a 375 (com'era prima, non toccato).

## Test visti rossi prima del fix
Nessun test: sono due difetti di sola impaginazione, che happy-dom non calcola. Il «prima» è nella tabella: le tre righe a 76 px a 1440 e il campo 17–190 in un riquadro 8–129 a 375.

## Checklist
1. **Test rosso prima del fix**: n.a. per i test (vedi sopra), riprodotti nelle misure.
2. **Stringhe in entrambe le lingue**: n.a.
3. **Nomi inglesi nell'interfaccia italiana**: n.a.
4. **Slug e `_id`**: n.a.
5. **Livello**: n.a.
6. **Righe inerti nel pannello situazionale**: n.a.
7. **Dati calcolati non salvati**: n.a.
8. **Desktop e mobile**: sì: regole nuove solo sopra 767 px (rilievo 1) e solo con le classi del GM mobile (rilievo 2).
9. **Doppia applicazione**: n.a.
10. **Il report dice quello che fa il codice**: sì.
11. **Regola dal manuale**: n.a.
12. **Advisor**: sì: ha chiesto di verificare nel CSS che la colonna non dipenda dall'elenco e l'ordine di sovrapposizione del riquadro PF.
13. **Estensione ad altri oggetti**: sì: il campo PF è lo stesso per tutte le righe dei mostri.
14. **Test di tutta l'area**: sì: i test di `SessionPanel`, `CombatantStatsEditor`, `CombatantConditions`, `GMEffectApplyPopover`, `GMAddCreaturePopover`, `testResetModulesScan` e `spellshapeAreaCell` (15 file, 120 verdi); `test:guardie` verde (45, 9 e 1 file); `check:delegato` VERDE (area SALTATA, senza `--allow`).
15. **Tutte le strade dello stesso dato**: n.a. (nessun dato cambiato).
16. **Collisioni e doppioni**: sì: cercati `gm-combatant-list`, `gm-set-turn-btn`, `gm-set-turn-label`, `container-type`, `@container`: il solo altro contenitore è `spell-rows` (nome diverso, altra area). `.gm-set-turn-label` è già nascosto allo stesso modo in `gm-mobile.css`. `.gm-hp-popover input` ha regole in `gm-session.css` (base e sotto 767 px): quella nuova ha specificità più alta e aggiunge solo `min-width` e `max-width`. Effetti del contenimento: l'elenco diventa un contesto di impilamento, quindi lo `z-index: 25` del riquadro PF vale solo al suo interno (l'elenco ha `z-index: 1`; la barra del turno, `z-index: 10`, sta sopra); sulla larghezza vedi il punto 1.
