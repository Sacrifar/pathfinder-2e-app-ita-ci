# Impulsi del Cinetista, Lotto 2: `@item.origin.level`, voci di livello, Body of Air, Thermal Nimbus

## Esito
Fatto, tutti i punti (1, 2, 3 e l'aggiunta Body of Air). Branch del worktree, un commit (hash nel messaggio al coordinatore). Nessun CSS toccato. Il Lotto 3 (condivisione agli alleati) non è stato toccato.

## File e comportamento
- `src/utils/effectInstances.ts`: `substituteFormula` sostituisce anche `@item.origin.level` (regex `@item\.(?:origin\.)?level`) con il numero scelto. Per una voce `rankIsLevel` quel numero è il livello del creatore (clampato tra `level` minimo della voce e `maxRank` 20 da `effectItemLevel`).
- `src/data/effectLibrary.ts`: `rankable` riconosce anche `@item.origin.level`; nuova interfaccia `LibraryEntry` con `variant` opzionale (`name`, `idSuffix`, `description`, `duration`, `sources`): stesso item Foundry con identità propria (id = `<_id>:<idSuffix>`, così non collide con l'effetto originale).
- `src/utils/effectPickerRank.ts`: `initialEffectRank` per le voci `rankIsLevel` parte dal livello della scheda se il personaggio ha la giunzione d'aura dell'acqua **oppure possiede la fonte** (`getSuggestedEffects(character)` contiene la voce); altrimenti dal minimo offerto. Nessun ciclo di import nuovo (`importCycles.test.ts` verde).
- `src/data/effect-library.json`: 7 voci `category:'feat'`, `rankable`+`rankIsLevel`+`maxRank:20`: Fresh Produce (min 1), Ocean's Balm (1), Spike Skin (8), Kindle Inner Flames (8), Orchard's Endurance (14), Thermal Nimbus (4) e la variante **Body of Air** (min 14, da `spell-effect-vapor-form.json`, fonte: il talento Body of Air). Libreria 363 → 370 voci.
- `src/data/errataSystem.ts` (**fuori dall'elenco del brief: dichiarato**, il brief lo ammetteva per Thermal Nimbus):
  - `Thermal Nimbus`: il tipo `{item|origin.flags.pf2e.kineticist.thermalNimbus}` diventa un ChoiceSet esplicito freddo/fuoco (`flag: thermalNimbus`, `rollOption: thermal-nimbus`); i valori sono il livello (`rankIsLevel`). Il secondo ramo (giunzione di resistenza del fuoco + aura cinetica: `@actor.level + @item.level`) mantiene il predicato e ottiene in più `thermal-nimbus:fire`: la giunzione del fuoco non aggiunge nulla a un Nimbus freddo (nel Foundry il predicato non lo condizionava; il testo del talento dice «resistenza di giunzione cumulativa» solo per il tipo corrispondente).
  - `Body of Air`: `Resistance physical 8` → `8 + (@item.origin.level - 14)` («Level (+1) The resistance increases by 1»); `EFFECT_EXTRA_NOTES['Body of Air']` con la chiave `effects.note.bodyOfAirItemBonus`.
- `src/i18n/en.ts` / `it.ts` (fuori elenco, necessari): `effects.note.bodyOfAirItemBonus` («Perdi ogni bonus di oggetto alla CA: la scheda non lo toglie, sottrailo a mano»). «Bonus di oggetto» è il termine già usato dall'app (nessun termine nuovo).
- `src/audit/loader.fidelity.audit.test.ts` (fuori elenco, **dichiarato**): due voci in `KNOWN_GAPS` (non si è allargata la baseline): `Body of Air|unmapped-key|AdjustModifier` (sopprimere il bonus di oggetto alla CA) e `Orchard's Endurance|unmapped-key|RollTwice` (tira due volte sulle prove piatte di recupero dal danno persistente). Entrambe sono regole non lette dall'infrastruttura degli effetti, con motivo e seguito, come Desperate Swing.
- `src/utils/effectSuggestions.test.ts`: conteggio `feat` 68 → 75 (+7), con commento.
- `src/utils/impulseEffectsL2.test.ts` (nuovo, 21 test).

Frasi della `description` implementate:
- Body of Air: «This has the same effects on you as Vapor Form» + «Level (+1) The resistance increases by 1» (resistenza 8 a L14, +1 per livello oltre).
- Thermal Nimbus: «Choose cold or fire. You and allies in your kinetic aura gain resistance equal to your level to damage of that type».
- Orchard's Endurance: «You gain resistance to bludgeoning and piercing damage» (5, 7 dal 18°; effetto Foundry `ternary(gte(@item.origin.level,18),7,5)`); «you roll flat checks to recover from persistent damage twice» NON applicata (RollTwice), nel `KNOWN_GAPS` e nel testo dell'effetto.
- Kindle Inner Flames: «+1 status bonus to Reflex saves and Acrobatics checks» / «(12th) … +2». Passo gratuito e +2 danni da fuoco restano testo.
- Spike Skin: «resistance to all physical damage, except adamantine» (`exceptions: ['adamantine']`, già gestite da `recalcDefenses`).

## Prove (tutte nel test nuovo, verdi)
- `@item.origin.level`: Fresh Produce rango 7 → resistenza al vuoto 8 (rango 1 → 2, rango 20 → 20); Ocean's Balm L1/L7/L10 → fuoco 2/5/6; Spike Skin rango 8 → 4, 14 → 7 (eccezione adamantio presente); Spike Skin L10 col selettore di partenza → 5; Orchard's Endurance rango 14 → 5 contundente e perforante, rango 18 → 7, slashing 0; Kindle Inner Flames rango 11 → +1 Riflessi/Acrobatica, rango 12 → +2; `effectItemLevel`: rango 3 → 8 (minimo), 99 → 20; nessuna `@item` grezza nelle regole istanziate.
- Suggerimento: solo con il talento al livello giusto (Orchard's Endurance a L12 no, a L14 sì); selettore = livello scheda se si possiede il talento, altrimenti il minimo.
- Body of Air: Cinetista L14 con il talento → suggerito (`sourceType:'feat'`, `sourceNames:['Body of Air']`); attivo → resistenza fisica 8, volo 10, immunità alla precisione; disattivo → 0 / nessun volo; L17 → 11; L20 → 14; senza talento o a L13 → non suggerito; id univoco in libreria; rango minimo 14. L'incantesimo Vapor Form normale **non è in libreria** (nessuna voce da verificare; resta com'è).
- Thermal Nimbus: scelta fuoco L10 → fuoco 10 (freddo 0); freddo L10 → freddo 10; con giunzione `fire_gate_elemental_resistance` + aura cinetica accesa (`setSituationToggle(..., 'self:effect:kinetic-aura', true)`) e scelta fuoco → fuoco 20 (senza aura 10); senza giunzione 10; scelta freddo con giunzione del fuoco → freddo 10; suggerito con il talento, selettore parte dal livello scheda.
- Nomi IT: tutte le voci hanno un nome italiano.

## Comandi eseguiti
- `npm install`, `npm run generate:pf2e-data` (effects 363 → 370).
- `vitest run`: `impulseEffectsL2` 21/21; con `activeEffects`, `effectSuggestions`, `auraJunctionEffects`, `auraSelfEffects`, `impulseEffects`, `importCycles`, `effectPickerFilter`, `gmEffectApply`, `sessionGiftEffect`, `sourceNameLabel`, `actorTraits`, `allyBuffCatalogL7b/L7c`, `allyEffects`, `allyOffers`, `EffectLibraryUi`, `effectChoiceLabels`: 17 file verdi (dopo l'aggiornamento del conteggio 68 → 75).
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: pulito.
- `npm run audit:effects`: 16 file su 17 verdi al primo giro; il 17° (`loader.fidelity`, ratchet delle regole ignorate) segnalava le due regole nuove non lette → `KNOWN_GAPS`; rilanciato da solo con `vitest.audit.config.ts`: 15/15 verdi. Baseline non allargata (`loader.fidelity.baseline.json` invariato).
- `npm run check:delegato -- --base lavoro/k16-3b`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
- Foglio di un Cinetista L12 con Kindle Inner Flames: «Effetti» → libreria → la voce «Kindle Inner Flames» tra i suggeriti; il selettore «Livello» parte da 12 (non da 8); attivarla → Riflessi e Acrobatica +2 di stato.
- Cinetista con Spike Skin / Fresh Produce / Ocean's Balm: il selettore parte dal livello scheda; cambiarlo (ad es. 8 → 14) cambia la resistenza mostrata nel riepilogo.
- Cinetista L14+ con Body of Air: voce «Body of Air» suggerita, durata «5 minutes», testo con la nota sul bonus di oggetto alla CA; attivo → resistenza fisica 8 (11 a L17), volo 10 ft.
- Thermal Nimbus: il picker mostra la scelta (titolo «Scegli», opzioni Gelo/Fuoco) e il selettore «Livello»; scegliere Fuoco → resistenza al fuoco = livello.
- Alleato senza il talento che apre la stessa voce a mano: il selettore parte dal minimo (8 per Spike Skin), non dal proprio livello.

## Non verificato
- Nessun test nel browser (non richiesto dal brief).
- Body of Air non sopprime il bonus di oggetto alla CA (la nota lo dice); durata «fino alla fine del prossimo turno, sostenibile 5 minuti» è solo testo; il «Level (+1)» scatta per ogni livello del Cinetista oltre il 14 (come da brief).
- Condivisione agli alleati (Lotto 3), `Conductive Sphere` e Geologic Attunement non toccati.
- Non ho controllato come si presenta l'etichetta italiana della scelta «Thermal Nimbus» nel picker (titolo di fallback `effects.choose`); se serve un titolo proprio va aggiunto `effects.choiceLabel.thermalNimbus`.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna (l'hook B4 ha bloccato `eslint ... 2>&1`: già in LEZIONI-AGENTI riga 24; `vitest <audit file>` con la config normale esclude `src/audit/**`: si lancia con `--config vitest.audit.config.ts`).
- Candidato hook: `npx vitest run src/audit/<file>` → «No test files found»; rimedio `npx vitest --run --config vitest.audit.config.ts <file>`.
- Candidato strumento (correttivi): le formule Foundry degli effetti dei talenti-impulso vanno confrontate col «Level (+N)» del testo del talento; un test che, per ogni voce `rankIsLevel`, valuta la formula a due livelli e li confronta con una tabella scritta dal testo avrebbe visto subito l'errore di Spike Skin.
- Candidato strumento: ogni nuova voce di libreria con una regola non letta (AdjustModifier, RollTwice) fa scattare il ratchet `loader.fidelity` solo a fine lavoro (~3 min di `audit:effects`): un test rapido su `getEffectLibrary()` che elenca le regole di tipo non letto per le voci nuove darebbe l'esito subito.

## Correttivi dalla revisione `pf2e-reviewer` (su a56685f6e)

1. **ALTA, Spike Skin.** La formula Foundry `max(4,floor(@item.origin.level / 2))` contraddiceva il testo del talento («resistance 4 … Level (+2) The resistance and damage each increase by 2») e la formula del danno dello stesso talento (`floor((@actor.level -8)/2)*2+2`). Errata in `errataSystem.ts` (`spikeSkin`): resistenza fisica = `4 + 2 * floor((@item.origin.level - 8) / 2)` → L8 4, L9 4, L10 6, L14 10, L20 16. Test corretti in `impulseEffectsL2.test.ts`. Controllo delle altre voci contro il loro «Level (+N)»: Fresh Produce «+2 ogni 2 livelli» (L1 2, L3 4, L7 8, L20 20) giusta; Ocean's Balm «+1 ogni 2 livelli» (L1 2, L3 3, L7 5, L10 6) giusta; Kindle Inner Flames «(12th) +2» giusta; Orchard's Endurance «Level (+4): +2» (5 → 7 al 18°) giusta. Test a due livelli per voce presenti (aggiunto Fresh Produce/Ocean's Balm L1 contro L3).
2. **MEDIA, livello fissato all'attivazione.** `effectInstances.ts`: nuova `effectLevelOnSheet(def, effect, character)` e `instantiateEffect(effect, character?)`. Per un'istanza `rankIsLevel` che il personaggio crea con la propria fonte e che non è `fromAlly`, il valore segue il livello CORRENTE della scheda al ricalcolo; se la scheda scende sotto il livello minimo (il maggiore tra il livello della voce e quello del talento posseduto) l'effetto resta in lista ma `rules` è vuoto, e quando il livello risale riprende. Le istanze scelte a mano da chi non possiede la fonte e quelle ricevute da alleati tengono il rango scelto/offerto. **Vale anche per Aura Junction (Water)**: «proprio» = ha la giunzione d'aura dell'acqua scelta (letta da `kineticistJunctions` senza filtro di livello: `classFeatureChoices` raggiunge `activeRules` e creava un ciclo di import; `importCycles` verde); minimo = livello della soglia (5). File toccati fuori dall'elenco del brief (dichiarati): `src/utils/activeRules.ts` (passa `character` a `instantiateEffect`) e `src/components/desktop/ActiveConditions.tsx` (il badge «Livello N» mostra il livello usato sulla scheda). Prove: Thermal Nimbus attivato a L10 → scheda L12 → 12; L3 → 0 con l'effetto ancora in `activeEffects`; L10 → 10. Spike Skin L10 → L14: 10; L7: 0. Stesso effetto scelto a mano senza talento: resta 10 anche a L20. `fromAlly`: resta il livello offerto. Aura Junction (Water) con giunzione L8 → 4, L12 → 6, L4 → 0.
3. **BASSA.** `src/audit/loader.fidelity.audit.test.ts`: ripristinato lo spazio in `const asList = (`.

### Comandi (correttivi)
- `git merge lavoro/k16-3b` (contiene 3b-4). `npx tsc -b` 0 errori. `vitest`: `impulseEffectsL2` 27/27, `importCycles`, `auraJunctionEffects` e 10 file di effetti (266 test) verdi. ESLint sui file toccati pulito.
- `audit:effects` e `check:delegato`: vedi messaggio al coordinatore.

### Da ricontrollare nel browser (aggiunte)
- Cinetista con Thermal Nimbus attivo: cambiare il livello della scheda (su e giù, sotto il 4°) → il badge «Livello N» e la resistenza seguono; sotto il livello del talento l'effetto resta in lista senza resistenza.
