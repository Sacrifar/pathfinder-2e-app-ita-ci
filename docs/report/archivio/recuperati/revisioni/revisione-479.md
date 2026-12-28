# Revisione della PR #479 (fix FL T5-T15, tiri salvezza «su», Fabbro delle Rune)

Commit `72657c1ec` (branch `claude/fix-fl-t05-t15`), base `origin/lavoro/migliorie-6` (merge-base `4b29c1ff8`). Revisione in sola lettura:
- `git diff`, `git grep` e `git show`;
- script node nello scratchpad;
- il codice del branch, estratto con `git archive` nello scratchpad ed eseguito con `vite-node`, per provare il parser e la descrizione ricca.

## Esito

**0 alte, 2 medie, 6 basse.**

## Rilievi

### Media

- **M1 — `src/utils/pf2eAnnotationParser.ts:521` e `:524` (e `:950`, `ITALIAN_SAVE_HEAD`): nella vista ricca l'etichetta «Tiro salvezza» si ripete ancora.**
  - **Perché.** Il riconoscimento dell'etichetta cerca `</strong>` nel testo che precede. `parseDescriptionBlocks` però, prima di chiamare il parser, trasforma `<strong>` e `<em>` nei marcatori U+E010-U+E013 (`richDescription.ts:220`). Quindi né il test dell'etichetta né `ITALIAN_SAVE_HEAD` vedono «Tiro salvezza», che è chiuso dal marcatore.
  - **Prova** (codice del branch eseguito con `vite-node`):

    | Ingresso | Percorso | Risultato |
    |---|---|---|
    | `parseDescriptionBlocks('<p><strong>Tiro salvezza</strong> @Check[fortitude\|dc:19]; …', 'it')` | vista ricca | «Tiro salvezza **tiro salvezza** su Tempra CD 19» |
    | lo stesso HTML con `parsePF2EAnnotations` | testo HTML | «Tiro salvezza su Tempra CD 19» (giusto) |

  - **Il test nuovo non lo vede:** passa solo dal percorso HTML (`cleanDescriptionForDisplay`).
  - **Dove si vede:** `RichDescription` è la vista di `DetailModal`, `FeatsPanel`, `FeatBrowser`, `LevelSidebar` e `GMMonsterStatBlock`. Le righe con `<strong>Tiro salvezza</strong> @Check` sono 163: equipment 144, equipment-combat 10, spells 5, feats 3, actions 1. Lo script conta 161 occorrenze.
  - **Probabilmente non è una regressione:** dalla lettura del codice di base, prima si leggeva «Tiro Salvezza Tiro Salvezza Tempra». Non l'ho eseguito sulla base. Però è proprio il fix che il report dichiara fatto (punto 5, «Dopo un'etichetta»).
  - **Proposta:**
    - solo in `parseCheckAnnotation`, considerare chiusura anche i marcatori U+E011/U+E013, oltre a `</strong>`, e toglierli prima del test dell'etichetta e del calcolo di `head` per la maiuscola;
    - scrivere i code point come letterali, senza importarli da `richDescription.ts`, che importa già il parser (sarebbe un ciclo);
    - **non** toccare il `headPattern` di `processAnnotations`: è il marcatore (nel percorso HTML il `</strong>`) che impedisce di cancellare l'etichetta stessa;
    - aggiungere un test su `parseDescriptionBlocks` o `renderToStaticMarkup(RichDescription)`.
- **M2 — `src/data/i18n/equipment.it.json`, righe 7309, 7320, 7324, 7327, 7328 (×2), 7329, 7334, 7335, 7340, 7341, 7351, 7352, 7354, 7360, 8924 (×2), 8925, 8934, 8935, 8940, 8944, 8945, 8950, 8952 (×2), 8959, 8973: la conversione del bonus ha perso lo spazio.**
  - Tutti i 28 casi «bonus +N oggetto» sono diventati «bonus di oggetto di **+1alle**» (anche «+1ai», «+1alla», «+1a», «+2alle», «+2ai», «+2alla»).
  - È nato nel primo commit (`fcf3a869d`) ed è ancora presente.
  - Comprende il Corno della Ruggine del QA (FL-7).
  - La guardia `formeTestiIt` cerca solo la forma vecchia, quindi non lo vede.
  - **Proposta:** «di +N » con lo spazio nei 28 casi, e una regola nella guardia: `/di oggetto di [+−-]\d+[\p{L}]/u` (più in generale `/[+−-]\d+\p{L}/u` dopo «bonus»).

### Bassa

- **B1 — `src/data/i18n/spells.it.json:2791`.** Intestazione di tabella «Attacco (Area, tiro salvezza,Tipo di Danno; Tratti)»: abbassando la maiuscola si è perso lo spazio dopo la virgola (prima c'era «Tiro Salvezza, Tipo»). **Proposta:** «tiro salvezza, Tipo di Danno». Il confronto del numero di spazi su tutti i 2.181 valori cambiati trova solo questo caso. M2 non cambia il numero di spazi e l'ho trovato cercando la forma.
- **B2 — percorso HTML del parser (`pf2eAnnotationParser.ts:524-525`): minuscola a inizio paragrafo o voce di elenco.**
  - Con `parsePF2EAnnotations` sull'HTML intero, un @Check all'inizio di un `<p>` o di un `<li>` diventa «tiro salvezza …» minuscolo quando il blocco precedente non finisce con un segno di punteggiatura.
  - Prova: `<p>Effetto: Bobina</p><p>@Check[reflex|dc:17|basic] …` dà «<p>tiro salvezza base su Riflessi CD 17»; `<li>Primo punto</li><li>@Check[will|dc:20]…` dà «<li>tiro salvezza su Volontà…».
  - Nei dati: 20 casi, tutti in `equipment.it.json` (rune Jolt Coil, Cerebral Barbell, Cheery Chime, Deathbane Crescent…).
  - La vista ricca fa ogni blocco a parte ed è giusta («Tiro salvezza…»).
  - Il percorso HTML lo usano `EquipmentBrowser`, `GearPanel`, `BrowseItemDetailModal`, `CraftingPanel` e `ItemActivationsSection`, cioè proprio dove stanno le rune dei 20 casi.
  - **Proposta:** considerare inizio frase anche un `before` che finisce con l'apertura di un blocco (`<p>`, `<li>`, `<td>`, `<th>`, `<br>`, `</h…>`).
- **B3 — Fabbro delle Rune non è proprio «ovunque»: `src/data/i18n/feats.it.json:8634`** (`jIDyfWxYArbqWH9O`) dice «Ottieni un talento da runesmith di 1° o 2° livello». **Proposta:** «un talento da fabbro delle rune», più un caso nella guardia (`/\btalento da runesmith\b/i`, o «runesmith» fuori da `@Check[...]`/`@UUID[...]`). C'è anche «un talento da exemplar», fuori ambito. Ho cercato «runesmith» in `*.it.json`, `it.ts`, `classFeatureNamesIt.ts` e nelle stringhe italiane di `RunesmithModal.tsx`; non trovo altro.
- **B4 — «TS Tempra/Riflessi/Volontà» abbreviato e senza «su».** La guardia vieta «TS di», ma «TS Volontà» resta in:
  - `armorRunes.ts`: 557, 568, 579;
  - `weaponRunes.ts`: 10 righe (135, 150, 702, 767, 778, 871, 951, 966, 1401, 1415);
  - `psychicAmpData.ts`: 102, 193, 233, 239;
  - `mindShards.ts`;
  - `it.ts`: 1243, 6144, 6157-6159, 6164, 6175.

  La PR ha convertito «tiro salvezza Riflessi» senza preposizione, quindi l'abbreviazione è un caso da decidere più che un errore. **Proposta:** nella prosa «TS su Volontà» (descrizioni delle rune, psychicAmpData, `rogue.masterStrikeHint`, la riga 6164 di it.ts); le etichette brevi (`dragonet.save.*`, `mindShards.save`, `barbarian.blastSave`) possono restare. Va chiesto al coordinatore o all'utente se la regola vale anche per «TS».

- **B5 — Forme con la preposizione articolata, fuori da entrambe le guardie.**
  - Restano «tiro salvezza sui Riflessi», «sulla Volontà», «sul…»: circa 600 righe in `src`.
  - Distribuzione: `spells.it.json` 445, `equipment.it.json` 68, `feats.it.json` 49, `it.ts` 12, `classSpecializationDescriptionsIt.ts` 9, `equipment-combat` 6, `heritageDescriptionsItParts/part2.ts` 2, `actions` 2, `sorcerer.ts` 1, `backgrounds` 1, più la riga nota `testoIt.known.ts:15`.
  - Non sono «di», quindi sono fuori dal perimetro dichiarato della PR (2115 → 0 riguarda solo «di»). Però la regola del glossario è «su Tempra/Riflessi/Volontà».
  - **Proposta:** decidere se vale anche per le forme articolate; se sì, un lotto a parte con una regola in `glossario-vietati.json` (`salvezza (base )?(sulla|sul|sui) (Tempra|Riflessi|Volont)`).
- **B6 — Guardia `formeTestiIt`, possibili falsi positivi futuri** (oggi nessuno sui dati):
  - la regola envision ha le alternative `\(` e `\) `, che prendono anche prosa come «(immaginare un luogo…)»;
  - «Tiro Salvezza» al singolare non ha l'esenzione per i nomi in Title Case, che invece c'è per il plurale. Con i lotti E in traduzione un nome di capacità «… Tiro Salvezza …» farebbe diventare rossa la guardia.

  **Proposta:** restringere envision al contesto del simbolo o dei tratti, ed estendere l'esenzione dei nomi al singolare.

## Note (non rilievi)

- **Fixture QA con la forma vecchia.** `scripts/qa/fixtures/A-guerriero-rune-incorporate-L5.json:323` e `stampa-molte-righe-L5.json:1` contengono «tiro salvezza di Tempra» (runa vorpal). Sono testo salvato in un personaggio di prova, non testo dell'app. Se una ricetta del QA confronta quel testo, va aggiornata.
- **x03 «Rasping Tongues».** La chiave inglese di Foundry dice solo «Grabbed», l'italiano «Afferrata o Trattenuta». Il Monster Core 2 (txt, riga 7588) dice «grabbed or restrained»: l'italiano segue il manuale. Va bene.
- **Conflitti.** La #478 è già nella base (`853b26eea` è antenato di `4b29c1ff8`). `git merge-tree` fra `origin/lavoro/migliorie-6` e `72657c1ec` non dà conflitti.
- **Branch.** Il commit `72657c1ec` sta su `claude/fix-fl-t05-t15`, non su `claude/controbilanciare-340760` come diceva la richiesta.

## Controlli puliti

- **Conversioni «di» → «su».** Nel diff a parole le 2.032 sostituzioni «di» → «su» stanno tutte dopo «salvezza» (1.572), dopo «base» (535, «salvezza base di») o dopo un `@Check[…]` (11). Dopo «su» c'è sempre Tempra, Riflessi, Volontà, `@Check` o una variabile del codice. Nessun «di» convertito fuori da un tiro salvezza.
- **«di» rimasti.** I «salvezza di» rimasti (15, test esclusi) sono tutti italiano giusto: «CD del tiro salvezza di 19/1», «tiro salvezza di un alleato», «di un grado di successo», «tiri salvezza di quella dose», «di ciascuna creatura»…
- **Testi delle creature.** In tutti i file `creatures-*` toccati (t01-t15, evocazioni 1-4, bestiario 1-2) cambia solo `it`: `en`, `name`, `creatures` e chiavi di `names` sono identici alla base, per indice. Il file nuovo è `x03`; le voci nuove in `creatures-summon.json` sono 2 (Kithangian).
- **Codice che compone le frasi.** `cleanCheckReferences`, `bestiaryFamilies`, `summonLocalization`, `prerequisitePhrasesIt`, `spellHealingLabel`, `weaponRunes`, `alchemistMutagens` e `ThaumaturgeArchetypeModal` producono «su». Nessun codice legge il testo italiano cercando «tiro salvezza di» o «Tiro Salvezza» (grep sulle regex). `descriptionResidualMarkupScan` accetta già «su».
- **Inglese.** Il ramo inglese del parser è invariato. Prove con il codice del branch: «Saving Throw fortitude save DC 19» (come prima) e «basic reflex save DC 17».
- **envision.** Tutte le 130 «visualizzazione» nuove stanno dopo `</span>` (97), «(» (10), «, » (21) o «) » (2): nessun verbo della prosa è stato convertito.
- **Minuscole a inizio frase nei dati.** «. tiro salvezza su Volontà CD 23» (bestiario lotto-1:4190-4193, lotto-2:4205-4207) era già minuscolo nella base; viene da «27 m.».
- **Simbolo d'azione.**
  - I marcatori U+E014-U+E018 non si sovrappongono a grassetto e corsivo (U+E010-U+E013).
  - In `splitEmphasis` il simbolo diventa un segmento `glyph`; il testo semplice delle intestazioni e delle anteprime passa da `stripEmphasis` (◆◆, ⟲).
  - Una lettera sconosciuta resta com'è.
  - Nella prova: «Activate ◆◆ envision» e «Attivazione ⟲ visualizzazione».
  - I marcatori nascono solo in `parseDescriptionBlocks`, non nelle chiavi dei testi delle creature né in altri percorsi.
- **Guardie.**
  - `tiro-salvezza-di` non scatta su «CD del tiro salvezza di 19» né su «di un alleato».
  - Le regole di `formeTestiIt` sono strette:
    - «salvezza» senza «su» richiede subito dopo Tempra, Riflessi o Volontà;
    - «Tiri Salvezza» maiuscolo è escluso nei nomi delle capacità;
    - per envision basta il contesto del simbolo o dei tratti, e «puoi immaginare un luogo» passa.
  - Sui dati attuali non vedo falsi positivi probabili. Il limite di 0 sul conteggio «di» comprende anche le forme attorno a @Check.
- **Fabbro delle Rune.** Nessun «Runefabbro» né «Fabbro di Rune» resta in `src` (dati pf2e esclusi). Runic Crafter / Assured Runic Crafter in `translations.ts` coincidono con `classFeatureNamesIt.ts`. Eccezione: B3.
- **Banshee.** `defenseList` e `monsterDefenseTextIt` tolgono i doppioni con `Set`, senza effetti su voci diverse.
- **x03.** Le 6 voci hanno l'`en` esatto e le rese di t05/t08; i tiri salvezza usano «su».

## Non verificato

- Nessuna prova nel browser: i risultati vengono dal codice del branch eseguito con `vite-node` (`parseDescriptionBlocks`, `parsePF2EAnnotations`).
- Suite, guardie e `tsc` non lanciati (niente controlli pesanti da revisore).
- Le rese nuove (Kithangian Insanguinato, visualizzazione, Promemoria del GM) non le ho giudicate: sono nella tabella dei termini del report, da approvare.
- Nessun rilievo dipende da una regola di gioco. Dei manuali ho letto solo il Monster Core 2, per la nota su x03.

## Ricontrollo delle correzioni (HEAD `529c3f57e`, 2026-12-04)

Diff `72657c1ec..529c3f57e` (fix `2a475c9f0`, merge di `lavoro/migliorie-6`, documenti). `git merge-tree` con `origin/lavoro/migliorie-6`: nessun conflitto.

**Esito: 0 alte, 0 medie, 1 bassa nuova.** M1, M2, B1, B2, B3, B4 e B6 sono risolti; non vedo regressioni.

- **M1 risolto.** `parseCheckAnnotation` considera chiusura anche U+E011/U+E013 (scritti come letterali, nessun import da `richDescription`) e toglie i marcatori prima del test dell'etichetta e della maiuscola; `headPattern` di `processAnnotations` non è toccato. Prova `vite-node` sul codice di `529c3f57e` (13 casi, vista ricca e HTML):
  - `<strong>Tiro salvezza</strong> @Check[fortitude|dc:19]` → «Tiro salvezza su Tempra CD 19» in tutti e due i percorsi; lo stesso con `<em>`;
  - in mezzo alla frase resta minuscolo: «un tiro salvezza su Tempra CD 20», «Fa un tiro salvezza base su Riflessi CD 17», «un <strong>tiro salvezza</strong> su Volontà CD 22» (nessun doppione);
  - dopo un'etichetta che non è «Tiro salvezza» (`<strong>Difesa</strong>`, `<em>lentezza</em>`) resta «tiro salvezza …» minuscolo, come prima;
  - inglese invariato («Saving Throw fortitude save DC 19», «basic reflex save DC 17»).
  Il test nuovo in `richDescription.test.ts` passa dalla vista ricca, come chiesto.
- **B2 risolto.** A inizio `<p>`, `<li>`, `<td>`, dopo `<br>` e dopo `</h3>` la prova dà «Tiro salvezza …» maiuscolo in tutti e due i percorsi. Il cambio di `head` (`ITALIAN_SAVE_HEAD` ora sul testo grezzo, poi `plain`) non cambia i casi in mezzo alla frase che ho provato.
- **M2 risolto.** Nessun «di +N» attaccato a una lettera nei testi (unico «+1d6» in t03, giusto); 123 «bonus di oggetto di +N » con lo spazio in `equipment.it.json`. La regola nuova «bonus senza spazio» esclude i dadi (`(?!d\d)`) e copre anche «penalità».
- **B1 risolto** («Area, tiro salvezza, Tipo di Danno»). **B3 risolto** («un talento da Fabbro delle Rune»).
- **B4 risolto.** Nessun «TS Tempra/Riflessi/Volontà» senza «su» nei testi né nel codice (restano solo in commenti, titoli di test, fixture QA e docs/audit: non sono testo dell'app). La guardia ha la regola «TS senza «su»». Nessun test confronta le stringhe cambiate (i test delle carte controllano le chiavi, non il testo).
- **B6 risolto.** envision ora scatta solo dopo il simbolo o come voce di un elenco di tratti (seguita da «,» o «)»); «(immaginare un luogo lontano)» passa. «Tiro Salvezza» maiuscolo è esente dopo o davanti a una parola maiuscola («Tiro Salvezza Potenziato», «Difesa del Tiro Salvezza») e resta vietato in «un Tiro Salvezza su» e in `<strong>Tiro Salvezza</strong>`. Un piccolo buco: davanti a «CD» (maiuscolo) la forma «il Tiro Salvezza CD 20» passerebbe; oggi non c'è nei dati, non è un rilievo.

### Bassa nuova

- **B7 — «base» dopo l'abilità nelle carte: «TS su Riflessi base CD 20».** `DragonetBreathCard.tsx:62`, `MindShardsCard.tsx:41` e `SpitAmbientMagicCard.tsx:44` compongono `dragonet.save.*` / `mindShards.save` («TS su …») e poi `dragonet.basic` / `mindShards.basic` («base»). Il risultato a schermo è «TS su Volontà base CD …», mentre `barbarian.blastSave` (stessa PR) e il glossario dicono «TS base su Riflessi». Non è una regressione (prima era «TS Volontà base»), ma la forma resta a metà. **Proposta:** in italiano mettere «base» prima di «su» (per esempio chiavi `dragonet.save.basic.*` / `mindShards.saveBasic` = «TS base su …», o comporre «TS» + «base» + «su Riflessi»), oppure accettarla come etichetta breve. La guardia non la vede perché «base» sta dopo.

### Non verificato (ricontrollo)

- Test, guardie e `tsc` non lanciati (solo la prova `vite-node` del parser, sul codice estratto con `git archive`).
- Nessuna prova nel browser delle tre carte.
