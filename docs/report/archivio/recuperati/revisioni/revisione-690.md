# Revisione PR #690 — `claude/fix-passaggio-w3` (11a92bc36)

Base: `origin/lavoro/migliorie-6`. 40 file.

Contenuto:
- il sanguinamento e i persistenti hanno un pulsante proprio e non entrano più nel danno del Colpo;
- Critico Brutale, Arma Sacra e Proiettile Fatale danno il dado del critico;
- Strumento di Zelo ha lo stesso testo in IT e in EN;
- le spunte `undoubled` rispettano «solo critico».

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Rilievi
Nessuno.

## Controllato

### Regole sulle description JSON
- **Critico Brutale (Barbaro 18).**
  - La description dice: con un colpo critico in mischia, un dado di danno in più, oltre a quelli di letale o fatale; poi danno persistente da sanguinamento pari a due dadi.
  - Regole Foundry: due `DamageDice` `critical: true` senza `dieSize`, uno senza tipo e uno `bleed` con 2 dadi; predicato mischia, o lancio con Raging Thrower.
  - Ora: una spunta «solo critico» da 1 dado dell'arma, aggiunta dopo il raddoppio, e un pulsante `criticalOnly` da 2 dadi, non raddoppiato.
- **Arma Sacra (Wylderheart).** Critico contro un immondo: un dado dell'arma in più. Spunta «solo critico» con la condizione `target:trait:fiend`.
- **Proiettile Fatale (Pistolero 16).**
  - La description dice: con un critico con un'arma da fuoco fatale, un dado in più della taglia del tratto fatale, aggiunto dopo il raddoppio.
  - `criticalDie` usa `fatalDieOf`. La pistola a pietra focaia (fatal d8) dà 1d8; la balestra, che non è fatale, niente.
- **Dado dei critici con arma fatale.** Player Core, «Fatal»: sul critico il dado dell'arma diventa quello fatale. Vale anche per Zelo e Strage, che ora ricevono `criticalDie` invece del danno dell'impugnatura.
- **Dove finiscono i dadi del critico.** In `applyArmedToFormula` i `critical: true` vanno in `criticalExtra`, aggiunto DOPO il raddoppio. Non si raddoppiano: corretto per Proiettile Fatale (lo dice il testo) e per gli altri, che sono benefici del critico.
- **Sanguinamento senza categoria.** Player Core, glossario: «bleed» è un tipo di danno persistente. Quindi `isPersistentWeaponRule` copre anche i `DamageDice` di sanguinamento, splash escluso.
- **Persistente solo sul critico.** Una regola `critical: true` diventa un pulsante `criticalOnly` non moltiplicato (`weaponOptionalModifiers.ts:115`). Quella che vale a ogni colpo ha ×2 e ×3.
- **Altre regole controllate sulla description:**

| Talento | Description | Modello |
|---|---|---|
| Colpo Perspicace con Rapporti Accurati | `FlatModifier` 1 di sanguinamento, a ogni colpo | pulsante da 1, raddoppiato sul critico |
| Carica Cornuta | 1d6 persistente se ti sei mosso di 20 piedi | la distanza è scritta nella fonte |
| Lotta alla Gola | 1d6 persistente | la penalità a Fuggire resta sulla spunta |
| Posizione della Tigre | 1d4 persistente sul successo critico con l'artiglio | pulsante `criticalOnly` |
| Colpo Magico Frantumante | «If the attack hits» +2d6 forza | danno del colpo: è giusto che si raddoppi, tolto `undoubled` |

### Nessun danno perso o contato due volte
- **Lettore generico e moduli dedicati.**
  - `PERSISTENT_READ_ELSEWHERE` ora comprende `instrument-of-slaughter`.
  - `CRITICAL_WEAPON_DIE_READ_ELSEWHERE` comprende `instrument-of-zeal`.
  - `STRIKE_SLUG_DICE_READ_ELSEWHERE` comprende già `animal-strength`, `goring-charge` e `tiger-slash`.
  - I test coprono Zelo con Strage (un dado, un sanguinamento), Posizione della Tigre sul Colpo vero (un solo 1d4) e Colpo Perspicace (un solo gruppo di pulsanti).
- **Forza Animale e Strumento di Strage.**
  - Restano nei moduli propri. La regola Foundry di Forza Animale (selettori `claw-damage` / `jaws-damage`) resta esclusa dal lettore generico.
  - Strage ora è nell'elenco dei persistenti letti altrove, perché la regola `bleed` senza categoria diventa persistente per il lettore generico. Senza quella riga sarebbe comparso due volte.
- **Esclusioni dal danno sempre attivo.** `weaponAlwaysOnDamage`, `isStateDiceRule` e `grantedUnarmedStrikes.ts:471` ora escludono il sanguinamento. Lo raccolgono `getWeaponOwnRuleModifiers` (riga 278, pulsante persistente) e il lettore generico.
- **Tipi diversi della stessa arma.** `mergePersistentReminders` raggruppa anche per tipo: la Lama Dorata di Mzali dà due tiri, fuoco e sanguinamento, invece di sommarli col primo tipo.
- **Spunte `undoubled`.** `optionalRollStore.ts:396`: una spunta non raddoppiata con `critical: true` non entra più nei tiri normali, e una con `critical: false` non entra nei critici. Il test copre i due casi.
- **Fendente della Tigre.** Due pulsanti `criticalOnly`: 1d4 della posizione e 1d4+For, «con l'1d4 dell'artiglio». Il secondo si usa al posto del primo, e la fonte lo dice. È la stessa scelta già accettata per il Fuoco di Artokus.

### Testi IT/EN e glossario
- I nomi delle fonti coincidono con `translations.ts`: Posizione della Tigre, Fendente della Tigre, Colpo Perspicace, Carica Cornuta, Lotta alla Gola, Finalizzatore Sanguinante, Colpo Debilitante, Mietitura Mortale, Strumento di Zelo.
- «(+ Rallentato 1)» / «(+ Slowed 1)» ora sono uguali nelle due lingue.
- La condizione sul pulsante usa la chiave esistente `situational.onlyIf`.

## Fuori lista (da assegnare subito)
Preesistenti, segnalati anche dal delegato:
- **Forma del Daemon, Piscodaemon.** Per l'artiglio la description di `spell-effect-daemon-form-piscodaemon.json` dice «2d10+10 piercing»; la regola Foundry dà 2d10, quindi mancano 10 danni. Va corretto con `errataSystem`.
- **Linguetta della forma in italiano.** Il Colpo del Barbazu si chiama ancora «Glaive»: manca la traduzione.

## Da ricontrollare nel browser
Le verifiche del report del delegato, più:
- Barbaro 18 con Critico Brutale e un'arma fatale in mischia (piccone): spunta 1d10 «solo critico» e pulsante 2d10 «solo critico»; con un'arma a distanza, niente.
- Campione con Strumento di Strage e Forza Animale (Ranger): un solo pulsante di sanguinamento ciascuno, come nelle #686 e #689.

## Comandi eseguiti
- `git fetch`, `git log` e `git diff` contro `origin/lavoro/migliorie-6`.
- `git show` delle description e delle regole di Critico Brutale, Arma Sacra, Proiettile Fatale, Colpo Perspicace, Posizione della Tigre, Colpo Magico Frantumante, Carica Cornuta, Lotta alla Gola e Forma del Daemon (Piscodaemon).
- Lettura di `optionalRollStore.ts` (`applyArmedToFormula`), di `situationalEffects.ts` (insiemi «letti altrove»), del test `sanguinamentoPersistente.test.ts` e del report del delegato.
- `git grep` dei lettori di `isPersistentWeaponRule` e dei nomi nel glossario.
- Nessun test lanciato. Manuali txt non riletti: la regola del glossario sul sanguinamento è citata dal delegato, e la regola di «Fatal» e del raddoppio l'avevo già verificata nelle revisioni precedenti.
