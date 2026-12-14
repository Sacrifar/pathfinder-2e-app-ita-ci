<!-- audit-summary: {"name":"archetype-hellknight","kind":"archetype","total":41,"A":15,"B":13,"C":1,"D":11,"P":1,"V":20} -->
# Audit archetipo: archetype-hellknight

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 41 · A 15 · B 13 · C 1 · D 11 · P 1. **Verificate a mano: 20/41**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (41)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Blessing of the Five | 0 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Dedication to the Five | 0 | P | D | E | regole: GrantItem; chiavi non lette: GrantItem; nessun rif. | M |
| Devil Allies | 0 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Disillusionment | 0 | P | D | E | regole: AdjustDegreeOfSuccess; chiavi non lette: AdjustDegreeOfSuccess; nessun rif. | M |
| Fear No Law, Fear No One | 0 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Locate Lawbreakers | 0 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Reveal Beasts | 0 | P | D | E | regole: RollOption+AdjustDegreeOfSuccess+Note; chiavi non lette: AdjustDegreeOfSuccess; nessun rif. | M |
| Righteous Resistance | 0 | P | D | E | regole: ItemAlteration; chiavi non lette: ItemAlteration; nessun rif. | M |
| Seek Injustice | 0 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Shackles of Law | 0 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Silence Heresy | 0 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Spiritual Disruption | 0 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sturdy Bindings | 0 | P | D | E | regole: AdjustDegreeOfSuccess; chiavi non lette: AdjustDegreeOfSuccess; nessun rif. | M |
| Trailblazing Stride | 0 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Bestiary Secrets | 1 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Free the Bound | 1 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| The Harder They Fall (Hellknight) | 1 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unbound Torrent | 1 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hellknight Dedication | 2 | P | P | V | regole: GrantItem+ActiveEffectLike+Resistance; Intimidire (ActiveEffectLike), Resistance, GrantItem, contatore flag; benefici d'ordine assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Ardent Armiger | 4 | P | A | E | regole: ActiveEffectLike+FlatModifier; nessun rif. | - |
| Armiger's Protection | 4 | P | D | V | regole: ActiveEffectLike+ChoiceSet+MartialProficiency; MartialProficiency non letta; nessun rif. | M |
| Diabolic Certitude | 4 | L | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Mortification | 4 | P | A | E | regole: ActiveEffectLike+ChoiceSet+Resistance; nessun rif. | - |
| Hellknight Preferment | 6 | P | A | E | regole: ActiveEffectLike+FlatModifier+Resistance; nessun rif. | - |
| Hellknight Signifer Preferment | 6 | P | D | E | regole: ActiveEffectLike+GrantItem+ChoiceSet; chiavi non lette: GrantItem; nessun rif. | M |
| Hellknight-Errant | 6 | P | D | E | regole: Resistance+GrantItem; chiavi non lette: GrantItem; nessun rif. | M |
| Hellknight Mobility | 8 | P | C | V | regole: ActiveEffectLike+AdjustModifier+FlatModifier; FlatModifier velocita' con predicato; AdjustModifier non letta; nessun rif. | L |
| Masked Casting | 8 | L | A | E | regole: ActiveEffectLike+FlatModifier; nessun rif. | - |
| Order Training | 8 | P | D | V | regole: ActiveEffectLike; nessun codice per gli ordini Hellknight (solo contatore flag); nessun rif. | M |
| Sense Iniquity | 8 | 1a | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Gaze of Veracity | 10 | P | A | V | regole: ActiveEffectLike; Glimpse the Truth in archetypeSpellFeats; rif: archetypeSpellFeats | L |
| Signifer's Sight | 10 | P | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Advanced Order Training | 12 | P | D | V | regole: ActiveEffectLike; nessun codice per gli ordini Hellknight; nessun rif. | M |
| Blade of Law | 12 | 2a | A | E | regole: ActiveEffectLike+RollOption+DamageDice; nessun rif. | - |
| Conjure Hell | 12 | 2a | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Hell's Armaments | 12 | P | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Order Cross-Training | 12 | P | D | V | regole: ActiveEffectLike; nessun codice per gli ordini Hellknight; nessun rif. | M |
| March of Law | 14 | 1a | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Unfetter Sight | 14 | 1a | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Branding Spell | 16 | L | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Infernal Interference | 16 | 2a | A | E | regole: ActiveEffectLike; nessun rif. | - |

## Top lacune

1. **Hellknight Dedication** (Talento, liv 2, P, H): Intimidire (ActiveEffectLike), Resistance, GrantItem, contatore flag; benefici d'ordine assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Dedication to the Five** (Talento, liv 0, D, M): chiavi non lette: GrantItem
3. **Disillusionment** (Talento, liv 0, D, M): chiavi non lette: AdjustDegreeOfSuccess
4. **Reveal Beasts** (Talento, liv 0, D, M): chiavi non lette: AdjustDegreeOfSuccess
5. **Righteous Resistance** (Talento, liv 0, D, M): chiavi non lette: ItemAlteration
6. **Sturdy Bindings** (Talento, liv 0, D, M): chiavi non lette: AdjustDegreeOfSuccess
7. **Armiger's Protection** (Talento, liv 4, D, M): MartialProficiency non letta
8. **Hellknight Signifer Preferment** (Talento, liv 6, D, M): chiavi non lette: GrantItem
9. **Hellknight-Errant** (Talento, liv 6, D, M): chiavi non lette: GrantItem
10. **Order Training** (Talento, liv 8, D, M): nessun codice per gli ordini Hellknight (solo contatore flag)
11. **Advanced Order Training** (Talento, liv 12, D, M): nessun codice per gli ordini Hellknight
12. **Order Cross-Training** (Talento, liv 12, D, M): nessun codice per gli ordini Hellknight

