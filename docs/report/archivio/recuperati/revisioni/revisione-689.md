# Revisione PR #689 — `claude/fix-passaggio-w2` (aa1973c40)

Contenuto:
- fonti dei pulsanti del persistente senza importo e tipo ripetuti (Potenziamento Persistente, bombe, Fuoco di Artokus);
- nome della bomba scritto una volta sola nella riga del tiro;
- nota della fixture FA-08;
- Strumento di Strage come sanguinamento persistente a parte.

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Rilievi
Nessuno.

## Controllato

### Strumento di Strage (Instrument of Slaughter)
- **Description JSON** (`feats/class/champion/level-16/instrument-of-slaughter.json`): quando colpisci con un critico un nemico con un Colpo che ha il danno extra della reazione del campione, il bersaglio subisce anche danni persistenti da sanguinamento pari a due dadi di danno dell'arma. La regola Foundry è un `DamageDice` con `critical: true`, `damageType: bleed`, `diceNumber: 2` e predicato `target:mark:champions-extra-damage`.
- **Manuale:** in Player Core 2 (`01_PF2R - Player Core 2.txt`, riga 6150) c'è il talento 16, con il prerequisito «reazione del campione che concede danno extra».
- **Prima:** `dice: '2dX'` con `critical` e `undoubled` metteva i dadi nel tiro del danno dell'arma. Il danno persistente invece non entra nel totale: si subisce a fine turno.
- **Ora:** `persistentRoll` con `base: 2<dado dell'arma>`, `damageType: bleed`, `criticalOnly: true` e `multiplies: false`. Non si raddoppia perché è un beneficio del critico (Player Core, «Doubling and Halving Damage»). È lo stesso schema di Forza Animale (#686).
- **Dove arriva:** l'unico lettore è `weaponOptionalModifiers.ts:309`, cioè la lista che passa per `forRoll` (con il bonus al persistente del tipo) e per `persistentStrikeButtons`. La condizione «reazione del campione» resta nella fonte e nelle `conditions`.
- **Strumento di Zelo:** invariato, è ancora un dado extra nel tiro critico.

### Nessun danno cambiato altrove
- Potenziamento Persistente, bombe e Fuoco di Artokus: cambiano solo `source` e `sourceIt`. `persistentDice`, `bonus`, `damageType`, `persistent` e `splash` sono uguali.
- `name`, che porta ancora l'importo, non è letto dai pulsanti.
- Nessun lettore confronta il `source` di questi modificatori: `git grep` sui valori vecchi e nuovi. L'`o.item === "Artokus's Fire"` di `ruleCoverage.ts:386` è il nome del talento, non il `source`.
- È tolto `localizeSpellDamage` da `classFeatureStrikes.ts`, con la riga corrispondente di `spellDamageLocalizeScan.test.ts`.

### Riga del tiro
- `of = source === strikeName ? strikeName : '<Colpo> - <fonte>'`: si accorcia solo quando la fonte coincide col Colpo, cioè il persistente e lo schizzo della bomba.
- Con un nome personalizzato, o un nome non tradotto nel registro dei dadi, resta la forma lunga di prima. Non si perde nulla.
- Il test DOM copre i due casi.

### Testi IT/EN
- «Strumento di Strage (reazione del campione)» / «Instrument of Slaughter (champion's reaction)».
- «Fuoco di Artokus (con quello della bomba)» / «Artokus's Fire (with the bomb's own)».
- La fixture FA-08 ora dice «Esperto di Spettacoli», coerente con `translations.ts`.

### Note di audit
`champion.json`, `inventor.json` e `alchemist.json` sono allineate al comportamento nuovo.

## Da ricontrollare nel browser
- **Campione 16 con Strumento di Strage.** Su un'arma d6: il pulsante «Danno persistente (solo critico)» 2d6 sanguinamento, senza ×2/×3, e nessun dado di sanguinamento tra le spunte del tiro.
- **Inventore con Potenziamento Persistente.** Il pulsante dice «Potenziamento Persistente» senza ripetere importo e tipo.
- **Alchimista con Fuoco dell'Alchimista e Fuoco di Artokus.** Nella riga del tiro il nome della bomba compare una volta sola, in IT ed EN.

## Comandi eseguiti
- `git fetch`, `git log` e `git diff` contro `origin/lavoro/migliorie-6`.
- `git show` della description e delle regole di `instrument-of-slaughter.json`, di `championFeatEffects.ts`, di `PersistentStrikeButtons.tsx` e di `ruleCoverage.ts` (righe 380-390).
- `grep` nel Player Core 2 txt.
- `git grep` sui lettori di `getChampionCriticalDiceModifiers` e sui `source` cambiati.
- Nessun test lanciato.
