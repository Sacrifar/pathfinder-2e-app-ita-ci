<!-- audit-summary: {"name":"archetype-pure-legion-enforcer","kind":"archetype","total":10,"A":0,"B":5,"C":2,"D":0,"P":3,"V":10} -->
# Audit archetipo: archetype-pure-legion-enforcer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 0 · B 5 · C 2 · D 0 · P 3. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Pure Legion Enforcer Dedication | 6 | P | P | V | regole: FlatModifier+GrantItem; Intimidazione/Religione (featSkillGrants); GrantItem non verificato; rif: featSkillGrants | L |
| Edict of Mortality | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unassailable Enforcer | 8 | P | P | V | regole: Resistance; Resistance spirito mezzo livello letta dal motore; raddoppio condizionato solo testo; nessun rif. | L |
| No Gods, Only Mortals! | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Traces of the Divine | 10 | P | C | V | regole: FlatModifier; FlatModifier Percezione/Sopravvivenza con predicato (opzionale); nessun rif. | L |
| Shake Off the Gods | 12 | 1a | C | V | regole: FlatModifier; FlatModifier TS con predicato (opzionale); nessun rif. | L |
| Throttle the Divine | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Wrath Against the Divine | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Repelling Enforcer | 18 | P | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mortal Possibility | 20 | P | P | V | regole: ChoiceSet+FlatModifier+ActiveEffectLike; ChoiceSet + ActiveEffectLike abilita' leggendaria a formula; non verificato oltre; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

