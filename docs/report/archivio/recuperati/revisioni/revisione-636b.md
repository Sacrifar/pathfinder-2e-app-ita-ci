# Revisione delta PR #636b: tabella delle evocazioni fuori dall'avvio (riserva W)

Delta fino a `764ad0d44`. Il commit di codice è `cdd14c6ac`. `6f6b6f6c3` è un merge di `lavoro/migliorie-6` senza risoluzioni nei file della PR; `764ad0d44` è solo documentazione.

**Esito: 0 alte, 0 medie, 0 basse.**

## Il problema

Nella #636 `spellHeightening.ts` (nell'avvio: tiro dei dadi) importava `getSummonRuleForSpell` da `summonRules.ts`. Questo trascinava nel blocco di avvio `creatureIndex` e `creatureSearch`, e con loro i dizionari `it.ts`/`en.ts`. Le guardie `startupClosure` e `gameDataModuleScan` erano rosse, come dice il report del delegato.

## La correzione (`cdd14c6ac`)

- **`src/utils/summonSpellTable.ts` (nuovo, senza import)** contiene `SummonNote`, `SummonSpellRule`, la tabella `rules`, `SUMMON_SPELL_RULES`, `getSummonSpellRule`, `summonSpellSlug`, `LEGACY_SUMMON_WITHOUT_TRAIT` e `getSummonRuleForSpell`. Ho confrontato il testo riga per riga con quello tolto da `summonRules.ts`: è **identico**. Stesse 15 righe della tabella, stessi `minRank`, tratti, `levelRankCap` e note, stessa eccezione legacy di Anarch e Axiom. Nessun cambiamento di comportamento.
- **`summonRules.ts`** importa i simboli dal modulo foglia e li **riesporta** (`export { … }`, `export type { … }`). I 14 lettori di `summonRules` (componenti, `summonSources`, `sheetTabs`, audit, fixture) restano invariati. Le funzioni sull'archivio delle creature restano in `summonRules`.
- **`spellHeightening.ts`** importa ora da `summonSpellTable`, con un commento che spiega perché. È l'unico modulo dell'avvio che serviva.
- **Guardie:** secondo il report, `test:guardie` era rosso prima della correzione e verde dopo (83 + 12 + 2 file), e `check:delegato` è verde (`tsc -b` 0, eslint 0).

## Rischi controllati

- **Doppia definizione:** nessuna, perché `summonRules` non ridefinisce più niente. La tabella esiste in un solo posto.
- **Cicli di import:** `summonSpellTable` non importa nulla, quindi non può crearne.
- **Il commento del modulo foglia** avverte di non spostarci le funzioni sull'archivio: protegge da una ricaduta.

## Da ricontrollare nel browser

1. **Stregone con Evoca Animale distintivo** (fixture dell'Evocatore, #636): il selettore «Evoca» offre tutti i ranghi lanciabili, come prima della correzione.
2. **Avvio dell'app a freddo:** nessun errore in console, e il tiro dei dadi di un incantesimo funziona prima di aprire qualunque evocazione.

## Comandi eseguiti

- `git log` e `git show cdd14c6ac`.
- `git grep` dei lettori di `summonRules` e del base `lavoro/migliorie-6`.
- Lettura del report del delegato.

**Non eseguito:** test, `tsc` e lint (sono revisore, niente comandi pesanti sul PC).
