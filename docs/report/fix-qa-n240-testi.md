# Fix QA n240: testi delle creature

## Esito

Fatto. Due punti (FL2, FL5) dipendono dal codice e restano all'altra sessione; un punto (FL3) è rovesciato rispetto al brief.
- **Branch:** `claude/fix-qa-n240-testi`, da `origin/lavoro/migliorie-6` (59593acde). PR in bozza verso `lavoro/migliorie-6`: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/484.
- **Report QA di partenza:** `docs/report/qa-n240-evocazioni.md` su `origin/claude/qa-creature-n234`.
- **File toccati:** testi delle creature (`src/data/i18n/creatures-*`) e report (`docs/report`). In più, su richiesta del coordinatore: due voci nella mappa dei nomi degli effetti (`src/data/effectNamesIt.ts`), i nomi Thunderstone in `equipment.it.json` e la riga del glossario.

| # | Punto | Esito |
|---|---|---|
| 1 | KO n5 #5, Progenie del Wight dei Tumuli | Tradotta (3 testi, in `x04`) |
| 2 | Drain Life, «Risucchio Vitale» | Allineato: override nel parser e 7 testi «Effetto: Prosciugare la Vita» |
| 3 | FL1, Kanker, Frammenti di Personalità | Tradotto, con tutte le altre capacità di Kanker |
| 4 | FL2, Bestia Intagliata, «(24 while Dug In)» | **Codice, non testi.** Lasciato all'altra sessione, con la resa |
| 5 | FL3, Kithangian Superiore, punto e virgola | Corretto, ma **tolto**, non aggiunto. Vedi sotto |
| 6 | FL4, testi inglesi con nome italiano | 37 testi di 6 creature tradotti (Divine Oozeshard compreso); conteggio totale: 10.899 (sopra la soglia di 40) |
| 7 | FL6, «-3 m» e «penalità … di -N» | 79 trattini sostituiti dal segno meno «–» in 14 file |
| 8 | FL5, Folla di Leshy, «segment» | **Codice, non testi.** Lasciato all'altra sessione |
| 9 | Ricette in conflitto | Corrette in 3 report |

## 1. Progenie del Wight dei Tumuli (KO n5 #5)

- Il testo non era in nessun lotto: in `lotto-1.it.json:532` c'era solo il nome.
- **File nuovo `src/data/i18n/creatures-extra-texts/x04.it.json`.** Contiene le tre chiavi inglesi della capacità Cairn Wight Spawn, prese da `collectBestiaryTexts`:
  - «…rises as a Spawned Wight…», per Cairn Wight e Cairn Wight (PFS 3-09);
  - «…rises as a spawned wight…», per Cairn Wight (G4);
  - la variante di The Lonely Warrior («…slain by the Lonely Warrior's weapon…»), aggiunta perché costava poco.
- **Resa**, come i gemelli già tradotti in e02 ed e04: «progenie di wight», «Prosciugare la Vita», «Progenie del Wight dei Tumuli», «Maldestra 2».

## 2. Drain Life

- **Le capacità si chiamavano già «Prosciugare la Vita»:** `abilityNameIt` prende il nome dalle azioni (`actions.it.json:135`). L'ho verificato sul percorso dell'archivio del GM e del selettore: `localizeArchiveAbilities` / `localizeMonsterForDisplay` → `abilityNameIt`. Il «Risucchio Vitale» del QA era il rimando «Effetto:».
- **Da dove veniva il rimando:** lo scrive `parseUUIDAnnotation`. Per «Effect: Drain Life» il parser prendeva il nome dell'incantesimo omonimo: `spells.it.json:462`, «Drain Life» = «Risucchio Vitale», incantesimo di focalizzazione della stirpe non morta. La guardia `creatureTextEffettiIt` impone che i testi usino il nome del parser.
- **Correzione (decisione del coordinatore):**
  - `'Drain Life': 'Prosciugare la Vita'` in `EFFECT_NAME_IT_OVERRIDES` di `src/data/effectNamesIt.ts`, con un commento;
  - i 7 testi ora finiscono con «Effetto: Prosciugare la Vita»: `lotto-1:4150`, `e02:130`, `e03:68`, `e04:124`, `e06:141`, `t06:154`, `t14:105`.
- **L'incantesimo di focalizzazione resta «Risucchio Vitale»** (`spells.it.json`), come ha deciso il coordinatore.
- **Cosa cambia con la mappa:** la chiave `'Drain Life'` vale per ogni «Effect: Drain Life». Nei dati ci sono due effetti di questo tipo, tutti e due di creature: `bestiary-effects/effect-drain-life.json` e `effect-drain-life-wight-spell-sniper.json`. Nessun effetto è dell'incantesimo. La libreria degli Effetti legge la stessa mappa, quindi per quegli effetti mostra anche lei «Prosciugare la Vita».
- **Ricette vecchie aggiornate:** `creature-t06-t07.md` (ricetta dello Sceaduinar), `evocazioni-e01-e03.md` (Wight dei Tumuli PFS 1-20) ed `evocazioni-n5.md` #5 ora attendono «Effetto: Prosciugare la Vita». Le note storiche di quei report, che spiegavano la vecchia scelta, restano com'erano.
- **Seguito, fuori ambito:** `src/data/eidolonTemplates.ts:420` chiama il Drain Life dell'eidolon non morto «Risucchiare Vita», un terzo nome.

## 3 e 6. Testi inglesi con nome italiano (FL1, FL4)

- **Conteggio** (script `conta.mjs` nello scratchpad, su `collectBestiaryTexts`, tutte le 6121 creature):
  - **10.899** testi distinti hanno il nome della capacità tradotto (`abilityNameIt` diverso dall'inglese) e il testo ancora inglese (`summonTextIt` vuoto);
  - 10.866 escludendo quelli che appartengono solo a varianti «(PFS …)»;
  - le creature distinte sono 3299. I testi in comune fra più creature sono 1119. In testa ci sono The Ashen Man (15), Runelord Xanderghul (12), Vikandian, Agyra, Oliphaunt of Jandelay e Tehialai-Thief-of-Ships (11 ciascuna);
  - l'elenco completo è troppo lungo per il report: sta nella cartella delle note condivise, `n240-testi-inglesi-con-nome-it.txt` (una riga per testo) e `.json` (con i testi inglesi). È l'elenco **dopo** questo fix (10.865).
- Il conteggio è molto sopra la soglia di ~40, quindi ho tradotto solo le creature del brief, più il Divine Oozeshard, che sta nella stessa avventura (PFS 6-07) e ha testi quasi uguali. In tutto sono 40 voci in `x04`: le 3 del punto 1, 32 delle creature del brief e 5 del Divine Oozeshard. Con le prime 34 lo stesso script contava 10.865 testi, quindi le voci vengono lette. Con le ultime 6 il conto non l'ho rifatto: ho confrontato le chiavi con i dati e sono tutte presenti.
  - **Kanker (7):** Frammenti di Personalità (testo condiviso con le 5 Soulbound Doll), Consumare la Carne, Evasione, Schizzo Esteso, Oggetti Infusi, Bombardiere Veloce, Effluvio Tossico.
  - **Oozeshard (5):** Apoteosi Corazzata, Stritolare e Inglobare (solo forma di melma), Echi Gorumiti, Generare Nodo di Oozeshardling.
  - **Gray Death (5):** Tocco Scomposto, Logorare la Vita, Possessione Risentita, Emorragia dell'Anima, Appostato Spettrale.
  - **The Scourge of Woodsedge (6):** Levitazione Affilata, Esecuzione Finale, Presenza Spaventosa, Logorare la Vita, Senso Vitale, A Brandelli.
  - **Lythazossa (9):** Ruggito Calamitoso, Ricarica, Ringiovanimento, Rimuovere una Condizione, Ritirare, Soffio Scioglianima, Assalto Telecinetico, Mito Immortale, Vestigio di un'Antica Maledizione.
  - **Divine Oozeshard (5):** Apoteosi Corazzata, Stritolare e Inglobare (solo forma di melma), Echi Gorumiti, Generare Nodo di Oozeshardling.
- **Rese:**
  - nomi delle capacità da `abilityNameIt`;
  - oggetti da `getContentNameIt('equipment')`;
  - warshard = «frammento di guerra» (glossario);
  - Mythic Point = «Punto Mitico»;
  - Escape = «Fuggire», Rupture = «Rottura», come gli altri testi di Inglobare;
  - i nomi delle creature senza resa (Gray Death, Scourge, Oozeshard, Lythazossa, Kanker, ghast) restano in inglese, come fa `creatureNameIt`.

### Nomi nuovi (approvati dall'utente il 2026-12-05, riferiti dal coordinatore)

| inglese | resa | dove |
|---|---|---|
| Electric Pulse (reazione dell'Oozeshardling Node) | Impulso Elettrico | Generare Nodo di Oozeshardling |
| divine oozeshard (nel testo) | oozeshard divino | capacità del Divine Oozeshard |
| sparking oozeshardling node | nodo di oozeshardling scintillante | Generare Nodo di Oozeshardling del Divine Oozeshard |
| Thunderstone (tutti i gradi) | **Pietra Tonante** (non «Pietra del Tuono», come avevo proposto) | Oggetti Infusi di Kanker: «Pietra Tonante (Superiore) (8)» |
| Prosperity Vault (luogo) | Caveau della Prosperità | Ringiovanimento di Lythazossa |
| apocalypse seed | seme dell'apocalisse | Ringiovanimento di Lythazossa |
| Effect: To Shreds (AC Penalty) | Effetto: A Brandelli (penalità alla CA) | A Brandelli dello Scourge; voce aggiunta anche in `effectNamesIt.ts` |

- **Pietra Tonante:**
  - in `equipment.it.json` (`names`) ho aggiunto Thunderstone e i quattro gradi: Pietra Tonante, (Inferiore), (Moderata), (Superiore), (Maggiore). Prima la mappa non li conosceva: nei dati Remaster l'oggetto è Blasting Stone (Pietra Esplosiva), ma Thunderstone resta nell'inventario di alcune creature.
  - Le descrizioni già tradotte sono allineate: «1 pietra tonante inferiore» (requisiti di creazione di una trappola) e due «pietre tonanti» (descrizioni delle Metalmist Sphere), che prima dicevano «del tuono».
  - Nei testi non resta nessun «pietra del tuono».
  - Nel browser non si cerca in Sfoglia → Equipaggiamento: lì l'oggetto Thunderstone non c'è (nel Remaster è «Pietra Esplosiva»). «Pietra Tonante» compare solo nei testi: Kanker e le descrizioni di altri oggetti (QA n241).
- **To Shreds:** in `EFFECT_NAME_IT_OVERRIDES` ho aggiunto `'To Shreds (AC Penalty)': 'A Brandelli (penalità alla CA)'`. Il testo di A Brandelli già finiva così, e ora la guardia lo vincola al parser.

### Dati

- **Soffio Scioglianima:** il tiro salvezza del soffio è su Volontà, ma il testo dice «each creature that failed the Reflex save». L'ho tradotto fedele («su Riflessi»). Non è nei manuali in .txt, quindi non è verificato.
- **Frammenti di Personalità:** parla di allineamento. È un testo pre-Remaster dei dati, tradotto fedele.

## 4 e 8. FL2 e FL5 (codice)

- **Da dove vengono:** dai campi `attributes.*.details` dei dati Foundry, non da un testo di capacità.
  - «(24 while Dug In)» è la nota della CA della Carved Beast.
  - «Thresholds 130 (3 segments), 65 (2 segments)» è la nota dei PF della Leshy Mob.
- **Chi li disegna:** `monsterDisplay.ts` / `monsterRowsIt.ts`. Nessun JSON dei testi li contiene: nei `creatures-*` «segment» compare solo dentro voci già tradotte («segmenti»).
- **Resa per FL2:** Dig In = «Rafforzare la Posizione» (`lotto-1` names), e Dug In nei testi è «ha Rafforzato la Posizione» (e05, Top-Heavy e Dig In). Proposta per la nota: «(24 mentre ha Rafforzato la Posizione)».
- **FL5:** il formato delle soglie c'è già in `bestiaryFamilies.ts:144` («Soglie 130 (3 segmenti), 65 (2 segmenti)»).

## 5. FL3, Kithangian Superiore

- **Il brief dice di aggiungere il punto e virgola.** Il QA dice invece che il punto e virgola c'è solo nel Superiore e non nelle altre capacità.
- **I dati confermano il QA:** «Frequenza … Requisiti» senza punto e virgola in 33 testi. Il «;» del Superiore viene dal testo inglese PFS.
- **Correzione:** l'ho **tolto** in `x03.it.json` (Lingue Raspanti del Greater Kithangian), che ora è uguale alle altre.

## 7. FL6, segno meno

- In tutti i testi italiani delle creature ho sostituito il trattino «-» prima di un numero con il segno meno «–» (U+2013), che è la forma più usata: 194 contro 75.
- **Dove:**
  - «penalità … di -N» e «-1,5 m»/«-3 m»: 75 casi in 14 file;
  - più «è -3» (e08), «(o -8» (summon lotto-2), «(-3 m» (summon lotto-4).
- **Lasciate col trattino:** le tre sequenze d'attacco «+9/+4/-1» in e01 (un blocco statistico copiato dal testo). Nessun altro testo italiano scrive «/–N», quindi non c'è un precedente da seguire.
- **Esempio del QA:** Erinni, Laccio di Corda (`lotto-1`, Rope Snare) ora dice «penalità di circostanza di –3 m».
- **Non toccati:**
  - i `names` che cominciano con «-1 …» o «-2 …» (nomi di capacità, uguali alla chiave inglese);
  - le chiavi `en`. Uno script ha confrontato `en` e `names` di ogni file prima e dopo: identici.
- **Residui:** solo le tre sequenze di e01.

## 9. Ricette corrette

- `fix-fl-t05-t15.md` #1, Congegno Scavatore: «Se la prova riesce», come `uniformazioni-testi.md` #11.
- `evocazioni-n5.md` #4: «Web Lurker (BB)» non compare nel selettore (`hideBeginnerBoxTwins`, voluto); è solo nell'archivio del GM.
- `evocazioni-e04-e06.md`, ricetta 2 di Sentinella di Vetro: «sentinella di vetro», non «sabbia».

## Comandi eseguiti

- **Guardie mirate**, `npx vitest --run --poolOptions.forks.maxForks=2`, verdi, 10 file e 96 test: creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey, nomiDuplicati, glossarioVietati, summonTexts, luoghiGolarion, creatureD1.
- **Dopo To Shreds e Pietra Tonante:** gli stessi 16 file e 247 test di nuovo verdi; descrizioniInglesiConNomeIt, nomiOggettiInDescrizione, scansioneIt e itDictionaryEnglishScan verdi (4 file, 26 test).
- **Dopo Drain Life:** 16 file e 247 test verdi, `maxForks=2`: effectNamesIt (anche `.residui`), creatureTextEffettiIt (0 rimandi diversi dal parser), pf2eAnnotationParser, effectLibrary e le guardie dei testi. `test:guardie` non l'ho rilanciato per questa modifica.
- **`npm run test:guardie`:** tutto verde in 255 s.
  - Principale: 65 file, 4293 test, 30 saltati.
  - Audit: 12 file, 160 test.
  - Isolati: 1 file, 2 test.
  - Il lancio è sul commit 384bf10f8. Le 6 voci aggiunte dopo e il ritorno di e01 al trattino sono coperti dal secondo lancio delle guardie mirate: 10 file, 96 test, verdi.
- **Script nello scratchpad:**
  - `conta.mjs`: conteggio prima e dopo;
  - `nomi.mjs`: nomi italiani di capacità, creature, Colpi, oggetti, effetti;
  - controlli delle chiavi `en` e dei trattini residui.

## Non verificato

- Nessun controllo nel browser.
- Il Soffio Scioglianima non è sui manuali .txt.

## Da ricontrollare nel browser

0. **Drain Life:** archivio, «Wight dei Tumuli (PFS 1-20)» e «Sceaduinar». Atteso: la capacità «Prosciugare la Vita» finisce con «Effetto: Prosciugare la Vita». Il controllo si fa solo nelle schede delle creature: la libreria degli effetti della scheda («+Bonus» → «Effetti») non contiene gli effetti del bestiario (QA n241). In Sfoglia → Incantesimi, l'incantesimo resta «Risucchio Vitale».

1. **Wight dei Tumuli (Bestiary 2):** GM → Archivio creature, cerca «tumuli», apri «Wight dei Tumuli». Atteso: «Progenie del Wight dei Tumuli» comincia con «(Divino) Un umanoide vivente ucciso da un Colpo con l'arma o di artiglio di un wight dei tumuli si risolleva come progenie di wight dopo 1d4 round.». Stessa cosa in «(G4)» e «(PFS 3-09)».
2. **Kanker:** archivio, «Kanker». Atteso: Frammenti di Personalità comincia con «Una bambola vincolata all'anima condivide frammenti…»; Oggetti Infusi finisce con «Essenza d'Ombra (5), Pietra Tonante (Superiore) (8)».
3. **Oozeshard:** archivio, «Oozeshard». Atteso: Apoteosi Corazzata contiene «(la sua CA aumenta di 8)» e «Ottiene la reazione Colpo Reattivo»; Inglobare «tiro salvezza su Riflessi CD 23, 2d8 danni da acido, Fuggire, Rottura 20 Inglobare». Nel **Divine Oozeshard**: Inglobare «… CD 25, 3d8 danni da acido, Fuggire, Rottura 22 Inglobare».
4. **Gray Death:** Emorragia dell'Anima «(Aura, Occulto) 300 m.» e «(di solito a Condannato 4)».
5. **The Scourge of Woodsedge:** A Brandelli finisce con «Effetto: A Brandelli (penalità alla CA)» e contiene «penalità di circostanza di –2 alla CA»; Logorare la Vita «fino a un massimo di Prosciugato 3».
6. **Lythazossa:** Ruggito Calamitoso «Fallimento: la creatura diventa Spaventata 2. Fallimento critico: la creatura diventa Spaventata 3.»; Mito Immortale «recupera 140 Punti Ferita di guarigione».
7. **Erinni** (Evoca Demone, anteprima), Laccio di Corda: «penalità di circostanza di –3 m alla Velocità», con il segno meno.
8. **Kithangian Superiore**, Lingue Raspanti: «(Attacco) Frequenza una volta per round Requisiti Il kithangian…», senza punto e virgola.

## Decisioni richieste

Nessuna.
- I 7 nomi sono approvati (Thunderstone = Pietra Tonante) e stanno nel glossario, riga «Fuori lista del QA n240».
- Drain Life e To Shreds: righe in `effectNamesIt.ts` aggiunte qui, su indicazione del coordinatore.
- FL3: il coordinatore ha confermato di toglierlo.
- FL2, FL5 ed eidolon «Risucchiare Vita»: il coordinatore li passa a R1.
