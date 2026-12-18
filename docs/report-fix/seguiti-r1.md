# Seguiti R1: incantesimi innati / focus a scelta

Esito: punto 1 (Awakened Jewel) e punto 2 (Perfect Ki, quattro talenti) implementati, 12 test nuovi verdi. Nessun motore esteso.

## Punto 1: Awakened Jewel (`XVQ0grwx919KQ6ak`)
Descrizione: un trucchetto della lista occulta a scelta, incantesimo innato a volontà (la condizione "finché possiedi la gemma" non è tracciata).
Verifica prima di scrivere: nessuna voce in `innateSpellSources*.ts` (né `_id` né slug).
Fix: voce in `src/data/innateSpellSources.ts` (blocco SARANGAY, prima del TODO) con `spellSelection: { frequency: 'at-will', tradition: 'occult', filter: { traditions: ['occult'], rank: 0 } }`, stesso schema di Dramatic Magic. La scelta compare nel pannello delle scelte del talento (slot `-spell` di `getFeatPlanChoices`), senza scelta nessun innato.

## Punto 2: Perfect Ki Expert / Grandmaster / Exemplar (+ Adept)
Dimensione: piccola. La Dedizione `Student of Perfection Dedication` ESISTE già come dato: il JSON ha il ChoiceSet `houseOfPerfectionElement` (fire/water/air/earth) e Perfect Resistance lo usa già in `recalcDefenses.ts`; Perfect Strike era già in tabella. Mancavano solo i talenti Perfect Ki. Ho aggiunto anche **Perfect Ki Adept** (L6, stessa regola, non in elenco ma identico meccanismo: senza, i tre talenti richiesti avrebbero lasciato un buco).
Fix:
- `src/utils/archetypeSpellFeats.ts`: tabella `PERFECT_KI_SPELLS` (scuola → 4 incantesimi: Adept 6, Expert 10, Exemplar 14, Grandmaster 18), quattro nuovi `ChoiceKind` `perfectKi6/10/14/18` letti dalla Dedizione (flag `houseOfPerfectionElement`), voci in `ARCHETYPE_SPELL_FEATS` (pool 'add', tradizione occult; anche Perfect Strike ora `tradition: 'occult'`), `PERFECT_KI_RANK` e `getPerfectKiProficiency()` (Expert/Exemplar → expert, Grandmaster → master, solo livelli ≤ livello PG).
- `src/utils/recalcSpells.ts` (fuori elenco, 2 righe + import): nel blocco "focus spell occulti senza altro incantesimo" la competenza è ricostruita da zero come `getPerfectKiProficiency() ?? 'trained'`.
Comportamento: scuola scelta → incantesimo ki giusto tra i focus e +1 punto per talento (tetto 3 dal calcolo esistente); scuola non scelta → nessun incantesimo e nessun punto; livello abbassato → effetto sparisce, talenti e scelte restano.
Test: `src/utils/seguitiR1.test.ts` (12): opzioni dell'Awakened Jewel solo trucchetti occulti, senza scelta nessun innato, con scelta innato a volontà occulto, sotto il livello del talento sparisce e la scelta resta; Dedizione offre 4 scuole; 4 scuole × 4 incantesimi esistono; senza scuola niente; riserva e competenza a Adept/Expert/Grandmaster; discesa di livello.

## Comandi
- `npx vitest run` su seguitiR1, archetypeSpellFeats, innateSpellSourcesAncestry, innateSpellSourcesOrphans, feybound: 76/76 (poi seguitiR1 12/12 dopo l'ultima aggiunta).
- `npx tsc -b`: 0 errori. `npx eslint` sui 4 file toccati: 0 problemi.
- `npm run check:delegato -- --allow <miei file> --no-tsc`: tutto OK tranne "area" (32 file fuori da `--allow`), che sono modifiche NON mie di S1/S2/T1/T2/R2 nello stesso worktree. Nessuno dei miei file è fuori area.

## Non verificato / limiti
- Monaco con Student of Perfection: la tradizione/caratteristica del blocco monaco resta quella di classe (divina, Saggezza); la competenza "esperto/maestro occulta" è applicata solo ai personaggi senza altro incantesimo/classe incantatrice (blocco focus-only esistente). Su un Monaco il Perfect Ki dà incantesimo e punto, non l'aumento di competenza occulta.
- Awakened Jewel: "finché possiedi la gemma" non tracciato. Nessuna prova nel browser.
- Chiave focus caster: caratteristica Carisma (default archetipi), non verificata contro il manuale per la Student of Perfection.

## Da ricontrollare nel browser
- PG non incantatore (es. Guerriero) livello 10 con Student of Perfection Dedication (scuola Fiamma) + Perfect Ki Adept + Expert: tab Incantesimi → focus: Unblinking Flame Revelation e Aura, riserva 2, tradizione occulta, CD "Esperto".
- Stesso PG senza scuola scelta: nessun incantesimo focus.
- PG con Awakened Jewel (livello 1): nel pannello del talento la scelta dei trucchetti occulti; scelto Detect Magic compare tra gli innati a volontà; scendere sotto il livello del talento lo toglie.

## Correzione dopo revisione (R1-bis)
File: `src/utils/recalcSpells.ts`, `src/utils/archetypeSpellFeats.ts`, test in `seguitiR1.test.ts` (17 test, verdi).
1. **Holy Bloom con Saggezza** (fatto). Nuovo campo `keyAbility?: 'wis'` nella tabella `ARCHETYPE_SPELL_FEATS` (Holy Bloom e Holy Flower: "your spellcasting attribute for these spells is Wisdom") e `getArchetypeFeatKeyAbility()` (stessa voce che fissa la tradizione, Carisma se non dichiarata). Il ramo di ripiego di `recalcSpells` la usa al posto di `'cha'`. Guerriero con Holy Bloom → divina, Saggezza, addestrato. Non regressione: Shadow Magic (occulta) e Perfect Ki da soli restano Carisma.
2. **Competenza Perfect Ki solo occulta** (fatto per ciò che il modello regge; il resto descritto, non forzato). Ora l'aumento (esperto/maestro) si applica solo se il blocco incantesimi del personaggio è occulto, vale anche con classe di lancio occulta (es. Bardo) e non abbassa mai una competenza più alta (confronto sul rango, la base 'trained' del ramo senza classe è ricostruita da zero). Un blocco di altra tradizione non viene toccato.
   - **Limite strutturale (da decidere)**: la scheda ha UN solo blocco `spellcasting` (tradizione + caratteristica + competenza) usato per tutti gli incantesimi focus/di classe (SpellsPanel e SpellRow leggono `spellcasting.proficiency/keyAbility/tradition`); una competenza per tradizione esiste solo per gli incantesimi innati (`getInnateSpellProficiency`) e per le voci `archetypeEntry`. Quindi i due casi richiesti NON sono rappresentabili: (a) Guerriero con Perfect Ki Grandmaster + Holy Bloom → "occulto maestro, divino non maestro": il blocco ha una sola tradizione, decisa dalla prima voce nell'ordine dei talenti; con Holy Bloom per primo il blocco è divino (Saggezza, nessun aumento), con Perfect Ki per primo è occulto maestro e anche gli incantesimi di dominio escono con quella CD; (b) Monaco: il blocco è divino per ipotesi (`FOCUS_ONLY_CLASS_CASTING`), quindi niente aumento occulto. Per farlo bene servirebbe una competenza/caratteristica per tradizione dei focus spell (campo nuovo in `Character.spellcasting` + SpellsPanel/SpellRow che scelgono per tradizione dell'incantesimo): lavoro più grande, fuori area, da decidere.
   - Test che documentano lo stato: Guerriero Perfect Ki (occulto, Carisma, maestro); Guerriero con Holy Bloom per primo (divino, non maestro, Saggezza); Bardo livello 18 (maestro, mai sotto né sopra); Monaco (competenza invariata).
Comandi: `tsc -b` 0, eslint sui 3 file 0, vitest seguitiR1 + seguitiR2 + archetypeSpellFeats + archetypeDomainFeats + feybound: 63/63 (seguitiR1 17/17).
