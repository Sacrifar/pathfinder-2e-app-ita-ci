# Report: Safe Elements e livello del PG (Pacifying Infusion)

**Esito**: fatto. Con il fixture `utente-taren-voss-kineticist-L5.json` (L5, `safe-elements` con level 14) la card Pacifying Infusion non compare piu'; a L14 compare.

## File cambiati
- `src/utils/kineticistBlast.ts`: nuovo `hasSafeElementsFeat(character)` + costante `SAFE_ELEMENTS_FEAT_IDS` (slug `safe-elements`, Foundry `_id` `ZBPRABDXeLVwxFC7`). Conta solo se `feat.level <= character.level` (stesso schema di `hasKineticistBlastFeat`).
- `src/components/desktop/ImpulsePanel.tsx`: `hasSafeElements` usa il detector (prima: solo nome via `getFeatById`, senza livello). Rimosso l'import `getFeatById` ormai inutilizzato.
- `src/utils/kineticistBlast.test.ts`: 5 test nuovi (L5 + level 14 -> false e feats[] intatto; L14 -> true, L13 -> false; featId = `_id` -> true a L14, false a L5; senza talento -> false; `_id` e slug coincidono col talento reale).

## Altri controlli nel file ImpulsePanel.tsx
Controllati tutti gli accessi a `character.feats`: elenco impulsi (gia' filtrato con `feat.level > currentLevel`) e `getBlastFeatAccess` (gia' con livello). Nessun altro controllo da correggere in questo file.

## Comandi
- `npx vitest run src/utils/kineticistBlast.test.ts`: 12/12 verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 3 file: 0 errori (resta il warning exhaustive-deps preesistente a riga ~299).
- `npm run check:delegato -- --base lavoro/k16-3b`: VERDE (area saltata, nessun `--allow`).

## Non verificato
- Non provato nel browser.
- Il livello usato e' quello salvato in `feat.level` (livello di acquisizione nel PG): se un PG ha il talento con `level` mancante vale 1.

## Da ricontrollare nel browser
- Fixture `utente-taren-voss-kineticist-L5.json` a L5: nel pannello impulsi le azioni base mostrano Base Kinesis e Channel Elements, NON Pacifying Infusion. Portando il PG a L14 la card compare.

## Lezione nuova
Nessuna (hook gia' coperti: heredoc su file del repo bloccato da B5, usare Edit).
