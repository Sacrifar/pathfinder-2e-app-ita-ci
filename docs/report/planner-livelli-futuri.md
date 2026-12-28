# Planner dei livelli: scelte modificabili sopra il livello del PG

## Esito
Fatto (i tre punti coperti da test verdi). Branch `claude/k16-grantitem-fix` (worktree riserva-b3), partito da `lavoro/k16-3b`. Commit: vedi `git log` (un commit unico). Nessun push.

## File e comportamento
1. **Blocco tolto (desktop e mobile).**
   - [desktop.css](../../src/styles/desktop.css): rimossa `.choice-card.future { opacity .6; pointer-events: none }` (era il blocco vero: nessun click sulla riga). `.level-section-new.future-level` passa da opacità .5 a .7 (era .5 × .6 = .3 sulle righe) e torna a 1 su hover / focus-within: le sezioni restano distinte ma leggibili.
   - [levelSections.ts](../../src/components/desktop/levelSections.ts): `getInlineSelectState(choice, optimistic, planStale)` perde il parametro `futureLevel`; `disabled` dipende solo da `planStale`.
   - [LevelSidebar.tsx](../../src/components/desktop/LevelSidebar.tsx): tolto il quarto argomento e la classe `future` sulla riga; la classe `future-level` della sezione resta (solo aspetto).
   - Mobile: nulla bloccava già (`MobileCharacterSheet.tsx:271` mette solo la classe `future-level`, CSS `mobile-character-sheet.css:423` solo `opacity: .65`, nessun `pointer-events`); aggiunto solo un test che lo garantisce. Non toccati i pulsanti «Aggiungi» della scheda talenti mobile (limitati a `level <= character.level`, test esistente «hides Add buttons for … future»: altra schermata, non il planner).
2. **Livello dello slot.** Verificato il percorso: `buildLevelSections` chiama `onOpenSelection(tipo, level, slotIndex)` col livello della sezione (levelSections.ts ~304/346/363/444); `CharacterSheetPage` lo salva in `selectionLevel` e lo passa a `FeatBrowser characterLevel={selectionLevel ?? character.level}` (righe ~699-759), a `SkillIncreaseModal`/`LevelUpBoostModal`/`IntBonusSkillModal` (`level=`), a `handleSelectFeat` (`targetLevel`) e a `handleApplySkillIncrease`. `FeatBrowser` valuta prerequisiti con `characterAtLevel(character, slotLevel, …)` (già coperto da `FeatBrowserSlotLevel.test.tsx`). Nessun codice da correggere. Le sotto-scelte dei talenti (`PlanChoiceModal`) valutano le opzioni in `featPlanChoices.ts` a `max(entry.level, character.level)`.
3. **Effetti legati al livello attuale.** Il ricalcolo già ignora gli slot sopra il livello: nessuna correzione necessaria. Il test confronta l'INTERA scheda derivata (statistiche, abilità, competenze, salvezze, azioni, effetti…) tra il PG a livello 5 con la scelta nello slot futuro e senza.

Test:
- [LevelSidebar.test.tsx](../../src/components/desktop/LevelSidebar.test.tsx): menu in riga di livello futuro abilitato (resta disabilitato con `planStale`), `getInlineSelectState` indipendente dal livello, riga di livello futuro che chiama `onClick` (probe sull'albero React).
- [MobileCharacterSheet.test.tsx](../../src/components/mobile/MobileCharacterSheet.test.tsx): righe di livello 8 con PG 3 cliccabili e senza `disabled`/`pointer-events`.
- [plannerFutureLevelSlots.test.ts](../../src/utils/plannerFutureLevelSlots.test.ts) (nuovo): le righe dei livelli futuri aprono i selettori col livello dello slot (`generalFeat` 11, `boost10`, `skillIncrease` 15, `classFeat` 12); talento (Toughness) in slot 11, aumento al 10 e aumento di abilità al 15 scelti con PG 5 → salvati, scheda derivata identica; a livello 11/10/15 l'effetto compare; tornando a 5 sparisce e la scelta resta.

## Comandi eseguiti (con risultato)
- `npx vitest run src/components/desktop/LevelSidebar.test.tsx` → 10 verdi.
- `npx vitest run src/components/mobile/MobileCharacterSheet.test.tsx` → 26 verdi.
- `npx vitest run src/utils/plannerFutureLevelSlots.test.ts` → 5 verdi.
- `npx tsc -b` → pulito. `npx eslint` sui 5 file toccati → pulito.
- `npm run check:delegato -- --base lavoro/k16-3b --allow "…"` → vedi sotto.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole nel solo `desktop.css` perché `.level-section-new` e `.choice-card` stanno lì (planner desktop); mobile non toccato.
- Elementi toccati: `.choice-card` (riga del planner, regola `.future` rimossa), `.level-section-new.future-level` (sezione livello del planner).
- Larghezza/altezza non cambiano (si tocca solo `opacity` e `pointer-events`): non misurato: nessun browser, brief senza browser.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .level-section-new.future-level | non misurato: nessun browser (solo opacity .5 → .7) | idem, geometria invariata | n/a (planner desktop; mobile non toccato) | n/a |
| .choice-card (livello futuro) | non misurato: nessun browser (tolto pointer-events/opacity .6) | idem, geometria invariata | n/a | n/a |

## Da ricontrollare nel browser
- Desktop 1440, scheda PG livello basso: nella barra dei livelli le sezioni sopra il livello sono attenuate (.7) ma leggibili; hover/focus le porta a opacità piena.
- Desktop: clic su un talento di classe di livello futuro → si apre il FeatBrowser con il livello dello slot (talenti di quel livello selezionabili); scegliere e verificare che la scheda NON cambi statistiche; alzare il livello → l'effetto compare.
- Desktop: menu in riga di un livello futuro (es. sotto-scelta di Canny Acumen) selezionabile con mouse e tastiera.
- Desktop: aumento di caratteristica e aumento di abilità di livello futuro si aprono e salvano.
- Mobile 375: tab Costruzione, righe dei livelli futuri cliccabili (aprono la finestra di scelta), aspetto attenuato.

## Non verificato
- Nessun controllo nel browser (brief senza browser).
- Non ho inventariato tutti gli effetti del gioco: la prova sul ricalcolo copre talento con HP, aumento di caratteristica e aumento di abilità (scheda intera identica); altri meccanismi legati a feat sopra livello sono coperti dai test esistenti (`planChoices.test.ts`, `kineticistPlanChoices.test.ts`).
- Nota (esistente, non toccata): `featPlanChoices.ts:269` valuta le opzioni delle sotto-scelte a `max(entry.level, character.level)`: se il PG è di livello più alto dello slot che sta modificando, le opzioni sono quelle del livello del PG (più permissivo dello slot). Fuori dai file assegnati.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — click su righe di un componente `React.memo` senza DOM di test: probe con `.type(props)` dentro `renderToStaticMarkup`.
- Candidato strumento: nessuno.
