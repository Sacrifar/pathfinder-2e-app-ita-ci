<!-- audit-summary: {"name":"archetype-soul-warden","kind":"archetype","total":8,"A":1,"B":3,"C":1,"D":0,"P":3,"V":8} -->
# Audit archetipo: archetype-soul-warden

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 1 · B 3 · C 1 · D 0 · P 3. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Soul Warden Dedication | 2 | P | P | V | regole: TokenLight+RollOption+ActiveEffectLike; competenza di lancio (subfeatures); sigillo e TokenLight solo testo; flag soulWarden.featCount non letto; nessun rif. | L |
| Cycle Spell | 4 | P | A | V | regole: ActiveEffectLike; incantesimi innati registrati in innateSpellSourcesArchetype; nessun rif. | L |
| Psychopomp Familiar | 4 | P | P | V | regole: ActiveEffectLike; ActiveEffectLike familiarAbilities non verificata; nessun rif. | L |
| Liberate Soul | 6 | 2a | B | V | regole: ActiveEffectLike; solo testo (azione); nessun codice; nessun rif. | L |
| Spiral Sworn | 6 | 1a | B | V | regole: ActiveEffectLike; solo testo (azione); nessun codice; nessun rif. | L |
| Enhanced Psychopomp Familiar | 8 | P | P | V | regole: ActiveEffectLike; ActiveEffectLike familiarAbilities non verificata; nessun rif. | L |
| Safeguard Soul | 8 | P | C | V | regole: FlatModifier+RollOption+ActiveEffectLike; FlatModifier TS con predicato (opzionale); nessun rif. | L |
| Expand Spiral | 10 | P | B | V | regole: ActiveEffectLike; solo testo; nessun codice; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

