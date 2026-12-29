<!-- audit-summary: {"name":"archetype-alchemist","kind":"archetype","total":6,"A":0,"B":0,"C":1,"D":1,"P":4,"V":6} -->
# Audit archetipo: archetype-alchemist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 0 · C 1 · D 1 · P 4. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Alchemist Dedication | 2 | P | P | V | regole: ActiveEffectLike+SpecialResource+CraftingAbility+GrantItem; calcolati: Artigianato (ActiveEffectLike), bombe alchemiche addestrate, CD di classe alchimista Int (subfeatures.proficiencies); assenti: Quick Alchemy / fiale versatili (nessun codice per l'archetipo: versatileVials solo in InvestigatorModal); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Advanced Alchemy | 4 | P | P | V | regole: CraftingAbility; CraftingAbility letta da craftingSlots (slot di creazione giornaliera); nessuna UI di creazione alchemica dedicata verificata; rif: craftingSlots | M |
| Basic Concoction | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem: scelta e concessione di un talento alchimista di livello 1-2; effetti del talento scelto dipendono da esso; nessun rif. | M |
| Advanced Concoction | 6 | P | C | V | senza regole; nessun riferimento: la scelta del talento alchimista (meta' livello) non e' offerta (a differenza di Advanced Muse's Whispers, che ha featSupplementRules); nessun rif. | M |
| Voluminous Vials | 6 | P | D | V | regole: ActiveEffectLike; ActiveEffectLike resources.versatileVials.max non letta: nessuna risorsa fiale per l'archetipo; nessun rif. | M |
| Alchemical Power | 12 | P | P | V | senza regole; CD di classe alchimista esperta calcolata (subfeatures); CD sugli oggetti infusi solo testo; nessun rif. | L |

## Top lacune

1. **Alchemist Dedication** (Talento, liv 2, P, H): calcolati: Artigianato (ActiveEffectLike), bombe alchemiche addestrate, CD di classe alchimista Int (subfeatures.proficiencies); assenti: Quick Alchemy / fiale versatili (nessun codice per l'archetipo: versatileVials solo in InvestigatorModal); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Advanced Alchemy** (Talento, liv 4, P, M): CraftingAbility letta da craftingSlots (slot di creazione giornaliera); nessuna UI di creazione alchemica dedicata verificata
3. **Basic Concoction** (Talento, liv 4, P, M): ChoiceSet+GrantItem: scelta e concessione di un talento alchimista di livello 1-2; effetti del talento scelto dipendono da esso
4. **Voluminous Vials** (Talento, liv 6, D, M): ActiveEffectLike resources.versatileVials.max non letta: nessuna risorsa fiale per l'archetipo

