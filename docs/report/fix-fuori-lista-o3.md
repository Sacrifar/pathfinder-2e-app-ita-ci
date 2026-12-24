# Fix dei 5 fuori lista bassi dell'ondata 3 (FL-D1, FL-D2, FL-F1, FL-F2, FL-F3)

## Esito

Fatto: 5 punti su 5. Branch `claude/fix-fuori-lista-o3-4496da` (worktree `riserva-f2-o3-26db12`), base `lavoro/migliorie-6`.

| Punto | Stato | Commit |
|---|---|---|
| FL-D1, titolo del tiro del compagno senza nome | fatto | 04893c2f1 |
| FL-D2, «Spada Lunga ()» | fatto | 778bfff93 |
| FL-F1, tiri a sessione chiusa | fatto lato client; regole Firestore: proposta sotto, non applicata | abaa04114 |
| FL-F2, «Apri scheda» verso un personaggio eliminato | fatto | 4a1dfa794 |
| FL-F3, pulsante «Sync» | fatto | da111a255 |

Le chiavi `gm.sessionCharacterMissing` e `gm.sessionUseCharacter` (di FL-F2) sono entrate nel commit di FL-F1, insieme alla sua chiave.

## File e comportamento

### FL-D1 (qa-ondata3-deploy.md)
- **Causa:** la linguetta Compagni passava a `PetAttackRolls` `{ name: pet.name }`. Con il nome vuoto il titolo diventava `"" + " - " + "Fauci: …"`, cioè «- Fauci: …». La finestra di classe passava sempre il tipo (`template`), anche con un nome dato: le due strade non erano uguali.
- **Fix alla radice:** nuova `src/utils/petAttackerName.ts`, un solo ripiego per tutti e due i punti:
  - il nome dato dal giocatore (senza spazi ai lati);
  - altrimenti il nome del tipo, bilingue (Lupo/Wolf, Angelo/Angel per l'eidolon);
  - altrimenti nessuno: il titolo parte dall'attacco, mai da « - ».
- `PetsPanel.tsx`: ripiego sul tipo del compagno animale (anche aggiunto a mano) e dell'eidolon.
- `ClassCompanionPanel.tsx` (finestre di Ranger e Druido): ora usa il nome dato, se c'è; altrimenti il tipo, come prima.
- `PetAttackRolls.tsx`: `pet` è opzionale, e un nome vuoto non apre il titolo con « - ».
- Il registro dei tiri recenti mostra la stessa etichetta (`labelParts`), quindi è corretto anche lì.
- Il costrutto dell'Inventore usa ancora il suo nome fisso (`CONSTRUCT_COMPANION_NAME`): non è toccato.

### FL-D2 (qa-ondata3-deploy.md)
- **Causa:** il testo del tiro è giusto: «Tiro del danno: Spada Lunga (tagliente)» (`weaponDamageLabelParts`).
  - `DamageLabel` (`DamageFormula.tsx`) però trasforma ogni tipo tra parentesi in un'icona SVG, e la parola restava solo nell'`aria-label`.
  - Chi legge il testo (lettura della pagina, copia, QA testuale) vedeva quindi «Spada Lunga ()», o «(+1d4 )».
- **Precedenti:** lo stesso rilievo era già stato chiuso come «non è un difetto» in `docs/report/fix-qa-giro-h-a.md` (riga 4) e in `DamageLabel.statoDice.dom.test.tsx` (giro I-2). Il brief chiede di correggerlo, quindi quella decisione si ribalta. Motivo: il QA lo ha segnalato tre volte.
- **Fix:** in `DamageLabel` ogni icona del tipo ha accanto la parola nel testo, nascosta alla vista con la classe globale già esistente `.sidebar-sr-only` (`layout.css`, caricata da `index.css` su ogni pagina; nessun CSS toccato). L'icona diventa decorativa (`aria-hidden`), così il lettore di schermo dice il tipo una sola volta.
- **Ambito:** il cambio vale solo per le etichette dei tiri, cioè i lettori di `DamageLabel`:
  - finestra dei dadi (titolo e storico);
  - `SessionPanel` (registro della sessione);
  - `SpitAmbientMagicCard`;
  - `WeaponOptionsModal`.
- Le formule dei pannelli (`DamageFormula` senza `wordInText`) restano come prima.

### FL-F1 (qa-ondata3-finale.md)
- **Causa:** `shareSessionRoll` (`gmSession.ts`) metteva in coda e scriveva ogni tiro del giocatore finché c'era una sessione attiva sul dispositivo. Non guardava mai `closed`, che il GM mette chiudendo la sessione. Neanche le regole Firestore lo guardano: `rolls` create vuole solo `member(code)`.
- **Fix (client):**
  - `watchSession` e `watchSessionClosed` già ascoltano il documento della sessione: pannello dell'iniziativa della scheda, pulsante della sessione in testata, `/join`. Ora registrano l'ultimo valore di `closed` per codice (`knownClosed`). Nessun ascolto nuovo, nessuna lettura in più.
  - `shareSessionRoll`: se a un giocatore (non al GM) risulta la sessione chiusa, il tiro non entra in coda e non si scrive. Parte l'evento `pf2e-session-roll-not-sent` (`src/services/sessionRollNotSent.ts`, modulo foglia: la finestra dei dadi non importa Firebase).
  - La finestra dei dadi (`GlobalDiceDisplay`), sotto quel tiro e solo sotto quello: «Il GM ha chiuso la sessione: questo tiro resta su questo dispositivo, non va al tavolo.» Stessa resa di `SessionClosedNotice`, che ora accetta un `text`.
- **Casi limite (test in `gmSessionClosedRolls.test.ts`):**
  - stato non ancora noto: si invia come prima;
  - chiusa vista da tutti e due gli ascolti: il tiro si ferma;
  - il GM riapre: i tiri ripartono, e quello fatto a sessione chiusa non riparte, perché non è mai entrato in coda;
  - un tiro già in coda da prima della chiusura (fatto a tavolo aperto, rete assente) parte ancora. È un tiro della partita: decisione mia, vedi «Decisioni».
- Tutte le strade che pubblicano passano da `shareSessionRoll`: tiro nuovo, grado aggiornato dopo la CA (`useDiceRoller.tsx:440`), tiri in attesa ripresi dopo un ricaricamento (`rollPublishing`).
- **Firma («Avventuriero sconosciuto»): non cambiata, di proposito.**
  - In sessione parla un solo personaggio, quello con cui si è entrati: regola scritta in `SessionSheetSwitch.tsx` e coperta dal suo test. Il menu della scheda offre «Usa questa scheda».
  - Nel caso del QA il personaggio collegato era senza nome, poi eliminato. «Avventuriero sconosciuto» è il ripiego `character.unnamed` del nome del personaggio della sessione, non il nome dell'account.
  - Con questo lotto, a sessione chiusa il tiro non parte più. Con FL-F2, un personaggio eliminato si sostituisce da `/join`, e dopo la firma è quella del personaggio scelto.
- **Proposta per `firestore.rules` (NON applicata, serve l'ok dell'utente):**
  - Una funzione `function open(code) { return session(code).get('closed', false) != true; }`.
  - Poi `&& (gm(code) || open(code))` in `create` e `update` di `match /rolls/{id}` e di `match /rollSecrets/{id}`. `gmRolls` li scrive solo il GM: non serve.
  - Costo: `session(code)` è lo stesso documento che `gm(code)` legge già. Nella stessa valutazione Firestore conta una sola lettura per documento, quindi al più una lettura in più per i soli membri.
  - Conseguenza da accettare: i tiri rimasti in coda da prima della chiusura verrebbero rifiutati. Oggi restano nella coda e riprovano a ogni flush, con l'avviso di errore della sessione. Se le regole passano, conviene togliere dalla coda i tiri di una sessione nota come chiusa, in `flushSessionRolls`: un lotto a parte.

### FL-F2 (qa-ondata3-finale.md)
- **Causa:** `GMSessionPage` mostrava sempre «Apri scheda» verso `/sheet/${myMember?.characterId || ''}`.
  - Se il personaggio della sessione era stato eliminato, il link portava al 404.
  - Prima che arrivassero i membri, il link puntava a `/sheet/` (scheda nuova vuota).
- **Fix:** «Apri scheda» compare solo se il personaggio della sessione è su questo dispositivo, con la stessa ricerca della scheda (`loadCharacters`/`getCharacter`).
  - Personaggio eliminato: l'avviso «Il personaggio con cui sei in sessione non c'è più su questo dispositivo: scegline un altro per continuare.», poi un menu dei personaggi locali e «Usa questo personaggio».
  - «Usa questo personaggio» fa `joinSession` con lo stesso codice, come «Usa questa scheda» del menu della scheda e come il modulo di ingresso (`buildMember`, `joinWithSessionMember`).
  - Nessun altro personaggio sul dispositivo: solo l'avviso.
  - Membri non ancora arrivati: né pulsante né avviso.

### FL-F3 (qa-ondata3-finale.md)
- `CharacterListPage.tsx`, pulsante piccolo accanto all'utente:
  - etichetta `t('auth.syncShort')` («Sync» / «Sincronizza»), «...» durante la sincronizzazione come prima;
  - `title`: `t('auth.syncTitle')` da fermo («Sync your characters with the cloud» / «Sincronizza i personaggi con il cloud»), `t('auth.syncing')` durante;
  - tolto il ripiego scritto a mano `|| 'Sincronizza'`.
- Il pulsante grande della vista senza personaggi aveva già le chiavi giuste: non è toccato.

## Comandi eseguiti (con risultato)

- `npx vitest run src/components/desktop/PetAttackRolls.mazzoTavolo.dom.test.tsx` (maxForks=2): 4 rossi prima del fix, 15/15 verdi dopo.
- `npx vitest run src/components/common/DamageLabel.statoDice.dom.test.tsx`: 3 rossi prima, 3/3 verdi dopo.
- 16 file di test che leggono `DamageLabel` o le icone di danno (elenco nella checklist, riga 14): 2 rossi in `GlobalDiceDisplay.damageIcon.dom.test.tsx`, che chiedeva l'`aria-label` sull'SVG. Il test è riscritto sulla nuova regola (vedi «Test visti rossi»); dopo, 16/16 file verdi.
- `npx eslint` sui file toccati: nessun errore. I warning `react-refresh` sono preesistenti: 1 in `DamageFormula.tsx` (export di `isDamageRoll`) e 2 in `GlobalDiceDisplay.tsx`.
- FL-F1: `gmSessionClosedRolls.test.ts` (3 rossi prima, 5/5 dopo) e `GlobalDiceDisplay.sessioneChiusa.dom.test.tsx` (2 rossi prima, 2/2 dopo).
  - Insieme ai test di sessione `gmSession`, `gmSessionClose`, `gmSessionClosedWatch`, `gmSessionLeave`, `gmSessionLogic` e `SessionSheetSwitch`: tutti verdi.
  - `npx vitest run --config vitest.isolated.config.ts gmSessionRemoved` (minForks=1, maxForks=2): 3/3.
- FL-F2: `GMSessionPage.personaggioEliminato.dom.test.tsx`, 3 rossi prima e 4/4 dopo.
- FL-F3: `CharacterListPage.syncButton.dom.test.tsx`, 2 rossi prima e 2/2 dopo, con `CharacterListPage.cloud` e `.import`: 15/15.
- `check:delegato` e `test:guardie`: vedi in fondo, «Controlli finali».

## Test visti rossi prima del fix

- `PetAttackRolls.mazzoTavolo.dom.test.tsx`, rossi prima del fix:
  - › compagno di classe senza nome, linguetta Compagni: il titolo comincia dal tipo;
  - › compagno di classe con un nome: lo stesso nome nella linguetta Compagni e nella finestra di classe;
  - › compagno animale aggiunto a mano senza nome, in inglese;
  - › eidolon senza nome.
- Stesso file › «stesso titolo dalla finestra di classe»: era già verde, perché la finestra di classe usava già il tipo. Resta come guardia.
- `DamageLabel.statoDice.dom.test.tsx` › i due casi del dado di stato e › «titolo del danno della Spada Lunga»: rossi («Tiro del danno: Spada Lunga ()»).
- `GlobalDiceDisplay.damageIcon.dom.test.tsx` › «tiro dei danni: etichetta e storico…» (en, it): rossi dopo il fix, perché chiedeva `aria-label` sull'SVG.
  - Lo scopo del test resta: il nome accessibile e il testo portano la parola.
  - Cambia solo dove sta la parola: testo nascosto invece di `aria-label`.
  - In più, il test ora controlla che non ci sia «()».
- `gmSessionClosedRolls.test.ts`, rossi prima del fix:
  - › sessione chiusa (visto da watchSessionClosed);
  - › sessione chiusa vista da watchSession;
  - › il GM riapre la sessione.
- Stesso file, i due casi «come prima» (stato non noto, tiro già in coda) erano già verdi: sono guardie.
- `GlobalDiceDisplay.sessioneChiusa.dom.test.tsx` › it, en.
- `GMSessionPage.personaggioEliminato.dom.test.tsx` › personaggio eliminato, › nessun altro personaggio, › membri non arrivati. «Personaggio presente» era già verde: è una guardia.
- `CharacterListPage.syncButton.dom.test.tsx` › it, en.

## Altri lettori controllati

- **D1:** chi chiama `PetAttackRolls`, cioè `PetsPanel` (compagno, eidolon), `ClassCompanionPanel` (Ranger, Druido) e `InventorModal` (costrutto, nome fisso, invariato). Il registro dei tiri recenti legge gli stessi `labelParts`.
- **D2:** chi chiama `DamageLabel`: finestra dei dadi (titolo e storico), `SessionPanel` (registro della sessione desktop, mobile e GM), `SpitAmbientMagicCard`, `WeaponOptionsModal`. `DamageFormula` usato da solo nei pannelli (Colpi, incantesimi, impulsi, statblock) non è cambiato.
- **F1:**
  - Chi pubblica i tiri: `useDiceRoller` (tracker e grado aggiornato), `rollPublishing` (ripresa), `rollSessionMonster` (solo GM).
  - Chi ascolta `closed` (grep sui chiamanti):
    - `watchSession`: `useTurnEffects` (`CharacterSheetPage`), `useSessionConnection` (`MobileCharacterSheet`), `SheetInitiativePanel`, `MobileInitiativePanel`, `GMSessionPage`, `GMSessionManager`, `GMMonstersPage`;
    - `watchSessionClosed`: `useSessionClosed`, cioè `SessionLink` in testata e `MainMenu` aperto.
- **F2:** `SessionSheetSwitch` (stesso flusso di cambio personaggio, non toccato). La pagina 404 della scheda usa la stessa ricerca (`getCharacter` → `loadCharacters`).
- **F3:** nessuno: solo testo del pulsante.

## Decisioni richieste

1. **FL-F1, firma dei tiri: NON fatta come chiedeva il brief** («la firma usa il nome del personaggio»).
   - Resta la regola documentata in `SessionSheetSwitch.tsx`, coperta dal suo test: in sessione parla il personaggio con cui si è entrati, non la scheda da cui si tira. Il roster e l'iniziativa del GM usano lo stesso personaggio.
   - Nel caso del QA il personaggio della sessione era senza nome, poi eliminato. «Avventuriero sconosciuto» è il ripiego di quel nome.
   - Ora a sessione chiusa il tiro non parte. Con FL-F2, da `/join` si sceglie un altro personaggio, e la firma diventa quella.
   - Consiglio: tenere la regola. Se la si vuole cambiare (firmare con la scheda da cui si tira), è un lotto a parte su `shareSessionRoll`, `SessionSheetSwitch` e il roster.
2. **FL-F1, regole Firestore:** la proposta della sezione FL-F1 è da approvare dall'utente. Oggi il server accetta ancora i tiri a sessione chiusa: il blocco è solo nel client.

## Decisioni prese da me (con l'advisor)

- **D2:** ribaltata la decisione di `fix-qa-giro-h-a.md`, riga 4, perché il brief lo chiede. La parola resta nel testo, nascosta alla vista accanto all'icona; non si tolgono solo le parentesi. Togliere le parentesi avrebbe lasciato «(+1 )» negli extra.
- **F1, coda:** i tiri messi in coda a tavolo aperto partono anche dopo la chiusura. Si ferma solo ciò che si tira a sessione chiusa.
- **F1, nessun ascolto nuovo:** sulla scheda, desktop e mobile, `useTurnEffects` (montato da `CharacterSheetPage`) ascolta già `watchSession` per ogni giocatore in sessione; sul mobile c'è anche `useSessionConnection`. Basta registrare `closed` lì.

## Advisor

- 1 consultazione prima dell'approccio. Ha cambiato:
  - D2: la parola nel testo invece di togliere le parentesi, e solo in `DamageLabel`;
  - F1: blocco in `shareSessionRoll` solo per i giocatori, firma lasciata e motivata, proposta per le regole nel report;
  - F2: distinguere «membri non arrivati» da «personaggio mancante»;
  - F3: tolto il ripiego scritto a mano.
- 1 consultazione prima della chiusura. Ha cambiato:
  - verificati con grep gli ascolti di `closed` sulla scheda (desktop e mobile);
  - `check:delegato` rilanciato dal vero punto di partenza (`7344c2990`);
  - la firma spostata in «Decisioni richieste»;
  - le etichette delle ricette controllate su `it.ts`;
  - aggiunta la riga sullo scorrimento di FL-D2.

## Checklist

1. Test rosso prima del fix: sì, per ogni punto (sezione sopra); le guardie già verdi sono dichiarate.
2. Stringhe in entrambe le lingue: sì; 5 chiavi nuove in `en.ts` e `it.ts`, provate in IT ed EN nei test (avviso a sessione chiusa, Sync).
3. Nomi inglesi nell'interfaccia italiana: sì; «Sync» scritto a mano sostituito, titolo del compagno con «Lupo».
4. Slug e `_id`: n.a. (nessun rilevatore di talento o oggetto).
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì; il nome di ripiego del compagno si calcola a ogni render, mai salvato in `name`.
8. Desktop e mobile: sì; finestra dei dadi, `DamageLabel`, `PetsPanel` e `/join` sono gli stessi componenti a 1440 e 375. Le schermate sono in «Da ricontrollare» con le due larghezze.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi e file presi dai test e dal diff.
11. Regola dal manuale: n.a. (nessuna regola di gioco toccata).
12. Advisor: sì (sezione Advisor).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì; 16 file su `DamageLabel` e icone di danno, i test di sessione (anche il file isolato), quelli di `CharacterListPage` e `SessionSheetSwitch`.
15. Tutte le strade dello stesso dato: sì; sono i lettori elencati sopra, comprese le tre strade che pubblicano un tiro.
16. Collisioni e doppioni: sì; l'avviso di F1 è legato all'id del tiro (un tiro dopo non lo eredita). Il test di F2 usa oggetti stabili per non rilanciare gli effetti.

## Non verificato

- Nessun browser né login: F1 e F2 sono provati solo con servizi finti. Il comportamento vero con Firestore (5181 GM, 5182 giocatore) va nel QA.
- F1: se nessun ascolto della sessione è montato quando si tira (per esempio subito dopo un ricaricamento, prima della prima risposta del documento), lo stato è «non noto» e il tiro parte come prima. La chiusura lato server la darebbero solo le regole proposte.
- F1, stato vecchio: `knownClosed` ricorda l'ultimo valore visto. Se il GM riapre mentre il giocatore è su una pagina senza ascolti (lista dei personaggi, Sfoglia), il primo tiro fatto lì resterebbe bloccato finché un ascolto non risponde. Sulla scheda e su `/join` gli ascolti ci sono sempre: in pratica si tira da lì.
- D2: l'aspetto (icona invariata, parola invisibile) non è misurato. La classe `.sidebar-sr-only` è globale in `layout.css`.

## Da ricontrollare nel browser

- **FL-D1:**
  - Fixture `scripts/qa/fixtures/O3S2-ranger-compagno-L16.json` («QA3 Ranger Compagno L16»): lupo del Ranger, senza nome.
  - Linguetta «Compagni» (375: «COMPAGNI») → «1° attacco +22» del Colpo «Fauci».
  - Atteso: titolo della finestra dei dadi «Lupo - Fauci: Tiro per colpire (1° attacco)», uguale nello storico dei tiri recenti.
  - Poi: finestra di classe → linguetta «Compagno(Lupo)» → «1° attacco +22». Atteso: lo stesso titolo «Lupo - Fauci: Tiro per colpire (1° attacco)».
  - Poi: nella carta del compagno della linguetta «Compagni», scrivi «Zanna» nel campo del nome. Atteso: «Zanna - Fauci: Tiro per colpire (1° attacco)» da tutti e due i punti.
  - Larghezze 1440 e 375.
- **FL-D2:**
  - Fixture `O3S1-guerriero-armi-L8.json`, «Armi» → «Tira attacco: Spada Lunga» → «Danno».
  - Atteso a vista: titolo «Tiro del danno: Spada Lunga (icona tagliente)», con l'icona come prima e nessuna parola visibile in più.
  - Atteso nel testo della pagina (`get_page_text`): «Tiro del danno: Spada Lunga (tagliente)».
  - Larghezze 1440 e 375; a 375 controlla che il titolo non vada a capo più di prima.
  - Tira «Danno» 3 volte, poi in DevTools: `scrollWidth`/`scrollHeight` dello storico dei tiri recenti (`.history-label` e il suo contenitore) e, in sessione, del registro dei tiri (`SessionPanel`) uguali a quelli di `origin/lavoro/migliorie-6` con gli stessi tiri. Lo span nascosto è assoluto e tagliato: non deve aggiungere scorrimento.
- **FL-F1** (login: GM su 5181, giocatore su 5182):
  - GM: «Crea sessione», poi copia il codice.
  - Giocatore: «I miei personaggi» → «Importa da file» → `O3S1-guerriero-armi-L8.json` («QA3 Guerriero armi L8»); poi `/join` → codice → «Seleziona il tuo personaggio:» «QA3 Guerriero armi L8 (Livello 8)» → «Entra nella sessione».
  - Giocatore: apri la scheda → abilità «Atletica» → «Tira». Atteso: in `/join` del GM, «Tiri della sessione» ha un tiro in più, firmato «QA3 Guerriero armi L8 · Prova di Atletica».
  - GM: «Chiudi sessione» → «Sì, chiudi».
  - Giocatore: sulla scheda aspetta l'avviso «Il GM ha chiuso la sessione…» nel pannello dell'iniziativa → «Atletica» → «Tira». Atteso: nella finestra dei dadi, sotto il titolo, «Il GM ha chiuso la sessione: questo tiro resta su questo dispositivo, non va al tavolo.».
  - Giocatore: apri `/join`, poi ricaricala. Atteso: il numero dei «Tiri della sessione» non cresce.
  - Ripeti a 375 (vista mobile della scheda).
  - Poi il GM rientra con il codice (la sessione si riapre) e il giocatore tira di nuovo. Atteso: il tiro arriva e non c'è nessun avviso.
- **FL-F2** (login, giocatore su 5182, sessione del punto sopra o una nuova):
  - Giocatore entra con «QA3 Guerriero armi L8», poi da «I miei personaggi» → «Elimina» → «Elimina» quel personaggio (ne serve almeno un altro, per esempio importato da `O3S2-ranger-compagno-L16.json`).
  - Apri `/join`. Atteso:
    - niente «Apri scheda»;
    - l'avviso «Il personaggio con cui sei in sessione non c'è più su questo dispositivo: scegline un altro per continuare.»;
    - il menu con «QA3 Ranger Compagno L16 (Livello 16)» e «Usa questo personaggio».
  - Clic su «Usa questo personaggio». Atteso:
    - l'intestazione diventa «QA3 Ranger Compagno L16»;
    - torna «Apri scheda», che apre la scheda del ranger;
    - nel roster del GM il giocatore ha il nuovo personaggio.
  - Larghezze 1440 e 375.
- **FL-F3** (login, 5182): «I miei personaggi», con almeno un personaggio.
  - Atteso: il pulsante piccolo accanto al nome dell'utente dice «Sincronizza», e al passaggio del mouse «Sincronizza i personaggi con il cloud».
  - Clic: durante la sincronizzazione dice «...» con title «Sincronizzazione in corso...»; poi torna «Sincronizza».
  - In inglese: «Sync», title «Sync your characters with the cloud».
  - A 375 controlla che «Sincronizza» non spinga fuori schermo il pulsante «Esci».

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: `docs/lezioni/test-tipi-lint.md`. Nei test DOM di una pagina, i finti di `useAuth` e `activeSession` devono restituire sempre lo stesso oggetto. Un oggetto nuovo a ogni render rilancia gli effetti all'infinito, e il worker muore per heap esaurito dopo ~80 s.
- Candidato hook: `npx vitest run --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` senza `minForks=1` → RangeError minThreads/maxThreads (lezione già scritta). Rimedio: `--poolOptions.forks.minForks=1`.
- Candidato strumento: tre giri di QA (H, I-2, ondata 3) hanno segnalato le «parentesi vuote» perché leggono il testo, non le icone.
  - Il difetto andava visto da un controllo, non a occhio: un test di guardia che renda le etichette dei tiri tipiche (Colpo, incantesimo, extra) con `DamageLabel` e fallisca su `()` o `( )` nel `textContent`.
  - Oggi lo coprono solo i test di questo lotto, su pochi esempi.
- MAPPA-APP aggiornata: §2.7 (tipo di danno nelle etichette) e §2.10 (sessione chiusa, personaggio della sessione).

## Controlli finali

- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del lotto>"`:
  - OK: residui, stili, nessun CSS cambiato, chiavi i18n allineate, dati intatti, `tsc -b` 0 errori, eslint 0 problemi su 20 file, fixture QA verdi, 36 file di test dei file cambiati verdi.
  - KO area, 7 file: `docs/GLOSSARIO-IT.md`, `docs/report/creature-n2.md`, `src/data/i18n/creatures-*.json`, `lotto-1.it.json`, `creatureN2.test.ts`, `traitLabel.ts`. **Non sono miei.** Vengono dal merge `7344c2990` (creature-n2), che sta nel `lavoro/migliorie-6` locale da cui parte questo branch ma non ancora su `origin/lavoro/migliorie-6`. Spariscono dal diff della PR appena il coordinatore spinge quel merge. Non ho riscritto la storia del branch.
  - KO sezioni di consegna: il controllo è partito prima che il report avesse «Checklist» e la riga di `test:guardie`.
- Rilancio con `--base 7344c2990` (il vero punto di partenza del branch; `git branch --contains 7344c2990` → `lavoro/migliorie-6` locale) e `--allow` con anche `docs/MAPPA-APP.md` e `docs/lezioni/test-tipi-lint.md`: **ESITO VERDE**. Tutti i controlli OK: area, sezioni di consegna, i18n, `tsc -b`, eslint, fixture QA, 36 file di test.
- test:guardie: esito verde in 212 s (225 s col `pretest`):
  - corsa principale 63 file, 4276 test passati e 30 saltati;
  - corsa audit 12 file, 160 test;
  - corsa isolati 1 file, 2 test.
- Non eseguiti in locale, come da regole: suite completa, `test:isolated` completo, audit, build. Li fa il coordinatore.
