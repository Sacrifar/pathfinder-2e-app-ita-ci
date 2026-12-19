# SR13: approssimazioni dei prerequisiti (B205) e limite slot-occupante (B271)

Branch: `claude/heuristic-joliot-74e88f` (partito da `lavoro/seguiti-registro`). Coordinatore: Coord-B.

## Esito

| Punto | Esito |
|---|---|
| 1. Jalmeri sempre soddisfatto | **Corretto**: il ramo narrativo non blocca ma ora compare come prerequisito "da verificare" (warning) |
| 2. Rango arma "massimo" / rango incantesimo "unico" | **Già corretto in main** (vedi sotto); aggiunti i test di prova mancanti |
| 3. Limite slot-occupante (B271 LOW-1) | **Non fatto, documentato**: richiede UI (FeatBrowser) e un contratto di "slot aperto" non presente (vedi sotto) |

## Punto 1: Jalmeri Heavenseeker Dedication

Frase della description/prerequisito (JSON `jalmeri-heavenseeker-dedication`): prerequisito
«Student of Perfection Dedication, or you've trained with a champion of the Challenge of Sky and Heaven».
La scheda non ha dati su "essersi addestrato con un campione": quel ramo non può essere verificato.

Prima: `parseAndCheckPrereq` rispondeva `met: true` senza alcun avviso su qualunque frase `..., or you've trained with ...`, anche per un PG senza la dedica (nessuna traccia nel picker).
Ora (`src/utils/prereqValidator.ts`, inizio di `parseAndCheckPrereq`): il ramo valutabile (`student of perfection dedication`) viene controllato davvero;
- se è soddisfatto: nessun avviso;
- altrimenti: `met: true` (il talento resta selezionabile) + `warnings: [<frase originale>]`, cioè "da verificare" come gli altri prerequisiti non valutabili.
Il pattern è stato aggiunto anche a `NARRATIVE_PREREQ` così l'audit lo classifica come narrativo (non "non riconosciuto").

Prove (`src/utils/prereqSpellWeapon.test.ts`):
- PG senza Student of Perfection Dedication: `met` true, `warnings` = [frase], nessun `unmet`;
- PG che ha la dedica: `met` true, nessun warning.

Non toccato: `member of …` (Ulfen Guard ecc.) resta accettato in silenzio; è nell'allowlist `VACUOUS_BY_NATURE` dell'audit con motivo esplicito. Se si vuole mostrarlo come "da verificare" è la stessa modifica (una riga) ma cambia l'audit: lo lascio alla decisione del coordinatore.

## Punto 2: rango arma e rango incantesimo

Letto il codice: l'approssimazione descritta in B205 non esiste più.
- Armi: `checkRankedListPrereq` (`caso 'weapon'`) filtra le proficiency per **categoria** del termine (`simple`/`martial`/`advanced`/`unarmed`, più `all`), non prende il massimo; `checkWeaponPhrasePrereq` valuta per arma/gruppo con `getWeaponProficiencyIndexForWeapon`. Il "massimo" resta solo per le frasi che significano davvero "qualsiasi arma" ("expert strikes", "master proficiency in a weapon").
- Incantesimi: `checkSpellcastingPrereq` legge gli slot reali di tutte le fonti (`highestSlotRank`), non un rango unico.

Test aggiunti per fissare i casi del brief (`prereqSpellWeapon.test.ts`):
- PG esperto solo in armi semplici (anche maestro semplice, marziale addestrato): «expert in martial weapons» **non** soddisfatto; esperto marziale: soddisfatto;
- PG con slot di rango 1-2: «ability to cast 3rd-rank spells» non soddisfatto; con slot di rango 3: soddisfatto.
Residuo noto (già documentato nel codice): «your order's favored weapons» (Hellknight) e «the weapon you chose for …» non hanno dati sulla scheda.
Il lotto 4 degli incantesimi per fonte (sr7) potrà rendere il rango per-fonte; ho lasciato `checkSpellcastingPrereq` invariato.

## Punto 3: limite slot-occupante (non fatto)

LOW-1 (`docs/ux-reports/qa-v8-R4-V4.md`): con Dedizione del Mago a L8 nello slot archetipo di L8, aprendo quello stesso slot «Arcana di Base» e «Lancio di Incantesimi Base del Mago» risultano selezionabili, perché il talento che occupa lo slot conta come posseduto (idem Ampiezza Arcana con Basic Wizard Spellcasting).

Perché non l'ho chiuso qui:
- La causa non è in `prereqValidator.ts`: il picker valuta il PG con `characterAtLevel(character, slotLevel)` ([characterAtLevel.ts](../../src/utils/characterAtLevel.ts)), che tiene tutti i talenti con livello ≤ livello dello slot, quindi anche quello dello slot aperto; il validatore non sa quale slot è aperto.
- Servirebbe: (a) un parametro opzionale di `characterAtLevel` per escludere i talenti dello slot aperto (`slotType` + `level`), (b) che `FeatBrowser.tsx` lo passi (deriva `slotType` da `filterCategory`/`archetypeOnly`; oggi ricava il livello solo da `characterLevel`) e lo stesso in `featPlanChoices.ts` (riga 274). Il brief esclude la UI.
- Rischi da valutare prima: più slot dello stesso `slotType` e livello (archetipo gratuito + normale), il flusso "sostituisci la dedica" (`FeatBrowser` consente sempre la dedica per sostituzione), e i test di `FeatBrowserSlotLevel`.
Proposta: lotto piccolo dedicato (characterAtLevel + FeatBrowser + featPlanChoices + 2-3 test), con prova: PG con Dedizione del Mago nello slot archetipo L8 → aprendo quello slot «Arcana di Base» NON selezionabile; con la dedica in un altro slot (L4) sì.

## File toccati
- `src/utils/prereqValidator.ts` (ramo "or you've trained with", `NARRATIVE_PREREQ`)
- `src/utils/prereqSpellWeapon.test.ts` (test nuovi)
- `src/audit/prerequisites.audit.test.ts` (helper collegato: tolta la voce `VACUOUS_BY_NATURE` di Jalmeri, ora non più "silenziosa")

## Verifiche
- `npx vitest run` su prereq*, FeatBrowser*, featPlan*, dedication*: 40 file, 562 test verdi.
- Audit prerequisiti (`vitest.audit.config.ts`): 7/7 verdi (il ratchet era rosso finché Jalmeri non è stato reso narrativo).
- `npx tsc -b` pulito; eslint sui 3 file pulito.

## Da ricontrollare nel browser
- Scheda di un PG senza Student of Perfection Dedication, picker talenti archetipo, «Jalmeri Heavenseeker Dedication» a 1440 e 375 px: selezionabile e con l'avviso di prerequisito "da verificare" accanto al testo del prerequisito (non rosso/bloccante).
