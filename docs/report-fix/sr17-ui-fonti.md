# SR17 — UI delle fonti di incantesimi (lotto 3 di SR7, punti 5 e 6)

Branch: worktree dedicato, base `lavoro/seguiti-registro` (5e897f3e, SR8+SR8b). Nessun push.
Regola di riferimento: Player Core p.403 / p.298 (tradizione, caratteristica e grado per fonte), come in `sr8-fonti-incantesimi.md`.

## Esito

I 3 punti sono fatti, con una funzione pura per ognuno (nuovo [spellPanelStats.ts](../../src/utils/spellPanelStats.ts)) e i test sotto.

1. **Intestazione e tiri dei focus per fonte.** `getFocusSpellStats(character, spellId)` = numeri della fonte che concede il focus (`getFocusSpellSource` → `getSpellcastingStats({kind:'source'})`); senza fonte, il blocco come prima. `getFocusStatsGroups` raggruppa i focus per fonte.
   - `SpellsPanel.tsx`: la tab Focus mostra una striscia per fonte (`Incantesimi focus (Divina) | Car +x | Attacco | CD | Grado`, stesso stile `innate-stats-strip`, nessuna stringa nuova: `stats.focusSpells` + `traditions.*`). La finestra dadi di una riga focus (`handleOpenDiceBoxForSpell`, `castSource 'slot'` con spell in `focusSpells`) usa gli stessi numeri; il modificatore per i danni «0 = modificatore» (Ancient Dust) e il dettaglio dell'incantesimo (`keyModForSpell`) idem; in `SpellRow.tsx` la colonna danno dei focus legge la caratteristica della fonte.
   - Prova: Guerriero 12 + Blessed One + Efreeti Magic → Lay on Hands `divine/cha/trained` (+14 di competenza, non +16 dell'innato esperto); il blocco neutro non viene più usato per il focus. Due fonti focus (Blessed One Car + Holy Bloom Sag) → due righe con la loro caratteristica.
2. **Innati con la tradizione nei 3 punti di `SpellsPanel.tsx`.** Finestra dadi (`innateEntry.tradition`) e striscia con caratteristica propria (`own.tradition`) la passano; la striscia generica ora usa `getInnateStripRows`: una riga se tutte le tradizioni danno lo stesso grado, una riga per grado (con le tradizioni tra parentesi) se differiscono.
   - Prova: Guerriero 10 + Blessed One + innato occulto + Perfect Ki Expert → riga occulta esperta, riga divina addestrata; `getSpellcastingStats({kind:'innate', tradition})` coincide con la riga. Monaco 10 con qi + Perfect Ki: occulto esperto e, per la regola storica «grado più alto del personaggio» per gli innati, anche il divino è esperto (grado di classe), quindi una sola riga.
3. **`SpellRow.tsx`: incompatibilità di tradizione dalla fonte della riga.** `spellRowTraditionMismatch` / `spellRowTradition`: per una riga focus la tradizione è quella della sua fonte, non `spellcasting.tradition`; il flag resta confinato dove il blocco appartiene a una dedica (`archetypeCasting`), come prima.
   - Prova: con blocco arcano di dedica, un focus divino con elenco di tradizione divino non è segnato (prima sì: arcano ≠ divino); lo stesso incantesimo in una riga normale del blocco resta segnato; Guerriero 12 senza blocco di dedica non segna mai Lay on Hands. Nota: Lay on Hands reale ha `traditions: []`, quindi non viene mai segnato nemmeno col vecchio codice; il test usa un incantesimo con tradizione divina per provare il cambio.

## Analisi richiesta: Magus e Eldritch Shot

`magusSpellstrikeStrike.ts` (`getMagusSpellDC`) legge `spellcasting.keyAbility/proficiency` ed `eldritchShotStrike.ts` (`entryDC` sul blocco principale e sulle voci di dedica). Non toccati. Il blocco neutro (arcano/Car/addestrato di un non incantatore con Blessed One…) non li raggiunge: il Magus lancia con slot propri (il blocco è la sua fonte di classe), Eldritch Shot legge solo gli incantesimi del blocco (conosciuti/preparati) e le voci di dedica con i numeri propri, mai focus né innati. Nessun effetto dal blocco neutro, quindi nessuna correzione necessaria.

## File

Nuovi: `src/utils/spellPanelStats.ts`, `src/utils/spellPanelStats.test.ts` (12 test), questo report. Modificati: `src/components/desktop/SpellsPanel.tsx`, `src/components/desktop/SpellRow.tsx`. Esclusi come da brief: `recalcSpells.ts`, `prereqValidator.ts`, i18n (nessuna stringa nuova).

## Verifiche

- `npx vitest run` su spellPanelStats, spellSources, innateSpellStats, spellStats, focusOnlyCastingRank, seguitiR1, archetypeSpellFlags: 7 file, 123 test verdi.
- `npx tsc -b` pulito; eslint sui 4 file toccati pulito.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE (residui, stili, i18n, dati, tsc 0 errori, eslint 0 problemi; area saltata: nessun `--allow`). Commit 8637a5ce sul branch del worktree.
- Suite completa NON lanciata (spetta al coordinatore sullo stato integrato).

## NON verificato

- Nessuna schermata nel browser (vietato dal brief). Le funzioni pure sono provate; il cablaggio JSX (strisce, `keyModForSpell`) è provato solo da tsc/eslint.
- `renderSpellStatsHeader` (intestazione della tab Classe) legge ancora il blocco: è corretto per la fonte di classe; non cambiata di proposito.
- L'intestazione della tab Incantesimi della scheda mobile (se diversa da `SpellsPanel`) non è stata cercata: da controllare con il giro QA (`MobileCharacterSheet`/pannelli mobili che leggano `spellcasting.tradition`).

## Decisioni

- Nuova striscia nella tab Focus (prima non c'era alcuna intestazione numerica lì): scelta mia, riusa le stringhe esistenti; si può togliere se si preferisce solo il tiro corretto.
- Nelle righe innate con grado uguale tra tradizioni resta una striscia unica senza etichetta di tradizione (aspetto di prima per chi non ha mix).

## Da ricontrollare nel browser

Desktop 1440 px e mobile 375 px:
- Guerriero 12 con Blessed One Dedication + Efreeti Magic: tab Incantesimi → sottotab Focus: una striscia `Incantesimi focus (Divina)` con Car, grado addestrato, attacco/CD = Car + 14 (non esperto); clic su Lay on Hands apre i dadi con gli stessi numeri; sottotab Innati: striscia arcana Car esperto (grado 12°) invariata; nessun avviso di tradizione incompatibile.
- Monaco con Qi Spells + Student of Perfection + Perfect Ki Expert (+ un innato occulto e uno divino): tab Incantesimi → Innati: striscia occulta esperta; con grado di classe uguale una striscia sola; sottotab Focus: striscia divina Sag con il grado di classe.
- Guerriero 10 con Blessed One + innato occulto + innato divino + Perfect Ki Expert: Innati → due strisce (occulta esperta, divina addestrata).
