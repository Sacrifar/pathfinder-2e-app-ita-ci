# «Guarigione» nei testi italiani delle creature e nome di Heal

## Esito

Fatto. Branch `claude/fix-guarigione-creature-it`, partito da `origin/lavoro/migliorie-6` (`83361d55e`); unita `91aa0029e` (con la #611) senza conflitti. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/615

## File e comportamento

- 50 file in `src/data/i18n/creatures-{bestiary,evoc,extra,mc,tranche}-texts/`: tolte 170 ricorrenze (non ~155) di «Punti Ferita / Punto Ferita / PF di guarigione». Solo valori italiani, chiavi inglesi invariate. In `creatures-descriptions/` non ce n'erano.
- Scelte fatte nel togliere:
  - **«da vuoto» tolto in 3 frasi** (Wight (BB), Corrupting Spite; Magia Rappresa Concentrata, Bound in Death ×2): «recupera 2 Punti Ferita da vuoto» si leggerebbe come un tipo di danno, il tratto Vuoto è già in testa al testo e il parser italiano dei tiri scrive solo i dadi.
  - **5 frasi riscritte**, non solo accorciate: Medicina Dero ×2 (Deg, Sentinella Dero) «facendo recuperare X Punti Ferita a sé stesso o a un alleato a portata»; Urbulinex «la protezione dell'anima del ravener recupera 5 PF»; code di pelagastr ×2 «recupera 1d6 Punti Ferita» (prima «ottiene»).
- `src/utils/clericReminders.ts` (Martire, Recupero eroico, Recupero difensivo, Rimediare) e `src/utils/druidGaps.ts` (Incantesimo Purificante): l'incantesimo Heal è «Guarigione», non «Cura». In `spellsPanelState.ts` solo il commento.
- `src/data/i18n/guarigioneCreature.test.ts`: scansione che vieta la frase nei testi delle creature, aggiunta a `scripts/test-guardie.mjs`.
- `src/utils/healNomeIncantesimoIt.test.ts`: i cinque promemoria.
- Fixture QA nuove: `GC1-chierico-promemoria-guarigione-L16`, `GC2-druido-purificante-L12` (`__fixtures__/qaFixturesI.ts`).

Lasciati di proposito:

- `spells.it.json`, «contiene 40 PF di guarigione per Ingombro»: è la quantità che l'oggetto può curare, e non è un testo di creatura.
- Le etichette dei tiri (`it.ts`, `GlobalDiceDisplay.tsx`): già portate a «Guarigione» dalla #611, ora nella base.
- «Cura» come verbo (pulsanti dei PF, «Cura le creature viventi») e «Cura Ferite» / «Cura Malattia» (azioni di Medicina, non Heal).
- «Amuleto QA Cura» (nome di un oggetto finto di fixture) e le note interne di `docs/audit/overrides/cleric.json`.

Regola: `docs/GLOSSARIO-IT.md`, «Guarigione nei tiri dei testi: recupera 10d6 Punti Ferita» e «Heal and Harm = Guarigione e Danno» (glossario non toccato: la regola c'è già e la #611 modifica quella zona).

Altri lettori controllati: chiavi inglesi dei testi (test degli orfani verdi), `ClericModal` («Promemoria talenti»), `SpellshapeBars` (barra del Druido), testo salvato delle creature (non cambia). Dopo l'unione, i test della #611 (`GMMonsterStatBlock.guarigione`, `qaN263Guarigione`, `etichettaGuarigione`) sono verdi.

## Comandi eseguiti (con risultato)

- `vitest run` su `src/data/i18n/` e sui 24 file di test che citano testi, promemoria o spellshape toccati: 46 file, 953 test verdi.
- Config isolata, in serie: `summonTexts.orphans`, `bestiaryTexts.orphans`, `creatureDescriptions.orphans`, `monsterRowsItScan`: 4 file, 11 test verdi.
- `QA_FIXTURES_WRITE=1 vitest run src/utils/qaFixtures.test.ts -t "GC[12]-"`: 22 verdi, due JSON scritti.
- Dopo l'unione, i tre test della #611: 42 verdi.
- test:guardie: tutto verde in 489 s (principale 4562 test e 30 saltati, audit 160, isolati 7).
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (`tsc -b` 0 errori, eslint 0 problemi su 7 file, fixture QA e test dei file cambiati verdi).

## Checklist

1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì, cambiano solo testi italiani; l'inglese era già giusto.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun nome nuovo.
4. Slug e `_id`: n.a., nessun rilevatore toccato.
5. Livello: n.a., nessuna soglia toccata.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì, stessi componenti; schermate sotto.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggio ricontrollato dopo le modifiche (0 residui).
11. Regola dal manuale: n.a., solo resa italiana (glossario citato sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (comandi sopra).
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì, chiavi dei testi invariate.

## Test visti rossi prima del fix

- `src/data/i18n/guarigioneCreature.test.ts` › «mai «Punti Ferita di guarigione»»: rosso con 170 ricorrenze.
- `src/utils/healNomeIncantesimoIt.test.ts` › entrambi i casi: rossi con «Cura».

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Lingua italiana, 1440 e 375.

1. GM → archivio creature → «Ghoul Inseguitore», capacità «Consumare la Carne»: «recupera 1d6 Punti Ferita.», senza «di guarigione».
2. GM → archivio creature → «Magia Rappresa Concentrata», capacità che inizia con «(Guarigione, Vuoto)»: «Il bersaglio recupera 5 PF, e i suoi Colpi in mischia…» (5; la variante Elite ha 3 o 5 secondo la voce).
3. GM → archivio creature → «Sentinella Dero», «Medicina Dero»: «facendo recuperare 2d8+10 Punti Ferita a sé stesso o a un alleato a portata.»
4. Fixture `GC1-chierico-promemoria-guarigione-L16`: nome della classe in alto («Meccaniche di classe»; sul telefono il tasto in «Creazione») → modale Chierico → «Promemoria talenti»: «su Guarigione su un alleato», «su Guarigione su una creatura vivente», «su Guarigione o Danno», «Prima di lanciare Guarigione o Danno»; mai «Cura».
5. Fixture `GC2-druido-purificante-L12`: Incantesimi → «Plasmaggio (prossimo incantesimo)» → «Incantesimo Purificante»: «Guarigione su una sola creatura vivente: … Guarigione ottiene il tratto acqua.»

## Non verificato

- Nessuna prova nel browser: i nomi di capacità e le schermate delle righe sopra non sono stati aperti.
- Fuori ambito, preesistente: Healing Potion è resa in tre modi («Pozione Curativa» nel nome dell'oggetto, «Pozione di Cura» in un testo di `spells.it.json`, «Pozione di Guarigione» in un testo di creatura).
- Fuori ambito: «Bound in Death» ha due nomi italiani nei dati («Legato nella Morte», «Vincolati nella Morte»).

## Advisor

Una consultazione dopo il primo commit: ha fatto controllare i test della #611, cercare il testo vecchio in audit e script, e dichiarare le scelte nel report.
