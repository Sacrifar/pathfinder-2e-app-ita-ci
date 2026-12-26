# Revisione PR #649: stampa, «Repertorio N/limite» senza le potenziate in automatico (n274-B1)

- **Branch:** `claude/fix-stampa-repertorio-potenziati` (`5b82d8b99`, un commit), base `lavoro/migliorie-6`.
- **File di codice:**
  - `src/utils/printSpells.ts` (campo `knownCount`);
  - `src/utils/printSpellPage.ts` (intestazione e righe vuote usano `knownCount`).
- **Test:** `printSpellPage.test.ts` (+1 caso) e il nuovo `printRepertoireCount.test.ts` (2 casi).

**Esito: 0 alte, 0 medie, 0 basse.**

## Conteggio: stampa e pannello
- **Pannello.** In `SpellsPanel.tsx:872-879`, `renderSpellLevelGroup` calcola `emptySlots = limit - spells.length - repertoireExtras`. `repertoireExtras` sono i potenziati di quel rango che stanno in `heightenedSpells` con `heightenedLevel === level`; per gli spontanei il ramo `prepared` non conta.
- **Stampa.** In `printSpells.ts:221-223`, `knownCount = knownHere.length + heightenedHere.filter(r => sc.heightenedSpells?.some(h => h.spellId === r.spell.id && h.heightenedLevel === rank)).length`.
- **Stesse fonti.** `knownHere` viene da `groupSpellsByRank(getValidKnownSpellIds)`, `heightenedHere` da `getSpontaneousHeightenedSpells` sugli stessi noti, e il limite da `getSpellsKnownLimits` con fallback sugli slot. Il conteggio è identico a quello del pannello.
- **Cosa vede chi stampa.** Le potenziate in automatico (distintivi, sacri innalzati da sé) restano in `spells`, quindi stampate, ma non tolgono righe vuote. `knownCount` esiste solo con `knownLimit`; i preparati e i blocchi di dedica restano come prima (`?? rb.spells.length`).

## La scelta sui gratuiti, verificata sulle regole (Book of the Dead)
- **Reanimator Dedication** (Book of the Dead, riga 2017 del .txt): «If you're a spontaneous spellcaster with *animate dead* in your repertoire, it becomes a signature spell in addition to your usual signature spells».
  - La firma in più richiede che l'incantesimo sia già nel repertorio, cioè imparato con un posto normale. Il talento non aggiunge nulla al repertorio.
  - Quindi Evoca Non Morto occupa il posto del suo rango base. Le sue versioni potenziate in automatico, come per ogni distintivo, non occupano posti.
  - La scelta del delegato è corretta.
- **Sacred Spells** (riga 1417 e seguenti), secondo beneficio: «add two of the spells from the list of sacred spells to your repertoire. They are signature spells for you, in addition to your normal signature spells».
  - «Add to your repertoire» li aggiunge in più. Nel codice `getSpellsKnownLimits` (`spellListData.ts`, nel ciclo su `getSacredPicks`) alza di 1 il limite del rango di ogni sacro scelto. Il sacro conta lì e si compensa (+1 posto, +1 occupato), quindi il risultato netto è «in più», come vuole la regola.
  - Le versioni innalzate da sé ai ranghi superiori non contano, coerente con «signature spell».
  - La scelta del delegato è corretta.
- **Perché `getCountedSignatureSpells` qui non serve.** Risponde a «occupa un posto da distintivo?», non a «occupa un posto del repertorio?». Usarlo nella stampa avrebbe tolto Evoca Non Morto dal conteggio del 1° rango, contro la regola.

## Test
- `printSpellPage.test.ts`, caso nuovo: ai ranghi 2 e 3 ci sono un distintivo che si potenzia da sé più un imparato (Fear potenziato al 2°, Palla di Fuoco al 3°). Atteso `1/limite` e `limite-1` righe vuote. Il delegato l'ha visto rosso prima del fix (`2/4`).
- `printRepertoireCount.test.ts`:
  - il sacro innalzato al 2° è stampato con repertorio `0/limite` e righe vuote piene;
  - Rianimatore con `1/limite` al 1° e `0/limite` al 2°, con l'incantesimo stampato.
  - Sono stati scritti dopo il fix, ma la regola che fissano è quella verificata sopra.

## Note (non rilievi)
- Pannello e stampa confrontano `h.spellId === <id risolto>`. Secondo il commento in `signatureSpellRules.ts`, `heightenedSpells` può tenere anche lo slug del nome: in quel caso un potenziato imparato non conterebbe né nel pannello né nella stampa. Le due superfici restano comunque allineate e la condizione c'era già nel pannello. Non ho verificato se qualche percorso scrive davvero lo slug in `heightenedSpells`: se capita, va in lista come fuori lista unico per entrambe.
- Il report del delegato dichiara test:guardie e check:delegato «da fare».

## Comandi eseguiti
- `git diff origin/lavoro/migliorie-6...origin/claude/fix-stampa-repertorio-potenziati` e `git show` di `printSpells.ts`, `SpellsPanel.tsx`, `spellListData.ts` e dei test, in sola lettura.
- Grep su Book of the Dead per Sacred Spells e Reanimator Dedication.
- Nessun test lanciato (revisione in sola lettura).

## Da ricontrollare nel browser
1. SS1 (`SS1-bardo-incantesimi-sacri-L8`), stampa: al rango 2 «Repertorio 0/3» con 3 righe vuote, e il sacro innalzato è ancora stampato.
2. SS1, pannello incantesimi: al rango 2 le righe vuote sono le stesse della stampa (3).
3. Fixture REA1 o REA2 spontanea (Stregone Rianimatore), stampa: Evoca Non Morto conta al 1° rango ed è stampato potenziato ai ranghi superiori senza togliere righe vuote.
4. Uno Stregone con un incantesimo imparato potenziato (in `heightenedSpells`): quel rango lo conta, sia in stampa sia nel pannello.
