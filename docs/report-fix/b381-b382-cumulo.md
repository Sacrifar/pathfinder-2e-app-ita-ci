# B381 + B382: cumulo per tipo (fase 5, da L5-C1)

## Esito
Corretti entrambi. Non committato (lo fa il coordinatore). File toccati: `src/utils/sheetStats.ts`, `src/utils/__reference__/stacking.test.ts`, `docs/BUG-REGISTRO.md`, questo report. (`recalcModifiers.ts`: solo un commento, la mappatura è invariata, vedi sotto.)

## B381: Eroismo e `skill-check` sulle abilità addestrate
- Causa: l'effetto Eroismo arriva come buff con selettore `skill-*` (`FEAT_SELECTORS` in `recalcModifiers.ts` mappa `skill-check` → `skill-*`) e `calculateSkills` (`sheetStats.ts`) applicava ogni `skill-*` solo alle abilità non addestrate (pensato per Improvvisazione Senza Addestramento): Eroismo dava +0 ad Atletica/Acrobazia addestrate.
- Fix (in `calculateSkills`): la restrizione «solo non addestrate» vale ora solo per il buff di Improvvisazione Senza Addestramento (`source === 'feat:Untrained Improvisation'`); ogni altro buff `skill-*` (Eroismo, bonus personalizzato «tutte le abilità», effetti della libreria) vale su tutte le abilità e si cumula per tipo con `combineSelectedBuffs`.
- Perché non nella mappatura dei selettori: cambiare `skill-check` → `skill-check` in `mapFlatModifierSelector` (provato) rompe `swashbucklerFixes.test.ts` (Stylish Combatant cerca `skill-*` tra i selettori dei modificatori opzionali), file fuori area. Il fix in `calculateSkills` non tocca nessun altro lettore.
- Effetto collaterale voluto: un bonus personalizzato «Tutte le abilità» (`skill-*`) prima valeva solo sulle non addestrate, ora su tutte (è ciò che dice l'etichetta).

## B382: scudo alzato + bonus di circostanza alla CA
- Causa: `getAC` (`sheetStats.ts`) sommava `shieldBonus` a `combineItemBonus(...)`, che già conta il miglior bonus di circostanza dei buff.
- Fix: lo scudo alzato (anche con Great Shield Mastery, Brocchiere Elegante, Raise Haft, che già modificano `shieldBonus`) entra come buff di circostanza `ac` nell'elenco passato a `combineItemBonus`: vale il più alto. La penalità di circostanza (Impreparato) resta in `penalty` e si somma come prima.

## Test
- `src/utils/__reference__/stacking.test.ts`: i 5 `it.fails` (1+1 di B381 sulle abilità, 3+1 di B382 sullo scudo) sono ora `it` verdi; tolto `HEROISM_SKIPS` (i casi Eroismo confrontano anche le abilità). Nuovo caso: Improvvisazione Senza Addestramento (+10 a L10) solo sulle abilità non addestrate (Arcano sì, Atletica no).
- Registro: righe B381, B382 in `docs/BUG-REGISTRO.md` (i conteggi in testa al file non sono ricontati).

## Non toccato (seguito possibile)
- `stance.circumstance` (Posizione della Gru, +1 circostanza alla CA) si somma ancora allo scudo alzato e ai buff di circostanza: per regola è lo stesso tipo (vale il più alto). Fuori dal brief; da decidere se aprire un bug.

## Giro 2 (note della revisione opus)
1. **Iniziativa con abilità addestrata + Eroismo** (`src/utils/initiativeSkill.ts`, `getInitiativeCheck`): `baseBuffs` contava i buff `skill-*` solo se l'abilità era non addestrata, ma ora `skill.modifier` contiene l'Eroismo anche sulle addestrate, quindi un bonus di stato all'iniziativa si sommava (+2 invece di +1). Ora la condizione è la stessa di `calculateSkills`: la restrizione «solo non addestrate» vale solo per `source === 'feat:Untrained Improvisation'`.
   - Test (`initiativeSkill.test.ts`): Furtività addestrata + Eroismo (stato +1, `skill-*`) + bonus di stato +1 all'iniziativa → modificatore = base +1 (senza il fix: +2, verificato rosso). Secondo test: Improvvisazione Senza Addestramento su abilità addestrata non entra tra i buff di base.
2. **Posizione della Gru** (`src/utils/sheetStats.ts`, `getAC`): `stance.circumstance` entra ora nello stesso insieme `acBuffs` dello scudo alzato (bonus di circostanza `ac`), non si somma più a parte; `stance.item`/`stance.status` restano come prima.
   - Test (`stacking.test.ts`): Gru da sola → +1; Gru + Scudo d'acciaio alzato → +2 (non +3); Gru + Mettersi al Riparo (+2 circostanza) → +2.
- Test eseguiti: `initiativeSkill`, `__reference__/stacking`, `monkStanceAc`, `grantedUnarmedStrikes`: 116 verdi. File in più toccati: `initiativeSkill.ts`, `initiativeSkill.test.ts`.

## Da ricontrollare nel browser
- Scheda con Eroismo 3° rango attivo: Atletica e le altre abilità addestrate salgono di +1.
- Scudo d'acciaio alzato + buff «Mettersi al Riparo» (+2 circostanza alla CA): CA +2 in tutto, non +4.
- Un PG con Improvvisazione Senza Addestramento: bonus solo sulle abilità non addestrate.
