# Fix del QA dell'ondata 1 (DIF-1, DIF-2, DIF-3)

## Esito
I tre difetti bassi di `qa-ondata1.md` sono corretti. Branch `claude/fix-qa-ondata1`, base `origin/lavoro/migliorie-6` (3437c69de).

## File e comportamento
**DIF-1** («Disable Hazard» nel «solo se» del Marchiato dalla Maledizione)
- `disable-hazard` è un'opzione di tiro senza nome nei dati, e il pannello mostrava lo slug. Nuova chiave `situational.situation.disable-hazard` in `it.ts` e `en.ts`: «Disattivare un pericolo» (le parole della descrizione italiana del background) e «Disable Hazard». Nessun nome nuovo.
- La usa solo il background Curse-Marked.

**DIF-2** (in stampa «Blocco con lo Scudo» due volte)
- La casella di un livello unisce i talenti gratuiti e i privilegi. `printLevels.ts` ora non ripete tra i talenti gratuiti quello che ha lo stesso nome di un privilegio della riga: resta il privilegio, come nel piano e in «Privilegi speciali». I talenti di retaggio non sono toccati. A schermo non cambia niente.
- Il doppione non era solo di Guerriero, Campione e Custode: il test su tutte le classi l'ha trovato anche per Comandante, Druido, Esemplare e Forgiarune. Corretti insieme.

**DIF-3** (al Warrior of Legend resta il privilegio)
- Nuova `getOwnedClassFeatures` in `fighterWarriorOfLegend.ts`: i privilegi che il personaggio ha davvero. La leggono il piano dei livelli (desktop e «Privilegi speciali» a 375: `levelSections.ts`), la stampa (`printLevels.ts`), `getReachedClassFeatures` (`activeRules.ts`) e i prerequisiti (`prereqValidator.ts`).
- **In più, stessa voce:** i prerequisiti consideravano posseduto Blocco con lo Scudo (per esempio per Bastion Dedication), per due strade: il nome del privilegio e la sua regola `GrantItem`. Ora no, a meno che il talento sia stato preso a mano.
- `classFeatureGrantedFeats.ts`: tolta l'eccezione dedicata al Warrior of Legend, diventata un doppione del filtro (il test che la copriva è verde, ed è rosso senza il filtro).

Regola verificata: *War of Immortals*, «Warrior of Legend Adjustments» (txt r. 3126): «You don't gain Shield Block as a class feature.»

Il filtro va per nome del privilegio e vale solo per un Guerriero con il Warrior of Legend. La pagina «Sfoglia» delle classi mostra la classe in generale e non cambia.

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`: ok.
- Test mirati (stampa, piano, prerequisiti, regole attive, pannello situazionale, fixture QA): 34 file, 2222 test verdi, 11 saltati.
- Gli altri file di test che leggono il Warrior of Legend e i lettori di `getReachedClassFeatures`: 32 file, 1980 test verdi, 1 saltato.
- test:guardie: esito verde (63 + 12 + 1 file; 3709 + 159 + 2 test, 11 saltati).
- `npm run audit:effects`: verde, 61 file.
- `check:delegato` (senza `--audit`, `--allow` con gli 11 file): VERDE.

**Origine di DIF-3** (il QA l'aveva lasciata aperta): preesistente nel piano, nella stampa e nei prerequisiti, che leggevano i privilegi della classe senza filtro; il lotto 1C aveva escluso solo il talento.

## Checklist
1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: sì.
3. Nomi inglesi nell'interfaccia italiana: tolto quello di DIF-1.
4. Slug e `_id`: il confronto in stampa passa da `getFeatById`, che accetta entrambi.
5. Livello: il filtro non cancella niente; togliendo l'archetipo di classe il privilegio torna (test già presente sul talento).
6. Righe inerti nel pannello situazionale: nessuna riga nuova.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: stessa fonte (`levelSections`); da guardare nel browser.
9. Doppia applicazione: tolta in stampa.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì per DIF-3; DIF-1 e DIF-2 non cambiano regole.
12. Advisor: sì (sezione «Advisor»).
13. Estensione ad altri oggetti: DIF-2 vale per tutte le classi (test su tutte, al 20°, senza specializzazioni scelte; le classi che hanno il doppione lo hanno al 1°).
14. Test di tutta l'area: gruppo mirato e `test:guardie`.
15. Tutte le strade dello stesso dato: piano, 375, stampa, regole dei privilegi, prerequisiti.
16. Collisioni e doppioni: la chiave nuova non esisteva.

## Test visti rossi prima del fix
- `optionalRollLabelIt.test.ts` › disable-hazard atom label (Curse-Marked)
- `classFeatureGrantedFeats.test.ts` › stampa, Fighter, Champion e Guardian, in italiano e in inglese (6 test)
- `classFeatureGrantedFeats.test.ts` › stampa: nessuna classe scrive due volte lo stesso nome nella casella di un livello
- `classFeatureGrantedFeats.test.ts` › Warrior of Legend (it) e (en): niente privilegio nella stampa e nel piano
- `classFeatureGrantedFeats.test.ts` › Warrior of Legend: il talento preso a mano si stampa una volta
- `classFeatureGrantedFeats.test.ts` › Warrior of Legend: il prerequisito «Shield Block» non è soddisfatto dalla classe. La prima versione usava un talento senza prerequisiti, quindi il suo primo rosso non valeva: l'ho rivisto rosso con Bastion Dedication, spegnendo il filtro.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- DIF-1: Umano con «Marchiato dalla Maledizione», pannello situazionale → modificatori opzionali, riga spenta e accesa, 1440 e 375: il «solo se» dice «Disattivare un pericolo».
- DIF-2: Guerriero, Campione, Custode (e se si vuole Druido) di 3°, «Stampa / Salva come PDF», pagina 2, riga del 1°: «Blocco con lo Scudo» una volta.
- DIF-3: Guerriero di 3° con Warrior of Legend: niente «Blocco con lo Scudo» nel piano (1440 e 375), in «Privilegi speciali» a 375, in stampa; Bastion Dedication risulta senza prerequisito. Tornando Guerriero normale ricompare tutto.

## Non verificato
Prova nel browser. `qa:flussi` e `qa:lingua-layout` non lanciati. Il doppia classe con un Guerriero Leggendario non è provato.

## Advisor
Una consultazione, a correzioni scritte e prima del commit: chiesti i test degli altri lettori e `audit:effects`, per il nuovo filtro in `activeRules.ts`. Fatti entrambi.

## Candidato strumento
Nessuno.

## Decisioni richieste
Nessuna.
