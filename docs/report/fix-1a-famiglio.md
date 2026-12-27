# Lotto 1A: famiglio e compagni (N01, N02, N06)

## Esito

**Fatto**: N01, N02 e N06 corretti, le 12 chiavi sparite. Branch `claude/fix-1a-famiglio`, base `origin/lavoro/migliorie-6` (`7ca5aa32e`); commit del codice `4754008dd` (N01), `eec3f5e48` e `ff0f8b7c7` (N02), `835f2e601` (N06), elenco noto in `927bac310`. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/360.

## Chiavi: prima → dopo

| Chiave di `compagni.known.ts` | Casi prima | Dopo |
|---|---|---|
| `famiglio:numero:ca` | 35 | 0 |
| `famiglio:numero:tempra` | 34 | 0 |
| `famiglio:numero:riflessi` | 34 | 0 |
| `famiglio:numero:volonta` | 34 | 0 |
| `famiglio:numero:percezione` | 36 | 0 |
| `famiglio:numero:furtivita` | 33 | 0 |
| `famiglio:limite:famiglio-potenziato` | 10 | 0 |
| `famiglio:limite:famiglio-incredibile` | 3 | 0 |
| `famiglio:limite:strega` | 6 | 0 |
| `famiglio:limite:strega-incredibile` | 3 | 0 |
| `compagno:talento-senza-effetto:reincarnated-companion` | 2 | 0 |
| `compagno:talento-senza-effetto:specialized-spirit-companion` | 2 | 0 |

## Regole e fonti

### N01, numeri del famiglio (`utils/petStats.ts`)

- **CA e tiri salvezza**, Player Core p. 259 («Pet», Modifiers and AC): sono quelli del padrone «before applying circumstance or status bonuses or penalties». Il famiglio usa le stesse funzioni della scheda (`getAC`, `calculateSavingThrow`) con la nuova opzione `beforeCircumstanceAndStatus` (`utils/modifierPool.ts`): restano fuori condizioni, buff di stato e di circostanza, scudo alzato, bonus delle posizioni. Armatura, rune, bonus di oggetto e senza tipo restano.
- **Percezione e Furtività**: 3 + livello (p. 259), o caratteristica degli incantesimi + livello se più alta (p. 212, «Modifiers and AC» del famiglio). La caratteristica è quella della prima fonte non innata di `getSpellSources` (classe, poi dedica; valgono anche gli incantesimi di focalizzazione, non gli innati). Il vecchio calcolo partiva dai numeri del padrone.
- **Famiglio alchemico** (description di Alchemical Familiar): usa l'Intelligenza per Percezione, Acrobazia e Furtività. Ho tenuto il minimo di 3 della regola generale.
- **Competenza senza livello** (mia scelta): 3 senza il livello. Il GM Core dice di togliere il livello da ogni statistica che include la competenza, ma non nomina i famigli.
- I vecchi calcoli locali di CA, TS, Percezione e abilità sono stati tolti (la CA aveva l'armatura sempre a 0).

### N02, numero di abilità (`utils/runesmithFamiliar.ts`)

La base è il valore più alto tra i talenti posseduti (2 se non ce n'è nessuno); poi si sommano le aggiunte. I talenti valgono per slug e `_id`, e solo fino al livello del PG. `familiarAbilityLimit.test.ts` confronta la tabella con le regole `familiarAbilities.value` di tutti i JSON dei talenti.

| Talento | Valore | Frase della description | Test |
|---|---|---|---|
| Glyph Familiar | base 1 | «one familiar or master ability per day instead of two» | `runesmithFamiliar.test.ts` |
| Enhanced Glyph Familiar | base 2 | «two familiar or master abilities each day instead of one» | `runesmithFamiliar.test.ts` |
| Undead Familiar | base 1 | «only one familiar ability per day … instead of two» | non morto |
| Enhanced Undead Familiar | base 3 | «three familiar or master abilities each day, instead of one» | non morto |
| Basic Witchcraft | base 3 | «three familiar abilities … instead of two» | allineamento ai dati |
| Enhanced Familiar | base 4 | «four familiar or master abilities each day, instead of two» | slug e `_id` |
| Adaptive Mask Familiar | base 4 | «four master and familiar abilities each day instead of two» | allineamento ai dati |
| Incredible Familiar | base 6 | «a base of six … instead of four» | slug e `_id` |
| Incredible Familiar (Familiar Master) | base 6 | «six familiar or master abilities each day» | slug |
| Reincarnated Companion | +2 | «If you have a familiar, it gains two additional familiar abilities» | slug e `_id` |
| Strega (privilegio) | +1, e +1 a 6°, 12°, 18° | l'abilità unica del patrono è sempre scelta; l'altra è giornaliera | livelli 1, 5, 6, 12, 18, 20 |
| Tesi Sintonia Famigliare (già c'era) | +1…+4 | invariata | `wizardThesisTools.test.ts` |

- **Dedizione da Strega**: non dà le abilità in più («the normal number of abilities for a familiar»).
- **Famiglio glifo con Famiglio Potenziato** (possibile solo combinando classi, il talento non ha il tratto del Runesmith): prima il numero restava 1, ora è 4, il valore più alto, come fanno le regole `upgrade` di Foundry.
- **Esclusi finché non si fa N03**, con un criterio solo (uno slot riservato a un'abilità che il catalogo non offre darebbe una scelta libera in più): Psychopomp Familiar, Enhanced Psychopomp Familiar, Draconic Familiar, Emissary Familiar, Elemental Familiar. Per questi l'app si comporta come prima. Chi fa N03 li deve aggiungere insieme alle abilità riservate.
- **Leshy Familiar Secrets**: già gestito come slot a parte (`canToggleAbility`).
- **Abilità unica del patrono della Strega**: l'app non la mostra (non fa parte di queste cause).

### N06, specializzazione del compagno animale (`utils/companionStage.ts`)

- **Reincarnated Companion**: «If you have an animal companion, it gains one specialization of your choice». Vale anche per il compagno megafauna e per quello addestrato.
- **Specialized Spirit Companion**: nuova specializzazione `spirit-blessed`, senza modificatori propri. Con il talento è sempre applicata (occupa uno slot, pulsante acceso e bloccato); essendo la prima specializzazione dà i benefici generali. Le scelte oltre la prima restano libere. Gli effetti del tocco spettrale sono solo descritti: al tavolo dipendono dal bersaglio.
- **Compagno ancora giovane**: l'app applica la specializzazione, con i benefici generali, a qualunque stadio, come faceva già per le altre. Per i prerequisiti non dovrebbe capitare: Compagno Spirituale Specializzato richiede Spirit Companion e Incredible Companion, Compagno Reincarnato un famiglio o un compagno agile o selvaggio. Nell'archetipo Rivethun l'unico talento sul compagno, oltre a questo, è Spirit Companion, che dà un compagno giovane: nessun talento di stadio manca.
- Con il compagno addestrato, `spirit-blessed` va in fondo all'elenco: «la prima specializzazione» che guida l'aumento in Intrattenere resta quella scelta dal giocatore.

## Test visti rossi prima del fix

- `familiarStats.test.ts`: 9 rossi su 10 prima di N01 (per esempio CA 18 invece di 25 al 7°). Il decimo, «condizioni, bonus di stato e di circostanza e scudo alzato…», era verde perché il vecchio codice non leggeva nulla della scheda: l'ho visto rosso spegnendo l'opzione dopo il fix (CA 28 invece di 25), poi ripristinata.
- `familiarAbilityLimit.test.ts`: tutti i casi rossi prima di N02 (il limite era sempre 2). Il caso «scelta riservata … non cambiano il numero» è nato dopo la revisione.
- `PetsPanelCompanionFeats.test.tsx`: 8 rossi su 9 prima di N06. La carta del famiglio era già verde perché N01 era corretto: i suoi numeri sono quelli dei test rossi di `familiarStats.test.ts`.

## Altri lettori controllati

- `calculateFamiliarStats`: solo `PetsPanel` e l'audit.
- `getFamiliarAbilityLimit`: `PetsPanel`, che lo passa a `PetAddModal` e `FamiliarAbilitiesModal`.
- `masterAbilitiesCount` (somma il bonus del Leshy): nessun componente lo mostra; invariato.
- `getAC` e `calculateSavingThrow`: l'opzione è facoltativa; senza, il calcolo è identico a prima.
- Specializzazioni: `CompanionView`, `calculateCompanionStats`, `handleSpecializationToggle`.
- Ho aggiunto la sezione 2.14 «Compagni, famiglio, eidolon» a `docs/MAPPA-APP.md`.

## Decisioni e segnalazioni

Nessuna decisione aperta.

1. **Nome italiano di «spirit-blessed»**: «Benedetto dagli Spiriti», resa esistente (`feats.it.json`, descrizione dello stesso talento); confermata dal coordinatore.
2. Segnalazione: la stessa descrizione chiama la runa «tocco fantasma»; il glossario ha deciso «Tocco Spettrale», che ho usato nella carta. Il testo del talento non l'ho cambiato.

## Non coperto

- **Sistema dei compagni di classe** (modali di Ranger, Druido, Campione, Comandante, `utils/animalCompanion.ts`): i due talenti di N06 valgono solo nella scheda Compagni. Unire i due sistemi è la causa N07, che aspetta una decisione.
- Carta del famiglio (Acrobazia, altre abilità, sensi, PF correnti): causa N04. Catalogo delle abilità: N03.
- **Segnalazione, fuori dalle cause del lotto**: la description di Spirit Companion (4°) ha una benedizione da sostenere per cui i Colpi del compagno infliggono danni spirituali; in `src/utils`, `src/components` e `src/data` non ho trovato lettori del suo slug o del suo `_id`. Da verificare in un lotto a parte.

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/utils/petStats.ts` | numeri del famiglio (N01) |
| `src/utils/modifierPool.ts` (nuovo) | toglie bonus e penalità di circostanza e di stato quando richiesto |
| `src/utils/sheetStats.ts`, `src/utils/pf2e-math.ts` | opzione facoltativa in `getAC` e `calculateSavingThrow` |
| `src/utils/runesmithFamiliar.ts` | numero di abilità del famiglio (N02) |
| `src/utils/companionStage.ts`, `src/data/pets.ts`, `src/types/character.ts`, `src/components/desktop/pets/CompanionView.tsx` | specializzazioni dei due talenti (N06) |
| `src/utils/familiarStats.test.ts`, `src/utils/familiarAbilityLimit.test.ts`, `src/components/desktop/PetsPanelCompanionFeats.test.tsx` (nuovi) | test |
| `src/audit/compagni.known.ts` (**sotto `src/audit`**) | tolte le 12 chiavi di N01, N02 e N06 da `KNOWN_BUGS` e `KNOWN_CASES`; nessun altro file di audit cambiato |
| `docs/MAPPA-APP.md` | sezione 2.14 |

Fotografie riscritte: nessuna. La fixture QA della strega col famiglio non è cambiata (`qaFixtures.test.ts` verde).

## Comandi eseguiti

- Audit `compagni` e `compagniCarte` sulla base, prima dei fix: verde (uscita 0).
- Gli stessi dopo i fix: verdi, 23/23. Il confronto sui casi è esatto: le 12 chiavi sono sparite, nessuna chiave nuova, i due conteggi di N07 restano 24 e 10.
- `npx tsc -b`: nessun errore.
- test:guardie: esito verde in 258 s (config principale 63 file, 3696 passati e 11 saltati; audit 12 file, 159 passati; isolata 1 file, 2 passati).
- `npm run audit:effects` intero, a PC libero: verde in 455 s (60 file, 684 passati, 5 saltati).
- `check:delegato` senza `--audit`: al primo giro rosso solo per le sezioni mancanti di questo report; rilanciato col report completo, verde (area, tipi, lint, fixture QA, i18n, test dei file cambiati).
- Test mirati: `familiarStats`, `familiarAbilityLimit`, `PetsPanelCompanionFeats`, `petStats`, `PetsPanelEdit`, `PetsPanelPrey`, `animalCompanion`, `unicornCompanion`, `customPets`, `runesmithFamiliar`, `wizardThesisTools`, `druidGaps`: verdi.

## Checklist

1. Test rosso prima del fix: **sì**, vedi la sezione sopra, con le due eccezioni dichiarate.
2. Stringhe in entrambe le lingue: **sì**, la specializzazione nuova ha nome e descrizione in inglese e in italiano; nessuna chiave nuova nei dizionari.
3. Nomi inglesi nell'interfaccia italiana: **sì**, il test della scheda in italiano trova «Benedetto dagli Spiriti» e «tocco spettrale».
4. Slug e `_id`: **sì** per i talenti di N02 e N06 e per il famiglio alchemico; gli slug delle tabelle sono confrontati con il loader. La Dedizione da Strega è provata solo con lo slug.
5. Livello: **sì**, sotto e sopra la soglia per entrambi i talenti di N06, per Famiglio Potenziato e Incredibile, per la Strega, per Compagno Reincarnato e per il famiglio alchemico. Le scelte salvate non si cancellano.
6. Righe inerti nel pannello situazionale: **n.a.**, il pannello non è toccato.
7. Dati calcolati salvati nell'inventario: **sì**, tutto si calcola a ogni lettura; `spirit-blessed` obbligata non va scritta per valere (resta nell'elenco salvato solo se il giocatore cambia un'altra specializzazione, e senza talento è ignorata).
8. Desktop e mobile: **parziale**. La scheda mobile monta lo stesso `PetsPanel` (`DesktopCharacterLayout.tsx`, `panels.pets`): verificato leggendo il codice, non con un test sul telefono né nel browser.
9. Doppia applicazione: **sì**, il Leshy resta nei suoi slot a parte; armatura e rune arrivano solo dalle funzioni della scheda.
10. Il report dice quello che fa il codice: **sì**, la tabella dei talenti coincide con `FAMILIAR_BASE_FEATS` e `FAMILIAR_EXTRA_FEATS`.
11. Regola dal manuale: **sì**, pagine e frasi nella sezione «Regole e fonti».
12. Advisor: **sì**, vedi sotto.
13. Estensione ad altri oggetti: **sì**, una riga per talento nella tabella di N02, con gli esclusi e il motivo.
14. Test di tutta l'area: **sì**, i file di test di famiglio e compagni elencati sopra.
15. Tutte le strade dello stesso dato: **parziale**. Il sistema dei compagni di classe resta com'era (N07).
16. Collisioni e doppioni: **sì**, due talenti uguali (Compagno Spirituale Specializzato preso due volte) danno due slot e una sola `spirit-blessed`.

## Da ricontrollare nel browser

A 1440 e a 375 px, scheda Compagni:

- PG con armatura e famiglio: CA e tiri salvezza uguali a quelli del PG senza effetti attivi; con Spaventato o scudo alzato quelli del famiglio non cambiano.
- Strega di 6° con famiglio: nella finestra delle abilità il limite è 4.
- PG con Compagno Spirituale Specializzato di 14° e un compagno animale: pulsante «Benedetto dagli Spiriti» acceso e non cliccabile; la descrizione compare tra le abilità; con un secondo talento si sceglie un'altra specializzazione.

## Non verificato

- Nessuna prova nel browser né sulla scheda mobile.
- Il famiglio di un PG con soli incantesimi innati e il famiglio non alchemico di un PG con più fonti di incantesimi (uso la prima) non hanno un test dedicato.
- Un PG che ha solo il talento Pet ma lancia incantesimi: l'app ha un solo tipo, «famiglio», quindi usa la caratteristica degli incantesimi anche per lui.
- Suite completa, `test:isolated` e build: non eseguiti.

## Advisor

Tre consultazioni finora. La prima, prima del codice: test con padrone Spaventato e scudo alzato, che l'audit non vede, e Compagno Reincarnato che dà anche due abilità al famiglio. La seconda, a fix committati: un criterio solo per gli slot riservati (avevo allontanato dalla regola i talenti dello psicopompo), `tsc -b` prima dell'audit e il test sulle condizioni da vedere rosso. La terza a lavoro committato: report da completare, prerequisiti dei due talenti di N06 da leggere, assenza dell'abilità del patrono da verificare, caso glifo più Famiglio Potenziato da dichiarare (tutto fatto).
