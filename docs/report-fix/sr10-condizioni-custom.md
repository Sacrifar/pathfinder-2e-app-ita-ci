# SR10: B203 (condizioni) e B194 (attivazioni e bonus custom)

Branch di lavoro: worktree riserva-b3 (base `lavoro/seguiti-registro` 95b28aeb). Coordinatore: Coord-A.

## B203 — `downgrade` su `dying.recoveryDC` e `multiply` sugli snare

**Stato trovato**: il registro era vecchio. Entrambi i casi citati erano già implementati e provati
(`generalFeatEffects.ts`: fold delle regole `ActiveEffectLike` su `system.attributes.dying.recoveryDC` con le priorità Foundry
multiply → add/subtract → downgrade → upgrade → override, test «recovery check DC (downgrade / subtract over base 10)»;
`craftingSlots.ts`: `getCraftingEntryValue` applica `multiply`, test «prepared snares (multiply rules)»).
Nel gioco non esistono regole `AdjustModifier` su questi selettori: i due casi sono `ActiveEffectLike` su `dying.recoveryDC` e
`system.crafting.entries.*.maxSlots`.

**Cosa usa quei casi (letto dai JSON, non modificati)**
- `downgrade` su `dying.recoveryDC`: Mountain's Stoutness (nano, liv. 9), Gremlin Hide (gremlin, liv. 9), Defy Death (orco, liv. 5):
  9 + morente, 6 + morente con Toughness / 8 con Toughness per Defy Death. Già coperti da test.
- `override` 12: Groetus (maledizione minore, `groetus-minor-curse`), non è un talento del PG.
- `multiply` snare: Plentiful Snares (Snarecrafter, liv. 12) e Ubiquitous Snares (Ranger, liv. 16), entrambi ×2 sugli slot. Già coperti.
- `multiply` ad altri selettori (danni, gittata, durezza, ecc.): non toccati, fuori da questo punto.

**Buco reale trovato e chiuso**: Catfolk, retaggio *Nine Lives* — «mentre sei morente non aggiungi il valore di morente alla CD dei
tiri di recupero (di solito CD 10)». La regola è `subtract` di `@actor.conditions.dying.badge.value` con predicato `self:condition:dying`:
non ha un numero fisso, quindi il fold in `computeGeneralFeatStats` la scartava (formula non risolta) e la CD restava 10 + morente.
- Fix: `computeGeneralFeatStats` riconosce la regola e imposta `generalStats.recoveryIgnoresDying`; `getRecoveryCheckDC` allora non somma
  il valore di morente (CD 10 a qualunque valore, con Toughness 9). Campo nuovo opzionale in `GeneralFeatStats` (`src/types/character.ts`,
  fuori dall'elenco del brief ma necessario: segnalato).
- Test: `generalFeatEffects.test.ts` «Nine Lives (Catfolk)» (CD 10 per morente 1-4, 9 con Toughness, 13 senza retaggio a morente 3). Rosso prima, verde dopo.
- Frase della descrizione implementata: «While you're Dying, you don't add your dying value to the DC of your recovery checks (this means the DC is typically 10).»

## B194 — attivazioni e bonus custom

### (a) Reset automatico delle attivazioni 'hour' / 'week'
- Nell'app non esiste un orologio né un «riposo settimanale»: il Riposo Lungo è l'unico reset (day + encounter).
- **'hour'**: resta manuale (pulsante di ripristino sulla scheda oggetto). Nessun orologio da cui derivarlo: dichiarato non fattibile.
- **'week'**: nuova casella nella scheda «Riposo Lungo» del dialogo Riposo, «È passata una settimana: ripristina anche le attivazioni
  settimanali (N uso/i speso/i)», visibile solo se c'è almeno un uso settimanale speso. Se spuntata, il riposo azzera anche le attivazioni
  `week` degli oggetti custom, i loro incantesimi concessi `once-per-week`/`twice-per-week` e le attivazioni dei materiali custom. Se no, restano com'erano.
  La decisione è dell'utente (non c'è calendario): effetto attivabile, mai automatico.
- Codice: `resetCustomItemUsesOnRest` / `resetCustomItemSpellsOnRest` (`customItems.ts`) e `resetCustomMaterialUsesOnRest` (`customMaterials.ts`)
  con parametro `weekPassed` (default `false`: comportamento di prima); `countWeeklyCustomUses` per la casella; `RestModal.tsx` stato `weekPassed`.
- Stringhe: `rest.weekPassed` in `en.ts` e `it.ts`.
- Test (`customItemMechanics.test.ts`): attivazione 'week' + 'hour' + 'day' spese; riposo normale → restano week e hour; riposo con settimana → resta solo hour, usi 'week' tornati a 1, `countWeeklyCustomUses` 0.

### (b) Bonus abilità custom per le Lore
- La pipeline sapeva già applicare `skill-<slug>-lore` (il filtro in `calculateSkills` confronta il selettore con lo slug del nome; `isCustomBonusSelector` lo accettava): mancava solo la scelta nel modale.
- Modale oggetto custom (`CustomItemModal.tsx`): nel menu «Si applica a» nuova voce «Una Conoscenza specifica»; scelta quella voce compare il campo «Nome della Conoscenza» (es. «Arcana» o «Arcana Lore») e il selettore diventa `skill-arcana-lore`.
  Helper `loreBonusSelector` / `loreNameFromSelector` in `customItems.ts`.
- Stringhe: `customItem.selector.lore`, `customItem.loreName`, `customItem.loreNamePlaceholder` (en + it, «Conoscenza» come da glossario).
- Test (`customItemMechanics.test.ts`): selettore costruito da «Arcana»/«Arcana Lore»/«Dragon's Lore»/vuoto; oggetto indossato con +1 (oggetto) a `skill-arcana-lore`: la Lore Arcana Lore sale di 1, Sailing Lore e Arcana (standard) no; non indossato niente.
- Non toccato: l'etichetta del bonus nell'elenco della scheda oggetto (`GearPanel.customModifierLabel`) mostra lo slug (`arcana-lore`), come già faceva per `stealth` (file fuori area). Il bonus agli altri editor (Custom Buff / Custom Effect) non faceva parte del punto.

## Verifiche
- `npx vitest run` su customItemMechanics, customItems, customMaterials, customItemSpells, generalFeatEffects, craftingSlots, archetypeLabels, CustomItemModal.test, RestModal.test, i18n: verdi (150 test).
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → Riposo → tab «Riposo Lungo» con un oggetto custom che ha un'attivazione «1 / settimana» già spesa: compare la casella «È passata una settimana…»; senza spuntarla, «Esegui Riposo Lungo» lascia l'uso speso; spuntandola lo azzera. Su una scheda senza usi settimanali spesi la casella non compare. (Etichetta non stilizzata, come la casella dello Psichico: controllare l'allineamento.)
2. Inventario → Nuovo oggetto custom → Modificatori → Bonus → «Si applica a»: scegliere «Una Conoscenza specifica», scrivere «Arcana», +1 oggetto, salvare, indossare: l'abilità Arcana Lore (se presente tra le Conoscenze del PG) sale di 1.
3. Il pulsante «ripristina» manuale delle attivazioni 'hour' sulla scheda oggetto continua a funzionare.
4. Condizioni → Morente su un PG Catfolk con retaggio Nine Lives: la riga «CD di recupero» mostra 10 a qualunque valore di Morente.
