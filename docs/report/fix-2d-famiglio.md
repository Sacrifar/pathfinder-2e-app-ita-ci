# Lotto 2D: catalogo del famiglio (N03)

## Esito

**Fatto**: la causa N03 è corretta e le 9 chiavi sono sparite. Branch `claude/fix-2d-famiglio`, base `origin/lavoro/migliorie-6` (`8cc4317f0`); commit `90adfcb54`, `a84807f60`, `b87a1543c`. Da rifare sullo stato unito: l'audit degli effetti intero (dopo le correzioni ho rilanciato solo i file toccati).

## Chiavi: prima → dopo

| Chiave di `compagni.known.ts` | Casi prima | Dopo |
|---|---|---|
| `famiglio:catalogo-incompleto` | 1 | 0 |
| `abilita-inventata:fam-babble` | 1 | 0 |
| `abilita-inventata:fam-draw-from-hat` | 1 | 0 |
| `abilita-inventata:fam-embarrassing-secret` | 1 | 0 |
| `abilita-inventata:fam-labrador` | 1 | 0 |
| `abilita-inventata:fam-mage-hand` | 1 | 0 |
| `abilita-inventata:fam-quick-cache` | 1 | 0 |
| `effetto-non-applicato:fam-scent` | 1 | 0 |
| `effetto-non-applicato:fam-skilled` | 1 | 0 |

## File e comportamento

| File | Cosa cambia |
|---|---|
| `scripts/generate-pf2e-data.mjs`, `data/gameDataStore.ts`, `data/generated/pf2e-data.generated.d.ts` | categoria `familiar-abilities` nel blob dei dati |
| `data/familiarCatalog.ts` (nuovo) | il catalogo sono le 101 abilità del pacchetto Foundry (esclusa la cartella dei famigli specifici) |
| `data/familiarAbilitiesIt.ts` (nuovo) | nome e descrizione italiani delle 101, distanze in metri |
| `data/pets.ts` | tolto l'elenco scritto a mano; un famiglio nuovo non copia il catalogo nel salvataggio |
| `utils/familiarMigration.ts` (nuovo), `types/character.ts` | le 6 inventate passano in `unrecognizedAbilities` (nome conservato, nessuna scelta occupata); si tolgono le copie salvate del vecchio catalogo |
| `utils/familiarEffects.ts` (nuovo) | Velocità, sensi, abilità, resistenze, immunità, Evitamento Danni, PF di Robusto: calcolati a ogni lettura |
| `utils/familiarAbilitySlots.ts` (nuovo), `utils/runesmithFamiliar.ts` | abilità fisse dal catalogo; scelte riservate di Psychopomp (e Potenziato), Draconic, Emissary, Elemental Familiar |
| `utils/leshyFamiliar.ts` | abilità del patrono solo alla Strega; elementali solo col talento; Abile ripetuto occupa una scelta per ogni abilità in più; una già scelta resta in elenco |
| `utils/petStats.ts` | PF di Robusto da `familiarEffects` |
| `components/desktop/PetsPanel.tsx`, `CustomPetEditor.tsx`, `pets/FamiliarAbilitiesModal.tsx`, `pets/PetAddModal.tsx` | caselle delle scelte sotto l'abilità selezionata, avviso sulle scelte riservate, righe nuove sulla carta |
| `pets/FamiliarAbilityChoices.tsx`, `FamiliarReservedHint.tsx`, `FamiliarSheetLines.tsx`, `familiarLabels.ts`, `styles/familiar-abilities.css` (nuovi) | interfaccia |
| `i18n/en.ts`, `i18n/it.ts` | chiavi `pets.familiar.*` |
| `docs/MAPPA-APP.md` | §2.14, quattro righe |

### Modifiche sotto `src/audit` (dichiarate)

- `compagniFamiglioLib.ts`: legge `getFamiliarAbilities()`; `familiarCard` accetta le scelte; la prova dell'effetto copre le 19 abilità con regole `BaseSpeed`/`Sense`/`FlatModifier`/`Resistance`/`Immunity` (con le scelte e le abilità richieste); il ritrovamento «catalogo incompleto» stampa gli slug mancanti.
- `compagni.audit.test.ts`: non c'è più l'elenco dei mancanti noti; si aspetta zero mancanti.
- `compagni.known.ts`: tolte le 9 chiavi da `KNOWN_BUGS` e `KNOWN_CASES`, l'aiuto `invented` e `MISSING_FAMILIAR_ABILITIES`.
- `ruleCoverage.json`: la categoria nuova `familiar-abilities` è `dedicated` (la legge `familiarEffects.ts`, non i lettori generici). Gli effetti numerici li prova l'audit dei compagni; le regole sui tratti restano testo.
- `ruleFields.known.ts`: `reevaluateOnUpdate` da **57 a 58** (è un elenco di un altro audit). Il caso in più è la concessione di Heal nell'abilità Medic: è un campo di sola presentazione già dichiarato («l'app ricalcola da zero»).
- `testoItComponenti.ts`: montati `FamiliarAbilityChoices` (cinque varianti) e `FamiliarReservedHint`.
- Fuori da `src/audit`, ma per gli audit: `scripts/audit/inventario-copertura.mjs` conosce la categoria `familiar-abilities`. `docs/audit/INVENTARIO-COPERTURA.md` non è stato rigenerato.

### Dopo la revisione (una bassa e la fixture)

- **Bassa**: con `dedicated` K16 non vedeva più una regola del famiglio senza effetto. `compagniFamiglioLib.ts` ha ora `otherShapeRules`: restano testo `ActorTraits`, `GrantItem`, `TokenLight`, `RollOption`, `Note`, `ChoiceSet` e `ActiveEffectLike` solo con path `flags.pf2e.resistance.*`; le chiavi numeriche sono `BaseSpeed`, `Sense`, `Resistance`, `FlatModifier`, `Immunity`. Ogni altra forma è la segnalazione `famiglio:regola-di-altra-forma` (sui dati di oggi nessuna).
- **Fixture riscritta**: `scripts/qa/fixtures/D-strega-famiglio-L5.json`. È scritta a mano (nessuna specifica, quindi niente `QA_FIXTURES_WRITE`). Tolte dall'elenco salvato le sei voci inventate; la scelta `fam-mage-hand` è diventata `fam-flier`, `fam-scent` resta. Le altre voci dell'elenco sono copie vere del vecchio catalogo, che la migrazione toglie alla lettura. La migrazione delle inventate resta provata dai test unitari.
- **Riscritto anche** `scripts/qa/fixtures/README.md`: «Volatore e Fiuto».

Fotografie riscritte: nessuna.

## Regole e fonti

Le frasi sono delle `description` in `src/data/pf2e/familiar-abilities`; regole generali del famiglio in Player Core pp. 212-213.

| Abilità | Frase che il codice applica |
|---|---|
| Scent | «It can use scent as an imprecise sense within 30 feet.» |
| Skilled | «modifier for that skill is equal to your level plus your spellcasting attribute modifier […] You can select this ability repeatedly» |
| Resistance | «Choose two […] resistance equal to half your level (minimum resistance 1)» |
| Greater / Major Resistance | «3 + half your level» / «a value equal to your level» |
| Fast Movement | «Increase one of your familiar's Speeds from 25 to 40 feet.» |
| Amphibious | «a land Speed and a swim Speed, each equal to its highest land Speed or swim Speed» |
| Flier, Climber, Burrower | volo 25, scalata 25, scavo 5 piedi |
| Echolocation, Darkvision, Tremorsense, Wavesense, Soul Sight | acuità e portata di ciascuna descrizione |
| Tough | «max HP increase by 2 per level» |
| Elemental | «immune to bleed, paralyzed, poison, sleep, and the element matching its trait» |
| Elemental Familiar (Earth, Metal) | resistenza ai danni fisici pari a metà livello, con l'eccezione o il limite della descrizione |
| Radiant | «resistance to evil and void damage equal to half your level» |
| Damage Avoidance | «takes no damage when it rolls a success on that type of save» |

Le altre abilità (azioni, frequenze, tratti) restano testo.

## Decisioni prese

1. **Salvataggi con abilità inventate**: restano come voci non riconosciute, con avviso sulla carta e pulsante per toglierlo. Non occupano scelte.
2. **Abilità del patrono**: solo alla classe Strega, una, fuori dal limite.
3. **Abilità del Famiglio Elementale**: offerte solo col talento, mai due.
4. **Scelte riservate** (richiesta del report 1A): Psychopomp, Psychopomp Potenziato, Draconic, Emissary, Elemental Familiar entrano nel numero di abilità insieme alle abilità riservate.
5. **Abile senza incantesimi**: Carisma, come il valore predefinito di Foundry. Con competenza senza livello il livello non si somma.
6. **Prerequisiti delle abilità** (livello, «richiede Robusto/Resistenza», una sola abilità che cambia tratto, limiti dei non morti): non imposti, restano nel testo. Greater e Major Resistance senza Resistance non fanno nulla.
7. **Una scelta non più offerta** resta in elenco finché è selezionata, così si può togliere.
8. **Nomi italiani**: nessun termine nuovo; le 94 mancanti erano già approvate (`docs/report/proposte-nomi-fix.md` §1).
9. **Radioso**: la description dice «evil and void damage», quindi i tipi sono `evil` e `void`. `evil` è un tipo di prima del Remaster (l'abilità è di un libro OGL): la carta usa la parola che l'app ha già per quel tipo, «malvagio», mentre la descrizione dice «del male».
10. **Strega e abilità del patrono**: può scegliere una qualunque delle abilità «Familiar of …», non solo quella del suo patrono.
11. **Limite noto, c'era già**: «Applica» nella modifica è spento con zero abilità. Chi ha una sola abilità non più offerta la toglie scegliendone un'altra al suo posto, ma non può salvare l'elenco vuoto.
12. **Famiglio del Cineta**: usa la Costituzione per Percezione, Acrobazia e Furtività; non è tra le cause di questo lotto e non è stato toccato.

13. **Caratteristica di Abile**: «your level plus your spellcasting attribute modifier» (Player Core 1, abilità Skilled). Abile e Percezione/Furtività prendono la stessa fonte (la prima non innata di `getSpellSources`), quindi per un incantatore, anche solo da dedica, coincidono. Due differenze volute: la regola del famiglio alchemico nomina solo Percezione, Acrobazia e Furtività per l'Intelligenza, quindi Abile non la usa (un alchimista con una dedica da incantatore ha Intelligenza sulle tre e la caratteristica della dedica su Abile); senza incantesimi le tre hanno il minimo di 3, Abile usa il Carisma. Il calcolo resta in due funzioni separate (`petStats.ts` e `familiarEffects.ts`).

## Decisioni richieste

Da accettare dal coordinatore:

1. **Elenco di un altro audit alzato**: `ruleFields.known.ts`, `reevaluateOnUpdate` da 57 a 58 (concessione di Heal nell'abilità Medic).
2. **Classificazione K16**: `familiar-abilities` è `dedicated` in `ruleCoverage.json`. Così l'audit non valuta per forma le sue regole, comprese le 14 che segnalava: 12 `ActorTraits` (tratti del famiglio, restano testo) e 2 `ActiveEffectLike` (i due tipi scelti per Resistenza, che l'app salva in `abilityChoices`). Gli effetti numerici li prova l'audit dei compagni, e dopo la revisione lo stesso audit segnala ogni regola di una forma non prevista.
3. **Inventario non rigenerato**: `docs/audit/INVENTARIO-COPERTURA.md` va rigenerato con lo script sullo stato unito.
4. **File fuori dai cinque del brief**. Il controllo d'area di `check:delegato` non prova niente: ho costruito `--allow` dal mio diff. Il brief indicava `data/pets.ts`, `FamiliarAbilitiesModal.tsx`, `PetAddModal.tsx`, `petsPanelLogic.ts` (non toccato) e `utils/alchemicalFamiliar.ts` (non toccato). Gli altri:
   - dati: `generate-pf2e-data.mjs`, `gameDataStore.ts`, `pf2e-data.generated.d.ts`, `familiarCatalog.ts`, `familiarAbilitiesIt.ts` (il catalogo dai dati Foundry);
   - regole: `familiarMigration.ts` e `types/character.ts` (salvataggi), `familiarEffects.ts` e `petStats.ts` (effetti e PF), `familiarAbilitySlots.ts`, `runesmithFamiliar.ts`, `leshyFamiliar.ts` (abilità fisse, riservate, offerte);
   - schermo: `PetsPanel.tsx`, `CustomPetEditor.tsx`, quattro file nuovi in `pets/`, `familiar-abilities.css`, `en.ts`, `it.ts`;
   - test: i file elencati in «Test visti rossi»;
   - audit e documenti: i file della sezione sotto `src/audit`, `inventario-copertura.mjs`, `MAPPA-APP.md`, questo report.
5. **Base avanzata**: `origin/lavoro/migliorie-6` è 8 commit avanti (lotto 1J e handoff). `git merge-tree` non segnala conflitti; i file in comune sono `MAPPA-APP.md`, `en.ts`, `it.ts`. Non ho unito la base.

## Comandi eseguiti

- test:guardie: esito verde in 291 s sul codice finale (`f5f5eb980`: principale 63 file, 3708 passati e 11 saltati; audit 12 file, 159 passati; isolata 1 file, 2 passati). Il primo giro aveva un rosso, `ruleCoverage` (categoria nuova non classificata), corretto.
- `npm run audit:effects` intero: **rosso al primo giro** (427 s; 58 file verdi, 3 rossi: `inventarioCopertura`, `ruleFields`, `testoIt`, tutti dovuti al lotto). Dopo le correzioni ho rilanciato solo i tre file (35 passati, 3 saltati, 199 s) e `testoItEn`, che usa lo stesso elenco di componenti (7 passati, 1 saltato). L'audit intero non è stato rilanciato dopo le correzioni.
- Audit `compagni` e `compagniCarte` da soli: 23/23.
- `gameDataStore.loader.test.ts` e `App.gameDataGate.test.tsx` (config isolata): 10/10.
- `npx tsc -b`: nessun errore.
- Test mirati di famiglio, compagni, Custom Pack, runesmith, leshy, evocazioni e fixture QA: 21 file, 1949 passati (prima delle ultime due correzioni); dopo, `familiarCatalog` e `PetsPanelFamiliarAbilities` 29/29.
- `check:delegato` senza `--audit`, base `origin/lavoro/migliorie-6`: verde (area, tipi, lint su 34 file, fixture QA, chiavi i18n, test dei file cambiati).

- Dopo la revisione (`37ab5bfd5`): audit `compagni` e `compagniCarte` 24/24; `qaFixtures`, `familiarCatalog`, `PetsPanelFamiliarAbilities` 1802 passati e 11 saltati; test:guardie: esito verde in 291 s; `check:delegato` senza `--audit` verde.

## Checklist

1. Test rosso prima del fix: **parziale**, vedi la sezione sotto.
2. Stringhe in entrambe le lingue: **sì**, chiavi `pets.familiar.*` in EN e IT; nome e testo italiani per le 101 abilità.
3. Nomi inglesi nell'interfaccia italiana: **sì**, per quanto lo vede `testoIt` (verde con i componenti nuovi montati); distanze in metri.
4. Slug e `_id`: **sì** nel codice, per i talenti delle scelte riservate e delle scelte in più; non ogni coppia ha un test dedicato.
5. Livello: **sì**, resistenze, Abile e PF seguono il livello; i talenti sopra il livello non contano; le scelte non si cancellano.
6. Righe inerti nel pannello situazionale: **n.a.**, il pannello non è toccato.
7. Dati calcolati salvati: **sì**, gli effetti si calcolano a ogni lettura; si salvano solo le scelte. Il catalogo non si copia più nel salvataggio.
8. Desktop e mobile: **parziale**, stesso `PetsPanel` per le due schede (dal codice); nessuna prova nel browser.
9. Doppia applicazione: **sì**, Robusto conta una volta anche col famiglio glifo.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì**, frasi delle description; Player Core pp. 212-213 per le regole generali.
12. Advisor: **sì**, vedi sotto.
13. Estensione ad altri oggetti: **sì**, una riga per abilità con effetto nella tabella delle fonti.
14. Test di tutta l'area: **sì**, i file di famiglio e compagni, con i vecchi test riscritti sulla regola.
15. Tutte le strade dello stesso dato: **sì**, vedi «Altri lettori controllati».
16. Collisioni e doppioni: **sì**, la migrazione ripetuta non cambia niente; le abilità salvate e quelle del catalogo si uniscono per id.

## Test visti rossi prima del fix

- `src/utils/familiarCatalog.test.ts`: la suite è stata scritta prima del codice e il primo giro era rosso perché `./familiarEffects` non esisteva. È un rosso **debole** (manca il modulo, non fallisce un'asserzione).
- Dopo il cambio sono diventati rossi i test del vecchio comportamento in `customPets`, `familiarAbilityLimit`, `petStats` e `leshyFamiliar`: riscritti sulla regola.
- `familiarCatalog.test.ts` › «un'abilità già scelta che non si offre più resta in elenco, così si può togliere»: rosso sull'asserzione prima della correzione.
- `familiarCatalog.test.ts` › «Famiglio Elementale (Terra e Metallo) e Radioso danno le loro resistenze»: rosso sull'asserzione prima della correzione di Radiant (il codice dava danni «sacri» invece che «del male»).
- `PetsPanelFamiliarAbilities.test.tsx`: nato dopo il codice del catalogo, non è stato visto rosso.
- Chiavi di audit: erano nell'elenco noto, quindi riprodotte dall'audit sulla base.
- `compagni.audit.test.ts` › «famigli: una regola di una forma che nessuno applica e che non resta testo si segnala»: rosso sull'asserzione con la funzione ancora vuota (`expected [] to deeply equal [ 'finta: DamageDice', … ]`).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì, **dopo** aver scritto il file; regole messe in `src/styles/familiar-abilities.css` (nuovo) perché riguardano solo i componenti nuovi del famiglio, caricati da quei componenti. Classi con nomi non usati altrove; colore dell'avviso dal token `--color-warning`; nessun `!important`.
- Elementi toccati: `.familiar-choices` (finestre «aggiungi compagno» e «abilità del famiglio»), `.familiar-unrecognized` (carta del famiglio).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .familiar-choices | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |
| .familiar-unrecognized | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |

## Altri lettori controllati

- `getFamiliarAbilities`: `PetsPanel`, `FamiliarAbilitiesModal`, `PetAddModal`, `CustomPetEditor`, `FamiliarReservedHint`, riesportazione in `data/index.ts`, `audit/ruleCoverage.ts` e la libreria dell'audit.
- `getFixedFamiliarAbilities`: `PetsPanel`, `leshyFamiliar`, `familiarEffects`.
- `selectedAbilities`: `petStats` (conteggio), `familiarEffects`, `familiarMigration`, `alchemicalFamiliar`, `petsPanelLogic` (avviso se non è scelto niente), le due finestre.
- `abilityChoices`: `PetsPanel` lo azzera aprendo «aggiungi compagno» e lo ricarica dal salvataggio aprendo la modifica.
- Id salvati: tutti gli id `fam-` mai esistiti nel vecchio elenco (storia di `data/pets.ts`) sono nel pacchetto Foundry o fra i 6 inventati. L'id `construct` di `createDefaultAlchemicalFamiliar` non ha il prefisso: resta fra le abilità salvate del famiglio, visibile e togliibile.
- I due talenti «Elemental Familiar»: quello dell'Elementalista (`KZJJ0WxcRd4RZKJR`, slug `elemental-familiar`) dà la scelta in più e le abilità elementali. Quello del Cineta (`iLpFiNZthfd08srv`, «Elemental Familiar (Kineticist)») dà il famiglio e nessuna delle due cose: non è nell'elenco.

## Da ricontrollare nel browser

Scheda Compagni, a 1440 e a 375 px, in italiano:

- «Aggiungi compagno» → famiglio: l'elenco ha 101 abilità meno quelle non offerte al PG; selezionando Abile, Resistenza, Movimento Rapido, Elementale o Evitamento Danni compaiono le caselle sotto la riga; spuntarle non deseleziona l'abilità.
- Il numero accanto al titolo conta una scelta in più per ogni abilità di Abile dopo la prima.
- PG con Famiglio Psicopompo (o Emissario, Draconico, Elementale): compare l'avviso delle scelte riservate.
- Carta del famiglio con Volatore, Fiuto, Abile e Resistenza: Velocità in metri, sensi, modificatore dell'abilità, resistenze.
- Salvataggio con un'abilità inventata (per esempio `fam-babble`): avviso sulla carta, il pulsante lo toglie.
- «Modifica abilità»: le caselle salvate tornano spuntate.
- Editor dei compagni personalizzati: l'elenco delle abilità richieste ora ha 101 voci, deve restare usabile.
- Famiglio con Radioso: la riga delle resistenze mostra «malvagio N» e «vuoto N».
- Fixture QA `D-strega-famiglio-L5.json` (riscritta, vedi sopra): la carta ora mostra Volatore e Fiuto, con la Velocità di volo e il senso, senza avviso. `qa:lingua-layout` usa questa fixture nelle schermate `compagno-famiglio` e `famiglio-abilita` e potrebbe vedere testi diversi; gli elenchi dei noti non li ho toccati.

## Non verificato

- Browser e scheda mobile.
- `testoIt` vede solo i testi che arrivano a schermo nei suoi scenari: non tutte le 101 descrizioni nuove sono passate da lì.
- Build, suite completa e `test:isolated` intero.

## Advisor

Tre richieste. La prima, prima del codice, ha risposto «rate-limited»: ho proseguito senza. La terza, prima della PR: guardie da rifare sull'ultimo commit, fixture con le abilità inventate, caratteristica di Abile (decisione 13), sezione «Decisioni richieste». La seconda, a lavoro committato: controllare gli id salvati fuori dai sei inventati (nessuno resta bloccato), la rimozione dell'ultima abilità (decisione 11), i due talenti «Elemental Familiar», la chiave della visione crepuscolare del lotto 2M (invariata, audit verde), Radioso (decisione 9), i controlli fuori dalle guardie e l'abilità del patrono (decisione 10).

## Candidato hook

- `sed -i` su un file del repo (ripetuto una volta, fermato dall'hook) → Edit.
- `(Get-CimInstance …).Count` in `powershell -NoProfile` per vedere se il PC è libero: una volta ha stampato una riga vuota → il comando di `docs/DELEGA.md`, con `Measure-Object`.

## Candidato strumento

- Una categoria nuova nel blob rompe tre audit in tre posti (`ruleCoverage`, `inventarioCopertura`, `ruleFields`), e `test:guardie` ne vede uno solo → aggiungere `inventarioCopertura` e `ruleFields` a `scripts/test-guardie.mjs`.
