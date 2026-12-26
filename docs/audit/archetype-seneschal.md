<!-- audit-summary: {"name":"archetype-seneschal","kind":"archetype","total":9,"A":2,"B":2,"C":0,"D":3,"P":2,"V":9} -->
# Audit archetipo: archetype-seneschal

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 2 · B 2 · C 0 · D 3 · P 2. **Verificate a mano: 9/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Seneschal Witch Dedication | 2 | P | P | V | regole: GrantItem; GrantItem (Witch's Charge) e riferimento witchPatron; non verificato oltre; nessun rif. | L |
| Patron's Glamour | 4 | P | A | V | senza regole; incantesimi innati registrati in innateSpellSourcesArchetype; nessun rif. | L |
| Seneschal Spell | 4 | 1a | D | V | regole: RollOption+ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Multifaceted Will | 6 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Spiritual Secret | 6 | L | D | V | regole: RollOption+DamageAlteration+ItemAlteration; DamageAlteration/ItemAlteration non lette; nessun rif. | L |
| Watcher on the Wall | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Patron's Whisper | 10 | P | A | V | senza regole; incantesimi innati registrati in innateSpellSourcesArchetype; nessun rif. | L |
| Unstable Patronage | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Patron Reborn | 20 | P | P | V | senza regole; visione del buio e vista vera 60 ft (subfeatures); resto testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

