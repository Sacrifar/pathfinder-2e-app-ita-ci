# Fix dalla revisione dei lotti C, D, E

## Punto 1: doppio conteggio (lotto D): NON riprodotto
- Test aggiunto in `src/utils/featOptionPicks.test.ts` ("no double counting"): per Do You Know Who I Am? (metropolis e city), Rearing Display (critical-success), Web Walker (webbing), Discerning Strike (thorough-reports), Death from Above (critical-success), dopo `recalculateCharacter` `buffs` non contiene nulla del talento; `listOptionalRollModifiers` offre un solo modificatore (DYKWIA metropolis, Web Walker).
- Sonda su `ch.buffs` per i primi tre talenti: `[]`. Il predicato `<opzione>:<valore>` non risulta `pass` in `processFeatFlatModifiers` (le atomiche della scelta non entrano come `pass` nei fatti della scheda), quindi nessun buff permanente. Nessun codice cambiato.
- `itemModes.test.ts` e `featOptionPicks.test.ts` verdi (Shawl of Seasons, Pharasmin Visor ecc. restano permanenti).

## Punto 2: AdjustModifier mirato
- `situationalEffects.ts`: nuova `adjustTargetIds(character, featId, adjust)`: i FlatModifier del talento a cui l'adjust si riferisce (stesso `slug`, altrimenti selettore in comune); l'upgrade si applica solo a quelli. Prima alzava ogni modificatore del talento con bonus minore.
- Test: talento reale (DYKWIA) con una seconda FlatModifier aggiunta temporaneamente e indipendente → solo quella con lo stesso slug; adjust senza slug → per selettore.

## Punto 3: lotto C
- `featSkillGrantWalk.ts` (`extraOptions`): la scelta libera "un'altra abilità" elenca tutte le abilità (non Lore) ma non quelle che la scelta non alzerebbe (già al grado che dà: addestrata per 'trained', esperta per 'expert'). Hellknight Preferment: solo abilità addestrate e non ancora esperte.
- `featChoiceOptions.ts` (`distinctAcrossCopies`): `getFeatChoiceValue(f, owner, choice.flag)` al posto di `f.choices?.[0]`.
- Test: `skillChoiceFeatsLotC.test.ts` (Bouncy Goblin, Hellknight, Consult the Spirits via `choiceMap`). Aggiornato `featSkillGrantWalk.test.ts` (Edgewatch Detective, due addestrate): la lista non è più `undefined` ma esclude Society/Thievery; non è un conflitto di design, solo la forma della lista.

## Punto 4: divinità
- "dire bugie" → "mentire" (Erastil); "approfittare dei deboli" → "predare i deboli" (Custodi del Focolare); "pesci" → "pesce" (aree di interesse di Telastmar). Come animale sacro "pesce" era già singolare ovunque (Dagon, Matravash, Obari "pesce vela"). `deityTranslations.test.ts` verde.

## Minore: weaponModes
- `weaponOptionalModifiers.ts:38` ripiega sulla copia non impugnata di proposito (le modalità si scelgono anche a arma riposta); non banale da cambiare senza decisione di design: non toccato.

## Da ricontrollare nel browser
- Scheda con Bouncy Goblin ×2 (Guerriero, Acrobazia già addestrata), 1440 e 375 px: la scelta libera non contiene Acrobazia né abilità già addestrate.
- Hellknight Preferment ×2 (Ranger lv 8): la scelta contiene solo abilità addestrate non esperte.
- Pannello situazionale con Do You Know Who I Am? (metropolis): un solo modificatore +2 Intimidire, nessun buff permanente.
