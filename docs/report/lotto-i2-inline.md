# Lotto I2: tiri in linea dei talenti al livello e alle scelte del personaggio

## Esito
**Fatto in codice e test; `test:guardie` e `check:delegato` ancora da lanciare (in attesa del via del coordinatore); PR in bozza non ancora aperta.**

Il «tiro in linea» della description di un talento è **testo**: `RichDescription` / `DegreeOfSuccessText` non hanno nessun pulsante di tiro per i `@Damage` dei talenti (verificato aprendo i file). Quello che cambia è quindi il numero che il giocatore legge (e tira a mano) nella description.

`descriptionWithLevelDamage(html, character, feat)` ([featInlineDamage.ts](../../src/utils/featInlineDamage.ts)) riscrive i `@Damage[…]` della description grezza (EN o IT) prima del parser delle annotazioni, tag per tag (`replaceFoundryAnnotation`), con:
- i dadi di una `DamageDice` `{item|id}-inline-damage` con `diceNumber` (Pummeling Whirlpool: 8d6 → 11d6 dal 17°);
- le `DamageAlteration` su `<slug del talento>-inline-damage` o `{item|id}-inline-damage`: numero di dadi (`dice-number`: add/upgrade/downgrade/override), facce (`dice-faces`), tipo (`damage-type`).
Un tiro che l'alterazione cambia diventa dadi semplici (l'eventuale `{etichetta}` cadrebbe: direbbe il testo vecchio). I tag di guarigione non si toccano; un tiro senza parentesi di tipo (`(ceil(@actor.level / 2))d4`) è letto lo stesso.

Punti dove la description di un talento posseduto si legge: `descriptionWithEffectiveFrequency` (dettaglio desktop in FeatsPanel, FeatBrowser, scheda mobile) e la riga del talento-azione in `getCharacterActions` ([characterActions.ts](../../src/utils/characterActions.ts)). `FeatsPanel.tsx:483` mostra il talento nel selettore (non posseduto: testo di base, voluto).

## I 21 «altri» talenti: tabella delle regole `-inline-damage`
(27 regole nei dati dei talenti; la nota del brief «22 talenti con diceNumber» era in realtà «22 file con `-inline-damage`»: solo Pummeling Whirlpool ha una `DamageDice` con `diceNumber` letta da `featInlineDamageRead`.)

| Talento | Regola | Esito |
|---|---|---|
| Pummeling Whirlpool | DamageDice +3 dadi dal 17° | **applicata** (test 1/13/16/17/20, EN/IT, riga azione) |
| Breath Unleashed → Kobold Breath | dice-faces upgrade 8 (toggle `breath-unleashed`) | **applicata** (test: d4 → d8 con la spunta) |
| Megavolt | dice-faces upgrade 12 (spunta `unstable-state`) | **applicata** (test) |
| Celestial Cacophony, Electrify Armor (faces) | dice-faces upgrade, spunta `unstable-state` | letta dallo stesso meccanismo, **non provata a parte** |
| Electrify Armor (+1 dado) | dice-number add, `feature:revolutionary-innovation` | letta (atomo deciso dalla scheda), **non provata** (la sonda con un Inventore senza innovazione scelta non cambia) |
| Battle Hymn to the Lost | damage-type override, scelta giornaliera | **applicata** (test: `untyped` → `slashing`/`piercing`; IT «tagliente»; senza scelta il testo resta) |
| Creature of Myth | damage-type override (scelta `baleful-body`) | letta, ma la description del talento **non ha `@Damage`**: niente da cambiare |
| Versatile Mutation | damage-type override su `spit-ambient-magic-inline-damage` | letta sul talento bersaglio se la scelta si risolve; **non provata** (description senza `@Damage` nei dati) |
| Energy Blessed | dice-number upgrade su `energy-emanation-inline-damage` | **bersaglio assente** dai dati (nessun talento «Energy Emanation») |
| Kobold Breath, Essence Overflow, Pass Vengeful Judgment | damage-type override da `{actor|flags.system.draconicBenefactor…}` / `godlingDomainDamage` | **non decidibile**: la scheda non modella quei flag dell'attore (resta il testo) |
| On Borrowed Time | dice-number upgrade `clamp(2+@actor.conditions.cursebound.value,4,5)` | **non decidibile**: la formula usa il valore della condizione, che il calcolo dei valori non legge |
| Inhale, Exhale! | DamageDice +1 su `dragonet-breath-inline-damage` | **letta altrove** (`dragonetBreath.ts`, voce di `ruleCoverage.json`) |
| Elemental Wrath, Dokkaebi Fire (2), Energized Spark, Explosion of Power (4) | selettore `inline-damage` / `ignition-inline-damage` | **incantesimi o Colpi, fuori lotto** (tipo del danno degli incantesimi innati) |
| Dragonblood Paragon, In the Horde's Grip, Grasping Corpses | Note | **testo** (le Note restano testo) |
| Vicious Vengeance | FlatModifier su `destructive-vengeance-inline-damage` | **letta altrove** (voce di `ruleCoverage.json`) |

Rilevatore K16: l'esclusione messa in H4 per Pummeling Whirlpool è tolta (`o.category === 'feats' && featInlineDamageRead(rule)`). **Correzione dopo la revisione di #201:** il rilevatore delle `DamageAlteration` contava coperta ogni regola con `damage-type` / `dice-faces` / `dice-number`, anche se il lettore non la applicava. Ora, per i talenti con un selettore `…inline-damage`, è coperta solo se il bersaglio esiste nei dati e `featInlineAlterationRead` (la stessa funzione del lettore) è vera; altrimenti `not-read:inline-alteration`. Atomi del predicato che la scheda decide: livello, valore di Cursebound, `feature:` / `feat:` / classe / ascendenza, le spunte proprie del talento, i fatti del tiro stesso; valore calcolabile (le formule con `@actor.conditions` no: il calcolo non le legge e darebbe un numero sbagliato). **Conteggio K16 («non coperte nei tipi parziali»): 14 → 26** (+12: On Borrowed Time, Kobold Breath, Essence Overflow, Pass Vengeful Judgment, Energy Blessed, Dokkaebi Fire, Elemental Wrath, Energized Spark, Explosion of Power ×4, Versatile Mutation o simili: il numero vero è quello dell'audit). Test: `featInlineDamageRoll.test.ts › K16: una DamageAlteration…` (visto rosso prima della correzione).

Modali di classe: ho controllato tutti i `*Modal.tsx` e le liste di talenti: mostrano solo nome e livello oppure testi scritti a mano, nessuna description Foundry di un talento posseduto con `@Damage`. Le uniche viste con la description sono dettaglio talenti (FeatsPanel), FeatBrowser, scheda mobile e riga azione, già coperte. Se la revisione ha in mente un modale preciso, serve il nome.

## Test
`src/utils/featInlineDamageRoll.test.ts` (11 test): Pummeling Whirlpool a 5 livelli, EN e IT, dettaglio e riga azione; talento non posseduto invariato; K16 coperta; facce (Kobold Breath con Breath Unleashed, Megavolt); tipo (Battle Hymn, IT «tagliente»). **Visti rossi** disattivando temporaneamente `featInlineAlterationRead` (3 rossi: Kobold Breath, Megavolt, Battle Hymn) e, prima del primo fix, 4 rossi su Pummeling Whirlpool e K16.

## Da ricontrollare nel browser
- Talenti → dettaglio di Pummeling Whirlpool al 16° e al 17°; Kobold Breath con Breath Unleashed acceso (d8) e spento (d4); Battle Hymn con la scelta dei tipi.
- Il testo letto da `cleanAndParseDescription` per una formula di livello (`(ceil(@actor.level / 2))d8`) è già «umanizzato» dal parser: guardare che dica d8.

## Non verificato
- `test:guardie`, `check:delegato`, suite completa (CI).
- Electrify Armor (+1 dado) e Versatile Mutation non provati su una scheda reale.
