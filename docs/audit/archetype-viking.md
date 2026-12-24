<!-- audit-summary: {"name":"archetype-viking","kind":"archetype","total":6,"A":0,"B":3,"C":0,"D":2,"P":1,"V":6} -->
# Audit archetipo: archetype-viking

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 3 · C 0 · D 2 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Viking Dedication | 2 | P | P | V | senza regole; Sailing/Warfare Lore (featSkillGrants); terreno difficile in acque basse solo testo; rif: featSkillGrants | L |
| Hurling Charge | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Viking Weapon Familiarity | 4 | P | D | V | regole: GrantItem+MartialProficiency+CriticalSpecialization; MartialProficiency/CriticalSpecialization/GrantItem non lette; nessun rif. | L |
| Second Shield | 6 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Into the Fray | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Viking Vindicator | 8 | P | D | V | regole: ActiveEffectLike+GrantItem; ActiveEffectLike competenza armi base con predicato e GrantItem non letti; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

