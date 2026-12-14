# Seguiti 3 — sessione C (testi italiani residui)

Branch: `claude/seguiti3-c-5c52d2` (base `fix/seguiti-3` = main `add28ed6`). Test: `src/utils/seguiti3ItalianResidue.test.ts` (4 test, rossi prima del fix, verdi dopo).

## Esito per punto

### C1 — Oricalco, "primordiale", "un'unica": FATTO
- **Orichalcum nel select di Focus Anti-Meccanico**: il select (pannello situazionale) cerca `situational.pickOption.<valore>`; mancava la chiave e ripiegava sul valore con iniziale maiuscola. Aggiunte `situational.pickOption.orichalcum` = "Oricalco" e, dello stesso difetto, `situational.pickOption.adamantine` = "Adamantio" (in IT l'opzione "Adamantine" usciva in inglese; fuori dal brief ma stessa riga di codice). Chiavi in `en.ts` e `it.ts`.
- **"Tradizione: primeva" nell'eidolon**: 5 occorrenze in `FOUNDRY_SPEC_DESCRIPTIONS_IT` (`classSpecializationDescriptionsIt.ts`: eidolon Bestia, Elementale, Fatato, Pianta, Sciame) → "Tradizione: primordiale", come `traditions.primal` = "Primordiale" nel resto del modale.
- **"un unica riserva"** → "un'unica riserva" in `SummonerModal.tsx` (file non elencato nell'area del brief, ma è il file citato dal punto).

### C2 — "thrall" e "ft": "thrall" FATTO, "ft" NON modificato (decisione da confermare)
- **thrall**: trovati ~50 "thrall" visibili in prosa italiana: `feats.it.json` ~36 (talenti del Necromante), `spells.it.json` ~20 (incantesimi sepolcrali). Sostituiti con schiavo/schiavi, con articoli e preposizioni accordati ("uno schiavo", "lo schiavo", "dallo schiavo", "i tuoi schiavi"…). Due frasi usavano "servitore (thrall)" / "servitori": rese "schiavo/schiavi" (anche i "servitori" della stessa frase di Comandare la Schiera, per coerenza).
  Restano "Thrall" solo dentro i `@UUID[…]` (id inglesi dei link) e nelle chiavi inglesi dei JSON.
  `it.ts`, `actions.it.json`, `equipment*.it.json`, `necromancer.ts`: nessuna occorrenza visibile da correggere (gli `it.ts` con "thrall" erano nomi di chiave).
- **ft**: NON toccato. `docs/GLOSSARIO-IT.md` (regole generali) dice "Le unità restano in piedi: '30 ft' … ('ft' anche in italiano)". Nei contenuti IT ci sono ~6000 occorrenze di "ft" (feats ~1576, spells ~1688, equipment ~1687, equipment-combat ~424, actions ~197, classFeatureDescriptionsIt ~40, it.ts 45) e la UI Necromante/Cavaliere scrive "ft" nei modali. Convertire sarebbe una scelta di progetto in contrasto col glossario: serve decisione del coordinatore/utente. Incoerenza nota: `it.ts` ha ~27 testi con " m" (es. `necromancer.consumeThrallDesc`: "entro 9 m") contro i 45 con "ft"; non toccati.

### C3 — primal = "Primordiale" ovunque + "servitore" → "schiavo" (decisione utente 2026-11-13): FATTO
Commit separato. Sostituito primeva/primevo → primordiale, primeve/primevi → primordiali (maiuscole mantenute), solo nei testi IT. Totale 195 occorrenze:

| File | n |
|---|---|
| `src/data/i18n/feats.it.json` | 83 |
| `src/data/i18n/equipment.it.json` | 38 |
| `src/data/i18n/spells.it.json` | 23 |
| `src/data/classSpecializationDescriptionsIt.ts` | 10 (+5 della sezione C1) |
| `src/data/i18n/actions.it.json` | 8 |
| `src/data/i18n/equipment-combat.it.json` | 8 |
| `src/data/i18n/backgrounds.it.json` | 7 |
| `src/data/classFeatureDescriptionsIt/druid.ts` | 5 |
| `src/data/classFeatureDescriptionsIt/sorcerer.ts` | 3 |
| `ancestryDescriptionsIt.ts`, `_comuni.ts` | 2 + 2 |
| `_concesse.ts`, `exemplar.ts`, `runesmith.ts`, `classFeatureNamesIt.ts` (Ierofante Primordiale), `SorcererModal.tsx` (mappa tradizioni), `it.ts` (Evoluzione Primordiale) | 1 ciascuno |

Nomi a catalogo cambiati di conseguenza (chiavi inglesi intatte): Ruggito Primordiale, Gorgiera del Ruggito Primordiale, Polline/Simbolo Primordiale, Guardiano Primordiale, Proporzioni Primordiali, Evocazione Primordiale, Ierofante Primordiale, Egida/Evoluzione Primordiale.
**Lasciati (non legati alla tradizione)**: "Primeval" (altra parola): Vischio Primevo, Vischio Primevo (Superiore) e "vischio primevo superiore" nel testo, Stendardo dell'Ululato Primevo (equipment.it.json: 3 nomi + 2 nel testo); "simbolo di un Primevo" nel bastone fatato (equipment-combat.it.json 593: l'inglese dice "Eldest", un Primevo = un Antico fatato). Nei file di codice restano "Primeval Mistletoe" (spellGrantingItemsFixed, SpellsPanel): nomi inglesi.
Non toccati ma con "primev": `docs/` storici (report, HANDOFF, EFFECTS-AUDIT) e le fixture `src/utils/__fixtures__/char-kineticist-*.json` (dati di prova).
`docs/GLOSSARIO-IT.md` riga primal aggiornata (anche la regola per thrall = schiavo).

**servitore → schiavo**: 82 occorrenze in 21 descrizioni di `spells.it.json` il cui testo inglese contiene "thrall" (incl. "{Carica del Servitore}" → "{Carica dello Schiavo}", trait "(malattia, schiavo)"), con articoli accordati. Lasciati: `thrall-charger` (feats 8585, l'inglese dice "undead servants"), equipment-combat 768 ("servitori mortali" dei vampiri), e tutti i "servitore" di incantesimi senza thrall (minion/servant). Verifica fatta confrontando per id con i JSON inglesi.
Test: `seguiti3ItalianResidue.test.ts` esteso (nessun "primev*" nei file IT toccati tolti i casi ammessi; nessun "servitor*" nei 18 incantesimi thrall; "{Carica dello Schiavo}").
Da ricontrollare nel browser: selettore tradizione dello Stregone ("Primordiale"), dettaglio incantesimo Spiriti primordiali/Evocazione Primordiale, un talento del Necromante e un incantesimo sepolcrale (Conglomerato di Arti: "schiavo").

### Aggiunte a C3 dalla revisione e C4: FATTO
- Le righe spells.it.json ~2540, 3478, 3750, 3754, 3852 erano già tra le 82 sostituzioni "servitore → schiavo" (verificato: nessun "servitor*" residuo lì). `it.ts` `necromancer.thrallCharge` → "Carica dello Schiavo" (maiuscola come nel glossario e nel link).
- **C4, scuole della Perfezione** (`feats.it.json` righe 9086, 9380, 9613, 10037, 10295, 5 talenti): uniformati a Fiamma Vigile, Onde Indomite, Vento Dispiegato, Ferro Dipanato (dai nomi degli incantesimi). Varianti rimosse: Fiamma Che Non Batte Ciglio / Inesauribile / Inesausta / Senza Battito; Onde Infrangibili; Vento Che Si Dispiega / che si Dispiega; Ferro Che Non Si Piega / che non si Piega / Inflessibile / Incontorto. Lasciata "Casa del Ferro che Non si Piega" (riga 6234, un'altra scuola di spada: Unbending Iron). Test: nessuna variante vecchia e ogni elenco dice "per Fiamma Vigile, … Onde Indomite, … Vento Dispiegato, … Ferro Dipanato".

## Frasi della description implementate
Nessun cambio di regole: solo resa italiana. Le frasi originali ("Il thrall viene poi distrutto" ecc.) restano invariate nel significato.

## File cambiati
`src/i18n/it.ts`, `src/i18n/en.ts` (2 righe ciascuno), `src/components/desktop/SummonerModal.tsx` (1 stringa), `src/data/classSpecializationDescriptionsIt.ts` (5), `src/data/i18n/feats.it.json`, `src/data/i18n/spells.it.json`, `src/utils/seguiti3ItalianResidue.test.ts` (nuovo).

## Comandi
- `npx vitest run src/utils/seguiti3ItalianResidue.test.ts src/i18n/classModalsItalian.test.ts src/utils/pickOptionLabels.test.ts src/components/browse/fixQa3Labels.test.ts src/utils/archetypeLabels.test.ts`: 5 file, 40 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file TS toccati: pulito.
- `npm run check:delegato`: vedi sotto.

## Da ricontrollare nel browser (desktop 1440 e mobile 375)
- Scheda con Focus Anti-Meccanico (Maresciallo dello Scudo): pannello situazionale → "Scelte giornaliere": opzioni "Nessuno / Adamantio / Ferro freddo / Oricalco" (Oricalco solo dal livello 18).
- Modale Evocatore, tab Eidolon Bestia/Elementale/Fatato/Pianta/Sciame: "Tradizione: primordiale"; riquadro PF condivisi: "un'unica riserva".
- Dettaglio di un talento del Necromante (es. Sifone del Vuoto, Fondere i Resti) e di un incantesimo sepolcrale (es. Grido Mortale): "schiavo/schiavi" nel testo.

## Non verificato / note per il coordinatore
- Glossario vs. UI: `GLOSSARIO-IT.md` traduce primal = "primeva" e tutto il contenuto (talenti, incantesimi) dice "primeva", mentre la UI dice "Primordiale"; ho seguito il brief (solo i 5 eidolon). Resta da decidere quale sia il termine unico.
- Nelle descrizioni degli incantesimi dei sepolcrali il testo del link `{Carica del Servitore}` (spells.it.json ~3478) e diversi "servitore" in prosa non sono "schiavo" (nome ufficiale della app: "Carica dello Schiavo"): residuo non toccato (fuori dai punti).
- Nessun browser, nessuna suite completa.
