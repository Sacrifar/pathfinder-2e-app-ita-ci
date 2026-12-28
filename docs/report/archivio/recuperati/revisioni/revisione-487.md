# Revisione #487: oggetti, Drained e note di Foundry dal QA n241 (claude/fix-qa-n241-oggetti)

HEAD `c49fc53ae`, base del branch `867888065`. Il diff è contro `origin/lavoro/migliorie-6` e tocca 19 file. La revisione è in sola lettura.

**Esecuzione vera del codice.** Ho estratto con `git archive` due copie nello scratchpad: `r487/base` (`867888065`) e `r487/tree` (`c49fc53ae`). Entrambe usano i dati generati del mio worktree.

**Script** (in `r487/`):
- `dump.ts` + `cmp.cjs`: prendono **4348 testi**, cioè tutte le descrizioni con un `@Check` o con una nota `<em>Note/Nota:`. Sono in inglese (incantesimi, talenti, equipaggiamento, azioni, armi, armature) e in italiano (incantesimi, talenti, equipaggiamento, azioni, condizioni, background). Ogni testo è reso in tre modi: testo semplice (`stripHtml`), vista ricca (`parseDescriptionBlocks`) e `cleanAndParseDescription`. Il confronto parola per parola è tra base e branch.
- `apex.ts`, `anima.ts`: note di Foundry rimaste e nota dell'apice negli oggetti eroici.

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi

### B1 — «Saving Throw fortitude save DC N» resta nella terza resa inglese (preesistente, correzione incompleta)
`src/utils/pf2eAnnotationParser.ts:560` e `:569`. `followsEnglishSaveLabel` cerca un tag di chiusura (o un marcatore della vista ricca) prima dell'annotazione. `cleanAndParseDescription` però toglie i tag *prima* di leggere le annotazioni (riga ~1203), quindi lì la correzione non scatta.
- Nel confronto, la resa `cleanAndParseDescription` dà ancora **163 testi inglesi** con «Saving Throw fortitude save DC 28». Esempi: Cordyceps Command, Crimson Breath, Plague Shot, Abysium Powder.
- Le altre due rese ora sono giuste.
- Questa resa la usa `cleanDescriptionForDisplay`, cioè `EquipmentBrowser`, `CraftingPanel`, `ItemActivationsSection`, `ConditionBrowser` e `ImpulseDetailModal`.
- Il report dice «corretto, in generale» e «vale nelle due rese»: è vero solo per il testo semplice e per la vista ricca.

**Attenzione per il fix.** `cleanAndParseDescription` è anche la funzione di `cleanCreatureText` (`foundryCreatureToGMMonster.ts:48`). Il suo testo inglese è la **chiave** dei testi italiani delle creature: 246 voci nei `creatures-*` contengono «Saving Throw fortitude save». Se la si cambia lì, quelle traduzioni non si agganciano più e la creatura torna in inglese.

**Proposta:**
- correggere solo in `cleanDescriptionForDisplay` (o con un'opzione che `cleanCreatureText` non passa);
- oppure dichiarare nel report che la terza resa resta com'è, indicando le schermate.

È solo in inglese e non è una regressione.

### B2 — La nota dell'apice non arriva mai all'app: la ricetta #7 non prova niente
`src/utils/foundryUiNotes.ts:8`, ramo «Select the apex attribute on the details tab». Il report parla di «6 oggetti eroici».
- Nei JSON grezzi la nota c'è, ma solo in `system.description.gm` (verificato su `anima-robe-heroic.json`: `gm` true, `value` false).
- Quel campo lo toglie già `pf2e-json-slim`, e nei dati generati «apex attribute» compare 0 volte.
- La ricetta «Da ricontrollare nel browser» #7 (Anima Robe (Heroic): «nessuna Select the apex…») è quindi verde anche senza il fix, e verifica nulla.

**Proposta:**
- togliere la ricetta #7 e la frase sugli oggetti eroici nel report;
- il ramo della regex può restare, come difesa, ma con un commento che dica che oggi non trova niente.

## Controlli puliti

### 1. Fix inglese «Saving Throw» e altre rese
Tra base e branch cambiano **449 rese, in 204 testi**. Le ho classificate tutte:
- **326 inglesi, 163 testi:** solo afflizioni con l'etichetta «Saving Throw»:
  - «Saving Throw fortitude save» → «Saving Throw Fortitude» (vista ricca);
  - «Saving Throw Fortitude save» → «Saving Throw Fortitude» (testo semplice);
  - 4 casi uguali con Will;
  - 1 con «basic» (Spider Mold: «Saving Throw basic Fortitude DC 20»).

  Nessun altro testo inglese cambia: tiri salvezza normali, «basic Reflex save», «@Check[…] save», CD e caratteristiche sono identici.
- **Italiano:** nessuna resa cambia per il codice. Le 66 differenze italiane vengono tutte dai JSON modificati (Occhio di Gatto, prova piatta, Drained, drenata) o dalle note tolte.
- **Chiavi delle creature:** `cleanAndParseDescription` non cambia per le afflizioni (vedi B1), quindi i testi italiani delle creature restano agganciati.

### 2. Note di Foundry tolte
- In 38 testi (19 pergamene e bacchette, EN e IT) sparisce solo la nota «To create a scroll or wand… drag the spell from the compendium…» o una delle sue 7 varianti italiane, nelle tre rese. Nient'altro.
- La nota è sempre l'ultimo blocco del testo: dopo non c'è nessuna parola. Togliere anche l'`<hr>` che la precede non unisce paragrafi.
- Le note utili restano: «Paizo did not provide a price… / Paizo non ha fornito un prezzo…», «This item is to be used by the … archetype / destinato all'uso da parte dell'archetipo…».
- La regex si ferma alla prima `</em>` e vuole `</p>` subito dopo, quindi non può mangiare testo oltre il paragrafo della nota.

### 3. Prosciugato
Tutti i link `Item.Drained` in `src/data` hanno ora un'etichetta «Prosciugat-»: Prosciugato ×194, Prosciugata ×17, Prosciugati ×1. Nessun «Drenato», «Risucchiato» o «Indebolito» resta su Drained.
- **Pursuing Doom** (`ufnznbrEeg7lkShZ`, il talento che diceva «Indebolito 1»):
  - il JSON inglese dice `Item.Drained]{Drained 1}`;
  - il manuale Feybound, alla riga 2988, dice «the creature also becomes drained 1»;
  - quindi «Prosciugata 1» è giusto per regola, accordato con «la creatura».
- **Polar Ray, Embodied Font, Falce Vampirica, rituale, eidolon:** nei sorgenti inglesi sono tutti Drained. Gli accordi sono giusti: «il bersaglio … Prosciugato 2», «La creatura … Prosciugata 2/3».
- «drenata» → «prosciugata» nei due usi generici è coerente.

### Altro
- **Dettaglio dell'inventario:**
  - `RichDescription` riceve l'HTML localizzato grezzo (`useLocalizedRawDescription`) e il livello del personaggio;
  - i gradi di successo li gestisce la vista ricca;
  - il test DOM copre IT ed EN.
- **Occhio di Gatto:** «riduci la CD della prova semplice per bersagliare le creature Nascoste a 5, e non devi effettuare una prova semplice per bersagliare creature Occultate» è fedele all'inglese, senza «prova semplice» ripetuto.
- **Maledizione della Rima:** i due «prova piatta» sono diventati «prova semplice», e la guardia ora vieta la forma «piatta».

## Note (fuori ambito)

- **Enfeebled** ha ancora etichette diverse dal glossario («Infiacchito»): «Indebolito» ×15 e «Debilitato» ×25 su `Item.Enfeebled` nei JSON di traduzione. È preesistente. Si può fare un lotto con una guardia come `drainedTermScan`.
- Nella vista ricca inglese la caratteristica delle afflizioni ora è maiuscola, quella degli altri tiri salvezza resta minuscola («basic reflex save»). È già nel report del delegato.

## Non verificato

- Test, guardie, `tsc`, build e browser non li ho usati.
- Gli script usano i dati generati del mio worktree, non rigenerati sul branch. I JSON di traduzione e il codice sono quelli del branch.
