# B383 — repertorio del Psichico

**Esito**: corretto, committato sul branch `claude/focused-lovelace-d0cb5f` (sopra B379+B380 e `lavoro/fase5`).

## Regola
Dark Archive Remastered, Psychic, Spell Repertoire (manuali txt, r. ~475-492): al 1° livello 1 incantesimo occulto di 1° rango e 3 trucchetti; poi «Each time you get a spell slot (see the Psychic Spells per Day table), you add a spell to your spell repertoire of the same rank. At 2nd level, you select another 1st-rank spell; at 3rd level, one 2nd-rank spell». La mente cosciente aggiunge a parte un incantesimo di 1° rango e due trucchetti (psi cantrip). Gli slot del Psichico (`PSYCHIC_PROGRESSION`) sono già 1→2 per rango: repertorio = slot.

## Modifica
- `src/data/spellSlotProgression.ts` `getSpellsKnown`: il ramo «uno per slot» dell'Evocatore vale anche per il Psichico. Prima il Psichico cadeva nella formula generica (3 per rango, 2 al rango appena sbloccato).
- Commenti obsoleti allineati: `spellSlotProgression.ts` (docblock «slots + 3») e `SpellsPanel.tsx` (il Dono è uno degli incantesimi per slot; il limite di base lo lascia fuori e lo si somma per mostrare il totale).
- Test: `src/utils/repertoireLimits.test.ts`, blocco B383 (L1 = {1:1}, L2 = {1:2}, L3 = {1:2, 2:1}, L4 = {1:2, 2:2}, L20 = 2 per ranghi 1-9 e 1 di 10°; repertorio = slot a ogni livello).

## Verifiche
- `npx vitest run` su `repertoireLimits`, `psychicMind`, `__reference__`, `summonerSpells`, `bardAudit`: 12 file, 850 test verdi.
- `npx tsc -b`: nessun errore.

## Non verificato
- Nessun controllo nel browser (la scheda Incantesimi del Psichico non è stata aperta): il limite passa da `getSpellsKnown` come per l'Evocatore.
- Il 10° rango a 1 (L19-20) segue la tabella degli slot del Psichico già presente; il testo di «Infinite Mind» non è stato riletto.
