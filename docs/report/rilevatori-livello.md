# Rilevatori di talenti e livello (`getActiveFeats`)

Sessione delegata dal coordinatore. Branch `claude/rilevatori-livello-961ee4`, PR in bozza verso `lavoro/migliorie-6`.

## Esito in breve

- Il builder tiene nella scheda anche i talenti sopra il livello attuale (AGENTS.md, «Builder-mode invariant»): la voce resta in `character.feats[]`, ma non deve dare effetti. `getActiveFeats` (featSlotUsage.ts) toglie solo gli archetipi inattivi e **non** guarda il livello; `recalculateCharacter` non filtra la vista interna. Chi rileva un talento per dargli un effetto deve filtrare da sé.
- Ho passato in rassegna tutti i file che chiamano `getActiveFeats(` (138 all'inizio), più i possessi senza livello (`characterHasFeatId`). Dopo l'analisi sito per sito, **23 moduli** erano rilevatori senza filtro di livello e sono stati corretti con gli helper che già esistono (`getEffectiveFeats`, `characterHasEffectiveFeatId`); per `hasChampionFeatSlug` il filtro è scritto nella funzione. Nessun helper nuovo.
- Gli altri restano senza filtro **di proposito** (elenchi, contatori, piano dei livelli, avvisi, generatori `ensure*`, delegati a chi filtra). Ogni file ha il suo motivo scritto nell'audit `featLevelReaders.audit.test.ts`.
- Una decisione resta aperta: `processRollOptions` / `evaluatePredicate` in `featPredicates.ts` (vedi «Decisioni da prendere»).
- Due guardie nuove: `featLevelDetectors.test.ts` (prova ogni rilevatore corretto: con il talento in uno slot di livello L+1 la scheda a livello L deve essere identica a quella senza talento; con lo slot a L deve cambiare) e `featLevelReaders.audit.test.ts` (cricchetto per file). Entrambe sono in `npm run test:guardie`.

## File cambiati e comportamento

### Rilevatori corretti (talento sopra il livello → nessun effetto)

| Modulo | Cosa rilevava | Decisione |
|---|---|---|
| `activeFeatBonuses.ts` | Well-Versed (+1 di circostanza ai TS contro effetti con tratti auditory, illusion, linguistic, sonic, visual) e gli altri bonus da talento | `getEffectiveFeats` |
| `barbarianRage.ts` | Dedizione del Barbaro (istinto) e Raging Thrower (danno della Furia sui lanci) | `getEffectiveFeats`; `getDedicationInstinct` ora richiede `level` e `variantRules` nel `Pick` |
| `bespellStrikes.ts` | tradizione dei colpi con incantesimo letta dalla Dedizione dello Stregone (scelta del lignaggio) | `getEffectiveFeats` (accanto al `hasFeatNamed` che già filtra) |
| `championAuraSystem.ts`, `championReactionSystem.ts` | Expand Aura (alias `hasActiveFeat`) | `characterHasEffectiveFeatId` |
| `championBlessingSystem.ts` | Second Blessing, slot di benedizione (oltre al `level >= 8`: la voce può stare in uno slot più alto) | `getEffectiveFeats` + alias effettivo |
| `championFeatEffects.ts` | `hasChampionFeatSlug` (Divine Health, Shield of Grace…) | filtro `level` nella funzione; il `Pick` ora richiede `level` |
| `clericDomainSystem.ts` | Domain Initiate (conteggio), Expanded Domain Initiate, Advanced Domain, Domain Focus | `getEffectiveFeats` (4 funzioni) |
| `deepLore.ts` | Deep Lore | `getEffectiveFeats` |
| `druidWildShape.ts` | forme di Forma Selvatica, Insect Shape | `getEffectiveFeats` |
| `druidOrderSystem.ts` | forme di Forma Selvatica aperte da Insect, Elemental, Dragon, Plant e Monstrosity Shape (`getWildShapeForms`) | `characterHasEffectiveFeatId` |
| `focusCalculator.ts` | Punti Focalizzazione da talento (`hasFocusAbilities`, `getFocusFeats`) | `getEffectiveFeats` |
| `inventorArmor.ts` | `hasBattleFormSource`: un talento che concede una forma da battaglia apre l'interruttore manuale della forma | `getEffectiveFeats` |
| `animalCompanion.ts` | Compagno animale | `characterHasEffectiveFeatId` |
| `craftingSlots.ts` | trappole preparate (Snare Specialist, Snarecrafter Dedication) e slot di gadget preparati | `characterHasEffectiveFeatId` |
| `featInlineDamage.ts` | dadi inline «dipendenti solo dal livello» scritti già calcolati, solo per un talento posseduto | `characterHasEffectiveFeatId` |
| `spellFlatDamage.ts` | predicato `feat:` sul danno degli incantesimi | `characterHasEffectiveFeatId` |
| `spellHealingBonus.ts` | possesso del talento (`hasFeat`) che dà il bonus alla guarigione degli incantesimi | `characterHasEffectiveFeatId` |
| `spellHeightening.ts` | Signature Spell Expansion (oltre al `level >= 10`) e altro (2 punti) | `getEffectiveFeats` |
| `sheetTabs.ts` | linguetta Compagno (talento Familiar) | `getEffectiveFeats` |
| `battleFormTab.ts` | talenti che aprono la forma da battaglia (riga/linguetta) | `getEffectiveFeats` |
| `prereqValidator.ts` | solo `hasVersatilePerformance` (effetto); gli altri 9 punti sono prerequisiti, restano | `getEffectiveFeats` |
| `sanctificationTrait.ts` | tratto santificato ai Colpi (Dedizione del Campione) | `getEffectiveFeats` |

Supporto: `featSlotUsage.ts` (il parametro di `getEffectiveFeats` accetta anche un oggetto parziale con `level`); `sf2AttiviSistemi.test.ts` (chiamata parziale ora con `level: 20`, solo adeguamento al tipo: asserzione invariata). `level` è reso obbligatorio nei `Pick`, perché `getEffectiveFeats` con `level` mancante lo tratta in silenzio come 1.

Per ogni talento corretto la regola è la stessa e non sta in una frase del testo: il talento si prende a un livello (campo `level` della voce) e prima di quel livello non è stato ottenuto; l'effetto descritto nel JSON (es. Well-Versed: «+1 bonus di circostanza ai tiri salvezza contro effetti uditivi…», Divine Health: «+2 bonus di status ai TS contro malattie…») vale solo dopo averlo ottenuto.

### Guardie nuove

- `src/utils/featLevelDetectors.test.ts`: 24 righe (rilevatore, classe, talento, livello del talento, lettura). Per ciascuna: la scheda con il talento nello slot di livello L+1, letta a livello L, deve coincidere con la scheda senza talento; con lo slot a livello L deve differire. Con il codice vecchio **21 righe su 26 test sono rosse** (patch di prova rimossa dall'albero).
- `src/utils/featLevelReaders.audit.test.ts`: cricchetto `READERS` per file (126 file, conteggio esatto di `getActiveFeats(`, tipo e motivo). Rosso se: compare un file nuovo, cambia il conteggio, una riga dichiara più chiamate di quante esistono, manca il motivo, `characterHasFeatId` si usa fuori da `featIdMatch.ts`.
- `scripts/test-guardie.mjs`: aggiunto l'audit alla lista.
- `docs/MAPPA-APP.md`: tre righe (tabella dati dei talenti, tabella audit, riga «un detector di talento»).

## Tabella modulo → decisione → motivo (lettori che restano senza filtro)

I 126 file hanno ciascuno la propria riga con il motivo in `READERS` (`featLevelReaders.audit.test.ts`). Qui il riepilogo per tipo.

| Tipo | File | Motivo |
|---|---|---|
| `livello-inline` | 95 file (elenco in `READERS`, quelli scritti con solo il numero) | già filtrano `level` della voce contro il livello del PG nella stessa funzione: corretti, nessuna modifica |
| `elenco` | `DruidModal`, `GuardianModal`, `RunesmithModal`, `championSimpleFeats`, `druidSimpleFeats`, `fighterSimpleFeats`, `magusSimpleFeats`, `oracleSimpleFeats`, `rangerSimpleFeats`, `multifariousMuse`, `summonerEidolon`, `featFrequency` | elenchi, contatori e schede per livello che devono mostrare anche le voci pianificate (piano dei livelli) |
| `piano` | `alchemicalCraftingFormulas`, `archetypeChoiceOptions`, `archetypeDedication`, `customPack`, `effectInstances`, `prereqValidator` (9 punti), `unmetFeatPrereqs` | prerequisiti, opzioni di scelta e avvisi, valutati sullo slot (`characterAtLevel`) o non effetti |
| `callee` | `ImpulsePanel`, `SummonModifiersPanel`, `SummonPickerModal`, `grantedCritSpec` | passano le voci a chi filtra già il livello (`kineticistBlast`, `summonModifiers.hasFeat`, `hasFearsomeFamiliar`, `activeRules`) |
| `derivato` | `oracleMysteryFeat`, `wizardThesisTools` | generatori `ensure*`: niente filtro di proposito, altrimenti la voce concessa apparirebbe e sparirebbe cambiando livello (B723) |
| `equivalente` | `data/classGrantedSpells.ts` | le Muse del Bardo sono talenti di 1° livello: non c'è livello sotto cui valgano meno |
| `misto` | `featChoiceOptions`, `featDailyPicks`, `featGrantedActions`, `featSkillGrantWalk` | più chiamate: quelle che danno un effetto filtrano, le altre servono al piano; il motivo di ciascuna riga è nel test |
| `aperto` | `featPredicates.ts` | `processRollOptions`: vedi sotto |

## Comandi eseguiti

- `npm ci` e `npm run generate:pf2e-data` (worktree nuovo senza `node_modules`).
- Test pertinenti con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`: `featLevelDetectors` (26/26) e `featLevelReaders.audit` verdi; giro per nome sui moduli toccati (159 file verdi, 3 rossi poi sistemati nei fixture); poi tutti i 139 test che importano i moduli toccati: **139/139 verdi**.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run test:guardie`: esito: tutto verde in 468 s (75 + 12 + 2 file nelle tre configurazioni, run isolati 52 s), lanciato da solo dopo che un'altra sessione aveva finito i suoi controlli. Il commento del test audit è stato ritoccato dopo la corsa (solo testo).
- `npm run check:delegato -- --base lavoro/migliorie-6` (senza `--audit`): esito nel messaggio finale/PR.

## Checklist

Le 16 righe di «Prima di aprire la PR» (docs/DELEGA.md):

1. **Test rosso prima del fix**: sì per `featLevelDetectors.test.ts` (21 test rossi sul codice vecchio, patch di prova tolta; 26/26 verdi dopo). `featLevelReaders.audit.test.ts` è un cricchetto: rosso per costruzione se elenco e codice non coincidono, non l'ho visto rosso a parte.
2. **Stringhe in entrambe le lingue**: n.a. Nessuna stringa nuova (it/en invariate).
3. **Nomi inglesi nell'interfaccia italiana**: n.a. Nessun testo a schermo cambiato.
4. **Slug e `_id`**: sì. I rilevatori usano `characterHasEffectiveFeatId`/`featIdMatches` (slug e `_id`); il test prova Animal Companion col `_id` (`1JnERVwnPtX620f2`) e gli altri con lo slug.
5. **Livello**: sì. È il cuore del test: slot L+1 uguale a «senza talento» a livello L, slot L diverso. Il «livello che risale lo ripristina» vale perché la voce non viene mai toccata (nessuna scrittura nei chiamanti, vedi «Altri lettori controllati»).
6. **Righe inerti nel pannello situazionale**: n.a. Nessuna riga nuova; la riga della forma da battaglia da talento ora scompare sotto il livello.
7. **Dati calcolati non salvati nell'inventario**: n.a.
8. **Desktop e mobile**: parziale. Le funzioni sono condivise (`hasCompanionSource` serve `DesktopCharacterLayout` e `MobileCharacterSheet`); schermate in «Da ricontrollare nel browser» a 1440 e 375, non provate.
9. **Doppia applicazione**: n.a. Nessun effetto aggiunto, solo filtro; dove il modulo aveva già un filtro in linea (es. `bespellStrikes` con `hasFeatNamed`) la condizione è la stessa.
10. **Il report dice quello che fa il codice**: sì. Conteggi (126 file in `READERS`, 23 moduli corretti, 24 righe di test) ricontrollati con script e grep; la colonna «cosa rilevava» riletta con `git show HEAD`.
11. **Regola dal manuale**: sì per il principio; frasi dalle descrizioni JSON: Well-Versed «+1 circumstance bonus to saving throws against effects with the auditory, illusion, linguistic, sonic, or visual traits», Divine Health «+2 status bonus to saves against diseases and poisons». Non è una regola di gioco nuova ma l'invariante del builder (AGENTS.md).
12. **Advisor**: sì, due consultazioni (vedi «Advisor»).
13. **Estensione ad altri oggetti**: sì. Una riga per rilevatore corretto nella tabella (modulo, cosa rileva, helper) e una riga di test per ciascuno in `featLevelDetectors.test.ts`; quelli senza test dedicato sono in «Non verificato».
14. **Test di tutta l'area**: parziale. Lanciati tutti i 139 `*.test.ts(x)` che importano i moduli toccati (esclusi `src/audit` e dati grezzi): 139/139 verdi dopo aver corretto 3 fixture. Non lanciata la suite completa: i test che arrivano ai rilevatori solo via `recalculateCharacter` o componenti possono mostrare altri fixture dello stesso tipo (talento in slot di livello 2 su PG di livello 1): la correzione è il livello del fixture, non l'asserzione.
15. **Tutte le strade dello stesso dato**: sì. Per le funzioni convertite ho elencato i chiamanti non di test (sezione «Altri lettori controllati»): di sola lettura, tranne `toggleBlessing` (corretto, descritto lì).
16. **Collisioni e doppioni**: n.a. Nessuna chiave, riga o tiro cambiato.

## Test visti rossi prima del fix

`featLevelDetectors.test.ts`: con il codice precedente 21 test su 26 rossi (uno per rilevatore corretto: la scheda a livello L con talento nello slot L+1 differiva dalla scheda senza talento). Dopo il fix 26/26 verdi. I fixture non sono stati cambiati per ottenere il verde; nelle prime esecuzioni tre righe erano rosse per preset sbagliati del test (rawId del Ranger, talento della forma da battaglia, talento di Punti Focalizzazione) e sono state corrette nel test, non nel codice.

### Fixture corretti (non le asserzioni)

Dopo il fix 3 file di test preesistenti erano rossi (17 test): i fixture mettevano un talento in uno slot di 2° livello su un personaggio di livello 1 (`createEmptyCharacter`), cioè un talento non ancora ottenuto. Ho portato il personaggio a `level: 2` (nessuna asserzione toccata): `sheetTabs.test.ts` (2 fixture), `championSanctification.test.ts` (B501, Dedizione del Campione), `inventorArmor.test.ts` (sf2: forma da battaglia in slot di archetipo). `sf2AttiviSistemi.test.ts`: solo `level: 20` per il tipo.

## Advisor

Due consultazioni. La prima, prima di cambiare il codice: ha ridotto il perimetro (da 138 file a 23 moduli da correggere, il resto è elenco/piano/avviso), ha segnalato che un `level >= N` a parte non basta (la voce può stare in uno slot più alto), che `level` opzionale scivola su 1, e che i generatori `ensure*` non vanno filtrati (B723). Seguito. La seconda, a lavoro committato: ha chiesto di controllare i chiamanti delle funzioni convertite (lato piano, lato scrittura, generatori), di usare la vera checklist di DELEGA.md, di rileggere la colonna «cosa rilevava» sul diff, di correggere le frasi non verificate (Well-Versed) e i conteggi, e di dichiarare che i test via `recalculateCharacter`/componenti non sono stati lanciati. Fatto tutto (vedi «Altri lettori controllati»).

## Altri lettori controllati

- `characterHasFeatId` (possesso senza livello): usato solo da `featIdMatch.ts` dopo le correzioni; l'audit ne vieta l'uso altrove.
- `getEffectiveFeats` e `characterHasEffectiveFeatId`: già corretti, non toccati.
- Lettori grezzi di `character.feats` (non `getActiveFeats`): coperti da `rawFeatsReads.audit.test.ts` (marcatore `// feats-grezzo: …`), non rivisti qui.
- Rilevatori che filtrano già in linea (95 file): letti, nessuna modifica.
- **Chiamanti delle funzioni convertite** (grep dei chiamanti non di test, `hasVersatilePerformance`, `hasCompanionFeat`, `getDomainInitiateCount`/`hasExpandedDomainInitiate`/`hasAdvancedDomain`/`hasDomainFocus`, `hasChampionFeatSlug`, `getDedicationInstinct`, `hasDeepLore`, `hasCompanionSource`, `getPreparedSnareEntries`, `hasInsectShape`/`getWildShapeForms`, `getBlessingSlots`/`getSelectedBlessings`, `getExtraSignatureSpells`/`getMaxHighRankSignatureSpells`):
  - **Lato piano**: `prereqValidator` (`hasAnyCompanion`, abilità «Versatile Performance») valuta sulla vista `characterAtLevel` del livello dello slot, che porta `level` = livello dello slot e toglie le voci successive: il filtro nuovo coincide con quello del piano. `featPlanChoices` passa la scheda reale solo per le opzioni di scelta (non passano da questi rilevatori).
  - **Lato scrittura (corretto in questa PR)**: un solo caso. `ChampionModal.tsx` `toggleBlessing` (r.120-123) riscriveva `championData.blessingSelections` partendo da `getSelectedBlessings`, che ora è filtrato. Se Second Blessing sta in uno slot sopra il livello attuale ma a livello ≥ 8 (es. talento di livello 10, PG di livello 8 o 9), `getBlessingSlots` dà 1 invece di 2: premere un interruttore di benedizione a quel livello riscrive l'elenco con solo le voci visibili e **perde la seconda benedizione già salvata in `blessingSelections`** (una scelta salvata nelle `choices` del talento non si perde). Prima la perdita c'era già sotto le soglie fisse (livello < 8 → 1 slot, < 3 → 0): il filtro per livello del talento la estende ai livelli 8-9. **Correzione** (autorizzata dal coordinatore): nuova funzione pura `toggleBlessingSelection` in `championBlessingSystem.ts`, usata da `toggleBlessing`; parte da `championData.blessingSelections` (salvato), aggiunge o toglie solo la voce premuta e conserva le voci non visibili al livello attuale. Le visibili sono le prime `slots` del salvato; aggiungendo oltre la capienza cade la più vecchia tra le visibili (come prima). Toccando la visibile a livello 8, la nascosta resta salvata; se si toglie l'unica visibile, la nascosta scala nello slot visibile (nessuna perdita). Test in `championBlessings.test.ts` (Campione a livello 8 con Second Blessing a livello 10 e due benedizioni salvate: dopo l'interruttore la seconda resta; il livello che risale le ripristina; a livello 10 comportamento invariato). Con la vecchia formula (`[...selectedBlessings, id].slice(-slots)`) il test del livello 8 sarebbe rosso: il risultato era `['blessed-swiftness']`. Gli altri chiamanti sono pannelli (ClassCompanionPanel, CraftingPanel, RangerModal, SpellsPanel, DruidModal, SkillActionsModal…) o calcoli di sola lettura; nessun normalizzatore o migrazione taglia scelte. `getSelectedDomains` filtrava già per livello prima di questo lavoro.
  - **Generatori `ensure*` / migrazioni**: nessuno chiama i rilevatori convertiti (`ensureCloisteredDomainInitiate`, `ensureWarpriestFeats` non usano `getDomainInitiateCount`; `classCompanionMigration` non usa `hasCompanionFeat`): B723 non si riapre.

## Non verificato

- Nessuna prova nel browser (nessun rilevatore ha un test visivo; i test sono sui dati della scheda).
- Senza test dedicato: `battleFormTab` (coperto dalla guardia), `bespellStrikes` (equivalente al filtro locale), `featInlineDamage`, `spellHealingBonus`, `championReactionSystem` (coperto dalla riga dell'aura), `sheetTabs`/`hasCraftingTab` (coperto via `hasCompanionSource`).
- Suite completa, `test:isolated`, audit degli effetti, build: non eseguiti in locale (regola dei controlli pesanti in CI). I 139 file lanciati sono i diretti importatori dei moduli toccati: test che arrivano ai rilevatori solo via `recalculateCharacter` o componenti non sono stati eseguiti e la suite completa può mostrare altri fixture dello stesso tipo (talento in slot di livello 2 su PG di livello 1); la correzione è il livello del fixture, non l'asserzione.
- Che `ensureCloisteredDomainInitiate`/`ensureWarpriestFeats`/`classCompanionMigration` non usino i rilevatori convertiti l'ho verificato con grep dei nomi, non seguendo ogni catena di chiamate.
- Il comportamento di ciascun lettore `livello-inline` è stato letto, non rieseguito uno per uno.

## Da ricontrollare nel browser

Ricetta (a 1440 e a 375): scheda del Guerriero di livello 4 con un talento preso a livello alto (es. slot di 10° livello con Familiar o Dedizione del Campione), poi abbassare il livello a 4 e controllare che sparisca ogni effetto:
1. linguetta Compagno (con il talento Familiar sopra il livello): assente; a livello pari o superiore: presente;
2. Chierico con Domain Initiate/Expanded Domain Initiate/Domain Focus sopra il livello: scelte di dominio e punti focalizzazione non aumentano;
3. Druido con Insect Shape sopra il livello: nessuna forma di insetto nella Forma Selvatica;
4. Campione con Expand Aura / Second Blessing sopra il livello: nessun effetto sull'aura né secondo slot di benedizione;
5. Stregone con Signature Spell Expansion sopra il livello: niente incantesimi firma aggiuntivi;
6. pannello situazionale: la riga della forma da battaglia da talento scompare sotto il livello;
7. pannello dei bonus: niente Well-Versed sotto il livello del talento.
8. Modale del Campione (`ChampionModal`, interruttori delle benedizioni): Campione con Second Blessing in uno slot di 10° livello e due benedizioni scelte a livello 10; portare la scheda a livello 8, premere un interruttore, riportare a livello 10: le due benedizioni (quella nuova e la seconda salvata) sono presenti.
Atteso: a livello inferiore la scheda è identica a quella senza il talento; risalendo al livello dello slot gli effetti tornano senza riscegliere nulla.

## Decisioni da prendere

1. **`processRollOptions` / `evaluatePredicate` (`featPredicates.ts`)**: non filtra per livello, perché serve anche alle scelte del piano (`featChoiceOptions`) con la scheda reale per slot sopra il livello attuale: filtrarlo romperebbe i predicati di quegli slot. Rischio residuo: una roll option di un talento sopra il livello visibile ai predicati di regole già attive. Proposta: separare la chiamata del piano (scheda a livello dello slot) da quella degli effetti (filtrata) in un lotto a parte. Segnato `aperto` nell'audit.
2. **Candidato strumento**: audit leggero «scheda sotto il livello di ogni talento» (per ogni talento del dataset in uno slot di livello L+1, il calcolo a livello L deve coincidere con la scheda senza talento): coprirebbe anche i rilevatori che non passano da `getActiveFeats` (lettura diretta di `character.feats`).

## Lezioni

- Lezione nuova: nessuna da aggiungere in lista breve. Per `docs/lezioni/test-tipi-lint.md`: nei test di scansione dei sorgenti con regex per togliere i commenti di coda, dividere le righe con `split(/\r?\n/)` (file CRLF); già presente in sostanza (riga «Test di scansione dei sorgenti», 2026-11-18): è l'errore ripetuto sul falso positivo di `characterHasFeatId` in `classCompanionMigration.ts`.
- Candidato hook: nessuno. Il worktree nuovo senza `node_modules` (`npx tsc` → «not the tsc command») è già in LEZIONI-AGENTI (I5).
