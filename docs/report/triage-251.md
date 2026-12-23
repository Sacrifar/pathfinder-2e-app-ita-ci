# Triage delle 251 regole Foundry non coperte (K16, 2026-11-23)

Solo triage: nessun codice e nessun JSON toccato. Branch `claude/triage-251-e5cfb1`, PR in bozza verso `lavoro/migliorie-6`.

## Esito

- **A, da fare: 133 occorrenze** in 16 lotti piccoli (L1-L16).
- **B, da ignorare con motivo: 118 occorrenze** (93 chiavi). **Applicate** in `ruleCoverage.json` dal lotto `claude/triage-b-ignorate`: l'audit scende da 251 a 133.
- **C, dubbio: 0**. Melodious Spell, l'unica voce C, è stata decisa in A, lotto L13, durante l'applicazione della classe B. Precedente: Conceal Spell ha già `traits: ['subtle']` in `SPELLSHAPE_EFFECTS`.

Ogni classe è stata decisa leggendo la description completa della fonte e il codice dell'app («A cosa serve l'app», `docs/DELEGA.md`). Una fonte passa in B per «letta altrove» solo se il modulo dedicato è chiamato davvero (grep dei chiamanti, senza test): per esempio `exemplarSpark.ts` per Twin Stars, Hurl at the Horizon e Compliant Gold. Una funzione che esiste ma non è collegata resta in A: `getGhostUnarmedChanges`, `getHealDiceSize`/`getHarmDiceSize`, `hasDisarmingFlair`, `hasArtokussFire`.

## Metodo

1. Audit lanciato una volta: `npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts`, con `AUDIT_OUT` nello scratchpad (`rule-coverage.json`). Verde (21 test): 251 non coperte, cioè ItemAlteration 171, DamageDice 56, GrantItem 22, AdjustStrike 1, CriticalSpecialization 1.
2. Per ogni occorrenza ho estratto da `src/data/pf2e` le regole della fonte con quella chiave (predicato compreso) e la description. Sono **206 fonti distinte** (oggetto + forma).
3. La classificazione sta in una mappa «numero della fonte → classe/lotto/motivo» nello scratchpad. Uno script ne genera tabelle, conteggi e lista B, con tre controlli:
   - ogni fonte è classificata una sola volta;
   - le somme per tipo sono 171/56/22/1/1, per 251 in tutto;
   - nessuna chiave `categoria/oggetto|forma` è in parte A e in parte B. Una chiave di `ignoredOccurrences` ignora tutte le regole di quella fonte con quella forma: per questo Parallel Breakthrough `override` resta tutta in A (manca solo l'amp di dancing-blade), mentre `selector:spell-damage` è tutta in B.
4. Le chiavi della lista B vengono dal JSON dell'audit, non sono state ribattute a mano. Questo vale anche per apostrofi, parentesi e «Spell Effect: ».

## Riepilogo per classe e tipo

| Tipo | A (da fare) | B (da ignorare) | C (dubbio) | Totale |
|---|---:|---:|---:|---:|
| ItemAlteration | 83 | 88 | 0 | 171 |
| DamageDice | 46 | 10 | 0 | 56 |
| GrantItem | 3 | 19 | 0 | 22 |
| AdjustStrike | 0 | 1 | 0 | 1 |
| CriticalSpecialization | 1 | 0 | 0 | 1 |
| **Totale** | **133** | **118** | **0** | **251** |

Fonti distinte (oggetto + forma): 206; A 113, B 93, C 0 (Melodious Spell passata da C ad A).

## Classe A: lotti

| Lotto | Titolo | Occorrenze | Stima |
|---|---|---:|:---:|
| L1 | Persistente, splash e dadi del critico sui Colpi naturali | 16 | M |
| L2 | Override di dado e tipo dei Colpi concessi, da provare | 14 | M |
| L3 | Tratti di un solo Colpo (spunta che si spende col Colpo) | 3 | S |
| L4 | Spunte d'azione e dadi extra sul Colpo | 8 | M |
| L5 | Munizione Magnetic Shot | 6 | S |
| L6 | Rune virtuali con interruttore di situazione o tag | 11 | S |
| L7 | Armored Skirt (armatura alterata) | 11 | M |
| L8 | Interruttori dell'oggetto: Sapling Shield e Walking Cauldron | 19 | S |
| L9 | Frequenze e usi giornalieri nel dettaglio del talento | 7 | S |
| L10 | Aree degli incantesimi con spunta (talento o oggetto) | 2 | S |
| L11 | Wand of Widening (lancio da bacchetta) | 18 | M |
| L12 | Dadi degli incantesimi | 6 | S |
| L13 | Plasmaggi mancanti nella tabella SPELLSHAPE_EFFECTS | 5 | S |
| L14 | Effetti di taglia: Ingrandire | 1 | M |
| L15 | Azioni concesse da un pacchetto non caricato | 2 | S |
| L16 | Varie piccole (tipo di danno, tratto su Colpo concesso, promemoria) | 4 | S |

Ordine suggerito per impatto al tavolo:
1. L1 e L2: danno dei Colpi naturali, il più frequente al tavolo.
2. L7 e L8: CA e scudo.
3. L12: Heal/Harm.
4. L4 e L3.
5. L6 e L5.
6. Gli altri.

L11 dipende dal flusso «lancio da bacchetta», che oggi non esiste.

### L1. Persistente, splash e dadi del critico sui Colpi naturali (16 occorrenze, stima M)

- **Forma**: il pulsante «Danno persistente (solo su colpo critico)» o un dado extra sul Colpo. Si applica da solo quando il selettore `<slug>-damage` coincide con un Colpo concesso della scheda: claw, jaws, fangs, quills, seedpod, foxfire, nectar, horns, fist, spectral dagger. Lo splash è un pulsante a parte.
- **Prima di iniziare**: provare che il Colpo esiste per ogni fonte. Oggi esistono i Colpi concessi da una regola Strike; la Spectral Dagger e il Colpo di Potent Nectar vanno verificati.
- **File probabili**: readDamageDice (situationalEffects.ts / weaponOptionalModifiers.ts), persistentStrikeRolls.ts, PersistentStrikeButtons.tsx, grantedUnarmedStrikes.ts.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| DamageDice | feats/Spectral Dagger | 2 | `selector:spectral-dagger-damage` | 1 |
| DamageDice | feats/Feeding Frenzy | 6 | `selector:jaws-damage` | 1 |
| DamageDice | feats/Soul Bleed | 6 | `persistent` | 1 |
| DamageDice | feats/Accursed Touch | 8 | `persistent` | 1 |
| DamageDice | feats/Vicious Fangs | 8 | `selector:fangs-damage` | 1 |
| DamageDice | feats/Accursed Claws | 9 | `persistent` | 1 |
| DamageDice | feats/Aggravating Scratch | 9 | `persistent` | 1 |
| DamageDice | feats/Bloodletting Fangs | 9 | `selector:fangs-damage` | 1 |
| DamageDice | feats/Fox Arson | 9 | `persistent` | 1 |
| DamageDice | feats/Piercing Quills | 9 | `selector:quills-damage` | 1 |
| DamageDice | feats/Thorned Seedpod | 9 | `persistent` | 1 |
| DamageDice | feats/Channel Rot | 10 | `persistent` | 1 |
| DamageDice | feats/Potent Nectar | 17 | `persistent` | 1 |
| DamageDice | feats/Potent Nectar | 17 | `splash` | 1 |
| DamageDice | equipment/Tidal Crossbow | 13 | `splash` | 1 |
| DamageDice | effects/Effect: Kishin Rage | 1 | `selector:horns-damage` | 1 |

### L2. Override di dado e tipo dei Colpi concessi, da provare (14 occorrenze, stima M)

- **Forma**: si applica da solo. `alterStrike` sa già leggere dado e tipo: il lotto costruisce in un test il Colpo reale di ogni fonte e la aggiunge a `STRIKE_OVERRIDE_PROVEN`.
- **Interruttori già presenti nei dati**: enhancement (Automaton), digging wedge (Breaker Surki), solar flame (Iris of the Sky). Petrified Skin si decide dai PF della scheda (meno del 50%).
- **Casi particolari**:
  - Ghost Dedication: `getGhostUnarmedChanges` esiste ma nessuno la chiama.
  - Hand of the Lich: il dado d6 c'è già (fistStrike.ts), manca il tipo «negativo» (void).
  - Guerrilla Weaponry: dado d4 e numero di dadi con la runa striking sulla cerbottana.
- **File probabili**: grantedStrikeAlterations.ts (alterStrike), ruleCoverage.ts (STRIKE_OVERRIDE_PROVEN), fistStrike.ts, ghostArchetype.ts.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| DamageDice | feats/Automaton Armament | 1 | `override` | 2 |
| DamageDice | feats/Energy Beam | 1 | `override` | 1 |
| DamageDice | feats/Puncturing Horn | 1 | `override` | 1 |
| DamageDice | feats/Steelhoof | 1 | `override` | 1 |
| DamageDice | feats/Ghost Dedication | 2 | `override` | 1 |
| DamageDice | feats/Claws of the Dragon | 4 | `override` | 1 |
| ItemAlteration | feats/Guerrilla Weaponry | 4 | `property:damage-dice-faces` | 1 |
| DamageDice | feats/Guerrilla Weaponry | 4 | `override` | 1 |
| DamageDice | feats/Powerful Lash | 6 | `override` | 1 |
| DamageDice | feats/Petrified Skin | 12 | `override` | 1 |
| DamageDice | feats/Hand of the Lich | 14 | `override` | 1 |
| DamageDice | heritages/Breaker Surki | — | `override` | 1 |
| DamageDice | equipment/Iris of the Sky | 6 | `override` | 1 |

### L3. Tratti di un solo Colpo (spunta che si spende col Colpo) (3 occorrenze, stima S)

- **Forma**: una spunta sul Colpo che si spegne dopo il tiro. Il deadly cambia il dado del critico: d8 per Death from Above, d4 per Skysunder. Lo splash del Bolt of War (Jistkan) va insieme al suo danno, che sta nella description.
- **File probabili**: strikeTraitToggles.ts (singleUse, come Follow-Up Assault), strikePropertyRules.ts (ITEM_ALTERATION_PER_ACTION_SLUGS).

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | feats/Death from Above | 8 | `property:traits` | 1 |
| ItemAlteration | equipment/Jistkan War Crossbow | 18 | `property:traits` | 1 |
| ItemAlteration | equipment/Skysunder | 4 | `property:traits` | 1 |

### L4. Spunte d'azione e dadi extra sul Colpo (8 occorrenze, stima M)

- **Forma**: una spunta sul tiro di danno del Colpo, per ciascuna fonte:
  - Draining Strike: numero di servitori distrutti, da 1 a 3.
  - Exude Demonic Corruption: effetto di 1 round sui Colpi in mischia.
  - Stonebane: bersaglio costrutto o di terra.
  - Artery Map: bersaglio fuori guardia, danno persistente; serve la formula `match`.
  - Piston Gauntlets: attivazione una volta al giorno.
  - Artokus's Fire: danno persistente della bomba di fuoco dell'alchimista.
  - Secrets of Steel: spunta «Bespell Strikes», che dà la specializzazione critica e 1d8 non moltiplicato sul critico.
- **Senza spunta**: Gird Champion si applica da solo sull'arma favorita già scelta (+1d6 spirituale).
- **File probabili**: strikeActionTicks.ts, situationalEffects.ts (OptionalRollModifier), necromancerSimpleFeats.ts, alchemistSimpleFeats.ts, grantedCritSpec.ts (scelta godlingWeapon).

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| DamageDice | feats/Draining Strike | 2 | `selector:strike-damage` | 1 |
| DamageDice | feats/Artery Map | 6 | `persistent` | 1 |
| DamageDice | feats/Artokus's Fire | 6 | `persistent` | 1 |
| DamageDice | feats/Exude Demonic Corruption | 8 | `selector:damage` | 1 |
| CriticalSpecialization | feats/Secrets of Steel | 10 | `crit-spec:solo-spunta-manuale` | 1 |
| DamageDice | feats/Stonebane | 10 | `selector:stonestrike-damage` | 1 |
| DamageDice | feats/Gird Champion | 16 | `selector:{actor\|flags.system.godlingWeapon}-damage` | 1 |
| DamageDice | equipment/Piston Gauntlets | 13 | `selector:{item\|_id}-damage` | 1 |

### L5. Munizione Magnetic Shot (6 occorrenze, stima S)

- **Forma**: munizione caricata sulla carta del Colpo a distanza. Quando la munizione è caricata e attivata, i dadi d'arma extra (2/3/4) e il deadly d8/d10/d12 si applicano da soli. Il +1/+2 al tiro contro armature di metallo resta una spunta di bersaglio.
- **File probabili**: loadedAmmo.ts, grantedStrikeAlterations.ts.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | equipment/Magnetic Shot (Greater) | 17 | `property:traits` | 1 |
| DamageDice | equipment/Magnetic Shot (Greater) | 17 | `selector:{item\|id}-ranged-damage` | 1 |
| ItemAlteration | equipment/Magnetic Shot (Lesser) | 7 | `property:traits` | 1 |
| DamageDice | equipment/Magnetic Shot (Lesser) | 7 | `selector:{item\|id}-ranged-damage` | 1 |
| ItemAlteration | equipment/Magnetic Shot (Moderate) | 12 | `property:traits` | 1 |
| DamageDice | equipment/Magnetic Shot (Moderate) | 12 | `selector:{item\|id}-ranged-damage` | 1 |

### L6. Rune virtuali con interruttore di situazione o tag (11 occorrenze, stima S)

- **Forma**:
  - Gloom Blade e Frost Fair Yanyuedao: spunta di situazione («luce fioca o buio», «freddo intenso») che alza le rune, prendendo il valore più alto.
  - Berserker's Cloak: dare il tag `instinct-unarmed-strike` ai Colpi della Furia dell'istinto animale.
  - Core Cannon: la runa si sceglie sull'effetto.
- **File probabili**: grantedStrikeAlterations.ts (strikeAlterationRunes), situationalEffects.ts, barbarian*.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | equipment/Berserker's Cloak | 12 | `property:runes-potency` | 1 |
| ItemAlteration | equipment/Berserker's Cloak | 12 | `property:runes-striking` | 1 |
| ItemAlteration | equipment/Berserker's Cloak (Greater) | 19 | `property:runes-potency` | 1 |
| ItemAlteration | equipment/Berserker's Cloak (Greater) | 19 | `property:runes-striking` | 1 |
| ItemAlteration | equipment/Frost Fair Yanyuedao | 14 | `property:runes-potency` | 1 |
| ItemAlteration | equipment/Frost Fair Yanyuedao | 14 | `property:runes-striking` | 1 |
| ItemAlteration | equipment/Gloom Blade | 9 | `property:runes-potency` | 1 |
| ItemAlteration | equipment/Gloom Blade | 9 | `property:runes-striking` | 1 |
| ItemAlteration | effects/Effect: Core Cannon | 17 | `property:runes-potency` | 3 |

### L7. Armored Skirt (armatura alterata) (11 occorrenze, stima M)

- **Forma**: si applica da sola quando la gonna è indossata con un'armatura base compatibile. Cambia:
  - CA ±1;
  - penalità alle prove;
  - limite di Destrezza;
  - Forza richiesta;
  - tratto rumoroso;
  - categoria, di un passo più pesante, quindi anche la competenza usata.
- **File probabili**: recalcDefenses.ts (CA), armatura equipaggiata (bonus, penalità alle prove, limite di Destrezza, Forza, categoria), grantedItems.ts (lettore ac-bonus di Reinforced Chassis).

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | equipment/Armored Skirt | 0 | `property:ac-bonus` | 2 |
| ItemAlteration | equipment/Armored Skirt | 0 | `property:check-penalty` | 2 |
| ItemAlteration | equipment/Armored Skirt | 0 | `property:dex-cap` | 2 |
| ItemAlteration | equipment/Armored Skirt | 0 | `property:strength` | 2 |
| ItemAlteration | equipment/Armored Skirt | 0 | `property:traits` | 1 |
| ItemAlteration | equipment/Armored Skirt | 0 | `property:category` | 2 |

### L8. Interruttori dell'oggetto: Sapling Shield e Walking Cauldron (19 occorrenze, stima S)

- **Forma**: un interruttore dell'oggetto (RollOption dei dati).
  - Sapling Shield espanso: +1 alla CA dello scudo, +2 alla durezza, Ingombro diverso.
  - Walking Cauldron che cammina: Ingombro 0.
- **File probabili**: scudo impugnato (CA, durezza), ingombro, rollOptionToggleName.ts.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | equipment/Walking Cauldron | 1 | `property:bulk` | 1 |
| ItemAlteration | equipment/Sapling Shield (Minor) | 3 | `property:ac-bonus` | 1 |
| ItemAlteration | equipment/Sapling Shield (Minor) | 3 | `property:hardness` | 1 |
| ItemAlteration | equipment/Sapling Shield (Minor) | 3 | `property:bulk` | 1 |
| ItemAlteration | equipment/Sapling Shield (Lesser) | 6 | `property:ac-bonus` | 1 |
| ItemAlteration | equipment/Sapling Shield (Lesser) | 6 | `property:hardness` | 1 |
| ItemAlteration | equipment/Sapling Shield (Lesser) | 6 | `property:bulk` | 1 |
| ItemAlteration | equipment/Sapling Shield (Moderate) | 9 | `property:ac-bonus` | 1 |
| ItemAlteration | equipment/Sapling Shield (Moderate) | 9 | `property:hardness` | 1 |
| ItemAlteration | equipment/Sapling Shield (Moderate) | 9 | `property:bulk` | 1 |
| ItemAlteration | equipment/Sapling Shield (Greater) | 12 | `property:ac-bonus` | 1 |
| ItemAlteration | equipment/Sapling Shield (Greater) | 12 | `property:hardness` | 1 |
| ItemAlteration | equipment/Sapling Shield (Greater) | 12 | `property:bulk` | 1 |
| ItemAlteration | equipment/Sapling Shield (Major) | 15 | `property:ac-bonus` | 1 |
| ItemAlteration | equipment/Sapling Shield (Major) | 15 | `property:hardness` | 1 |
| ItemAlteration | equipment/Sapling Shield (Major) | 15 | `property:bulk` | 1 |
| ItemAlteration | equipment/Sapling Shield (True) | 18 | `property:ac-bonus` | 1 |
| ItemAlteration | equipment/Sapling Shield (True) | 18 | `property:hardness` | 1 |
| ItemAlteration | equipment/Sapling Shield (True) | 18 | `property:bulk` | 1 |

### L9. Frequenze e usi giornalieri nel dettaglio del talento (7 occorrenze, stima S)

- **Forma**: un promemoria vicino a dove serve. Si estende featFrequency.ts in tre direzioni:
  - `frequency-max`, cioè usi al giorno: Ka Stone Ritual (= numero di talenti dell'archetipo), Poison Weapon (= livello), Ancillary Motes (+1), Many Guises (3), Dragonblood Paragon (2);
  - le azioni come bersaglio (Unbelievable Luck);
  - Rain of Bolts con l'interruttore enhancement.
- **File probabili**: featFrequency.ts, FeatsPanel.tsx (getDetailNote).

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | feats/Ka Stone Ritual | 4 | `property:frequency-max` | 1 |
| ItemAlteration | feats/Poison Weapon | 4 | `property:frequency-max` | 1 |
| ItemAlteration | feats/Unbelievable Luck | 8 | `property:frequency-per` | 1 |
| ItemAlteration | feats/Ancillary Motes | 9 | `property:frequency-max` | 1 |
| ItemAlteration | feats/Dragonblood Paragon | 9 | `property:frequency-max` | 1 |
| ItemAlteration | feats/Many Guises (Kitsune) | 9 | `property:frequency-max` | 1 |
| ItemAlteration | feats/Rain of Bolts | 9 | `property:frequency-per` | 1 |

### L10. Aree degli incantesimi con spunta (talento o oggetto) (2 occorrenze, stima S)

- **Forma**: una spunta sul lancio.
  - Overwhelming Harm: harm a 3 azioni, emanazione di 18 m.
  - Folding Drums: con l'oggetto attivato, i trucchetti di composizione in emanazione guadagnano 9 m.
- **File probabili**: spellshapeEffects.ts (applyAreaRule), barra del lancio.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | feats/Overwhelming Harm | 4 | `property:area-size` | 1 |
| ItemAlteration | equipment/Folding Drums | 5 | `property:area-size` | 1 |

### L11. Wand of Widening (lancio da bacchetta) (18 occorrenze, stima M)

- **Prerequisito** (lotto F2): il flusso «lancio da bacchetta» non esiste ancora.
- **Forma**: una spunta sul lancio di un incantesimo di rango ≤ al rango della bacchetta, con la bacchetta in inventario. Effetto:
  - +1,5 m al raggio di un'esplosione di almeno 3 m;
  - +1,5 m o +3 m a coni e linee.
  Una volta al giorno, più il sovraccarico.
- **File probabili**: ItemActivationsSection, barra del lancio, applyAreaRule.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | equipment/Wand of Widening (1st-Rank Spell) | 4 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (2nd-Rank Spell) | 6 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (3rd-Rank Spell) | 8 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (4th-Rank Spell) | 10 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (5th-Rank Spell) | 12 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (6th-Rank Spell) | 14 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (7th-Rank Spell) | 16 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (8th-Rank Spell) | 18 | `property:area-size` | 2 |
| ItemAlteration | equipment/Wand of Widening (9th-Rank Spell) | 20 | `property:area-size` | 2 |

### L12. Dadi degli incantesimi (6 occorrenze, stima S)

- **Forma**: si applica da solo.
  - Healing/Harming Hands: d10 sul tiro di heal/harm. Le funzioni esistono, ma oggi solo il ClericModal le mostra.
  - Parallel Breakthrough: aggiungere l'amp di dancing-blade; gli altri trucchetti sono già in psychicAmpData.ts.
- **File probabili**: clericDivineFont.ts (getHealDiceSize/getHarmDiceSize, oggi non chiamate dal tiro), psychicAmpData.ts.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| DamageDice | feats/Harming Hands | 1 | `override` | 1 |
| DamageDice | feats/Healing Hands | 1 | `override` | 1 |
| DamageDice | feats/Parallel Breakthrough | 6 | `override` | 4 |

### L13. Plasmaggi mancanti nella tabella SPELLSHAPE_EFFECTS (5 occorrenze, stima S)

- **Forma**: una voce nella tabella, come gli altri plasmaggi.
  - Knowledge of Shapes e Mystery Conduit: tratto cursebound.
  - Purifying Spell: tratto acqua.
  - Consecrate Spell: costa 1 Punto Focalizzazione e dà danno spirituale o vitale extra pari al rango degli incantesimi di focalizzazione, con una spunta sul bersaglio non morto.
  - Melodious Spell: tratto Celato, come Conceal Spell (`traits: ['subtle']`). Se il giocatore combina anche Creare un Diversivo, Demoralizzare, Esibirsi o Richiesta, l'incantesimo deve avere un tratto uditivo, emotivo, sonoro o visivo: questa limitazione è un promemoria breve sulla voce, non un blocco.
- **File probabili**: spellshapeEffects.ts.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | feats/Knowledge of Shapes | 4 | `property:traits` | 1 |
| ItemAlteration | feats/Melodious Spell | 4 | `property:traits` | 1 |
| ItemAlteration | feats/Consecrate Spell | 10 | `property:focus-point-cost` | 1 |
| ItemAlteration | feats/Purifying Spell | 12 | `property:traits` | 1 |
| ItemAlteration | feats/Mystery Conduit | 20 | `property:traits` | 1 |

### L14. Effetti di taglia: Ingrandire (1 occorrenza, stima M)

- **Forma**: un effetto accendibile che dà:
  - taglia Grande;
  - portata +1,5 m;
  - +2 di stato al danno in mischia;
  - Maldestro 1 (condizione derivata già scritta in grantedConditions.ts).
- **Perché manca oggi**: l'effetto è escluso dalla libreria perché ha CreatureSize.
- **File probabili**: effect-library.json / effectLibrary.ts, grantedConditions.ts (Maldestro 1 già previsto), portata, danno in mischia.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| GrantItem | effects/Spell Effect: Enlarge | — | `pack:conditionitems:effetto-non-in-libreria` | 1 |

### L15. Azioni concesse da un pacchetto non caricato (2 occorrenze, stima S)

- **Forma**: mostrare l'azione concessa con il suo testo: Exhale Poison per Iron Lung, Protector's Interdiction per Protective Spirit Mask. Il testo dell'azione non è nella description del talento. I file sono in `src/data/pf2e/adventure-specific-actions`, ma la scheda non li carica.
- **File probabili**: scripts/generate-pf2e-data.mjs (adventure-specific-actions), elenco azioni del talento.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| GrantItem | feats/Iron Lung | 14 | `pack:adventure-specific-actions` | 1 |
| GrantItem | feats/Protective Spirit Mask | 20 | `pack:adventure-specific-actions` | 1 |

### L16. Varie piccole (tipo di danno, tratto su Colpo concesso, promemoria) (4 occorrenze, stima S)

- **Forma**:
  - Firework Technician: tipo fuoco per i versatile vial, applicato da solo.
  - Bestial Manifestation: deadly d6 sul Colpo scelto quando c'è Bestial Brutality, applicato da solo.
  - Disarming Flair: promemoria «Disarmare ha il tratto bravado». `hasDisarmingFlair` esiste ma non è chiamata, e il suo commento è pre-Remaster.
  - Pummeling Whirlpool: 11d6 dal 17° livello invece di 8d6, sul tiro in linea dell'azione.
- **File probabili**: alchemist (versatile vial), grantedStrikeAlterations.ts, swashbucklerSimpleFeats.ts, danno in linea delle azioni.

| Tipo | Fonte | Liv. | Forma | N |
|---|---|---:|---|---:|
| ItemAlteration | feats/Bestial Manifestation | 1 | `property:traits` | 1 |
| ItemAlteration | feats/Disarming Flair | 1 | `property:traits` | 1 |
| ItemAlteration | feats/Firework Technician Dedication | 2 | `property:damage-type` | 1 |
| DamageDice | feats/Pummeling Whirlpool | 13 | `selector:{item\|id}-inline-damage` | 1 |

## Classe B: da ignorare, con motivo

Le chiavi qui sotto sono pronte da incollare in `src/audit/ruleCoverage.json`, dentro `types.<Tipo>.ignoredOccurrences`. Una chiave copre tutte le regole di quella fonte con quella forma. Non sono state applicate.

Dove il motivo è «letto da X», il modulo X è chiamato davvero dalla scheda: l'ho verificato con il grep dei chiamanti, test esclusi.

### ItemAlteration (88 occorrenze, 68 chiavi)

```json
        "feats/Blood Rising|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Breath of the Dragon (Dragonblood)|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Divine Castigation|property:traits": "tratto santo/sacrilego aggiunto a heal/harm per colpire chi ha il tratto opposto: dipende dal bersaglio, i dadi non cambiano e il tipo spirituale lo dice la description (triage 251)",
        "feats/Dokkaebi Fire|property:traits": "tratto dell'incantesimo innato o di focalizzazione (o tag ancestral-spell): non cambia nessun numero della scheda; conta solo per il bersaglio, che gestisce il GM (triage 251)",
        "feats/Dragonet Breath|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Elemental Wrath|property:traits": "tratto dell'incantesimo innato o di focalizzazione (o tag ancestral-spell): non cambia nessun numero della scheda; conta solo per il bersaglio, che gestisce il GM (triage 251)",
        "feats/Kobold Breath|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Raging Intimidation|property:traits": "tratto rage su Demoralizzare e Scare to Death: permette di usarli in Furia; la scheda non vieta azioni durante la Furia, nessun numero (triage 251)",
        "feats/Sanctified Soul|property:traits": "tratto sanctified sulle azioni dell'Esemplare che fanno danno spirituale: il tratto santo/sacrilego sui Colpi e' gia' in exemplarSpark.ts (getExemplarStrikeTraits), come l'AdjustStrike ignorata nel lotto D7 (triage 251)",
        "feats/Twin Stars|property:traits": "tratto twin dell'icona divisa: letto da exemplarSpark.ts (isTwinSplitWeapon aggiunge twin all'arma) (triage 251)",
        "feats/Bloodrager Dedication|property:traits": "tratto rage sugli incantesimi del repertorio durante la Furia: permette di lanciarli in Furia; la scheda non vieta i lanci, nessun numero (triage 251)",
        "feats/Familiar's Language|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Hurl at the Horizon|property:traits": "tratto thrown 15 dell'icona: letto da exemplarSpark.ts (effect thrown-trait) (triage 251)",
        "feats/Oath of the Avenger|property:traits": "lay on hands contro il bersaglio del giuramento: tipo spirituale invece di vitale, scelto al tavolo contro quel bersaglio; i dadi non cambiano (triage 251)",
        "feats/Spellshifter Dedication|property:name": "rinomina e descrizione dell'azione Shift Spell in Foundry per la variante scelta: nessun numero, il testo della variante e' gia' nella description del talento (triage 251)",
        "feats/Vengeful Oath|property:traits": "tratto santo di lay on hands contro il bersaglio del giuramento: dipende dal bersaglio, i dadi non cambiano (triage 251)",
        "feats/Werecreature Dedication|property:traits": "tratto e descrizione dell'azione Change Shape: non cambia nessun numero della scheda (triage 251)",
        "feats/Analyze Magic|property:name": "rinomina e descrizione dell'azione Shift Spell in Foundry per la variante scelta: nessun numero, il testo della variante e' gia' nella description del talento (triage 251)",
        "feats/Draconic Fury|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Draconic Resilience|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Duo Dragon Kick|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Elemental Substitution|property:name": "rinomina e descrizione dell'azione Shift Spell in Foundry per la variante scelta: nessun numero, il testo della variante e' gia' nella description del talento (triage 251)",
        "feats/Irezoko Tattoo|property:traits": "tratto della classe sul talento Irezoko Tattoo: nessun numero (triage 251)",
        "feats/Megaton Strike|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Shadowy Disguise|property:traits": "tratto dell'incantesimo innato o di focalizzazione (o tag ancestral-spell): non cambia nessun numero della scheda; conta solo per il bersaglio, che gestisce il GM (triage 251)",
        "feats/Storming Gaze|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Blessed Sentinel|property:traits": "tratto santo per il solo Colpo dell'azione: conta per la debolezza del bersaglio al santo, che gestisce il GM; l'1d4 spirituale extra e' testo del talento (triage 251)",
        "feats/Dismantle Spell|property:name": "rinomina e descrizione dell'azione Shift Spell in Foundry per la variante scelta: nessun numero, il testo della variante e' gia' nella description del talento (triage 251)",
        "feats/Dragon's Rage Breath|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Elemental Explosion|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Essence Overflow|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Flexible Nexus|property:traits": "tratto del tipo di danno scelto per le capacita' del Living Nexus: il tratto non cambia numeri e il tipo lo sceglie il giocatore a ogni uso (triage 251)",
        "feats/Megavolt|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Mesmerizing Gaze|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Psi Development|property:focus-point-cost": "costo di 1 Punto Focalizzazione dell'amp: lo spende psychicAmps.ts, che toglie 1 punto dalla riserva della scheda a ogni amp (triage 251)",
        "feats/Strain Mind|property:focus-point-cost": "Strain Mind (amp a 0 Punti Focalizzazione con perdita di PF): letto da psychicAmps.ts (AmpKind strain-mind) (triage 251)",
        "feats/Witch's Charge|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Xidao Sea Mine Drop|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Guardian Lion Roar|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Mutant Physique|property:damage-dice-faces": "dado un passo piu' grande di artigli e fauci del mutageno bestiale: letto da alchemistPhysicalMutagens.ts (STEP_UP con hasMutantPhysiqueAvailable) (triage 251)",
        "feats/Mutant Physique|property:traits": "deadly d10 di artigli e fauci del mutageno bestiale: letto da alchemistPhysicalMutagens.ts (tratto deadly-d10 con hasMutantPhysiqueAvailable) (triage 251)",
        "feats/Breath Like Honey|property:traits": "tratto dell'incantesimo innato o di focalizzazione (o tag ancestral-spell): non cambia nessun numero della scheda; conta solo per il bersaglio, che gestisce il GM (triage 251)",
        "feats/Invoke the Elements|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Distracting Explosion|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Electrify Armor|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Feast Planner|property:traits": "tratto primal sul rituale Fortifying Brew: nessun numero (triage 251)",
        "feats/Acknowledge Fan|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Celestial Cacophony|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Compliant Gold|property:traits": "tratto reach dell'icona: letto da exemplarSpark.ts (effect reach-trait) (triage 251)",
        "feats/Deep Freeze|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "feats/Dragon's Rage Wings|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Empiricist's Eye|property:traits": "Point Out perde il tratto uditivo: nessun numero, cambia solo come si comunica al tavolo (triage 251)",
        "feats/Familiar's Eyes|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Redirect Spell|property:name": "rinomina e descrizione dell'azione Shift Spell in Foundry per la variante scelta: nessun numero, il testo della variante e' gia' nella description del talento (triage 251)",
        "feats/Glamour|property:traits": "toglie il tratto sorcerer a Fey Glamour lanciato come incantesimo d'ascendenza: nessun numero (triage 251)",
        "feats/Water to Water|property:traits": "tratto dell'incantesimo innato o di focalizzazione (o tag ancestral-spell): non cambia nessun numero della scheda; conta solo per il bersaglio, che gestisce il GM (triage 251)",
        "feats/Impossible Riposte|property:damage-type": "Opportune Riposte che devia un attacco a distanza: il tipo di danno e' quello dell'attacco nemico che l'ha innescata, lo sa solo il tavolo; i dadi non cambiano (triage 251)",
        "feats/Deadly Grace|property:traits": "deadly d8 delle armi agili/accurate senza deadly e dadi raddoppiati: letto da swashbucklerStrike.ts (swashbuckler:deadly-grace) (triage 251)",
        "feats/Diverse Mystery|property:traits": "tratto cursebound sull'incantesimo scelto: ricorda solo che il lancio aumenta la maledizione; il contatore della maledizione e' gia' nella scheda dell'Oracolo (oracleCurse.ts) (triage 251)",
        "feats/Overwhelming Blow|property:traits": "deadly d12 sul critico che sostituisce quello dell'arma: letto da fighterStrikeModifiers.ts (fighter:overwhelming-blow-deadly) (triage 251)",
        "feats/Siphon Power|property:traits": "tratto dell'azione/attivita' del talento (tradizione, tipo di danno, elemento): non cambia nessun numero della scheda; conta per resistenze, debolezze e immunita' del bersaglio, che gestisce il GM (triage 251)",
        "feats/Negate Damage|property:traits": "tratto unstable aggiunto quando il giocatore usa la Funzione instabile: la prova semplice e il guasto dell'innovazione sono gia' in inventorUnstable.ts (spunta di malfunzionamento), il tratto non cambia altri numeri (triage 251)",
        "heritages/Beastkin|property:traits": "tratto e descrizione dell'azione Change Shape: non cambia nessun numero della scheda (triage 251)",
        "heritages/Makari Lizardfolk|property:traits": "toglie il tratto manipolare al trucchetto innato: nessun numero (il lancio resta di 2 azioni) (triage 251)",
        "ancestries/Kitsune|property:traits": "tratto e descrizione dell'azione Change Shape: non cambia nessun numero della scheda (triage 251)",
        "ancestries/Tanuki|property:traits": "tratto e descrizione dell'azione Change Shape: non cambia nessun numero della scheda (triage 251)",
        "ancestries/Yaoguai|property:traits": "tratto e descrizione dell'azione Change Shape: non cambia nessun numero della scheda (triage 251)",
        "equipment/Shadow Signet|property:defense-passive": "il tiro d'attacco dell'incantesimo si confronta con la CD di Tempra o Riflessi invece della CA: il confronto lo fa il GM, il tiro del giocatore non cambia (triage 251)"
```

### DamageDice (10 occorrenze, 5 chiavi)

```json
        "feats/Inhale, Exhale!|selector:dragonet-breath-inline-damage": "dado extra del soffio con Inhale, Exhale!: letto da dragonetBreath.ts (INHALE_EXHALE_TOGGLE, DragonetBreathCard) (triage 251)",
        "feats/Animal Strength|selector:jaws-damage": "1d6 sanguinamento persistente sul critico delle fauci: letto da rangerFeatEffects.ts (ranger:animal-strength:bleed) (triage 251)",
        "feats/Animal Strength|selector:claw-damage": "1d6 sanguinamento persistente sul critico degli artigli: letto da rangerFeatEffects.ts (ranger:animal-strength:bleed) (triage 251)",
        "feats/Parallel Breakthrough|selector:spell-damage": "dadi degli amp dei trucchetti psi: l'amp numerico di telekinetic-projectile, telekinetic-rend, frostbite, imaginary-weapon e phase-bolt e' in psychicAmpData.ts (getStandardAmp per slug), letto da PsychicAmpPanel (triage 251)",
        "feats/Syu Tak-nwa's Deadly Hair|override": "dado d6 dei capelli viventi: letto da grantedUnarmedStrikes.ts (applyDeadlyHair) (triage 251)"
```

### GrantItem (19 occorrenze, 19 chiavi)

```json
        "feats/Brightsoul|pack:spell-effects": "GrantItem dell'effetto Light: e' solo luce; la penalita' a Furtivita' e il bonus ai TS del talento sono FlatModifier propri, letti a parte (triage 251)",
        "backgrounds/Always Chosen Last|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Amateur Director|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Art Tutor|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Bully or Baiter?|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Close Ties|pack:adventure-specific-actions": "background dell'Adventure Path Season of Ghosts: il Seasonal Boon e' un'azione di quella campagna (compendio adventure-specific-actions); i talenti concessi dalla stessa fonte sono gia' letti (triage 251)",
        "backgrounds/Folklore Enthusiast|pack:adventure-specific-actions": "background dell'Adventure Path Season of Ghosts: il Seasonal Boon e' un'azione di quella campagna (compendio adventure-specific-actions); i talenti concessi dalla stessa fonte sono gia' letti (triage 251)",
        "backgrounds/Northridge Scholar|pack:adventure-specific-actions": "background dell'Adventure Path Season of Ghosts: il Seasonal Boon e' un'azione di quella campagna (compendio adventure-specific-actions); i talenti concessi dalla stessa fonte sono gia' letti (triage 251)",
        "backgrounds/Outskirt Dweller|pack:adventure-specific-actions": "background dell'Adventure Path Season of Ghosts: il Seasonal Boon e' un'azione di quella campagna (compendio adventure-specific-actions); i talenti concessi dalla stessa fonte sono gia' letti (triage 251)",
        "backgrounds/Sideshow Scion|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Southbank Traditionalist|pack:adventure-specific-actions": "background dell'Adventure Path Season of Ghosts: il Seasonal Boon e' un'azione di quella campagna (compendio adventure-specific-actions); i talenti concessi dalla stessa fonte sono gia' letti (triage 251)",
        "backgrounds/Supportive Sponsor|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Town Troublemaker|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Wandering Libertine|pack:campaign-effects": "background dell'Adventure Path Curtain Call: il Persona Trait e' un effetto di campagna (compendio campaign-effects), non serve fuori da quella campagna (triage 251)",
        "backgrounds/Willowshore Urchin|pack:adventure-specific-actions": "background dell'Adventure Path Season of Ghosts: il Seasonal Boon e' un'azione di quella campagna (compendio adventure-specific-actions); i talenti concessi dalla stessa fonte sono gia' letti (triage 251)",
        "equipment/Pistol Wand|pack:equipment-srd": "il Reinforced Stock e' parte fissa della Pistol Wand (le permette i Colpi in mischia), non un oggetto separato da mettere in inventario (triage 251)",
        "effects/Spell Effect: Enlarge Companion|pack:conditionitems:effetto-non-in-libreria": "Enlarge Companion va sul compagno animale: la scheda del compagno non ha condizioni, Maldestro 1 non ha dove applicarsi (triage 251)",
        "effects/Spell Effect: Divine Vessel|pack:conditionitems:effetto-non-in-libreria": "Divine Vessel e' un effetto pre-Remaster (Core Rulebook, remaster false, sceglie un allineamento) e l'incantesimo non e' nei dati degli incantesimi caricati (triage 251)",
        "effects/Spell Effect: Divine Vessel (9th level)|pack:conditionitems:effetto-non-in-libreria": "Divine Vessel e' un effetto pre-Remaster (Core Rulebook, remaster false, sceglie un allineamento) e l'incantesimo non e' nei dati degli incantesimi caricati (triage 251)"
```

### AdjustStrike (1 occorrenza, 1 chiave)

```json
        "feats/Elemental Spark|not-read:item-choice:traits": "tratto dell'elemento sullo sprite's spark solo quando si infligge il tipo versatile scelto al momento del tiro: la scheda non ha la scelta del tipo versatile e il tratto non cambia numeri (triage 251)"
```

## Classe C: dubbi

Nessuna voce aperta.

**Decisa: ItemAlteration `feats/Melodious Spell|property:traits` → A, lotto L13** (decisione presa con l'advisor durante l'applicazione della classe B).

- **Motivo**: Conceal Spell è già in `SPELLSHAPE_EFFECTS` con `traits: ['subtle']`, quindi la barra del lancio mostra già il tratto Celato per un plasmaggio equivalente. Al tavolo il giocatore vede lo stesso tratto con entrambi.
- **Limitazione**: con un'azione combinata, l'incantesimo deve avere un tratto uditivo, emotivo, sonoro o visivo. È un promemoria breve sulla voce, non un blocco.
- **Quando non si combina un'azione**: il tratto vale sempre.

Era la «Decisione richiesta 1» di `lotto-f2-itemalteration.md`.

## Cosa NON è verificato

- **Lettori dedicati**: le fonti in B «letta da X» sono verificate solo con il grep dei chiamanti, non con un test sul Colpo o sull'incantesimo reale. Il caso meno sicuro è Parallel Breakthrough `selector:spell-damage`: gli slug dei trucchetti sono in `psychicAmpData.ts`, ma non ho provato che l'amp di un trucchetto preso da un'altra mente compaia in `PsychicAmpPanel`.
- **Colpi e moduli citati nei lotti**: per L1 non ho verificato fonte per fonte che il Colpo esista, è il primo passo del lotto. Per L12 non ho verificato se il tiro di heal/harm usa già d10 per un'altra strada (lo si controlla prima del lotto).
- **Comandi non eseguiti**: niente `check:delegato`, suite, tsc o lint. Il diff contiene solo questo report.

## Advisor

Una consultazione, prima di scrivere il file. Ha cambiato quattro cose:

1. Conteggi generati da script con controlli, invece che a mano: i GrantItem di campagna sono 8 + 6, non 7 + 5.
2. Un giro di grep sui chiamanti prima di dire «letta altrove». Così Twin Stars, Hurl at the Horizon, Compliant Gold, Deadly Grace, Mutant Physique, Overwhelming Blow, Psi Development, Strain Mind, Syu Tak-nwa, Animal Strength e Inhale, Exhale! sono passati in B con il file. Ghost Dedication, Healing/Harming Hands, Disarming Flair e Artokus's Fire restano in A.
3. Wand of Widening è un lotto a parte con il suo prerequisito. I danni in linea delle azioni e le spunte di bersaglio sono stati tolti dal lotto dei Colpi naturali.
4. Iron Lung e Protective Spirit Mask passano in A (L15): il testo dell'azione non è nella description. Divine Vessel ed Enlarge Companion restano in B, con motivi verificati sui dati.
