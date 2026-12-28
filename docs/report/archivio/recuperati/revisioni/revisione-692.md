# Revisione PR #692 — `claude/fix-selettore-arma` (46e5c69a6)

Base: `origin/lavoro/migliorie-6` (84dc22865). 29 file.

Contenuto: gli effetti con il selettore `{item|flags…}-damage|attack` valgono per l'arma scelta dall'inventario. Sono 47 voci nuove in libreria, con un modulo nuovo, `weaponChoiceEffects.ts`.

## Verdetto
**Da correggere: 0 alte, 0 medie, 1 bassa.**

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
**B1 — Fiamme Funebri: il fuoco persistente ha anche i pulsanti ×2 e ×3, ma non si raddoppia sul critico.**
- **Regola.** La description dell'incantesimo (`spells/…/funeral-flames.json`, e dell'effetto) dice: quando colpisci con un Colpo puoi Congedare l'incantesimo con un'azione gratuita, e infliggi 1d6 danni persistenti da fuoco al bersaglio. Il danno lo infligge il Congedo, non il Colpo: è un effetto separato e non si moltiplica col critico del Colpo.
- **Cosa fa il codice.**
  - L'errata `funeralFlames` (`errataSystem.ts`) toglie l'interruttore «dismiss» e scrive i dadi come `category: 'persistent'` senza `critical`.
  - `getWeaponEffectModifiers` passa da `getWeaponOwnRuleModifiers` e `mergePersistentReminders`, dove `everyHit = critical === undefined`, quindi `multiplies: true`.
  - Il test lo conferma: `buttons(on, 'club')` contiene `'base 2d6 fire'`, e con `everyHit` ci sono anche `critical` e `triple`. Sulla carta della Clava compaiono «Danno persistente ×2» e «×3», per il 1d6 e per la variante 1d8 contro i non morti.
- **Effetto al tavolo.** Su un critico il giocatore trova un pulsante che raddoppia un danno che la regola non raddoppia.
- **Correzione.** Il pezzo persistente di Fiamme Funebri va reso non moltiplicabile (pulsante solo «base»), con un'asserzione nel test. Un modo: un segno sulla regola corretta dall'errata (per esempio `undoubled: true`) che `getWeaponEffectModifiers` traduce in `multiplies: false`.
- **Gli altri persistenti delle 47 voci a ogni colpo** (Zanna Sanguigna, Triade di Spine, Sangue della Mano Sinistra) dicono invece «i tuoi Colpi infliggono…»: sono danno del Colpo, e il raddoppio è corretto.

## Controllato

### Solo l'arma scelta, nel Colpo e nel tiro
- **Bersaglio.** `effectsOn` confronta la scelta salvata con l'`instanceId` della voce d'inventario. Le Fasciature dei Colpi Potenti valgono per i Colpi `unarmed` (Pugno e Colpi concessi).
- **Due strade, stesso bersaglio.** Lo usano sia `getEquippedStrikeItems` (bonus, danno extra, rune, tipo, tratti, materiale, specializzazione critica) sia `getWeaponOptionalModifiers` (pulsanti e spunte, `scopeKey`).
- **Dove arrivano.** I bonus viaggiano su `weapon.effectBuffs` e si sommano per tipo con i buff della scheda. Li leggono:
  - `getWeaponAttackBonus` (bonus d'oggetto in `combineItemBonus`: massimo, non somma);
  - `getWeaponDamageParts`;
  - `calculateDamageBreakdown`;
  - `getStrikeExistingBonuses`, così le spunte non si sommano a un bonus dello stesso tipo.
- **Rune.** Le rune degli effetti prendono il massimo con le proprie (`withVirtualRunes`), mai la somma.
- **Nessun doppione con gli altri lettori.**
  - `effectRulesOf` toglie le regole con quel selettore. È l'unica strada da cui gli effetti attivi arrivano a `activeRules` e al pannello situazionale; `allyStrikeTraits` passa dalla stessa funzione.
  - `resolveAllyBuff` legge `def.rules` solo per le voci del catalogo alleati, e nessuna delle 47 è nel catalogo.
  - Le voci già modellate altrove (Divine Weapon, Poison Weapon, Offensive Boost…) sono rimaste fuori dalla libreria.
- **Anteprima di «Opzioni arma».** Riparte da `deriveRuleExtraDamage` del modello prima di `applyWeaponEffects`, quindi il danno extra degli effetti non si duplica.

### Salvataggio e builder-mode
- La scelta è l'`instanceId` in `ActiveEffect.choices[<flag>]`, come l'arma designata: tutto il resto si deriva a ogni lettura e non si salva.
- Arma tolta: la scelta resta e non fa niente, e la descrizione dell'effetto lo dice (`effects.weaponGone`).
- Nessuna dipendenza dal livello della scheda, tranne i numeri `@item.level` dell'effetto (Tail Toxin dalla scheda, come dice il report).
- Il GM non vede le cinque penalità sull'arma, perché non ha l'inventario del giocatore: è filtrato con `hasWeaponChoice`.

### Regole sulle description
- **Fiamme Funebri:**
  - +1 (`runes-potency` upgrade) e versatile fuoco;
  - 1d6 persistente, potenziato (+2) di +1d6: `ceil(@item.level/2)` dà 2d6 al rango 3, corretto;
  - d8 contro i non morti, come variante a sé;
  - a parte B1, è giusto.
- **Armamenti Celesti (Alleati):** 1d6 spirituale a ogni colpo e specializzazione critica (`CriticalSpecialization` → `effectCritSpec`), come dice la description.
- **Arma Blasonata:** nel codice resta solo la metà dell'arma; la metà dello scudo è dichiarata non modellata nel report.

### Nessuna regressione sugli altri Colpi
- Senza effetti attivi, `effectsOn` restituisce `[]`, `applyWeaponEffects` restituisce lo stesso `weapon` e `buffsWithWeaponEffects` restituisce `character.buffs`.
- `traitLabel`: in inglese «versatile-fire» diventa «Versatile Fire» per ogni arma. Solo l'etichetta; nessun lettore usa quel testo nel tiro.

### Testi IT/EN
- Le chiavi nuove sono in entrambi i dizionari, con gli stessi nomi.
- I nomi degli effetti coincidono con il glossario: Zanna Sanguigna, Triade di Spine, Sigillo del Domatore, Pietra del Rancore, Pietra dell'Uccisore, Fiamme Funebri, Bagliore Prezioso, Impeto d'Arma, Arma dell'Araldo, Sangue e Spirito, Fasciature dei Colpi Potenti.
- I nomi aggiunti a `effectNamesIt.ts` sono coerenti.
- Nel report e nei test compaiono «Armamenti Celestiali» e «Fiamme Funerarie»; a video arrivano «Armamenti Celesti» e «Fiamme Funebri». È solo testo, non codice.

## Da ricontrollare nel browser
- Le righe del report del delegato.
- Dopo B1: Fiamme Funebri su una Clava, con il solo pulsante «Danno persistente» 1d6 (e 1d8 «non morti»), senza ×2 né ×3.

## Comandi eseguiti
- `git fetch`, `git log` e `git diff` contro `origin/lavoro/migliorie-6`.
- Lettura del diff completo (`effectLibrary.ts`, `effectInstances.ts`, `strikeData.ts`, `pf2e-math.ts`, `weaponChoiceEffects.ts`, `weaponOptionalModifiers.ts`, `WeaponsPanel.tsx`, `errataSystem.ts`, i18n).
- `git show` dell'anteprima in `WeaponsPanel.tsx` e di `allyOffers.ts`, e delle description di Fiamme Funebri (incantesimo ed effetto) e di Armamenti Celesti (Alleati).
- Uno script sulle 47 voci per i persistenti a ogni colpo: Zanna Sanguigna, Triade di Spine, Sangue della Mano Sinistra, più Fiamme Funebri dall'errata.
- `git grep` dei lettori di `def.rules` / `effectRulesOf` e dei nomi nel glossario.
- Nessun test lanciato.
