# SR10b — Conoscenza specifica (nome IT, nome vuoto) e Nine Lives (revisione di SR10)

**Esito**: i 3 punti fatti; 30/30 test (`customItemMechanics`, `generalFeatEffects`) verdi. Nessun commit (worktree condiviso).

## 1. Nome italiano della Conoscenza (MEDIA)
- `customItems.ts`: `canonicalLoreSubject(name)` riconduce un nome italiano noto («Navigazione», «Conoscenza (Navigazione)», minuscole incluse) al soggetto inglese («Sailing»); un nome inglese noto o un testo libero restano com'erano. `loreBonusSelector` la usa, quindi «Navigazione» e «Sailing» producono lo stesso selettore `skill-sailing-lore`. L'indice IT si costruisce da `getKnownLoreNames()` + `getLoreNameIt()` (le stesse tabelle del selettore abilità).
- `CustomItemModal.tsx`: il campo «Nome della Conoscenza» ha una lista a tendina (`datalist` `custom-item-lores`) con tutte le Conoscenze note, etichettate con `getLoreLabel` (IT «Conoscenza (X)», EN «X Lore»); si può comunque scrivere un nome libero. `maxLength` da 30 a 60 (le etichette IT lunghe).
- **Scostamento dal brief**: il menu elenca le Conoscenze note ai dati (knownLore), NON quelle già presenti sul PG. Il modale non riceve il personaggio (3 chiamanti: GearPanel, EquipmentBrowser, GMItemLibrary, l'ultimo non ha un PG) e quei file non erano modificabili. Seguito possibile: prop opzionale `characterLores?: string[]` passata da GearPanel/EquipmentBrowser, messe in testa alla lista.
- Prova: `loreBonusSelector('Navigazione')` = `loreBonusSelector('Sailing')` = `skill-sailing-lore`; con il bonus +1 sull'oggetto indossato, `Sailing Lore` sale di 1 (e non cambia da non indossato).

## 2. Nome vuoto (BASSA)
- `hasEmptyLoreBonus(modifiers)` in `customItems.ts`; `canSave` del modale lo esclude, e sotto il campo compare il messaggio nuovo `customItem.loreNameRequired` (EN + IT). Il campo ha `aria-invalid` quando vuoto.
- Prova: nome vuoto o solo spazi → true; «Sailing» → false; bonus ad altri bersagli (`skill-stealth`, `ac`) e modificatori non-bonus → false.

## 3. Nine Lives prima del downgrade (BASSA)
Descrizioni (dai JSON Foundry):
- Nine Lives (Catfolk): «While you're Dying, you don't add your dying value to the DC of your recovery checks (this means the DC is typically 10). In addition, you gain the Diehard general feat.» Regola: `ActiveEffectLike subtract @actor.conditions.dying.badge.value` su `system.attributes.dying.recoveryDC`.
- Defy Death (Orc): «The DC of your recovery checks is equal to 9 + your dying value, or 8 + your dying value if you have the Toughness general feat.» Regole: `downgrade` 9, e `downgrade` 8 con `feat:toughness`.
- Adopted Ancestry: «You can select ancestry feats from the ancestry you chose, in addition to your character's own ancestry…» (permette il talento d'ascendenza Defy Death a un Catfolk).

Causa: Nine Lives era solo un flag (`recoveryIgnoresDying`) e il downgrade si applicava a parte su base 10: `min(10, 9) - 10 = -1`, quindi CD 10 + 0 - 1 = 9. In Foundry la sottrazione (priorità 20) viene prima del downgrade (30): `10 - 2 = 8`, `min(8, 9) = 8`, e la prova aggiunge il valore morente: 8 + 2 = 10.
Fix in `generalFeatEffects.ts`: se il flag è attivo, `getRecoveryCheckDC` ripiega le regole nell'ordine Foundry per il valore morente richiesto (nuovo helper `orderedActiveEffectRules`, `isDyingBadgeRecoveryRule`); senza Nine Lives il percorso è invariato.
Prova: Catfolk Nine Lives + Adopted Ancestry (Orc) + Defy Death, morente 1-4 → CD 10 (era 9). Con Toughness a morente 1 → 9 (qui il downgrade morde: 10-1-1=8, min(8,8), +1). Senza Nine Lives Defy Death resta 9 + morente (11 a morente 2).

## Da ricontrollare nel browser
1. Oggetto custom → bonus «Una Conoscenza specifica»: il campo nome mostra i suggerimenti (IT «Conoscenza (…)»); scegliere «Conoscenza (Navigazione)» o scrivere «Navigazione»; salvare, indossare: sulla scheda la Conoscenza (Navigazione) del PG (se addestrata) ha il bonus.
2. Con nome vuoto il pulsante Salva è disabilitato e compare il messaggio; scrivendo un nome si riabilita.
3. Catfolk Nine Lives + Defy Death: la CD di recupero mostrata a morente 2 è 10.
