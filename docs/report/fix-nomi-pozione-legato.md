# Un solo nome italiano per Healing Potion e Bound in Death

## Esito

Fix fatto. Branch `claude/fix-nomi-pozione-legato`, partito da `origin/lavoro/migliorie-6` (`91aa0029e`), con la base unita fino a `287ba5458` senza conflitti. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/617

## File e comportamento

- **Healing Potion = «Pozione Curativa»** (nome dell'oggetto in `equipment.it.json`; il glossario ha solo «potion = pozione»). Corrette 7 frasi:
  - `equipment.it.json`: descrizioni di Pozione Curativa (Moderata) e (Superiore), Dallah di Faydhaan, L'Unicorno;
  - `spells.it.json`: collegamenti in Muro di Carne («Pozione Curativa») e Seme della Misericordia («Pozione Curativa Moderata»);
  - `creatures-summon-texts/lotto-2.it.json`: Ape Speziale, capacità del calderone interno.
- **Bound in Death = «Legato nella Morte»**. Sono due cose con lo stesso nome inglese: l'incantesimo (`spells.it.json`, «Legato nella Morte») e la capacità di Gelatina della Tomba e Magia Rappresa Concentrata (`creatures-bestiary-texts/lotto-1.it.json`, era «Vincolati nella Morte»). Nessuno dei due nomi era in `translations.ts` o nel glossario: ho scelto quello dell'incantesimo. **Termine da confermare.**
- Nella descrizione dell'incantesimo le 3 citazioni «legato nella morte» ora sono maiuscole (decisione utente 2026-12-04: nomi di incantesimo sempre maiuscoli).
- `src/utils/treasure.test.ts`: il nome finto di catalogo segue il nome vero.
- Test nuovo `src/data/i18n/nomiPozioneLegato.test.ts`, aggiunto a `scripts/test-guardie.mjs` (non in fondo alla lista, per non scontrarsi con la #615).

## Comandi eseguiti (con risultato)

- `vitest run src/data/i18n/ src/utils/treasure.test.ts src/utils/summonLocalization src/utils/qaN261Testi.test.ts` (dopo `generate:pf2e-data`): 25 file, 521 test verdi.
- Dopo l'unione di `b3776e31f` (#615): `src/data/i18n/`, tesoro, creature e promemoria: 27 file, 525 test verdi.
- Dopo l'unione di `287ba5458`: test:guardie: tutto verde in 525 s (principale 4567 test e 30 saltati, audit 160, isolati 7).
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (`tsc -b` 0 errori, eslint 0 problemi su 2 file).

## Checklist

1. Test rosso prima del fix: sì, 3 casi su 4 (il quarto fissa il nome già giusto dell'oggetto).
2. Stringhe in entrambe le lingue: sì, cambiano solo testi italiani.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun nome inglese aggiunto.
4. Slug e `_id`: n.a., nessun rilevatore toccato.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì, stessi testi per le due schede; schermate sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, 7 frasi contate sul diff.
11. Regola dal manuale: n.a., solo resa italiana.
12. Advisor: sì, vedi «Advisor».
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (comando sopra).
15. Tutte le strade dello stesso dato: sì, confrontati i testi italiani con le fonti inglesi che dicono «healing potion» (equipaggiamento, incantesimi, creature). Restano fuori tabelle casuali, diario del GM, doni di Società e avventura: l'app non li carica.
16. Collisioni e doppioni: sì, cambiano solo valori; chiavi inglesi invariate.

## Test visti rossi prima del fix

- `src/data/i18n/nomiPozioneLegato.test.ts` › «mai «pozione di cura / di guarigione»…»: rosso.
- stesso file › «incantesimo e capacità delle creature hanno lo stesso nome»: rosso («Vincolati nella Morte»).
- stesso file › nessun'altra resa e maiuscole nel testo: rosso con 4 occorrenze (un solo caso, poi diviso in due dopo l'advisor: ora il file ha 5 casi).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Lingua italiana, 1440 e 375.

1. Sfoglia → equipaggiamento → «Pozione Curativa (Moderata)» e «(Superiore)»: la descrizione dice «pozione curativa».
2. Sfoglia → incantesimi → «Muro di Carne»: collegamento «Pozione Curativa»; «Seme della Misericordia»: «Pozione Curativa Moderata».
3. Sfoglia → incantesimi → «Legato nella Morte»: il nome è maiuscolo anche nelle tre citazioni del testo.
4. GM → archivio creature → «Gelatina della Tomba» e «Magia Rappresa Concentrata»: la capacità si intitola «Legato nella Morte».
5. GM → archivio creature → «Ape Speziale»: «una Pozione Curativa (Moderata)».

## Non verificato

- Nessuna prova nel browser.
- I registri dei tiri già salvati con il vecchio nome della capacità non cambiano.

## Advisor

Consultato dopo il primo commit: il test della ricerca nel tesoro aveva perso il caso «per parti» (ripristinato con «Pozione Curativa (Minore)» cercata come «pozione minore»); il controllo delle maiuscole ora guarda solo la descrizione dell'incantesimo, non la prosa di tutti i testi.
