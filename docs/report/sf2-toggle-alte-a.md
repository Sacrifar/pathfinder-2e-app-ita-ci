# SF2 toggle alte A: Twitchy, United Assault, Rune Ward

## Esito

Fatto. Branch `lavoro/sf2-toggle-alte-a` (da `lavoro/seguiti-finali-2`), un commit, niente push. Le tre righe sono tolte da `KNOWN_MISSING` dell'audit (resta verde con 8/8). Le tre spunte compaiono nel pannello situazionale e, accese, applicano il numero (iniziativa, danno degli Strike, CA e tiri salvezza); spente no.

## File e comportamento

Frasi della `description` implementate:

- **Twitchy** (Goblin 1, APG; non nei manuali .txt, vale la description Foundry): «You gain a +1 circumstance bonus to AC and saves against hazards, and to all of your initiative rolls. If at least one of your opponents is using Deception or Diplomacy to determine their initiative, your bonus to initiative from this feat increases to +4.» Il +1 all'iniziativa era già sempre attivo (FlatModifier senza predicato); la spunta `twitchy-initiative` lo porta a +4 (circostanza, upgrade: non +5). Gruppo del pannello «Un avversario tira l'iniziativa con Inganno o Diplomazia (Nervoso)» con riga «+3 circostanza iniziativa» (la differenza che la spunta aggiunge, come Vivacious Speed / Guard's Fury).
- **United Assault** (Lost Omens Knights of Lastwall p. circa 2 talenti di classe L2, flourish): «Make a Strike. Your Strike gains a circumstance bonus to damage rolls equal to the number of other different creatures that damaged the target since the end of the target's last turn, to a maximum of a +4 circumstance bonus.» Scelta: **spunta nel pannello** (la spunta e' l'azione: si accende per quel Strike e si spegne dopo) più una scelta 1-4 (menu «Opzioni dei talenti», default 1 = base del FlatModifier). Accesa applica +N circostanza ai danni dell'arma (`damage` buff); il numero dipende dal bersaglio (quanti alleati l'hanno colpito), quindi lo sceglie il giocatore, non e' sempre attivo.
- **Rune Ward** (Runista 1, reazione, Impossible Magic): «You gain a +1 circumstance bonus to your saving throw and AC against the spell.» Trigger: sei bersaglio di un incantesimo; requisito: addestrato nell'abilità della tradizione. **Decisione: spunta (toggle), non modificatore sul tiro**: la CA non ha un tiro su cui spuntare, il bonus vale per una sola reazione contro quell'incantesimo e la tradizione dell'incantesimo la conosce solo il giocatore, quindi la spunta e' la dichiarazione «uso la reazione contro questo incantesimo» (testo del gruppo: «contro un incantesimo di una tradizione in cui sei addestrato») e si spegne a incantesimo risolto. Spenta: nessun bonus; accesa: +1 circostanza a CA e a tutti i tiri salvezza (non cumula con altri bonus di circostanza).

Codice:

- [featAdjustModifiers.ts](../../src/utils/featAdjustModifiers.ts) (nuovo): lettura degli `AdjustModifier` (upgrade/override) dei talenti dietro un toggle proprio; ricava il numero anche dal riferimento `@item.flags.system.rulesSelections.<flag>` senza parentesi graffe (United Assault).
- [recalcModifiers.ts](../../src/utils/recalcModifiers.ts) `processFeatFlatModifiers`: applica l'AdjustModifier al buff dello stesso talento (stesso slug e selettore); `strike-damage` diventa buff `damage` solo se il predicato dipende solo da toggle propri del talento (esclusi i toggle con scelta del momento tipo Discerning Strike: test `featOptionPicks` lo prova); buff di Rune Ward.
- [situationalEffects.ts](../../src/utils/situationalEffects.ts): gruppo del pannello per l'AdjustModifier senza regole sotto toggle (Twitchy), valore mostrato corretto in United Assault, gruppo di Rune Ward.
- [activeRules.ts](../../src/utils/activeRules.ts): `TOGGLE_WITH_PICK_OPTIONS = {united-assault}`: una RollOption con `suboptions` che e' anche spunta del pannello.
- [featDailyPicks.ts](../../src/utils/featDailyPicks.ts): United Assault e' una scelta del momento con default 1.
- [runeWard.ts](../../src/utils/runeWard.ts) (nuovo): rilevamento del talento e dello stato.
- `en.ts` / `it.ts`: tre etichette `situational.situation.{twitchy-initiative,united-assault,rune-ward}` (glossario: Inganno, Diplomazia, Colpire/Colpo, Reazione, addestrato; «Nervoso», «Assalto Unito», «Protezione Runica» sono i nomi gia' in `translations.ts`).
- Test: [featAdjustModifiers.test.ts](../../src/utils/featAdjustModifiers.test.ts), 15 test (iniziativa calcolata off/on = 6/9 con Percezione +5, buff +1/+4, gruppo +3; United Assault 0 off, N con N=1..4 acceso, danno reale della spada lunga +3 e accordo con `calculateDamageBreakdown`; Rune Ward CA e 3 TS +1 acceso, torna alla base spento, non cumula con altro bonus di circostanza, nessun gruppo senza il talento).

Casi limite considerati: tipo circostanza (non cumula, vince il più alto); upgrade vs override (Twitchy sale a 4, non 5; United Assault sostituisce l'1 con N); scelta mancante = default 1; spegnere la spunta riporta al valore base; talento sopra il livello non conta (lo salta il ricalcolo).

## Comandi eseguiti (con risultato)

- `npm install`, `npm run generate:pf2e-data` (worktree nuovo).
- `npx vitest run src/utils/featAdjustModifiers.test.ts`: 15/15 verdi.
- `npx vitest run situational featOption featDaily recalc activeRules characterRecalculator optional initiative damageBreakdown activeEffects featAdjust i18n archetypeLabels`: 51 file, 634 test verdi (inclusi audit toggle 8/8, `featOptionPicks`, `situationalToggles.*`, `barbarianGuardsFury`).
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: VERDE.

## Da ricontrollare nel browser

- Scheda Goblin con Twitchy: pannello situazionale, spunta «Un avversario tira l'iniziativa con Inganno o Diplomazia (Nervoso)», riga «+3 circostanza iniziativa»: accesa, l'iniziativa mostrata e tirata sale di 3 (totale +4 dal talento); spenta torna a +1.
- Scheda con Assalto Unito (Guerriero, livello 2+): nel pannello spunta «Colpisci con Assalto Unito…» e nel riquadro «Opzioni dei talenti» il menu 1-4; scegliere 3, accendere: il danno dell'arma (riga danni e tiro) aumenta di 3; spegnere: torna com'era.
- Scheda Runista con Protezione Runica: spunta «Reazione Protezione Runica…»: accesa, CA e i tre tiri salvezza +1; spenta torna come prima.

## Non verificato

- Nessun browser aperto (non richiesto): resa grafica del pannello e dei menu non vista.
- Suite completa non lanciata (solo i test pertinenti, come da regole).
- Twitchy: il testo non e' nei manuali .txt (Advanced Player's Guide mancante): fa fede la description Foundry.
- Rune Ward: il requisito «addestrato nella abilità della tradizione» non e' controllato dal codice (la spunta e' la dichiarazione del giocatore); non c'e' un blocco se non e' addestrato in nessuna delle quattro.
- Strike a distanza: il buff `damage` di United Assault vale anche per le armi a distanza (il talento dice Strike, corretto).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: bug preesistente trovato, **non toccato** (fuori brief): le opzioni `toggleable: 'totm'` senza predicato (`origin:type:hazard` di Twitchy) entrano sempre nei roll options, quindi il +1 circostanza a CA e tiri salvezza di Twitchy («contro i pericoli») e' sempre applicato ora. Contro la regola «target-dependent: spunta sul tiro, non sempre attivi». Controllo che lo vedrebbe: un audit che elenchi i FlatModifier con predicato solo su un'opzione `totm` e risultano nei buff sempre attivi (stesso schema probabile per altre ascendenze/talenti con `origin:*`/`target:*` totm).
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — riga aggiunta (redirect dell output fuori dal worktree).
