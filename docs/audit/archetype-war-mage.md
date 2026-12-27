<!-- audit-summary: {"name":"archetype-war-mage","kind":"archetype","total":10,"A":1,"B":3,"C":2,"D":2,"P":2,"V":10} -->
# Audit archetipo: archetype-war-mage

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 1 · B 3 · C 2 · D 2 · P 2. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| War Mage Dedication | 2 | P | P | V | regole: GrantItem; Warfare Lore (featSkillGrants); GrantItem e scelta bersagli solo testo; rif: featSkillGrants | L |
| Mage's Field Dressing | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Shield Spell Reinforcement | 4 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Siege Ritualist | 4 | P | C | V | regole: FlatModifier; FlatModifier Warfare Lore con predicato (opzionale); nessun rif. | L |
| Arcana of Iron | 6 | P | P | V | regole: ActiveEffectLike+DamageAlteration; armi avanzate addestrate (subfeatures); DamageAlteration non letta; nessun rif. | L |
| Intimidating Spell | 6 | 1a | D | V | regole: RollOption+ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Shielding Formation | 8 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Spellshield | 8 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Secrets of Steel | 10 | P | C | V | regole: CriticalSpecialization+DamageDice; DamageDice con predicato (opzionale); CriticalSpecialization non letta; nessun rif. | L |
| Battlefield Arcana | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

