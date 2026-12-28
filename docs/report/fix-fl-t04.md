# Fix fuori lista del QA n238 (dopo T4)

## Esito

Fatto. Branch `claude/fix-fl-t04` da `origin/lavoro/migliorie-6` (37c9fdef5), PR in bozza verso `lavoro/migliorie-6`. Commit `b20a7d86e` più quello di questo report.

| FL | File | Cosa cambia |
|---|---|---|
| FL-1 | `creatures-bestiary-texts/lotto-1.it.json`, `creatures-mc-texts/t04.it.json` | summoned = «evocato», come Evocare. Saltare Altrove dei sahkil, in `lotto-1` (Esipil, Kimenhul, Pakalchi, Wihsaak, Ximtal) e nel gemello di t04: «Un sahkil evocato non può usare Saltare Altrove». In t04 anche Desiderio del Vagabondo del jann: «Un jann evocato…». |
| FL-2 | `creatures-bestiary-texts/lotto-1.it.json` | Death Coach: 4 testi nuovi in fondo alle voci (Aura di Rovina, Raccogliere l'Anima, Galoppo Vincolato all'Anima, Calpestare). Ora tutte le 6 capacità hanno nome e testo in italiano. |
| FL-3 | `creatures-mc-texts/t04.it.json`, `creatures-mc-texts/t03.it.json` | Abitare un Recipiente del Leone di Pietra e del gemello di T3 (cucciolo): la parte copiata dal blocco statistiche diventa una frase. |
| FL-4 | `docs/report/creature-t04.md` | La ricetta della Bambola della Guardia Candida conta 4 «bambola vincolata all'anima» (1 nel paragrafo sul creatore, 3 nell'ultima attivazione), non 3. Il commit `0758eb738` le aveva cambiate tutte e 4: ho corretto anche le altre due righe del report che dicevano 3. |

### FL-1, altri «convocat*»

Il grep di `convocat` su tutti i `creatures-*` trovava 4 righe:
- 3 per summoned: `lotto-1` sahkil, t04 sahkil, t04 jann. Tutte corrette.
- t01:107 (Easy to Call dell'esipil): rende «conjured by the Binding Circle ritual», non summoned. Nella prima consegna l'avevo lasciato; nella revisione l'ho allineato ai gemelli («ai fini dell'evocazione tramite…»).

### FL-2, quanto è ampio il caso

Il caso è ampio, quindi mi sono fermato al Death Coach, come chiesto. Conteggio fatto con lo stesso criterio di `scripts/count-bestiary-abilities.mjs`: capacità col nome reso da `abilityNameIt` ma testo senza resa (`actionTextFamilyIt`/`summonTextIt`).

- **Book of the Dead** (`book-of-the-dead-bestiary`): **83 creature su 85**, 277 capacità, prima di questo fix.
- **Tutto il bestiario:** 4.919 creature, 15.737 capacità.
- Pack più colpiti:
  - Lost Omens 331 creature;
  - Monster Core 2 258 (T5-T6 e livelli oltre il 7 ancora da fare);
  - NPC Core 257;
  - Monster Core 220;
  - PFS 6 208;
  - PFS 2 166;
  - PFS 1 166;
  - Kingmaker 162;
  - Bestiary 143;
  - Bestiary 3 141;
  - Bestiary 2 140.

I testi del Death Coach:
- **Aura di Rovina:** «(Aura, Emozione, Paura, Mentale) 9 m. Una creatura vivente che entra nell'area deve riuscire in un tiro salvezza di Volontà CD 31, altrimenti ottiene la condizione Condannato 1…».
- **Raccogliere l'Anima:** «(Morte) Innesco Una creatura Morente all'interno dell'Aura di Rovina del death coach muore o il suo valore di Morente aumenta Effetto…». Il livello degli incantesimi è scritto come in T4 («incantesimo di 10° rango come Miracolo», «di 8° rango o superiore»).
- **Galoppo Vincolato all'Anima:** «Quando un death coach ha raccolto un'anima con Raccogliere l'Anima, le sue Velocità raddoppiano.».
- **Calpestare:** «Grande o più piccola, ruota incorporea, tiro salvezza base di Riflessi CD 34 Calpestare», come gli altri Calpestare già resi.
- Il nome della creatura (Death Coach) non ha una resa italiana: nel testo resta «death coach» in minuscolo, come gli altri nomi in originale.

**Termine nuovo (1):** Incorporeal Wheel (Colpo del Death Coach) = «ruota incorporea» nel testo di Calpestare. `strikeNameIt` non ha una resa, quindi nella riga del Colpo resta «Incorporeal Wheel». Alternativa: «ruota spettrale».

### FL-3, la frase

- Leone di Pietra (t04): «…perde la sua Velocità di volo e ottiene immunità a guarigione e non letale, resistenza fisica 5 (tranne contundenti) e Velocità 9 m, e ottiene i seguenti Colpi: Mischia fauci +14, Danni 2d6+7 contundenti più Afferrare. Distanza palla di pietra +13 (incremento di gittata 9 m), Danni 2d4+7 contundenti.»
- Cucciolo (t03), stessa forma: «…perde la sua Velocità di volo e ottiene immunità a guarigione e non letale, resistenza fisica 3 (tranne contundenti) e Velocità 6 m, e ottiene il seguente Colpo: Mischia fauci +10 (agile), Danni 1d6+5 contundenti più Afferrare.»
- Le righe dei Colpi restano nel formato di T3.
- Il grep di altri testi delle creature in forma di blocco statistiche («Immunità x, …», «Resistenze fisiche N») non trova altro.

## Revisione della PR #471 (0 alte, 0 medie, 1 bassa)

- **B1:** in t01:107 (Easy to Call dell'esipil) ho ripreso la forma dei gemelli (`lotto-1:4155`, `t04:97`): «Il livello di un esipil è considerato inferiore di 2 ai fini dell'evocazione tramite il rituale Cerchio Vincolante (e potenzialmente altri rituali, a discrezione del GM), ma è sempre libero di attaccare o andarsene invece di negoziare, a meno che la prova dell'incantatore principale sia un successo critico.»
  - Ho tenuto «incantatore principale», come nel glossario (primary caster = «incantatore principale», riga dei riti).
  - I due gemelli dicevano «lanciatore principale». Su richiesta del coordinatore li ho allineati al glossario: «la prova dell'incantatore principale» in `lotto-1:4155` e `t04:97`. Il grep di «lanciator[ei] principal/secondari» nei testi delle creature non trova altri casi.
- **Glossario:** riga «Fuori lista del QA n238 dopo T4» sotto quella di T4, con Incorporeal Wheel = «ruota incorporea» (approvato dall'utente il 2026-12-04), summoned = «evocato» e la forma di Easy to Call.
- **Controlli dopo la revisione:** le 10 guardie mirate, 92 test verdi. `test:guardie` non rilanciato, come chiesto dal coordinatore.

## Comandi eseguiti

- Script nello scratchpad (`botd.ts`, `dc2.ts`, vite-node):
  - conteggio per pack;
  - resa effettiva delle capacità di Death Coach, Stone Lion e Stone Lion Cub dopo il fix: tutte e 6 quelle del Death Coach hanno nome e testo italiano.
- `npx vitest --run --poolOptions.forks.maxForks=2` sulle 10 guardie mirate (`creatureTextGuards`, `creatureChunks`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureTextsFl`, `summonTexts`, `nomiDuplicati`, `glossarioVietati`, `luoghiGolarion`, `creatureD1`): 92 test verdi.
- `npx vitest --run --config vitest.isolated.config.ts bestiaryTexts.orphans`: verde. Le 4 chiavi nuove del Death Coach esistono nei dati.
- `npm run test:guardie` (sul commit `b20a7d86e`): «tutto verde in 209 s» (principale 144 s, audit 49 s, isolati 17 s).
- `check:delegato` non lanciato: nessun file di codice cambiato, solo JSON di testi e report.

## Checklist

1. **Test rosso prima del fix:** n.a. Sono testi; le guardie dei testi girano su tutti i file.
2. **Stringhe in entrambe le lingue:** sì. L'inglese è la chiave.
3. **Nomi inglesi nell'interfaccia italiana:** restano «death coach» (nome senza resa) e la riga del Colpo «Incorporeal Wheel».
4. **Slug e `_id`:** n.a.
5. **Livello:** n.a.
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati salvati:** n.a.
8. **Desktop e mobile:** stessa funzione di resa.
9. **Doppia applicazione:** n.a.
10. **Il report dice quello che fa il codice:** sì.
11. **Regola dal manuale:** n.a.
12. **Advisor:** non consultato. Il compito è piccolo e le rese seguono gemelli già approvati.
13. **Estensione ad altri oggetti:** grep di `convocat*` e dei testi in forma di blocco statistiche; il caso Book of the Dead è contato, non esteso.
14. **Test di tutta l'area:** sì, guardie mirate e chiavi orfane.
15. **Tutte le strade dello stesso dato:** sì.
16. **Collisioni e doppioni:** «nessuna chiave in due file» verde.

## Test visti rossi prima del fix

Nessuno.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e 375.

- **Death Coach** (Book of the Dead).
  - Passi: cerca «Death Coach» e apri la scheda.
  - Atteso in Galoppo Vincolato all'Anima: «Quando un death coach ha raccolto un'anima con Raccogliere l'Anima, le sue Velocità raddoppiano.»
  - Atteso in Aura di Rovina: inizia con «(Aura, Emozione, Paura, Mentale) 9 m. Una creatura vivente che entra nell'area deve riuscire in un tiro salvezza di Volontà CD 31».
  - Atteso in Raccogliere l'Anima: inizia con «(Morte) Innesco Una creatura Morente all'interno dell'Aura di Rovina del death coach muore».
  - Atteso in Calpestare: «Grande o più piccola, ruota incorporea, tiro salvezza base di Riflessi CD 34 Calpestare».
  - Nessuna di queste capacità deve mostrare testo inglese.
- **Esipil** (sahkil).
  - Passi: cerca «Esipil» e apri la scheda.
  - Atteso in Saltare Altrove: finisce con «Un sahkil evocato non può usare Saltare Altrove.»
  - Stessa frase in Kimenhul, Pakalchi e Ximtal.
- **Jann**.
  - Passi: cerca «Jann» e apri la scheda.
  - Atteso in Desiderio del Vagabondo: finisce con «Un jann evocato non può usare questa capacità.»
- **Leone di Pietra** (Stone Lion).
  - Passi: cerca «Leone di Pietra» e apri la scheda.
  - Atteso in Abitare un Recipiente: contiene «ottiene immunità a guarigione e non letale, resistenza fisica 5 (tranne contundenti) e Velocità 9 m, e ottiene i seguenti Colpi: Mischia fauci +14».
- **Cucciolo di Leone di Pietra** (Stone Lion Cub).
  - Passi: cerca «Leone di Pietra», apri il cucciolo.
  - Atteso in Abitare un Recipiente: contiene «ottiene immunità a guarigione e non letale, resistenza fisica 3 (tranne contundenti) e Velocità 6 m, e ottiene il seguente Colpo: Mischia fauci +10 (agile)».

## Non verificato

- Nessuna verifica nel browser.
- Non lanciati la suite completa, `test:isolated` per intero (solo le chiavi orfane del bestiario) e gli audit.
- Nome italiano del Death Coach: non c'è e non l'ho proposto (fuori compito).

## Decisioni richieste

- Book of the Dead (83 creature, 277 capacità) e il resto del bestiario fuori dai Monster Core: se e quando tradurne i testi, in lotti come T1-T6.
- «ruota incorporea» per Incorporeal Wheel: approvato dall'utente il 2026-12-04, ora nel glossario.