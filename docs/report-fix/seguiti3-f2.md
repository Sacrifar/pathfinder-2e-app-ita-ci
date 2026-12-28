# Report seguiti3-f2 (R7a, R1)

## Esito
Entrambi i punti chiusi a livello di logica, con test. Nessun commit (lasciato al coordinatore).

## R7a — Oricalco di Focus Anti-Meccanico dal 18°
- `src/utils/featDailyPicks.ts`: nuova `suboptionAllowedAtLevel(predicate, level)` (legge `gte/gt/lte/lt/eq` su `self:level`, anche dentro `and/or/not/nor`; ogni altro atomo non nasconde l'opzione). `getRollOptionPicks(rules, level?)` filtra le suboptions con quel predicato; `listFeatDailyPicks` passa `character.level`, quindi vale per **tutti** i talenti con select (non solo questo). Se la scelta salvata non è più tra le opzioni (es. oricalco salvato a L18, poi livello 16) il select mostra il default (`none`), non il valore stantio.
- Test: `src/utils/featOptionPicks.test.ts` ("suboptions with a level predicate"): L16 e L17 → none/adamantine/cold-iron; L18 → anche orichalcum; scelta oricalco a L18 resta, a L16 torna a `none`.
- **Revisione (bloccante risolto)**: il livello passa ora anche a `rollOptionSelections`, `rollOptionPickValues` (parametro opzionale `level`), ai tre helper `featRule*` e a `featSelections` in `src/utils/activeRules.ts` (chiamato con `character.level`). Una scelta non valida al livello corrente ricade sul default; la scelta salvata NON viene cancellata (tornando al 18° l'oricalco torna attivo). Test: 18° → `counterclockworkFocus = orichalcum` e roll option `counterclockwork-focus` = orichalcum; 16° → `none`; di nuovo 18° → orichalcum, `choiceMap` intatta.
- **Revisione (predicato a tre stati)**: `suboptionAllowedAtLevel` ora valuta vero/falso/sconosciuto: gli atomi che non sono confronti su `self:level` sono "sconosciuti" e non nascondono l'opzione; `not` come oggetto (`{not:{gte:[self:level,18]}}`) e come array, `nor`, `or`, `and` gestiti. Test: `nor` su un tratto → visibile; `not gte 18` → visibile al 16°, nascosto al 18°; `[gte18, atomo ignoto]` al 16° → nascosto; `or [gte18, atomo ignoto]` → visibile.

## R1 — Tipo di danno nel titolo del tiro Danno
- Causa: il titolo era `Tiro del danno: <nome>` senza tipo. Il tipo effettivo (dopo testa Chimera/tipo personalizzato) già arriva in `WeaponRollData.damageType` (l'arma passata a `handleOpenWeaponDiceBox` ha già `applyWeaponOwnDamageType`).
- Nuovo `src/utils/weaponDamageLabel.ts` (`weaponDamageLabelParts`): titolo `Tiro del danno: Flagello della Chimera (perforante)` / `Damage Roll: Chimera Flail (piercing)`; tipo bilingue dalla tabella esistente (`localizeSpellDamage`), crit e suffissi dopo il tipo; nessun tipo = nessuna parentesi. Le parti vengono pubblicate anche nel log di sessione (resa nella lingua di chi legge).
- `src/components/common/GlobalDiceDisplay.tsx` (`handleWeaponDamageRoll`): usa queste parti. Vale per tutte le armi (decisione mia: il brief chiede il tipo effettivo nel titolo dell'arma, non solo della Chimera).
- Test: `src/utils/weaponDamageLabel.test.ts`: testa Drago → "perforante" / "piercing", Capra → "contundente" / "bludgeoning" (via `applyWeaponOwnDamageType` sul Flagello vero); crit, suffisso, tipo assente.
- **Colore dei dadi per tipo: NON introdotto.** I dadi base dell'arma non hanno un meccanismo per tipo fisico (il colore esiste solo per le rune elementali/`elementalTypes`; `diceGroupTypes` è compilato in `WeaponsPanel` ma non letto da nessuno). Va deciso a parte se si vuole un colore per perforante/contundente/tagliente.
- **Revisione**: i `title=` dei bottoni Danno/Critico dell'arma mostrano il tipo localizzato con la stessa tabella (`localizeSpellDamage`: "perforante", non "piercing", in italiano); anche il titolo "mezzo danno al mancato" (Stratagemma Certo) usa `weaponDamageLabelParts` e riporta il tipo dell'arma.
- Non coperto da test: i `title=` dei bottoni e il titolo del mezzo danno (JSX in `GlobalDiceDisplay.tsx`, non testato in modo diretto).

## Comandi
- `npx vitest run src/utils/featOptionPicks.test.ts` → 17/17 verdi.
- `npx vitest run src/utils/weaponDamageLabel.test.ts src/utils/rollLabel.test.ts src/utils/weaponOwnRules.test.ts` → 28/28 verdi.
- `npm run check:delegato -- --base fix/seguiti-3 --allow …` → VERDE (area, residui, stili, i18n, dati, tsc -b, eslint). Suite completa non lanciata (spetta al coordinatore).
- `npm install` eseguito all'inizio.

## Non verificato
Nessuna prova nel browser (né desktop né mobile). Suite completa non eseguita.

## Da ricontrollare nel browser
1. Guerriero con `shieldmarshal-dedication` + `counterclockwork-focus`: pannello situazionale → "Scelte giornaliere": a L16 il select ha Nessuno/Adamantio/Ferro freddo, a L18 anche Oricalco.
2. Flagello della Chimera, testa Drago → tiro Danno: il titolo della finestra dadi riporta "(perforante)"; testa Capra → "(contundente)"; con critico "(perforante) (Critico)". Controllare che il titolo non vada a capo male sul mobile 375×812.
3. Un'arma qualunque (es. Spada lunga): titolo "Tiro del danno: Spada lunga (tagliente)"; nel log di sessione per un altro dispositivo la lingua segue chi legge.
