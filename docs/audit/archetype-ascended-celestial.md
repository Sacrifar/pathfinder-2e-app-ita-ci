<!-- audit-summary: {"name":"archetype-ascended-celestial","kind":"archetype","total":14,"A":2,"B":7,"C":0,"D":5,"P":0,"V":14} -->
# Audit archetipo: archetype-ascended-celestial

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 14 · A 2 · B 7 · C 0 · D 5 · P 0. **Verificate a mano: 14/14**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (14)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Ascended Celestial Dedication | 12 | P | D | V | regole: GrantItem+RollOption+ActiveEffectLike+Aura+TokenLight+RollTwice; livello 12 mitico: GrantItem/TokenLight/RollTwice/aura non letti; nessun riferimento; nessun rif. | L |
| Aegis for the Innocent | 14 | 1a | D | V | regole: RollOption+ActiveEffectLike; flag aura non lette; nessun rif. | L |
| Ascend | 14 | P | A | V | regole: GrantItem+BaseSpeed; BaseSpeed fly pari a Velocita' di terra letta da recalcMovementSenses; GrantItem azione non risolto; nessun rif. | L |
| Channel Divine Spark | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Consult Celestial Advisor | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| A Thousand Cries for Help | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Abjure Harm | 16 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Celestial Armaments | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cleansing Spell | 16 | 1a | D | V | regole: RollOption+ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Army of One | 18 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Eyes Unclouded | 18 | P | A | V | regole: FlatModifier; subfeatures.senses truesight 60 ft letto da recalcMovementSenses; +Percezione con predicato opzionale; nessun rif. | L |
| Scouring Spark | 18 | P | D | V | regole: DamageDice+DamageAlteration+Note; DamageDice/DamageAlteration condizionati allo Channel Divine Spark: non tracciato; nessun rif. | L |
| Shining Glory | 18 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Celestial Rebirth | 20 | P | D | V | regole: ChoiceSet+ActorTraits+Immunity+RollOption+ItemAlteration; ActorTraits/Immunity/ItemAlteration non lette; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

