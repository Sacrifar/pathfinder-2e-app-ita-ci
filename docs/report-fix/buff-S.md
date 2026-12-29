# Report lotto S: incantesimi (Psiche scatenata a vista, Guarigione come cura, Potenza stregonesca) (2026-11-13)

Esito: i 3 punti implementati e provati con test. Branch: vedi messaggio al coordinatore. Nessun browser avviato.

## Come è fatto (un'unica funzione per riga, dettaglio, anteprima e tiro)
`src/utils/spellRollModifiers.ts` ora ha `resolveSpellDamage(character, spell, damage, castRank)` che restituisce `{ damage, healing?, unleash, alwaysOnStatus }`, più `getSpellDamageRank` (rango di lancio: trucchetto/focus = metà livello, altrimenti rango potenziato/base), `formatResolvedSpellDamage` (testo della colonna), `getSpellPotencyModifiers` (spunta di Potenza stregonesca) e `hasDirectSpellDamage`. Tutti i punti che mostrano o tirano i danni di un incantesimo passano da lì.

## Punto 1: Psiche scatenata ovunque si mostri il danno
Descrizione (privilegio Psiche scatenata del Psichico, `psychicUnleashPsyche.ts` / `psychicAmps.ts`): bonus di stato ai danni pari al doppio del rango dell'incantesimo, solo sul danno iniziale.
- `SpellRow.tsx`: ramo a varianti (~196), ramo Qi e ramo normale usano `showDamage` → `resolveSpellDamage` (prima il ramo a varianti non aveva né Psiche né rango).
- `SpellsPanel.tsx`: modale dettaglio (`selectedSpell`), anteprima (`viewingSpell`), righe degli incantesimi innati e da oggetto (`spellDamageDisplay`), con il rango giusto (`heightenedRank` / `fixedRank`); il tiro (`handleOpenDiceBoxForSpell`) usa la stessa funzione.
- Test (`spellRollModifiers.test.ts`, "lotto S punto 1"): Psichico L7 con Psiche attiva, danno `4d6 fire` rango 3 → `4d6+6 fire`; variante `2d6 mental` rango 2 → `2d6+4 mental` (riga = tiro); Psiche +4 con buff di stato +1 → +4 (non somma); cura pura → invariata; rango di trucchetto/focus.
- Nota di comportamento: per gli incantesimi focus il rango del bonus ora è metà livello (come il danno mostrato, che già cresceva così); prima il tiro usava il rango base.

## Punto 2: Guarigione usata come cura
Descrizione (Heal, JSON): "you restore 1d8 Hit Points. If the target is undead, you deal that amount of vitality damage to it". Regola decisa dall'utente: i bonus ai tiri per i danni non valgono per le cure.
- Incantesimi "danno + cura" (kinds Foundry damage+healing sulla stessa voce): Heal, Harm, Soothing Mist, Cloak of Light, Summon Healing Servitor, Field of Life, Heartbolt. Il flag non è su `LoadedSpell` (`pf2e-loader.ts` escluso): elenco per nome inglese `HEAL_OR_DAMAGE_SPELL_NAMES` in `spellRollModifiers.ts`, con un test che lo confronta coi JSON di `src/data/pf2e/spells` (se Foundry aggiunge uno di questi incantesimi il test diventa rosso).
- Riga/dettaglio: con un bonus ai danni la colonna mostra `1d8 vitality · Danni: 1d8+1 vitality` (cura senza bonus, danno con); senza bonus una formula sola.
- Finestra dadi (`GlobalDiceDisplay.tsx`, `types/dice.ts`: file fuori elenco, comunicato al coordinatore): `SpellRollData.healing` e bottone "Cura/Healing" che tira la formula senza bonus ai danni; il bottone "Danno" tira il ramo danno (con +1). Le spunte con selettore `spell-damage` (Inno Coraggioso ecc.) non toccano la cura.
- Test: buff +1 di stato ai danni, Heal rango 1 → `healing = '1d8 vitality'`, `damage = '1d8+1 vitality'`; senza buff una formula sola; Fireball e Cornucopia (cura pura) senza ramo cura.

## Punto 3: Potenza stregonesca
Descrizione (Sorcerous Potency, `classFeatureDescriptionsIt/sorcerer.ts`): "ottieni un bonus di stato ai danni o alla guarigione di quell'incantesimo pari al rango dell'incantesimo. Questo si applica solo ai danni o alla guarigione iniziali".
- `alwaysOnStatus` (usato per ridurre la spunta di Potenza e dell'Inno) ora vale > 0 solo se il bonus è davvero entrato nella formula: c'è un danno diretto (non solo persistente/schizzo) e l'incantesimo non è una cura pura. Prima si calcolava sempre dai buff.
- `getSpellPotencyModifiers`: per gli incantesimi "danno + cura" la cura non ha bonus di stato sempre attivi, quindi Potenza vi vale intera: senza buff una spunta sola (selettori `spell-damage` e `spell-healing`); con un buff di stato nel danno due spunte (danno ridotta, "Potenza Stregonesca (cura)" intera). Prima, con la cura sullo stesso tiro, Potenza era ridotta anche sulla cura.
- Test: danno con Potenza 3 + buff +1 → spunta 2 (totale 3, non 4); formula solo persistente + buff +1 → Potenza 3 intera; null / cura pura → `alwaysOnStatus` 0; senza bonus di Potenza il buff +1 vale pieno; Guarigione dello Stregone rango 2 con buff +1 → danno 1, cura 2.

## File cambiati
`src/utils/spellRollModifiers.ts`, `spellRollModifiers.test.ts`, `src/components/desktop/SpellRow.tsx`, `SpellsPanel.tsx`; fuori elenco (concordato col coordinatore via messaggio, poche righe): `src/components/common/GlobalDiceDisplay.tsx`, `src/types/dice.ts`.
`sorcererPotency.ts` e `psychicUnleashPsyche.ts` non modificati. Nessun CSS toccato; nessuna chiave i18n nuova (uso `spell.healing`, `spell.damage` esistenti).

## Comandi eseguiti
- `npx vitest run src/utils/spellRollModifiers.test.ts src/utils/sorcererPotency.test.ts src/utils/psychicAmps.test.ts src/utils/courageousAnthem.test.ts` → 82 passati; `GlobalDiceDisplay.typedDice.test.ts` → 3 passati.
- `npx tsc -b` → pulito. `npx eslint` sui file toccati → 0 errori (2 warning react-refresh preesistenti in GlobalDiceDisplay).
- `npm run check:delegato`: vedi in fondo.

## Non verificato
- Nessun test del rendering dei componenti (SpellRow/SpellsPanel/finestra dadi non hanno test): la riga "1d8 vitality · Danni: 1d8+1 vitality" e il bottone Cura vanno visti nel browser.
- "Potenza Stregonesca (cura)" (etichetta della spunta cura, IT) è composta dalla traduzione esistente + "cura": da confermare.
- Il nome della spunta cura nell'etichetta del tiro resta in inglese ("Sorcerous Potency (healing)") come per le altre spunte non tradotte.

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda con un Cleric/Bardo/Mago con buff personalizzato "+1 stato ai danni" e Guarigione nota: tab Incantesimi, colonna Danni della riga Guarigione → `1d8 vitality · Danni: 1d8+1 vitality` senza andare a capo male (a 375 px la colonna è una card: controlla che il testo non sia tagliato).
2. Stessa riga: icona azioni → finestra dadi: bottoni "Danno" (tira con +1) e "Cura" (tira senza +1); titolo del tiro "Cura: Guarigione".
3. Stregone con lo stesso buff, Guarigione lanciata da slot: nella finestra dadi due spunte Potenza (danno ridotta, cura intera); armare quella cura e premere "Cura": +rango.
4. Psichico L7 con Psiche scatenata attiva (toggle situazionale): riga di un incantesimo con varianti d'azione (select 1/2/3 azioni), riga di un incantesimo innato/da oggetto, modale dettaglio e anteprima del browser incantesimi: il danno mostrato include il +2×rango e coincide con quello del tiro.

## Giro di correzione dopo la revisione opus
1. BLOCCANTE, +8 per rango sulla cura: `resolveSpellDamage(..., extraHealing)` aggiunge i PF extra della versione a 2 azioni (`getSpellVariant().extraHealing`, `spellVariants.ts` non modificato) al solo ramo cura; `SpellsPanel.handleOpenDiceBoxForSpell` ora legge `extraHealing` della variante. Prova: Guarigione 2 azioni rango 3 → Cura `3d8+24 vitality`, Danno `3d8 vitality` (con buff +1: `3d8+1`); a 1 azione nessun +8.
2. Innati senza oggetto: riga e tiro usano lo stesso rango (`damageRank` in `SpellsPanel.tsx`, riga innati: il clic ora passa il rango della riga; trucchetti e focus restano al rango automatico). Prova: rango base 1 con rango riga 4 → `3d6+8 fire` per riga e tiro.
3. Etichette: il titolo del tiro di cura usa `{ en: 'Healing', it: 'Cura' }` (maiuscola, come il resto del titolo); il nome della spunta cura ora è "Sorcerous Potency" (come l'altra), quindi il suffisso del tiro in italiano esce "Potenza Stregonesca" tradotto da `localizeSourceName`; la spunta nella lista resta "Potenza Stregonesca (cura)" (`sourceIt`). Il suffisso del tiro NON porta "(cura)": per averlo servirebbe toccare `sourceNameLabel.ts` (fuori elenco).
4. Nota "(+8 cura)": `formatResolvedSpellDamage(..., healingNote)` la mette accanto alla cura (`1d8 vitality (+8 cura) · Danni: 1d8+1 vitality`); `SpellRow.tsx` la passa da `showDamage`.
Test: `spellRollModifiers.test.ts` 54 passati (con spellVariants e typedDice); `npx tsc -b` pulito.

## Righe toccate nei file fuori elenco (autorizzati dal coordinatore)
- `src/components/common/GlobalDiceDisplay.tsx`: nuova `handleSpellHealingRoll` e `healingWord` (righe 521-533), filtro delle spunte che include `spell-healing` (riga 759), bottone "Cura" solo se `spellData.healing` (righe 800-809). Nessuna stringa nuova: riusa `spell.healing` già presente in en/it.
- `src/types/dice.ts`: `healing?: string` in `SpellRollData` (righe 60-61).

## Decisioni richieste
- Conferma dell'etichetta IT "Potenza Stregonesca (cura)".
