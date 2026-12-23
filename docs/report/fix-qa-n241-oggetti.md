# Fix QA n241: oggetti, incantesimi, eidolon e guardie

Lotto «fix-qa-n241-oggetti». Branch `claude/fix-qa-n241-oggetti`, nato da `origin/lavoro/migliorie-6` (`867888065`). PR in bozza verso `lavoro/migliorie-6`.
Fonte: `docs/report/qa-n241-ricontrollo.md` sul branch `claude/qa-creature-n234`, sezioni «Dettaglio del KO #9» e «Fuori lista (nuovi)», punti 1, 2, 4, 12 e 13.
Non ho toccato la visualizzazione delle creature (`monsterDisplay`, `monsterRowsIt`, anteprime Élite) né i testi `creatures-*`.

## Esito per fix

| # | Riga QA | Esito | Cosa è cambiato |
|---|---|---|---|
| 1 | KO #9 / FL2, Elisir dell'Occhio di Gatto | corretto; schema generale **solo censito** | In `equipment.it.json` (`bQPRKEpnLakJBAAh`) i link alle condizioni hanno l'etichetta accordata: «le creature Nascoste», «creature Occultate». La CD ha l'etichetta `{5}`: si legge «riduci la CD della prova semplice per bersagliare le creature Nascoste a 5», senza «prova semplice» ripetuto. Lo stesso schema (condizione senza etichetta dopo un plurale o un femminile) compare in **circa 520 punti** di tutte le traduzioni (euristica con falsi positivi): equipaggiamento 154, equipaggiamento da combattimento 12, incantesimi 115, talenti 218, azioni 20, condizioni 4, background 1. Sono tanti, quindi non li ho corretti: l'elenco è nelle note condivise, `qa-n241-condizioni-senza-etichetta.md`. Ho corretto solo il talento trovato dalla guardia di Drained (`feats.it.json` riga 10592: «la creatura diventa anche Prosciugata 1 … Condannata 1»). |
| 2 | FL1, Maledizione della Rima | corretto | In `spells.it.json` (`6l7oeGDh2RbJsP3r`) i due «prova piatta» ora sono «prova semplice». Anche il commento «tiri piatti» in `allyBuffCatalog.ts` è passato a «prove semplici». La guardia `flatCheckTermScan` vieta ora «prova piatta / prove piatte / tiro piatto». Glossario aggiornato (riga «Flat check»). |
| 3 | FL4, «Drenato» | corretto, ovunque | Drained = «Prosciugato» con l'accordo: <br>• eidolon non morto, Prosciugare la Vita (`eidolonTemplates.ts`): «Prosciugato 1 / 2»; <br>• Falce Vampirica (`equipment-combat.it.json`): «Prosciugata 2 / 3», perché il soggetto è «La creatura»; <br>• rituale (`spells.it.json` riga 3154): «Prosciugato 1 / 2». <br>La guardia nuova ha trovato altre etichette sbagliate per Drained: «Risucchiato 2» (×2) e «Risucchiato 1» in `spells.it.json`, «Indebolito 1» in `feats.it.json`. Ora dicono tutte «Prosciugato/a». Anche i due usi generici «viene drenata» / «essere drenata» degli incantesimi sono passati a «prosciugata». «Il sangue drenato» in `creatures-descriptions/d01` è un uso generico in un file di creature: non l'ho toccato e la guardia lo ammette. |
| 4 | FL12, Horn of Rust (EN) | corretto, in generale | Dopo un'etichetta in grassetto «Saving Throw» (afflizioni) la resa inglese non ripete più «save» e la caratteristica è maiuscola: «Saving Throw Fortitude DC 19». La correzione vale nelle tre rese: <br>• vista ricca e testo semplice: funzione nuova `followsEnglishSaveLabel` (`pf2eAnnotationParser.ts`), chiamata da `parseCheckAnnotation` e da `cleanCheckReferences`; <br>• `cleanDescriptionForDisplay` (EquipmentBrowser, CraftingPanel, ItemActivationsSection, ConditionBrowser, ImpulseDetailModal): `labelEnglishSaveChecks` dà all'annotazione la sua etichetta prima che i tag spariscano (revisione #487, B1: prima restavano 163 testi). <br>Non ho toccato `cleanAndParseDescription`: tramite `cleanCreatureText` il suo inglese è la chiave dei testi italiani delle creature (246 voci con «Saving Throw fortitude save»), e un test fissa quella resa. La correzione sistema anche le altre afflizioni con lo stesso schema (incantesimi e talenti, es. Breath of the Mantis God). La minuscola nel resto della vista ricca inglese («basic reflex save») non l'ho toccata: è la stessa funzione che rende le creature, fuori ambito. |
| 5 | FL13, bacchetta nell'inventario | corretto, in generale | Il dettaglio dell'oggetto nell'inventario (`GearPanel`) ora usa `RichDescription`, come Sfoglia: paragrafi separati, grassetto, icone delle azioni, CD dei tiri salvezza. Nuovo modulo `foundryUiNotes.ts` (`stripFoundryUiNotes`): toglie le note di Foundry sulla sua interfaccia, insieme alla linea `<hr>` che le precede. La nota tolta è «trascina l'incantesimo dal compendio…» (19 pergamene e bacchette, in inglese e nelle 3 varianti italiane). C'è anche un ramo per «Select the apex attribute on the details tab», che oggi non trova niente: negli oggetti eroici quella nota sta solo in `description.gm`, già tolto da pf2e-json-slim (revisione #487, B2). Resta come difesa. Il modulo è usato da tutte e tre le rese: `stripHtml`, `cleanAndParseDescription` e `parseDescriptionBlocks`. Le altre note restano, perché parlano dell'oggetto e non dell'interfaccia: «Paizo non ha fornito un prezzo…», «Nota PFS», ecc. |

## Test e guardie

- **Nuova guardia `src/i18n/drainedTermScan.test.ts`**:
  - nessun «Drenato» maiuscolo o seguito dal grado in tutto `src`;
  - nessun link a Drained con un'etichetta che non inizi per «Prosciugat-»;
  - autocontrollo sulle forme vecchie e sul caso generico ammesso.
- **`flatCheckTermScan`**: aggiunto il test su «prova piatta».
- **`descriptionSaveTextScan`**:
  - tra le parole ripetute in inglese ora c'è anche «Saving Throw (basic) X save»;
  - test sul testo reale del Horn of Rust nelle tre rese («Saving Throw Fortitude DC 19»);
  - la scansione legge anche la terza resa, `cleanDescriptionForDisplay` (revisione #487, B1);
  - test che fissa il testo inglese delle creature: `cleanCreatureText` dà ancora «Saving Throw fortitude save DC 19»;
  - la scansione esistente ha trovato e ora tiene pulite le stesse afflizioni negli incantesimi e nei talenti.
- **`src/utils/foundryUiNotes.test.ts`**:
  - test unitari: nota inglese, 3 varianti italiane, nota dell'apice, nota del prezzo che resta;
  - scansione di oggetti, incantesimi e talenti, EN e IT, nelle tre rese (almeno 30 testi con la nota).
- **`src/components/desktop/GearPanelWandDetail.qaN241.dom.test.tsx`** (happy-dom): apre la bacchetta dall'inventario, in italiano e in inglese. Controlla la vista ricca, almeno 4 paragrafi, «Attivazione» in grassetto e che la nota non ci sia.
- **`src/utils/conditionLabelsQaN241.test.ts`**: l'Elisir dell'Occhio di Gatto e il talento con «Prosciugata 1 / Condannata 1», nelle due rese.

## Comandi eseguiti

- 18 file di test pertinenti (parser, vista ricca, loader, Sfoglia, GearPanel, eidolon, dadi al rango, guardie nuove e modificate), con `--poolOptions.forks.maxForks=2`: **281 verdi**.
- `npx eslint` sui 13 file toccati: 0 errori (3 avvisi `no-explicit-any` già presenti in `pf2e-loader.ts`).
- `npx tsc -p tsconfig.json --noEmit`: pulito.
- I 4 JSON di traduzione sono validi.
- `npm run test:guardie`: **tutto verde in 357 s**. Il glossario è stato modificato durante la corsa, quindi ho rilanciato a parte i 9 test che lo leggono: 103 verdi.

Dopo i rilievi della revisione #487 (B1 e B2):
- 18 file di test pertinenti, con `--poolOptions.forks.maxForks=2`: 321 verdi. Coprono parser, loader, scansioni delle descrizioni e i componenti che usano `cleanDescriptionForDisplay`.
- `foundryCreatureToGMMonster.test.ts` nella config isolata: 30 verdi.
- `npx eslint` sui 5 file toccati: 0 errori.
- `tsc`: pulito.
- `npm run test:guardie`: tutto verde in 359 s.

## Cosa NON è verificato

- Suite completa, `test:isolated`, build e audit degli effetti: girano in CI o li fa il coordinatore.
- Lo schema generale del KO #9 (circa 520 condizioni senza etichetta accordata) resta da decidere: vedi la sezione «Decisioni richieste».

## Da ricontrollare nel browser

1. **Elisir dell'Occhio di Gatto (IT)**
   - Passi: Sfoglia → Equipaggiamento, cerca «Occhio di Gatto», apri «Elisir dell'Occhio di Gatto».
   - Atteso: «riduci la CD della prova semplice per bersagliare le creature Nascoste a 5, e non devi effettuare una prova semplice per bersagliare creature Occultate».
2. **Maledizione della Rima (IT)**
   - Passi: Sfoglia → Incantesimi, cerca «Rima», apri «Maledizione della Rima».
   - Atteso: due volte «prova semplice» (riesce automaticamente; Fallimento: «la CD della prova semplice è 8»). Nessuna «prova piatta».
3. **Eidolon non morto (IT)**
   - Passi: Evocatore con eidolon non morto → Compagni → «Prosciugare la Vita».
   - Atteso: «Fallimento: anche Prosciugato 1 … (doppi e Prosciugato 2 con fallimento critico)».
4. **Falce Vampirica (IT)**
   - Passi: Sfoglia → Equipaggiamento, cerca «Falce Vampirica».
   - Atteso: «o diventare Prosciugata 2 (Prosciugata 3 con un fallimento critico)».
5. **Horn of Rust (EN)**
   - Passi: app in inglese, Browse → Equipment → Horn of Rust.
   - Atteso: nella malattia «Saving Throw Fortitude DC 19», senza «save» e con la maiuscola. In alto resta «basic Reflex save DC 19» (o «basic reflex save DC 19» nella vista ricca).
6. **Bacchetta nell'inventario (IT ed EN)**
   - Passi: aggiungi «Bacchetta Magica (Incantesimo di 1° Rango)» all'inventario e apri il dettaglio.
   - Atteso: paragrafi separati, «Attivazione», «Frequenza», «Effetto» in grassetto. Nessuna nota «trascina l'incantesimo dal compendio…» («drag the spell from the compendium…» in inglese).
   - Da provare anche su Sfoglia e su una pergamena.
7. **Altri oggetti nell'inventario (aspetto)**
   - Passi: apri il dettaglio di un'arma e di un'armatura dall'inventario, a 1440 e a 375 px.
   - Atteso: la descrizione è nella vista ricca e il layout del modale non cambia (selettore della posizione, prezzo, Ingombro sotto la descrizione).

## Decisioni richieste

- **KO #9, schema generale**: circa 520 link a condizioni senza etichetta dopo un plurale o un femminile. L'app mostra il nome base maschile singolare («le creature Nascosto», «la creatura è Impreparato»). L'elenco euristico, con falsi positivi, è in `qa-n241-condizioni-senza-etichetta.md` nelle note condivise. Ci sono due strade:
  - correzione a lotti delle traduzioni, dando le etichette accordate;
  - accettare che il nome della condizione sia invariabile, come in un'etichetta di regola.
