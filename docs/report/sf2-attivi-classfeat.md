# sf2-attivi-classfeat: classFeatEntries legge solo i talenti attivi

## Esito
Fatto. Branch `lavoro/sf2-attivi-classfeat` (base `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## File e comportamento
- `src/utils/classFeatEntries.ts`: `getClassFeatEntries` itera `getActiveFeats(character)` (da `featSlotUsage.ts`) invece di `character.feats`. Con Archetipo Gratuito spento le voci in slot `archetype` (e i figli concessi solo da loro) non compaiono nell'elenco e non entrano nel contatore (`getClassFeatIds`, quindi `get<Classe>FeatCount`). Restano invariati: filtro di livello della voce (con ripiego sul livello del talento), tratto di classe, `excludeSlotTypes`, `onlyClassSource`, dedupe. `character.feats` non viene toccato (builder: niente si cancella; riaccendendo la variante le voci tornano).
- `src/utils/classFeatEntries.test.ts`: nuovo test «slot archetipo»: FA spento → solo il talento di classe in slot class; FA acceso → compaiono entrambi; `feats` resta di 3 voci; voce concessa da un privilegio (`grantedBy: 'eldritch-trickster'`) resta attiva con FA spento. Il test usa Dedizione di Lottatore come terzo elemento (non ha il tratto rogue, quindi non cambia l'elenco).
- Nessun `*SimpleFeats.ts` né modale modificato: tutti passano da `getClassFeatEntries`/`getClassFeatIds`.

## Correttivo (reviewer, BASSA)
- Il test non copriva il figlio concesso da una voce archetipo (wrestler-dedication non ha il tratto rogue). Tolta la riga di Lottatore dal test «slot archetipo»; aggiunto test «figlio concesso solo da una voce archetipo»: tre talenti rogue presi dai dati, uno in slot class, il concedente in slot `archetype`, il figlio con `source: 'bonus'`, `slotType: 'archetype'`, `grantedBy` = slug del concedente (`onlyClassSource: false`). FA spento → solo il talento di classe; FA acceso → tutti e tre; concedente a sua volta concesso da un privilegio (`eldritch-trickster`) → concedente e figlio attivi.
- Mutazione a mano: in `featSlotUsage.ts` ho aggiunto `if (feat.grantedBy) return false;` (figlio sempre attivo): il test diventa ROSSO (`expected [ 'dNH8OHEvx3vI9NBQ', …(1) ] to deeply equal [ 'dNH8OHEvx3vI9NBQ' ]`); riga tolta, `featSlotUsage.ts` identico al branch (git status pulito su quel file).
- Con quale `source` il flusso reale salva le voci in slot archetype: `FeatBrowser.tsx:600-617` calcola `source` dalla categoria del talento scelto (`class` → 'class', `general` → 'general', `skill` → 'skill', `ancestry` → 'ancestry', altrimenti 'bonus'); `CharacterSheetPage.handleSelectFeat` passa `slotType: 'archetype'` ma non cambia il source. I talenti d'archetipo hanno categoria `class` (Dedizione e talenti d'archetipo) → source 'class', quindi `onlyClassSource: true` li vede. Eccezioni: un talento d'archetipo di categoria `general`/`skill` (es. talenti generali/di abilità offerti dall'archetipo) viene salvato con source 'general'/'skill' e verrebbe scartato da `onlyClassSource: true`, ma ha comunque il tratto di classe solo se lo ha il talento; i figli concessi (`featSelection.ts:118`) hanno source 'bonus', quindi i modali con `onlyClassSource: true` (tutti tranne il Comandante) non li elencano a prescindere dal filtro attivi. Filtro non modificato, come da istruzioni.

## Comandi eseguiti (con risultato)
- `git checkout -B lavoro/sf2-attivi-classfeat lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run` su classFeatEntries.test.ts, InventorModal.talentiRipetuti.dom.test.tsx, commanderSimpleFeats.test.ts: 3 file, 37 test verdi. (Gli altri `*SimpleFeats` e modali citati non hanno test dedicati; i test parametrici di Gunslinger/Inventor/Rogue/Summoner/Swashbuckler stanno in classFeatEntries.test.ts.)
- `npx tsc -b`, `npx eslint` sui due file: vedi riga di chiusura in fondo.

## Da ricontrollare nel browser
- Scheda di un Comandante (o Ladro/Evocatore/Spadaccino/Inventore/Pistolero) con un talento di classe in slot archetipo: con Archetipo Gratuito spento il modale non lo elenca e «Talenti <Classe>» scende; acceso torna. Larghezze 1440 e 375.

## Non verificato
- Il test nuovo non è stato fatto fallire a mano sul codice vecchio (ragionamento: senza il filtro l'elenco includerebbe `b`).
- Suite completa non lanciata (compito del coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento
- nessuna.
