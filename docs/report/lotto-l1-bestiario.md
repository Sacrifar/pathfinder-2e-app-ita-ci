# Lotto L1 — testi delle creature e del GM: stesse funzioni comuni

## Esito
Fatto. Branch `claude/lotto-l1-bestiario` (da `origin/lavoro/migliorie-6`), PR in bozza (link nel messaggio al coordinatore). Trovati e chiusi due scarti reali; il resto dei percorsi era già pulito e ora è coperto da una scansione permanente.

## Percorsi che rendono testi di creature / GM (mappa)
1. **Testi delle azioni** (`foundryCreatureToGMMonster` → `cleanCreatureText` → `cleanAndParseDescription(…, 'en')`): le annotazioni Foundry sono appiattite in inglese; la resa italiana è la tabella a mano `creatures-bestiary-texts/*.it.json` + `creatures-summon-texts/*.it.json` (`bestiaryTexts.ts`, `summonTexts.ts`). Nessun `@Damage/@UUID` arriva in italiano da qui. Le voci senza `it` restano inglesi (nota della pagina: non toccate).
2. **Danni dei Colpi** (`GMMonsterStatBlock` → `monsterDamageTextIt`): qui stava lo scarto sui persistenti.
3. **Nomi degli effetti** dentro i testi tradotti («Effetto: …»): scritti a mano nei lotti; confrontati col parser.
4. Altri lettori (`richDescription`, `ItemActivationsSection`, `pf2e-loader`) già usano `parsePF2EAnnotations`/`cleanAndParseDescription` (lotti precedenti).

## Cosa è cambiato
- `src/data/damageTypes.ts`: nuova `persistentDamageIt(dadi, tipi)` = forma del glossario «N danni persistenti da <tipo>» e «1 danno persistente da <tipo>» (singolare con 1, ovunque).
- `src/utils/pf2eAnnotationParser.ts` (`italianPersistentDamage`): usa la funzione comune. Revisione #234: prima il parser forzava il plurale («1 danni persistenti», test rosso su `@Damage[1[persistent,void]]`); ora «1 danno persistente da vuoto». Le scansioni dei residui (`persistentiItResidui`, `creatureTextEffettiIt`) segnalano anche «1 danni persistenti».
- `src/utils/monsterTextIt.ts` (`monsterDamageTextIt`): i persistenti dei Colpi escono «3d6 danni persistenti da sanguinamento» (prima «3d6 sanguinamento persistente», forma diversa da quella di scheda e Sfoglia). Lo schizzo resta «a schizzo».
- `src/data/effectNamesIt.ts`: «Rope Snare» = «Laccio di Corda», «Swarming Bites» = «Morsi dello Sciame» (nomi già scritti nei testi creature; il ripiego del parser dava «Corda» e «Sciamante»). Nessun termine nuovo.
- Test: `src/utils/creatureTextEffettiIt.test.ts` (nuovo: persistenti nella forma comune, nessun resto di annotazione/tag, parità «Effetto: <nome>» con `parseUUIDAnnotation`), `monsterTextIt.test.ts` (attese aggiornate + parità col parser).

## Conteggi prima / dopo (scansione permanente)
- Voci italiane scansionate: 1777 (bestiario + evocabili).
- Persistenti in forma sbagliata («N persistente, <tipo>», «N <tipo>, persistente», «danni da <tipo> persistenti»): prima 0, dopo 0 (nelle traduzioni a mano; il difetto era nel formattatore dei Colpi, non nei lotti).
- Resti di annotazioni Foundry o tag HTML nelle voci tradotte: prima 0, dopo 0.
- Nomi di effetti con resa diversa dal parser: prima 2 (Rope Snare, Swarming Bites), dopo 0. Altri 46 nomi di effetti solo-creatura non hanno voce comune: il parser li lascia inglesi e il testo li ha già tradotti (nessuna divergenza; non li ho portati nella mappa unica per non allargarla senza bisogno).
- Danni dei Colpi persistenti: forma vecchia prima, comune dopo (test `monsterTextIt.test.ts`).

## Comandi
- `vitest` (maxForks=2): `monsterTextIt*`, `creatureTextEffettiIt`, `persistentiItResidui`, `pf2eAnnotationParser*`, `effectNamesIt*`, `GMMonsterStatBlock*`: 14 file, 258 test verdi.
- `vitest -c vitest.isolated.config.ts src/gameDataModuleScan.test.ts`: verde (il parser ora importa `damageTypes`).
- `tsc -b`: pulito. `eslint` sui file toccati: pulito.

## Checklist (DELEGA)
13. Estensione ad altri oggetti: controllati tutti i lettori di testi creatura; `damageTypes.persistentDamageIt` è ora l'unica forma. 14. Test di tutta l'area: sì (elenco sopra).
Altre voci: stringhe in entrambe le lingue n.a. (solo resa italiana); slug/_id n.a.; livello n.a.; pannello situazionale n.a.; dati calcolati salvati n.a.; desktop/mobile n.a. (stessa funzione); doppia applicazione no; regola dal manuale n.a.; advisor n.a.

## Test visto rosso prima
- `monsterTextIt.test.ts` con le attese nuove: rosso sul formattatore vecchio (forma «sanguinamento persistente»); verde dopo. `creatureTextEffettiIt.test.ts › effetti`: rosso su Rope Snare/Swarming Bites prima della mappa (2 voci); verde dopo.

## Da ricontrollare nel browser
- Pannello GM → scheda mostro con Colpo a danno persistente (es. «3d6 persistent bleed»): «3d6 danni persistenti da sanguinamento»; 1440 e 375 px.

## Non verificato
- Browser; suite completa, audit, `test:guardie` (serve il via). Le voci non tradotte dei bestiari restano inglesi per scelta.
