# Revisione PR #594 (claude/fix-eldest-anziani, 4f74e7bf4)

Base `bc9146fa0`. Sola lettura: niente test, niente browser.

## RIEPILOGO
**0 alte, 0 medie, 1 bassa.**

## Bassa

### B1 — Gozreh sembra uno degli Anziani
- `creatures-tranche-texts/l22.it.json:90` (Shame, Regina delle Naiadi Sfregiata). In inglese l'elenco ha tre voci: «(such as Gozreh, one of the Eldest, or the Green Faith)». L'italiano «(come Gozreh, uno degli Anziani o la Fede Verde)» non ha la virgola dopo «Anziani», quindi si legge come un inciso: «Gozreh, che è uno degli Anziani». Gozreh non è uno degli Eldest.
- L'ambiguità c'era già con «Eldest». Con il nome italiano l'inciso si legge ancora di più.
- Fix: «(come Gozreh, uno degli Anziani, o la Fede Verde)». Ancora più chiaro: «(come Gozreh, un Anziano o la Fede Verde)».

## 1. Occorrenze cambiate
Le ho lette tutte nel diff: 49 cambi in 14 file di dati, più il gruppo delle divinità.
- **Maiuscola:** sempre «Anziani» / «Anziano» / «Anziana».
- **Articoli e preposizioni:** gli / degli / agli / dagli Anziani; un Anziano; l'Anziano, all'Anziano. Tutti giusti, comprese le elisioni.
- **«dall'Eldest» → «dagli Anziani»** (`n4a-02`, drago vorpal): l'inglese è «by the Eldest», plurale. Giusto.
- **Accordo:**
  - «la più giovane degli Anziani» (Nyrissa);
  - «l'Anziano capriccioso» (Re delle Lanterne);
  - «Anziano del riso, della malizia e della trasformazione»: è il sottotitolo inglese «Eldest of laughter…», e il Re delle Lanterne è maschile;
  - «Ng l'Incappucciato, l'Anziano noto come il Signore dei Crocevia» (`feats.it.json`).
- **Usi comuni di «anziano» intatti e minuscoli:** «gli anziani del villaggio», «il lupo mannaro più anziano», «Gli anziani domovoi», «Gli anziani shambler», «i geni più anziani». Nessuno è stato toccato.
- **Testi che avevano già «Anziani»** prima della PR, ora coerenti: «uno degli Anziani fatati del Primo Mondo» (sard, `n3a-03`), «dagli Anziani divini» (jabberwock), «agli Anziani del Primo Mondo» (twigjack, `n3a-01`).

## 2. Nomi composti e Magdh
- «Eldest of the First World» → «gli Anziani del Primo Mondo» (norne in `n1c-03`, `n5b-04`, `n6c-01`).
- Magdh: «Magdh la Triplice, l'Anziana trina» in tutti e tre i testi delle norne. Il femminile si accorda con Magdh.
- Gruppo delle divinità: `deityTranslations.ts:63` `'Eldest': 'Anziani'`, test aggiornato. Il gruppo vale per Ranalc, Imbrex, Magdh, Ng, Ragadahn, Shyka, Madre Verde, Re delle Lanterne e Principe Perduto (`deitiesData.json`, campo `group`, chiave inglese invariata).

## 3. Chiavi inglesi
Invariate.
- Nei JSON delle creature cambia solo il campo `"it"`: `id`, `name` ed `en` sono identici.
- In `equipment`, `equipment-combat` e `feats` cambiano solo i valori delle chiavi `_id`.
- `deitiesData.json` resta con `"group":"Eldest"`; la traduzione passa da `getDeityGroupLabel`.

## 4. Guardia `eldest-anziani` (`glossario-vietati.json`)
- Regola: `\bEldest\b`, flag `u`, distingue maiuscole e minuscole, testo dei collegamenti compreso. `glossarioLib.ts:79-81` controlla le etichette `{…}` degli `@UUID[…]{…}`, ma non i bersagli: un rimando a una voce inglese non scatta.
- Falsi positivi: nessuno oggi. Il delegato ha visto il test rosso con 22 voci e poi verde, e la scansione legge solo i testi italiani: i campi `en` delle descrizioni non entrano. In futuro potrebbe scattare solo su un nome inglese lasciato apposta in un testo italiano. Per quel caso c'è già la whitelist.
- La regola non copre i `.ts` con testo italiano fuori da `it.ts` (`deityTranslations.ts`, `classFeatureDescriptionsIt`…). Oggi lì non c'è nessun «Eldest» in italiano, ma una ricaduta non verrebbe vista. È un limite di tutte le regole del glossario, non di questa.

## 5. «Eldest» rimasti nei valori italiani
Zero.
- Nei testi delle creature (descrizioni e lotti dei testi): 0 nei campi `"it"`.
- Nel resto di `src`, esclusi `src/data/pf2e` e i file generati, «Eldest» compare solo in:
  - chiavi e dati inglesi (`deitiesData.json`);
  - la chiave di `deityTranslations.ts`;
  - il test;
  - la regola della guardia.
- Glossario: la riga 195 dice ora «Eldest = **Anziani** (un Anziano; decisione utente 2026-12-07)», al posto di «resta **Eldest**».

## Nota per l'unione (corretta dopo la revisione #595)
I Bastoni Fatati in `equipment-combat.it.json` sono **tre**, non due:
- questa PR cambia le righe 810 e 935 in «un Anziano»;
- la riga 593 (`edAiZ7A9ojZpP7Xe`) resta «un Primevo», coperta dalla vecchia eccezione della guardia;
- la #595 porta la 593 a «un Eldest».

Dopo l'unione la 593 va scritta «il simbolo di un Anziano», altrimenti la guardia `eldest-anziani` va in rosso. Forma finale delle righe 43-44 di `seguiti3ItalianResidue.test.ts`: vedi `revisione-595.md`.

## Da ricontrollare nel browser
1. Sfoglia → Divinità in italiano, a 1440 e a 375: il filtro del gruppo dice «Anziani»; Ng, Magdh e il Re delle Lanterne sono in quel gruppo.
2. Talento del patto con Ng: «Ng l'Incappucciato, l'Anziano noto come il Signore dei Crocevia».
3. GM → Bestiario, descrizioni: Norna («l'Anziana trina»), Avatar del Re delle Lanterne, Nyrissa, Ozthoom.
4. Oggetti: Bastone Fatato (tre voci) e Rovo: «un Anziano», «dagli Anziani».
5. Regina delle Naiadi Sfregiata, capacità Vergogna: l'elenco tra parentesi (B1).

## Non verificato
Test e guardie non rilanciati da me. Il delegato non ha ancora lanciato `test:guardie` né gli orfani delle creature.
