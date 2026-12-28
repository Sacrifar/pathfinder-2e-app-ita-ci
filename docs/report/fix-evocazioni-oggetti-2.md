# Seguiti delle evocazioni da oggetto

## Esito

Fatto: 4 correzioni (punti 1, 2, 5, 6) e 2 verifiche senza modifiche al codice (punti 3, 4). Branch `claude/fix-evocazioni-oggetti-2` da `origin/lavoro/migliorie-6` (`14e7623f7`), PR in bozza verso `lavoro/migliorie-6`. Revisione approvata senza rilievi; base aggiornata a `9a39c240d` (unione senza conflitti), `check:delegato` e `test:guardie` verdi.

| Punto | Esito |
|---|---|
| 1. Bacchetta della Marionetta di Cenere rotta | corretto |
| 2. Freccia Vipera tolta mentre la creatura si carica | corretto |
| 3. Frammenti senza `instanceId` | non succede nell'app: `migrateCharacter` li assegna già. Aggiunto il test |
| 4. Artiglio di Wyrm base ed Evoca Drago di classe | non è una regressione. Aggiunto il test |
| 5. «Vento di Gusto» | corretto, con altri tre nomi sbagliati nello stesso oggetto |
| 6. (aggiunto dal coordinatore) Il controllo del punto 2 per ogni fonte da oggetto | corretto |

## File e comportamento

- `src/utils/summonSources.ts`: una bacchetta rotta o distrutta non è più offerta come «Fonte», nemmeno se ce n'è un'altra sana in inventario. Se si è rotta o distrutta con il sovraccarico di oggi resta fino al riposo (il lancio c'è stato), ma solo per chi può lanciarla. Con la sola bacchetta rotta la linguetta Compagni non compare.
- `src/components/desktop/summonPickerLogic.ts` (punti 2 e 6): se l'oggetto della fonte non c'è più quando la creatura ha finito di caricarsi, niente creatura e il selettore dice «L'oggetto non è più disponibile.». Vale per tutte le strade:
  - «Fonte» del selettore (Bacchetta della Marionetta di Cenere, Sigillo, Artiglio di Wyrm, Sacco di Gatti, Stella Vuota, Gemma, Freccia Vipera, Frammenti, bulbi, pergamene): la fonte si ricalcola sul personaggio di quel momento; deve avere la stessa chiave e offrire ancora la creatura scelta (un Sigillo spostato sull'armatura non dà più il lupo). Un'altra copia in inventario non viene toccata.
  - Tra gli «Incantesimi» (bacchette magiche, oggetti con incantesimi, oggetti personalizzati): niente creatura se al clic l'incantesimo lo davano solo oggetti e ora non lo dà più nessuno.
  - «Evoca…» sulla riga di un bastone o di un oggetto personalizzato: conta quella riga (`sourceStillThere`), anche se un'altra fonte ha lo stesso incantesimo.
  - Non si blocca: un altro oggetto tolto, l'uso o le cariche spese nel frattempo, la bacchetta rotta dal sovraccarico, un incantesimo di classe o innato proprio, il talento Famiglio Spaventoso.
- `SummonPickerModal.tsx`: nuova proprietà `sourceStillThere`.
- `spells/StaffSection.tsx`, `spells/InnateSpellsTab.tsx`, `utils/summonRules.ts`: la riga passa il suo controllo al selettore. `StaffSection` è sempre montata (senza bastoni non disegna nulla) e il selettore degli innati sta fuori dall'elenco: così resta aperto, e il messaggio si vede, anche se sparisce l'ultimo bastone o l'ultima riga innata.
- `utils/summonSources.ts` (punto 6): le righe innate di un oggetto personalizzato sono segnate `fromItem`.
- `src/data/spellGrantingItems.ts` (Attenuatore del Portale, note italiane): Vento di Gusto → Raffica di Vento, Macerie Polverizzanti → Macerie Martellanti, Flora Fiorente → Flora Rigogliosa, Picca Impalante → Punta Trafiggente. Sono i nomi di `spells.it.json`: nessun termine nuovo.
- Punto 3: `types/character.ts` (`migrateCharacter`) dà un `instanceId` a ogni voce che non ce l'ha, e ci passano il caricamento della scheda (anche da sincronizzazione o da un'altra linguetta, `prepareStoredCharacter`), l'importazione JSON, il link di condivisione, l'elenco dei personaggi e la consegna dei doni del GM. Le aggiunte all'inventario che ho guardato lo assegnano da sé: catalogo di oggetti, armi e difese (`sheetCharacterActions`, `defenseEquip`), oggetti dei talenti, tesori, personalizzati, libreria del GM, doni, Alchimia Rapida, Inventore, scudo di luce solida.
- Punto 4: la fonte dell'artiglio salta solo la riga dell'artiglio stesso. Gli incantesimi di classe vengono da un'altra funzione, e i cuori incantati non entrano mai in `knownSpells` (`listOnly`). La frase della Decisione 8 del report precedente («la fonte toglie anche l'Evoca Drago libero») vale solo per l'Evoca Drago dell'artiglio.
- `docs/MAPPA-APP.md`: aggiornata la riga «Oggetto che lancia un incantesimo».

Frasi delle description implementate:

- Wand of the Ash Puppet: «once per day, plus overcharge» e «You cast Disintegrate. If the spell reduces a living creature to fine powder, you animate that creature's ashes into a Sulfur Zombie».
- GM Core p. 282, «Overcharging a Wand»: dopo il lancio del giorno si può lanciare ancora una volta, poi prova semplice CD 10 (successo: rotta; fallimento: distrutta); sovraccaricarla di nuovo quel giorno la distrugge senza lancio, anche se riparata. Casi coperti dai test: rotta e distrutta dopo il sovraccarico, rotta o distrutta senza sovraccarico di oggi, riposo.

## Test visti rossi prima del fix

- `src/utils/summonItemUse.test.tsx` › «Bacchetta rotta o distrutta (senza il sovraccarico di oggi): non evoca nessuno, e la copia sana non le presta la riga».
- `src/utils/summonItemUse.test.tsx` › «Bacchetta rotta dal sovraccarico: la creatura di quel lancio fino al riposo, per chi può lanciarla» (rossa per la parte dopo il riposo).
- `src/utils/summonItemUse.test.tsx` › «anche la Freccia Vipera, che non ha una riga: quella scelta tolta nel frattempo non dà la creatura».
- `src/data/spellGrantingItems.test.ts` › «la nota italiana di ogni elemento nomina l'incantesimo come lo chiama l'app» (4 nomi).
- Punto 6, 14 rossi in `summonItemUse.test.tsx` («la fonte da oggetto sparisce mentre la creatura si carica: ogni tipo di fonte») e nel nuovo `components/desktop/SpellsPanel.evocazioneOggetto.dom.test.tsx`: Bacchetta della Marionetta di Cenere, Sigillo (tolto e spostato), Artiglio di Wyrm, Sacco di Gatti, Stella Vuota; tra gli «Incantesimi» bacchetta magica, Artifex Telluria, oggetto personalizzato; riga del bastone e riga innata (funzioni mancanti); le tre prove sui componenti.
- Punto 6, verdi già prima: Frammento, bulbo, Gemma, pergamena (si consumano) e i controlli di ciò che non va bloccato (compresi talento Famiglio Spaventoso e innato proprio, aggiunti alla fine).
- La voce nuova in `featLevelReaders.audit.test.ts` registra una chiamata nuova a `getActiveFeats` (`summonPickerLogic`), come chiede quella guardia: non è un test cambiato per farlo tornare verde.
- Mai rossi, perché il comportamento c'era già: «due Frammenti di elementi diversi: la scheda li distingue al caricamento…» e i due casi di «Artiglio di Wyrm e un Evoca Drago che si ha già da sé». Il primo l'ho provato togliendo il passo di caricamento dal test: così diventa rosso (spariscono tutti e due i Frammenti).

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data` sulla base nuova: nessun cambiamento.
- Test dell'area (tutti i file di `src/` fuori da `src/audit` che nominano le fonti di evocazione, le due armi e l'Attenuatore, il registro degli oggetti, il sovraccarico o la linguetta Compagni; `maxForks=2`): 43 file, 741 verdi.
- `npx tsc -b`: pulito. `eslint` sui 5 file di codice toccati: pulito.
- Punto 6: test dell'area (i file di `src/` fuori da `src/audit` che nominano selettore, fonti, bastoni, schede Incantesimi e Compagni; `maxForks=2`): 108 file, 2709 verdi e 1 rosso, la guardia `featLevelReaders.audit.test.ts` (nuova chiamata a `getActiveFeats` da registrare); registrata e rilanciata, 9 su 9. `tsc -b` pulito; `eslint` sui file toccati: 0 errori, 1 avviso che c'era già (`SummonPickerModal.tsx`, fast refresh).
- Dopo il via, con la base `9a39c240d` unita (nessun conflitto), uno alla volta:
  - `npm run generate:pf2e-data` e `npx tsc -b`: puliti.
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<elenco di «Sovrapposizioni»>"`: ESITO VERDE (13 file; 9 file di test dei file cambiati e fixture QA verdi, eslint 0).
  - `npm run lint`: 0 errori, 61 avvisi (tetto 62).
  - `npm run test:guardie` (con gli audit): verde. Principale 94 file, 5471 verdi e 32 saltati; audit 14 file, 195 verdi e 3 saltati; isolati 3 file, 14 verdi.
- Suite completa, `test:isolated` intera, `audit:effects` intero e build: non lanciati.

## Checklist

1. Test rosso prima del fix: sì per i punti 1, 2 e 5; i test dei punti 3 e 4 fissano un comportamento che c'era già.
2. Stringhe in entrambe le lingue: nessuna stringa nuova; corrette solo le note italiane (le inglesi erano giuste).
3. Nomi inglesi nell'interfaccia italiana: nessuno aggiunto.
4. Slug e `_id`: la bacchetta si riconosce dallo stato `wand` della voce, non dal nome; la freccia da `consumes`.
5. Livello: n.a.
6. Pannello situazionale: non toccato.
7. Dati calcolati non salvati: la copia «come prima del sovraccarico» serve solo alla lettura, non si salva.
8. Desktop e mobile: stessi componenti (`PetsPanel`, selettore). Una differenza, nel punto 6: sul telefono l'avviso non si vede se con l'oggetto sparisce la linguetta (vedi «Decisioni», 6).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regole: description della bacchetta; GM Core p. 282 per il sovraccarico.
12. Advisor: sì.
13. Estensione ad altri oggetti: il controllo sulla bacchetta rotta vale per ogni fonte con `wand` (oggi solo la Marionetta di Cenere); quello sull'oggetto sparito per ogni fonte da oggetto (punto 6).
14. Test dell'area: vedi «Comandi eseguiti».
15. Strade dello stesso dato: fonti di evocazione → `PetsPanel`, `SummonPickerModal`, `sheetTabs.hasCompanionSource`; note dell'Attenuatore → riga degli Innati, dettagli dell'oggetto.
16. Collisioni: chiavi delle fonti invariate.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375, in italiano. Fixture **CT1-mago-consumabili-talismani-L16**, ogni riga dalla fixture appena caricata.

1. Equipaggiamento › aggiungi dal catalogo «Bacchetta della Marionetta di Cenere». Compagni › «+ Aggiungi evocazione» › Fonte: c'è «Bacchetta della Marionetta di Cenere» (una creatura, «Zombie di Zolfo»). Chiudi. Incantesimi › Incantesimi innati, riga Disintegrare della bacchetta: «Lancia» (chiudi i dadi), poi «Sovraccarica» (chiudi i dadi), poi «Successo: rotta». In Compagni la Fonte c'è ancora. Riposo › «Riposo lungo»: la Fonte della bacchetta non c'è più (restano le altre). Equipaggiamento › la bacchetta › «Ripristina»: la Fonte torna.
2. Compagni › «+ Aggiungi evocazione» › Fonte «Gemma Elementale» e le altre della fixture sono invariate; Fonte «Artiglio di Wyrm (Superiore)»: 6 draghi.
3. Equipaggiamento › aggiungi «Attenuatore del Portale», investilo e scegli l'elemento Aria: nei dettagli dell'oggetto, sotto «Aria», si legge «Lancia Raffica di Vento (rango 1)»; in Incantesimi innati tocca la riga: nel dettaglio dell'incantesimo c'è «Attenuatore del Portale: Lancia Raffica di Vento (rango 1)». Con Terra «Lancia Macerie Martellanti (rango 1)», con Legno «Lancia Flora Rigogliosa (rango 1)».

Punto 6, le evocazioni normali non devono dare l'avviso «L'oggetto non è più disponibile.» (ricette 4-7, stessa fixture, ognuna da capo):

4. Compagni › «+ Aggiungi evocazione» › Fonte «Gemma Elementale» › una creatura › «Evoca»: la creatura compare, la gemma cala di uno.
5. Equipaggiamento › aggiungi «Bacchetta Magica (Incantesimo di 1° Rango)» e scegli Evoca Animale. Compagni › «+ Aggiungi evocazione» › Fonte «Incantesimi», Evoca Animale, rango 1 › una creatura › «Evoca»: la creatura compare.
6. Equipaggiamento › aggiungi «Bastone Animale» e impugnalo. Incantesimi › Incantesimi innati: sotto i bastoni «Prepara», poi «Evoca…» sulla riga Evoca Animale › una creatura › «Evoca»: la creatura compare. Rimuovi il bastone: il blocco dei bastoni sparisce del tutto, senza titolo vuoto.
7. Equipaggiamento › crea un oggetto personalizzato indossato che dà Evoca Animale (rango 3, una volta al giorno). Incantesimi › Incantesimi innati › «Evoca…» sulla sua riga › una creatura › «Evoca»: la creatura compare.

L'oggetto tolto durante il caricamento (Freccia Vipera compresa) non si riproduce a mano (la creatura si carica in un istante): è coperto dai test.

## Non verificato

- Nessuna prova nel browser; i nomi dei tasti e della creatura nelle ricette vengono dai testi e dal codice dell'app, non da una schermata.
- Punto 3: non ho passato in rassegna ogni scrittura dell'inventario del codice, solo le strade elencate sopra.
- Il ritorno della Fonte dopo «Ripristina» (ricetta 1) viene dalla lettura del codice (`gear/WandConfig.tsx`), non da un test.
- Punto 6: il caso vero (un oggetto che sparisce da sincronizzazione mentre la creatura si carica) è provato solo con i test.
- Punto 6, limite visto leggendo il codice: se con l'oggetto sparisce l'intera linguetta (Incantesimi o Compagni di chi le aveva solo per quello), sul telefono il selettore si chiude senza avviso («Decisioni», 6). Sul desktop la linguetta aperta resta disegnata (`DesktopCharacterLayout` torna indietro solo da «Forma», `SheetTabContent` disegna quella scelta) e l'avviso si vede.

## Visto di passaggio (fuori ambito, non corretto)

- Un inventario che non passa da `migrateCharacter` e ha due copie senza `instanceId`: consumando se ne vanno tutte e due, non solo quella scelta (`itemGrantedSpellList.consumeCopy`, che confronta per chiave). Non ho trovato strade dell'app che ci arrivino.
## Candidato strumento

Candidato strumento: quattro nomi di incantesimo sbagliati in un solo oggetto, scritti a mano in `descriptionIt` → una guardia su tutte le `descriptionIt` / `noteIt` del registro degli oggetti che confronti i nomi degli incantesimi citati con `spells.it.json`.

## Decisioni (opzione consigliata, da confermare)

1. Bacchetta della Marionetta di Cenere rotta o distrutta con il sovraccarico di oggi: la creatura si può aggiungere fino al riposo, come per le altre bacchette (Decisione 13 del report precedente). Rotta da un giorno prima: no.
2. Punto 3: nessuna migrazione nuova, esiste già.
3. Punto 5: corretti anche gli altri tre nomi sbagliati dello stesso oggetto, con una guardia sulle sue 18 note.
4. Punto 6: «non c'è più» comprende anche l'oggetto non più utilizzabile (cuore incantato staccato o spostato, bastone non più preparato, oggetto personalizzato non più indossato).
5. Punto 6: tra gli «Incantesimi», se al clic c'erano un incantesimo di classe e una bacchetta e viene tolta la bacchetta, la creatura si aggiunge (l'incantesimo di classe c'è). Uno slot preparato speso durante il caricamento non blocca nulla.
6. Punto 6, dipendenza non toccata: `src/components/mobile/MobileCharacterSheet.tsx`. Sul telefono, se l'oggetto era l'unico motivo della linguetta (es. guerriero con la sola Freccia Vipera o un Frammento), la scheda torna a «Build» e il selettore si chiude: la creatura non si aggiunge, ma l'avviso non compare. Opzione consigliata: lasciare così (succede solo se l'oggetto sparisce da sincronizzazione nell'istante del caricamento). Alternativa: non cambiare linguetta finché il selettore è aperto.

## Altri lettori controllati

`getSummonItemSources` / `getExtraSummonSources`: `SummonPickerModal.getActiveExtraSummonSources`, `PetsPanel`, `hasItemSummonSource` → `sheetTabs.hasCompanionSource`. `consumeSummonSourceItem`: solo `summonPickerLogic.applySummon`. `SummonPickerModal`: `PetsPanel` e `SpellRow` (tutte le fonti), `InnateSpellsTab` e `StaffSection` (dalla riga). `getSummonSpellSources`: selettore, `summonPickerLogic`. Note dell'Attenuatore: `itemGrantedSpellList` (`noteIt`) e `SpellGrantingConfig`.

## Advisor

Quattro consultazioni.

1. Prima di scrivere: confermato il disegno; chiesti il test del punto 4 a livello di selettore, il passaggio da `migrateCharacter` per il punto 3 e i quattro nomi insieme.
2. Prima di consegnare: nessun rilievo sul codice; corretto il report (ricette 1 e 3, pagina del manuale, portata del punto 3, «Visto di passaggio» e candidato strumento).
3. Punto 6, prima di scrivere: ricalcolare la fonte con la stessa funzione che la offre, controllo proprio per le righe di bastone e oggetto personalizzato, selettore che non si smonta con l'oggetto, controlli su ciò che non va bloccato.
4. Punto 6, prima di consegnare: nessun difetto bloccante; verificati linguette del desktop e blocco dei bastoni (stesso filtro di prima), aggiunti due controlli, segnalato il limite sul telefono.

## Sovrapposizioni

Elenco per `--allow`: `src/utils/summonSources.ts`, `src/utils/summonRules.ts`, `src/utils/summonItemUse.test.tsx`, `src/components/desktop/summonPickerLogic.ts`, `src/components/desktop/SummonPickerModal.tsx`, `src/components/desktop/SpellsPanel.evocazioneOggetto.dom.test.tsx`, `src/components/desktop/spells/StaffSection.tsx`, `src/components/desktop/spells/InnateSpellsTab.tsx`, `src/utils/featLevelReaders.audit.test.ts`, `src/data/spellGrantingItems.ts`, `src/data/spellGrantingItems.test.ts`, `docs/MAPPA-APP.md`, `docs/report/fix-evocazioni-oggetti-2.md`.
