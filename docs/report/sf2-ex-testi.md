# SF2 ex-testi: modale Esemplare, scheda Talenti e testi italiani (2 punti BASSI del QA SF2-2a)

Branch `lavoro/sf2-ex-testi` (da `lavoro/seguiti-finali-2`, punta 58e44a718). Coordinatore: Coord-A.

## Esito
P1 e P2 corretti, con test. Nessun cambio al modello dati né al ricalcolo.

## Stati limite considerati (prima del fix)
- Lingua EN/IT: la scheda Talenti mostrava lo slug formattato («Hurl At The Horizon») in entrambe le lingue; ora nome dai dati (`nameIt` in IT).
- Talento preso sopra il livello attuale: conta il livello della VOCE in `character.feats[]` (non quello del dato), come `getOwnedImbueFeats`; la voce non si cancella (invariante builder): scendendo a L9 Icona Aggiuntiva (preso al 10) sparisce dall'elenco, a L10 torna.
- Slug / `_id`: `getFeatById` li risolve entrambi; nessun doppione se il personaggio ha lo stesso talento con `featId` slug e `_id`.
- Talenti non dell'Esemplare (Fleet, Shield Block): filtro sul tratto `exemplar` del dato (Hurl at the Horizon: `exemplar, ikon`; Additional Ikon: `exemplar`); talento ignoto ai dati: escluso.
- Dedizione Esemplare su un'altra classe: il modale è solo dell'Esemplare (`isExemplar` = classe), quindi l'elenco resta vuoto (test).

## File e comportamento
- [exemplarSimpleFeats.ts](src/utils/exemplarSimpleFeats.ts): `getExemplarFeats(character, language = 'en')` riscritta: voci con tratto `exemplar`, livello della voce ≤ livello del PG, nome localizzato, senza doppioni (tolto l'elenco di slug morto e il `|| feat.featId` che accettava qualunque talento).
- [ExemplarModal.tsx](src/components/desktop/ExemplarModal.tsx): `getExemplarFeats(character, language)`; `featLabel(slug)` (talenti impressi negli ikon) usa il nome dai dati (prima slug formattato); testi IT: «Spark Transcendence» → «Scintilla della Trascendenza», «Shift Immanence» → «Spostare l'Immanenza» (anche nel titolo degli epiteti), refusi «icon»/«icona»/«Ikons»/«ikons» → «ikon» invariabile («Ikon selezionati», «Ikon attivo», «Nessun ikon selezionato», «Gli ikon sono oggetti… che ospitano…», «un effetto» al posto di «un'effetto»).
- [featPlanChoices.ts](src/utils/featPlanChoices.ts): lo slot `feat-N-ikon` di Scagliare verso l'Orizzonte / Stelle Gemelle (`optionsSource: 'exemplarIkons'`) ora usa `getName(ikon)` → «Arco Infallibile», «Lama Scintillante»… (prima i nomi inglesi, che il piano mostrava in IT).
- [GLOSSARIO-IT.md](docs/GLOSSARIO-IT.md): riga con le tre scelte di terminologia (invariate rispetto all'uso già nel codice: epiteti e actions.it.json).
- Test nuovi: [exemplarSimpleFeats.test.ts](src/utils/exemplarSimpleFeats.test.ts) (8: L9/L10 IT, EN, slug+`_id`, filtro, altra classe, builder, slot del piano) e [ExemplarModal.testiIt.dom.test.tsx](src/components/desktop/ExemplarModal.testiIt.dom.test.tsx) (5: schede Talenti, Scintilla, Panoramica, Ikon in IT e EN).

## Decisioni di terminologia (registrate, da riportare)
- «ikon» invariabile e maschile in IT («gli ikon»); «Icona Aggiuntiva» resta il nome del talento (feats.it.json).
- Spark Transcendence = «Scintilla della Trascendenza» (già negli epiteti; test esistente vieta altre forme); Shift Immanence = «Spostare l'Immanenza» (actions.it.json).

## Comandi
- `npx vitest run` su `exemplarSimpleFeats.test.ts`, `ExemplarModal*`, `src/utils/exemplar*`, `planChoices.test.ts`, `__reference__/exemplarExtras.test.ts`: 11 file, 171 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 5 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto.

## Non verificato
- Nessuna prova nel browser (vedi sotto). Suite completa non lanciata (compito del coordinatore).
- Il tratto `exemplar` come criterio: per i talenti d'archetipo Esemplare (Dedizione ecc.) su un PG di classe Esemplare non ho verificato i tratti nei dati; il caso non è comune e il filtro è conservativo.

## Da ricontrollare nel browser
- Esemplare L9 in italiano, scheda Talenti: solo «Scagliare verso l'Orizzonte»; a L10 compare «Icona Aggiuntiva»; niente Fleet/Scudo.
- Scheda Scintilla in IT: pulsante «Scintilla della Trascendenza», etichetta «Spostare l'Immanenza»; riga «Talenti impressi negli ikon» con nome italiano.
- Piano (livello 2, Scagliare verso l'Orizzonte): lo slot dell'ikon elenca nomi italiani.

## Correttivo (revisione: 1 BASSA, scheda Scintilla in italiano)
Restavano nomi inglesi e tratti grezzi in [ExemplarModal.tsx](src/components/desktop/ExemplarModal.tsx):
- «Energized Spark dall'epiteto di dominio» → «Scintilla Energizzata dall'epiteto di dominio»; «Energized Spark attivo (danno spirito)» → «Scintilla Energizzata attiva (danno spirituale)» (nome da `featLabel`, cioè `nameIt` di feats.it.json).
- «Sanctified Soul: … sacro (holy) … Spirit Striking … "sanctified"» → «Anima Santificata: il personaggio ha il tratto sacro/empio; i Colpi con Colpo Spirituale (classFeatureNamesIt) e le abilità di Esemplare che infliggono danno spirituale sono «santificati» (sospeso: Scintilla Energizzata attiva)».
- Option dei due select: il tratto grezzo (fire, cold, void, wood…) passa da `traitText` = `localizeTrait(slug,'it',t)` in minuscolo («fuoco», «gelo», «vuoto», «legno»); in inglese resta lo slug (invariato).
- Termine nuovo: «santificato/i» per sanctified (nei dati non c'era) e «danno spirituale» (coerente con `damage.spirit`); annotati in GLOSSARIO-IT.md. «gelo» è la traduzione esistente di cold (non «freddo»).
- Test: 2 nuovi in [ExemplarModal.testiIt.dom.test.tsx](src/components/desktop/ExemplarModal.testiIt.dom.test.tsx) (Esemplare con epiteto di dominio + Energized Spark + Sanctified Soul: IT senza le stringhe inglesi e option italiane; EN invariato).
- Verifiche: 2 file ExemplarModal (11 test) + `src/utils/exemplar*` verdi; `tsc -b` 0 errori; eslint pulito; `check:delegato` VERDE.

## Correttivo 2 (dal QA 2a classi P1b/P2 e dalla revisione del lotto gemello Comandante)
1. **MEDIA, `.ikon-locked-reason` bianco su bianco** ([exemplar-modal.css](src/styles/exemplar-modal.css)). Causa doppia: la regola non aveva `color` (ereditava il bianco del modale) e la carta bloccata aveva `opacity: .55` sul contenitore, che avrebbe scolorito anche un colore scuro (~2,5:1). Ora: `color: #555` (lo stesso di `.class-description` e `.ikon-immanence`, quindi coerente con le note secondarie del modale); l'attenuazione passa dalla carta ai figli diversi dal motivo (`.ikon-card.ikon-locked > :not(.ikon-locked-reason) { opacity: .55 }`) e la carta bloccata prende `background: #f3f4f6` (grigio chiaro al posto del bianco attenuato). Contrasto calcolato (WCAG): #555 (L 0,091) su #f3f4f6 (L 0,904) = (0,904+0,05)/(0,091+0,05) = **6,8:1** (≥ 4,5:1); sulla carta bianca normale sarebbe 7,5:1. Invariati 1440 e 375: nessuna regola di layout, nessun override mobile (`grep ikon-card|ikon-locked` in `src/styles`: solo exemplar-modal.css).
2. **BASSA, titolo «Ikon attivo» sopra «scintilla non attiva»** ([ExemplarModal.tsx](src/components/desktop/ExemplarModal.tsx), scheda Scintilla). Il titolo `<h4>` ora non compare quando la scintilla salvata sta su un ikon non utilizzabile (L9 con 4° ikon); resta negli altri stati (ikon attivo, o «Nessun ikon selezionato»). Nota: nell'app il titolo si chiama «Ikon attivo» (il QA lo citava come «Icona Attiva»). Prova: test DOM nuovo in [ExemplarModal.dom.test.tsx](src/components/desktop/ExemplarModal.dom.test.tsx): L9 → nessun `h4` e il messaggio «scintilla non attiva a questo livello»; L10 con Icona Aggiuntiva → `h4` «Ikon attivo» e `.active-ikon-display`.
3. **MEDIA, doppioni in `getExemplarFeats`** ([exemplarSimpleFeats.ts](src/utils/exemplarSimpleFeats.ts)). Un talento Esemplare ripetibile esiste: `energized-spark` (Scintilla Energizzata, `maxTakable` null nel dato). Lo scarto per `feat.id` ne fondeva le prese a livelli diversi. Ora la chiave è `feat.id@livello della voce`: scarta solo la stessa voce salvata come slug e come `_id` allo stesso livello; le prese a livelli diversi restano (e quelle sopra il livello corrente continuano a non comparire). Prova: test nuovo in `exemplarSimpleFeats.test.ts` (L1 + L8 → due righe; slug + `_id` a L8 → una; L5 con prese a L1 e L8 → una).
- Verifiche: `npx vitest run` su `exemplarSimpleFeats.test.ts` + `ExemplarModal.dom.test.tsx` + `ExemplarModal.testiIt.dom.test.tsx` = 3 file, 21 test verdi. `tsc -b` 0 errori; eslint pulito sui 4 file; `npm run check:delegato -- --base lavoro/seguiti-finali-2` VERDE (area saltata: nessun `--allow`). Non verificato: nessuna prova nel browser, suite completa non lanciata.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `exemplar-modal.css` perché è il file del modale Esemplare (punto 1 della lista), accanto alle regole `.ikon-card.ikon-locked` già esistenti.
- Elementi toccati: `.ikon-card.ikon-locked`, `.ikon-locked-reason` (Panoramica del modale Esemplare, carta dell'ikon bloccato).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .ikon-card.ikon-locked | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| .ikon-locked-reason | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
- Nessuna proprietà di dimensione o spaziatura cambia (solo `color`, `background` e la posizione dell'`opacity`): le dimensioni a 1440 e 375 restano uguali per costruzione. Da vedere a schermo: leggibilità del motivo e aspetto attenuato (vedi sotto).

## Da ricontrollare nel browser (Correttivo 2)
- Esemplare L9 con 4° ikon bloccato, modale → Panoramica, a 1440 e a 375: nella carta dell'ikon bloccato il motivo «non utilizzabile a questo livello (4° ikon: serve Icona Aggiuntiva)» è scuro e leggibile; nome, badge e tipo restano attenuati; il bordo/sfondo della carta è grigio chiaro.
- Scheda Scintilla con scintilla sul 4° ikon a L9: nessun titolo «Ikon attivo» sopra il messaggio; a L10 il titolo c'è.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento (Correttivo 2): `opacity` su un contenitore che contiene testo secondario rende vano ogni `color` scuro del figlio → un test DOM/audit che calcoli il contrasto effettivo (colore + opacità composte) per le classi `*-reason`/`*-note` (già proposto dal QA per `.ikon-locked-reason`).
- Candidato strumento: audit che cerca nomi derivati dallo slug (`split('-')…toUpperCase`) nelle UI: schema già visto con `getCommanderFeats` (commanderSimpleFeats.ts:554, stessa logica «formattedName» e accetta qualunque talento); bug gemello CONFERMATO nel modale Comandante (`getCommanderFeats` elenca qualunque talento, con lo slug formattato in inglese): fuori ambito, da proporre.
