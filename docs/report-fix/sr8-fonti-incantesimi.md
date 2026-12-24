# SR8 — Fonti di incantesimi (B419, B092), lotti 1 e 2

Branch di lavoro: worktree dedicato, base `lavoro/seguiti-registro` (15f97dad). Nessun push.

## Passo 0 — la regola dal manuale (Player Core, `PF 2e - Player Core.txt`)

Il manuale **smentisce in parte l'ipotesi del coordinatore** ("competenza UNICA per il personaggio"): tradizione, caratteristica E grado possono variare per fonte.

- **Riga 31019-31024** (cap. Regole, "Spell Attack Rolls", p. 403): chi può lanciare incantesimi ha un grado di competenza per l'attacco; parafrasi: come la caratteristica, anche questo grado può variare da un incantesimo all'altro se si hanno incantesimi da più fonti. Citazione: «may vary from one spell to another if you have spells from multiple sources».
- **Riga 31006-31017** (stesso paragrafo): con incantesimi da più fonti o tradizioni si usano caratteristiche diverse per fonte; esempio della nana chierica con Stonewalker: Carisma per l'innato divino, Saggezza per gli incantesimi da chierica.
- **Riga 22875-22882** (cap. Incantesimi, "Focus Spells", p. 298): avere Punti Focus da più fonti non cambia la tradizione degli incantesimi (domini divini e ordini druidici restano ciascuno nella propria); si usa la caratteristica determinata dalla fonte dell'incantesimo focus.
- **Riga 22951-22956** (Innate Spells): ottenuto un incantesimo innato si diventa addestrati in attacco e CD, esperti dal 12°; Carisma salvo diversa indicazione della fonte.
- **PC2 riga 11646** (Blessed One Dedication): gli incantesimi devozione sono divini, "trained in spell attack modifier and spell DC", Carisma.
- **PC2 riga 7321, 8209...**: i rialzi di classe sono formulati come "le tue competenze di attacco/CD degli incantesimi" (della classe che li dà).

Cosa il manuale NON dice: se il grado più alto di una fonte si estende alle altre. Il codice storico (`innateSpellStats.ts`, commento in testa) applica il massimo agli innati; l'ho **lasciato com'è** (cambiarlo sposterebbe numeri oggi mostrati) e l'ho scritto qui come decisione eventuale per il coordinatore. Per le fonti focus/devozione il grado è quello proprio (addestrato) più Perfect Ki per l'occulto.

## Lotto 1 — registro delle fonti (nessun numero mostrato cambia)

- Nuovo [spellSources.ts](../../src/utils/spellSources.ts): `getSpellSources(character)` (derivato, mai salvato), `getTraditionProficiency(character, tradition)`, `getFocusSpellSource(character, spellId)`. Fonti: `class` (blocco, solo se la classe lancia con slot, Campione/Ranger, Monaco con qi), `archetype:<slug>` / `apparition` (voci), `devotion:<talento>` (DEVOTION_SPELL_SOURCES), `focus-feat:<talento>` (ARCHETYPE_SPELL_FEATS con tradizione propria, es. Holy Bloom Sag, Perfect Ki occulto), `innate:<tradizione>:<car>`. Perfect Ki alza solo le fonti occulte.
- [spellStats.ts](../../src/utils/spellStats.ts): nuova sorgente `{ kind: 'source', source }` per `getSpellcastingStats` (numeri di una fonte del registro). Le tre sorgenti esistenti non cambiano.
- Prova di parità (spellSources.test.ts): per ogni caso (incantatore di classe, voci di dedica/apparizione, innati a livello 5 e 12, Campione 9, Monaco con qi, Ranger) `getSpellcastingStats({kind:'source'})` = `getSpellcastingStats` della sorgente di oggi (`class` / `archetype` / `innate`) e = `getInnateEntryStats`. Test sulle fonti dei focus: Lay on Hands → divino/Car/addestrato; Holy Bloom → divino/Sag; qi del Monaco → classe, divino/Sag, grado di classe.

## Lotto 2 — B419 e B092

- **B419** (`recalcSpells.ts` `processInnateSpells`): con una dedica che dà devozione (Blessed One...) gli innati non riscrivono più il blocco unico; il blocco torna al neutro (`neutralCastingEntry`: arcano/Car/addestrato, o i valori della classe solo-focus), anche per una scheda salvata sporca dal bug (arcano/esperto al 12°). Gli innati-soli (nessun'altra fonte) mantengono la riscrittura: lì il blocco COINCIDE con l'unica fonte e `innateStatsMatchHeader` ci conta. Risultato su Guerriero 12 + Blessed One + Efreeti Magic: Lay on Hands `divine/cha/trained`, innato `arcane/cha/expert` (prima il blocco leggeva `arcane/expert` per Lay on Hands).
- **B092**: Perfect Ki (`PERFECT_KI_RANK`) alza esperto/maestro solo le fonti occulte nel registro: Guerriero con Holy Bloom (divino, Sag, addestrato) + Perfect Ki Expert → divino addestrato, occulto esperto; Monaco con qi + Perfect Ki → qi divino/Sag (grado di classe), Perfect Ki occulto/Car. **La riscrittura del blocco occulto (recalcSpells.ts, Perfect Ki) l'ho lasciata**: vale per chi ha solo quella fonte occulta (blocco = fonte) e i test `seguitiR1` la verificano; nel caso a più fonti il numero giusto lo dà il registro, non il blocco.
- Test (spellSources.test.ts): B419 (fonti, blocco invariato rispetto a "solo Blessed One", ricalcolo ripetuto stabile, innato-solo invariato a 5 e 12, scheda sporca ripulita), B092 (Guerriero, Monaco 8 e 10, innato occulto Awakened Jewel), B417 (Monaco senza qi + innato resta addestrato, stabile).

## Verifiche

- `npx vitest run` su tutti i test di `src/utils` con «spell», «innate» o «focus» nel nome: 42 file, 480 test verdi. Inoltre spellSources, focusOnlyCastingRank, innateSpellStats, spellStats, seguitiR1: 5 file, 80 test verdi. Test di archetipi/recalc/seguiti/audit (`archetype|dedication|seguiti|audit|recalc`): 39 file, 529 test verdi.
- `npx tsc -b` pulito; eslint sui file toccati pulito.

## NON fatto / NON verificato

- Lotto 3 (UI: intestazione focus per fonte, `SpellRow`, strisce) non toccato: oggi l'intestazione legge ancora il blocco (neutro per Lay on Hands: arcano/Car/addestrato; la tradizione mostrata resta arcana come già per il solo Blessed One). I numeri giusti li dà `getFocusSpellSource`.
- Non toccati: `recalculateSpellcastingProficiency` (doppia chiamata), `applyCustomSpellProficiency`, prerequisiti (lotto 4).
- Non verificata nel browser nessuna schermata.
- La regola "il grado più alto vale per gli innati" resta quella storica (non confermata né smentita dal manuale).

## Da ricontrollare nel browser

- Scheda Guerriero 12 con Blessed One Dedication + Efreeti Magic, tab Incantesimi (intestazione) e sottotab Focus/Innati, a 1440 e 375 px: l'intestazione mostra ora il blocco neutro (arcano/Car/addestrato) invece di arcano/esperto; la striscia degli innati mostra Car/esperto. (Il pieno effetto per Lay on Hands arriva col lotto 3.)
- Monaco con qi + Perfect Ki (Student of Perfection): nessuna variazione attesa nei numeri mostrati.
