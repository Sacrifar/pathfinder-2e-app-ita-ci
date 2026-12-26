<!-- audit-summary: {"name":"archetype-gunslinger","kind":"archetype","total":7,"A":4,"B":0,"C":0,"D":0,"P":3,"V":7} -->
# Audit archetipo: archetype-gunslinger

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 4 · B 0 · C 0 · D 0 · P 3. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Gunslinger Dedication | 2 | P | A | V | regole: ChoiceSet+GrantItem+MartialProficiency; archetipo implementato (gunslingerArchetype.ts + GunslingerArchetypeModal: via, CD di classe pistolero Dex, competenze); MartialProficiency di armi da fuoco non letta dal motore generico; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: ClassModalHost, GunslingerArchetypeModal, featSkillGrants, featChoiceMigration, featPlanChoices +1 | H |
| Basic Shooting | 4 | P | A | V | regole: ChoiceSet+GrantItem; scelta di un talento pistolero 1-2 (gunslingerArchetype/GunslingerArchetypeModal); rif: GunslingerArchetypeModal, gunslingerArchetype | M |
| Advanced Shooting | 6 | P | A | V | senza regole; scelta di un talento pistolero (meta' livello) in GunslingerArchetypeModal; rif: GunslingerArchetypeModal, gunslingerArchetype | M |
| Slinger's Readiness | 6 | P | P | V | regole: GrantItem; GrantItem + gunslingerArchetype; dettaglio non verificato; rif: gunslingerArchetype | L |
| Practiced Reloads | 10 | P | P | V | regole: GrantItem; GrantItem + gunslingerArchetype; dettaglio non verificato; rif: GunslingerArchetypeModal, gunslingerArchetype | L |
| Advanced Firearm Familiarity | 12 | P | P | V | regole: MartialProficiency; MartialProficiency non letta dal motore generico; riferimento in gunslingerArchetype; rif: GunslingerArchetypeModal, gunslingerArchetype | L |
| Eagle Eye | 12 | P | A | V | senza regole; Percezione maestra (subfeatures); rif: GunslingerArchetypeModal, gunslingerArchetype | M |

## Top lacune

1. **Gunslinger Dedication** (Talento, liv 2, A, H): archetipo implementato (gunslingerArchetype.ts + GunslingerArchetypeModal: via, CD di classe pistolero Dex, competenze); MartialProficiency di armi da fuoco non letta dal motore generico; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

