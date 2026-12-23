# Fix QA sull'insieme: Specializzazione nelle Armi della seconda classe (KO 2 / F-4)

Branch `claude/fix-qa-specializzazione` da `origin/lavoro/migliorie-6` (7c9d8e523). Report del QA: `qa-insieme-7c9d8e523.md`, KO 2 e F-4.

## Esito

Corretto. Con la Classe Doppia la Specializzazione nelle Armi (e la Superiore) arriva dalla classe che la dà prima, prima o seconda che sia. Le due classi non si sommano: vale il bonus migliore.

## Causa

Il danno del Colpo (`getWeaponDamageParts`, `pf2e-math.ts`) legge `getWeaponSpecializationDamage` (`weaponSpecialization.ts`), che prendeva i livelli (7/15, 13 per gli incantatori, 11/17 per il Guardiano) solo da `character.classId`. Mago + Pistolero al 9° prendeva i livelli del Mago (13), quindi niente specializzazione. `fighterWeaponSpecialization.ts:32` (indicato dal QA) ha lo stesso controllo solo su `classId`, ma serve solo alla finestra del Guerriero, non al danno della carta.

## File cambiati

- `src/utils/weaponSpecialization.ts`: `getWeaponSpecializationDamage` calcola il bonus per le due classi e tiene il massimo. Le classi sono `classId` più `getActiveSecondaryClassId`: è il cancello unico della Classe Doppia (variante accesa, seconda classe diversa dalla prima) e lo stesso che usa `activeSecondClassView`.
  - Non uso la vista di `classFeatureOf.ts` perché nella proiezione (`secondaryClassModalView`, classi scambiate) quella vista non esiste. `getActiveSecondaryClassId` invece restituisce la prima classe, così la finestra della seconda classe mostra lo stesso valore della scheda. Contare tutte e due le classi è sicuro perché un massimo non raddoppia mai.
  - Il livello resta quello del personaggio, quindi l'invariante del builder vale (sotto la soglia 0, sopra torna).
  - Vale per tutte le classi della tabella `CLASS_SPEC_LEVELS`, non solo per Guerriero e Pistolero. Ne beneficia anche `getMonkWeaponSpecialization` (stesso lettore).
- `src/utils/fighterWeaponSpecialization.ts`: `getWeaponSpecializationBonus`, `hasWeaponSpecialization`, `hasGreaterWeaponSpecialization` e `weaponQualifiesForSpecialization` usano `hasClassFeatureOf(character, 'Fighter')` invece di `classId === Fighter`.
- `src/utils/weaponSpecialization.dualClass.test.ts` (nuovo): 13 test.

### Lettori della specializzazione rivisti (grep `weapon ?speciali` senza limite su utils, components, hooks, data)

- `pf2e-math.ts` (`getWeaponDamageParts`) → `damageBreakdown.ts` legge `parts.specialization`: corretto dal fix.
- `monkWeapons.ts` (`getMonkWeaponSpecialization`): stesso lettore, corretto dal fix.
- `fighterWeaponSpecialization.ts` (finestra Guerriero): ora `hasClassFeatureOf`.
- `inventorSimpleFeats.ts` (`hasInventorWeaponSpecialization`, `hasGreaterWeaponSpecialization`): non toccato. Nessun chiamante fuori dal file (grep).
- `summonerSimpleFeats.ts` / `summonerEidolon.ts`: non toccati. Quella è la specializzazione dell'eidolon (privilegio diverso), oppure sono booleani della finestra Evocatore, che riceve già la vista della classe (`classId` = Evocatore).
- `barbarianRage.ts`, `barbarianAnimalInstinct.ts`, `magusFeatEffects.ts` / `classAbilityProgressions.ts` (Cascata Arcana): soglie di privilegi della classe stessa (7°/15°), uguali in prima e seconda classe perché il livello è quello del personaggio. Non toccati.
- `gameRuleValidator.ts`, `classFeatureNamesIt.ts`, `translations.ts`, `rogueSimpleFeats.ts`: dati, nomi ed elenchi, senza calcolo per classe.

## Regola dal manuale

- Player Core, Weapon Specialization (righe ~10014 e ~12134 del .txt): «You deal 2 additional damage with weapons and unarmed attacks in which you are an expert. This damage increases to 3 if you're a master, and to 4 if you're legendary.» Greater Weapon Specialization raddoppia i valori (4/6/8).
- Classe Doppia (Gamemastery Guide p. 192, non presente tra i .txt; citazione da `classFeatureOf.ts`): «add everything from each class except Hit Points and starting skills: initial proficiencies, class features [...]».
- Doppioni: nei .txt (Player Core, GM Core) non ho trovato una frase esplicita. Ho cercato «duplicate», «multiple times», «same name», «only once»; la Gamemastery Guide non è tra i manuali. La lettura «non si somma, vale il migliore» è mia: le due classi danno lo stesso privilegio, Weapon Specialization, e averlo due volte non ne cambia il testo («You deal 2 additional damage…»). Test: Guerriero + Guardiano al 17°, leggendario: +8, non +16. **Da confermare dal coordinatore.**

## Checklist

1. Test rosso prima del fix: sì. 11 test su 12 rossi prima del fix (vedi sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a., nessun rilevatore di talento toccato. Le classi passano da `getClassIdByName`.
5. Livello: sì. Mago + Guerriero 6° → 0, 7° → +2, di nuovo 6° → 0. Superiore al 15° dalla seconda classe. Tabella su tutti i livelli 1-20 campionati.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a., il bonus si calcola a ogni lettura.
8. Desktop e mobile: lettore comune (`getWeaponDamageParts`) per entrambe le schede. Non visto nel browser: le righe sono sotto.
9. Doppia applicazione: sì. Il bonus è un solo `Math.max`, mai una somma tra le due classi (test Guerriero + Guardiano, Esemplare + Guerriero). Lettori del bonus: `pf2e-math.ts` (Colpo), `monkWeapons.ts` (armi monastiche), `fighterWeaponSpecialization.ts` (finestra Guerriero). Nessuno li somma tra loro.
10. Il report dice quello che fa il codice: sì, controllato sul diff.
11. Regola dal manuale: sì, sopra. Il caso limite del cumulo ha un test.
12. Advisor: consultato prima della consegna.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì. Ho lanciato i file che leggono la specializzazione o il danno del Colpo (elenco in «Comandi»). Tutti verdi tranne lo snapshot K1, preesistente (vedi sotto).
15. Tutte le strade dello stesso dato: lettori seguiti: `getWeaponDamageParts` → carta del Colpo (`fixed`), `getMonkWeaponSpecialization`, `FighterModal` (tramite `getWeaponSpecializationInfo`).
16. Collisioni e doppioni: n.a., nessuna chiave o riga nuova.

## Test visti rossi prima del fix

`src/utils/weaponSpecialization.dualClass.test.ts`, prima esecuzione senza il fix, 11 rossi su 12:
- «Mago + Pistolero e Pistolero + Mago al 9°, maestro: +3 in entrambi gli ordini (QA KO 2)»: 0 invece di 3.
- «Mago + Guerriero al 9°, maestro: +3 come Guerriero + Mago»: 0.
- «builder: al 6° non c'è, al 7° arriva…»: 0 invece di 2.
- «Superiore dalla seconda classe: Mago + Guerriero al 15°…»: 3 invece di 6.
- «le due classi non si sommano: Guerriero + Guardiano…»: 0 invece di 2 (Guardiano + Guerriero al 7°).
- «Esemplare + Guerriero»: 0 invece di 2.
- «ogni classe come seconda (e come prima) col Mago…»: rosso già su Mago + Barbaro 7°.
- «Mago + Pistolero 9°, moschetto a pietra focaia» (danno del Colpo): Pistolero + Mago 3, Mago + Pistolero 0.
- «fighterWeaponSpecialization: … Specializzazione al 7° e la Superiore al 15°»: false invece di true.
- Due test hanno cambiato attesa dopo il primo rosso. «Mago + Guerriero 9°, spada lunga» e «Mago + Guerriero 9° ricalcolato» si aspettavano +3. Erano rossi già sulla prima riga (Guerriero + Mago dà +2: senza gruppo di maestria scelto la spada lunga è da esperto, come nel QA: 1d8+6 = For 4 + 2). Ho corretto l'attesa a +2. La riga Mago + Guerriero di quei due test non l'ho vista rossa da sola. Senza il fix vale 0 (livelli del Mago; `classId` non Guerriero), lo stesso percorso dei test puri visti rossi.
- Unico verde già prima: «variante spenta: il Mago da solo non l'ha al 9°» (guardia, giusto che passi).
- Test aggiunto dopo la prima versione del fix: «nella vista della seconda classe (finestra della classe) lo stesso valore del personaggio». Era rosso con la prima versione (che usava `activeSecondClassView`): 0 invece di 3 su Guerriero + Mago 9° visto dalla finestra del Mago. È verde con la versione finale.

## Comandi eseguiti

- `npx vitest run src/utils/weaponSpecialization.dualClass.test.ts` (maxForks=2), prima del fix: 11 rossi su 12, come atteso.
- Dopo il fix, maxForks=2: `weaponSpecialization.dualClass`, `weaponSpecialization`, `__reference__/progressions`, `__reference__/progressions2`, `gunslingerFighter.activeFeats`, `slugPiccoli.featId`, `importCycles`, `moduleInitOrder`, `classFeatureOf`. Risultato: 9 file, 174 test verdi.
- Sempre con maxForks=2: `pf2e-math`, `fighterFeatures`, `fighterStrikeModifiers`, `fighterWarriorOfLegend.recalc`, `strikeDamageCaratterizzazione`, `weaponDamageLabel`, `FighterModal.stanceButton.dom`, `barbarianRageDamageType`, `classFeatureStrikes`, `designatedArms`, `printLevels`, `sf2BonusFisso`, `weaponStrikeView.altroTipo`, `rogueDualClass`. Risultato: 13 file verdi. Rosso solo `strikeDamageCaratterizzazione.test.ts` › «istantanea di tutte le fixture QA…».
  - Lo snapshot K1 è preesistente, ed è rosso anche sulla base. `src/utils/__snapshots__/strikeDamage.json` è tracciato, ultimo commit 9fd2e9b2c del 2026-12-06, e non contiene le fixture tracciate aggiunte dopo, per esempio `scripts/qa/fixtures/DC1-mago-chierico-L5.json` (commit 29311eef6 del 2026-12-08).
  - Il diff dello snapshot ha 0 righe tolte o cambiate e solo le aggiunte di quelle fixture (DC1, DC2, EVF1, FB1, SS1-3, TG1, …): nessun valore esistente cambia col fix.
  - Non l'ho aggiornato: è fuori area.
- `npx eslint` sui 3 file: 0 problemi.
- `npm run check:delegato -- --base 7c9d8e523 --allow "<3 file>"`: tutto verde (tsc -b 0 errori, eslint, fixture QA, test dei file cambiati). L'unico rosso erano le sezioni di consegna, a cui risponde questo report.
- Dopo il fix della proiezione, maxForks=2: `weaponSpecialization.dualClass`, `weaponSpecialization`, `progressions`, `progressions2`, `importCycles`, `moduleInitOrder`, `classFeatureOf`, `pf2e-math`, `rogueDualClass`, `fighterFeatures`. Risultato: 10 file, 143 test verdi.
- test:guardie: verde in 452 s, senza `--skip-audit`, lanciato col via del coordinatore e col PC libero (0 processi pesanti).
  - Corsa principale: 83 file, 4746 test verdi e 30 saltati, 279 s.
  - Corsa audit: 12 file, 160 test, 67 s.
  - Corsa isolati, compreso `gameDataModuleScan` per il nuovo import `weaponSpecialization → secondaryClassView`: 3 file, 14 test, 106 s.
  - Nessuna lista di casi noti da abbassare.

## Da ricontrollare nel browser

- Mago + Pistolero (Cecchino) 9°, moschetto a pietra focaia: la carta deve dire «1d6 + 3 + 1d4 perforante», come Pistolero + Mago. 1440 e 375, IT.
- Mago + Guerriero 9°, spada lunga: «1d8 + 2 + For» come Guerriero + Mago. Al 6° niente +2, al 7° torna. 1440 IT.
- Variante Classe Doppia spenta su Mago + Guerriero 9°: niente specializzazione.
- Finestra del Guerriero come seconda classe (Mago + Guerriero 9°): la sezione Specializzazione nelle Armi mostra il bonus.

## Non verificato

- Nessuna prova nel browser (il brief non lo chiede).
- Suite completa e audit:effects: non lanciati (test:guardie sì, verde).
- Lo snapshot K1: corretto su richiesta del coordinatore nel commit separato c567fe635 (sezione sotto).
- La regola del non-cumulo non ha una fonte nei .txt (sopra).
- Le soglie di classe di `CLASS_SPEC_LEVELS` (es. Comandante 7/15 via default) non sono state ricontrollate classe per classe. Il fix le usa come sono, e i test di riferimento `__reference__/progressions*` restano verdi.

## Snapshot K1 (`strikeDamageCaratterizzazione`), commit c567fe635

- **Causa:** 23 fixture QA sono state aggiunte da 18 commit del 2026-12-08 (es. c07818b66 DC1/DC2, 104f3ca7f DC3, 12b404750 TG1, 0a4d9f4a3 TG2/TG3, 575511070 REA1/REA2, 2bdd7c66a SS1/SS2) senza aggiornare `src/utils/__snapshots__/strikeDamage.json`, fermo al 9fd2e9b2c del 2026-12-06. L'istantanea legge tutte le fixture della cartella, quindi il test era rosso anche sulla base.
- **Aggiornamento:** `npx vitest run src/utils/strikeDamageCaratterizzazione.test.ts -u` con maxForks=2. Il test è nella config principale, non in quella dell'audit; l'header non indica un comando diverso.
- **Righe esistenti:**
  - Confronto JSON fra vecchia e nuova istantanea (script nello scratchpad): 0 chiavi tolte, 0 cambiate, 23 aggiunte.
  - `git diff --histogram`: 820 righe aggiunte, 0 tolte. Il diff di default mostra 3559 righe tolte, ma è solo il riallineamento delle righe uguali.
- **Valori nuovi controllati a mano.** Tutte le 23 fixture hanno solo il pugno (1d4 contundente, + modificatore di Forza in mischia).
  - Forza 10 → +0; 16 → +3; 18 o 19 → +4; 20 → +5.
  - Specializzazione: Guerriero dal 7°.
    - N259 al 8° (esperto) e Q60 al 12° (esperto): +2.
    - TG1 e TG2 al 14° (maestro da Weapon Legend al 13°): +3, la Superiore arriva solo al 15°.
    - DC2 Guerriero + Mago al 5°: nessuna.
  - Incantatori e Animista dal 13°: GC1 e TG3 Chierico 16° (esperto) +2; Q262 Animista 20° (esperto) +2. Nessuna specializzazione per GC2 Druido 12°, REA1 Stregone 8° e Mago, Bardo ed Evocatore sotto il 13°.
  - Totali: DC2 1d4+4, GC1 1d4+6, GC2 1d4+3, N259 1d4+2, Q262 1d4+6, Q60 1d4+7, REA1 1d4+3, REA2 1d4+4, TG1 e TG2 1d4+8, TG3 1d4+6; le altre 1d4. Carta, dettaglio e formula della finestra coincidono in tutte.
