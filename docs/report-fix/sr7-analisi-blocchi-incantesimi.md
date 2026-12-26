# SR7 — Analisi B419 + B092: il blocco unico `character.spellcasting`

Solo analisi, nessun codice toccato. Stato letto sul branch `lavoro/seguiti-registro` (punta 34368fd7).

## 1. Il problema in una frase

`character.spellcasting` porta **una sola** terna `tradition` + `keyAbility` + `proficiency`. Ogni fonte di incantesimi che non ha slot propri (focus di classe, focus di dedica/talento, innati, oggetti) legge e riscrive quella terna, quindi chi vince è l'ultimo passo del ricalcolo che la scrive. Il PG con più fonti di tradizione/competenza diverse mostra numeri sbagliati per almeno una.

- **B419** (Guerriero + Blessed One + Efreeti Magic): `processInnateSpells` (`src/utils/recalcSpells.ts:385-394`) vede "nessun incantatore di classe, nessuna dedica con slot, nessun focus gestito" → riscrive il blocco con tradizione dell'innato (arcana), Car, competenza innata (addestrato, esperto dal 12°). `processDevotionSpells` non lo corregge (guard `!hasArchetypeDevotion` ecc., righe 494-504). Lay on Hands, che è divino/addestrato, esce arcano/esperto (dal 12°).
- **B092** (Perfect Ki + Holy Bloom): la competenza esperto/maestro di Perfect Ki vale "negli incantesimi **occulti**" ma è applicata solo se il blocco è occulto (`recalcSpells.ts:505-511`). Un Monaco (blocco divino) o un Guerriero con Holy Bloom (blocco divino, Sag) con anche Perfect Ki non può rappresentare "occulto esperto" accanto a "divino addestrato".

## 2. Dove il codice legge o scrive il blocco unico

Scrittori (riscrivono tradition/keyAbility/proficiency dell'unico blocco):

| Punto | Che cosa scrive |
|---|---|
| `recalcSpells.ts:385-394` (`processInnateSpells`) | tradizione = prima tradizione degli innati, `cha`, competenza innata (B419) |
| `recalcSpells.ts:407-420` (`restoreEmptyCastingDefaults`) | ripristina i default (FOCUS_ONLY_CLASS_CASTING) quando non resta nessuna fonte |
| `recalcSpells.ts:466-482` (`processDevotionSpells`, creazione) | blocco per non incantatori con devozione: tradizione/caratteristica della dedica, addestrato |
| `recalcSpells.ts:490-496` | classi solo-focus (Ranger/Monaco/Campione) impongono tradizione e caratteristica |
| `recalcSpells.ts:501-504` | talento che fissa la tradizione (Holy Bloom: Sag; Shadow Magic...) → tradizione, caratteristica, `trained` |
| `recalcSpells.ts:505-511` | Perfect Ki: alza la competenza solo se il blocco è occulto (B092) |
| `recalcDefenses.ts:433-458` (`recalculateSpellcastingProficiency`) | competenza dal progresso di classe; per il Monaco senza qi ricostruisce da zero (B376/B417); eseguita due volte (prima e dopo le fonti) |
| `customEffects.ts:173-186` (`applyCustomSpellProficiency`) | effetti custom "set-proficiency" su spell-attack/spell-dc alzano il blocco unico |
| `spellcastingInitializer.ts:90-117, 133-300` | blocco di classe, rebase al cambio classe, `archetypeBaseline`; `stripClassSpellcasting` trasferisce tradizione/caratteristica/competenza della dedica nel blocco |
| `animistApparitionCasting.ts:111` | copia `sc.proficiency` nella voce apparizione |

Lettori (assumono che il blocco sia "la" tradizione/competenza del PG):

| Punto | Uso |
|---|---|
| `spellStats.ts:48-81` `getSpellcastingStats(character, {kind:'class'})` | attacco/CD dell'intestazione = blocco |
| `SpellsPanel.tsx:417-418, 1770` | intestazione (caratteristica, rango), pallini competenza |
| `SpellRow.tsx:125, 171, 221` | incompatibilità di tradizione sulle righe, modificatore chiave |
| `innateSpellStats.ts:34-80` `getInnateSpellProficiency`, `innateStatsMatchHeader` | gli innati prendono max(addestrato/esperto 12°, blocco, voci dedica); decide se l'intestazione mostra già i numeri degli innati |
| `magusSpellstrikeStrike.ts:104-115`, `eldritchShotStrike.ts:114` | CD del Magus/Eldritch Shot dal blocco |
| `wizardBond.ts:69`, `characterChoices.ts:120`, `classProficiency.ts:60` | competenza/caratteristica del blocco per prerequisiti e scelte |
| `prereqValidator.ts:898-925` | "esperto negli attacchi/CD degli incantesimi" legge `spellcasting.proficiency` (un solo valore per attacco e CD) |
| `graveSpellEffects.ts`, `necromancerThrallModel.ts` | CD dell'incantesimo del Negromante |

In totale ~366 occorrenze di `.spellcasting` in 60 file di `src/` (tutti i campi, non solo la terna). La terna è letta in una quarantina di righe, elencate sopra.

### Cosa esiste già (non serve reinventarlo)

- `ArchetypeSpellcastingEntry` (`character.ts:409`): voce per fonte con tradizione, caratteristica, competenza, slot. Vive in `archetypeEntry`, `archetypeEntries[]`, `dormantArchetypeEntries[]`, `apparitionEntry`. Vale per dedizioni con slot quando il PG ha già una classe incantatrice, oppure per le dedizioni dalla seconda in poi.
- `getSpellcastingStats(character, source)` (`spellStats.ts`) con `SpellStatsSource = class | archetype | innate`: una sola funzione per attacco/CD, già usata da intestazione, voci dedica e innati. È il punto naturale dove aggiungere una quarta sorgente.
- I dati per fonte esistono già: `ARCHETYPE_SPELL_FEATS` (`tradition`, `keyAbility: 'wis'` per Holy Bloom), `devotionSpellSources.ts` (tradizione e caratteristica per fonte), `PERFECT_KI_RANK` (`archetypeSpellFeats.ts:52`), voci innate con `tradition` e `keyAbility` (Esoterica: Int).
- Gli innati hanno già numeri propri quando l'intestazione non coincide (`showInnateStrip`, `getInnateEntryStats`): è già un modello "una fonte, i suoi numeri", incompleto per i focus.

## 3. Regola da confermare prima di costruire

Il commento di `innateSpellStats.ts:1-9` afferma che la competenza di attacco/CD **non dipende dalla tradizione** (statistica unica del PG; Foundry: `max(rank, base)`). Perfect Ki però dice "esperto negli incantesimi **occulti**" e Holy Bloom fissa tradizione e Sag. Nel gioco la competenza degli incantesimi è tenuta per tradizione (Player Core, capitolo Magia: attacco e CD per tradizione, es. Mago con dedica del Chierico: arcano esperto, divino addestrato). Il manuale `.txt` a disposizione (Player Core 2) non porta quel paragrafo, quindi **non l'ho verificato**: decisione per Coord-A/utente: il modello "rango per tradizione" (corretto per B092) o "rango unico per fonte" (sufficiente per B419, non per B092). La proposta sotto regge entrambi: il rango per tradizione è un campo in più della stessa struttura.

## 4. Modello proposto

Introdurre un **registro delle fonti di incantesimi** derivato (mai salvato, ricalcolato da zero come tutto il resto), e leggere i numeri da lì:

```ts
interface SpellSourceStats {
  id: 'class' | 'archetype:<slug>' | 'devotion:<fonte>' | 'innate' | 'focus-class' | 'focus-feat:<feat>' | 'apparition';
  tradition: Tradition;
  keyAbility: AbilityName;
  proficiency: Proficiency;   // rango di questa fonte
}
character.derived.spellSources: SpellSourceStats[]   // oppure funzione pura getSpellSources(character)
```

- **Preferenza: funzione pura `getSpellSources(character)`** (come `getInnateSpellProficiency` oggi), non un campo salvato: niente migrazione dei salvataggi, niente stato che si desincronizza. Il blocco `spellcasting` resta com'è per compatibilità (slot, incantesimi conosciuti, riserva focus, voci dedica), ma `tradition`/`keyAbility`/`proficiency` diventano **solo la fonte "di classe"** (o il segnaposto se il PG non ha una classe incantatrice).
- Competenza per tradizione: `getTraditionProficiency(character, tradition)` = max di (rango di classe se la classe è di quella tradizione, rango delle dedizioni di quella tradizione, base innata addestrato/esperto 12° se ci sono innati di quella tradizione, Perfect Ki per `occult`, effetti custom). I focus usano la tradizione dichiarata da `ARCHETYPE_SPELL_FEATS` / `devotionSpellSources`, quindi Lay on Hands (Blessed One) → divino, i suoi numeri non vengono toccati dall'innato arcano, e Perfect Ki alza solo l'occulto.
- Il focus usa la caratteristica della fonte che lo concede (Holy Bloom: Sag; Blessed One: Car; classe solo-focus: quella di `FOCUS_ONLY_CLASS_CASTING`). Se il PG ha più focus di fonti diverse, la UI mostra una striscia per fonte, come già fa per gli innati con caratteristica diversa.
- `getSpellcastingStats` riceve una quarta sorgente `{ kind: 'source'; id }` (o `{kind:'focus'; spellId}`); le tre esistenti restano, così i chiamanti attuali non cambiano.

## 5. Piano a lotti piccoli (2-3 punti, stessa area di file)

**Lotto 1 — registro e funzione di lettura, senza cambiare cosa si mostra** (`spellStats.ts`, nuovo `spellSources.ts`, test)
1. `getSpellSources(character)` + `getTraditionProficiency(character, tradition)` che riproducono i numeri di oggi per ogni caso già coperto (classe, dedica con voce, apparizione, innati). Test di parità: per ogni fixture di `focusOnlyCastingRank.test.ts`, `innateSpellStats.test.ts`, `spellStats.test.ts` i numeri nuovi = i vecchi.
2. Fonte focus: dato un `spellId` di focus, trovare la fonte (`archetypeFocusSpells`, `devotionFocusSpells`, devozione del Campione, focus di classe) → tradizione, caratteristica. Test: Lay on Hands con Blessed One → `{divine, cha}`; Holy Bloom → `{divine, wis}`; qi del Monaco → `{divine, wis}`.
   Prova attesa B419: Guerriero liv 12 + Blessed One + Efreeti Magic: `getSpellSources` dà Lay on Hands `divine/cha/trained` e l'innato `arcane/cha/expert`.

**Lotto 2 — smettere di scrivere nel blocco unico da `processInnateSpells`** (`recalcSpells.ts`, test)
3. Togliere la riscrittura di `recalcSpells.ts:385-394` (e il default di `restoreEmptyCastingDefaults` che la compensa); il blocco resta il segnaposto neutro. Gli innati leggono già `getInnateEntryStats`. Test: il blocco dopo ricalcolo non cambia con/senza un innato; ricalcolo ripetuto stabile (B417: stesso risultato al primo e a ogni ricalcolo).
4. `processDevotionSpells:501-511`: smettere di scrivere tradizione/Perfect Ki nel blocco; la competenza viene dal registro. Test Perfect Ki su Monaco (blocco divino, qi, Perfect Ki Expert): occulto esperto, divino addestrato.

**Lotto 3 — UI e consumatori** (`SpellsPanel.tsx`, `SpellRow.tsx`, `magusSpellstrikeStrike.ts`, `eldritchShotStrike.ts`)
5. Intestazione focus per fonte: attacco/CD del focus dalla sua fonte; tiri dadi dei focus usano la stessa funzione (come già per gli innati: striscia e finestra dadi coincidono).
6. `SpellRow`: la incompatibilità di tradizione usa la tradizione della fonte della riga, non `spellcasting.tradition`.
   Da ricontrollare nel browser: scheda Guerriero liv 12 con Blessed One + Efreeti Magic (tab Incantesimi, tab Focus e Innati), Monaco con qi + Perfect Ki, a 1440 e 375 px.

**Lotto 4 — prerequisiti e residui** (`prereqValidator.ts`, `wizardBond.ts`, `classProficiency.ts`, `customEffects.ts`)
7. "Esperto negli attacchi/CD degli incantesimi" (prereq) e `applyCustomSpellProficiency`: decidere se leggono il massimo fra le fonti (probabile per i prereq) o la tradizione indicata dall'effetto custom. Test dei prereq già esistenti devono restare verdi.

## 6. Rischi

- **Regola** (punto 3 sopra): un modello "per tradizione" cambia numeri oggi mostrati a chi ha dedizioni di tradizioni diverse; serve la conferma prima del lotto 1. Il lotto 1 con test di parità è sicuro in ogni caso (non cambia nessun numero).
- **`migrateCharacter` / salvataggi**: la proposta non cambia il tipo salvato; `getSpellSources` è derivato, quindi niente migrazione. Attenzione solo ai salvataggi esistenti il cui blocco porta già tradizione/competenza "sporche" (es. un Guerriero salvato dopo B419): il lotto 2 le riporta al neutro ricalcolando da zero (`restoreEmptyCastingDefaults` oggi lo fa solo se non c'è più nessuna fonte; va esteso).
- **Ordine dei ricalcoli**: `recalculateSpellcastingProficiency` viene chiamata due volte (`characterRecalculator.ts:152, 189`) proprio perché il blocco è condiviso; con il registro derivato la seconda chiamata diventa superflua, ma toglierla è un lotto a sé (rischio regressioni B376/B417: `focusOnlyCastingRank.test.ts` va tenuto verde).
- **Un solo scrittore per file**: `recalcSpells.ts`, `recalcDefenses.ts`, `SpellsPanel.tsx` sono toccati da altre sessioni; i lotti 2 e 3 vanno in sequenza, non in parallelo.
- **UI**: `SpellsPanel.tsx` (>2000 righe) e `SpellRow.tsx` non hanno test DOM; il lotto 3 va coperto con funzioni pure (come `innateStatsMatchHeader`) più un giro QA.
- **Reference spec**: `src/utils/__reference__/` (readSheet, specs/monk) legge `spellcasting`: va riallineato se cambia cosa significa il blocco.

## 7. Cosa NON ho verificato

- Nessun test né codice eseguito per riprodurre B419/B092 (analisi di sola lettura): la descrizione dei sintomi viene dal registro e dalla lettura dei punti sopra.
- La regola "competenza per tradizione" (sezione 3) non è confermata da un manuale a disposizione.
