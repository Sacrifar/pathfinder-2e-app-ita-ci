<!-- audit-summary: {"name":"archetype-apocalypse-rider","kind":"archetype","total":16,"A":2,"B":6,"C":2,"D":2,"P":4,"V":16} -->
# Audit archetipo: archetype-apocalypse-rider

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 16 · A 2 · B 6 · C 2 · D 2 · P 4. **Verificate a mano: 16/16**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (16)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Apocalypse Rider Dedication | 12 | P | P | V | senza regole; cavalcatura agile o selvaggia (companionStage.ts, solo i tipi con Cavalcatura), dado più grande di un attacco con menu sulla carta (CompanionApocalypseAttack), promemoria dell'azione senza comando; anatema solo testo; rif: classCompanionMigration, companionStage, featurePlanChoices, qaFixturesA, qaFixturesApocalisse +1 | L |
| Behold, a Pale Horse | 14 | P | A | V | senza regole; una specializzazione in più per ogni volta, solo per la cavalcatura apocalittica (companionStage.ts, toggleClassCompanionSpecialization); rif: companionStage, qaFixturesApocalisse | L |
| History of Violence | 14 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Jousting Mount | 14 | P | D | V | regole: RollOption+ItemAlteration; ItemAlteration non letta; rif: strikePropertyRules, strikeTraitToggles, weaponGrip, qaFixturesA | L |
| One Among the Masses | 14 | P | C | V | regole: GrantItem; GrantItem (talento) ma resistenza pari al livello solo testo; nessun rif. | L |
| Putrefaction | 14 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Night Terror | 16 | P | P | V | senza regole; volo pari alla Velocità sul terreno, interruttori +2 a Manovrare in Volo e +3 m di notte (CompanionNightTerrorSwitches); il fallimento critico che diventa fallimento solo testo; rif: pets, companionStage, qaFixturesApocalisse | L |
| Steal Death | 16 | R | P | V | senza regole; guarigione rapida di cavaliere (elenco e pannello delle Difese, vale la più alta) e cavalcatura (carta e finestre di classe) con un solo conteggio (stealDeath.ts); la riduzione di Condannato/Morente al tavolo; rif: StealDeathControl, companionStage, recalcDefenses, qaFixturesApocalisse | L |
| To War! | 16 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Virulent Strike | 16 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Wither Away | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Contagious Spell | 18 | 1a | D | V | regole: RollOption+ItemAlteration; ItemAlteration non letta; rif: spellshapeBarSlugs | L |
| Deathless Servant | 18 | P | C | V | regole: FlatModifier; FlatModifier con predicato (opzionale); ritorno a 1 PF solo testo; nessun rif. | L |
| Memory of Nothing | 18 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Soul Vessel Mount | 18 | P | A | V | senza regole; Afferrare l'Anima innato una volta al giorno col costo in Punto Mitico (innateSpellSourcesFeats.ts); «Consuma l'anima» sulla cavalcatura: PF, Velocità e competenza mitica (soulVesselMount.ts); rif: innateSpellSourcesFeats, companionStage, qaFixturesApocalisse, qaFixturesInnati4 | L |
| Immortal Ruin | 20 | P | P | V | regole: ActorTraits; tratti: ActorTraits nei fatti del PG, e sulla cavalcatura (riga «Tratti»); promemoria sulla carta (non può essere uccisa entro 9 m, si stabilizza); l'immortalità si gestisce al tavolo e le gemme delle anime sono solo testo; rif: pets, companionStage, qaFixturesApocalisse | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

