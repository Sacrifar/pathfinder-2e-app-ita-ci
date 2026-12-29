# Fix dei 4 rossi del giro completo sullo stato unito (#444-#449)

## Esito
Fatto: i 4 rossi sono corretti sul branch `claude/fix-giro-o3-g2`, creato da `lavoro/migliorie-6` locale (faf598bdc). La PR in bozza verso `lavoro/migliorie-6` mostra anche le unioni #444-#449, perché la base remota è ferma a ba402ebef.

## File e comportamento
1. **Istantanea strikeDamage** (`src/utils/__snapshots__/strikeDamage.json`): rigenerata con `-u`. Il diff contiene solo +149 righe, cioè la voce nuova `fixture:O3S1-guerriero-affilata-L13.json` della #449. Nessuna riga tolta, nessuna voce esistente cambiata (controllato con `git diff -U0`: 0 righe `-`).
2. **Regola CSS doppia** (`src/styles/gm-encounters.css`): `.gm-enclib-form > .gm-encounter-field` c'era due volte. Una era la regola globale L03, l'altra stava in `@media (max-width: 640px)` con `flex: 1 1 100%` (DIF-A2, #448). Ora la regola è una sola e ha in più `flex: var(--gm-enclib-field-flex, 0 1 auto)`. Il blocco a 640 px imposta la variabile su `.gm-enclib-form`, insieme al suo `align-items: stretch` già presente. Aspetto invariato:
   - sopra 640 px un campo normale ha il valore iniziale (0 1 auto). I campi `.gm-enclib-grow` («Nota» della creatura e «Nome» del pericolo) hanno 1 1 12rem, cioè il `flex` di `.gm-enclib-grow`, che dichiara anche la variabile.
   - sotto 640 px tutti valgono 1 1 100%, come prima. Nel blocco `@media` la variabile è impostata su `.gm-enclib-form, .gm-enclib-form > .gm-enclib-grow`, perché la dichiarazione propria del campo che cresce batte quella ereditata.
   - *Correzione della prima versione (revisione #450, media):* avevo scritto che nessun'altra regola imposta `flex` sul campo, ma è sbagliato. `.gm-enclib-grow { flex: 1 1 12rem }` lo imposta e, dopo l'unione, la regola del campo (0,2,0) lo batteva anche a 1440: «Nota» e «Nome» non arrivavano più fino al pulsante. Adesso `.gm-enclib-grow` dichiara anche la variabile.
   - La parte L03 del test `layoutAlte2r.css.test.ts` non è cambiata. Ho aggiunto un test nuovo («il campo che cresce … riempie la riga a ogni larghezza»).
3. **Prerequisiti inglesi nel FeatBrowser**:
   - *Dove è nato.* La causa sta in `src/utils/prereqValidator.ts`: lo split dei prerequisiti composti su « and » restituiva gli avvisi a pezzi e in minuscolo («you died», «returned as a ghost.»). La tabella delle rese (`prerequisiteFixedIt.ts` e `prerequisitePhrasesIt.ts`) usa come chiave il testo intero, quindi non li trovava. Le traduzioni dei 6 testi c'erano già tutte (approvate in T2: «arma da fuoco bestiale», «zombie guscio», «pugnale spettrale», posizioni elementali). Il testo inglese stava già nel dettaglio del talento. La R1 #445 (f41e58a19, «avviso del prerequisito in riga») lo ha portato anche nel `title` della riga, dove `testoIt` lo vede.
   - *Correzione.* Se **nessuna** parte è verificabile (ogni parte è soddisfatta e avvisa solo con il proprio testo), l'avviso diventa il prerequisito intero. Il chiamante lo riporta poi alla grafia del talento (riga 258) e la traduzione lo trova. Se almeno una parte è verificata o mancante, il comportamento resta quello di prima.
   - *Risultato.* Sulla scheda Q21b, in italiano, il title mostra per esempio «Non verificabile in automatico, controlla tu: sei morto e sei tornato come fantasma». Per Beast Gunner Dedication: «…: esperto in almeno un tipo di arma da fuoco; possiedi un'arma da fuoco bestiale e hai ucciso…».
   - Nessuna eccezione aggiunta e nessun termine nuovo.
4. **Lint 63 → 62** (`src/components/desktop/GMSessionManager.tsx`): tolto l'import di tipo `InitiativeEntry`, non usato. L'avviso è nuovo rispetto a ba402ebef: sulla base quel file aveva 0 avvisi, gli altri file del diff avevano gli stessi avvisi di prima.

Altri lettori controllati: FeatBrowser, riga (title dell'avviso) e dettaglio (riga 1004), entrambi con `localizePrerequisite` sugli avvisi. Ho lanciato i 44 file di test che usano `checkPrerequisites` / `localizePrerequisite` / `prereqUnverifiable`.

## Comandi eseguiti (con risultato)
- `npx vitest run src/styles/layoutAlte2r.css.test.ts`: 7/7 verdi.
- `npx vitest run src/utils/strikeDamageCaratterizzazione.test.ts -u`: 1 istantanea aggiornata, solo aggiunte.
- 44 file di test dell'area prerequisiti (elenco da grep), maxForks=2: 928/928 verdi.
- `npm run lint`: 62 avvisi, 0 errori (tetto 62).
- `npx tsc -b`: pulito.
- `npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts`: verde in 74 s, 10 passati (compreso «nessun difetto nuovo») e 3 saltati (i controlli `soloCompleto`, che girano solo in modalità completa).
- test:guardie: esito verde in 167 s (principale 63 file / 4276 test, audit 12 / 160, isolati 1 / 2).

## Checklist
1. Test rosso prima del fix: sì, 7 test nuovi in `FeatBrowserUnmetPrereq.test.tsx`, visti rossi prima della correzione.
2. Stringhe EN/IT: n.a., nessuna stringa nuova; le rese c'erano già.
3. Nomi inglesi nell'interfaccia italiana: sì, è proprio il fix (il test cerca frammenti inglesi nel title).
4. Slug/_id: n.a., nessun registro.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: il FeatBrowser è lo stesso componente; il CSS è controllato sopra e sotto i 640 px.
9. Doppia applicazione: n.a.
10. Report fedele al codice: sì.
11. Regola dal manuale: n.a., nessuna regola di gioco cambiata (solo il testo dell'avviso).
12. Advisor: non consultato. Compito di 4 fix meccanici dettati dai log; lo dichiaro.
13. Estensione ad altri oggetti: la correzione vale per ogni prerequisito con « and » non verificabile in nessuna sua parte. Testati i 6 talenti dell'audit; l'effetto sugli altri lo misura l'audit `testoIt` (sotto).
14. Test di tutta l'area: sì, 44 file.
15. Tutte le strade del dato: riga e dettaglio del FeatBrowser.
16. Collisioni: n.a.

## Test visti rossi prima del fix
- `src/components/desktop/FeatBrowserUnmetPrereq.test.tsx` › fix-giro-o3-g2 … › Beast Gunner Dedication / Five-Breath Vanguard Dedication / Ghost Dedication / Mummy Dedication / Spectral Dagger / Zombie Dedication / in inglese il prerequisito resta intero (7 test, rossi senza la modifica a `prereqValidator.ts`).
- `layoutAlte2r.css.test.ts` › L03: nuovo incontro del GM a 375 (rosso nel giro completo, verde dopo l'unione delle regole).
- `layoutAlte2r.css.test.ts` › il campo che cresce («Nota», «Nome» del pericolo) riempie la riga a ogni larghezza: scritto insieme alla correzione della revisione #450 e non lanciato sul CSS precedente. Su quel CSS sarebbe stato rosso per costruzione: `.gm-enclib-grow` non dichiarava `--gm-enclib-field-flex` e il selettore del blocco a 640 px non esisteva.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regola lasciata in `gm-encounters.css`, lo stesso file delle due regole unite.
- Elementi toccati: `.gm-enclib-form > .gm-encounter-field` (`/gm/monsters`, libreria incontri, form «nuovo incontro»).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gm-enclib-form > .gm-encounter-field | non misurato: nessun browser | stesso valore calcolato di `flex` (0 1 auto) | non misurato: nessun browser | stesso valore calcolato di `flex` (1 1 100%) |
| .gm-enclib-form > .gm-enclib-grow («Nota», «Nome» del pericolo) | non misurato: nessun browser | stesso valore calcolato di `flex` (1 1 12rem) | non misurato: nessun browser | stesso valore calcolato di `flex` (1 1 100%) |

## Da ricontrollare nel browser
- Fixture: nessuna scheda serve (pagina del GM). Passi: apri `/gm/monsters` → scheda «Incontri» → «nuovo incontro».
  - Atteso a 1440: sulla riga della creatura, il campo «Nota» occupa tutto lo spazio fino al pulsante «Aggiungi creatura», che resta in fondo a destra sulla stessa riga. Allo stesso modo, sulla riga del pericolo il campo «Nome» arriva fino ad «Aggiungi pericolo».
  - Atteso a 375: il campo «Creatura del bestiario» è largo quanto la riga e il suo menu resta dentro i 375 px, senza scorrimento orizzontale della pagina; anche «Nota» e «Nome» sono larghi quanto la riga.
- Fixture `scripts/qa/fixtures/Q21b-taumaturgo-L17.json`, lingua italiana. Passi: scheda → aggiungi un talento d'archetipo → cerca «Dedizione dello Spettro» → passa il mouse sull'icona di avviso della riga. Atteso: «Non verificabile in automatico, controlla tu: sei morto e sei tornato come fantasma».

## Non verificato
- Browser non aperto (misure CSS e title a schermo).
- Suite completa, test isolati, build e audit completi: li fa il coordinatore.
