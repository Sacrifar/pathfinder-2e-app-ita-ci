# Revisione #720: innati, sesto giro (claude/fix-innati-6, punta 1f91bd75c)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff dei commit propri, description JSON (One with the Spirits, Overwatch Dedication), censimento degli effetti in libreria con uno script. Non ho lanciato test né `tsc -b`.

**Unione:** `git merge-tree --write-tree origin/lavoro/migliorie-6 1f91bd75c` è pulito.

## Punto 3: il tipo di danno dell'interruttore spirituale (3f1cb9b13)

### La precedenza è giusta per la regola
- **Testo:** «Whenever you deal damage with a Strike, you can choose to have that Strike deal spirit damage, rather than its usual damage type».
- **Lettura:** quando il giocatore accende l'interruttore, sceglie lo spirituale al posto del tipo che il Colpo avrebbe. Il «tipo usuale» comprende anche quello scritto a mano nel «Tipo di danno personalizzato», che nell'app è anche il modo di indicare la scelta di Versatile (non c'è un selettore a parte). Quindi è giusto che l'effetto acceso vinca.
- **Salvataggio:** la personalizzazione salvata non si tocca e torna a valere spegnendo l'interruttore.

### Non cambia nient'altro
- **Colpi senza effetti accesi:** `damageTypeFromEffect` non c'è, quindi `weaponStrikeDamageType(weapon, custom)` = `strikeDamageType(custom, weapon.damageType)`. È identico a prima.
- **Alterazioni che non vengono da un effetto:** la fiala del Firework Technician e ogni `ItemAlteration` di talento o oggetto hanno `ar.source.kind !== 'effect'`, quindi il flag è falso e il tipo personalizzato vince come prima.
- **Rune, materiali, Versatile e simili:** non passano da `ItemAlteration damage-type`. Rune e materiali aggiungono dadi a parte, con un tipo proprio (`extras`), e non toccano `weapon.damageType`. Versatile è il campo personalizzato, quindi vale quanto detto sopra.
- **Quali effetti attivano il flag:** ho censito le 483 voci di `effect-library.json` e nessuna ha una `ItemAlteration damage-type` nei dati grezzi. L'unica è One with the Spirits, convertita da `DamageAlteration` dall'errata (`errataSystem.ts`, `oneWithTheSpirits`). Oggi il flag lo accende soltanto lei.
- **Più regole sul tipo:** vince l'ultima che vale, come prima, e il flag segue proprio quella.
- **Lettori del campo personalizzato:** passano tutti da `weaponStrikeDamageType` (`WeaponsPanel`, `damageBreakdown`, `pf2e-math.getWeaponDamageParts`, `strikeDamageSources`). Non resta nessun lettore che legga `customDamageType` per conto suo; l'unico altro `strikeDamageType(undefined, …)` è in una fixture.
- **Ritorno anticipato in `applyStrikeAlterationTraits`:** se il tipo dell'effetto è già quello dell'arma, ora si crea comunque la copia col flag. È voluto: senza, un tipo personalizzato coprirebbe lo spirituale.

## Punto 2: forme di battaglia (d89b71012)
- **Regole considerate:** in `effectStrikeAlterations` contano solo le regole degli effetti (`source.kind === 'effect'`): il tipo di danno e il Tocco Spettrale (`AdjustStrike property-runes ghost-touch`). Talenti e oggetti del personaggio restano fuori dalla forma, ed è giusto.
- **Testo:** «Your Strikes gain the benefits of a ghost touch property rune… you can choose to have that Strike deal spirit damage». I Colpi della forma sono Colpi tuoi, e non sono un bonus a una statistica, quindi il limite della metamorfosi non li ferma.
- **Dadi:** quelli extra con un tipo proprio lo tengono, come sui Colpi con l'arma.
- **Interruttore:** è spento di partenza, quindi il GM può dire di no.

## Punto 1: bonus di Percezione con un'abilità (f6a977b7a)
- **Ambush Awareness:** il predicato scritto `check:statistic:base:perception` ora sposta il bonus sul selettore `initiative-perception`, come `perception`. Prima valeva anche con Furtività.
- **Campo di sorveglianza:** la spunta del pannello (Overwatch Dedication, Wide Overwatch) e la voce di libreria «Overwatch Field» ora valgono solo per l'iniziativa con la Percezione. Il testo dice: «When you roll Perception for initiative, you and allies within your overwatch field receive a +2 circumstance bonus on your initiative rolls».
- **Nota, non un rilievo:** «you» potrebbe intendere che sia chi ha il campo a tirare con la Percezione. Il ramo segue la lettura già adottata dal catalogo degli alleati (`allyBuffCatalog.ts`, predicato `perception` sull'iniziativa di chi riceve), quindi è coerente con l'app; non lo considero un rilievo. La carta ora lo dice: «Solo se tiri l'iniziativa con la Percezione».
- **Censimento:** gli altri casi (Proximity Alert, Elven Instincts, Eye of Ozem, Battlefield Surveyor, The Trumpet, ecc.) erano già giusti e ora sono coperti da test.

## Punto 4
La chiave `dice.skillCheck` è tolta da `it.ts` ed `en.ts`. Non resta nessun lettore: gli unici `skillChecks` sono una variabile in `itemActivations.test.ts`.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette con la fixture I6a restano al QA.
