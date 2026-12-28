# Fix: scelta del talento, talenti concessi, «Compra» in Opzioni arma

## Esito
Fatto: FL-A1 (alto), FL-A2 (medio) e fuori lista g (basso) del QA di ricontrollo su 49c708b65. Branch `claude/fix-scelta-talento` da `lavoro/migliorie-6`.

## File e comportamento
- `src/pages/CharacterSheetPage.tsx`: il selettore aperto da un talento già sulla scheda scrive **solo su quella voce** (suo livello e tipo di posto). Prima scriveva nel posto di classe del livello attuale. Il tipo di selettore segue il posto della voce, non la categoria del talento.
- `src/utils/featSelection.ts`: `openedFeatTarget`, `isLockedFeatEntry`, `replaceIndex` in `applyFeatSelection`.
- `src/utils/backgroundItemFeats.ts`: `isGrantedFeatEntry`; `hasOnlyOriginCopies` → `hasOnlyGrantedCopies`. Una voce concessa (talento, privilegio, specializzazione, origine, dedizione imposta) non si toglie a mano; se c'è anche una copia presa dal giocatore, «Rimuovi» toglie quella.
- `src/components/desktop/FeatBrowser.tsx`: sul talento concesso «Seleziona» è spento, «Rimuovi» non c'è e il dettaglio dice «Il talento aperto viene da un’altra scelta: da qui non si può cambiare.» (chiave nuova `feats.lockedEntry`, EN e IT).
- `src/components/desktop/levelSections.ts`: la riga del talento del background passa l'indice della voce.
- `src/components/desktop/WeaponOptionsModal.tsx`: «Compra» spento se il totale delle monete non basta, come armatura e scudo.
- `docs/MAPPA-APP.md` §2.9: la regola del selettore aperto da una voce e cosa conta come «concesso».

Scelte mie (da «scheda al tavolo», confermate con l'advisor):
- Talento concesso: il selettore resta (si legge il talento) ma non cambia nulla. Un concesso si cambia dalla scelta che lo dà.
- Talento scelto con l'eredità: «Rimuovi» come prima; «Seleziona» spento (si cambia dalla sua riga). Impulsi: «Seleziona» spento (hanno il loro selettore).
- Voce rimasta senza il talento che la dava (catena A → B → C tolta da A): resta removibile e sostituibile, altrimenti non se ne andrebbe più.
- Talento «aggiunto» senza posto: la scelta sostituisce quella voce.

Nessuna regola di gioco coinvolta (difetti d'interfaccia): manuali non consultati.

Altri lettori controllati: `findOpenSlotFeatIndex` e i posti del piano (percorso invariato), `removeSingleDedicationEntry` (preferisce già la copia non concessa), `withoutRemovedFeat`, `clearFeatSlotType` («Svuota», non toccato: vedi «Non verificato»), `getFeatSlotRows`/`isFeatWithoutSlot`, `FeatsPanel` e `SheetTabContent` (passano l'indice), `ShieldOptionsModal` e `ArmorOptionsModal` (avevano già il blocco).

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`: ok.
- Test dei file che citano `backgroundItemFeats`, `featSelection`, `FeatBrowser`, `levelSections`, `onOpenFeatBrowser`: 82 file, 2440 verdi, 1 saltato.
- Test di `WeaponOptionsModal`: 14 file, 146 verdi.
- `npx tsc -b`: pulito. ESLint sui file toccati: 0 errori (1 avviso preesistente in `WeaponOptionsModal.tsx`).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6`: VERDE. Controllo d'area saltato (il comando del brief non ha `--allow`); un AVV per lo `style={{}}` della nota in `FeatBrowser.tsx`, uguale a quello delle tre note gemelle (la classe `detail-prereqs-warning` non ha una regola CSS).
- `src/utils/importCycles.test.ts` e `rawFeatsReads.audit.test.ts`: 16 verdi.
- `npm run test:guardie` col via del coordinatore: verde in 387 s su 5d2218dfb (prima di M1) e in 411 s su 20cbd715e (dopo M1).
- Browser (dev server 5196, poi fermato), Playwright a 1440 e 375, IT ed EN: FL-A1, FL-A2, g come atteso; nessun errore in console.

## Revisione, M1 (indice vecchio)
Le righe di Creazione calcolano l'indice sul piano, che resta indietro rispetto alla scheda (`useWarmPlanCharacter`): un clic veloce dopo una rimozione o una scelta poteva sostituire un'altra voce.
- `CharacterSheetPage.tsx`: l'indice vale solo se la voce ha ancora quel talento a quel livello; altrimenti si cerca la voce con talento e livello; se non c'è più, il selettore è bloccato.
- `levelSections.ts`: le righe del background, del talento libero e di quello aggiunto passano anche il livello della voce.
- Test: 5 nuovi in `CharacterSheetPage.openedFeatEntry.dom.test.tsx`, tutti rossi prima del fix.
- Test mirati (pagina della scheda, `levelSections`, `LevelSidebar`, `FeatBrowser`, `featSelection` e vicini): 26 file, 299 verdi; cicli di import e letture grezze 16 verdi.
- Resta: due copie dello stesso talento **allo stesso livello** non si distinguono (un indice vecchio può indicare la copia gemella).
- Dopo M1, su 20cbd715e: `check:delegato --base` VERDE (con `tsc -b`) e `test:guardie` verde. Nel browser non provato.

## Checklist
1. Test rosso prima del fix: sì (vedi sotto); `FeatBrowserGrantedEntry.test.tsx` è nato dopo il codice (prova il selettore vero e i casi limite di `isGrantedFeatEntry`, che prima non esisteva; il comportamento visibile era già rosso nel test della pagina).
2. Stringhe in entrambe le lingue: sì (`feats.lockedEntry`), provata in IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì (concedente salvato per `_id` provato; nel browser la voce scelta è salvata per `_id`).
5. Livello: sì (PG di 12 e di 11, voce di 4°).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: consultato prima di scrivere il codice e a fine lavoro.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (82 + 14 file).
15. Tutte le strade dello stesso dato: sì (vedi «Altri lettori controllati»).
16. Collisioni e doppioni: sì (copia concessa + copia del giocatore dello stesso talento).

## Test visti rossi prima del fix
- `src/pages/CharacterSheetPage.openedFeatEntry.dom.test.tsx`: 8 rossi prima del fix (PG di 12 e di 11, indice rimasto, talento di abilità in posto generale, talento aggiunto, talento concesso, i due di «Rimuovi»).
- `src/components/desktop/WeaponOptionsModalFunds.test.tsx`: 4 rossi (nessuna moneta e 34,9 mo, EN e IT).

## Advisor
2 consultazioni. Prima del codice: oltre al livello, correggere indice di posto rimasto e tipo di selettore preso dalla categoria; portare «concesso» anche nel livello dati di «Rimuovi». A fine lavoro: ricette solo dalla UI, effetti più larghi dichiarati, guardie sui cicli e sulle letture grezze.

## Effetto più largo da sapere
Anche i talenti scelti **dentro** un altro talento (General Training, figli di Kata di Base, Multitalented e simili) sono «concessi»: aperti dalla linguetta Talenti non hanno più «Rimuovi» né «Seleziona». Si cambiano dalla riga della scelta in Creazione.

## Da ricontrollare nel browser
1. FL-A1, 1440 e 375, IT ed EN. Fixture `Q01-guerriero-arsenale-L12` → Talenti → «Presa Agile dello Scudo» (a 375 poi «Modifica») → il titolo è «Talento di classe – Livello 4» → «Affondo» → Seleziona. Atteso: Affondo al 4° al posto di Presa Agile dello Scudo; «Finale Brutale» resta al 12°.
2. FL-A2, 1440 e 375, IT ed EN. Stessa fixture → Creazione → 2°, «Archetipo gratuito» → «Dedizione dell'Allievo della Perfezione» → Seleziona → carta «TALENTO LIBERO | Incantesimi del Qi». Atteso: niente «Rimuovi», «Seleziona» spento anche scegliendo un altro talento, nota «Il talento aperto viene da un’altra scelta: da qui non si può cambiare.» (EN «The feat you opened comes from another choice, so it cannot be swapped from here.»); chiudendo, la carta resta.
3. g, 1440 e 375, IT ed EN. Fixture `Q01-guerriero-arsenale-L12` com'è (15 mo) → Armi (a 375 Attacco) → opzioni della Spada Lunga +1 → Runa potenza «+2 (… 935 mo)». Atteso: «Compra (900 mo)» spento con «Fondi insufficienti». Poi Annulla → Equipaggiamento → Valuta, matita → MP 90 → spunta → di nuovo la stessa scelta: «Compra (900 mo)» acceso; comprando restano 1 mp e 5 mo.

4. M1, 1440 e 375. In Creazione togliere un talento di 2° e cliccare subito la riga «Talento aggiunto» o «Talento libero» di un livello più alto, poi «Seleziona»: cambia quella voce, non un'altra.

## Non verificato
- «Svuota» nel selettore (anche in quello bloccato) è invariato: rimuove tutti i talenti di quel tipo di posto dopo conferma. `clearFeatSlotType` include le voci con `grantedBy` che occupano un posto (eredità, dedizione imposta); non l'ho cambiato né provato.
- Scegliere da un posto **vuoto o del piano** segue il percorso di prima (confronta anche la fonte della voce).
- Suite completa, audit, build: al coordinatore.
