# Evoca una creatura: anteprima senza «Secret GM Roll»

Branch `claude/evoca-anteprima-owner` (base `lavoro/k16-3b`).

**Causa**: `SummonPickerModal` rendeva `GMMonsterStatBlock` senza `ownerRoll`: compariva il tasto «Secret GM Roll» e i tiri partivano come tiri di mostro del GM (segreti), non come tiri del giocatore.

**Fix**: nuovo componente esportato `SummonPreviewStatBlock` in `SummonPickerModal.tsx` (localizza la creatura e passa `ownerRoll`); l'anteprima lo usa. Con `ownerRoll` il blocco nasconde il tasto e i tiri passano da `rollOwnerCreature` (senza `monsterId`, non segreti: già coperto da `GMMonsterStatBlock`).

**Altri usi di `GMMonsterStatBlock`** (grep): `GMCreatureBrowser` e `GMMonstersPage` sono contesto GM (corretti senza `ownerRoll`); `SummonCard` lo passa già. Nessun altro uso da correggere.

**Test** (`SummonPickerModal.test.tsx`): l'anteprima (en e it) non contiene `gm-roll-mode` né «Secret GM Roll»/«Public Roll»; controllo di sensibilità: lo stesso blocco senza `ownerRoll` il tasto lo mostra. 26/26 verdi.

**Verifiche**: `check:delegato -- --base lavoro/k16-3b` VERDE (tsc, eslint, i18n). Non eseguita la suite completa né il browser. Il tiro d'attacco dall'anteprima non è provato da un test nuovo (il percorso `ownerRoll` → `rollOwnerCreature` è già nel codice del blocco, non nel mio diff).

Lezione nuova: nessuna.
