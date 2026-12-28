# SF2 aure: due rilievi bassi della revisione

## Esito
Fatto. Branch `lavoro/sf2-aure-rilievi` (da `lavoro/seguiti-finali-2`, aba731a7f).

## File e comportamento
- `src/utils/auraSelfEffects.ts`:
  - `auraEffectLevel` ora è esportata; un `level` testuale numerico («1») vale come numero (troncato); una formula non risolvibile («@foo») resta `undefined`.
  - `deriveAuraSelfRules`: il livello non risolvibile scarta solo gli effetti le cui regole contengono `@item.level` (motivo «aura level formula the sheet cannot resolve»); gli effetti che non lo leggono (es. Resistance fissa) restano, senza sostituzione.
  - Regola Foundry rispettata: `aura.level` sostituisce il livello dell'effetto trasmesso (actor/base.ts); `@item.level` esiste solo nelle formule che lo scrivono, un effetto fisso non ne dipende.
- `src/utils/auraSelfEffects.test.ts`:
  - 4 test nuovi (livello «1» + Resistance fissa 5 → presente; «1» + floor(@item.level/2) → `floor(1/2)` = 0; «@foo» + fisso → presente; «@foo» + @item.level → scartato).
  - Il test delle Porte: Water Gate passa da `deriveAuraSelfRules` (valore della regola derivata). Fire Gate (aura `affects: enemies`, formula con l'origine) e Wood Gate (TempHP non applicato) non producono regole proprie per decisione di dati, quindi non possono passare da `deriveAuraSelfRules`: usano la stessa `auraEffectLevel` di produzione (non più la sostituzione scritta a mano) e il test asserisce anche i motivi di scarto («affects enemies», «TempHP»).

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/auraSelfEffects.test.ts src/utils/kineticistAuraJunctionSelf.test.ts`: 31 test verdi.
- tsc, eslint, check:delegato: vedi sotto (aggiornato a fine lavoro).

## Da ricontrollare nel browser
Niente (solo logica, coperta da test).

## Non verificato
Suite completa (compito di coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna.
