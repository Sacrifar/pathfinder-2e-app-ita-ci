# Unità metriche nei testi italiani (nessuna misura anglosassone)

## Esito
Fatto. Branch `claude/unita-metriche-ea3ca6`, PR in bozza verso `lavoro/migliorie-6`.
Commit: `977e7ae9f` (testi + regole del glossario), `36b51d1fe` (convertitore a runtime esteso + guardie sui testi delle creature e sulle proprietà It), `132b0f2ea` (regola dei piedi rifinita, whitelist svuotata), più il commit con questo report.

Conteggi prima → dopo (regole `*-in-italiano` di `glossario-vietati.json` applicate ai soli valori italiani, base `299ee1d3a` contro albero di lavoro; stringhe diverse / occorrenze):

| unità | prima | dopo |
|---|---|---|
| pollici | 61 stringhe / 67 occ. | 0 |
| galloni | 18 / 24 | 0 |
| piedi | 20 | 0 |
| libbre | 19 | 0 |
| pinte | 7 | 0 |
| Fahrenheit | 2 / 3 | 0 |
| once | 1 | 0 |
| iarde | 1 | 0 |
| acri | 0 | 0 |
| **totale** | **142 occorrenze** | **0** |

Punto 4 del brief (frasi inglesi nei `.it.json`): superato per indicazione del coordinatore. Le frasi inglesi erano il campo `en` (chiave inglese delle creature), non testi non tradotti; la scansione ignora `en`, `name`, `creatures`, `id` e `_nota` (`flattenStrings`) e conta solo i valori `it`.

## Correzioni dopo la revisione della #569 (2026-12-07)
- **M1, misure senza numero o in frazione rimaste nei JSON.** Convertite a mano: «un quarto di pollice» → 6 mm (`equipment.it.json`), «un quarto di gallone» → 1 L, «qualche piede» → «circa un metro», «diversi pollici» → «diversi centimetri» (`equipment-combat.it.json`), «pochi pollici» → «pochi centimetri» (`feats.it.json`, `spells.it.json`). Allargando la guardia sono emersi altri 3 testi con «piedi» senza numero, convertiti anch'essi: «lungo diversi piedi» → «lungo circa 1,5 m», «per pochi piedi» → «per pochi metri» (`equipment-combat.it.json`), «un margine di pochi piedi» → «pochi metri» (`equipment.it.json`).
- **Guardia allargata** (`glossario-vietati.json`, tutte le regole di unità): quantità senza numero (pochi/poche, diversi/diverse, parecchi/parecchie, alcuni/alcune, molti/molte, qualche), «un/tre quarti di», «un paio di», «metà di»; per i piedi anche «qualche piede» (il singolare dopo un numero resta fuori: «un piede di porco» e il piede del corpo non sono misure).
- **Convertitore e script `.mjs`:** «un/tre quarti di pollice» → mm (6 mm per quarto), «quarto di gallone» anche nello script `.mjs` (mancava), elenchi di numeri: una virgola da sola non lega più due numeri («livello 5, 10 libbre» → «livello 5, 5 kg»; l'elenco con virgole deve chiudersi con «o / e / or / and»).
- **B1:** nel testo inglese di ripiego «once» non si converte («1 once per day» resta com'è; opzione `{ english: true }` di `convertImperialInItalianText` e `convertFeetInItalianText`, passata da `convertMeasuresInFallbackText`); il segno meno delle temperature non si perde («-200°F» → «-129 °C»).
- **B2:** unico formato «21 °C» (convertitore, script, glossario, 2 testi corretti in `equipment.it.json` e `spells.it.json`); nuova regola `celsius-spazio` che boccia «21° C» e «21°C».
- «Pugno da un Pollice» resta così (decisione utente 2026-12-07). Non toccata la regola dei piedi in `formatDistance.ts` (`convertFeetInItalianText` per ft/feet), che ha ancora la virgola come separatore di elenco («livello 5, 10 ft» diventerebbe «livello 1,5, 3 m»): preesistente, fuori da questa revisione, da valutare.
- Test: `imperialToMetricIt.test.ts` (frazioni, elenchi, segno meno, `once` inglese, formato °C), `glossarioVietati.test.ts` (ogni forma di M1 e `celsius-spazio`), aggiornati `creatureTextGuards.test.ts`. Verdi: 10 file / 160 test (convertitore, guardie, ripiego) e 16 file / 1165 test di area; `glossarioVietati` 39/39 con la scansione completa dei dati; ESLint pulito. `test:guardie` non rilanciato (basta il test dei file toccati, come chiesto).
- Test visti rossi: i 6 casi di M1 non erano visti dalla guardia (rilievo della revisione) e 3 testi in più sono usciti rossi dalla scansione globale appena allargata la regola; i test del convertitore sono stati scritti insieme alle modifiche e non rilanciati sul codice vecchio.

## Censimento (dove stavano le unità)
- Traduzioni statiche: `src/data/i18n/equipment.it.json` (66 stringhe), `spells.it.json` (23), `feats.it.json` (9), `equipment-combat.it.json` (7); `src/data/armorRunes.ts` («8.000 libbre»).
- Convertitori a runtime: `convertFeetInItalianText` (usato in circa 20 punti: privilegi di classe, eredità, mostri, cineticista, evocazioni) convertiva solo piedi e miglia; pollici, libbre, once, galloni, pinte, iarde e Fahrenheit passavano intatti.
- Ripiego inglese: `useLocalizedDescription` e `useLocalizedRawDescription` mostravano la descrizione inglese quando manca l'italiana, senza convertirla.
- Stampa: nessun buco trovato (legge gli stessi testi già convertiti).

## Convenzioni (scritte in `docs/GLOSSARIO-IT.md`)
- 1 pollice = 2,5 cm (da 100 cm in su in metri); pollici quadrati ×6,25 in cm².
- 1 libbra = 0,5 kg; 1 oncia = 30 g (da 1000 g in kg).
- 1 gallone = 4 L; 1 pinta = 0,5 L; 1 iarda = 0,9 m.
- Fahrenheit → Celsius (`70° F (21° C)` diventa `21 °C`; `90° Fahrenheit` diventa `32 °C`; `-200°F` diventa `-129 °C`).
- Piedi e miglia: regole già esistenti (5 ft = 1,5 m; 1 miglio = 1,5 km), ora estese a «miglia/miglio».
- Idiomi e nomi lasciati: «Pugno da un Pollice», «Cento Piedi Letali», «piedi calzati», «piede di porco», «verde pollice/invece», «pinta al pub» (esclusi dentro le regole con lookbehind/lookahead, non con la whitelist).
- Cubi: «circa 28 L» (decisione già presa il 2026-12-06); `unitaCubicheIt.test.ts` aggiornato.

## File e comportamento
- `src/utils/imperialToMetricIt.ts` (nuovo): `convertImperialInItalianText` (parole italiane con numeri anche in lettere; parole inglesi solo con cifre; protegge `@Tag[...]` e `[[...]]`), con le funzioni di conversione e `formatItalianNumber`.
- `src/utils/formatDistance.ts`: `convertFeetInItalianText` chiama prima il nuovo convertitore; nuova `convertMeasuresInFallbackText` per il ripiego inglese (maschera le annotazioni, toglie le virgole delle migliaia).
- `src/hooks/useLanguage.tsx`: i due hook di descrizione convertono il ripiego inglese in italiano.
- `scripts/convert-feet-it-json.mjs` (+ `.d.mts`): stessa conversione per i JSON (105 stringhe cambiate); ritocchi a mano per le espressioni senza numero («dieci piedi di corda» → «3 m di corda», «circa un piede» → «circa 30 cm», …).
- `src/i18n/glossario-vietati.json`: 9 regole nuove (`piedi-`, `pollici-`, `libbre-`, `once-`, `galloni-`, `pinte-`, `iarde-`, `acri-`, `fahrenheit-in-italiano`). La guardia è a cricchetto: la whitelist non ammette voci obsolete e per queste regole è vuota.
- `src/i18n/glossarioVietati.test.ts`: i testi di privilegi ed eredità passano dal convertitore prima del controllo; test nuovo con campioni positivi e negativi.
- `src/utils/creatureTextGuards.ts` e `italianLiteralPropsScan.test.ts`: guardie estese alle altre unità.
- Dati: `equipment.it.json`, `equipment-combat.it.json`, `feats.it.json`, `spells.it.json`, `armorRunes.ts`.

Lettori seguiti (checklist 15): testi statici, privilegi di classe, eredità, bestiario/evocazioni (tutti già passanti da `convertFeetInItalianText`), ripiego inglese dei due hook, audit a schermo (`testoItLib`, vede le stesse regole), stampa.

## Comandi eseguiti (con risultato)
- `npm install` + `npm run generate:pf2e-data` nel worktree: ok.
- `node scripts/convert-feet-it-json.mjs`: 105 stringhe convertite.
- `npx vitest run src/i18n/glossarioVietati.test.ts`: 39/39 verdi dopo il fix; prima elencava circa 199 occorrenze.
- Test pertinenti, 12 file / 1175 test verdi: bestiaryFamilies, kineticistPlanChoices, monsterDisplay, monsterRowsIt, monsterTextIt, monsterTextItScan, summonLocalization, summonTexts, classFeatureDescriptionsIt, creatureTextGuards, italianMetersSr4a, spellText.
- Verdi anche: rituals.testoIt, nomiDuplicati, nomiOggettiInDescrizione, oldSavedItemName, convertFeetItJson, scansioneIt, formatDistance, imperialToMetricIt (30 test), italianLiteralPropsScan, unitaCubicheIt.
- Test `.tsx` di area in italiano (tutti quelli che nominano feet/ft/pounds/miles/piedi/libbre/pollici e usano la lingua, più i `useLanguage.*` e i `FeatBrowser*`): 30 file / 610 test verdi.
- `src/hooks/useLanguage.fallbackMeasures.test.ts` (nuovo, 4 test): verde.
- ESLint sui file toccati: 0 errori (avvisi `react-refresh` preesistenti in `useLanguage.tsx`; il `.mjs` è ignorato dalla configurazione).
- `npx tsc -b`: pulito, nessun errore (1 min 21 s).
- `test:guardie: esito` verde, tutto in 573 s (circa 9,5 minuti, config principale + audit + isolati 67 s).
- `npm run check:delegato -- --base lavoro/migliorie-6 --no-tsc --allow …` (senza `--audit`): ESITO VERDE (20 file; eslint 0 problemi; 12 file di test dei file cambiati verdi; `tsc` saltato nel comando perché già eseguito a parte).

## Checklist
1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: n.a., nessuna stringa di interfaccia nuova; convertiti i testi italiani, inglese intatto.
3. Nomi inglesi nell'interfaccia italiana / unità in metri: sì, è lo scopo del lavoro.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a. nel codice; schermate in «Da ricontrollare».
9. Doppia applicazione: sì; il convertitore è idempotente (un testo già in metri non cambia), provato in `imperialToMetricIt.test.ts`.
10. Il report dice quello che fa il codice: sì, conteggi da `count-rules.cjs` (scratchpad) sul codice consegnato.
11. Regola dal manuale: n.a. (nessuna regola di gioco cambiata, solo unità).
12. Advisor: consultato prima dell'approccio e prima della PR (vedi «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, elenco sopra.
15. Tutte le strade dello stesso dato: sì, «Lettori seguiti».
16. Collisioni e doppioni: sì; i segnaposto dei due livelli di maschera (area privata Unicode, caratteri diversi) non collidono.

## Test visti rossi prima del fix
- `src/i18n/glossarioVietati.test.ts` › regole `*-in-italiano`: rosse con circa 199 occorrenze prima delle correzioni a testi e convertitore; verdi dopo.
- `src/data/i18n/unitaCubicheIt.test.ts`: asserzioni aggiornate a «circa 28 L» (decisione 2026-12-06), non un test nuovo.
- `src/utils/imperialToMetricIt.test.ts`: nato insieme al codice, mai rosso senza il convertitore (il modulo non esisteva).
- `src/hooks/useLanguage.fallbackMeasures.test.ts` › «useLocalizedDescription converte il ripiego inglese…» e «useLocalizedRawDescription converte il testo mostrato…»: visti rossi togliendo temporaneamente la conversione dai due hook (2 test su 4 rossi), verdi dopo il ripristino.
- `creatureTextGuards.test.ts`, `italianLiteralPropsScan.test.ts`: campioni «cattivi» nuovi che la vecchia regex non coglieva.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda in italiano, equipaggiamento: corda, candela, zaino, olio («Olio (0,5 L)»), lunghezze e pesi, a 1440 e 375.
- Incantesimi e talenti in italiano con misure convertite (descrizioni lunghe a 375: righe che si allungano).
- Descrizione di un oggetto o incantesimo senza traduzione italiana: il ripiego inglese ora mostra metri.
- Bestiario/evocazioni in italiano: nessuna misura anglosassone residua.
- Stampa della scheda in italiano.

## Non verificato
- Audit a schermo (`src/audit/testoIt*`, `audit:effects`): non eseguibile in locale; le nuove regole `*-in-italiano` agiscono anche sul testo a schermo.
- Suite completa, `test:isolated` (solo la parte inclusa in `test:guardie` è girata), build: non lanciati (regola «controlli pesanti in CI»).
- Comportamento nel browser del ripiego inglese (hook): provato con render lato server degli hook, non nel browser.
- Ripieghi inglesi inline (`descriptionIt || description`) nei modali di classe e nel bestiario `browse`, che non usano i due hook: non convertiti da questo lavoro; se un dato non ha `descriptionIt` mostrerebbero ancora le misure inglesi. Candidato a un lotto a parte (una funzione unica di ripiego).
- Il convertitore del `.mjs` e quello TypeScript sono due implementazioni parallele; la parità è provata solo sul corpus italiano.
- «Pugno da un Pollice»: deciso dall'utente il 2026-12-07, resta così (nome proprio: i nomi non si convertono, solo le misure nel testo). Scritto nel glossario e nel `motivo` della regola `pollici-in-italiano`.

## Advisor
- Prima: approccio confermato (estendere il convertitore a runtime, guardia a cricchetto nel glossario, esclusioni dentro le regole e non nella whitelist).
- Prima della PR: rilievi accolti. Miglia: già coperte dalla regola preesistente `miglia-in-italiano` (non è una regola nuova, per questo manca dalla tabella; il convertitore a runtime ora accetta anche «miglia/miglio»). Ripiego inglese: aggiunto `src/hooks/useLanguage.fallbackMeasures.test.ts` (prova ciò che vede il giocatore passando dagli hook) e lanciati i test `.tsx` di area in italiano. Altri ripieghi inline `descriptionIt || description` nei modali di classe (BarbarianModal, ChampionModal, FighterModal, GunslingerModal, MonkModal, RangerModal, SummonerModal, SwashbucklerModal, PetsPanel, browse): non passano dai due hook e restano fuori; vedi «Non verificato». Segnaposto: restano 4 caratteri letterali dell'area privata Unicode in `imperialToMetricIt.ts` e 4 in `formatDistance.ts` (invisibili nell'editor, funzionano e il lint passa); da sostituire con `String.fromCharCode` in un ritocco a parte.
- Differenza 199 / 142: 199 erano le occorrenze trovate dalla guardia prima delle correzioni, comprese le `ft` delle costanti TypeScript che il convertitore a runtime già converte; 142 sono quelle dei soli testi statici, misurate sulla base `299ee1d3a`.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — ESLint `no-control-regex` boccia i caratteri di controllo in una regex; per i segnaposto usare l'area privata Unicode con un carattere diverso per ogni livello di maschera.
- Candidato strumento: un unico modulo per il convertitore, condiviso tra `scripts/convert-feet-it-json.mjs` e `src/utils` (oggi due implementazioni con test di parità).
