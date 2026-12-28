# Fix QA n258: vendita, materiali, inventario

## Esito
Fatto (6 punti su 6), branch `claude/fix-qa-n258-vendita` da `bb842e644`. `test:guardie` da lanciare (aspetto il turno del PC).

## File e comportamento
- `src/data/materialPrices.ts` (nuovo): prezzi per grado di armi, armature e scudi (adamantio, ferro freddo, argento, Argento dell'Alba, Legno Crepuscolare, oricalco; `mithral` e `darkwood` come alias vecchi).
- Regola (GM Core p. 228, 233, 240 e introduzione ai materiali): il prezzo del materiale è quello dell'oggetto intero non magico, quindi **sostituisce** il prezzo base (mai sotto il base); le rune si sommano. Armi: prezzo + 1/10 per Ingombro, sotto 1 Ingombro conta 1. Armature: Ingombro trasportato (indossato + 1). Scudi: prezzo fisso per brocchiero, scudo, scudo torre.
- `materialCost.ts`, `sellItems.ts`: un solo calcolo per «Compra» e vendita. Dettaglio dello zaino: con un materiale mostra il prezzo della copia (rune comprese), come la vendita.
- **Scelta in più:** le finestre delle opzioni ora fanno scegliere il grado anche per i materiali ufficiali (senza, il grado basso non si poteva comprare). Un oggetto salvato senza grado vale come grado standard (come già dice il suo nome); l'oricalco ha solo il grado alto.
- Vendita: «Venduto 1 oggetto» (anche con la cassa comune); copie identiche «· 2».
- Esemplare: sotto il menu chiuso compare il nome completo quando è una copia numerata (nessun CSS toccato).
- Righe armi dello zaino, titolo del dettaglio, stampa, «Riordina inventario» mobile e avviso dei doni: nome composto con le rune (`getInventoryItemName`; `getRecomposedItemName` è ora un alias).

Altri lettori controllati: `getItemUnitPriceGp` (solo vendita e ora dettaglio), `getMaterialUpgradeCost` (tre finestre opzioni), `getInventoryItemName`/`getRecomposedItemName` (zaino, stampa, SessionQueue, statBlock, Inventore, Esemplare, attivazioni).

## Decisioni prese (da confermare)
- Revisione #599 (decisione del coordinatore): un oggetto salvato senza grado vale il grado più basso del materiale (ferro freddo 44 mo su un'arma di 1 Ingombro; adamantio standard, oricalco alto: 24.750 mo). Il nome non cambia. Questo supera la riga sul grado standard scritta sopra.
- Scelta nuova nella finestra: grado più alto entro il livello del personaggio, altrimenti il più basso; il menu mostra quel prezzo (supera «grado standard» qui sotto). Corretti anche l'arma già Grande (×2 anche in «Compra», supera l'ultima voce di questo elenco) e tre spazi.
- Browser: Spada Lunga già Grande + ferro freddo basso, «Compra» 86 mo, valore 88 mo.
- Oggetto con prezzo base più alto di quello del materiale (oggetto specifico): il materiale si somma, mai gratis.
- Armature: Player Core, «A suit of armor that’s carried usually has 1 more Bulk than what’s listed» (il loader dà l'Ingombro indossato della tabella).
- Il menu del materiale mostra livello e prezzo del grado standard (o l'unico) per quell'oggetto.
- La riga sotto il menu dell'Esemplare si vede anche a 1440.
- Arma già Grande a cui si aggiunge un materiale: «Compra» chiede il prezzo ×1, la vendita la valuta ×2 (non corretto).

## Comandi eseguiti
- Test mirati e dei lettori (`maxForks=2`): verdi.
- Audit `nonEsiste`, `k9Names`, `tabelleMano` (config audit): verdi.
- `npx tsc -b`: pulito.
- test:guardie: verde in 398 s, dopo l'unione di `origin/lavoro/migliorie-6` `1d65c1ec2` (supera le righe «non ancora lanciato»).
- test:guardie: non ancora lanciato.

## Checklist
1. Test rosso prima del fix: parziale (vedi sotto). 2. EN e IT: sì. 3. Nomi inglesi in IT: no, nessuno nuovo. 4. Slug e `_id`: n.a. 5. Livello: n.a. 6. Pannello situazionale: n.a. 7. Dati calcolati salvati: no (si salva solo il grado scelto). 8. Desktop e mobile: sì. 9. Doppia applicazione: sì, il materiale sostituisce il base una sola volta. 10. Report = codice: sì. 11. Regola dal manuale: sì (sopra). 12. Advisor: una consultazione (prezzo del dettaglio, etichette del menu materiali, audit, test della vendita). 13. Estensione ad altri oggetti: armature e scudi, stessa tabella del manuale, test per ciascuno. 14. Test dell'area: sì. 15. Lettori del dato: sì (sopra). 16. Collisioni: la numerazione usa `itemKey`.

Test esistenti riscritti sulla regola: `sellItemsConfigured` (materiale al posto di base + 20), `materialCost`, `RuneDowngradeCost`, fixture O3S3 (lo zaino ora porta le rune).

## Test visti rossi prima del fix
`sellItemsConfigured.test.ts` (3), `materialCost.test.ts`, `RuneDowngradeCost.test.tsx` e fixture O3S3 (in `qaFixtures.test.ts`) sono diventati rossi con il nuovo comportamento. `GearSellNames.dom.test.tsx › il menu di vendita numera le copie…` visto rosso rimettendo il `GearSellSection.tsx` della base. `materialPrices.test.ts` è nato dopo il codice. Senza test di resa: titolo e prezzo del dettaglio, «Riordina inventario» mobile, riga dell'Esemplare (da controllare nel browser).

## Da ricontrollare nel browser
Tutte a 1440 e 375, in italiano. Fixture `O3S3-guerriero-rune-armatura-scudo-L8` salvo la 7.
1. Equipaggiamento: aggiungi una Spada Lunga liscia, impugnala, opzioni → «Ferro Freddo», grado Basso: la voce del grado dice 44 mo e «Compra» chiede 43 mo; compra. Dettaglio dallo zaino: 44 mo; Vendita: prezzo pieno 44 mo, ricavo 22 mo.
2. Vendi solo quella: «Venduto 1 oggetto per 22 mo.»
3. Aggiungi due Spade Lunghe lisce: il menu di vendita elenca «Spada Lunga» e «Spada Lunga · 2».
4. Zaino, titolo del dettaglio e stampa: «Spada Corta +2 (Colpo Potente, Infuocata, Gelida Superiore)»; a 375 e in stampa il nome lungo non sborda.
5. 375, «Riordina inventario»: gli stessi nomi.
6. Opzioni dell'armatura (Corazza) → «Ferro Freddo», grado Basso: 182 mo. Opzioni dello Scudo d'Acciaio → stesso: 34 mo.
7. Fixture `Q20-esemplare-ikon-L10`: aggiungi due armi uguali ammesse dall'ikon d'arma, scegli la seconda nella finestra dell'Esemplare: sotto il menu si legge «… · 2».

## Non verificato
- Browser: nulla.
- Materiali fuori dalle tabelle GM Core (abisio, djezet, inubrix, noqual, siccatite calda/fredda, scaglia di drago) restano al vecchio prezzo fisso; i sei senza prezzo restano senza.
- Limiti di livello delle rune per grado e durezza/PF degli scudi per materiale ufficiale: non toccati.
- Oggetto Grande di materiale prezioso: prezzo del materiale raddoppiato (stessa regola del base).
