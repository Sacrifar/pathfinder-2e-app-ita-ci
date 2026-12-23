# fix-turni-fuori-sessione

## Esito

Quando nessuna iniziativa contava i turni, il comando per farli avanzare **non esisteva**: l'ho aggiunto, fuori sessione e in sessione senza un turno in corso. Fatti anche i due testi del glossario; il punto 3 resta com'è (vedi «Decisioni»).

Cosa succedeva: i passi di `utils/turnEffects.ts` (inizio turno, fine turno, fine incontro) li chiamava solo `hooks/useTurnEffects.ts`, che lavora solo per il personaggio entrato in una sessione da giocatore. I tasti «Nuovo turno / round» delle finestre di classe (Guerriero, Monaco, Campione, Negromante, Comandante, bastone) azzerano solo il proprio contatore. Altrimenti Spaventato, le durate in round di potenziamenti ed effetti, la Furia, le forme, le evocazioni e le condizioni dei servitori non scendevano mai (restavano solo i + / − sulle singole carte).

## File cambiati e comportamento

- `components/desktop/TurnControls.tsx` (nuovo) e `styles/turn-controls.css`: tre tasti sopra condizioni ed effetti.
  - «Inizio turno» = `applyTurnStartEffects`; «Fine turno» = `tickTurnEffects` (gli stessi passi della sessione, servitori compresi). Prima di entrambi, come la sessione a ogni cambio di turno, `endPassingTurnEffects`: le carte che durano fino alla fine del turno di un altro (Chiacchierone delle Follie).
  - «Fine incontro» = `applyEncounterEndEffects`, con conferma (chiude la Furia e ciò che dura lo scontro).
  - Un avviso breve dice cosa è successo, o «Niente da aggiornare».
  - Visibili sempre, tranne sul personaggio di una sessione da giocatore **mentre l'iniziativa ha un turno in corso** (o prima che la sessione sia stata letta). Tornano con «Svuota iniziativa», con il tavolo chiuso o se l'ascolto fallisce.
  - Tasti da 44 px sotto i 768 px.
- `components/desktop/DesktopCharacterLayout.tsx`: i tasti nella colonna destra al computer e nella linguetta Difesa al telefono.
- `hooks/useTurnEffects.ts`: pubblica in `utils/sessionTurnStore.ts` (nuovo) il round letto e se un turno è in corso, così i tasti non aprono un secondo ascolto. La condizione «è il personaggio della sessione» è `sessionCharacterRole(...) === 'self'`. Il commento sul «manual button» inesistente è corretto.
- **Niente doppio scatto**: sul personaggio di sessione, con il tracker **fermo sul proprio turno** (tavolo chiuso, `currentTurn === uid`), «Inizio turno» e «Fine turno» a mano prendono il segno che l'hook prenderebbe per il round sul tavolo (`start` / `tick`): se il tracker va avanti, quel passo non si ripete. Con il tracker a riposo o fermo sul turno di un altro non si segna niente, e il proprio turno che verrà conta per intero (revisione #759, M1). I servitori non hanno turni propri nell'hook: la chiave è solo quella del PG. «Fine incontro» a mano cancella i segni.
- Testi: `spells.innate.condition.mindlessUndead` = «solo su non morti privi di mente»; le due note dell'Ivory Baton in `data/itemSpells/held.ts` = «anche se privi di mente».
- `i18n/it.ts`, `i18n/en.ts`: voci `turn.*`.
- `docs/MAPPA-APP.md`: chi chiama i passi di turno; `docs/CSS-MAPPA.md`: il foglio nuovo.
- Test nuovi: `TurnControls.dom.test.tsx`, `TurnControls.session.dom.test.tsx`, `DesktopCharacterLayout.turnControls.dom.test.tsx`, un caso in `data/innateSpellConditions.test.ts` e uno in `data/itemSpells.census.test.ts`.

## Comandi eseguiti

- Visti rossi prima della correzione: i due casi di doppio scatto in `TurnControls.session.dom.test.tsx` (senza i segni) e il caso di `itemSpells.census` sul vecchio testo.
- Sullo stato finale, `npx vitest run` a gruppi (la riga di comando intera è troppo lunga per Windows), `maxForks=1`: i test che simulano `gmSession`, quelli che leggono i fogli di stile, quelli dei turni e della scheda, e i due del glossario: 174 file, 1952 test, tutti verdi.
- Guardie di tutta la base che la scelta per import non raggiunge (parità IT/EN, glossario, scansioni dell'italiano, scritture in `localStorage`, cicli di import, fogli di stile, `resetModules`): la sola rossa era `testResetModulesScan` sul mio primo test, corretto; poi verde. `test:guardie` intero non lanciato.
- `npx tsc -b`: pulito.
- `npm run lint`: 0 errori, 60 avvisi preesistenti.

- Dopo l'unione di `lavoro/migliorie-6` (13/12): `shortColumn` chiudeva con dei pannelli ancora in caricamento e il mio test del telefono non li riceveva più; ora li aspetta. `TurnControls` aggiunto a `src/audit/testoItComponenti.ts` (audit non lanciato). Stessi gruppi di guardie, fogli di stile, turni e scheda: 73 file, 542 test verdi; `tsc` pulito, lint 0 errori.
- Revisione #759, M1: visti rossi i due casi a tracker a riposo (Spaventato 2 restava a 1; la durata non calava); poi turni e scheda, 6 file e 57 test verdi, `tsc` pulito.

## Cosa NON è verificato

- Suite completa, `test:isolated`, audit, `test:guardie`, build: non lanciati (li fa la CI).
- Niente prova nel browser né con una sessione vera (la sessione nei test è finta).
- Con i tre tasti la colonna destra al computer è più alta di una riga: nelle finestre basse (1024×660) può entrare prima nella modalità a scorrimento unico (`is-short`).

## Da ricontrollare nel browser

A 1440 la riga sta in cima alla colonna destra, sopra gli effetti attivi; a 375 nella linguetta «Difesa», sotto condizioni/potenziamenti personalizzati e riposo.

### Senza sessione

Fixture `scripts/qa/fixtures/DC2-guerriero-mago-L5.json`.

1. **IT**: si vedono «Inizio turno», «Fine turno», «Fine incontro». **EN**: «Start turn», «End turn», «End encounter». A 375 ogni tasto è alto almeno 44 px e non c'è scorrimento orizzontale.
2. Aggiungi la condizione Spaventato 2. «Fine turno»: scende a 1, avviso «Fine del turno: condizioni ed effetti aggiornati». Di nuovo: la condizione sparisce. Una terza volta: avviso «Niente da aggiornare».
3. Dalla finestra dei potenziamenti, linguetta della libreria effetti, accendi «Inno Coraggioso» (1 round). «Inizio turno»: resta. «Fine turno»: resta. «Inizio turno»: sparisce.
4. Riaccendi «Inno Coraggioso». «Fine incontro»: compaiono «Conferma fine incontro» e «Annulla» (EN «Confirm end of encounter», «Cancel»). «Annulla»: non cambia nulla. «Fine incontro» → conferma: l'effetto sparisce.
5. Con un compagno o famiglio che ha Spaventato 1 (riquadro «Effetti e condizioni»): «Fine turno» lo toglie.

### In sessione (qa-login: GM su 5181, giocatore su 5182)

Sessione nuova; il giocatore entra con un personaggio (per esempio la fixture DC2) e tiene la scheda aperta.

1. GM, iniziativa non avviata: sulla scheda del giocatore i tre tasti **ci sono**.
2. Giocatore: aggiunge Spaventato 2, preme «Fine turno» → Spaventato 1.
3. Giocatore: «Inserisci iniziativa (dado fisico)» con 20. GM: «Aggiungi combattente rapido» con iniziativa 1.
4. GM: «Turno successivo» (tocca al personaggio). Sulla scheda i tre tasti **spariscono**; Spaventato resta 1.
5. GM: «Turno successivo» (tocca al combattente). Spaventato **sparisce**: il primo turno del combattimento conta, anche dopo il «Fine turno» premuto a tracker fermo.
6. GM: «Svuota iniziativa». Sulla scheda i tre tasti **tornano**.
7. Sulla scheda di un altro personaggio dello stesso giocatore, e sulla scheda aperta dal GM, i tasti ci sono anche durante l'iniziativa.

## Visto di passaggio

- «senza mente» resta in testi descrittivi, non di regola: descrizione dello Scheletro (`ancestryDescriptionsIt.ts`), del costrutto dell'Evocatore (`classFeatureDescriptionsIt/summoner.ts`, `classSpecializationDescriptionsIt.ts`) e in varie descrizioni di creature e background in `data/i18n/`. Non toccati.

## Decisioni

- **Due tasti, non uno**: «Inizio turno» e «Fine turno» restano separati, perché un effetto di 1 round acceso a mano deve reggere i turni degli avversari (conta un round all'inizio del turno solo dopo una fine turno).
- **«Fine incontro» aggiunto**: senza, fuori sessione Sempre Pronto del Guardiano e la Psiche Scatenata tornavano solo col riposo.
- **Posto**: sopra condizioni ed effetti, non nel pannello situazionale (regola: lì solo voci che si attivano) né nel pannello iniziativa (senza sessione al computer non c'è).
- **Nomi**: «Inizio turno», «Fine turno», «Fine incontro», «Conferma fine incontro». «Fine turno» esiste già sulla riga del bastone, dove chiude solo Ingannare un Oggetto Magico.
- **«Iniziativa in corso»** = il tavolo ha un turno segnato (`currentTurn`) e non è chiuso. Cambia il test che pretendeva niente tasti sul personaggio di sessione: il requisito è cambiato.
- **Contro il doppio scatto, passo per passo**: con il tracker fermo sul proprio turno, a mano si segna il passo premuto per il round sul tavolo, e l'altro passo resta da contare. Negli altri casi non si segna niente.
- **Limiti noti**: un personaggio di sessione fuori dall'ordine di iniziativa mentre il GM la fa girare non ha né turni automatici né tasti. Senza rete, finché la sessione non è stata letta i tasti del personaggio di sessione restano nascosti.
- **Punto 3 (più famigli o compagni, stesse offerte)**: resta così. Ogni servitore è un alleato a sé (Player Core, glossario, voce «ally»: chiunque stia dalla tua parte) e riceve l'effetto di un'area: la descrizione di Inno Coraggioso (`spells/focus/courageous-anthem.json`, emanazione di 18 m) dà il bonus a te e a tutti gli alleati nell'area. Per gli effetti su un solo bersaglio vale quello che già succede tra PG: l'offerta mostra la gittata, la scheda non sa chi è stato scelto e spunta chi lo ha ricevuto.

## Lezione nuova

`test-tipi-lint.md` — `vi.waitFor` dentro `act` non vede il contenuto dietro `lazy`/`Suspense`.

## Candidato hook

`npx vitest run <circa 180 file>` (lezione già in `shell-comandi.md`) → su Windows «La riga di comando è troppo lunga», nessun test parte e con l'uscita filtrata sembra un giro pulito: lanciare a gruppi di 45 e controllare la riga «Test Files».
