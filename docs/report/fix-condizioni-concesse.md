# Condizioni concesse: le regole dei dati si applicano anche con lo slug

## Esito

Fatto. Branch `claude/fix-condizioni-concesse`, da `origin/lavoro/migliorie-6` (5999e7d48).

Le condizioni concesse (GrantItem) e quelle derivate hanno come id lo slug. Quattro punti cercavano i dati della condizione solo per `_id` di Foundry, quindi una condizione non di stato in forma slug si vedeva ma non cambiava nessun numero e non portava le condizioni che a sua volta concede. Ora c'è un solo risolutore, `findConditionData(id)` in `conditionModifiers.ts`, che accetta entrambi i formati. La concessione (`grantedConditions.ts`) non cambia: l'id resta lo slug.

## Quante condizioni concesse non applicano nulla

Contate sulle regole del loader (dopo errata e supplementi) di talenti, oggetti, armi, armature, scudi, effetti della libreria, stirpi, retaggi, background e privilegi di classe.

**Fra le concesse, sulla base il difetto è latente: nessuna fonte dei dati perde numeri.** (Si vede invece oggi a schermo, vedi «Cosa si vede oggi».)

| Condizione concessa | Fonti | Regole numeriche nei dati | Esito sulla base |
|---|---|---|---|
| Maldestro, Prosciugato, Indebolito, Istupidito, Ingombrato | 9, 6, 6, 4, 1 | sì | applicate (hanno un ramo proprio, per slug) |
| Occultato | 2 (One with the Spirits, Multisensory Mask) | nessuna | niente da applicare |
| Rallentato | 1 (Angelic Opera Cloak) | nessuna | niente da applicare |
| Accelerato, Immobilizzato, Invisibile, Danno persistente | 15, 1, 1, 5 | nessuna | promemoria per scelta (`reminderConditions.ts`) |

L'Impreparato di Combattimento Acquatico non passa da qui: l'errata toglie la GrantItem e il −2 lo dà `activeRules.ts`.

Condizioni dei dati che, concesse, oggi non avrebbero applicato nulla (le colpite dal difetto): Accecato, Impreparato, Prono, Privo di Sensi, Affascinato, e le concessioni a catena di Confuso, Afferrato, Paralizzato, Trattenuto, Morente. Assordato ha solo regole con predicato (restano spunte).

**Primo caso reale: #742.** Il Mutageno Pallestesico concede Accecato. Con la #742 e questo fix insieme la Percezione resta comunque invariata, perché la #742 toglie il −4 quando c'è un altro senso preciso (l'ecolocalizzazione): la loro riga QA «Percezione invariata» resta giusta, ma per un motivo diverso da quello scritto nel loro report («quello concesso da un effetto non applica numeri», non più vero).

## Cosa si vede oggi (senza la #742)

Cercati i punti che salvano una condizione con lo slug (`id: '<slug>'` e le aggiunte a `conditions` in `src`, fuori dai test; le fixture QA non ne hanno):

- `applyCursedDamageDoomed` (Guerriero Leggendario, pulsante nel pannello del Guerriero) salva `doomed`: la carta si leggeva «Unknown» in inglese e non aveva i pulsanti del valore. **Corretto.** I numeri di Condannato erano già giusti (letti per slug).
- La carta della maledizione dell'Oracolo (derivata) non mostrava il valore. **Corretto.**
- I mostri del GM usano gli slug ma passavano già da `monsterConditionRolls`, che converte in `_id`.
- Nessun altro punto trovato salva per slug una condizione con regole nei dati. Le schede importate o vecchie con slug ora si calcolano come le altre.

## File e comportamento

- `src/utils/conditionModifiers.ts`: `findConditionData`; lo usano `calculateConditionPenalties`, `getGrantedConditions`, `removeConditionWithGrants`.
- `src/components/desktop/ActiveConditions.tsx` (desktop e mobile; **estensione oltre il calcolo**, stessa causa):
  - nome, descrizione e controlli del valore anche per una condizione salvata con lo slug (prima «Unknown»);
  - la carta della maledizione dell'Oracolo mostra il valore («Maldestro 2»; prima solo «Maldestro»). Si vede oggi, stessa causa;
  - le condizioni portate da una condizione **concessa** (Prono → Impreparato) compaiono come quelle portate da una messa a mano: senza, la CA scendeva senza una riga che lo dicesse.
- `src/utils/grantedConditionRules.test.ts` (nuovo), `ActiveConditions.test.tsx` (quattro test), `stealDeath.test.ts` (attesa riscritta, sotto).
- `docs/MAPPA-APP.md` §2.4 (trappola dei due formati), `docs/BUG-REGISTRO.md` (B746).

### Un test esistente cambiato

`stealDeath.test.ts › il cavaliere a 0 PF perde Morente e Privo di Sensi e ottiene Ferito 1` usa le condizioni in forma slug e si aspettava solo Ferito. Ora resta anche **Prono**. Player Core p. 412 (Unconscious): quando si ottiene la condizione si cade Proni; la cura non fa rialzare. È già il comportamento con gli `_id` (`restoreHitPoints`, `removeConditionWithGrants`: Prono è «detach»). L'attesa precedente dipendeva dal difetto.

Lo stesso test ora fa girare anche la variante con gli `_id` e chiede lo stesso risultato.

Regole usate: Player Core p. 412 (Unconscious, «When you gain this condition, you fall prone»); le penalità e le concessioni sono quelle dei JSON delle condizioni.

## Decisioni richieste

Nessuna. L'attesa riscritta di `stealDeath.test.ts` è confermata dal coordinatore (Player Core p. 412).

## Seguito: la stampa scriveva «Occultato 1»

Chiesto dal coordinatore, nella stessa PR. `grantedConditions.ts` dà `value: 1` anche alle condizioni senza valore; l'unico lettore che mostrava il numero senza guardare `isValued` era la stampa (`printSheet.ts`): elenco a schermo, righe «da fonte» e carta dell'Oracolo lo controllavano già, quindi la correzione è lì. Il Danno persistente tiene il numero (nei dati non è «a valore», ma per la maledizione delle fiamme è la quantità di danno). Si vedeva oggi con l'effetto One with the Spirits.

- Test in `grantedConditionRules.test.ts`: «una condizione senza valore non ha il numero» (visto rosso: `Concealed 1`) e «una condizione con valore tiene il numero» (controllo che il numero non sparisca: Maldestro 1, Danno persistente 2).
- Eseguiti: i file di stampa e quelli che usano `buildPrintPage1` in `src/utils` e `src/components` (verdi), `tsc -b` ed eslint puliti.
- Da ricontrollare nel browser: nessuna riga obbligatoria (testo di stampa coperto dal test). Se serve: un personaggio con l'effetto «One with the Spirits» acceso → Stampa → riquadro delle condizioni: «Occultato», senza numero.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok.
- File che nominano le condizioni non di stato in `src/{components,utils,services,types,i18n}` più `conditionRules`, `grantedConditions`, `oracleCurseEffects` (48 file, `maxForks=2`): 47 verdi, 1 rosso (`stealDeath`, sopra); rilanciato dopo la correzione: verde.
- Dopo gli ultimi ritocchi: `ActiveConditions*`, `stealDeath`, `grantedConditionRules` (8 file) verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- test:guardie: **non eseguito**, per il brief (niente suite, audit, `test:guardie` né `check:delegato`: li fa la CI del coordinatore).

## Checklist

1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a.; il nome passa da `getConditionNameIt` come prima.
4. Slug e `_id`: sì, per ogni condizione di `getConditions()` i due formati e i due insieme danno le stesse penalità e le stesse concessioni.
5. Livello: n.a., nessuna soglia toccata.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, le condizioni concesse restano derivate (mai scritte sulla scheda).
8. Desktop e mobile: sì, `ActiveConditions` è usato da entrambe; non provato nel browser.
9. Doppia applicazione: sì. A mano più concessa: una voce, −2 una volta. Due concessioni di Prono: una voce. Combattimento Acquatico più Impreparato: −2, non −4. Le penalità a mano trovate (`activeRules` per l'acquatico, `come-and-get-me` in `featSupplementRules`) sono di circostanza e stanno nello stesso gruppo delle condizioni, quindi vale la peggiore.
10. Il report dice quello che fa il codice: conteggi da un test usa e getta (poi cancellato) sulle regole del loader.
11. Regola dal manuale: sì, p. 412.
12. Advisor: consultato (sezione «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (48 file, sopra); `src/audit` non eseguito.
15. Tutte le strade dello stesso dato: sì. Letti `calculateConditionPenalties` (tutti i suoi chiamanti passano da lì), `getGrantedConditions`, `removeConditionWithGrants`, `ActiveConditions`, `sourcedConditionLines`, `printSheet`, `monsterConditionRolls`, `CombatantConditions`, `situationalRowName`, `useRollAtomFormatter`.
16. Collisioni e doppioni: sì, le schede concesse escludono quelle già presenti (confronto per slug).

Altri lettori controllati: quelli del punto 15; gli ultimi cinque cercavano già per slug o per nome.

## Test visti rossi prima del fix

- `src/utils/grantedConditionRules.test.ts`: «da un talento: Prono…», «da un oggetto: Impreparato…», «da un effetto: Accecato…», «da un effetto: Privo di sensi…», «Prono concesso da talento e da oggetto…», «ogni condizione dei dati…», «togliere Morente salvato come slug lascia Prono…».
- `src/components/desktop/ActiveConditions.test.tsx`: «una condizione salvata con lo slug…», «il Condannato 2 del Guerriero Leggendario…», «la maledizione dell'Oracolo mostra il valore…», «un Prono concesso (non salvato) elenca anche l'Impreparato…».
- Non rossi, per costruzione (controllano che non si raddoppi): «Impreparato messo a mano e concesso da un oggetto…», «Combattimento Acquatico…».

I test di ricalcolo aggiungono la GrantItem a una fonte vera (talento Toughness, oggetto Backpack, effetto Bless) e la tolgono dopo ogni test, perché nessuna fonte dei dati ne concede oggi una con numeri.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375.

1. Fixture `QLV-12-guerriero-della-leggenda-L3`. Scheda aperta → clic sul nome della classe in alto → linguetta «Panoramica» → pulsante «Danno subito dalla debolezza maledetta: Condannato 2» → chiudere. Fra le condizioni: carta «Condannato» con il valore **2** fra i pulsanti «-» e «+», e la X. In inglese: «Doomed» (prima «Unknown», senza pulsanti).
2. Fixture `O3S4-oracolo-forma-ancestrale-L12`. Scheda aperta → clic sul nome della classe → linguetta «Maledizione» → premere due volte «Usa Abilità Vincolata dalla Maledizione» → chiudere. Fra le condizioni: carta «Maldestro» con il valore **2** e sotto «Maledizione oracolare: …» (prima senza il 2).

Dopo l'unione della #742: Mutageno Pallestesico, carta «Accecato» fra le condizioni, Percezione invariata (ecolocalizzazione).

## Non verificato

- Browser, suite completa, `test:isolated`, `test:shuffle`, audit, build, `test:guardie`, `check:delegato`. I test nuovi modificano oggetti condivisi del loader (ripristinati dopo ogni test).
- Unione con la #742: tocca `conditionModifiers.ts` e `ActiveConditions.tsx` in blocchi diversi da questi; conflitti non attesi, ma la base non è stata unita perché la #742 è ancora aperta.

## Advisor

Due consultazioni.
- Prima del codice: correggere dal lato lettore con un solo risolutore, iniettare le regole nei test (quelle reali non potevano essere rosse), controllo slug/`_id` su tutte le condizioni.
- Prima del push: cercare davvero chi salva per slug (ha fatto trovare il Condannato del Guerriero Leggendario), parità con gli `_id` in `stealDeath`, ricette per il browser complete.

## Candidato strumento

`getConditions().find(c => c.id === …)` fuori da `conditionModifiers.ts` perde le condizioni in forma slug → una guardia che scandisce `src` e rifiuta quella ricerca (usare `findConditionData`).
