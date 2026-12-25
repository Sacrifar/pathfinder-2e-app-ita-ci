# sf2-livello-has: filtro di livello su Healing/Harming Hands + analisi dei rilevatori senza filtro di livello

## Esito
(1) Fatto. (2) Analisi consegnata, nessuna correzione (come da brief). Branch `lavoro/sf2-livello-has` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## File e comportamento (punto 1)
- `src/utils/clericDivineFont.ts`:
  - `hasHealingHands` e `hasHarmingHands` ora filtrano `(feat.level ?? 1) <= (character.level || 1)` (stesso schema di `hasVersatileFont`). Sopra il livello: dado d8 e nessun effetto; la voce resta in `feats` e torna salendo.
  - `getDivineFontType`, ramo «senza divinità»: prima cercava `getActiveFeats(...).some(f => f.featId === 'harming-hands')` (solo slug, senza livello); ora usa `hasHarmingHands(character)` (slug + `_id` + livello). Piccola estensione dello stesso difetto, nello stesso file.
- `src/utils/clericDivineFont.test.ts` (6 test, 3 nuovi): Healing/Harming Hands con slug e `_id`, preso a L6: a L4 `has*` false, dado `d8`, `feats` ancora 1 voce; a L6 true, `d10`. `getDivineFontType` senza divinità: Harming Hands (slug e `_id`) preso a L6 → `healing` a L4, `harmful` a L6.
- Mutazione a mano (tolto il filtro da `hasHealingHands`): test ROSSO; ripristinato.

## Analisi (punto 2)

### 1. La scheda passa già un character filtrato per livello ai componenti? No.
- Lo stato della scheda è `recalculateCharacter(...)`, che per invariante builder restituisce `feats` COMPLETO (voci sopra il livello comprese). Lo dice anche la testata di `characterRecalculator.ts` (righe 15-24: «Feats at level 10 stay in character.feats when going to level 5»).
- Il ricalcolo non scarta le voci sopra il livello dalla copia di lavoro: scarta solo gli antenati non validi (`getInvalidAncestryFeats`, `characterRecalculator.ts:115-125`) e gli inattivi d'archetipo (`getInactiveArchetypeFeats`). «Ignora gli effetti sopra il livello» è quindi una proprietà di ogni singolo processore, non del dato.
- `characterAtLevel()` (vista filtrata per livello) è usato in UN solo punto non di test: `FeatBrowser.tsx:166`, per i prerequisiti dello slot. Nessun modale, pannello o tiro lo usa.
- Conclusione: il problema esiste. Ogni rilevatore che legge `character.feats` senza guardare `level` dà effetto a un talento preso sopra il livello attuale.

### 2. Numeri (script Node di sola lettura sul repo; euristica sul testo, ordine di grandezza)
Perimetro: le funzioni `export function has*/get*` dei 26 file `src/utils/*SimpleFeats.ts` (1407 funzioni: 1300 `has*`, 107 `get*`). «Con filtro di livello» = il corpo cita `character.level`, `characterLevel`, un confronto `level <=/>=/</>` o `getProgressionValue`.

| voce | numero |
|---|---|
| rilevatori `has*/get*` nei `*SimpleFeats.ts` | 1407 |
| con un riferimento al livello nel corpo | 73 (`has*` 59, `get*` 14) |
| senza alcun riferimento al livello | 1334 |
| di questi, usati ALMENO una volta fuori dal proprio file (esclusi test e audit) | 380 |
| di questi, usati in `components/`, `pages/` o `hooks/` (quindi fuori dal ricalcolo) | 247 |
| rilevatori usati in componenti/pagine in totale | 261 |
| rilevatori usati in altre utils (es. `pf2e-math`, `sheetStats`, `strikeData`, `alchemistPoisons`, `magusSpellstrikeStrike`...) | 211 |

Precisazioni:
- 73 «con riferimento al livello» include molti `get*` che usano il livello per un altro scopo (dadi, progressione): non tutti filtrano la VOCE. Il numero di rilevatori con il filtro corretto è quindi ≤ 73.
- Fuori dai `*SimpleFeats.ts` il filtro esiste in altri 68 file di `src/utils` con schemi diversi (`f.level <= character.level`, `(f.level ?? 1) <= ...`): esempi `summonModifiers.hasFeat`, `classSpellExtras`, `dedicationSpellcasting`. (Il numero 68 viene da un grep dei due schemi più comuni su tutti i file di `src/utils` non di test, non verificato file per file.) Lo schema c'è, ma non è uniforme e non è condiviso.
- I rilevatori delle utils (211) sono chiamati anche dal ricalcolo e dai tiri, non solo dai pannelli: stesso difetto anche lì. Il numero «dentro il ricalcolo» non è separabile con un grep affidabile (le utils condivise come `pf2e-math` sono chiamate da entrambi).

### 3. Esempi concreti riproducibili (provati con un test sonda temporaneo, poi eliminato)
Costruzione: `recalculateCharacter({ ...createEmptyCharacter(), classId: <classe>, level: 4, feats: [{ featId, level: 6, source: 'class', slotType: 'class' }] })`. Il livello della voce (6) è sopra quello del PG (4).
- **A. Shield Warfare (Guardiano) sul danno dello Scudo** (`pf2e-math.ts:477`, `calculateWeaponDamage`): PG L4 con `shield-warfare` preso a L6, arma «Shield Bash» 1d4. Risultato: `hasShieldWarfare` = **true**, danno **`1d6 + 1`** (come a L6); senza il talento: `1d4 + 1`. Atteso dall'invariante: `1d4 + 1`. `character.feats` dopo il ricalcolo: 1 voce.
- **B. Pernicious Poison (Alchimista)** (`alchemistPoisons.ts:213`, `hasPerniciousPoisonAvailable`): PG L4 con `pernicious-poison` preso a L6 → **true** (controlla solo `character.level >= 2`, mai il livello della voce). Il pannello Alchimista (`AlchemistModal.tsx:751`) mostra la voce.
- C. (non provato, stessa causa, da codice) Mighty Bulwark (`pf2e-math.ts:595`, tiro salvezza Riflessi senza Destrezza con armatura bulwark) e Sure-Footed / Raise Haft (`sheetStats.ts:185,216`, CA): `hasMightyBulwark` passa per `hasFeatBySlugOrId` in `guardianSimpleFeats.ts:18`, senza livello.
- Controesempio (corretto): `hasVersatileFont`, `hasHealingHands`, `hasHarmingHands` (ora), `summonModifiers.hasFeat`.

### 4. Perché i test non lo vedono
I test dei `*SimpleFeats` costruiscono personaggi con `level` della voce uguale o inferiore a quello del PG; nessuno confronta lo stesso PG a due livelli. Lezione già nota (invariante builder), mai tradotta in un controllo meccanico.

### 5. Proposta
1. **Un solo helper** in `featSlotUsage.ts`: `getEffectiveFeats(character)` = `getActiveFeats(character)` + `(f.level ?? 1) <= (character.level || 1)`. `getActiveFeats` resta com'è (la sua testata dice che il livello è lasciato ai chiamanti perché alcuni lettori mostrano voci future di proposito, es. elenco «talenti presi» del modale).
2. **Migrazione meccanica dei `*SimpleFeats.ts`** (≈1000 siti `getActiveFeats(character).some(...)`): nei 26 file, una riga di import `import { getEffectiveFeats as getActiveFeats }` costa 26 Edit e zero modifiche ai corpi (leggibile meno: meglio rinominare in un secondo passaggio); oppure `replace_all` per file di `getActiveFeats(character)` → `getEffectiveFeats(character)` (26 Edit con `replace_all`, nessuno script di riscrittura). Anche gli helper locali (`hasFeatBySlugOrId` in guardian, `hasFeat` in druid/ranger/oracle) passano da lì.
3. **Test di regressione unico e parametrico** invece di uno per rilevatore: per ogni `has*(character)` esportato dai `*SimpleFeats.ts` che passa per `getEffectiveFeats`, un audit con una voce a livello 20 su PG L1 → false. Meglio ancora un controllo statico (audit) che segnali ogni `getActiveFeats(` nei `*SimpleFeats.ts` rimasto dopo la migrazione.
4. **Rischio da misurare prima**: i test esistenti che mettono un talento a livello > livello del PG (per comodità) diventerebbero rossi. Passo zero: cambiare l'helper, lanciare `test:all`, contare i rossi e decidere caso per caso (test scritti male vs regola violata). Non misurato in questa sessione.
5. I `get*` che calcolano numeri (dadi, PF temporanei) vanno rivisti a mano (73 usano già il livello per altro): non tutti sono sostituibili in modo meccanico.
6. Ordine suggerito: (a) helper + migrazione di `guardian`, `alchemist`, `fighter`, `champion` (i più usati da `pf2e-math`/`sheetStats`/`strikeData`); (b) audit parametrico; (c) il resto per classe, un delegato per file (regola «un solo scrittore per file»).

## Comandi eseguiti
- `npx vitest run src/utils/clericDivineFont.test.ts src/utils/gapFixes.test.ts`: 14 verdi (prima e dopo la mutazione: 1 rosso atteso).
- Script Node di sola lettura nello scratchpad (conteggi); test sonda temporaneo `src/utils/zzProbeLivello.test.ts` eseguito ed eliminato (non è nel commit).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 ...`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
- Alchimista L4 con Pernicious Poison preso a L6: il pannello Poison non dovrebbe mostrarlo (oggi lo mostra). Guardiano L4 con Shield Warfare preso a L6: il danno dello Scudo non dovrebbe salire (oggi sale). Chierico L4 con Healing Hands preso a L6: dadi d8, non d10.

## Non verificato
Suite completa; numeri dell'analisi basati su euristica di testo (ordine di grandezza); non misurato quanti test esistenti diventerebbero rossi con un filtro globale.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: audit che per ogni rilevatore `has*(character)` dei `*SimpleFeats.ts` verifica «voce a livello 20 su PG L1 → false» (regola builder), o un controllo statico dei `getActiveFeats(` residui nei `*SimpleFeats.ts` dopo la migrazione a `getEffectiveFeats`.
- Lezione nuova: sessione-cd — un `cd` in una chiamata Bash persiste anche per le successive (già in lista breve: «Un `cd` in Bash può spostare la cartella di lavoro»): non aggiunta.
