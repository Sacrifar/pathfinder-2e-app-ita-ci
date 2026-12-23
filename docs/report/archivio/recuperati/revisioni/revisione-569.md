# Revisione PR #569: unità anglosassoni → metriche nei testi italiani

Branch `claude/unita-metriche-ea3ca6` (5 commit, testa `3d2c767b3`, base comune `299ee1d3a`), in bozza verso `lavoro/migliorie-6` (`9fd2e9b2c`).
Solo lettura. Nessun test lanciato in locale: ho provato il convertitore (TS e `.mjs` del branch, copiati nello scratchpad) con Node su 55 casi.

**Esito: 0 alte, 1 media, 2 basse.** Il merge con `lavoro/migliorie-6` è pulito (`git merge-tree --write-tree`, nessun conflitto).

## Media

### M1. Restano 6 misure anglosassoni nei testi italiani e la guardia non le vede

Il report dice che le occorrenze passano da 142 a 0. Nei JSON del branch ne restano 6, visibili in app. La via italiana di `useLocalizedRawDescription` mostra `descriptionIt` così com'è, senza conversione a runtime.

| File:riga | Testo rimasto |
|---|---|
| `src/data/i18n/equipment.it.json:8256` | «Le aste metalliche hanno un quarto di pollice di diametro» |
| `src/data/i18n/equipment.it.json:9260` | «contiene circa un quarto di gallone di sabbia» |
| `src/data/i18n/equipment.it.json:8134` | «lungo non più di qualche piede» |
| `src/data/i18n/equipment-combat.it.json:162` | «una più lunga di diversi pollici» |
| `src/data/i18n/feats.it.json:9230` | «non ti limita a pochi pollici da terra» |
| `src/data/i18n/spells.it.json:3534` | «spazi larghi solo pochi pollici» |

Le cause sono tre.

- **Le quantità delle regole sono incomplete.** Le regole `*-in-italiano` di `src/i18n/glossario-vietati.json` (r. 387-449) hanno «qualche/poche/alcune/molte», ma non «pochi», «diversi/diverse», «parecchi», «un paio di», «un quarto di», «metà». Per i piedi c'è solo il plurale «qualche piedi», non «qualche piede».
- **Il pattern dei numeri non riconosce le frazioni.** Il numero deve stare subito prima dell'unità, quindi «un quarto di pollice» non corrisponde.
- **Lo script dei JSON non ha la regola del quarto di gallone.** `scripts/convert-feet-it-json.mjs` (`IMP_UNITS`, r. 43-53) non ha la regola «quarto di gallone», che il convertitore a runtime ha (`imperialToMetricIt.ts:306`). Il commento che li dice «allineati» non è vero per questa voce.

**Correzione proposta:**
- **Testi:** convertire a mano le 6 righe:
  - «un quarto di pollice» → «circa 6 mm»;
  - «un quarto di gallone» → «1 L»;
  - «qualche piede» → «qualche decina di centimetri»;
  - «diversi pollici» → «diversi centimetri»;
  - «pochi pollici» → «pochi centimetri».
- **Guardia:** aggiungere alle regole le quantità «pochi|diversi|diverse|parecchi[e]?|un paio di|(un|tre) quart[oi] di|metà» e la forma singolare «qualche piede». Aggiungere anche un caso «prima/dopo» in `glossarioVietati.test.ts`.
- **Script:** aggiungere la regola del quarto anche al `.mjs`.

## Basse

### B1. Il convertitore a runtime ha tre casi limite, oggi senza testi colpiti

Sono in `src/utils/imperialToMetricIt.ts`. Gli stessi schemi stanno nel `.mjs`.

- **«once» inglese preso per oncia.** La regola italiana `onc(?:e|ia)` (r. 303) viene applicata anche all'inglese di ripiego (`convertMeasuresInFallbackText`, chiamata da `useLocalizedRawDescription` e `useLocalizedDescription`).
  - «Increase the DC by 1 once per day» diventa «by 30 g per day».
  - Nel blob dei dati ci sono 2 casi: «+2 once the wielder…» e «+3 once…» del Diamante Azlanti, che però è tradotto. Oggi quindi nessun testo è colpito, ma qualunque descrizione inglese di ripiego con «<numero> once» verrebbe rotta.
  - **Correzione:** sul ripiego inglese applicare solo le regole `en` (cioè `itRe` solo se il testo è italiano), oppure escludere «once» seguito da «per|every|the|a|an».
- **Separatori che inglobano altri numeri.** I separatori `SEP` (`, ` / ` e ` / ` a ` / ` o `, r. 284) prendono anche il numero che precede e non è una misura.
  - «livello 5, 10 libbre» diventa «livello 2,5, 5 kg».
  - «CD 15 e 2 libbre» diventa «CD 7,5 e 1 kg».
  - Nei 139 testi convertiti dalla PR non ci sono casi così: ho controllato tutto il diff parola per parola. Il rischio vale per testi futuri.
  - **Correzione:** accettare nel gruppo solo «da X a Y», «X o Y», «X-Y», oppure chiedere che i numeri del gruppo siano dello stesso tipo.
- **Fahrenheit negativi.** La regex `(\d+)\s?°\s?F` (r. 380) perde il segno: «-200°F» diventa «-93° C» invece di −129. Il testo della Pietra del Focolare è già tradotto bene a mano. **Correzione:** `(-?\d+)` oppure `([-−]?\d+)`.

### B2. Formato dei gradi: «21° C» invece di «21 °C»

- La PR scrive «21° C», «16° C», «32° C» in `equipment.it.json:7745` e `spells.it.json:3452`, e allo stesso modo il convertitore (`imperialToMetricIt.ts:379-380`).
- Lo stesso file `equipment.it.json:10629` ha già «-18 °C» e «-129 °C».
- Il campo `correct` della regola `fahrenheit-in-italiano` scrive «21 °C», mentre il punto nuovo di `docs/GLOSSARIO-IT.md` scrive «21° C».
- In italiano (SI) si scrive «21 °C». **Correzione:** uniformare su «21 °C» il convertitore, i 3 testi e il glossario.

## Controllato e a posto

- **Conversioni nei JSON.** Ho letto una per una le 139 conversioni del diff con `--word-diff`.
  - Sono tutte coerenti con le convenzioni: 1 pollice = 2,5 cm, 1 libbra = 0,5 kg, 4 once = 120 g, 1 gallone = 4 L, 1 pinta = 0,5 L, 1 iarda = 0,9 m, 1-1/2 galloni = 6 L, 1 pollice quadrato = 6,25 cm².
  - Gli intervalli sono convertiti bene: «da tre a quattro pollici» → «da 7,5 a 10 cm», «larga 6 e alta 4» → «15 cm» / «10 cm».
  - La virgola decimale e il punto delle migliaia sono giusti (3.000 libbre → 1.500 kg, 16.000 libbre → 8.000 kg).
  - Il cubo di 30 cm è reso «circa 28 L» (test `unitaCubicheIt` aggiornato).
- **Valori di regola.** Nessuna misura che conta nel gioco cambia significato. L'Ingombro non è toccato. Pesi e capacità (corde da 3.000 libbre, pressione di 8.000 libbre, travestimento «entro 15 cm e 25 kg», galloni d'acqua) mantengono la proporzione. «Oil (1 pint)» cambia solo il valore italiano, la chiave inglese resta.
- **Falsi positivi esclusi:** «pollice verde», «due pollici invece di uno», «Pugno da un Pollice / Pugno a Un Pollice», «una pinta al pub», «acre fetore», «piede di porco», «centopiedi», «in piedi», «2d6 once».
- **Doppia conversione.** Rilanciare il convertitore sui testi già convertiti non cambia niente.
- **Segnaposto.** I due mascheramenti usano caratteri privati diversi (U+E000 e U+E001), quindi `convertMeasuresInFallbackText` → `convertImperialInItalianText` non mescola i segnaposto. Le annotazioni `@UUID[…]` e `[[/r …]]` restano intatte, l'etichetta `{…}` si converte.
- **Inglese intatto.** La lingua inglese non passa mai dai convertitori: `useLanguage.tsx:302` e `:311` convertono solo con `language === 'it'`.
- **Guardie con numero.** Le guardie (glossario, `creatureTextGuards`, `italianLiteralPropsScan`) intercettano i casi con un numero. M1 elenca quelli che sfuggono.

## Decisione da riportare

`docs/GLOSSARIO-IT.md` lascia aperta, «da confermare con l'utente», la resa del talento «Pugno da un Pollice» (One-Inch Punch). Oggi resta così, come nome proprio. Va solo segnalata all'utente, non blocca il merge.

## Non verificato

- Non ho eseguito suite, `tsc` né `test:guardie`.
- Ho controllato i JSON delle creature solo nei campi italiani toccati.
- Non ho controllato nel browser la resa delle descrizioni inglesi di ripiego.
