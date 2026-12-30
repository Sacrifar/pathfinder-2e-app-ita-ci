<!-- audit-summary: {"name":"archetype-corpse-tender","kind":"archetype","total":5,"A":1,"B":2,"C":0,"D":0,"P":2,"V":5} -->
# Audit archetipo: archetype-corpse-tender

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 1 · B 2 · C 0 · D 0 · P 2. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Corpse Tender Dedication | 2 | P | P | V | regole: ActiveEffectLike; Diplomazia (ActiveEffectLike); uso di Diplomazia sui non morti senza mente solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Command Corpse | 4 | P | P | V | regole: GrantItem; GrantItem concede il talento Command Undead; modifiche del testo non applicate; nessun rif. | L |
| Corpse Tender's Font | 4 | P | A | V | senza regole; Harm 1/giorno registrato in innateSpellSourcesArchetype; rif: innateSpellSourcesArchetype | L |
| Improved Command Corpse | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Imbue Mindlessness | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

