# B379 + B380 — repertorio degli incantatori spontanei

Esito: **fatto**. Oracolo e Stregone hanno il repertorio «uno per slot» (Player Core 2, Spell Repertoire r. 8096 / 9027) e il 10° rango a 2 (Oracular Clarity, Bloodline Paragon). Le known L5-4-A e L5-4-B sono tolte e il ratchet è verde senza di esse.

## Cosa è cambiato

- `src/data/spellSlotProgression.ts` (`getSpellsKnown`, non `src/utils` come scritto nel brief): il 10° rango vale 2 per Bardo, Stregone e Oracolo (B380; prima solo Bardo). Tolto il blocco di commenti/`if` vuoto che lo lasciava aperto.
- `src/utils/sorcererBloodlineSpells.ts`: nuova funzione pura `getBaseRepertoireLimits(character)` = `getSpellsKnown` + 1 per ogni rango 1-9 senza Dono, solo per Stregone e Oracolo. Motivo: il Dono è uno degli incantesimi «uno per slot», quindi il totale (scelti + Dono) deve restare uguale agli slot; i misteri hanno il Dono solo ad alcuni ranghi (Fiamme: 1°, 2°, 3°), il lignaggio a tutti. Il Dono si somma ancora sopra nel chiamante (nessun doppio conteggio, nessuna modifica alla somma in `SpellsPanel`).
- `src/components/desktop/SpellsPanel.tsx` e `src/utils/__reference__/readSheet.ts` (quest'ultimo non elencato nel brief, ma ricomponeva la stessa formula): usano `getBaseRepertoireLimits` al posto di `getSpellsKnown`.
- `specs/oracle.ts`, `specs/sorcerer.ts`: tolte le `known` e i commenti relativi.
- `docs/BUG-REGISTRO.md`: B379 e B380 corretti. `docs/LEZIONI-AGENTI.md`: una riga.

## Prove

- `src/utils/repertoireLimits.test.ts` (nuovo, 10 test): Fiamme L10 base `{1:3,2:3,3:3,4:4,5:4}` e totale `{1..5: 4}`; L9 rango 5 = 3; L20 ranghi 1-9 = 4 e rango 10 = 2; Cosmo (Doni non consecutivi) e tutti gli otto misteri provati, ogni livello 1-20: totale = slot di ogni rango 1-9; Stregone Aberrante L20; Bardo L9 invariato `{1:3,2:3,3:3,4:3,5:2}`; rango 10 = 2 a L19/L20 per Bardo, Stregone, Oracolo.
- `npx vitest run` su `__reference__/specs`, `referenceCharacters.test.ts`, `levelRoundTrip.test.ts`, `repertoireLimits`, `bardAudit`, `summonerSpells`, `sorcererBloodlineSpells`, `spellSlotsRecalc`: 7 file, 626 test verdi.
- `npx tsc -b` pulito; `npx eslint` sui 7 file toccati pulito.
- `npm run check:delegato -- --base lavoro/fase5`: VERDE (tsc 0 errori, eslint 0 su 7 file, i18n allineata, dati intatti; controllo d'area saltato per mancanza di `--allow`).

## Non verificato / note

- Psychic e altri spontanei a ranghi 2/2 non sono toccati (la formula 3 per rango del Psichico è un tema a parte, fuori dal brief: lo segnalo, non l'ho verificato sul manuale).
- Stregone senza lignaggio scelto ora mostra il repertorio pieno (4) invece di 3: coerente con «uno per slot», ma è un cambio visibile.
- Talenti che cambiano il repertorio (Faceless Trickster, Polymath, Crossblooded, Mental Evolution) non sono toccati: sommano sopra come prima.

## Da ricontrollare nel browser

- Scheda Oracolo (mistero Fiamme) L10: nel pannello Incantesimi il limite del repertorio ai ranghi 4 e 5 è 4, ai ranghi 1-3 è 4 (3 scelti + Dono); a L9 il rango 5 è 3; a L20 rango 10 = 2.
- Scheda Stregone (lignaggio Aberrante) L20: ranghi 1-9 a 4, rango 10 a 2; nessun rango mostra un limite superiore agli slot.
