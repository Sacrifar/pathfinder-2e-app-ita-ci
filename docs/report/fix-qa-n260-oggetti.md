# Fix QA n260: scudo, arma Grande, testi (bassi 1-3)

## Esito
Fatto: i tre punti del brief, i due aggiunti dal coordinatore e la bassa della revisione. Branch `claude/fix-qa-n260-oggetti` (da `lavoro/migliorie-6`, 47cba788d), PR in bozza #602. `test:guardie` verde.

## File e comportamento
- `src/components/desktop/ShieldOptionsModal.tsx`: nel riquadro delle statistiche l'etichetta è «Durezza» / «Hardness» (chiave `ui.hardness`, già nei due dizionari). «Sovrascrivi durezza» resta solo sul campo di sovrascrittura.
- `src/components/desktop/GearPanel.tsx`: il dettaglio di armi, armature, scudi e oggetti legge l'Ingombro della voce di inventario (`selectedEntry.bulk`), come la riga dello zaino e la stampa; il catalogo resta solo di riserva. Vale per un pezzo, come la riga dello zaino (la stampa moltiplica per la quantità). Tiene Grande, materiale e sovrascrittura manuale.
- `src/i18n/it.ts`: le tre stringhe con «Large» dicono «Grande».
- Test: `GearPanelItemBulk.qaN260.dom.test.tsx` (nuovo, IT ed EN) e un caso in `OptionsModalsIt.test.tsx`.

### Aggiunta chiesta dal coordinatore (stessa PR)
- `ArmorOptionsModal.tsx`: l'Ingombro in «Armatura base» è quello della voce (materiale, sovrascrittura salvata), come zaino, dettaglio e stampa; con Costruzione Pesante resta 3, come nel totale. Mostra il valore salvato, non quello che si sta digitando nel modulo.
- `ShieldOptionsModal.tsx`, `en.ts`, `it.ts`: titolo del riquadro con la chiave nuova `shield.currentStats` («Current Stats» / «Statistiche attuali»).
- Regola (Player Core, Armor Statistics, Bulk): «This entry gives the armor's Bulk, assuming you're wearing the armor»; trasportata ha di norma 1 in più (1 in tutto se Leggera). La finestra riguarda l'armatura indossata, quindi mostra il valore indossato. L'app non aggiunge il +1 alle armature trasportate (vedi «Non verificato»).
- L'app non ha armature Grandi (la spunta «Arma Grande» c'è solo per le armi), quindi lì non c'è un ×2 da applicare.
- Rilievo della revisione: `weapons.isLarge` ora dice «Arma Grande» (era «Arma grande»); aggiornata l'attesa di `qaN259Items.dom.test.tsx`, che cercava la spunta con il vecchio testo.

### Seconda aggiunta del coordinatore: un solo calcolo dell'Ingombro (sostituisce la lettura diretta della voce descritta sopra)
- `encumbrance.ts`, `getBulkReader`: unico calcolo per totale, Ingombrato, riga dello zaino, dettaglio, capienza e riduzione dei contenitori, stampa, esportazione in testo e «Opzioni armatura». Niente viene salvato: `item.bulk` resta il valore da indossata.
- Player Core, Armor Statistics, Bulk: «This entry gives the armor's Bulk, assuming you're wearing the armor and distributing its weight across your body. A suit of armor that's carried usually has 1 more Bulk than what's listed here (or 1 Bulk total for armor of light Bulk).» Foundry (`item/physical/helpers.ts`, `Bulk.increment`) fa lo stesso per ogni armatura non indossata, e la trascurabile diventa L: seguito Foundry (il manuale non ne parla).
- Indossata = la voce nello slot di Difesa, la stessa della CA; la spunta «Indossati» della voce non conta. Un'altra copia pesa +1; con quantità 2 una sola è indossata.
- Vale anche per vesti e Abiti da Esploratore non indossati nello slot (L → 1), come in Foundry.
- Un Ingombro sovrascritto a mano è il valore da indossata: trasportata ne ha 1 in più.
- Addestramento nel Reggimento Corazzato («You treat heavy armor as being 1 Bulk lighter than it actually is») toglie 1 anche alla pesante trasportata, dopo il +1; Armatura del Sacerdote Guerriero («armor you wear of 2 Bulk or higher») solo alla indossata.
- Costruzione Pesante e le due riduzioni ora si vedono anche in riga, dettaglio e stampa (prima solo nel totale), come l'Ingombro degli oggetti con interruttore (Scudo di Virgulto, Calderone Ambulante). Costruzione Pesante e riduzione del Sacerdote Guerriero non colpiscono più le copie di scorta con lo stesso id.
- Effetto sui personaggi esistenti: chi ha armature di scorta porta più Ingombro e può diventare Ingombrato.
- Test riscritti sulla regola: `statBlock.test.ts` (armature di scorta delle fixture), `oldSavedItemName.test.ts` (Cotta non indossata: Bulk 2). 
- Fixture `O3S4-ranger-piastre-L4` (rilievo medio della revisione): ora è **Ingombrata** (4 indossata + 3+1 di scorta = 8, limite 5 + For 2 = 7), e resta così: la ricetta VA2 e il `check` mostrano l'effetto (CA 22/16/22 → 21/15/21 per Maldestro 1, Velocità 4,5 m → 1,5 m), con le asserzioni esplicite su Ingombro 8 oltre il limite, prima e dopo «Scambia». Nel JSON cambiano solo `speed.land` ed `encumberedByBulk`. Il tentativo precedente (aggiungere Hefty Hauler) era sbagliato: richiede Atletica addestrata, che il Ranger non ha, e nascondeva la regola.

Regola (Player Core p. 270, Items and Sizes, tabella Differently Sized Items): un oggetto per creature Grandi ha Ingombro ×2, Leggero diventa 1, trascurabile diventa Leggero. Il calcolo c'era già (`getLargeWeaponBulk`, salvato nella voce); sbagliava solo il dettaglio.

Altri lettori controllati: riga dello zaino (`GearPanel`, `item.bulk`), contenitori e barra dell'Ingombro (`getEquipmentItemBulk`, `getBulkStatus`), stampa (`printInventory`), `WeaponOptionsModal` (scrive il valore). La scheda mobile usa lo stesso `GearPanel`.
Per l'armatura: `DefensePanel` è l'unico chiamante di `ArmorOptionsModal` (passa l'armatura con le alterazioni e la voce di inventario), `buildArmorOptionsItem` scrive l'Ingombro nella voce, `getBulkStatus` decide il valore di Costruzione Pesante.

## Comandi eseguiti
- `npm run generate:pf2e-data`: ok.
- `npx vitest run` sui test dell'area (opzioni, `GearPanel*`, armi Grandi, materiali, stampa, ingombro, `src/i18n`), `maxForks=2`: 47 file, 376 test verdi.
- `npx eslint` sui file toccati e `npx tsc -b`: puliti.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "…"`: VERDE, rifatto alla fine sui 9 file cambiati.
- Dopo l'aggiunta: 45 file, 340 test dell'area verdi (`maxForks=2`), lint e `tsc -b` puliti.
- test:guardie: VERDE sullo stato finale del codice (c339906bd), 4547 test passati e 30 saltati in 89 file, circa 8,5 minuti.

- Dopo il calcolo unico: i test che leggono l'Ingombro e le fixture QA verdi (`maxForks=2`), lint pulito. `tsc -b`, `check:delegato` e `test:guardie` sul codice di 2331a3b69 ancora da lanciare (PC di altre sessioni): l'esito di guardie qui sopra vale per lo stato precedente.
- Dopo la correzione della fixture O3S4: `qaFixtures.test.ts` 2348 passati e 30 saltati, lint pulito.
- Stato finale, dopo il merge di `lavoro/migliorie-6` (1d54b4e00, merge b7f5599e4, senza conflitti): `tsc -b` 0 errori, `check:delegato` VERDE (19 file), `test:guardie` VERDE (4582 passati e 30 saltati in 90 file, 542 s). Chiude il «ancora da lanciare» sopra.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì, una chiave nuova (`shield.currentStats`) in en e it; l'inglese di «Large» è già giusto.
3. Nomi inglesi nell'interfaccia italiana: sì, tolti i tre «Large».
4. Slug e `_id`: n.a., nessun rilevatore.
5. Livello: n.a., nessun effetto legato al livello.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, solo lettura.
8. Desktop e mobile: sì, componenti condivisi; righe sotto a 1440 e 375.
9. Doppia applicazione: sì, il dettaglio non ricalcola l'Ingombro, legge quello salvato.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: il dettaglio ora mostra l'Ingombro della voce anche per armature, scudi e oggetti: stesso valore della riga dello zaino.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì (lettori sopra); resta l'eccezione in «Non verificato».
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix
- `src/components/desktop/GearPanelItemBulk.qaN260.dom.test.tsx` › «it/en: dettaglio, zaino e stampa dicono 2» (ricevuto «Ingombro: 1» / «Bulk: 1»).
- `src/components/desktop/OptionsModalsIt.test.tsx` › «la durezza è etichettata «Durezza», non «Sovrascrivi durezza»».
- `OptionsModalsIt.test.tsx` › «il titolo del riquadro non ripete «PF attuali»».
- `OptionsModalsIt.test.tsx` › «è quello della voce (come zaino, dettaglio e stampa), non quello di catalogo».
- Il caso «con Costruzione Pesante resta quello che conta il totale (3)» è una guardia: la finestra mostrava già 3 (il suo unico rosso è stato un errore della preparazione del test).
- `ArmorCarriedBulk.qaN260.dom.test.tsx`: tutti e 9 i casi rossi prima del calcolo unico.
- Il punto 3 è solo testo: nessun test dedicato.

## Advisor
Tre consultazioni; le prime due: prima del codice, leggere l'Ingombro della voce invece di ricalcolare Grande, e non cambiare il valore di «Sovrascrivi durezza». Alla fine: rifare `check:delegato` su tutti i file, correggere i nomi nelle ricette del browser, completare lettori e PR.

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Fixture `O3S3-guerriero-rune-armatura-scudo-L8`, a 1440 e 375, in italiano.
1. Difesa → «Opzioni scudo»: nel riquadro delle statistiche si legge «Durezza: 5»; sotto, il campo di sovrascrittura si chiama ancora «Sovrascrivi durezza».
2. Equipaggiamento → «Spada Lunga +1 (Infuocata)» (dopo la spunta diventa «Spada Lunga Grande +1 (Infuocata)») → «Impugna»; poi nelle opzioni di quell'arma spuntare «Arma Grande»: la riga sotto dice «Arma Grande: prezzo ×2 · Maldestro 1 (arma Grande)». «Salva senza pagare».
3. Sulla carta del Colpo della Spada Lunga: spunta «Maldestro 1 (arma Grande)», suggerimento al passaggio del mouse con «arma Grande».
4. Equipaggiamento: la riga della Spada Lunga Grande mostra 2; aprendola: «Ingombro: 2» (in inglese «Bulk: 2»).
5. Difesa → «Opzioni scudo»: il riquadro in alto a sinistra si intitola «Statistiche attuali» (in inglese «Current Stats»), con sotto «PF attuali» e «Durezza».
6. Difesa → «Opzioni armatura» («Corazza +2 (Resiliente)», Ingombro 2): scrivere 3 in «Sovrascrivi ingombro», «Salva senza pagare», riaprire: in «Armatura base» si legge Ingombro 3, lo stesso della riga della Corazza in Equipaggiamento.
7. Fixture `O3S4-ranger-piastre-L4`, Equipaggiamento: «Armatura Completa dei Cavalieri Infernali» (indossata) mostra 4, «Mezza Armatura dei Cavalieri Infernali» mostra 4 (3 + 1); nel dettaglio «Ingombro: 4» per entrambe; la barra in alto segna 8 su un limite di 7, «Ingombrato»; CA 21, Velocità 1,5 m.
8. Stessa scheda: «Mezza Armatura…» → «Scambia»: la Mezza mostra 3, la Completa 5; barra 8, ancora «Ingombrato», CA 21. La stampa ripete 3 e 5.
9. Una Cotta di Maglia di scorta pesa 3 in zaino, dettaglio, stampa, esportazione in testo e totale; messa in uno zaino conta 3 per la capienza; delle vesti (L) di scorta pesano 1; lo Scudo d'Acciaio non cambia.

## Non verificato
- Nessuna prova nel browser (non richiesta dal brief).
- Visto e non corretto: trascinare in un contenitore l'armatura che è nello slot di Difesa non la toglie (CA, penalità e Ingombro restano da indossata).
